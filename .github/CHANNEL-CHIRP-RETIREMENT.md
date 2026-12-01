# Channel Chirp: Staged Migration to McRetro

**Status (2 December 2026):** The approved article migration is complete.
The farewell website has been relocated to
[NixMcRetro/channelchirp.com](https://github.com/NixMcRetro/channelchirp.com).
It publishes directly from `main` at the repository root, with Jekyll
processing disabled. The owner accepted staging and production, confirmed
both https://channelchirp.com/ and https://www.channelchirp.com/ work, and
confirmed HTTPS enforcement. Domain ownership and targeted DNS checks
were completed. The owner subsequently authorised retirement of the original
GitHub account; GitHub confirmed its deletion on 2 December 2026.
The original YouTube channel has not been authorised for retirement.

**Historical source:** `ChannelChirp/website`, commit
`4bb407a15f29cb75000d4ef636d441af009b2a48`. The historical Git repository
has been backed up privately and restored successfully; the owner accepted
Cold Storage verification as complete. The final redesigned farewell page
is preserved separately at source commit
`9c13f48dfb3c14e26fafde66741703cc109f297b`. Use the private preserved
Git history and final production backup for provenance rather than depending
on a live URL in the deleted original repository. The historical repository
name and commit hashes are provenance only, not operational dependencies.
Backup locations and private
migration evidence remain in the private project index.

**Historical inventory:** 229 original post files. The initial comparison
against McRetro main at `16e0b8bc441df9935af32ca6c695a72888ff3d57` found 50 exact
date-and-slug filename matches and 179 unmatched filenames. That preliminary
comparison has been superseded by a detailed article and video reconciliation.

## Migration Progress (1 December 2026)

| Phase | New articles | Merged PR |
| --- | ---: | --- |
| Phase 1 | 9 | #412 |
| Phase 2 | 45 | #413 |
| Phase 3 | 23 | #414 |
| Stage 5 | 58 | #416 |
| Stage 6 | 20 | #418 |
| Recovery sequence | 6 | #419 |
| Farewell | 1 | #420 |
| Final approved articles | 7 | #422 |
| Birds Aren't Real! | 1 | #428 |
| **Total** | **170** | |

The private final reconciliation (CP55) verified all 170 distinct new post
paths on main at commit `5284c74029377f3e20fbaac60350aa87a0523fa6`,
which contained 1,140 top-level Markdown posts. The existing-post correction
in #419 and farewell refinement in #421 are not additional articles.

All 229 historical articles have a recorded disposition: 170 newly restored,
55 previously associated with 53 existing posts, two further retain-current
decisions, and two archive-only articles. The 227 represented source articles
correspond to 225 distinct destination posts. All desired article editorial
approvals are complete; preserve the original 36 retain-current decisions.
The 170 new articles have unique historical permalinks and 174 distinct
replacement embed IDs. The latest deployment for #428 succeeded; repository
checks do not establish live HTML, redirects or video playback.

Across 264 original video IDs, all historical recordings are indexed in
saved Cold Storage and successful technical-probe inventories. All 264
replacement IDs have been identified: 263 appear in saved Studio exports
and one was initially owner-reported. The later CP60 inventory and CP62
handover account for all 264 replacement IDs in saved Studio snapshots.
The original channel catalogue contains 265 distinct IDs; 264 have exact
archive/probe ID matches, while the remaining recording has an owner-confirmed
playable original source and private transfer, not an exact old-rendition
backup. The owner also confirmed private transfers and playback of both
protected recordings. These are dated evidence and owner confirmations,
not independent proof of live visibility, identical editions or durable
backup integrity. No exact
replacement-ID match was found in the saved backup inventories; other
archives may contain those editions. Verify actual backup coverage before
retirement. Preserve distinct edits and protected drafts separately.

The deferred share-description audit (#425) is not a retirement blocker.
No YouTube release schedule, visibility or retirement change is implied by
article publication.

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
videos on the main McRetro YouTube channel**, with wild-bird recordings
associated with Super Nature World. Approved website articles may be in
place before their corresponding video releases. The original Channel Chirp YouTube channel will
eventually be retired. Do **not** bulk-publish the original 229 historical
posts or embed links to old videos that are scheduled to disappear.

- Existing released articles stay at their established McRetro permalinks.
- New posts are added as usual, normally with the `parrots` category,
  and automatically become eligible for the random-bird widget.
- Use `channel_chirp: false` for unrelated Parrots category entries.
- The preserved original Git snapshot is a historical reference, not an
  extra published blog archive. Keep unpublished migration metadata in
  private storage, not this public repository.
- Record original-to-McRetro article/video IDs in a private migration
  inventory. Do not expose private or unscheduled video URLs or drafts.
- With explicit owner approval, articles may be published with verified
  replacement embeds before video release, including specifically authorised
  draft-video embeds. Playback may be unavailable until release; do not
  reschedule videos or change visibility. Do not infer blanket approval
  to disclose other private IDs.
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
`/chirp/`. All 509 original MP3 files match destination Git blob IDs.
All ten migrated article image blobs match the merged PR inventory: six
match historical JPEG/PNG originals and four match approved JPEG XL files
in private storage. The three original farewell PNGs and other historical
site assets remain identifiable in the preserved historical Git tree. These checks
are not a fresh playback, catalogue or independent full-source-backup test.
Do not link to audio or a player hosted by the original domain.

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
Do not overwrite raw descriptions. Only explicitly authorised replacement
embeds belong in published article files; other private or unscheduled
IDs remain in private storage.

The working review inventory and dated checkpoints are maintained in
private storage. Preserve the completed offline reviews, exported decision
JSON, record identities, evidence and proposal/current-content hashes
against the original dataset; do not restart accepted reviews. Preserve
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
  `share_description` targets 120-180 Unicode graphemes, normally with zero
  or one relevant emoji at the end (up to two only when justified). Shorter
  accurate descriptions are acceptable for sparse or video-led articles;
  never pad or invent details.
  Keep the complete Bluesky draft, including two newlines and canonical
  URL, at or below 300 graphemes. Avoid em and en dashes, invented facts
  and promotional filler. Validate grapheme counts before publication.
- Prepare optional updated YouTube descriptions from approved article
  text, but do not modify the YouTube channel or upload videos without
  explicit authorisation.
- Publish only explicitly authorised articles. Website publication can
  precede video release when the owner specifically approves the embed.
  Video release and visibility remain separate owner decisions. Do not
  infer approval from matching, text approval or a pending evidence record.
- Create a narrowly scoped pull request, verify the exact candidate and
  automated checks, obtain owner merge approval, and verify the production
  deployment. Record visual acceptance separately from build success.
  Bird-mode navigation and archive features include eligible published
  posts automatically.

## Wild-Bird Reconciliation (1 December 2026)

All 16 historical wild-bird recordings now have identified Super Nature
World destination IDs. They remain outside the intended pet-bird website
scope. Fifteen associations are supported by the saved Studio metadata;
the final draft upload is owner-reported. Historical copies are indexed.
Actual footage equivalence, processing, playback and exact replacement
backup integrity have not been independently verified.

- [x] Collect and reconcile available Super Nature World Videos and Shorts
  snapshots; no claim of exhaustive channel coverage.
- [x] Identify destination IDs for all 16 recordings and record the
  evidence and confidence privately.
- [ ] Verify durable original and replacement-edition backup coverage
  and integrity, including distinct edits, or obtain an explicit owner
  decision on acceptable preservation scope.
- [ ] Confirm any required playback checks and retirement decisions
  separately; no duplicate uploads or automatic releases.

Keep exact IDs, local paths, private evidence and unreleased metadata out
of the public documentation. No new article or release action is proposed.

## Final Retirement Checklist

- [x] Complete approved article reviews and reconcile all 229 source
  dispositions against the destination repository.
- [x] Identify replacement IDs for all 264 historical recordings, reconcile
  saved Studio snapshots and preserve protected draft decisions.
- [x] Reconcile migrated article images and all 509 Soundborb audio blobs
  against historical and approved publication sources.
- [x] Verify the latest article deployment. The owner marked final visual
  acceptance of Birds Aren't Real! complete in the retirement checklist.
  Prior owner visual acceptances remain valid.
- [ ] Address any genuinely outstanding live navigation, critical link,
  moving-home or Soundborb checks, if needed. Do not repeat accepted reviews
  or mistake scheduled video unavailability for a site failure.
- [x] Preserve the historical Git repository, verify restoration, and
  retain the separately preserved final farewell website. The owner has
  accepted Cold Storage verification; do not repeat it.
- [x] Relocate the farewell website to NixMcRetro/channelchirp.com, verify
  branch deployment and obtain owner acceptance of staging, both public
  domain addresses and HTTPS enforcement.
- [x] Complete account-level domain verification and targeted DNS checks.
  The owner accepted the remaining GitHub-only records as non-essential
  and authorised retirement of the original GitHub account. GitHub confirmed
  the account and repository deletion on 2 December 2026; the replacement
  repository remains accessible and Pages enabled.
- [ ] Verify exact replacement-edition backups and actual media integrity
  or obtain an explicit preservation-scope decision. Distinct edits and
  protected drafts require separate consideration.
- [x] Original GitHub retirement separately authorised and completed.
- [ ] Obtain separate explicit owner approval for original YouTube channel
  retirement after the preservation review. No YouTube visibility, release
  schedule, upload or deletion action is authorised by GitHub retirement.

The final reconciliation is recorded in the private project evidence.
Share-description refinements remain deferred; do not reopen completed
editorial reviews. No deletion, DNS, scheduling, visibility or channel
retirement action is authorised by this checklist.

This plan does not authorise media uploads, DNS changes, destructive
operations, article publication or merging to `main` without explicit
owner approval.
