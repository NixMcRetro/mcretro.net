# Channel Chirp: Staged Migration to McRetro

**Status (30 November 2026):** McRetro PR #282 has merged. The original
Channel Chirp website has been replaced by a moving-home page through
ChannelChirp/website PRs #1, #2 and #3. The original website source remains
in Git history. The video and article migration is ongoing; the status of
the original YouTube channel must be verified before retirement.

**Historical source:** [Original website snapshot](https://github.com/ChannelChirp/website/tree/4bb407a15f29cb75000d4ef636d441af009b2a48).
Use the commit rather than deleted archive branches.

**Initial inventory:** 229 historical post files; 50 exact date-and-slug
filename matches against McRetro main at `16e0b8bc441df9935af32ca6c695a72888ff3d57`;
179 unmatched by filename. These are preliminary candidates, not verified
video mappings or proof that 179 videos remain unpublished.

## The Intended Experience

**One root:** `https://mcretro.net/chirp/`. There must be **no separate,
public historical-post archive**. All Channel Chirp sections and tools will
live directly beneath `/chirp/`, with coherent navigation and sidebars.

**Bird mode is a content filter, not simply an additional colour palette.**
- Light and Dark preserve the ordinary McRetro navigation, recent posts,
  blog archives, search, and post-to-post navigation.
- Bird changes the header/logo, six-item nav, sidebar, recent posts, search
  and previous/next articles to a **Channel Chirp-only experience**.
- Only released McRetro posts in `site.categories.parrots` are included,
  except those explicitly marked `channel_chirp: false`. The Little
  Corella article (three unrelated videos) is the current exception.
- The bird sidebar lists **four random published conure posts**, refreshed on page load and with a Shuffle again button
  and its search filters the released bird index; it does not search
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
  checklist when necessary. Do not expose unpublished video URLs.
- Released adventures appear in the Bird-only Adventures roll and archive calendar as new articles are published.

## Migrated Features and Remaining Verification

- Flock profiles and images for Pudge, Tillie, and Chip, following a
  metadata and privacy review.
- The Soundborb app, its catalogue, and all **509 approved individual MP3
  clips** (15,330,556 source bytes). Preserve its queue, favourites,
  Party Parrot, and responsive layouts in a dedicated direct child URL,
  `/chirp/soundborb/`.
- The Diet page at `/chirp/diet/` and the released-only archive at `/chirp/archive/`.
- Original channel branding adapted to McRetro's three modes and
  JPEG XL image policies.

The current repository contains the Soundborb audio and flock pages under
`/chirp/`. Verify the final published catalogue, playback and feature
parity against the original approved inventory if needed. Do not link
to audio or a player hosted by the original domain.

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
3. Seed candidate matches from the 50 exact filename matches. Compare
   the actual article text and old/new video metadata, then reconcile
   the other 179 articles and any video-only records. Do not assume
   equal filenames prove equal footage.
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

Keep private/unlisted IDs, private footage, credentials and unpublished
drafts out of the public Git repository. Do not overwrite raw descriptions.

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
  original wording. New article drafts remain unpublished until approved.
- Prepare optional updated YouTube descriptions from approved article
  text, but do not modify the YouTube channel or upload videos without
  explicit authorisation.
- Publish only when the associated new video is released and the article
  has been approved. Bird-mode navigation and archive features include
  eligible published posts automatically.

## Required Checks Before Further Publication or YouTube Retirement

1. Source review of the 229 historical articles to identify what has
   actually been re-released and what remains deliberately unpublished.
2. Publish *only* approved reworked posts, not the original bulk archive.
3. Review legacy source images for privacy, consent, embedded personal
   documents, metadata, and conversion to JPEG XL.
4. Verify Soundborb's **approved** audio and assets under `/chirp/`,
   without external domain runtime dependencies; verify hashes and playback.
5. Test Bird content isolation, recent-posts counts, back-to-McRetro
   controls, keyboard navigation, mobile sizes, and each theme's
   header/sidebar changes.
6. Replace references to the retiring original YouTube channel in
   newly published articles with verified McRetro video URLs at the
   time of each re-release.
7. Keep the original Git snapshot and preserve original video metadata
   and source files before any YouTube retirement. Do not retire the
   original YouTube channel until desired content is approved, migrated
   and tested.

This plan does not authorise media uploads, DNS changes, destructive
operations, article publication or merging to `main` without explicit
owner approval.
