#!/usr/bin/env python3
"""Verify the current project locations without following redirects."""
import subprocess
import time

ROOT = "https://mcretro.net"
PROJECTS = ("modem", "goatpad", "lunchbeat", "geocities", "vrampage-md")

def status(path):
    return subprocess.check_output([
        "curl", "--silent", "--show-error", "--output", "/dev/null",
        "--write-out", "%{http_code}", "--connect-timeout", "15",
        "--max-time", "60", ROOT + path
    ]).decode()

def check():
    for name in PROJECTS:
        new = "/projects/" + name + "/"
        old = "/homepages/" + name + "/"
        result = status(new)
        if result != "200":
            raise ValueError(f"{new}: expected 200, got {result}")
        result = status(old)
        if result not in ("404", "410"):
            raise ValueError(f"{old}: expected 404 or 410 without redirect, got {result}")
    if status("/projects/sb-1/") != "200" or status("/chirp/soundborb/") != "200":
        raise ValueError("SoundBorb page migration not yet visible")
    for path in ("/chirp/listen/", "/chirp/listen/redirect.js", "/projects/sb-1/sounds.js", "/projects/sb-1/sampler.js", "/projects/sb-1/sampler.css"):
        if status(path) != "200":
            raise ValueError("Missing MMS-1 page or sampler asset: " + path)
    # The version-1 sample-bank contract remains at the established data URLs.
    for name in ("clips.json", "tags.json", "loudness.json"):
        if status("/chirp/soundborb/" + name) != "200":
            raise ValueError("Missing compatible SoundBorb data endpoint: " + name)
    print("PASS: project pages live; former homepage URLs retired without redirects")

for attempt in range(5):
    try:
        check()
        break
    except (ValueError, subprocess.CalledProcessError) as error:
        if attempt == 4:
            raise
        print(f"Live deployment not yet visible: {error}", flush=True)
        time.sleep(15)
