"""Rebuild sounds.js from the approved original MP3s. Run in the site repo
with FFmpeg, NumPy and SciPy. Review the generated labels before copying
projects/sb-1/sounds.js into SU-1 and EK-1. This never changes the recording
manifest, dispositions or normalised release. No audio is uploaded.

Each 20 ms window advances by 5 ms. Count smoothed envelope peaks and
measure spectral concentration, centroid and dominant-frequency motion
above the noise floor. Existing source tags provide broad context. These
descriptions are estimates of audible features, not speaker identities.
"""

import collections
import concurrent.futures
import csv
import json
from pathlib import Path
import subprocess
import sys

import numpy as np
from scipy.signal import find_peaks, stft
from scipy.ndimage import gaussian_filter1d

root = Path("chirp/soundborb")
tags = json.loads((root / "tags.json").read_text())["clips"]
clips = [
    c
    for c in json.loads((root / "clips.json").read_text())["clips"]
    if tags[c["id"]]["disposition"] == "keep"
]


def measure(c):
    t = tags[c["id"]]
    if c["src"] != "audio/" + c["id"] + ".mp3" or Path(c["id"]).name != c["id"]:
        raise ValueError("Invalid audio path for " + c["id"])
    raw = subprocess.check_output(
        [
            "ffmpeg",
            "-v",
            "error",
            "-threads",
            "1",
            "-i",
            str(root / c["src"]),
            "-ac",
            "1",
            "-ar",
            "24000",
            "-f",
            "f32le",
            "-",
        ]
    )
    x = np.frombuffer(raw, dtype="<f4")
    f, _, s = stft(x, 24000, nperseg=480, noverlap=360, nfft=960)
    s = abs(s[(f >= 175) & (f <= 10000)]) ** 2
    f = f[(f >= 175) & (f <= 10000)]
    env = np.sqrt(s.sum(axis=0))
    if not np.isfinite(env).all() or env.max() <= 0:
        raise ValueError("Empty or invalid audio for " + c["id"])
    env /= env.max()
    # Restrict pitch and spectral measurements to frames within 16 dB of peak energy.
    a = np.where(env > 0.16)[0]
    w = env[a] ** 2
    w /= w.sum()
    p = s[:, a] / s[:, a].sum(axis=0)
    peak = f[p.argmax(axis=0)]
    centre = w @ (f @ p)
    tone = w @ np.array([np.max(col[2:] + col[1:-1] + col[:-2]) for col in p.T])
    peaks = find_peaks(
        gaussian_filter1d(env, 2.1), height=0.18, distance=10, prominence=0.12
    )[0]
    pitch = int(np.median(peak))
    dev = np.percentile(peak, 75) - np.percentile(peak, 25)
    k = max(2, len(a) // 3)
    shift = np.median(peak[-k:]) - np.median(peak[:k])
    return dict(
        id=c["id"],
        number=t["number"],
        collection=c["collection"],
        tag=t["categories"][0],
        duration=c["duration"],
        active=round(len(a) * 0.005, 3),
        span=round(float((a[-1] - a[0] + 1) * 0.005), 3),
        pulses=max(1, len(peaks)),
        centre=round(centre),
        tone=round(float(tone), 3),
        pitch=pitch,
        spread=int(dev),
        shift=int(shift),
    )


with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:
    rows = list(pool.map(measure, clips))


def classify(r):
    """Describe active typical hit and its texture. Pulse count takes precedence
    over length or pitch motion. Keep recognisable source tags where available.
    """
    tag = r["tag"]
    pulses, active, centre, pitch, concentration, shift = (
        r[k] for k in ("pulses", "active", "centre", "pitch", "tone", "shift")
    )
    if tag == "Humans":
        group, word = "Voices", "Voice"
    elif tag == "Clicks":
        group, word = "Clicks", "Click"
    elif tag == "Kissy Noises":
        group, word = "Kisses", "Kiss"
    elif tag == "Purrs":
        group, word = "Purrs", "Purr"
    elif tag in ["Crunch Noises", "Other Sounds"]:
        group, word = (
            ("Rustles", "Rustle")
            if (active > 0.35 or centre > 3500) and concentration < 0.2
            else ("Crunches", "Crunch")
        )
    elif tag == "Squawks & Squeals":
        group, word = (
            ("Squeals", "Squeal")
            if concentration > 0.32 or pitch > 3500
            else ("Squawks", "Squawk")
        )
    elif (concentration >= 0.3 and pitch > 1600) or (
        pitch >= 3600 and concentration > 0.22
    ):
        group, word = "Whistles", "Whistle"
    elif pulses >= 3 and active > 0.23 and tag != "Chirps":
        group, word = "Chatter", "Chatter"
    elif active > 0.27 and centre > 3700:
        group, word = "Squeals", "Squeal"
    elif active > 0.33 and concentration < 0.18:
        group, word = "Squawks", "Squawk"
    else:
        group, word = "Chirps", "Chirp"
    percussive = group in ["Clicks", "Crunches", "Rustles", "Kisses"]
    if pulses >= 4:
        label = "Rapid" if r["span"] / pulses < 0.16 else "Rolling"
    elif pulses == 3:
        label = "Triple"
    elif pulses == 2:
        label = "Double"
    elif active < 0.115:
        label = "Short"
    elif active > 0.45:
        label = "Long"
    elif not percussive and abs(shift) > 550:
        label = "Rising" if shift > 0 else "Falling"
    elif centre > 3300:
        label = "Bright"
    elif centre < 1600:
        label = "Low"
    elif concentration < 0.14:
        label = "Raspy" if not percussive else "Dry"
    elif concentration > 0.27:
        label = "Clear"
    else:
        label = "Single"
    return group, label + " " + word


groups = [
    "Chirps",
    "Whistles",
    "Chatter",
    "Squawks",
    "Squeals",
    "Kisses",
    "Purrs",
    "Clicks",
    "Crunches",
    "Rustles",
    "Voices",
]
table = {}
for r in rows:
    g, description = classify(r)
    if g not in groups or r["id"] in table:
        raise ValueError("Unexpected group or duplicate ID for " + r["id"])
    table[r["id"]] = [r["number"], g, description]
    r["group"] = g
    r["name"] = description
text = """// SoundBorb recording labels. Generated by mcretro.net/.github/tools/sound-names.py.
// The approved manifest and dispositions remain authoritative for playback.
(() => {
  const groups = %s;
  const names = {
%s
  };
  function lookup(id, number) {
    const row = Object.prototype.hasOwnProperty.call(names,id) && names[id];
    if (!row || row[0] !== number) return null;
    const [,group,label] = row;
    return {group,label,name:'#'+String(number).padStart(3,'0')+' '+label};
  }
  globalThis.SoundBorbNames = Object.freeze({groups:Object.freeze(groups),lookup});
})();
""" % (
    json.dumps(groups),
    ",\n".join("    " + json.dumps(k) + ": " + json.dumps(v) for k, v in table.items()),
)
Path("projects/sb-1/sounds.js").write_text(text)
if "--csv" in sys.argv:
    with open("SoundBorb-catalogue.csv", "w", newline="") as fp:
        w = csv.DictWriter(
            fp,
            fieldnames=[
                "number",
                "name",
                "group",
                "id",
                "collection",
                "tag",
                "duration",
                "active",
                "span",
                "pulses",
                "centre",
                "tone",
                "pitch",
                "spread",
                "shift",
            ],
        )
        w.writeheader()
        w.writerows(rows)
print(collections.Counter(r["group"] for r in rows))
