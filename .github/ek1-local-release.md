# Immutable local EK-1 release v1.8.0

The local bundle contains the unchanged ZIP and checksum from [release run 52102977599](https://github.com/NixMcRetro/EK-1/actions/runs/52102977599). Concatenate the 9 parts in order to recreate the 6367999-byte bundle. Its SHA-256 is `c845397538ae15752682e27c086c3caaaa164a7759ad0157dd0e049bae344eba`. The original ZIP SHA-256 is `de9b7433155978a4500d3ae025c9345ce925852233e6efa310200d3d72a7bb4c`.

Ordinary builds verify local part hashes, complete bundle digest, safe exact bundle inventory, both unchanged upstream asset hashes, the archive commit comment, every approved source Git blob and runtime/notice file, and the published source ZIP/checksum. Only the exact intended runtime and corresponding-source download are published. No external release download is needed for ordinary builds, and no source or runtime verification is bypassed. Full scheduled/manual audits independently download and compare the upstream release against the built site. Existing live checks and scope policy remain intact.

Updating EK-1 requires explicit review of the upstream release, the approved manifest, and a new versioned local bundle. Never silently repin or replace an existing version.
