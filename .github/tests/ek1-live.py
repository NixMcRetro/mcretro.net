#!/usr/bin/env python3
"""Verify the hosted EK-1 release and its source link."""
import hashlib
import json
from pathlib import Path
import subprocess
import time

pin = json.loads(Path(".github/ek1-release.json").read_text())
name = f"EK-1-v{pin['version']}-offline.zip"
base = "https://mcretro.net/projects/ek-1/"

def fetch(url):
    return subprocess.check_output(["curl", "--fail", "--location", "--silent", "--show-error",
                                    "--connect-timeout", "15", "--max-time", "60", url])

def check():
    html = fetch(base)
    label = "Source Code" if b">Source Code (v" in html else "Source code"
    hosted_link = f'<a href="./{name}">{label} (v{pin["version"]} ZIP)</a>'.encode()
    upstream_link = f'<a href="https://github.com/NixMcRetro/EK-1">{label}</a>'.encode()
    for path in pin["runtime"]:
        data = fetch(base + path)
        if path == "index.html":
            icons = b"<link rel=\"icon\" type=\"image/png\" sizes=\"32x32\" href=\"/assets/favicon/tab-32.png?v=rounded1\">\n<link rel=\"apple-touch-icon\" sizes=\"180x180\" href=\"/assets/favicon/apple-touch-icon.png?v=rounded1\">\n"
            assert data == html, "EK-1 entry point URLs differ"
            assert data.count(hosted_link) == 1, "Missing or duplicated EK-1 source link"
            assert data.count(icons + b"</head>") == 1, "Missing hosted EK-1 icons"
            data = data.replace(icons + b"</head>", b"</head>")
            data = data.replace(hosted_link, upstream_link)
            projects_link = b'href="https://mcretro.net/goodies/#projects"'
            assert data.count(projects_link) == 1, "Incorrect EK-1 return link"
            data = data.replace(projects_link, b'href="https://mcretro.net/goodies/"')
        assert hashlib.sha1(f"blob {len(data)}\0".encode() + data).hexdigest() == pin["files"][path]["git_blob"], path
    archive = fetch(base + name)
    checksum_file = fetch(base + name + ".sha256")
    for filename, data in ((name, archive), (name + ".sha256", checksum_file)):
        record = pin["release_assets"][filename]
        assert len(data) == record["size"], "Wrong live asset size: " + filename
        assert hashlib.sha256(data).hexdigest() == record["sha256"], "Wrong live asset digest: " + filename
    expected = checksum_file.decode()
    assert expected == f"{hashlib.sha256(archive).hexdigest()}  {name}\n"
    goodies = fetch("https://mcretro.net/goodies/").decode()
    assert "/projects/ek-1/" in goodies and "/goodies/ek-1/" not in goodies and "/homepages/ek-1/" not in goodies, "Incorrect Goodies link"
    for old_path in ("/goodies/ek-1/", "/homepages/ek-1/"):
        old_status = subprocess.check_output(["curl", "--silent", "--show-error", "--output", "/dev/null",
                                              "--write-out", "%{http_code}", "--connect-timeout", "15",
                                              "--max-time", "60", "https://mcretro.net" + old_path]).decode()
        assert old_status in ("404", "410"), "Obsolete EK-1 URL is still served or redirects: " + old_path + " " + old_status
    print(f"PASS: live EK-1 v{pin['version']}, all runtime files, checksum and Goodies link")

for attempt in range(5):
    try:
        check()
        break
    except (AssertionError, subprocess.CalledProcessError) as e:
        if attempt == 4:
            raise
        print(f"Live deployment not yet visible: {e}", flush=True)
        time.sleep(15)
