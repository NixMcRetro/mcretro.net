#!/usr/bin/env python3
import importlib.util
import io
import json
from pathlib import Path
import tarfile
import tempfile
import unittest

SPEC = importlib.util.spec_from_file_location("stage", Path(__file__).with_name("stage-vrampage-release.py"))
stage = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(stage)


class StageTests(unittest.TestCase):
    def test_release_identity_and_refusal(self):
        tag = "v0.5.3f"
        names = stage.release_names(tag)
        commit = "a" * 40
        ref = {"ref": "refs/tags/" + tag, "object": {"type": "commit", "sha": commit}}
        release = {"tag_name": tag, "target_commitish": commit, "prerelease": True, "draft": False,
                   "assets": [{"name": n, "state": "uploaded", "digest": "sha256:" + "b"*64,
                               "browser_download_url": f"https://github.com/{stage.REPO}/releases/download/{tag}/{n}"} for n in names]}
        self.assertEqual(stage.release_identity(tag, release, ref), (commit, {n: "b"*64 for n in names}))
        for change in ({"prerelease": False}, {"draft": True}, {"target_commitish": "c"*40}, {"assets": release["assets"][:-1]}):
            with self.assertRaises(ValueError):
                stage.release_identity(tag, dict(release, **change), ref)
        for wrong in ("v0.5", "../v0.5.3f", "v0.5.3f;echo"):
            with self.assertRaises(ValueError):
                stage.release_names(wrong)

    def test_stable_identity_and_pin(self):
        tag = "v0.5.4"
        names = stage.release_names(tag)
        commit = "a" * 40
        ref = {"ref": "refs/tags/" + tag, "object": {"type": "commit", "sha": commit}}
        release = {"tag_name": tag, "target_commitish": commit, "prerelease": False, "draft": False,
                   "assets": [{"name": n, "state": "uploaded", "digest": "sha256:" + "b"*64,
                               "browser_download_url": f"https://github.com/{stage.REPO}/releases/download/{tag}/{n}"} for n in names]}
        self.assertEqual(stage.release_identity(tag, release, ref), (commit, {n: "b"*64 for n in names}))
        with self.assertRaises(ValueError):
            stage.release_identity(tag, dict(release, prerelease=True), ref)
        with tempfile.TemporaryDirectory() as temp:
            site = Path(temp)
            (site / "source").mkdir()
            source = site / "source" / names[1]
            source.write_bytes(b"source")
            source_sha = stage.digest(source.read_bytes())
            info = {"source_commit": commit, "version": "0.5.4", "application_version": "0.5.4",
                    "source_archive": {"path": "source/" + source.name, "sha256": source_sha, "size": 6}}
            (site / "build-info.json").write_text(json.dumps(info))
            (site / "cartridges.json").write_text(json.dumps({"schemaVersion": 1, "defaultCartridge": "demo",
                "cartridges": [{"id": "demo", "version": "0.4.1", "approved": True}]}))
            (site / "SHA256SUMS.txt").write_text("fixture")
            pin = stage.make_pin(site, tag, commit, source_sha)
            self.assertEqual(pin["version"], "0.5.4")
            self.assertNotIn("beta_version", pin)
            for change in ({"beta_version": "0.5.3f"}, {"published_beta": True}, {"version": "0.5.3"}):
                (site / "build-info.json").write_text(json.dumps(dict(info, **change)))
                with self.assertRaises(ValueError):
                    stage.make_pin(site, tag, commit, source_sha)

    def test_safe_extraction(self):
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            for i, name in enumerate(("vrampage/index.html", "vrampage/../bad", "/vrampage/bad")):
                path = root / f"{i}.tar.gz"
                with tarfile.open(path, "w:gz") as archive:
                    item = tarfile.TarInfo(name)
                    item.size = 1
                    archive.addfile(item, io.BytesIO(b"x"))
                if i == 0:
                    self.assertEqual((stage.extract_static(path, root / f"out{i}") / "index.html").read_bytes(), b"x")
                else:
                    with self.assertRaises(ValueError):
                        stage.extract_static(path, root / f"out{i}")


if __name__ == "__main__":
    unittest.main()
