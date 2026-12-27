# Immutable local EK-1 release v1.6.1

The local bundle contains the unchanged ZIP and checksum from [release run 52064870205](https://github.com/NixMcRetro/EK-1/actions/runs/52064870205). Concatenate the 9 parts in order to recreate the 6366679-byte bundle. Its SHA-256 is `a84136a5a2337bad6ec6496891256656e48a180cb4e3a3eb09a29291fe9d80c0`. The original ZIP SHA-256 is `e806fa8cc67dea303d7c1cd5430982133c5ae0d3ad332289217de6135830cd1d`.

Ordinary builds verify local part hashes, complete bundle digest, safe exact bundle inventory, both unchanged upstream asset hashes, the archive commit comment, every approved source Git blob and runtime/notice file, and the published source ZIP/checksum. Only the exact intended runtime and corresponding-source download are published. No external release download is needed for ordinary builds, and no source or runtime verification is bypassed. Full scheduled/manual audits independently download and compare the upstream release against the built site. Existing live checks and scope policy remain intact.

Updating EK-1 requires explicit review of the upstream release, the approved manifest, and a new versioned local bundle. Never silently repin or replace an existing version.
