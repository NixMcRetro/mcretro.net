# SoundBorb Review

Nix McRetro is reviewing the names and categories of 471 recordings used by Channel Chirp and McRetro Music Studio (MMS-1). A review covers the sound library. The Projects menu in SB-1, SU-1 and EK-1 saves music separately.

## Pick Up Where You Left Off

Keep the offline **SoundBorb-Review.html** and your latest **SoundBorb-review.json** together outside the chat. Open the HTML in a browser. Use **Open Review** to restore the JSON backup if needed. Filter by **To Review** to find sounds you still want to check. **Mark Reviewed** records progress. **Export Review** saves a new backup, including any edits to sounds you have yet to mark reviewed.

The reviewer saves locally where the browser allows it. Your progress stays on your device. It does not sync to GitHub, the studio or a chat. Export before moving the HTML file, clearing browser data or changing devices. Keep dated backups. The JSON contains the current recording, all names and categories, review flags and the catalogue version. Audio lives in the HTML.

## Continue in a New Chat

Attach the latest JSON file and link to [this handover](https://github.com/NixMcRetro/mcretro.net/blob/main/.github/tools/sound-review/README.md). For a progress check, ask the new chat to validate the SoundBorb review and report how many sounds are left. For publication, say which edits are ready and ask for the three linked releases to be updated.

The initial review has 11 categories and 471 approved recordings. The 38 excluded recordings stay excluded. The format is `soundborb-review-1`. The initial `version` is the SHA-256 of [the original catalogue](https://github.com/NixMcRetro/mcretro.net/blob/9dff049f82cc76b6b84a376db918d239ec53c788/projects/sb-1/sounds.js).

```text
9cf94e0d2f4ba4aaed9e6f2e798e97d41f7b0f543bee6100ea710de0e9b3f8e5
```

## Check a Backup

Run these commands from the mcretro.net repository with Python 3. The first checks the export without writing files. The second rebuilds the offline tool from the current catalogue and approved MP3s.

```sh
python3 .github/tools/review.py status /path/to/SoundBorb-review.json
python3 .github/tools/review.py build /tmp/SoundBorb-Review.html
```

The status check reports the review count, current sound, changed recordings and any changes still awaiting review. A category merge may affect recordings the reviewer has yet to hear. Confirm the intended scope before applying a partial review. Keep using the original reviewer and export until the review is finished if possible.

If the catalogue version differs, keep the original export. Use the version to identify the original sounds.js in Git history. Compare original, current and reviewed labels by permanent ID and number. Preserve newer edits and reconcile any conflicts with Nix. Never bypass the version check by changing the version field.

## Apply Approved Changes

Check out [mcretro.net](https://github.com/NixMcRetro/mcretro.net), [SU-1](https://github.com/NixMcRetro/SU-1) and [EK-1](https://github.com/NixMcRetro/EK-1) as sibling directories. Run the following checks from mcretro.net.

```sh
python3 .github/tools/sound-review/test_review.py
python3 .github/tools/review.py apply /path/to/SoundBorb-review.json
```

The second command checks that all three catalogues match before changes. Add `--write` to apply **all** exported label and category edits locally. The importer retains prior automatic labels as aliases. It rejects mismatched IDs and numbers. Preserve the original MP3s, clip manifest, recording numbers, custom track names and favourites.

Commit `.github/tools/sound-review/approved.json` in mcretro.net and each instrument's updated `sounds.js`. Future runs of the acoustic analysis use those approved labels. Keep private backups and progress files out of Git. Follow the [studio test and release guide](../../mms-1.md) to test handoffs, publish both instrument archives, update the site pins and Goodies links, and verify the hosted copies.
