import importlib.util
import io
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch
import zipfile

spec = importlib.util.spec_from_file_location("ek1", Path(__file__).with_name("ek1-package.py"))
m = importlib.util.module_from_spec(spec)
spec.loader.exec_module(m)


class LocalReleaseTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.root = Path(self.tmp.name)
        self.files = {"offline.zip": b"archive", "offline.zip.sha256": b"checksum"}
        self.approved = {"release_assets": {
            name: {"size": len(data), "sha256": m.digest(data)} for name, data in self.files.items()
        }}

    def archive(self, files):
        out = io.BytesIO()
        with zipfile.ZipFile(out, "w") as z:
            for path, data in files.items():
                z.writestr(path, data)
        return out.getvalue()

    def unpack(self, data):
        with patch.object(m, "PIN", self.approved):
            m.unpack_bundle(data, self.root)

    def test_exact_bundle(self):
        self.unpack(self.archive(self.files))
        for name, data in self.files.items():
            self.assertEqual((self.root / name).read_bytes(), data)

    def test_extra_or_missing_member(self):
        for files in ({**self.files, "../bad": b"x"}, {"offline.zip": b"archive"}):
            with self.assertRaises(ValueError):
                self.unpack(self.archive(files))

    def test_wrong_member_digest(self):
        with self.assertRaises(ValueError):
            self.unpack(self.archive({**self.files, "offline.zip": b"corrupt"}))

    def test_duplicate(self):
        out = io.BytesIO(self.archive(self.files))
        with zipfile.ZipFile(out, "a") as z:
            z.writestr("offline.zip", b"archive")
        with self.assertRaises(ValueError):
            self.unpack(out.getvalue())

    def test_symlink_member(self):
        out = io.BytesIO()
        with zipfile.ZipFile(out, "w") as z:
            info = zipfile.ZipInfo("offline.zip")
            info.create_system = 3
            info.external_attr = 0o120777 << 16
            z.writestr(info, b"archive")
            z.writestr("offline.zip.sha256", b"checksum")
        with self.assertRaises(ValueError):
            self.unpack(out.getvalue())

    def test_assemble_and_reject_corruption(self):
        data = self.archive(self.files)
        part = self.root / "part-00"
        part.write_bytes(data)
        pin = {"parts": [{"name": "part-00", "size": len(data), "sha256": m.digest(data), "git_blob": m.blob(data)}],
               "bundle_size": len(data), "bundle_sha256": m.digest(data)}
        self.assertEqual(m.assemble_bundle(self.root, pin), data)
        (self.root / "extra").touch()
        with self.assertRaises(ValueError):
            m.assemble_bundle(self.root, pin)
        (self.root / "extra").unlink()
        part.write_bytes(b"corrupt")
        with self.assertRaises(ValueError):
            m.assemble_bundle(self.root, pin)

    def test_approved_release_without_network(self):
        # Exercise actual packaged release with the network path disabled.
        with patch.object(m, "fetch", side_effect=AssertionError("Unexpected network download")):
            m.install(self.root)
        m.verify_site(self.root)


if __name__ == "__main__":
    unittest.main(verbosity=2)
