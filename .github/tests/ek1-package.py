#!/usr/bin/env python3
"""Publish the pinned EK-1 release with a source link on its hosted page."""
import hashlib
import io
import json
from pathlib import Path, PurePosixPath
import re
import shutil
import stat
import subprocess
import sys
import tempfile
import zipfile

PIN = json.loads(Path(".github/ek1-release.json").read_text())
VERSION = PIN["version"]
if not re.fullmatch(r"[0-9]+\.[0-9]+\.[0-9]+", VERSION):
    raise ValueError("Use a final release number such as 1.2.3")
COMMIT = PIN["source_commit"]
NAME = f"EK-1-v{VERSION}-offline.zip"
PREFIX = f"EK-1-v{VERSION}/"
BASE = "https://github.com/NixMcRetro/EK-1/releases/download/v" + VERSION + "/"

def require(condition, message):
    if not condition:
        raise ValueError(message)

def fetch(url, destination):
    subprocess.run(["curl", "--fail", "--location", "--retry", "3",
                    "--retry-delay", "2", "--connect-timeout", "20",
                    "--max-time", "120", "--max-filesize", "25000000",
                    "--output", str(destination), url], check=True)

def digest(data):
    return hashlib.sha256(data).hexdigest()

def verify_release_asset(path):
    require(path.is_file() and not path.is_symlink(), "Unsafe release asset: " + path.name)
    record = PIN["release_assets"][path.name]
    require(path.stat().st_size == record["size"], "Release asset size mismatch: " + path.name)
    require(digest(path.read_bytes()) == record["sha256"], "Release asset digest mismatch: " + path.name)

def blob(data):
    return hashlib.sha1(f"blob {len(data)}\0".encode() + data).hexdigest()

def verify_archive(archive):
    expected = PIN["files"]
    with zipfile.ZipFile(archive) as z:
        require(z.comment.decode("ascii") == COMMIT, "Wrong git archive commit")
        actual = {}
        for member in z.infolist():
            name = member.filename
            require(name.startswith(PREFIX) and "\\" not in name, "Unexpected ZIP path")
            relative = name[len(PREFIX):]
            p = PurePosixPath(relative)
            require(not p.is_absolute() and ".." not in p.parts, "Unsafe ZIP path")
            require(not stat.S_ISLNK(member.external_attr >> 16), "Unexpected symlink")
            if member.is_dir():
                continue
            require(relative in expected and relative not in actual, "Unexpected/duplicate file: " + relative)
            record = expected[relative]
            require(member.file_size == record["size"], "Unexpected file size: " + relative)
            data = z.read(member)
            require(blob(data) == record["git_blob"], "Wrong source bytes: " + relative)
            actual[relative] = data
        require(set(actual) == set(expected), "Incomplete corresponding source")
    return actual

def hosted_index(html):
    icons = b"<link rel=\"icon\" type=\"image/png\" sizes=\"32x32\" href=\"/assets/favicon/tab-32.png?v=rounded1\">\n<link rel=\"apple-touch-icon\" sizes=\"180x180\" href=\"/assets/favicon/apple-touch-icon.png?v=rounded1\">\n"
    require(html.count(b"</head>") == 1, "Expected one instrument head")
    html = html.replace(b"</head>", icons + b"</head>")
    # Keep the offline package intact and return from the hosted instrument to Projects.
    html = html.replace(b'href="https://mcretro.net/goodies/"',
                        b'href="https://mcretro.net/goodies/#projects"')
    # Retain the release's own capitalisation, including earlier packages.
    label = 'Source Code' if b'>Source Code</a>' in html else 'Source code'
    upstream_link = f'<a href="https://github.com/NixMcRetro/EK-1">{label}</a>'.encode()
    require(html.count(upstream_link) == 1, "Expected one EK-1 source link")
    return html.replace(upstream_link, f'<a href="./{NAME}">{label} (v{VERSION} ZIP)</a>'.encode())

def verify_site(site):
    require(not (Path(site) / "homepages/ek-1").exists(), "Obsolete EK-1 homepage path must not be published")
    require(not (Path(site) / "goodies/ek-1").exists(), "Obsolete EK-1 path must not be published")
    dest = Path(site) / "projects/ek-1"
    for filename in (NAME, NAME + ".sha256"):
        verify_release_asset(dest / filename)
    source = verify_archive(dest / NAME)
    checksum = digest((dest / NAME).read_bytes())
    require((dest / (NAME + ".sha256")).read_text() == f"{checksum}  {NAME}\n", "Wrong mirrored checksum")
    expected = set(PIN["runtime"]) | {NAME, NAME + ".sha256"}
    paths = {p.relative_to(dest).as_posix() for p in dest.rglob("*") if p.is_file()}
    require(paths == expected, "Unexpected or missing hosted files")
    source["index.html"] = hosted_index(source["index.html"])
    for name in PIN["runtime"]:
        require((dest / name).read_bytes() == source[name], "Hosted file differs: " + name)
    html = source["index.html"].decode()
    require(f"v{VERSION}" in html and html.startswith("<!doctype html>"), "Wrong standalone entrypoint")
    for ref in re.findall(r'(?:src|href)="(\./[^"]+)"', html):
        require(ref[2:] in expected, "Unpublished local dependency: " + ref)
    print(f"PASS: EK-1 v{VERSION}: verified hosted files, source link and complete corresponding source.")

