# Channel Chirp: Staged Migration to McRetro

**Status (30 November 2026):** McRetro PR #282 has merged. The original
Channel Chirp website has been replaced by a moving-home page through
ChannelChirp/website PRs #1, #2 and #3. The original website source remains
in Git history. The video and article migration is ongoing; the status of
the original YouTube channel must be verified before retirement.

**Historical source:** [Original website snapshot](https://github.com/ChannelChirp/website/tree/4bb407a15f29cb75000d4ef636d441af009b2a48).
Use the commit rather than deleted archive branches.

**Historical inventory:** 229 original post files. The initial comparison
against McRetro main at `16e0b8bc441df9935af32ca6c695a72888ff3d57` found 50 exact
date-and-slug filename matches and 179 unmatched filenames. That preliminary
comparison has been superseded by a detailed article and video reconciliation.

## Migration Progress (30 November 2026)

| Phase | Articles | Status |
| --- | ---: | --- |
| Phase 1: public videos | 9 | Published and accepted |
| Phase 2: scheduled videos | 45 | Published and accepted ([PR #413](https://github.com/NixMcRetro/mcretro.net/pull/413)) |
| Phase 3: other public and scheduled videos | 23 | Published; final visual acceptance pending ([PR #414](https://github.com/NixMcRetro/mcretro.net/pull/414)) |
| **Newly migrated total** | **77** | **Deployed** |

The owner also chose to retain 36 existing articles unchanged. The next
article review stage contains 58 unscheduled draft candidates. The separate
evidence and unresolved-case queue originally contained 77 records; some
have since been resolved by explicit owner decisions. Review records may
overlap and must not be counted as additional unique articles.

The original source remains preserved. The old YouTube channel has not
been authorised for retirement. No change to the YouTube release schedule
is implied by article publication.

## The Intended Experience

**One root:** `https://mcretro.net/chirp/`. There must be **no separate,
public historical-post archive**. All Channel Chirp sections and tools will
live directly beneath `/chirp/`, with coherent navigation and sidebars.

**Bird mode is a content filter, not simply an additional colour palette.**
- Light and Dark preserve the ordinary McRetro navigation, recent posts,
  blog archives, search, and post-to-post navigation.
- Bird changes the header/logo, six-item nav, sidebar, recent posts, search
  and previous/next articles to a **Channel Chirp-only experience**.
- Only published McRetro posts in `site.categories.parrots` are included,
  except those explicitly marked `channel_chirp: false`. The Little
  Corella article (three unrelated videos) is the current exception.
- The bird sidebar lists **four random published conure posts**, refreshed on page load and with a Shuffle again button
  and its search filters the published bird index; it does not search
  unrelated McRetro articles.
- Clicking the theme button can switch Light -> Dark -> Bird -> Light.
  Entering `/chirp/` activates Bird. Selecting Light from the Nest
  returns to the ordinary blog. Previously selected themes persist.
- Bird filters **existing McRetro posts only**. Changing to Bird while
  browsing the general blog, archives, or an unrelated post takes the
  visitor to the curated `/chirp/` feed instead of mixing other articles.
- On published conure posts the Bird-only navigation/sidebar apply only
  while Bird mode is selected. Light and Dark can display the ordinary
  McRetro post navigation and sidebar.

## Release Cadence

The owner is **gradually re-releasing historical Channel Chirp YouTube
videos on the main McRetro YouTube channel** and adding updated blog
articles as each is ready. The original Channel Chirp YouTube channel will
eventually be retired. Do **not** bulk-publish the original 229 historical
posts or embed links to old videos that are scheduled to disappear.

- Existing released articles stay at their established McRetro permalinks.
- New posts are added as usual, normally with the `parrots` category,
  and automatically become eligible for the random-bird widget.
- Use `channel_chirp: false` for unrelated Parrots category entries.
- The original public Git snapshot is a historical reference, not an extra
  published blog archive. Keep unpublished migration metadata in private
  staging, not this public repository.
- Record original-to-McRetro article/video IDs in a private migration
  inventory. Do not expose private or unscheduled video URLs or drafts.
- With explicit owner approval, articles may contain verified replacement
  embeds for already scheduled YouTube releases. Playback may be unavailable
  until the existing release date; do not reschedule videos or change visibility.
- Published adventures appear in the Bird-only Adventures roll and archive
  calendar as new articles are published.

## Migrated Features and Remaining Verification

- Flock profiles and images for Pudge, Tillie, and Chip, following a
  metadata and privacy review.
- The Soundborb app, its catalogue, and all **509 approved individual MP3
  clips** (15,330,556 source bytes). Preserve its queue, favourites,
  Party Parrot, and responsive layouts in a dedicated direct child URL,
  `/chirp/soundborb/`.
- The Diet page at `/chirp/diet/` and the published-article archive at `/chirp/archive/`.
- Original channel branding adapted to McRetro's three modes and
  JPEG XL image policies.

The current repository contains the Soundborb audio and flock pages under
`/chirp/`. Verify the final published catalogue, playback and feature
parity against the original approved inventory if needed. Do not link
to audio or a player hosted by the original domain.

The main search uses Pagefind; the Bird search uses its own curated index.
[PR #415](https://github.com/NixMcRetro/mcretro.net/pull/415) excludes the
hidden dial-up taskbar and adjacent Bird navigation from Pagefind indexing,
and improves strikethrough legibility. These maintenance changes do not
modify historical article prose.

## Video and Article Reconciliation

New uploads receive new YouTube IDs. Never require an old ID to equal a
new ID, and never match solely on upload date or a generic title.

1. Export the original 229 Markdown posts, front matter, original URLs,
   body text, and embedded video IDs from the pinned Git snapshot.
   Export current McRetro post metadata and video embeds separately.
2. Collect the original Channel Chirp and new McRetro video inventories.
   Use owner-authorised YouTube Studio/Takeout exports if available;
   supplement with public playlist metadata or locally available source
   video files. Preserve titles, full descriptions, durations, original
   recording dates when evidenced, upload dates, IDs and availability.
   Record missing descriptions or inaccessible videos explicitly.
3. Use exact filename matches as initial candidates, then compare
   the actual article text and old/new video metadata, including unmatched
   articles and video-only records. Do not assume equal filenames prove
   equal footage. Use the completed private reconciliation as the baseline
   for further review rather than restarting the preliminary audit.
4. Match by distinctive title or slug, description phrases, duration,
   bird identities and other documented context. Use normalised titles
   and text similarity for candidate discovery, not automatic approval.
   For ambiguous cases compare thumbnail/frame sequences, available
   original video files (hashes for identical files, perceptual frames
   for re-encoded footage) and audio where informative. Allow multiple
   videos per post, multiple posts per video, compilations, edits,
   deleted videos and genuine unmatched records.
5. Classify candidates as confirmed, probable, ambiguous or unmatched;
   save the supporting evidence and require human review when needed.
   One example of an article pair is The Chirpy Chirps Live Stream!
   (18 May 2018), whose two repository versions use different video
   IDs. This establishes an article association; footage equivalence
   should still be verified against video metadata when available.

## Private Migration Inventory

Keep a durable local or private Google Drive inventory (CSV/JSON or a
SQLite database) with one row per article/video association and explicit
support for one-to-many relationships. Store raw exports separately.

Suggested fields:

- Historical article path, date, permalink and original body.
- Original video ID, title, full description, duration and availability.
- New video ID, title, full description, duration and release visibility.
- Current McRetro article path, permalink and existing embed IDs.
- Match confidence, evidence, review decision and source provenance.
- Editorial status, publication status, last checked date and notes.

Keep private or unlisted IDs, unscheduled drafts, private footage,
credentials and private review data out of the public Git repository.
Do not overwrite raw descriptions. Only explicitly approved public or
scheduled replacement embeds belong in published article files.

The working review inventory and dated checkpoints are maintained in
private storage. Use the existing offline reviewer: review ranked stages,
export the decision JSON, and validate record identities and evidence,
proposal and current-content hashes against the original dataset. Preserve
prior owner decisions, including retain-current decisions. Record explicit
linked-evidence resolutions without silently clearing other holds.
Text approval and permission to publish are separate decisions.

## Editorial and Publication Workflow

- Preserve original titles, dates, humour and authored paragraphs where
  appropriate. Treat original blog text as the primary source, and
  supplement with original YouTube descriptions and verified footage.
- Correct clear typos and outdated links without flattening the author's
  voice. Do not invent what happens in a video or claim to have viewed
  footage that was unavailable.
- If an article does not exist, reconstruct from the original description,
  verified footage/transcript and other documented sources. Flag sparse
  evidence and avoid fabricating details.
- Put the verified new video embed at the top of the post; preserve the
  original publication date where known, use the existing permalink
  for migrated posts, set a relevant share description and categories
  including `parrots`, and record provenance where appropriate.
- Prepare reviewable drafts and diffs; avoid duplicate posts. Existing
  articles may need only an embed update or a restoration of lost
  original wording. Respect the 36 retain-current decisions. Preserve
  original blog prose and supplement with meaningful original YouTube
  description material when approved; do not invent footage details.
- Use Australian English and the established editorial voice. Keep
  `share_description` at 120-180 Unicode graphemes, normally with zero
  or one relevant emoji at the end (up to two only when justified).
  Keep the complete Bluesky draft, including two newlines and canonical
  URL, at or below 300 graphemes. Avoid em and en dashes, invented facts
  and promotional filler. Validate grapheme counts before publication.
- Prepare optional updated YouTube descriptions from approved article
  text, but do not modify the YouTube channel or upload videos without
  explicit authorisation.
- Publish only explicitly authorised articles with verified public or
  already scheduled replacement videos. Unscheduled drafts require a
  separate release decision. Do not infer approval from video matching,
  article text approval or a pending evidence record.
- Create a narrowly scoped pull request, verify the exact candidate and
  automated checks, obtain owner merge approval, and verify the production
  deployment. Record visual acceptance separately from build success.
  Bird-mode navigation and archive features include eligible published
  posts automatically.

## Outstanding Wild-Bird Recordings (1 December 2026)

A separate group of 16 historical wild-bird recordings remains open for
cross-channel reconciliation. These are not part of the intended pet-bird
scope of the migrated Channel Chirp website. The private inventory records
the original archived recordings; their correspondence with current
Super Nature World uploads has not yet been established.

- [ ] Obtain a complete read-only inventory of Super Nature World Videos
  and Shorts, including all visibility states.
- [ ] Compare all 16 historical recordings against that inventory using
  original recording dates, titles, durations and footage where necessary.
- [ ] Record confirmed matches, distinct editions and unresolved cases
  individually in the private migration ledger.
- [ ] Decide any remaining preservation or release actions separately;
  do not infer that an unmatched recording is missing or needs re-uploading.
- [ ] Reconcile the findings before requesting any channel-retirement approval.

No new website articles, YouTube uploads, release or visibility changes,
deletions or retirement actions are proposed by this review. Keep exact
IDs, local paths and owner review evidence in the private inventory.
The earlier migration progress table remains a historical snapshot, not
a current final count.

## Required Checks Before Further Publication or YouTube Retirement

1. Continue the existing reviewed inventory: complete the 58 unscheduled
   draft reviews and outstanding evidence cases, preserving the published
   and retained articles. Verify release eligibility before further publication.
2. Publish *only* approved reworked posts, not the original bulk archive.
3. Review legacy source images for privacy, consent, embedded personal
   documents, metadata, and conversion to JPEG XL.
4. Verify Soundborb's **approved** audio and assets under `/chirp/`,
   without external domain runtime dependencies; verify hashes and playback.
5. Test Bird content isolation, recent-posts counts, back-to-McRetro
   controls, keyboard navigation, mobile sizes, and each theme's
   header/sidebar changes.
6. Use verified McRetro replacement video IDs in newly published articles,
   respecting existing release schedules and explicit owner decisions.
7. Keep the original Git snapshot and preserve original video metadata
   and source files before any YouTube retirement. Do not retire the
   original YouTube channel until desired content is approved, migrated
   and tested.

This plan does not authorise media uploads, DNS changes, destructive
operations, article publication or merging to `main` without explicit
owner approval.
