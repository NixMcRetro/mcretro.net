# Immutable local EK-1 release v1.5.0

The local bundle contains the unchanged ZIP and checksum from [release run 52030469088](https://github.com/NixMcRetro/EK-1/actions/runs/52030469088). Concatenate the 9 parts in order to recreate the 6359647-byte bundle. Its SHA-256 is `8bac931fd5931d3c7b9c6f30c739bf242fa9408a2557b688f0218011c8a16291`. The original ZIP SHA-256 is `1f4f47db2b2b7324493ab24079a9e1186375e109e3b3a48338c51b5c5479cb09`.

Ordinary builds verify local part hashes, complete bundle digest, safe exact bundle inventory, both unchanged upstream asset hashes, the archive commit comment, every approved source Git blob and runtime/notice file, and the published source ZIP/checksum. Only the exact intended runtime and corresponding-source download are published. No external release download is needed for ordinary builds, and no source or runtime verification is bypassed. Full scheduled/manual audits independently download and compare the upstream release against the built site. Existing live checks and scope policy remain intact.

Updating EK-1 requires explicit review of the upstream release, the approved manifest, and a new versioned local bundle. Never silently repin or replace an existing version.
