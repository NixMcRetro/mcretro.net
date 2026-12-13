#!/usr/bin/env python3
"""Restore verified Soundborb derivatives from an exact-key, main-written cache."""
import argparse
import hashlib
import json
import math
import re
import shutil
import subprocess
import sys
from pathlib import Path

TOOLS = Path(__file__).resolve().parent
AUDIO = 'audio-balanced-v1'
REPORT = 'loudness.json'
RECEIPT = 'receipt.json'


def require(condition, message):
    if not condition:
        raise ValueError(message)


def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def json_read(path):
    require(path.is_file() and not path.is_symlink(), f'Not a regular file: {path}')
    return json.loads(path.read_text(encoding='utf-8'))


def expected(root, tools=TOOLS):
    manifest = root / 'clips.json'
    tags_file = root / 'tags.json'
    require(sha(manifest) == '033c6dd9ef4724b8b5d15e5c0db44e4d0c62c4074ddb6db88930c605e9b226d3', 'Frozen clips manifest changed')
    require(sha(tags_file) == 'dda7f24c46a0ded93ffab0c79bcea01e7e3943d6a96af104ebfbdd612772fbe1', 'Frozen tags changed')
    clips = json_read(manifest)['clips']
    tags = json_read(tags_file)['clips']
    require(len(clips) == len(tags) == 509 and set(tags) == {c['id'] for c in clips}, 'Invalid clip inventory')
    names = set()
    for c in clips:
        cid = c['id']
        require(re.fullmatch(r'[a-zA-Z0-9_-]+', cid) is not None and c['src'] == f'audio/{cid}.mp3', 'Unsafe clip identity')
        if tags[cid]['disposition'] == 'keep':
            names.add(cid)
    require(len(names) == 471, 'Wrong approved count')
    integrity = json_read(tools / 'soundborb-integrity.json')['files']
    require(len(integrity) == 510 and {r['path'] for r in integrity} == {'clips.json'} | {c['src'] for c in clips}, 'Wrong original inventory')
    for record in integrity:
        path = root / record['path']
        require(path.is_file() and not path.is_symlink() and path.resolve().is_relative_to(root.resolve()), 'Unsafe original file')
        data = path.read_bytes()
        blob = hashlib.sha1(b'blob ' + str(len(data)).encode() + b'\0' + data).hexdigest()
        require(len(data) == record['size'] and blob == record['sha'], f'Original changed: {record["path"]}')
    return names, sha(manifest)


def inventory(root, names, manifest_sha):
    audio = root / AUDIO
    require(audio.is_dir() and not audio.is_symlink(), 'Missing or unsafe derivative directory')
    files = {f'{cid}.mp3' for cid in names}
    require({p.name for p in audio.iterdir()} == files, 'Wrong derivative inventory')
    report = json_read(root / REPORT)
    for key, value in {'version': 1, 'profile': 'balanced', 'manifest_sha256': manifest_sha,
                       'target_lufs': -30, 'max_boost_db': 12, 'peak_ceiling_dbtp': -2}.items():
        require(report.get(key) == value, f'Wrong report field: {key}')
    require(set(report['clips']) == names, 'Wrong report clip inventory')
    for cid, row in report['clips'].items():
        require(all(isinstance(row[k], (int, float)) and not isinstance(row[k], bool) and math.isfinite(row[k])
                    for k in ('gain_db', 'input_lufs', 'output_lufs', 'true_peak_dbtp')), f'Invalid report: {cid}')
        require(row['gain_db'] <= 12 and row['true_peak_dbtp'] <= -2 and
                abs(row['output_lufs'] - row['input_lufs'] - row['gain_db']) <= 1.0000001,
                f'Invalid report bounds: {cid}')
    paths = [root / REPORT] + [audio / name for name in sorted(files)]
    require(all(p.is_file() and not p.is_symlink() and p.stat().st_size > 0 for p in paths), 'Unsafe or empty derivative')
    return {p.relative_to(root).as_posix(): sha(p) for p in paths}


def stage(root, cache, key, names, manifest_sha):
    checksums = inventory(root, names, manifest_sha)
    require(not cache.exists(), 'Expected empty cache staging directory')
    cache.mkdir(parents=True)
    shutil.copytree(root / AUDIO, cache / AUDIO)
    shutil.copy2(root / REPORT, cache / REPORT)
    require(inventory(cache, names, manifest_sha) == checksums, 'Staged copy mismatch')
    (cache / RECEIPT).write_text(json.dumps({'key': key, 'files': checksums}, sort_keys=True) + '\n', encoding='utf-8')


def restore(root, cache, key, names, manifest_sha):
    require(cache.is_dir() and not cache.is_symlink(), 'Missing or unsafe cache root')
    require({p.name for p in cache.iterdir()} == {AUDIO, REPORT, RECEIPT}, 'Unexpected cache contents')
    receipt = json_read(cache / RECEIPT)
    require(receipt['key'] == key, 'Wrong cache key')
    require(inventory(cache, names, manifest_sha) == receipt['files'], 'Cache digest mismatch')
    shutil.copytree(cache / AUDIO, root / AUDIO)
    shutil.copy2(cache / REPORT, root / REPORT)
    require(inventory(root, names, manifest_sha) == receipt['files'], 'Restored output mismatch')


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('site', type=Path)
    p.add_argument('cache', type=Path)
    p.add_argument('key')
    p.add_argument('--restore', action='store_true')
    args = p.parse_args()
    root = (args.site / 'chirp/soundborb').resolve()
    cache = args.cache.absolute()
    require(not cache.resolve().is_relative_to(args.site.resolve()), 'Cache must remain outside published site')
    require(not any((root / name).exists() or (root / name).is_symlink() for name in (AUDIO, REPORT)), 'Expected fresh built site')
    names, manifest_sha = expected(root)
    if args.restore:
        restore(root, cache, args.key, names, manifest_sha)
        print(f'PASS: exact cache restored; {len(names)} derivatives and report hashes verified; originals unchanged.')
    else:
        subprocess.run([sys.executable, str(TOOLS / 'soundborb-loudness.py'), str(args.site)], check=True)
        # A non-exact restore may leave files; caller uses an empty staging path.
        stage(root, cache, args.key, names, manifest_sha)
        print(f'PASS: {len(names)} generated derivatives staged for exact-key cache.')
    require(expected(root) == (names, manifest_sha), 'Originals changed during processing')


if __name__ == '__main__':
    main()
