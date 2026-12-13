#!/usr/bin/env python3
"""Install exact, approved Soundborb playback derivatives without FFmpeg."""
import argparse
import hashlib
import importlib.util
import io
import json
from pathlib import Path
import shutil
import stat
import subprocess
import sys
import tempfile
import zipfile

TOOLS = Path(__file__).resolve().parent
REPO = TOOLS.parent.parent
PIN = REPO / '.github/soundborb-release.json'
PARTS = REPO / '.github/assets/soundborb-balanced-v1'
spec = importlib.util.spec_from_file_location('soundborb_cache', TOOLS / 'soundborb-cache.py')
cache = importlib.util.module_from_spec(spec)
spec.loader.exec_module(cache)
require = cache.require


def digest(data):
    return hashlib.sha256(data).hexdigest()


def assemble(directory, pin):
    records = pin['parts']
    require(directory.is_dir() and not directory.is_symlink(), 'Missing release directory')
    require([r['name'] for r in records] == [f'part-{i:02}' for i in range(len(records))], 'Invalid part sequence')
    require({p.name for p in directory.iterdir()} == {r['name'] for r in records}, 'Unexpected package parts')
    chunks = []
    for record in records:
        p = directory / record['name']
        require(p.is_file() and not p.is_symlink(), 'Unsafe part')
        data = p.read_bytes()
        require(len(data) == record['size'] and digest(data) == record['sha256'], 'Damaged part: ' + p.name)
        blob = hashlib.sha1(b'blob ' + str(len(data)).encode() + b'\0' + data).hexdigest()
        require(blob == record['git_blob'], 'Unexpected Git blob: ' + p.name)
        chunks.append(data)
    data = b''.join(chunks)
    require(len(data) == pin['archive_size'] and digest(data) == pin['archive_sha256'], 'Wrong release archive')
    return data


def unpack(data, dest, names):
    allowed = {cache.REPORT, cache.RECEIPT, 'provenance.json'} | {f'{cache.AUDIO}/{n}.mp3' for n in names}
    with zipfile.ZipFile(io.BytesIO(data)) as z:
        members = z.infolist()
        require(len(members) == len(allowed) and {m.filename for m in members} == allowed, 'Wrong or duplicate ZIP inventory')
        require(sum(m.file_size for m in members) <= 20_000_000, 'Oversized package')
        for m in members:
            require(not m.is_dir() and not stat.S_ISLNK(m.external_attr >> 16) and not (m.flag_bits & 1)
                    and 0 < m.file_size <= 2_000_000, 'Unsafe ZIP member: ' + m.filename)
        for m in members:
            path = dest / m.filename
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_bytes(z.read(m))


def install(site, pin, directory=PARTS):
    root = site / 'chirp/soundborb'
    require(root.is_dir() and root.resolve().is_relative_to(site.resolve()), 'Missing built Soundborb')
    require(not any((root / n).exists() or (root / n).is_symlink() for n in (cache.AUDIO, cache.REPORT, cache.RECEIPT, 'provenance.json')), 'Expected fresh built site')
    names, manifest = cache.expected(root)
    inputs = pin['provenance']['inputs']
    expected_paths = {'chirp/soundborb/audio','chirp/soundborb/clips.json','chirp/soundborb/tags.json',
                      '.github/tests/soundborb-loudness.py','.github/tests/soundborb-integrity.json','.github/tests/soundborb-cache.py'}
    require(set(inputs) == expected_paths, 'Incomplete provenance')
    for path, expected in inputs.items():
        actual = subprocess.check_output(['git','rev-parse','HEAD:'+path], cwd=REPO, text=True).strip()
        require(actual == expected, 'Processing input changed; approve a new package: ' + path)
    data = assemble(directory, pin)
    with tempfile.TemporaryDirectory() as tmp:
        package = Path(tmp)
        unpack(data, package, names)
        require(cache.json_read(package / 'provenance.json') == pin['provenance'], 'Wrong release provenance')
        require(cache.sha(package / cache.RECEIPT) == pin['receipt_sha256'], 'Wrong release receipt')
        receipt = cache.json_read(package / cache.RECEIPT)
        require(receipt['key'] == pin['provenance']['cache_key'], 'Wrong generation key')
        require(cache.inventory(package, names, manifest) == receipt['files'], 'Wrong derivative digest')
        shutil.copytree(package / cache.AUDIO, root / cache.AUDIO)
        shutil.copy2(package / cache.REPORT, root / cache.REPORT)
        require(cache.inventory(root, names, manifest) == receipt['files'], 'Materialised release differs')
    require(cache.expected(root) == (names, manifest), 'Originals changed')
    print(f'PASS: immutable release installed; {len(names)} derivatives and report verified; originals unchanged; no FFmpeg required.')


def audit(site):
    # Regenerate independently in a disposable site using the approved recipe.
    # A new runner/encoder may not produce identical MP3 bytes; never replace
    # the pinned package automatically. Its bytes are verified separately.
    root = site / 'chirp/soundborb'
    names, manifest = cache.expected(root)
    approved = cache.inventory(root, names, manifest)
    with tempfile.TemporaryDirectory() as tmp:
        temporary = Path(tmp)
        source = temporary / 'chirp/soundborb'
        source.mkdir(parents=True)
        shutil.copytree(root / 'audio', source / 'audio')
        for name in ('clips.json', 'tags.json'):
            shutil.copy2(root / name, source / name)
        subprocess.run([sys.executable, str(TOOLS / 'soundborb-loudness.py'), str(temporary)], check=True)
        cache.inventory(source, names, manifest)
    require(cache.inventory(root, names, manifest) == approved, 'Published package changed during audit')
    print('PASS: full regeneration audit; pinned release unchanged.')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('site', type=Path)
    parser.add_argument('--audit', action='store_true')
    args = parser.parse_args()
    if args.audit:
        audit(args.site)
    else:
        pin = cache.json_read(PIN)
        require(pin['version'] == 1, 'Unknown release version')
        install(args.site, pin)
