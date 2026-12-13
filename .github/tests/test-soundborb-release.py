import hashlib
import importlib.util
import io
from pathlib import Path
import tempfile
import unittest
import zipfile

spec = importlib.util.spec_from_file_location('package', Path(__file__).with_name('soundborb-release.py'))
package = importlib.util.module_from_spec(spec)
spec.loader.exec_module(package)


class ReleaseTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)
        self.files = {'audio-balanced-v1/beep.mp3': b'audio', 'loudness.json': b'{}',
                      'receipt.json': b'{}', 'provenance.json': b'{}'}

    def archive(self, files):
        stream = io.BytesIO()
        with zipfile.ZipFile(stream, 'w') as z:
            for path, value in files.items():
                z.writestr(path, value)
        return stream.getvalue()

    def test_unpack(self):
        package.unpack(self.archive(self.files), self.root, {'beep'})
        self.assertEqual((self.root / 'audio-balanced-v1/beep.mp3').read_bytes(), b'audio')

    def test_extra_path(self):
        with self.assertRaises(ValueError):
            package.unpack(self.archive({**self.files, '../bad': b'bad'}), self.root, {'beep'})

    def test_missing(self):
        with self.assertRaises(ValueError):
            package.unpack(self.archive({'loudness.json': b'{}'}), self.root, {'beep'})

    def test_parts(self):
        data = self.archive(self.files)
        record = {'name': 'part-00', 'size': len(data), 'sha256': package.digest(data),
                  'git_blob': hashlib.sha1(b'blob ' + str(len(data)).encode() + b'\0' + data).hexdigest()}
        pin = {'parts': [record], 'archive_size': len(data), 'archive_sha256': package.digest(data)}
        part = self.root / 'part-00'
        part.write_bytes(data)
        self.assertEqual(package.assemble(self.root, pin), data)
        part.write_bytes(b'wrong')
        with self.assertRaises(ValueError):
            package.assemble(self.root, pin)

    def test_symlink(self):
        files = self.files.copy()
        files.pop('audio-balanced-v1/beep.mp3')
        stream = io.BytesIO()
        with zipfile.ZipFile(stream, 'w') as z:
            for path, value in files.items():
                z.writestr(path, value)
            m = zipfile.ZipInfo('audio-balanced-v1/beep.mp3')
            m.create_system = 3
            m.external_attr = 0o120777 << 16
            z.writestr(m, 'other')
        with self.assertRaises(ValueError):
            package.unpack(stream.getvalue(), self.root, {'beep'})

    def test_duplicate(self):
        data = self.archive(self.files)
        stream = io.BytesIO(data)
        with zipfile.ZipFile(stream, 'a') as z:
            z.writestr('receipt.json', '{}')
        with self.assertRaises(ValueError):
            package.unpack(stream.getvalue(), self.root, {'beep'})


if __name__ == '__main__':
    unittest.main(verbosity=2)
