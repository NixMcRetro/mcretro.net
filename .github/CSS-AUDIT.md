# Shared CSS audit — 29 November 2026

Baseline: `f6ec72ca2ac08d040026e27d3ccc14202219b403` (merged documentation and footer fixes).
Scope: six shared McRetro/Channel Chirp external stylesheets, not the independent application packages.

## Inventory

A brace-aware inventory of style rules (excluding keyframe steps, including conditional blocks) found:

| File | Style rules | Repeated selector/context groups |
| --- | ---: | ---: |
| style.css | 208 | 2 |
| overrides.css | 517 | 27 |
| bird-theme.css | 45 | 5 |
| channel-chirp.css | 250 | 10 |
| sticky-navigation.css | 6 | 0 |
| soundborb.css | 85 | 7 |
| Total | 1111 | 51 |

Repeated selector groups are not evidence of unused code. They can provide distinct declarations, intentional later overrides, responsive behavior or fallback semantics. No deletion is justified merely by an unmatched selector on a sample page.

## Findings and disposition

- **style.css:** post metadata selectors have distinct typography/white-space declarations; Pagefind's root rule sets tokens separately from its dimensions. Leave both groups in place for now. Move only the Pagefind button capitalization from the trailing overrides rule to the existing matching base button rule; no intervening shared declaration sets this property.
- **overrides.css:** 27 groups; most concern the historical Dial-up explorer and dialog. Widths, spacing, font, border and dialog state rules have intentionally layered revisions. Isolate this subsystem only after a dedicated browser comparison of all dialog states, keyboard operation and mobile sizes. The repeated root selectors define disjoint tokens and are intentionally separate. Mobile category sizing is followed by hiding categories; audit markup and tests before removing dormant declarations. A repeated modem-page max-width declaration merits later review, but leave historical geometry untouched in this batch.
- **bird-theme.css:** five groups, including tagline color, wordmark, navigation buttons and mobile menu state colors. These reflect subsequent palette changes; leave them until the shared theme/Channel Chirp cascade is audited together.
- **channel-chirp.css:** ten groups include sidebar, cards, article metadata, navigation and earlier Nest markup. Some are overwritten by later presentation rules. Preserve the shared 40px footer gap and released-only article boundaries. Before removing any old Nest selectors, search templates, generated pages and JS class construction; this has not yet been completed.
- **sticky-navigation.css:** no repeated selector/context groups identified.
- **soundborb.css:** seven groups. Consolidate the root grid, adjacent button declarations, portrait grid/width and mobile gap, heading grid and repeated note bottom margin. Preserve the final winning declarations, all state selectors, and the card/toolbar/mobile geometry. The original heading-row justify-content and flex-wrap declarations are retained to avoid gratuitous computed style differences.

## First consolidation batch

Three stylesheets change; no templates, audio, application logic, theme palette, VRAMpage release, or historical content change. This is a deliberately small first batch, not a blanket duplicate-removal exercise.

The paired browser workflow serves the same generated Jekyll pages for both variants, substituting the baseline CSS only. It checks desktop and phone widths, Light/Dark home/blog/search and Bird home/adventures/Soundborb, including populated Soundborb queue and search. It saves before/after viewport screenshots and selected computed styles/geometry. External requests and motion are controlled for repeatability, so the comparison is not a test of all media, animation or browser engines. Existing functional CI remains required.

## Next stages

1. Review the actual comparison results before merging the first batch.
2. Extend the audit to declaration-level cross-file conflicts, template/JS usage and coverage on representative single articles, archives, menus, dialogs and interactive states. Record evidence rather than label a selector dead from a single snapshot.
3. Create dedicated Dial-up and Bird theme/Channel Chirp comparison suites before moving their layered rules.
4. Consolidate by subsystem, preserving source-order interactions and all breakpoints. Do not aim for an arbitrary file-size target.

## Consolidation batch 02: Dial-up extraction

The Windows 95/98 presentation is extracted into `assets/css/dialup.css`, loaded immediately after `overrides.css` on every shared-layout page. The two original rule groups and native-control isolation rule retain their original relative order and declarations. No behaviour or geometry refactoring is included. The browser comparison now tests Explorer, new-connection wizard, setup, progress, connected/details and minimised states in both standard themes at desktop and mobile sizes, in addition to the previous 18 comparisons. Baseline runs before the new sheet existed receive an empty baseline response for that stylesheet. Existing functional tests now reference the extracted sheet. Merge only after verification.

## Consolidation batch 03: Parrot palette and Channel Chirp

