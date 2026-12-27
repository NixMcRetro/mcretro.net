# Immutable local EK-1 release v1.7.0

The local bundle contains the unchanged ZIP and checksum from [release run 52072671414](https://github.com/NixMcRetro/EK-1/actions/runs/52072671414). Concatenate the 9 parts in order to recreate the 6367168-byte bundle. Its SHA-256 is `673303e0dfe8a47fbe80490e2415686b526a4f80ebb2bc22da4290ee5f9a2f52`. The original ZIP SHA-256 is `97e4143cce32aca49758850e2f963b80ba18f1463a150c499a6a845fb3301768`.

Ordinary builds verify local part hashes, complete bundle digest, safe exact bundle inventory, both unchanged upstream asset hashes, the archive commit comment, every approved source Git blob and runtime/notice file, and the published source ZIP/checksum. Only the exact intended runtime and corresponding-source download are published. No external release download is needed for ordinary builds, and no source or runtime verification is bypassed. Full scheduled/manual audits independently download and compare the upstream release against the built site. Existing live checks and scope policy remain intact.

Updating EK-1 requires explicit review of the upstream release, the approved manifest, and a new versioned local bundle. Never silently repin or replace an existing version.
