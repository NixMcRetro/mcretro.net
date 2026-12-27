#!/usr/bin/env python3
"""Verify the hosted package against independently reviewed source identity."""
import hashlib
import io
import json
from pathlib import Path, PurePosixPath
import re
import stat
import sys
import zipfile

RUNTIME = {
    'index.html', 'style.css', 'app.js', 'framebuffer.js', 'rgb-encoder.js',
    'circuit-config.js', 'experiment-comparison.js', 'cartridges.js',
    'cartridges.json', 'core/genplus.js', 'core/genplus.wasm', 'build-info.json',
    'SHA256SUMS.txt', 'source-and-licences.html',
}


def digest(data):
    return hashlib.sha256(data).hexdigest()


def safe_name(name):
    path = PurePosixPath(name)
    return (name and not path.is_absolute() and path.as_posix() == name
            and not any(part in {'', '.', '..'} for part in path.parts)
            and '\\' not in name and ':' not in name)


def require(condition, reason):
    if not condition:
        raise ValueError(reason)


def strip_stylesheet_documentation(data):
    """Remove only standalone CSS-DOC comment tokens, never strings or old comments."""
    pieces = []
    i = start = 0
    quote = None
    while i < len(data):
        char = data[i:i+1]
        if char == bytes([92]):
            i += 2
            continue
        if quote:
            if char == quote:
                quote = None
            i += 1
            continue
        if char in (b'"', b"'"):
            quote = char
            i += 1
            continue
        if data.startswith(b'/*', i):
            end = data.find(b'*/', i+2)
            require(end >= 0, 'Unterminated stylesheet comment')
            end += 2
            if (data.startswith(b'/* CSS-DOC:', i)
                    and (i == 0 or data[i-1:i] == bytes([10]))
                    and data[end:end+1] == bytes([10])):
                pieces.append(data[start:i])
                start = end + 1
            i = end
            continue
        i += 1
    pieces.append(data[start:])
    return b''.join(pieces)


