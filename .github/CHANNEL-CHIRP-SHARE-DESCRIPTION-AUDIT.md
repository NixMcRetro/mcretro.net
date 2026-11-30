# Channel Chirp share description audit

Status: deferred for later review. No article changes authorised by this tracking document.

## Scope

Reconcile the approximately 169 newly migrated Channel Chirp articles against the migration ledger and Git history; verify the exact list before auditing. Preserve established post IDs and previous owner decisions. Do not reopen approved article prose, images, captions or video embeds.

## Review criteria

Use the current private editorial guide and Share Description Style Guide as the authoritative references. The latter specifies:

- Target 120–180 Unicode graphemes in the description; full Bluesky draft including two newlines and canonical URL must not exceed 300 graphemes.
- Normally zero or one relevant emoji at the end; up to two only when justified.
- No em or en dashes in generated descriptions; use ASCII hyphens when needed.
- Friendly Australian English, lightly mischievous where appropriate; respectful for personal or serious material. No clickbait, invented facts or generic promotional copy.
- One approved share_description front-matter field; no changes to article content as part of this audit.

## Short and video-led articles

Owner guidance, 1 December 2026: some articles contain very little written material or consist largely of a video. Treat the lower length target as a review flag, not an automatic failure. Keep a shorter accurate description when the available source cannot support more useful detail. Never pad, repeat, or invent footage details to reach 120 graphemes. Do not claim to have watched inaccessible footage. Use verified source text, original video descriptions or other reliable evidence when available. Record a justified short-description exception in the private ledger. The 300-grapheme composer limit remains a hard check.

## Later audit workflow

- [ ] Confirm the exact migration cohort and compare current front matter against source SHAs.
- [ ] Check grapheme lengths, full composer lengths, emoji placement, dashes, accuracy, tone and source support.
- [ ] Classify each entry: keep; justified short exception; revise; needs evidence or owner scrutiny.
- [ ] Preserve original descriptions and record proposed changes and evidence privately. Prioritise genuine accuracy and style problems over length alone.
- [ ] Present only meaningful exceptions or proposed revisions for review; obtain explicit authorisation for exact changes and a separate publishing PR.
- [ ] Verify deployment and update the private publishing log only after authorised merge.

No descriptions, posts, media, sharing settings or YouTube schedules are changed by this PR. Do not merge without owner permission.
