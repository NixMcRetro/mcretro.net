# GitHub Actions maintenance

The site is a personal archive. Use pull requests to change main; do not merge before the relevant checks pass. The main deployment builds and verifies the actual published site, including archival boundaries, CSP, generated links, photographs, and approved application source packages. These integrity checks are intentional and remain mandatory for publication.

| Workflow | When it runs | Purpose |
| --- | --- | --- |
| Deploy Jekyll site with Pagefind | Every PR to main, site-related pushes to main, manual | Build and integrity checks; only main publishes |
| Website browser checks | Relevant PRs, manual | Current desktop/mobile functionality, screenshots and computed styles; optional historical comparison via manual baseline |
| CodeQL (targeted) | Relevant PRs, monthly, manual | Security |
| Preserve Blog Article Media | Relevant PRs | Detect unintended article media removal |
| BleepGarden Browser Regression | Relevant PRs, manual | Preserve current and older compatibility tests; manually archive source |
| Soundborb browser checks | Relevant PRs, manual | Real audio playback and controls |
| Validate R2 Photo Gallery source | Relevant PRs, manual | Gallery catalogue and utility tests |
| McRetro Link Audit | Manual | Offline link and asset audit |

Routine browser tests do not compare against historical pixel-perfect screenshots. To investigate a CSS regression, manually run Website browser checks with an explicit baseline SHA; the original comparison is retained. Do not update baseline exceptions merely to make an intentional design change pass.

For main branch protection, require the stable `build` and `release-source` jobs from Deploy Jekyll site with Pagefind (check their exact displayed names in Settings > Rules > Rulesets). Require pull requests, with no approval count for a single-maintainer repository, and require relevant optional checks to pass before merging. Do not make path-filtered checks unconditionally required, because they may never be triggered. Verify rules in the GitHub UI before enabling them.

After merging, verify that the actual main-branch deployment run finishes successfully, not merely that the PR is merged. If a build fails, inspect its logs and correct the cause rather than bypassing archival or security protections.
