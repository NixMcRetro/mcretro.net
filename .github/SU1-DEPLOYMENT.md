# StepUp SU-1 Deployment

McRetro.net publishes the unchanged SU-1 release at /homepages/su-1/. Development belongs in [SU-1](https://github.com/NixMcRetro/SU-1), not in this repository. The complete offline ZIP and checksum are also published beside the runtime.

## Update The Release

1. Publish and validate a new SU-1 release in its own repository.
2. Download its versioned offline ZIP and checksum from GitHub. Verify the SHA-256, source commit, source tree, and complete source inventory.
3. On a website branch named feature/su-1-vVERSION-rollout, add the two exact release assets under .github/assets/su1-vVERSION/. Update .github/su1-release.json with the release version, source commit/tree, asset sizes and SHA-256 values, all source blob hashes and sizes, and runtime list. Remove the old local package in the same change; Git history retains it.
4. Update the version and source download link in goodies.md. Run the existing website CI. It checks the local package, upstream release on rollout PRs, built runtime, and live deployment. Normal builds do not download the upstream SU-1 package.
5. Merge only after CI passes. Check production deployment and test real SoundBorb samples, transport, and matched MIDI/SoundFont playback in hosted EK-1. Browser playback acceptance is separate from byte integrity.

Rollback: revert the website rollout commit and verify the redeployment. Do not retag or change the instrument release to roll back website hosting.
