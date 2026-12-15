#!/usr/bin/env python3
"""Stage a verified release; never push or deploy."""
import hashlib
import json
import os
from pathlib import Path, PurePosixPath
import re
import shutil
import subprocess
import tarfile
import tempfile

REPO = "NixMcRetro/VRAMpage-MD"


def require(ok, reason):
    if not ok:
        raise ValueError(reason)


def digest(data):
    return hashlib.sha256(data).hexdigest()


def safe_path(name):
    path = PurePosixPath(name)
    return bool(path.parts and not path.is_absolute() and path.as_posix() == name
                and ".." not in path.parts and "\\" not in name and ":" not in name)


def release_names(tag):
    require(isinstance(tag, str) and re.fullmatch(r"v[0-9]+\.[0-9]+\.[0-9]+[a-z]?", tag), "Expected release tag")
    return (f"VRAMpage-MD-{tag}-browser.zip",
            f"VRAMpage-MD-{tag}-corresponding-source.zip",
            "VRAMpage-MD-static-site.tar.gz", "SHA256SUMS.txt")


def release_identity(tag, release, ref):
    names = release_names(tag)
    require(release["tag_name"] == tag and release["prerelease"] is tag[-1].isalpha() and release["draft"] is False, "Release must be published with matching prerelease status")
    commit = ref["object"]["sha"]
    require(ref["ref"] == "refs/tags/" + tag and ref["object"]["type"] == "commit" and re.fullmatch(r"[0-9a-f]{40}", commit), "Unexpected tag identity")
    require(release["target_commitish"] == commit, "Release target differs from tag")
    assets = release["assets"]
    require(len(assets) == len(names) and {a["name"] for a in assets} == set(names), "Unexpected release asset inventory")
    for asset in assets:
        require(asset["state"] == "uploaded" and re.fullmatch(r"sha256:[0-9a-f]{64}", asset.get("digest") or ""), "Missing provider asset digest")
        require(asset["browser_download_url"] == f"https://github.com/{REPO}/releases/download/{tag}/{asset['name']}", "Unexpected release asset URL")
    return commit, {a["name"]: a["digest"].removeprefix("sha256:") for a in assets}


def extract_static(archive_path, stage):
    seen = set()
    with tarfile.open(archive_path, "r:gz") as archive:
        entries = archive.getmembers()
        require(len(entries) <= 100 and sum(e.size for e in entries) <= 16 * 1024 * 1024, "Package exceeds extraction bounds")
        for e in entries:
            p = PurePosixPath(e.name)
            require(safe_path(e.name) and p.parts[0] == "vrampage" and e.name not in seen, "Unsafe or duplicate static path")
            require(e.isdir() or (e.isfile() and len(p.parts) > 1), "Unsafe static member")
            seen.add(e.name)
            dest = stage.joinpath(*p.parts)
            if e.isdir():
                dest.mkdir(parents=True, exist_ok=True)
            else:
                dest.parent.mkdir(parents=True, exist_ok=True)
                with dest.open("xb") as output:
                    shutil.copyfileobj(archive.extractfile(e), output)
    return stage / "vrampage"


def make_pin(site, tag, commit, source_sha):
    info = json.loads((site / "build-info.json").read_text())
    beta = tag[1:] if tag[-1].isalpha() else None
    version = beta[:-1] if beta else tag[1:]
    require(info["source_commit"] == commit and info["version"] == info["application_version"] == version and info.get("beta_version") == beta and info.get("published_beta", False) is (beta is not None), "Wrong static release identity")
    source = site / "source" / release_names(tag)[1]
    require(info["source_archive"] == {"path": "source/" + source.name, "sha256": source_sha, "size": source.stat().st_size} and digest(source.read_bytes()) == source_sha, "Wrong corresponding-source identity")
    manifest = json.loads((site / "cartridges.json").read_text())
    carts = manifest["cartridges"]
    require(manifest["schemaVersion"] == 1 and carts and len({c["id"] for c in carts}) == len(carts), "Invalid cartridge inventory")
    require(all(c["approved"] is True for c in carts) and manifest["defaultCartridge"] in {c["id"] for c in carts}, "Unapproved cartridge")
    return {"version": version, **({"beta_version": beta} if beta else {}), "source_commit": commit,
            "source_archive_sha256": source_sha,
            "checksums_sha256": digest((site / "SHA256SUMS.txt").read_bytes()),
            "cartridges": {"default": manifest["defaultCartridge"],
                           "versions": {c["id"]: c["version"] for c in carts}}}


def api(path):
    return json.loads(subprocess.check_output(["gh", "api", f"repos/{REPO}/{path}"]))


def main():
    tag = os.environ["RELEASE_TAG"]
    browser, source, static, sums = release_names(tag)
    release = api(f"releases/tags/{tag}")
    ref = api(f"git/ref/tags/{tag}")
    commit, hashes = release_identity(tag, release, ref)
    root = Path.cwd()
    with tempfile.TemporaryDirectory() as temp:
        tmp = Path(temp)
        archive = tmp / static
        subprocess.run(["curl", "--fail", "--location", "--retry", "3", "--connect-timeout", "20",
                        "--max-time", "120", "--output", str(archive),
                        f"https://github.com/{REPO}/releases/download/{tag}/{static}"], check=True)
        require(archive.stat().st_size <= 16 * 1024 * 1024 and digest(archive.read_bytes()) == hashes[static], "Static release asset checksum mismatch")
        site = extract_static(archive, tmp / "candidate")
        pin = make_pin(site, tag, commit, hashes[source])
        # Validate in temporary storage before replacing the current checkout.
        pin_path = tmp / "pin.json"
        pin_path.write_text(json.dumps(pin, indent=2) + "\n")
        import importlib.util
        spec = importlib.util.spec_from_file_location("website_package", root / ".github/tests/vrampage-package.py")
        verifier = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(verifier)
        verifier.verify(site, pin_path)
        dest = root / "homepages/vrampage-md"
        require(dest.is_dir() and not dest.is_symlink(), "Expected existing website package")
        shutil.rmtree(dest)
        shutil.copytree(site, dest)
        (root / ".github/vrampage-release.json").write_bytes(pin_path.read_bytes())
        print(f"Staged {tag}, source {commit}, exact package {hashes[static]}; no deployment.")


if __name__ == "__main__":
    main()