def verify(site, pin_path):
    site = Path(site)
    pin = json.loads(Path(pin_path).read_text())
    info = json.loads((site / 'build-info.json').read_text())
    manifest = json.loads((site / 'cartridges.json').read_text())
    version = pin['version']
    beta_version = pin.get('beta_version')
    require(isinstance(version, str) and re.fullmatch(r'[0-9]+\.[0-9]+\.[0-9]+', version),
            'Invalid reviewed application version')
    require(beta_version is None or (isinstance(beta_version, str)
            and re.fullmatch(r'[0-9]+\.[0-9]+\.[0-9]+[a-z]', beta_version)),
            'Invalid reviewed beta version')
    require(info['application_version'] == info['version'] == version, 'Application version differs from reviewed pin')
    require(info.get('beta_version') == beta_version, 'Beta version differs from reviewed pin')
    require(info['source_commit'] == pin['source_commit'], 'Source commit differs from reviewed pin')
    release_version = beta_version or version
    archive_name = f'VRAMpage-MD-v{release_version}-corresponding-source.zip'
    source_name = f'source/{archive_name}'
    require(info['source_archive']['path'] == source_name, 'Unexpected source archive path')
    source = (site / source_name).read_bytes()
    require(len(source) <= 32 * 1024 * 1024, 'Source archive too large')
    require(digest(source) == pin['source_archive_sha256'] == info['source_archive']['sha256'], 'Source archive differs from reviewed SHA-256')
    roms = manifest['cartridges']
    require(manifest['schemaVersion'] == 1 and len(roms) > 0, 'Invalid cartridge manifest')
    require(len({cart['id'] for cart in roms}) == len(roms), 'Duplicate cartridge ID')
    require(manifest['defaultCartridge'] in {cart['id'] for cart in roms}, 'Unapproved default cartridge')
    reviewed_cartridges = pin.get('cartridges')
    if beta_version is not None:
        require(reviewed_cartridges is not None, 'Beta cartridge inventory must be reviewed')
    if reviewed_cartridges is not None:
        require(manifest['defaultCartridge'] == reviewed_cartridges['default']
                and {cart['id']: cart['version'] for cart in roms} == reviewed_cartridges['versions'],
                'Cartridge versions or default differ from reviewed pin')
    approved_paths = set()
    for cart in roms:
        path = cart['path']
        require(cart['approved'] is True and safe_name(path) and path.startswith('demo/'), 'Unapproved cartridge or unsafe path')
        require(path not in approved_paths, 'Duplicate cartridge path')
        approved_paths.add(path)
        data = (site / path).read_bytes()
        require(len(data) == cart['size'] and digest(data) == cart['sha256'], f'Cartridge identity mismatch: {path}')
    paths = set()
    for file in site.rglob('*'):
        require(not file.is_symlink(), f'Symlink in website package: {file}')
        if file.is_file():
            paths.add(file.relative_to(site).as_posix())
    require(paths == RUNTIME | approved_paths | {source_name}, 'Missing or unexpected website files, including unapproved ROMs')
    checksums = (site / 'SHA256SUMS.txt').read_bytes()
    if pin.get('hosted_icons_checksums_sha256'):
        # Check the hosted list, then reproduce the pinned upstream list by
        # removing only the two exact icon declarations from each HTML page.
        require(digest(checksums) == pin['hosted_icons_checksums_sha256'], 'Hosted package checksums differ from reviewed pin')
        icons = b"\n<link rel=\"icon\" type=\"image/png\" sizes=\"32x32\" href=\"/assets/favicon/tab-32.png?v=rounded1\">\n<link rel=\"apple-touch-icon\" sizes=\"180x180\" href=\"/assets/favicon/apple-touch-icon.png?v=rounded1\">"
        for name in ('index.html', 'source-and-licences.html'):
            page = (site / name).read_bytes()
            require(page.count(icons) == 1, 'Missing hosted icons in ' + name)
            entry = (digest(page) + '  ' + name).encode()
            original = (digest(page.replace(icons, b'')) + '  ' + name).encode()
            require(checksums.count(entry) == 1, 'Missing hosted checksum for ' + name)
            checksums = checksums.replace(entry, original)
    approved = pin.get('stylesheet_documentation')
    if approved:
        # The hosted variant may differ from the reviewed release only by
        # explicitly pinned documentation comments in style.css. The public
        # checksum list still describes the actual served bytes.
        require(digest(checksums) == approved['hosted_checksums_sha256'],
                'Package checksums differ from reviewed pin')
        release_entry = (approved['release_sha256'] + '  style.css').encode('ascii')
        hosted_entry = (approved['hosted_sha256'] + '  style.css').encode('ascii')
        require(checksums.count(hosted_entry) == 1, 'Missing approved stylesheet checksum')
        require(digest(checksums.replace(hosted_entry, release_entry, 1)) == pin['checksums_sha256'],
                'Non-stylesheet checksums differ from reviewed release')
        css = (site / 'style.css').read_bytes()
        require(digest(css) == approved['hosted_sha256'], 'Package checksum mismatch: style.css')
        require(digest(strip_stylesheet_documentation(css)) == approved['release_sha256'],
                'Stylesheet differs from release beyond documentation comments')
    else:
        require(digest(checksums) == pin['checksums_sha256'], 'Package checksums differ from reviewed pin')
    sums = {}
    for line in (site / 'SHA256SUMS.txt').read_text().splitlines():
        match = re.fullmatch(r'([0-9a-f]{64})  ([A-Za-z0-9_./-]+)', line)
        require(match is not None, 'Invalid package checksum line')
        checksum, name = match.groups()
        require(safe_name(name) and name not in sums, 'Unsafe or duplicate checksum path')
        sums[name] = checksum
    require(set(sums) == paths - {'SHA256SUMS.txt'}, 'Checksums do not cover the exact package')
    for name, checksum in sums.items():
        require(digest((site / name).read_bytes()) == checksum, f'Package checksum mismatch: {name}')
    with zipfile.ZipFile(io.BytesIO(source)) as archive:
        members = archive.infolist()
        names = [member.filename for member in members]
        require(len(names) == len(set(names)) and len(names) <= 4000, 'Duplicate or excessive source entries')
        require(sum(member.file_size for member in members) <= 64 * 1024 * 1024, 'Excessive expanded source size')
        for member in members:
            require(safe_name(member.filename) and not member.is_dir()
                    and not stat.S_ISLNK(member.external_attr >> 16), 'Unsafe source archive entry')
        source_info = json.loads(archive.read('SOURCE-INFO.json'))
        require(source_info['version'] == version and source_info['source_commit'] == pin['source_commit'],
                'Source identity mismatch')
        require(source_info.get('beta_version') == beta_version, 'Source beta version differs from reviewed pin')
        require(source_info['core_sha256'] == info['core_sha256'], 'Source and runtime core metadata differ')
        require(set(names) == set(source_info['files']) | {'SOURCE-INFO.json'}, 'Source inventory mismatch')
        for name, checksum in source_info['files'].items():
            require(digest(archive.read(name)) == checksum, f'Source checksum mismatch: {name}')
        required = {
            'REBUILD.txt', 'emulator/BUILDING.txt', 'emulator/wasm-genplus/CMakeLists.txt',
            'emulator/wasm-genplus/src/main/c/core/m68k/m68k.h',
            'emulator/wasm-genplus/src/main/c/core/ntsc/license.txt',
            'project/THIRD-PARTY-NOTICES.md', 'project/demo-cart/CARTRIDGE-NOTICES.md',
            'project/licences/EMSCRIPTEN-LICENSE.txt', 'project/licences/MUSL-COPYRIGHT.txt',
            'project/licences/LLVM-COMPILER-RT-LICENSE.txt', 'project/licences/LINKED-SYSTEM-NOTICES.txt',
        }
        require(required <= set(names), 'Missing corresponding source or licence text')
        for name, checksum in info['core_sha256'].items():
            data = (site / 'core' / name).read_bytes()
            require(digest(data) == checksum and data == archive.read('runtime/core/' + name), 'Compiled core does not match corresponding source')
        require((site / 'cartridges.json').read_bytes() == archive.read('project/site/cartridges.json'), 'Manifest differs from reviewed source')
        if beta_version is not None:
            require((site / 'index.html').read_bytes() == archive.read('project/site/index.html'),
                    'Beta index differs from corresponding source')
        require(b'GNU LESSER GENERAL PUBLIC LICENSE' in archive.read('emulator/wasm-genplus/src/main/c/core/ntsc/license.txt'), 'Missing full LGPL licence')
    require((site / 'core/genplus.wasm').read_bytes().startswith(b'\0asm\x01\0\0\0'), 'Invalid WebAssembly module header')
    html = (site / 'index.html').read_text()
    page = (site / 'source-and-licences.html').read_text()
    require('href="source-and-licences.html"' in html, 'Missing source/licence page link')
    require('href="' + source_name + '"' in page, 'Missing same-origin corresponding-source link')
    if beta_version is not None:
        mirror = f'https://github.com/NixMcRetro/VRAMpage-MD/releases/download/v{release_version}/{archive_name}'
        require(f'href="{mirror}"' in page, 'Missing exact GitHub beta source mirror link')
        require(re.search(r'<span id="releaseFooter">[^<]* v' + re.escape(beta_version) + r'</span>', html),
                'Missing reviewed beta version in the footer')
    require('GNU LESSER GENERAL PUBLIC LICENSE' in page and 'Karl Stenerud' in page, 'Missing readable library notices')
    return len(paths)


if __name__ == '__main__':
    count = verify(sys.argv[1] if len(sys.argv) > 1 else 'projects/vrampage-md', '.github/vrampage-release.json')
    print(f'Verified {count} website files, approved ROMs, exact source/runtime and all SHA-256 checksums.')
