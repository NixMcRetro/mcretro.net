# McRetro.net CSS Architecture

This is the maintenance map for the external CSS tracked in this repository. It describes the existing cascade, not a proposed redesign. Keep this guide and the `CSS-DOC:` comments beside the relevant rules up to date when behaviour changes.

## 1. Shared website cascade

`_layouts/default.html` loads these sheets in this order. Later rules can override earlier ones, subject to specificity and importance.

| Order | File | Responsibility |
| --- | --- | --- |
| 1 | [style.css](../assets/css/style.css) | Local fonts, shared theme variables, base typography, masthead, navigation, content/sidebar, blog cards, post metadata, footer, media, search and responsive foundations. |
| 2 | [overrides.css](../assets/css/overrides.css) | Accumulated refinements, scoped article/media spacing, archive and sidebar controls, sharing and code-copy UI. |
| 3 | [page-components.css](../assets/css/page-components.css) | Scoped About, Channels, Goodies, recipe and released-article invitation presentation. |
| 4 | [dialup.css](../assets/css/dialup.css) | Historical Windows 95/98 Explorer, dialler and persistent taskbar, loaded globally because the sidebar can launch a connection. |
| 5 | [bird-theme.css](../assets/css/bird-theme.css) | Parrot mode palette, navigation/sidebar visibility, tagline and theme-specific control colours. |
| 6 | [channel-chirp.css](../assets/css/channel-chirp.css) | Original Channel Chirp appearance, page-specific cards, archive, search, flock profiles, sidebar and copyright layout. |
| 7 | [sticky-navigation.css](../assets/css/sticky-navigation.css) | Progressive sticky-header enhancement across themes. |
| 8 (conditional) | [soundborb.css](../chirp/soundborb/soundborb.css) | Soundborb-specific component styling, loaded only when the page sets `soundborb: true`. |

Page-specific stylesheets can also be linked from page content. Pagefind supplies its own generated search stylesheet. Read the actual page markup as well as the default layout before diagnosing a cascade conflict.

### Light, Dark and Parrot modes

The shared tokens are declared in `style.css`; its dark root selector overrides them. `bird-theme.css` supplies the Bird palette. `assets/js/theme.js` sets the root's `data-theme` attribute and handles the persisted theme preference.

The implementation uses the name **bird** for Parrot mode. Do not rename the attribute value just to change the display name. Parrot mode also changes the available navigation and sidebar content; it is not merely a recolour. Keep inactive navigation, sidebars and footer variants hidden from keyboard navigation.

Channel Chirp uses two independent pieces of context:

- `data-theme="bird"`: the active appearance.
- `data-chirp-landing="true"` and the `channel-chirp-page` body class: the dedicated Channel Chirp layout.

Some Bird article rules also depend on `data-chirp-article="true"`. Shared parrot articles render both footer variants and CSS shows only the one matching the active theme, with the Channel Chirp copyright bar and shared 40px gap in Bird Mode, without changing the article's existing page shell. Dedicated Channel Chirp pages keep their single copyright footer; unrelated pages retain only McRetro's footer. Read the selectors rather than assuming every Bird-coloured page has the landing-page structure.

Use semantic palette variables such as `--text`, `--link`, `--panel`, `--muted`, `--border-soft` and `--focus` where the component already uses them. The Windows 95/98 reconstruction intentionally has independent period colours. Do not unintentionally retheme historical artwork or the independent applications.

### Typography

The main theme hosts Merriweather and Montserrat locally, with multiple weights and Unicode subsets. Korataki is used for branding. Preserve the font-face declarations, their subsets and the OFL notices. Keep heading, body, control and wordmark styling distinct.

**McRetro is the reference layout for all three modes.** Shared sidebar headings, calendar controls, navigation spacing, action buttons and responsive geometry must inherit the McRetro rules in `style.css` and `overrides.css`. Bird-specific rules should set colours and visibility, not duplicate those measurements. Keep intentional exceptions for the longer mobile wordmark, historic article presentation, unique content, and the copyright footer. Search has two front ends on one Pagefind index; maintain matching field, status and result-card geometry.

### Responsive layout

These are the principal shared breakpoints, not the only breakpoints in the repository:

| Width | Existing role |
| --- | --- |
| 860px and below | Main content and sidebar stack. |
| 750px and below | Mobile navigation and related article metadata/layout rules. |
| 500px and below | Smaller header, typography and control refinements. |
| 520px and below | Soundborb-specific clip layout, queue height and toolbar wrapping. |

Other component-local thresholds exist. Avoid globally changing a breakpoint to correct one component. Test just above and below the affected threshold as well as typical desktop and phone widths.

## 2. Where to make changes

