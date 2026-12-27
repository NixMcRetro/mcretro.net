#!/usr/bin/env python3
"""Install the pinned SU-1 release with a source link on its hosted page."""
import hashlib
import io
import json
from pathlib import Path, PurePosixPath
import re
import stat
import subprocess
import sys
import time
import zipfile

ROOT = Path(__file__).resolve().parents[2]
PIN = json.loads((ROOT / ".github/su1-release.json").read_text())
VERSION = PIN["version"]
if not re.fullmatch(r"[0-9]+\.[0-9]+\.[0-9]+", VERSION):
    raise ValueError("Use a final release number such as 1.2.3")
NAME = f"SU-1-v{VERSION}-offline.zip"
NAMES = (NAME, NAME + ".sha256")
LOCAL = ROOT / ".github/assets" / f"su1-v{VERSION}"
PREFIX = "StepUp-SU-1/"
BASE = "https://mcretro.net/projects/su-1/"
UPSTREAM = f"https://github.com/NixMcRetro/SU-1/releases/download/v{VERSION}/"

def require(condition, message):
    if not condition:
        raise ValueError(message)

def digest(data):
    return hashlib.sha256(data).hexdigest()

def blob(data):
    return hashlib.sha1(f"blob {len(data)}\0".encode() + data).hexdigest()

def fetch(url):
    return subprocess.check_output(["curl", "--fail", "--location", "--silent",
                                    "--show-error", "--connect-timeout", "15",
                                    "--max-time", "60", url])

def verify_assets(assets):
    for name in NAMES:
        data, record = assets[name], PIN["release_assets"][name]
        require(len(data) == record["size"], "Wrong release asset size: " + name)
        require(digest(data) == record["sha256"], "Wrong release asset digest: " + name)
    require(assets[NAMES[1]] == f"{digest(assets[NAME])}  {NAME}\n".encode(),
            "Wrong release checksum")
    source = {}
    with zipfile.ZipFile(io.BytesIO(assets[NAME])) as archive:
        require(archive.comment == PIN["source_commit"].encode(), "Wrong source commit")
        for member in archive.infolist():
            name = member.filename
            require(name.startswith(PREFIX) and "\\" not in name, "Unexpected ZIP path")
            relative = name[len(PREFIX):]
            path = PurePosixPath(relative)
            require(not path.is_absolute() and ".." not in path.parts, "Unsafe ZIP path")
            require(not stat.S_ISLNK(member.external_attr >> 16), "Unexpected symlink")
            require(not member.flag_bits & 1, "Unexpected encrypted member")
            if member.is_dir():
                continue
            require(relative in PIN["files"] and relative not in source,
                    "Unexpected or duplicate source file: " + relative)
            record = PIN["files"][relative]
            require(member.file_size == record["size"], "Wrong source size: " + relative)
            data = archive.read(member)
            require(blob(data) == record["git_blob"], "Wrong source bytes: " + relative)
            source[relative] = data
    require(set(source) == set(PIN["files"]), "Incomplete corresponding source")
    require(set(PIN["runtime"]) <= set(source), "Unknown runtime file")
    return source

def local_assets():
    return {name: (LOCAL / name).read_bytes() for name in NAMES}

def hosted_index(html):
    icons = b"<link rel=\"icon\" type=\"image/png\" sizes=\"32x32\" href=\"/assets/favicon/tab-32.png?v=rounded1\">\n<link rel=\"apple-touch-icon\" sizes=\"180x180\" href=\"/assets/favicon/apple-touch-icon.png?v=rounded1\">\n"
    require(html.count(b"</head>") == 1, "Expected one instrument head")
    html = html.replace(b"</head>", icons + b"</head>")
    # Keep the offline package intact and return from the hosted instrument to Projects.
    html = html.replace(b'href="https://mcretro.net/goodies/"',
                        b'href="https://mcretro.net/goodies/#projects"')
    # Retain the release's own capitalisation, including earlier packages.
    label = 'Source Code' if b'>Source Code</a>' in html else 'Source code'
    source_link = f'<a href="https://github.com/NixMcRetro/SU-1">{label}</a>'.encode()
    if source_link in html:
        require(html.count(source_link) == 1, "Expected one SU-1 source link")
        return html.replace(source_link, f'<a href="./{NAME}">{label} (v{VERSION} ZIP)</a>'.encode())
    # Older releases have no source link in the footer.
    closing_main = b"\n</main>"
    require(html.count(closing_main) == 1, "Expected one SU-1 main closing tag")
    link = f'\n <p><a href="./{NAME}">{label} (v{VERSION} ZIP)</a></p>'.encode()
    return html.replace(closing_main, link + closing_main)

