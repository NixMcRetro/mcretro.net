import importlib.util
import json
from pathlib import Path
import tempfile
import unittest

spec = importlib.util.spec_from_file_location('cache', Path(__file__).with_name('soundborb-cache.py'))
cache = importlib.util.module_from_spec(spec)
spec.loader.exec_module(cache)


class CacheTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.root = Path(self.tmp.name) / 'generated'
        self.root.mkdir()
        self.store = Path(self.tmp.name) / 'cache'
        self.out = Path(self.tmp.name) / 'restored'
        self.out.mkdir()
        self.names = {'beep', 'boop'}
        self.digest = 'manifest'
        (self.root / cache.AUDIO).mkdir()
        for cid in self.names:
            (self.root / cache.AUDIO / f'{cid}.mp3').write_bytes(cid.encode())
        row = {'gain_db': 2, 'input_lufs': -32, 'output_lufs': -30, 'true_peak_dbtp': -4}
        self.report = {'version': 1, 'profile': 'balanced', 'manifest_sha256': self.digest,
                       'target_lufs': -30, 'max_boost_db': 12, 'peak_ceiling_dbtp': -2,
                       'clips': {cid: row.copy() for cid in self.names}}
        (self.root / cache.REPORT).write_text(json.dumps(self.report))
        cache.stage(self.root, self.store, 'exact-key', self.names, self.digest)

    def restore(self, key='exact-key'):
        cache.restore(self.out, self.store, key, self.names, self.digest)

    def test_exact_hit(self):
        self.restore()
        self.assertEqual(cache.inventory(self.root, self.names, self.digest), cache.inventory(self.out, self.names, self.digest))
        self.assertEqual({p.name for p in self.out.iterdir()}, {cache.AUDIO, cache.REPORT})

    def test_wrong_key(self):
        with self.assertRaises(ValueError): self.restore('different')
        self.assertEqual(list(self.out.iterdir()), [])

    def test_corrupt_audio(self):
        (self.store / cache.AUDIO / 'beep.mp3').write_bytes(b'corrupt')
        with self.assertRaises(ValueError): self.restore()
        self.assertEqual(list(self.out.iterdir()), [])

    def test_missing_audio(self):
        (self.store / cache.AUDIO / 'beep.mp3').unlink()
        with self.assertRaises(ValueError): self.restore()

    def test_extra_audio(self):
        (self.store / cache.AUDIO / 'extra.mp3').write_bytes(b'extra')
        with self.assertRaises(ValueError): self.restore()

    def test_symlink(self):
        path = self.store / cache.AUDIO / 'beep.mp3'
        path.unlink()
        path.symlink_to(self.root / cache.AUDIO / 'beep.mp3')
        with self.assertRaises(ValueError): self.restore()

    def test_wrong_report(self):
        self.report['clips']['beep']['true_peak_dbtp'] = 0
        (self.store / cache.REPORT).write_text(json.dumps(self.report))
        with self.assertRaises(ValueError): self.restore()

    def test_report_digest_mismatch(self):
        (self.store / cache.REPORT).write_text(json.dumps(self.report) + '\n')
        with self.assertRaises(ValueError): self.restore()

    def test_extra_root(self):
        (self.store / 'private.txt').write_text('private')
        with self.assertRaises(ValueError): self.restore()


if __name__ == '__main__': unittest.main(verbosity=2)