Remove five repeated groups in `bird-theme.css`: wordmark and tagline colour, the two control palettes, and mobile navigation-state palette. Preserve final colours and existing selectors, specificity and theme/visibility boundaries. Remove superseded Channel Chirp navigation border, sidebar and article panel rules; consolidate active navigation weight, year heading colours/spacing and article metadata flex/accent-bar declarations. Leave the layered Nest preview cards and legacy Nest widgets in place until usage and mobile override evidence are stronger. No change to footer gap, JavaScript, historical media or posts. Expand the comparison suite with a released article, archive index and month, About, Diet, search and an open phone menu, for 55 expected comparisons. Existing functional tests remain required. Exact screenshot comparison continues to retry nondeterministic renders without pixel tolerance.

## Consolidation batch 04: Page components

Extract the trailing, page-specific artwork, Channels banners, recipe caption/heading, released-parrot invitation and Goodies collection rules into `assets/css/page-components.css`, loaded immediately after overrides.css. Shared McRetro wordmark sizing stays at the end of overrides.css. Other rules retain their order and declarations verbatim. Existing tests referencing moved rules are redirected to their owning stylesheet. Add Light/Dark comparisons for About, Channels and Goodies with representative panels open, a recipe and a released article in its standard theme (75 planned comparisons total). This is structural separation, not a reduction in the amount of actual CSS served. No content, JavaScript or historical media changes. Full unused-selector audit remains pending.

## Consolidation batch 05: Shared metadata and advisory evidence

After batch 04, a brace-aware same-file inventory counted 1,088 style rules and 29 repeated selector/context groups across eight sheets (excluding keyframe steps). The remaining groups included 23 in Dial-up, two each in style.css, overrides.css and channel-chirp.css. Consolidate three straightforward repeated groups: post metadata typography/white-space, Pagefind root dimensions/tokens, and mobile metadata width. Retain the category display/sizing group, all Dial-up layers, and the two layered Nest groups until evidence supports changes. The new `css-inventory.mjs` uses a CSS parser and selector parser to produce a repeatable inventory, exact cross-file declaration collisions and conservative literal class/ID usage leads from tracked source and generated HTML/JS. It is advisory: exact-selector conflicts are not full cascade analysis, and missing tokens do not prove unused CSS. The report is saved alongside the 75 visual comparisons. No dead-rule deletion in this batch. Review actual CI evidence before any further removal.

## Consolidation batch 06: Retired markup and final review

Evidence: [PR #407 inventory and paired captures](https://github.com/NixMcRetro/mcretro.net/actions/runs/46260364270/artifacts/15308979632), produced against head `ce5872d85026f921dde4519a19a291e8ae13816f`. It scanned 1,128 tracked source files and 1,423 built HTML/JS files, found 87 rules with at least one absent literal class/ID, and reported no selector parse warnings. Review of the current sidebar and blog-roll templates, Dial-up connection markup and the class construction in mcretro-dialup.js, channel-chirp-filter.js, channel-chirp-archive.js, channel-chirp-random.js and chirp-flock-tabs.js supports retiring the old archive dropdown, Goodies directory link, radio-choice Dial-up/old art, and earlier Nest hero/intro/widget/sidebar/profile markup. Preserve live selector arms in mixed rules, including close/focus controls, current flock navigation and theme visibility. Preserve the live custom connection pixel-monitor/phone art generated by JS. Retain four Pagefind result-URL rules as third-party markup may be generated at runtime. No deletions based solely on selectors not matching sample pages.

Candidate disposition: 74 complete obsolete rules removed, 9 mixed selector rules trimmed, four Pagefind rules retained. No historical content, application code, or protected media changes.

Cross-file review: 29 exact property groups (19 differing values/importance): seven Pagefind pairs, eight mobile navigation control pairs, two mobile body typography pairs and twelve Bird palette/navigation/wordmark pairs. The later rules implement intended focus, sizing and theme behaviour; identical declarations in these layers are low-priority and retained to avoid further cross-file cascade reordering. The audit cannot prove complete coverage of all dynamic selectors, conditional media, or historical routes. Keep the remaining Dial-up geometry layers and active Nest card rules rather than remove them to meet a numeric target.

Final verification adds a second 75-case comparison against the original post-documentation/pre-consolidation baseline `f6ec72ca2ac08d040026e27d3ccc14202219b403`, in addition to the immediate parent. These use the same candidate markup and baseline stylesheet substitution, including empty baseline responses for newly extracted files. The cumulative report is stored in the artifact's `cumulative/` directory. Merge only after both comparisons and the functional checks pass. The permanent audit remains advisory, never automatic deletion.
