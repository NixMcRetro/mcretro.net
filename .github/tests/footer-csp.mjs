import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = path => readFileSync(new URL('../../' + path, import.meta.url), 'utf8');
const footer = read('_includes/footer.html');
const css = read('assets/css/style.css');

test('shared footer has no inline styles', () => {
  assert.doesNotMatch(footer, /\bstyle\s*=/i);
  for (const name of ['footer-rule', 'footer-badges', 'footer-badge', 'footer-details']) {
    assert.ok(footer.includes('class="' + name + '"'));
    assert.ok(css.includes('.site-footer .' + name + ' {'));
  }
});

test('McRetro retains eight footer badges with the new animated toggle', () => {
  const strip = footer.match(/<div class="footer-badges">([\s\S]*?)<\/div>/)?.[1] || '';
  const names = [
    'cc-by-nc-nd.svg', 'nsnow3.gif', 'ie4get.gif', 'icqdl.gif',
    'gaaaay.gif', 'tor.gif', 'mircnow.gif', 'dogecoin.gif'
  ];
  const badges = [...strip.matchAll(/<img\b[^>]*class="footer-badge"[^>]*>/g)];
  assert.equal(badges.length, names.length);
  assert.deepEqual(badges.map(([tag]) => tag.match(/src="\/assets\/images\/footer\/([^"]+)"/)?.[1]), names);
  for (const [tag] of badges) {
    assert.match(tag, /\bheight="31"/);
    assert.match(tag, /\bwidth="88"/);
    assert.match(tag, /\balt="[^"]+"/);
  }
  assert.match(strip, /<button\b[^>]*data-no-straight-toggle[^>]*aria-pressed="false"/);
  assert.match(strip, /title="Best viewed with absolutely no straight lines\."/);
  assert.doesNotMatch(footer, /src="\/assets\/images\/footer\/debian\.gif"/);
  const original = readFileSync(new URL('../../assets/images/footer/debian.gif', import.meta.url));
  assert.match(original.subarray(0, 6).toString('ascii'), /^GIF8[79]a$/);
  const replacement = readFileSync(new URL('../../assets/images/footer/gaaaay.gif', import.meta.url));
  assert.match(replacement.subarray(0, 6).toString('ascii'), /^GIF8[79]a$/);
  assert.equal(replacement.readUInt16LE(6), 88);
  assert.equal(replacement.readUInt16LE(8), 31);
  assert.doesNotMatch(footer, /biggayroll\.gif|footer-pride/);
  const hamster = readFileSync(new URL('../../assets/images/footer/biggayroll.gif', import.meta.url));
  assert.match(hamster.subarray(0, 6).toString('ascii'), /^GIF8[79]a$/);
  assert.match(footer, /counter\.gif/);
});

test('Channel Chirp provides a hidden exit toggle outside the main badge strip', () => {
  const chirp = footer.match(/<footer class="site-footer site-footer--chirp"[^>]*>([\s\S]*?)<\/footer>/)?.[1] || '';
  assert.match(chirp, /<button\b[^>]*data-no-straight-toggle[^>]*data-no-straight-exit-only\s+hidden\b[^>]*aria-pressed="false"/);
  assert.match(chirp, /src="\/assets\/images\/footer\/gaaaay\.gif"/);
  const overrides = read('assets/css/no-straight-lines.css');
  assert.match(overrides, /\.no-straight-toggle\[hidden\]\s*\{\s*display:\s*none\s*!important/);
});

test('visitor counter alignment targets its actual nested markup', () => {
  assert.match(footer, /<span class="footer-detail-line">You are visitor number <img\b/);
  assert.match(read('assets/css/overrides.css'), /\.site-footer \.footer-detail-line > img\s*\{\s*vertical-align: middle;/);
});

test('CSS preserves original footer spacing and theme-aware divider', () => {
  const expected = new Map([
    ['footer-rule', ['border: 0.5px solid var(--border);', 'text-align: center;', 'margin: 0 auto 30px;', 'width: 100%;']],
    ['footer-badges', ['text-align: center;']],
    ['footer-badge', ['margin: 2px 1px;']],
    ['footer-details', ['max-width: 80%;', 'min-width: 50%;', 'margin: auto;', 'text-align: center;']]
  ]);
  for (const [name, declarations] of expected) {
    const start = css.indexOf('.site-footer .' + name + ' {');
    assert.ok(start >= 0, name + ' CSS missing');
    const block = css.slice(start, css.indexOf('}', start));
    for (const declaration of declarations) assert.ok(block.includes(declaration), name + ': ' + declaration);
  }
});

test('RSS feed uses a themed inline SVG in the footer, not the sidebar', () => {
  const sidebar = read('_includes/sidebar.html');
  const overrides = read('assets/css/overrides.css');
  assert.match(footer, /class="footer-rss-link" href="\{\{ '\/feed\.xml' \| relative_url \}\}"/);
  assert.match(footer, /<svg class="footer-rss-icon"[^>]*aria-hidden="true"/);
  const finalLine = footer.slice(footer.lastIndexOf('<span class="footer-detail-line">'), footer.indexOf('</p>', footer.lastIndexOf('<span class="footer-detail-line">')));
  assert.ok(finalLine.indexOf('We are powered by') < finalLine.indexOf('footer-rss-link'));
  assert.match(finalLine, /GitHub Pages<\/a>\.\s*<a class="footer-rss-link"/);
  assert.match(finalLine, /<span class="footer-rss-text">RSS Feed<\/span><\/a>\./);
  assert.doesNotMatch(finalLine, /<span aria-hidden="true"> · <\/span>/);
  assert.doesNotMatch(sidebar, /sidebar-rss-link|Subscribe via RSS/);
  assert.match(footer, /since sometime in the mid-1990s\./);
  assert.doesNotMatch(footer, /<i>sometime<\/i>/);
  assert.match(overrides, /\.site-footer \.footer-rss-icon \{/);
  const rssLinkCss = overrides.match(/\.site-footer \.footer-rss-link \{([^}]+)\}/)?.[1] || '';
  const rssIconCss = overrides.match(/\.site-footer \.footer-rss-icon \{([^}]+)\}/)?.[1] || '';
  assert.match(rssLinkCss, /display: inline;/);
  assert.doesNotMatch(rssLinkCss, /inline-flex|vertical-align: middle/);
  assert.match(rssIconCss, /vertical-align: -0\.12em;/);
  assert.match(rssLinkCss, /text-decoration: none;/);
  assert.match(overrides, /\.site-footer \.footer-rss-link:hover \.footer-rss-text/);
  assert.match(overrides, /\.site-footer \.footer-rss-link:focus-visible \.footer-rss-text/);
  assert.match(overrides, /text-underline-offset: 0\.12em;/);
  assert.match(overrides, /:root\[data-theme="dark"\] \.site-footer \.footer-rss-icon \{/);
});

test('Gay Mode cursor effects remain opt-in and use an external rainbow cursor', () => {
  const source = read('assets/js/no-straight-lines.js');
  const styles = read('assets/css/no-straight-lines.css');
  assert.match(styles, /:root\[data-no-straight-lines\]\s*\{\s*cursor: var\(--pride-cursor, url\("\/assets\/images\/footer\/rainbow-cursor\.svg"\)\) 2 2, auto;/);
  assert.match(read('assets/images/footer/rainbow-cursor.svg'), /<svg\b/);
  assert.match(styles, /pointer-events: none;/);
  assert.match(source, /if \(!enabled \|\| reducedMotion\.matches/);
  assert.match(source, /document\.addEventListener\("pointermove"/);
  assert.match(source, /document\.addEventListener\("click"/);
  assert.match(source, /target\.closest\("\[data-no-straight-toggle\]"\)/);
  assert.match(source, /event\.pointerType !== "mouse" && event\.pointerType !== "pen"/);
  assert.doesNotMatch(source, /preventDefault\(|stopPropagation\(/);
});

test('sunset lesbian and gay men glitter palettes each preserve seven stripes', () => {
  const source = read('assets/js/no-straight-lines.js');
  const raw = source.match(/const palettes = (\[[\s\S]*?\n  \]);/)?.[1];
  assert.ok(raw);
  const palettes = JSON.parse(raw);
  assert.deepEqual(palettes.map(palette => palette.length), [6, 5, 7, 3, 4, 7, 3, 4]);
  assert.deepEqual(palettes[2], ["#d52d00", "#ef7627", "#ff9a56", "#ffffff", "#d162a4", "#b55690", "#a30262"]);
});

test('rainbow trail starts behind a conventional pointer and wonkiness spans all page regions', () => {
  const source = read('assets/js/no-straight-lines.js');
  const styles = read('assets/css/no-straight-lines.css');
  assert.match(source, /const tailX = x \+ \(arrow \? 11 : 4\)/);
  assert.match(source, /const tailY = y \+ \(arrow \? 20 : 15\)/);
  assert.match(source, /x: tailX \+/);
  assert.match(source, /y: tailY \+/);
  for (const selector of ['.logo-area > .site-logo', '.nav-list > li > a', '.widgettitle', '.post-content :is(', '.footer-details .footer-detail-line']) {
    assert.ok(styles.includes(selector), selector);
  }
  assert.match(styles, /rotate: var\(--wonky-angle\)/);
  assert.match(styles, /rotate: var\(--wonky-counter-angle\)/);
  assert.doesNotMatch(styles, /(?:^|\n)\s*:root\[data-no-straight-lines\] body\s*\{/);
});