def assemble_bundle(directory, pin):
    require(directory.is_dir() and not directory.is_symlink(), "Missing or unsafe local release directory")
    records = pin["parts"]
    require(records and [r["name"] for r in records] == [f"part-{i:02}" for i in range(len(records))],
            "Wrong bundle part sequence")
    require({p.name for p in directory.iterdir()} == {r["name"] for r in records}, "Wrong bundle part inventory")
    chunks = []
    for record in records:
        p = directory / record["name"]
        require(p.is_file() and not p.is_symlink(), "Unsafe bundle part")
        data = p.read_bytes()
        require(len(data) == record["size"] and digest(data) == record["sha256"]
                and blob(data) == record["git_blob"], "Bundle part differs: " + p.name)
        chunks.append(data)
    data = b"".join(chunks)
    require(len(data) == pin["bundle_size"] and digest(data) == pin["bundle_sha256"], "Local release bundle differs")
    return data


def unpack_bundle(data, destination):
    expected = PIN["release_assets"]
    with zipfile.ZipFile(io.BytesIO(data)) as z:
        members = z.infolist()
        require(len(members) == len(expected) and {m.filename for m in members} == set(expected),
                "Unexpected, missing or duplicate bundle member")
        for m in members:
            require(not m.is_dir() and not stat.S_ISLNK(m.external_attr >> 16) and not (m.flag_bits & 1),
                    "Unsafe bundle member")
            require(m.file_size == expected[m.filename]["size"], "Wrong bundle member size")
            data = z.read(m)
            require(digest(data) == expected[m.filename]["sha256"], "Bundle member digest mismatch")
            (destination / m.filename).write_bytes(data)


def local_release(destination):
    pin_path = Path(".github/ek1-local-release.json")
    require(pin_path.is_file() and not pin_path.is_symlink(), "Missing local release pin")
    pin = json.loads(pin_path.read_text())
    require(pin["format"] == 1 and pin["version"] == VERSION and pin["source_commit"] == COMMIT,
            "Local release pin does not match approved release")
    require(re.fullmatch(r"\d+\.\d+\.\d+", VERSION) is not None, "Unsafe release version")
    directory = Path(".github/assets") / f"ek1-v{VERSION}"
    data = assemble_bundle(directory, pin)
    unpack_bundle(data, destination)


def verify_assets(directory):
    for filename in (NAME, NAME + ".sha256"):
        verify_release_asset(directory / filename)
    archive = directory / NAME
    checksum = digest(archive.read_bytes())
    require((directory / (NAME + ".sha256")).read_text() == f"{checksum}  {NAME}\n", "Release checksum mismatch")
    return verify_archive(archive)


def audit_upstream(site):
    # Check the independent public release without changing the built site.
    verify_site(site)
    with tempfile.TemporaryDirectory() as tmp:
        directory = Path(tmp)
        for filename in (NAME, NAME + ".sha256"):
            fetch(BASE + filename, directory / filename)
        verify_assets(directory)
        for filename in (NAME, NAME + ".sha256"):
            require((directory / filename).read_bytes() == (Path(site) / "projects/ek-1" / filename).read_bytes(),
                    "Public release differs from local package")
    print(f"PASS: upstream EK-1 v{VERSION} assets match the immutable local release.")


def install(site):
    dest = Path(site) / "projects/ek-1"
    require(not dest.exists(), "Refusing to overwrite a pre-existing EK-1 directory")
    with tempfile.TemporaryDirectory() as tmp:
        temp = Path(tmp)
        local_release(temp)
        data = verify_assets(temp)
        data["index.html"] = hosted_index(data["index.html"])
        print(f"PASS: exact local EK-1 v{VERSION} release verified; no upstream download.")
        dest.mkdir(parents=True)
        for name in PIN["runtime"]:
            path = dest / name
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_bytes(data[name])
        for name in (NAME, NAME + ".sha256"):
            shutil.copyfile(temp / name, dest / name)
    verify_site(site)

if __name__ == "__main__":
    commands = {"install": install, "verify": verify_site, "audit-upstream": audit_upstream}
    if len(sys.argv) != 3 or sys.argv[1] not in commands:
        raise SystemExit("Usage: ek1-package.py install|verify|audit-upstream SITE")
    commands[sys.argv[1]](sys.argv[2])
