# Immutable local EK-1 release v1.1.0

The local bundle contains the unchanged ZIP and checksum from [release run 51943439054](https://github.com/NixMcRetro/EK-1/actions/runs/51943439054). Concatenate the 9 parts in order to recreate the 6353723-byte bundle. Its SHA-256 is `9257d9b6fd13cdfb0f0b5cf76db83d88e44e49ee477ff6be46ca893cd7f84386`. The original ZIP SHA-256 is `805d8fbe1b0720508120e3c4cc27537ce8251485a5b174dcbd516ccac0b85056`.

Ordinary builds verify local part hashes, complete bundle digest, safe exact bundle inventory, both unchanged upstream asset hashes, the archive commit comment, every approved source Git blob and runtime/notice file, and the published source ZIP/checksum. Only the exact intended runtime and corresponding-source download are published. No external release download is needed for ordinary builds, and no source or runtime verification is bypassed. Full scheduled/manual audits independently download and compare the upstream release against the built site. Existing live checks and scope policy remain intact.

Updating EK-1 requires explicit review of the upstream release, the approved manifest, and a new versioned local bundle. Never silently repin or replace an existing version.
