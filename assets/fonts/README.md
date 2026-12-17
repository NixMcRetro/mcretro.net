# Self-hosted site fonts

This directory keeps the McRetro.net web fonts available on our own domain.

- **Merriweather:** Google Fonts revision v33, via Fontsource `fontsource/font-files` (`fonts/google/merriweather/files/`). Styles: normal 400, normal 700, italic 400.
- **Michroma:** Google Fonts revision v21, upright 400, Latin WOFF2. Used for the McRetro and Channel Chirp wordmarks.
- **Montserrat:** Google Fonts revision v31, via Fontsource `fontsource/font-files` (`fonts/google/montserrat/files/`). Styles: normal 400, normal 700.
- **Format:** WOFF2 only. Merriweather and Montserrat cover Cyrillic Extended, Cyrillic, Vietnamese, Latin Extended and Latin, with the exact Fontsource CSS unicode ranges. Michroma covers the Latin wordmark text.
- **Licensing:** all three families use the SIL Open Font License 1.1. Each font directory includes its own `OFL.txt` notice.
- **Implementation:** @font-face declarations in `assets/css/style.css`, with `font-display: swap`. No new external font service requests.

Version labels refer to Google Fonts asset revisions. Merriweather and Montserrat are unmodified Fontsource WOFF2 files. Michroma is the unmodified Google Fonts WOFF2 file.
