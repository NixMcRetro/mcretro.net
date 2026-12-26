# Immutable local EK-1 release v1.4.0

The local bundle contains the unchanged ZIP and checksum from [release run 51980309552](https://github.com/NixMcRetro/EK-1/actions/runs/51980309552). Concatenate the 9 parts in order to recreate the 6357153-byte bundle. Its SHA-256 is `27af98c0a9d2a2ece7978ab155e0d32b4fed8536ea051104a35b8e45f005dd5d`. The original ZIP SHA-256 is `31ffdcc3499c51dd5f095d1636377031359938499e8a98b71254f0e39386017f`.

Ordinary builds verify local part hashes, complete bundle digest, safe exact bundle inventory, both unchanged upstream asset hashes, the archive commit comment, every approved source Git blob and runtime/notice file, and the published source ZIP/checksum. Only the exact intended runtime and corresponding-source download are published. No external release download is needed for ordinary builds, and no source or runtime verification is bypassed. Full scheduled/manual audits independently download and compare the upstream release against the built site. Existing live checks and scope policy remain intact.

Updating EK-1 requires explicit review of the upstream release, the approved manifest, and a new versioned local bundle. Never silently repin or replace an existing version.