def verify_site(site):
    require(not (site / "homepages/su-1").exists(), "Obsolete SU-1 path must not be published")
    dest = site / "projects/su-1"
    assets = {name: (dest / name).read_bytes() for name in NAMES}
    source = verify_assets(assets)
    expected = set(PIN["runtime"]) | set(NAMES)
    actual = {p.relative_to(dest).as_posix() for p in dest.rglob("*") if p.is_file()}
    require(actual == expected, "Unexpected or missing hosted files")
    source["index.html"] = hosted_index(source["index.html"])
    for name in PIN["runtime"]:
        require((dest / name).read_bytes() == source[name], "Changed hosted file: " + name)
    print(f"PASS: SU-1 v{VERSION}, verified hosted files, source link, complete source and checksum")

def install(site):
    assets = local_assets()
    source = verify_assets(assets)
    source["index.html"] = hosted_index(source["index.html"])
    dest = site / "projects/su-1"
    require(not dest.exists(), "SU-1 destination already exists")
    for name, data in {**assets, **{p: source[p] for p in PIN["runtime"]}}.items():
        target = dest / name
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_bytes(data)
    verify_site(site)

def audit_upstream():
    assets = {name: fetch(UPSTREAM + name) for name in NAMES}
    verify_assets(assets)
    require(assets == local_assets(), "Public release differs from local pin")
    print(f"PASS: public SU-1 v{VERSION} release and checksum match the local package")

def live():
    assets = {name: fetch(BASE + name) for name in NAMES}
    source = verify_assets(assets)
    source["index.html"] = hosted_index(source["index.html"])
    entry = fetch(BASE)
    require(entry == source["index.html"], "Wrong live entry point")
    for name in PIN["runtime"]:
        require(fetch(BASE + name) == source[name], "Changed live file: " + name)
    goodies = fetch("https://mcretro.net/goodies/").decode()
    require('href="/projects/su-1/"' in goodies, "Missing live Goodies link")
    require(f'href="./{NAME}"'.encode() in entry, "Missing source link on the live SU-1 page")
    require('href="/homepages/su-1/' not in goodies, "Obsolete Goodies link")
    old_status = subprocess.check_output(["curl", "--silent", "--show-error", "--output", "/dev/null",
                                          "--write-out", "%{http_code}", "--connect-timeout", "15",
                                          "--max-time", "60", "https://mcretro.net/homepages/su-1/"]).decode()
    require(old_status in ("404", "410"), "Obsolete SU-1 URL is still served or redirects: " + old_status)
    print(f"PASS: live SU-1 v{VERSION}, all runtime bytes, source archive, checksum and Goodies links")

if __name__ == "__main__":
    command = sys.argv[1:]
    if len(command) == 2 and command[0] in ("install", "verify"):
        {"install": install, "verify": verify_site}[command[0]](Path(command[1]))
    elif command == ["audit-upstream"]:
        audit_upstream()
    elif command == ["live"]:
        for attempt in range(5):
            try:
                live()
                break
            except (ValueError, subprocess.CalledProcessError) as error:
                if attempt == 4:
                    raise
                print(f"Live deployment not yet visible: {error}", flush=True)
                time.sleep(15)
    else:
        raise SystemExit("Usage: su1-package.py install|verify SITE, audit-upstream, or live")
