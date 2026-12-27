# Immutable local EK-1 release v1.6.2

The local bundle contains the unchanged ZIP and checksum from [release run 52067459330](https://github.com/NixMcRetro/EK-1/actions/runs/52067459330). Concatenate the 9 parts in order to recreate the 6366805-byte bundle. Its SHA-256 is `355615c64cf353427fca24f827b1ea661bd94524cd91175c958b8794c99821af`. The original ZIP SHA-256 is `1a6beb26573fb0f7e4ada69f865cfbb995cd1a93d143f8796b2507b90c43aea7`.

Ordinary builds verify local part hashes, complete bundle digest, safe exact bundle inventory, both unchanged upstream asset hashes, the archive commit comment, every approved source Git blob and runtime/notice file, and the published source ZIP/checksum. Only the exact intended runtime and corresponding-source download are published. No external release download is needed for ordinary builds, and no source or runtime verification is bypassed. Full scheduled/manual audits independently download and compare the upstream release against the built site. Existing live checks and scope policy remain intact.

Updating EK-1 requires explicit review of the upstream release, the approved manifest, and a new versioned local bundle. Never silently repin or replace an existing version.