| Change | Start with |
| --- | --- |
| Shared base typography, tokens, layout | style.css |
| A scoped correction to existing shared content | overrides.css, then review whether it belongs in the base |
| About, Channels, Goodies, recipe and released-article invitation presentation | page-components.css |
| Parrot palette or theme-specific visibility | bird-theme.css |
| Channel Chirp-specific cards, search presentation, profiles, sidebar palette or footer | channel-chirp.css; shared geometry belongs in style.css or overrides.css |
| Dial-up Explorer, connection windows and taskbar | dialup.css and mcretro-dialup.js |
| Sticky positioning | sticky-navigation.css and sticky-navigation.js |
| Soundborb controls, queue and library | chirp/soundborb/soundborb.css and soundborb.js |
| Restored exhibits and standalone applications | Their own stylesheet and HTML entry point |

The large overrides file is chronological. Its later rules may intentionally supersede older rules. A duplicate-looking selector is not proof of dead CSS. Audit the cascade and actual usage before moving or consolidating anything.

For footer spacing, distinguish the shared page wrapper from the individual columns: a gap on just the sidebar cannot guarantee space beneath a taller content column. [PR #401](https://github.com/NixMcRetro/mcretro.net/pull/401) moved the existing 40px gap to the shared content wrapper; this documentation branch preserves that merged behaviour.

## 3. Markup and script contracts

CSS owns presentation. Templates and JavaScript own structure and interaction.

| Area | Related implementation |
| --- | --- |
| Theme and header | _layouts/default.html, _includes/header.html, assets/js/theme.js, header-taglines.js |
| Sticky/mobile navigation | assets/js/sticky-navigation.js, mobile-navigation.js |
| Article and blog layout | _layouts/post.html, _includes/channel-chirp-blog-roll.html |
| Sidebar, calendar and random posts | _includes/sidebar.html, _includes/channel-chirp-sidebar.html, assets/js/archive-calendar.js, channel-chirp-archive.js, channel-chirp-random.js |
| Accordions | assets/js/accordion-navigation.js |
| Media sizing | assets/js/post-media-layout.js |
| Share and copy feedback | assets/js/post-share.js, post-code-copy.js |
| Main search | assets/js/search-page.js and generated Pagefind UI |
| Channel Chirp search and flock tabs | assets/js/channel-chirp-filter.js, chirp-flock-tabs.js |
| Dial-up reproduction | _includes/modem-connection.html, assets/js/mcretro-dialup.js |
| Soundborb | chirp/soundborb/index.md, soundborb.js and clips.json |

Preserve IDs, state classes, data attributes, ARIA relationships, focus indicators, and reduced-motion behaviour unless a coordinated feature change explicitly requires them. A visual correction must not accidentally alter functionality.

## 4. Independent stylesheets

| File | Responsibility |
| --- | --- |
| [Fish Tank World gallery](../homepages/fishtankworld/gallery/gallery.css) | Historical standalone gallery presentation. |
| [GeoCities](../homepages/geocities/geocities.css) | Public exhibit, searchable directory, restored artwork/navigation, theme-aware scoped refinements. |
| [GOATPAD](../homepages/goatpad/styles.css) | Standalone historical sound grid, instrument housing, startup, sequence indicators, touch and animation states. |
| [VRAMpage MD](../homepages/vrampage-md/style.css) | Standalone emulator workshop, native video scaling, diagnostic and chip controls, appearance and responsive layout. |

GOATPAD and VRAMpage MD do not inherit the shared site's theme system simply because they are hosted under the same domain. Preserve GOATPAD's pad/column mapping and VRAMpage's native drawing buffer. The GeoCities exhibit is integrated with the shared site, so its scoped additions must not affect unrelated pages.

### VRAMpage MD: protected release stylesheet

The hosted v0.5.1 stylesheet includes a narrowly approved CSS-DOC comment overlay. The public SHA256SUMS.txt describes the actual hosted bytes. The original reviewed checksum-list hash, source archive hash, source commit and executable/ROM protections remain pinned. The verifier also strips only standalone CSS-DOC tokens and requires the original stylesheet SHA-256. Any functional CSS change must be handled as a separate release update. These notes summarise the annotated stylesheet:

- VRAMpage MD standalone workbench Styles the emulator workshop, native video display, diagnostics, conceptual chips, contact controls and responsive workbench. app.js and associated modules own emulator and experiment state. Keep CSS scaling separate from the native drawing buffer; later versioned rules intentionally override earlier presentation. See CSS-ARCHITECTURE.md for loading order and maintenance guidance.
- Indicators and controls: visual status must reflect the experiment state, not imply a changed electrical model.
- Fullscreen video: letterbox the native 320 x 224 drawing buffer; do not stretch or filter the pixel data.
- Compact workbench: reduce player footprint and keep diagnostics collapsible without changing emulation.
- Screen budget: measure surrounding controls and preserve aspect ratio when constraining the displayed canvas.
- Appearance: live prefers-color-scheme rules belong to this standalone application, not the McRetro theme switch.
- Chip diagrams: positions are conceptual, not physical IC pin numbering.
- Contact switches: present independent VRAM controls consistently with work RAM.
- Shared chip workbench: keep the four modeled groups visible and clearly distinguished.
- Disabled contact actions: avoid false pressed feedback when a contact is held.
- Short landscape and narrow-screen refinements: preserve the region/cartridge controls within the existing height budget.

### BleepGarden / OP-1 Browser Lab

The OP-1 entry point contains its own base styles and links these ten external sheets in this order:

| Order | File | Responsibility |
| --- | --- | --- |
| 1 | [workspace.css](../homepages/op-1/workspace.css) | Clip timeline, lanes and workspace actions. |
| 2 | [comfort.css](../homepages/op-1/comfort.css) | Tabs, theme chrome, dialogs and desktop keyboard dock. |
| 3 | [simplified.css](../homepages/op-1/simplified.css) | Simple/Advanced/Focus visibility and task-based home screens. |
| 4 | [tracker.css](../homepages/op-1/tracker.css) | Four-channel tracker, mixer, arrangement and finish actions. |
| 5 | [music-maker.css](../homepages/op-1/music-maker.css) | Beginner song interface and audition controls. |
| 6 | [casio-keyboard.css](../homepages/op-1/casio-keyboard.css) | Keyboard, tabs and touch sizing. |
| 7 | [riff-recorder.css](../homepages/op-1/riff-recorder.css) | Riff capture and musical-change actions. |
| 8 | [song-sections.css](../homepages/op-1/song-sections.css) | Arrangement cards and editing tools. |
| 9 | [beginner-polish.css](../homepages/op-1/beginner-polish.css) | Branding, finish flow and late dark-mode refinements. |
| 10 | [tracker-corner.css](../homepages/op-1/tracker-corner.css) | Beginner-facing tracker access and final palette refinements. |

The later files deliberately refine earlier layers. OP-1 uses its own `data-op1-theme` state and studio mode classes; it is not controlled by the main McRetro theme. Preserve the existing physical instrument, editor state, audio engine and original tracker.

## 5. Maintenance workflow

1. Identify the affected page, theme, selector and state in browser developer tools.
2. Check the loaded stylesheets and winning declarations, including specificity, media conditions and source order.
3. Choose the narrowest responsible stylesheet. Prefer explaining why a non-obvious rule is needed, not repeating what the declaration says.
4. Keep historical comments and attribution. Add or revise a section comment when changing the corresponding behaviour.
5. Keep documentation-only changes separate from behaviour changes. Do not reorder, reformat, deduplicate or rename selectors in a comments-only PR.
6. Run the existing Jekyll regression checks and the relevant application checks. For behaviour changes, compare real browser captures in all affected themes, viewport widths and interactive states.

### Verify a comments-only revision

From the repository root:

```sh
node .github/tests/css-documentation-only.mjs BASE_COMMIT HEAD_COMMIT
```

This checker compares the complete tracked external CSS inventory, removes only newly added, standalone `CSS-DOC:` blocks from the candidate, verifies that those blocks occur outside existing comments and quoted strings, and requires the remainder to match the baseline exactly. It is intentionally stricter than a parsed-declaration comparison: existing comments, line endings, declarations and order must survive unchanged. It rejects changes to already existing documentation blocks in the baseline by design; use an ordinary review for edits to existing comments.

The initial documentation pass covers all 20 tracked external CSS files: all 20 have in-file additions, including the narrowly verified VRAMpage MD documentation overlay. It does not rewrite inline styles embedded in historical HTML, generated Pagefind assets, dependencies or third-party material. It does not perform unused-rule removal, cascade consolidation, or visual redesign.

## 6. Repeatable CSS audit

The CSS visual comparison workflow also produces `css-inventory.md` and `css-inventory.json` in the `css-comparison` artifact. The inventory lists repeated selector/context groups, exact cross-file property collisions and class/ID tokens absent from both tracked text sources and generated HTML/JS. Treat this as a review queue, not a deletion list: dynamically built classes, third-party markup, selector overlap, shorthand effects and interaction states need separate verification. Run `node .github/tests/css-inventory.mjs _site css-comparison` after building the site and installing the workflow's pinned parser dependencies. The visual comparison remains a separate exact-match gate.

The final retired-markup review is recorded in `CSS-AUDIT.md`. Keep the Pagefind result-URL rules despite absent literal tokens, and retain the live JavaScript-generated custom Dial-up artwork. To compare against an older baseline, pass its SHA and optionally an output directory: `node .github/tests/css-visual-compare.mjs _site BASE_SHA OUTPUT_DIR`. The final consolidation PR runs both incremental and cumulative exact screenshot checks.
