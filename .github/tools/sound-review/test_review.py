"""Check the reviewer without editing any working copies."""
import base64
import json
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import patch
import sys

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import review


class ReviewTest(unittest.TestCase):
    def test_audio_and_edits(self):
        with TemporaryDirectory() as scratch:
            root = Path(scratch)
            page = root / 'review.html'
            review.build(page)
            payload = json.loads(page.read_text().split('id="data">')[1].split('</script>')[0])
            rows = payload['rows']
            _, groups, names = review.catalogue()
            self.assertEqual(review.render(groups, names), review.LABELS.read_text())
            for row in rows:
                row['reviewed'] = False
            rows[0]['reviewed'] = True
            self.assertEqual(len(rows), len(payload['audio']))
            for row, audio in zip(rows, payload['audio']):
                expected = review.LIBRARY / 'audio' / (row['id'] + '.mp3')
                self.assertEqual(base64.b64decode(audio, validate=True), expected.read_bytes())

            destinations = [root / d / 'sounds.js' for d in ('site/projects/sb-1', 'SU-1', 'EK-1')]
            for path in destinations:
                path.parent.mkdir(parents=True)
                path.write_bytes(review.LABELS.read_bytes())
            original = rows[0]['name']
            rows[0]['name'] = 'Test Recording'
            rows[0]['category'] = 'Test Category'
            payload['groups'].append('Test Category')
            exported = root / 'export.json'
            data = dict(format='soundborb-review-1', version=payload['version'],
                        rows=rows, groups=payload['groups'], index=1)
            with patch.multiple(review, SITE=root / 'site', LABELS=destinations[0],
                                APPROVED=root / 'approved.json'):
                for bad in (rows[:-1], rows[1:] + [rows[1]], [dict(rows[0], number=-1)] + rows[1:]):
                    exported.write_text(json.dumps(dict(data, rows=bad)))
                    with self.assertRaises(ValueError):
                        review.apply_review(exported, True)
                    self.assertFalse(review.APPROVED.exists())
                exported.write_text(json.dumps(data))
                self.assertTrue(review.inspect_review(exported)[2])
                for invalid in [dict(index=-1), dict(version='old'), dict(index=len(rows))]:
                    exported.write_text(json.dumps(dict(data, **invalid)))
                    with self.assertRaises(ValueError):
                        review.inspect_review(exported)
                exported.write_text(json.dumps(data))
                review.apply_review(exported, False)
                self.assertFalse(review.APPROVED.exists())
                review.apply_review(exported, True)
                self.assertEqual(len({p.read_bytes() for p in destinations}), 1)
                _, groups, names = review.catalogue()
                self.assertIn('Test Category', groups)
                self.assertEqual(names[rows[0]['id']][1:4], ['Test Category', 'Test Recording', original])
                with self.assertRaises(ValueError):
                    review.apply_review(exported, True)


if __name__ == '__main__':
    unittest.main()
