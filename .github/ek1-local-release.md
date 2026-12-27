# Immutable local EK-1 release v1.8.1

The local bundle contains the unchanged ZIP and checksum from [release run 52108387257](https://github.com/NixMcRetro/EK-1/actions/runs/52108387257). Concatenate the 9 parts in order to recreate the 6367911-byte bundle. Its SHA-256 is `65516786e933c2f9c15fbc719111323cd6415f3e207b168f7f6d5a351ccaebd2`. The original ZIP SHA-256 is `6d0bb68d414dbcc5c78282824a15d53365edccf13bb3f094208b4f96f36f1ec9`.

Ordinary builds verify local part hashes, complete bundle digest, safe exact bundle inventory, both unchanged upstream asset hashes, the archive commit comment, every approved source Git blob and runtime/notice file, and the published source ZIP/checksum. Only the exact intended runtime and corresponding-source download are published. No external release download is needed for ordinary builds, and no source or runtime verification is bypassed. Full scheduled/manual audits independently download and compare the upstream release against the built site. Existing live checks and scope policy remain intact.

Updating EK-1 requires explicit review of the upstream release, the approved manifest, and a new versioned local bundle. Never silently repin or replace an existing version.
