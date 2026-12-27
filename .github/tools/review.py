"""Build an offline SoundBorb reviewer or check and apply an exported review."""
import argparse
import base64
import hashlib
import json
from pathlib import Path
import re

SITE = Path(__file__).resolve().parents[2]
TEMPLATES = Path(__file__).parent / 'sound-review'
LIBRARY = SITE / 'chirp/soundborb'
LABELS = SITE / 'projects/sb-1/sounds.js'
APPROVED = TEMPLATES / 'approved.json'


def check(ok, message):
    if not ok:
        raise ValueError(message)


def clean(s):
    return (isinstance(s, str) and s and s == s.strip() and s.isprintable()
            and len(s.encode('utf-16-le')) <= 80 and not re.search('[·•–—…]', s))


def verify(groups, names):
    tags = json.loads((LIBRARY / 'tags.json').read_text())['clips']
    expected = {k: t['number'] for k, t in tags.items() if t['disposition'] == 'keep'}
    check(isinstance(groups, list) and groups and all(map(clean, groups))
          and len(set(g.lower() for g in groups)) == len(groups), 'Invalid categories')
    check(set(names) == set(expected), 'Recording IDs do not match the approved library')
    for key, (number, category, label, *aliases) in names.items():
        check(type(number) is int and number == expected[key] and category in groups and clean(label)
              and all(map(clean, aliases)), 'Invalid recording ' + key)


def catalogue():
    src = LABELS.read_bytes()
    text = src.decode()
    groups = json.loads(text.split('const groups = ')[1].split(';\n', 1)[0])
    names = json.loads(text.split('const names = ')[1].split(';\n', 1)[0])
    verify(groups, names)
    return hashlib.sha256(src).hexdigest(), groups, names


def build(dest):
    version, groups, names = catalogue()
    clips = {c['id']: c for c in json.loads((LIBRARY / 'clips.json').read_text())['clips']}
    rows, audio = [], []
    for key, (number, group, name, *_) in sorted(names.items(), key=lambda pair: pair[1][0]):
        c = clips[key]
        check(re.fullmatch(r'[A-Za-z0-9_-]+', key) and c['src'] == f'audio/{key}.mp3', key)
        data = (LIBRARY / c['src']).read_bytes()
        check(data, 'Missing audio ' + key)
        audio.append(base64.b64encode(data).decode())
        rows.append(dict(id=key, number=number, category=group, name=name,
                         duration=c['duration'], wave=c['waveform'], source=c['collection']))
    payload = json.dumps(dict(version=version, groups=groups, rows=rows, audio=audio),
                         separators=(',', ':')).replace('<', r'\u003c')
    page = (TEMPLATES / 'index.html').read_text()
    page = page.replace('/*CSS*/', (TEMPLATES / 'review.css').read_text())
    page = page.replace('/*JS*/', (TEMPLATES / 'review.js').read_text())
    dest.write_text(page.replace('/*LIBRARY*/', payload))
    print(f'{len(rows)} recordings in {len(groups)} categories saved to {dest}')


def inspect_review(path):
    version, old_groups, names = catalogue()
    review = json.loads(path.read_text())
    check(review['format'] == 'soundborb-review-1' and review['version'] == version,
          'This review belongs to a different edition of the catalogue')
    groups, rows = review['groups'], review['rows']
    check(len(rows) == len(names) and {row['id'] for row in rows} == set(names), 'Missing or duplicate recording')
    check(type(review['index']) is int and 0 <= review['index'] < len(rows), 'Invalid current sound')
    check(all(type(r['reviewed']) is bool for r in rows), 'Invalid review progress')
    check([r['number'] for r in rows] == sorted(v[0] for v in names.values()), 'Unexpected recording order')
    changes = []
    for row in rows:
        key = row['id']
        number, group, label, *aliases = names[key]
        check(type(row['number']) is int and row['number'] == number, 'Wrong recording number')
        if (group, label) != (row['category'], row['name']):
            changes.append(key)
            if label != row['name']:
                aliases = [label] + [s for s in aliases if s != row['name']]
            names[key] = [number, row['category'], row['name'], *aliases]
    verify(groups, names)
    reviewed = sum(r['reviewed'] for r in rows)
    pending = sum(not r['reviewed'] and r['id'] in changes for r in rows)
    current = rows[review['index']]['number']
    print(f'{reviewed} of {len(rows)} reviewed. Current sound #{current:03d}.')
    print(f'Recordings changed: {len(changes)}. Of these, {pending} still need review.')
    print(f'{len(old_groups)} original categories, {len(groups)} in this export.')
    return groups, names, bool(changes or groups != old_groups)


def apply_review(path, write):
    groups, names, changed = inspect_review(path)
    if not changed:
        return
    targets = [LABELS, *(SITE.parent / app / 'sounds.js' for app in ('SU-1', 'EK-1'))]
    source = LABELS.read_bytes()
    check(all(p.read_bytes() == source for p in targets), 'Reconcile the three catalogues first')
    if not write:
        print('Checked only. Use --write to apply locally.')
        return
    APPROVED.write_text(json.dumps(dict(groups=groups, names=names), indent=2) + '\n')
    for p in targets:
        p.write_text(render(groups, names))
    print('Updated SB-1, SU-1 and EK-1 locally')


def render(groups, table):
    # Preserve the original file fingerprint until an edit needs name aliases.
    aliases = any(len(row) > 3 for row in table.values())
    return """// SoundBorb recording labels. Generated by mcretro.net/.github/tools/sound-names.py.
// The approved manifest and dispositions remain authoritative for playback.
(() => {
  const groups = %s;
  const names = {
%s
  };
  function lookup(id, number) {
    const row = Object.prototype.hasOwnProperty.call(names,id) && names[id];
    if (!row || row[0] !== number) return null;
    const [,group,label%s] = row;
    return {group,label,%sname:'#'+String(number).padStart(3,'0')+' '+label};
  }
  globalThis.SoundBorbNames = Object.freeze({groups:Object.freeze(groups),lookup});
})();
""" % (
        json.dumps(groups),
        ",\n".join("    " + json.dumps(k) + ": " + json.dumps(v) for k, v in table.items()),
        ",...aliases" if aliases else "",
        "aliases," if aliases else "",
    )


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    sub = parser.add_subparsers(dest='action', required=True)
    sub.add_parser('build').add_argument('output', type=Path)
    sub.add_parser('status').add_argument('review', type=Path)
    apply_parser = sub.add_parser('apply')
    apply_parser.add_argument('review', type=Path)
    apply_parser.add_argument('--write', action='store_true')
    args = parser.parse_args()
    if args.action == 'build':
        build(args.output)
    elif args.action == 'status':
        inspect_review(args.review)
    else:
        apply_review(args.review, args.write)
