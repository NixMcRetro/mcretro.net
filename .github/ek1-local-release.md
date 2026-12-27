# Immutable local EK-1 release v1.6.0

The local bundle contains the unchanged ZIP and checksum from [release run 52039917303](https://github.com/NixMcRetro/EK-1/actions/runs/52039917303). Concatenate the 9 parts in order to recreate the 6365664-byte bundle. Its SHA-256 is `a8907616d652438bc3e95bef30afe71371c6d2c92113bc24ed471a605198ba08`. The original ZIP SHA-256 is `48c923f9842a7d114c2ad68ea58e480a9356fad3f9f539ca5bdfb693107ba341`.

Ordinary builds verify local part hashes, complete bundle digest, safe exact bundle inventory, both unchanged upstream asset hashes, the archive commit comment, every approved source Git blob and runtime/notice file, and the published source ZIP/checksum. Only the exact intended runtime and corresponding-source download are published. No external release download is needed for ordinary builds, and no source or runtime verification is bypassed. Full scheduled/manual audits independently download and compare the upstream release against the built site. Existing live checks and scope policy remain intact.

Updating EK-1 requires explicit review of the upstream release, the approved manifest, and a new versioned local bundle. Never silently repin or replace an existing version.
