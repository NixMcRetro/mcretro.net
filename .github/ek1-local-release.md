# Immutable local EK-1 release v1.2.0

The local bundle contains the unchanged ZIP and checksum from [release run 51960065707](https://github.com/NixMcRetro/EK-1/actions/runs/51960065707). Concatenate the 9 parts in order to recreate the 6355214-byte bundle. Its SHA-256 is `31b0de395198e3cf3664afefa50ddaf870a73c8e6b7e5ae97e50b2406e4be7e8`. The original ZIP SHA-256 is `8df74c440eaee2d5249f9f13acabca5d5deb30a7a682d16d13769ab3dd43f3f5`.

Ordinary builds verify local part hashes, complete bundle digest, safe exact bundle inventory, both unchanged upstream asset hashes, the archive commit comment, every approved source Git blob and runtime/notice file, and the published source ZIP/checksum. Only the exact intended runtime and corresponding-source download are published. No external release download is needed for ordinary builds, and no source or runtime verification is bypassed. Full scheduled/manual audits independently download and compare the upstream release against the built site. Existing live checks and scope policy remain intact.

Updating EK-1 requires explicit review of the upstream release, the approved manifest, and a new versioned local bundle. Never silently repin or replace an existing version.
