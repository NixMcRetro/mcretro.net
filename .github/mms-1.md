# McRetro Music Studio v1

Each app ships a local copy of sounds.js, studio.js and studio.css. Serve them under /projects/sb-1/, /projects/su-1/ and /projects/ek-1/ on one HTTPS origin or localhost. Standalone installs outside those routes skip the studio. Web Audio must be enabled for playback. Recording lookup uses the existing approved McRetro catalogue and requires network access.

## Storage and Handoffs

The mms query parameter identifies a project in the browser's McRetro Music Studio IndexedDB database (version 1, projects store). The ID is local to this origin and browser profile. No project data is sent to a server. A navigation waits for the transaction to commit. Each commit compares the saved revision inside a read/write transaction. On conflict export a copy before reloading.

**Projects** lets you delete a saved project after confirming. Each project defaults to **Keep Indefinitely**. To expire one, choose 7, 30 or 90 days after its last edit. Opening a studio instrument clears expired copies from this browser. Clearing site data or browser storage eviction can also remove projects. Export a backup for anything you want to keep. Expiry stays local and never affects exported files.

**Try a Bird Jam** starts a new project each time. It picks 12 short recordings outside your current kit and builds a fresh beat with 24 hits over 32 steps at 96 to 120 BPM. **Keep New Jams** applies only to future jams. It defaults to keeping them indefinitely. Reopen a saved jam to hear the same sounds and beat.

The portable format is JSON. Supported fields are format "mms-1", version 1, name, master (0 to 100), optional pattern (SU-1 stepup-pattern v1) and optional keyboard (voice menu value, FM settings, main volume and backing level, each 0 to 1, loop and take). ID, updated timestamp and revision are local bookkeeping. Imports assign a new ID. Project files are limited to 2 MiB and takes to 4096 notes. Recordings and external banks are excluded. Custom external bank voices may fall back to classic tones. Load the bird keyboard to replay a bird take.

The pattern is the source of pad order, recording IDs and original/balanced profiles. SB-1 preserves row events and mixer settings on swaps. Randomising a partial bank retains programmed pads with no replacement. SB-1 protects custom MIDI rows and local samples. On the stock SU-1 MIDI example, pressing Set keeps assigned sounds, fills the remaining editable pads with short clicks, crunches and rustles, and maps the demo rhythm to generated sample hits. Opening SB-1 alone leaves the sketch unchanged. Mute individual rows in SU-1 or replace sounds in SB-1. Example shuffles generated pad hits in the active loop. It keeps recordings, hand-placed hits and unmarked hits from older projects in place. Without samples it loads a MIDI demo. SU-1's manual Open Bank still replaces tracks after confirmation.

EK-1 bundles the validation, sample loading and rendering modules from SU-1 in stepup/. The original performance export defaults remain unchanged. Live pad mode includes additional bird keys without adding MIDI events. The backing is a sample performance. Audible MIDI rows and local files need the manual export workflow. The loop includes natural tails and can run longer than the grid.

## Shorter Loops

SU-1 uses `lengthTicks` for the active loop and `storedTicks` for any longer saved pattern. A shorter loop silences grey steps in the sequencer, in exports and on the keyboard. Lengthen the loop to restore the saved hits. Clear Steps removes them too. Keep all three readers in sync when publishing. Older versions may reject projects with `storedTicks` or the `generated` flag on sample hits.

## Shared Tempo

The project stores its tempo once in `pattern.tempo`. A new studio session starts at 120 BPM. SU-1 and EK-1 accept 30 to 300 BPM. Both instruments use a slider and a read-only BPM display. SB-1 keeps the tempo when you swap pads and plays the original recordings at their natural speed.

To check a release, set the speed in SU-1, send a beat to EK-1 and change the tempo during playback. Stop and restart the beat, swap a pad in SB-1 and return to SU-1. The new speed should appear in the BPM readout and the exported project. Changing the speed of an EK-1 demo or imported MIDI file should leave the project tempo alone.

## Sound Labels

The shared sounds.js maps the permanent clip ID and number to the same name on each instrument. The labels describe sound shape and rhythm, with no speaker identification. The approved recording list still controls playback. Regenerate the table with .github/tools/sound-names.py in mcretro.net and copy it to all three apps together.

## Cross-Repository Test

Check out matching versions of SU-1, EK-1 and mcretro.net as siblings. With Python Playwright and Chromium installed, run `python SU-1/tests/studio.py`. Set CHROMIUM to use a system executable. The test serves the standalone SB-1 sampler, intercepts catalogue requests using the repository's approved MP3s and exercises both narrow and wide viewports. It checks for drift between the studio files.

When releasing, include sounds.js, studio.js and studio.css in both runtime manifests. EK-1 also requires all stepup/*.js scripts referenced by its index. Keep source archives and corresponding licence notices. Update the approved site pins and bundles from the tested releases together before deploying the SB-1 integration.

## Site Staging

The Channel Chirp listening page lives at /chirp/soundborb/. Legacy /chirp/listen/ bookmarks preserve query strings and fragments. The old ?listen link still works. Keep /projects/sb-1/ as the canonical URL. The SB-1 validator comes from SU-1 (GPL-3.0-only). Its source, build script and licence are beside exchange.browser.js. Verify with `node projects/sb-1/build-exchange.mjs --check`.

Before deploying, run the normal Jekyll build and approved package installers. Compare projects/sb-1/sounds.js, studio.js and studio.css with both installed copies. Test the hosted routes with the full theme and the approved balanced audio as well as the original profile. The native nameplates require matching future SU-1 and EK-1 releases. Update the pinned packages before deploying.

## SoundBorb Review

See the [SoundBorb review handover](tools/sound-review/README.md) for the catalogue version, backup and recovery steps, and how to apply an exported review across all three repositories. The review belongs to the offline reviewer. Studio projects have their own storage and expiry settings.

## Releases

Every SB-1, SU-1 and EK-1 release is final. Use numeric versions such as 1.2.3. Publish the verified package as the latest release and use the same version on McRetro.net.
