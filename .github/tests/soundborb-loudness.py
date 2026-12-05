#!/usr/bin/env python3
"""Generate balanced MP3 playback derivatives in the built site only.

The 5 Dec 2026 approved listening profile: -30 LUFS, +12 dB cap,
-2 dBTP ceiling, constant gain only. Original MP3s are never rewritten.
"""
import concurrent.futures
import hashlib
import json
import math
from pathlib import Path
import re
import subprocess
import sys

root = (Path(sys.argv[1]).resolve() / 'chirp/soundborb')
source = root / 'audio'
dest = root / 'audio-balanced-v1'
manifest = root / 'clips.json'
tags_file = root / 'tags.json'
def sha(p):
    return hashlib.sha256(p.read_bytes()).hexdigest()

assert sha(manifest) == '033c6dd9ef4724b8b5d15e5c0db44e4d0c62c4074ddb6db88930c605e9b226d3', 'Frozen manifest changed; review the loudness profile'
assert sha(tags_file) == 'dda7f24c46a0ded93ffab0c79bcea01e7e3943d6a96af104ebfbdd612772fbe1', 'Frozen tags changed; review the loudness profile'
clips = json.loads(manifest.read_text())['clips']
tags = json.loads(tags_file.read_text())['clips']
integrity = json.loads(Path(__file__).with_name('soundborb-integrity.json').read_text())['files']
assert len(clips) == len(tags) == 509
assert set(tags) == {c['id'] for c in clips}
approved = [c for c in clips if tags[c['id']]['disposition'] == 'keep']
assert len(approved) == 471
# Check all original audio against the frozen Git blobs before generating.
def verify_originals():
    for f in integrity:
        b = (root / f['path']).read_bytes()
        assert len(b) == f['size'] and hashlib.sha1(b'blob ' + str(len(b)).encode() + b'\0' + b).hexdigest() == f['sha'], f['path']
verify_originals()
assert not dest.exists() and not (root / 'loudness.json').exists(), 'Expected fresh built site'
dest.mkdir()

def measure(p):
    args = ['ffmpeg','-nostdin','-hide_banner','-i',str(p),'-map','0:a:0','-vn','-sn','-dn']
    result = subprocess.run(args + ['-af','loudnorm=I=-20:TP=-2:LRA=7:print_format=json','-f','null','-'], capture_output=True,text=True,check=True,timeout=45)
    j = json.loads(re.findall(r'\{\s*"input_i".*?\}',result.stderr,re.S)[-1])
    i, peak = float(j['input_i']), float(j['input_tp'])
    assert math.isfinite(i) and math.isfinite(peak) and i > -70, p
    return i, peak

def generate(c):
    assert c['src'] == 'audio/' + c['id'] + '.mp3'
    p = (root / c['src']).resolve()
    assert p.parent == source and p.is_file()
    original, peak = measure(p)
    gain = round(min(-30-original,12,-2-peak),2)
    target = dest / p.name
    # Existing MP3 playback support is retained. High-quality derived encode,
    # not a replacement for the preserved originals.
    subprocess.run(['ffmpeg','-nostdin','-v','error','-n','-i',str(p),'-map','0:a:0','-vn','-sn','-dn','-af',f'volume={gain:.2f}dB','-map_metadata','-1','-c:a','libmp3lame','-q:a','0',str(target)],check=True,timeout=45)
    output, outpeak = measure(target)
    assert outpeak <= -2 and abs(output-(original+gain)) <= 1.0, (c['id'],original,gain,output,outpeak)
    # Compare decoded sample durations including MP3 gapless metadata.
    def duration(file):
        data = subprocess.check_output(['ffmpeg','-nostdin','-v','error','-i',str(file),'-map','0:a:0','-ac','1','-ar','16000','-f','s16le','pipe:1'],timeout=45)
        return len(data)/32000
    assert abs(duration(target)-duration(p)) <= .05, c['id']
    return c['id'], dict(gain_db=gain,input_lufs=original,output_lufs=output,true_peak_dbtp=outpeak)

rows={}
with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:
    for cid, row in pool.map(generate,approved):
        rows[cid] = row
        if len(rows)%100==0: print(f'{len(rows)}/471 balanced derivatives validated',flush=True)
assert len(rows)==471 and len(list(dest.glob('*.mp3')))==471
verify_originals()
report = dict(version=1,profile='balanced',manifest_sha256=sha(manifest),target_lufs=-30,max_boost_db=12,peak_ceiling_dbtp=-2,clips=rows)
(root/'loudness.json').write_text(json.dumps(report,sort_keys=True,indent=2,allow_nan=False)+'\n')
print(f'PASS: 471 balanced MP3 copies ({sum(p.stat().st_size for p in dest.glob("*.mp3"))} bytes), true peaks and durations verified; all originals unchanged.')
