# Immutable local EK-1 release v1.3.0

The local bundle contains the unchanged ZIP and checksum from [release run 51969253888](https://github.com/NixMcRetro/EK-1/actions/runs/51969253888). Concatenate the 9 parts in order to recreate the 6357032-byte bundle. Its SHA-256 is `e054c42f6af4f9fde4c0344fa62e0e5db2e1c03a17d903e4314b4707d40dbc10`. The original ZIP SHA-256 is `7160247e30f0f852c3fb7ac1e95c50fa5d2328df1d0dd66e2585602dee7a4429`.

Ordinary builds verify local part hashes, complete bundle digest, safe exact bundle inventory, both unchanged upstream asset hashes, the archive commit comment, every approved source Git blob and runtime/notice file, and the published source ZIP/checksum. Only the exact intended runtime and corresponding-source download are published. No external release download is needed for ordinary builds, and no source or runtime verification is bypassed. Full scheduled/manual audits independently download and compare the upstream release against the built site. Existing live checks and scope policy remain intact.

Updating EK-1 requires explicit review of the upstream release, the approved manifest, and a new versioned local bundle. Never silently repin or replace an existing version.
