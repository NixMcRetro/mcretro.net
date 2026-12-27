// Test the generated Jekyll site, not source-code assumptions.
// All Bird pages must be independent from the unpublished historic archive.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import path from 'node:path';

const site = process.argv[2] || '_site';
const read = file => fs.readFileSync(path.join(site, file), 'utf8');
const exists = file => fs.existsSync(path.join(site, file));
const pages = {
  nest: read('chirp/index.html'),
  adventures: read('chirp/adventures/index.html'),
  archive: read('chirp/archive/index.html'),
  random: read('chirp/random/index.html'),
  about: read('chirp/about/index.html'),
  search: read('chirp/search/index.html'),
  soundborb: read('chirp/soundborb/index.html'),
  diet: read('chirp/diet/index.html')
};
const conure = read('the-first-day/index.html');
const corella = read('little-corella-at-the-local-nursery/index.html');
const blog = read('blog/index.html');
const root = read('index.html');
const channels = read('channels/index.html');
const birdCss = read('assets/css/bird-theme.css');
const birdLayout = read('assets/css/channel-chirp.css');
const randomPosts = JSON.parse(read('assets/data/chirp-random.json'));
for (const html of [...Object.values(pages), conure, corella, blog, root, channels]) {
  const bands = [...html.matchAll(/<div class="acknowledgement-of-country"[^>]*>[\s\S]*?<\/div>/g)];
  const shared = /<html[^>]*data-chirp-article="true"/.test(html);
  assert.equal(bands.length, shared ? 2 : 1, 'one acknowledgement per footer presentation');
  for (const band of bands) {
    assert.ok(band[0].includes("I acknowledge the Traditional Custodians of the Country on which I live, and pay my respects to Elders past and present."));
    assert.ok(band[0].includes("Always was, always will be Aboriginal land."));
  }
}

for (const [name, html] of Object.entries(pages)) {
  assert.match(html, /<html[^>]*data-chirp-landing="true"/, name + ' must activate Bird');
  assert.match(html, /class="sidebar-mode-bird"/);
  assert.match(html, /class="nav-mode-bird"/);
  assert.ok(html.includes('class="bird-tagline">🪺 Welcome to the Nest!</span>'));
  assert.equal([...html.matchAll(/class="bird-tagline">/g)].length, 9,
    name + " must contain exactly nine Bird taglines");
  assert.doesNotMatch(html, /<nav class="nest-subnav"/);
  const simpleFooter = html.match(/<footer class="site-footer site-footer--chirp"[^>]*>[\s\S]*?<\/footer>/)?.[0];
  assert.ok(simpleFooter, name + ' must use the original Channel Chirp footer');
  assert.match(simpleFooter, /class="acknowledgement-of-country"/);
  assert.doesNotMatch(simpleFooter, /data-no-straight-toggle|gaaaay\.gif/);
  const sidebar = html.split('<div class="sidebar-mode-bird">')[1]?.split('</aside>')[0] || '';
  assert.match(sidebar, /class="no-straight-toggle chirp-gay-exit"[^>]*data-no-straight-exit-only hidden/);
  assert.match(simpleFooter, /<p>&copy; <a href="https:\/\/github\.com\/NixMcRetro\/mcretro\.net">\d{4} Channel Chirp<\/a><\/p>/,
    name + ' must link to the McRetro repository, keeping the copyright symbol outside the year/name link');
  assert.doesNotMatch(simpleFooter, /<a[^>]*>&copy;/, 'copyright symbol must not be part of the link');
  assert.doesNotMatch(simpleFooter, /footer-badges|footer-details|footer-pride|counter\.gif/,
    name + ' must not display McRetro footer decorations');
}
assert.match(root, /<footer class="site-footer" data-pagefind-ignore="all">[\s\S]*?footer-badges/,
  'regular McRetro footer must keep its historical badge links');
assert.doesNotMatch(root, /site-footer--chirp/, 'regular McRetro pages must not receive the Bird footer');
assert.match(root, /<html[^>]*data-chirp-unrelated="true"/, 'Bird stored preference must not show McRetro homepage on charcoal');
assert.match(root, /<a class="nav-mode-mcretro" href="\/"\s+aria-current="page">/,
  'McRetro homepage must identify Home as the current navigation item');
assert.doesNotMatch(root, /<a class="nav-mode-bird" href="\/chirp\/"\s+aria-current="page">/,
  'McRetro homepage must not mark Channel Chirp Home current');
assert.match(pages.nest, /<a class="nav-mode-bird" href="\/chirp\/"\s+aria-current="page">/,
  'Channel Chirp homepage must identify Bird Home as the current navigation item');

assert.match(blog, /data-chirp-unrelated="true"/);
const regularJanuaryArchive = read('archive/2018/01/index.html');
const standardSearch = read('search/index.html');
assert.match(regularJanuaryArchive, /<html[^>]*data-chirp-unrelated="true"/,
  'the ordinary January 2018 archive must never force Bird Mode');
assert.doesNotMatch(regularJanuaryArchive, /data-chirp-landing="true"/,
  'the normal archive must not impersonate a Channel Chirp landing page');
assert.match(regularJanuaryArchive, /href="\/sprinkles-and-pudding\/"/,
  'ordinary archives link to the single canonical parrot article URL');
assert.match(standardSearch, /<html[^>]*data-chirp-unrelated="true"/,
  'main search remains a standard Light/Dark page');
assert.match(standardSearch, /\/assets\/js\/search-page\.js/,
  'main search retains its Pagefind query handling');
assert.match(corella, /data-chirp-unrelated="true"/);
assert.doesNotMatch(corella, /data-chirp-article="true"/);
assert.match(conure, /data-chirp-article="true"/);

// Shared canonical articles must render both variants so the existing root
// theme switch can change footer identity without a navigation or reload.
const standardFooter = /<footer class="site-footer" data-pagefind-ignore="all">[\s\S]*?<\/footer>/;
const chirpFooter = /<footer class="site-footer site-footer--chirp"[^>]*>[\s\S]*?<\/footer>/;
for (const [name, html] of [['The First Day', conure], ["Pudge's New Home", read('pudges-new-home/index.html')]]) {
  assert.match(html, /data-chirp-article="true"/, name);
  assert.equal([...html.matchAll(/<footer\b/g)].length, 2, name + ' has both footer variants');
  assert.match(html.match(standardFooter)?.[0] || '', /footer-badges/, name);
  assert.match(html.match(chirpFooter)?.[0] || '', /\d{4} Channel Chirp<\/a>/, name);
  assert.doesNotMatch(html.match(chirpFooter)?.[0] || '', /footer-badges|footer-details|footer-pride/, name);
}
for (const html of [corella, root, blog, read('kodi-until-when/index.html')]) {
  assert.match(html, standardFooter, 'non-Chirp pages retain McRetro footer');
  assert.doesNotMatch(html, chirpFooter, 'non-Chirp pages do not receive Bird footer');
}
for (const html of Object.values(pages)) {
  assert.doesNotMatch(html, standardFooter, 'dedicated Chirp pages have only the Chirp footer');
}
assert.match(birdLayout, /:root\[data-chirp-article="true"\]:not\(\[data-chirp-landing="true"\]\):not\(\[data-theme="bird"\]\) \.site-footer--chirp,\s*:root\[data-theme="bird"\]\[data-chirp-article="true"\] \.site-footer:not\(\.site-footer--chirp\)\s*\{\s*display:\s*none;/,
  'the inactive footer and its links must be hidden in both viewing modes');
assert.match(birdLayout, /:root\[data-theme="bird"\]\[data-chirp-article="true"\] \.site-footer--chirp,\s*:root\[data-chirp-landing="true"\] \.site-footer--chirp\s*\{[^}]*display: block;/,
  'Bird article and landing footer share the active presentation');

assert.match(conure, /data-pagefind-filter="chirp:released"/, 'released conure is in Bird filter');
assert.doesNotMatch(corella, /data-pagefind-filter="chirp:released"/, 'unrelated bird is excluded');
assert.match(pages.search, /\/assets\/js\/channel-chirp-filter\.js/,
  'Find-a-Squawk retains its search controller');
assert.doesNotMatch(pages.search, /data-chirp-view-post/,
  'Bird search results should not show an invitation to enter the Nest');
assert.match(conure, /post-navigation--bird/);
assert.match(conure, /post-navigation--mcretro/);


// Only released conure articles offer an optional way to enter Bird Mode.
// Both normal and explicitly excluded parrot posts must keep their own identity.
assert.match(conure, /<a href="\/chirp\/adventures\/" data-chirp-view-post>🦜 View in Channel Chirp<\/a>/,
  'released conure article offers the in-place Bird Mode invitation');
assert.doesNotMatch(corella, /data-chirp-view-post/,
  'explicitly excluded Corella article does not offer Channel Chirp invitation');
assert.match(read('kodi-until-when/index.html'), /data-chirp-unrelated="true"/,
  'ordinary McRetro article remains independent of the Bird interface');
assert.doesNotMatch(read('kodi-until-when/index.html'), /data-chirp-view-post/,
  'ordinary McRetro article must not have a Bird invitation');

// Channel Chirp uses Sprinkles as its visible and generated author, with a
// dedicated JPEG XL-only avatar. Ordinary McRetro posts retain their assets.
const sprinklesAvatar = 'assets/images/chirp/sprinkles-192.jxl';
assert.ok(exists(sprinklesAvatar), 'Sprinkles avatar must be published');
const sprinklesBytes = fs.readFileSync(path.join(site, sprinklesAvatar));
assert.ok(sprinklesBytes.length > 3000 && sprinklesBytes.length < 30000,
  'author avatar must be a compact, nonempty JPEG XL image');
assert.equal(sprinklesBytes.subarray(0, 2).toString('hex'), 'ff0a',
  'author avatar must contain a genuine JPEG XL codestream');
const sprinklesMarkup = /<span class="post-author">\s*<img src="\/assets\/images\/chirp\/sprinkles-192\.jxl" width="192" height="192" alt="" class="author-avatar"\s*\/?>\s*Sprinkles\s*<\/span>/;
assert.match(pages.adventures, sprinklesMarkup,
  'Adventures posts display Sprinkles and a JXL-only avatar');
assert.match(conure, sprinklesMarkup,
  'individual Channel Chirp posts display the same author and avatar');
assert.doesNotMatch(pages.adventures,
  /src="\/assets\/favicon\/favicon-96x96\.png[^"]*"[^>]*class="author-avatar"|mcretro-author-portrait-192/,
  'Adventures must not use a McRetro author-avatar fallback');
assert.match(corella, /<span class="post-author">\s*<img src="\/assets\/favicon\/favicon-96x96\.png[^"]*" alt="" class="author-avatar"\s*\/?>\s*Nix McRetro\s*<\/span>/,
  'an explicitly excluded parrot post retains the normal McRetro identity');
assert.match(blog, /mcretro-author-portrait-192\.jxl/,
  'ordinary McRetro entries still use the existing author portrait');
assert.match(blog, /mcretro-author-portrait-192\.webp/,
  'the existing McRetro fallback must remain unchanged');

let birdOnMainBlog = null;
for (let number = 1; number <= 250; number++) {
  const file = number === 1 ? 'blog/index.html' : 'blog/page' + number + '/index.html';
  if (!exists(file)) break;
  const html = number === 1 ? blog : read(file);
  if (html.includes('href="/the-first-day/"')) {
    birdOnMainBlog = html;
    break;
  }
}
assert.ok(birdOnMainBlog, 'the published conure article must also appear on /blog/ pagination');
assert.match(birdOnMainBlog, sprinklesMarkup,
  'conure entries on the main Blog must display Sprinkles and JXL-only avatar');


// Original Channel Chirp article hierarchy: tighter title/date/rule group.
// These overrides must target Bird articles only, not the McRetro post layout.
function birdArticleRule(suffix) {
  const selector = ':root[data-theme="bird"][data-chirp-article="true"] .post-full' +
    (suffix ? ' ' + suffix : '') + ' {';
  const pos = birdLayout.indexOf(selector);
  assert.ok(pos >= 0, 'missing Bird article selector: ' + suffix);
  return birdLayout.slice(pos + selector.length, birdLayout.indexOf('}', pos));
}
const articleStyle = birdArticleRule('');
assert.match(articleStyle, /padding-top:\s*1rem;/,
  'the Bird post title should sit closer to the top of the white card');
const headingStyle = birdArticleRule('.post-title');
assert.match(headingStyle, /font-weight:\s*500;/,
  'avoid heavier fallback bold weight when Montserrat has only regular and bold files');
assert.match(headingStyle, /margin-bottom:\s*\.2rem;/);
assert.match(headingStyle, /line-height:\s*1\.25;/);
const metadataStyle = birdArticleRule('.post-meta');
assert.match(metadataStyle, /margin:\s*0 0 1\.5rem;/);
const dateStyle = birdArticleRule('.post-date');
assert.match(dateStyle, /color:\s*#000000;/,
  'released Channel Chirp article dates must be black on their white card');
assert.match(dateStyle, /font-size:\s*1rem;/,
  'article date should be clearly legible like the original Channel Chirp');
const headingRuleStyle = birdArticleRule('.post-meta::after');
assert.match(headingRuleStyle, /background:\s*#29A518;/);
assert.match(headingRuleStyle, /margin:\s*\.4rem auto 0;/);
assert.match(conure, /class="post-title" data-pagefind-title/,
  'released Bird articles keep their real title element');



const preening = read('preening-party/index.html');
assert.match(preening, /class="post-navigation post-navigation--bird nest-post-navigation"/,
  'bird posts retain independent conure chronology');
assert.match(preening, /<span class="nav-label">OLDER ADVENTURE<\/span>/,
  'Bird previous-post label is shortened');
assert.match(preening, /<span class="nav-label">NEWER ADVENTURE<\/span>/,
  'Bird next-post label is shortened');
assert.doesNotMatch(preening, /OLDER CONURE ADVENTURE|NEWER CONURE ADVENTURE/);
assert.match(preening, /<span class="nav-label">PREVIOUS<\/span>/,
  'standard McRetro post navigation remains intact');


for (const [route, label] of [
  ['/chirp/adventures/', 'Adventures'], ['/chirp/about/', 'About'],
  ['/chirp/soundborb/', 'SoundBorb']
]) {
  assert.ok(pages.nest.includes('href="' + route + '"'), label + ' is an independent Bird page');
}
assert.ok(!pages.nest.includes('href="/chirp/listen/"'), 'Use the canonical SoundBorb link');

// Five desktop Bird links plus the mobile-only Search shortcut.
const birdNavigation = [...pages.nest.matchAll(/<a class="nav-mode-bird"[^>]*>([\s\S]*?)<\/a>/g)];
assert.deepEqual(birdNavigation.map(item => item[1].match(/class="nav-text">([^<]+)</)?.[1]),
  ['Home', 'Adventures', 'SoundBorb', 'Random', 'Search', 'About']);
assert.deepEqual(birdNavigation.map(item => item[1].match(/class="nav-emoji" aria-hidden="true">([^<]+)</)?.[1]),
  ['🪺', '🪶', '🔊', '🌏', '🔎', '🦜']);
for (const html of [root, standardSearch, pages.nest, pages.search, conure]) {
  const mobileSearch = html.match(/<li class="nav-item--mobile-only">([\s\S]*?)<\/li>/)?.[1] || '';
  assert.match(mobileSearch, /class="nav-mode-mcretro" href="\/search\/"[^>]*>/);
  assert.match(mobileSearch, /class="nav-mode-bird" href="\/chirp\/search\/"[^>]*>/);
}
assert.match(standardSearch, /class="nav-mode-mcretro" href="\/search\/"\s+aria-current="page"/);
assert.match(pages.search, /class="nav-mode-bird" href="\/chirp\/search\/"\s+aria-current="page"/);
assert.match(pages.nest, /class="bird-brand-name">Channel Chirp<\/span>/);
assert.doesNotMatch(pages.nest, /bird-brand-mark/);
assert.match(pages.nest, /href="\/chirp\/random\/" data-chirp-random-link(?:="")?/);
// Correct About destination is checked against the rendered nav, independent of active state.
assert.match(birdNavigation[5][0], /href="\/chirp\/about\/"/);
assert.match(birdNavigation[3][0], /href="\/chirp\/random\/" data-chirp-random-link/);
assert.match(birdNavigation[2][0], /href="\/chirp\/soundborb\/"/);
assert.doesNotMatch(birdNavigation.map(item => item[0]).join(' '), /href="\/chirp\/timeline\/"/);


// Bird Random has an addressable native destination, including on new-tab clicks.
assert.match(pages.random, /data-chirp-random-destination/);
assert.match(pages.random, /href="\/chirp\/adventures\/">browse Adventures<\/a>/);
assert.doesNotMatch(pages.random, /data-chirp-unrelated="true"/);
assert.match(pages.adventures,
  /class="nav-mode-bird active" href="\/chirp\/adventures\/"[^>]*aria-current="page"/,
  'Adventures is bold on the blog roll');
assert.match(conure,
  /class="nav-mode-bird active" href="\/chirp\/adventures\/"/,
  'Adventures is bold on released bird articles');
assert.doesNotMatch(corella,
  /class="nav-mode-bird active" href="\/chirp\/adventures\/"/,
  'regular McRetro articles do not gain Bird Adventures active styling');
assert.doesNotMatch(pages.nest,
  /class="nav-mode-bird active" href="\/chirp\/adventures\/"/);
assert.match(birdLayout, /a\.nav-mode-bird\.active\s*\{\s*font-weight:\s*700;/);

const birdPagination = birdLayout.match(
  /:root\[data-theme="bird"\] \.chirp-blog-list \+ \.pagination-wrapper \{([^}]+)\}/);
assert.ok(birdPagination, 'Bird pagination has its own scoped layout');
assert.match(birdPagination[1], /border-top:\s*3px solid #29A518;/);
assert.match(birdPagination[1], /padding:\s*0 \.8rem \.4rem;/,
  'pagination highlights must touch the green rule with no top gap');
assert.match(birdLayout, /\.chirp-blog-list \+ \.pagination-wrapper \.pagination-bar \{\s*border:\s*0;/,
  'avoid a second rule between the green border and tiles');


assert.ok(!exists('chirp/timeline/index.html'), 'removed Timeline page must not be generated');
for (const [name, html] of Object.entries(pages)) {
  assert.doesNotMatch(html, /href="\/chirp\/timeline\//, 'no Bird page should link to the retired Timeline: ' + name);
}
assert.match(pages.nest, /class="chirp-home-panel"/);
assert.doesNotMatch(pages.nest, /class="nest-post-card"/);
assert.match(pages.nest, /Welcome to the Nest/);
const tabTitles = {
  nest: 'Welcome to the Nest',
  adventures: 'Adventures',
  archive: 'Archives',
  random: 'Random Adventure',
  about: 'About the Flock',
  search: 'Find-a-Squawk',
  soundborb: 'SoundBorb',
  diet: 'Our Diet',
};
const readTabTitles = html => [...html.matchAll(/<title>([^<]*)<\/title>/g)].map(m => m[1]);
for (const [name, label] of Object.entries(tabTitles)) {
  assert.deepEqual(readTabTitles(pages[name]), ['Channel Chirp - ' + label], name + ' tab title');
}
for (const html of [root, blog, conure, corella]) {
  const titles = readTabTitles(html);
  assert.equal(titles.length, 1);
  assert.match(titles[0], /^McRetro\.net(?: - |$)/, 'main site tab title remains independent');
}

assert.match(pages.nest, /Welcome to our homepage! We are the most adorable <strong>green-cheeked conures<\/strong> in Australia!/);
assert.match(pages.nest, /href="\/chirp\/adventures\/">our adventures<\/a>/);
assert.match(pages.nest, /href="\/chirp\/random\/" data-chirp-random-link(?:="")?>random post<\/a>/);
assert.match(pages.nest, /href="https:\/\/www\.youtube\.com\/playlist\?list=PLJAZP-TLMPj50jY6ytY53J3bQkgPIbeYP">YouTube playlist<\/a>/);
assert.doesNotMatch(pages.nest, />YouTube Channel<\/a>/, 'Nest uses the more accurate playlist label');
assert.match(pages.nest, /<p>❤️ 🦜 ❤️ 🦜 ❤️ 🦜 ❤️<\/p>/,
  'Nest should retain the hearts and parrots as the closing paragraph');
assert.doesNotMatch(pages.nest, /We are Pudge, Tillie, and Chip!/, 'Flock names are introduced in the figure caption');
assert.doesNotMatch(pages.nest, /class="chirp-home-(?:names|hearts)"/, 'no separate sign-off paragraphs');
assert.match(pages.nest, /❤️ 🦜 ❤️ 🦜 ❤️ 🦜 ❤️/);

const mobileBrandRule = birdLayout.match(
  /@media screen and \(max-width: 500px\)\s*\{\s*:root\[data-theme="bird"\] \.site-logo--bird\s*\{([^}]+)\}/)?.[1];
assert.ok(mobileBrandRule, 'Bird mobile header must have a dedicated logo sizing rule');
assert.match(mobileBrandRule, /font-size:\s*clamp\(\.96rem,\s*4\.65vw,\s*1\.4rem\);/,
  'narrow screens must scale the Korataki wordmark instead of retaining its desktop minimum');
assert.match(mobileBrandRule, /white-space:\s*nowrap;/,
  'Channel Chirp title must stay on one line beside the two mobile controls');
assert.match(mobileBrandRule, /letter-spacing:\s*\.02em;/,
  'mobile wordmark tracking should not force an extra line');

const brandHoverRule = birdLayout.match(/:root\[data-theme="bird"\] a\.site-logo--bird:hover,\s*:root\[data-theme="bird"\] a\.site-logo--bird:focus-visible\s*\{([^}]+)\}/)?.[1];
assert.ok(brandHoverRule?.includes('color: #69D65B;'), 'Bird title must turn green on hover and keyboard focus');
assert.ok(brandHoverRule?.includes('text-decoration: none;'), 'Bird title hover should not underline');
assert.ok(birdLayout.includes('a.site-logo--bird:focus-visible {\n  outline: 2px solid #BDF7B0;'),
  'Bird title has a clearly visible keyboard focus outline');
assert.doesNotMatch(birdLayout, /\.chirp-home-(?:names|hearts)\b/,
  'no paragraph-spacing workaround should remain');

assert.doesNotMatch(pages.nest, /class="chirp-home-links"/);


assert.match(pages.nest, /<figure class="chirp-home-figure">/);
assert.match(pages.nest, /class="box chirp-home-flock"/);
for (const name of ['borbs1','borbs2']) {
  assert.ok(pages.nest.includes('src="/assets/images/2019/01/channel-chirp-nest/'+name+'.jxl"'));
  const asset=fs.readFileSync(path.join(site,'assets/images/2019/01/channel-chirp-nest/'+name+'.jxl'));
  assert.ok(asset.length > 10000 && asset.subarray(0,2).toString('hex')==='ff0a','original JPEG XL codestream '+name);
}
assert.equal((pages.nest.match(/width="1124" height="1399"/g)||[]).length,2);
assert.doesNotMatch(pages.nest, /chirp-home-photo-crop/,
  'the full-resolution JXL image must no longer have a cropping wrapper');
assert.match(pages.nest, /<figcaption class="media-caption">Pudge, Tillie, and Chip - chirp, chirp, <strong>quack!<\/strong><\/figcaption>/,
  'Nest should use the McRetro caption class and preserve the quack text');
assert.ok(pages.nest.indexOf('<h1 id="chirp-welcome">') <
  pages.nest.indexOf('<figure class="chirp-home-figure">'));
assert.ok(pages.nest.indexOf('<figure class="chirp-home-figure">') <
  pages.nest.indexOf('class="chirp-home-copy"'));
assert.doesNotMatch(pages.nest, /A note about Soundborb|Our soundboard has a new home planned|chirp-home-secondary/);
const frontpageJxl = fs.readFileSync(path.join(site,
  'assets/images/2019/01/channel-chirp-nest/frontpage.jxl'));
assert.ok(frontpageJxl.length > 10000 && frontpageJxl.length < 150000,
  'the original welcome photo should be self-hosted, optimized and nonempty');
assert.equal(frontpageJxl.subarray(0, 12).toString('hex'),
  '0000000c4a584c200d0a870a', 'photo should be a JPEG XL container, not a renamed JPEG');
assert.doesNotMatch(birdLayout, /\.chirp-home-photo-crop\s*\{/,
  'the Nest crop stylesheet rule must be removed');
assert.match(birdLayout, /\.chirp-home-figure img\s*\{[^}]*width: 100%;[^}]*height: auto;/,
  'Nest images must display at their full original portrait ratio');
assert.doesNotMatch(birdLayout, /\.chirp-home-figure img\s*\{[^}]*object-fit:\s*cover;/,
  'Nest photo must not be cropped via object-fit');
assert.match(birdLayout, /\.chirp-home-figure figcaption\.media-caption\s*\{[^}]*color: #000000;/,
  'Nest photo caption must be black');
assert.match(birdLayout, /:root\[data-theme="bird"\]\s*\{\s*--text: #000000;/,
  'Bird theme should use black text on white reading surfaces');
assert.match(birdLayout,
  /:root\[data-theme="bird"\] \.chirp-home-panel,\s*:root\[data-theme="bird"\] \.chirp-page-intro,\s*:root\[data-theme="bird"\] \.chirp-profile\s*\{[^}]*color: #000000;/,
  'Channel Chirp homepage, introduction and bird profiles should use black body text');
assert.match(birdLayout, /\.chirp-flock-panel \.chirp-flock-media figcaption\s*\{[^}]*color: #000000;/,
  'all flock profile photo captions should use black text');
const fullHeightBody = birdLayout.match(
  /:root\[data-chirp-landing="true"\] body\.channel-chirp-page \{([^}]+)\}/)?.[1];
assert.ok(fullHeightBody, 'Channel Chirp pages must have a scoped full-height layout');
assert.match(fullHeightBody, /display: flex;/,
  'Channel Chirp page body must be a column flex container');
assert.match(fullHeightBody, /flex-direction: column;/);
assert.match(fullHeightBody, /min-height: 100dvh;/,
  'Channel Chirp should fill the dynamic mobile viewport without a charcoal strip');
assert.match(birdLayout,
  /:root\[data-chirp-landing="true"\] body\.channel-chirp-page > \.site-content \{[^}]*flex: 1 0 auto;/,
  'content must grow on short pages to push the copyright footer to the bottom');
assert.match(read('assets/css/style.css'),
  /@media screen and \(max-width: 860px\) \{\s*\.site-content \{\s*flex-direction: column;/,
  'mobile pages retain the stacked sidebar above their footer');
const simpleFooterStart = birdLayout.indexOf(':root[data-chirp-landing="true"] .site-footer--chirp {');
assert.ok(simpleFooterStart >= 0, 'Channel Chirp has a dedicated footer style');
const simpleFooterCss = birdLayout.slice(simpleFooterStart, birdLayout.indexOf('}', simpleFooterStart));
assert.match(simpleFooterCss, /display: block;/,
  'the footer remains a visible block on narrow screens');
assert.match(simpleFooterCss, /flex-shrink: 0;/,
  'the footer must not collapse inside the full-height layout');
assert.match(simpleFooterCss, /background: #000000;/,
  'the entire Channel Chirp footer bar must be solid black');
assert.match(simpleFooterCss, /color: #FFFFFF;/,
  'the copyright footer must remain readable against black');
assert.match(birdLayout, /\.site-footer--chirp a:visited\s*\{[^}]*text-decoration: none;/,
  'the copyright link should not be underlined by default');
assert.match(birdLayout, /\.site-footer--chirp a:hover,\s*:root\[data-chirp-landing="true"\] \.site-footer--chirp a:focus-visible\s*\{[^}]*text-decoration: underline;/,
  'the year and Channel Chirp name should underline only on hover or keyboard focus');
assert.match(birdLayout, /\.chirp-home-figure figcaption\.media-caption\s*\{[^}]*font: italic 400 \.875rem\/1\.5/,
  'Nest figcaption should match McRetro photo caption sizing');

assert.ok(pages.about.includes('<h1 id="chirp-about-heading">About The Flock</h1>'));
for (const name of ['pudge', 'tillie', 'chip', 'diet']) {
  assert.ok(pages.about.includes('data-flock-tab="' + name + '"'), 'selectable flock tab ' + name);
  const section = pages.about.match(new RegExp('<section id="' + name + '"[^>]+>'))?.[0];
  assert.ok(section && section.includes('role="tabpanel"') && section.includes(' hidden'),
    name + ' has one initially hidden tab panel');
  assert.ok(pages.about.includes('src="/assets/images/2018/01/chirp-flock/' + name + '.jxl"'),
    name + ' uses the original JXL image only');
  const photo = fs.readFileSync(path.join(site, 'assets/images/2018/01/chirp-flock', name + '.jxl'));
  const isContainer = photo.subarray(0, 12).toString('hex') === '0000000c4a584c200d0a870a';
  const isCodestream = photo.subarray(0, 2).toString('hex') === 'ff0a';
  assert.ok(photo.length > 1000 && (isContainer || isCodestream), name + ' is a valid JPEG XL file');
}
assert.ok(pages.about.includes('role="tablist" aria-label="Choose a flock profile"'));
assert.ok(pages.about.includes('aria-selected="false"'));
assert.ok(pages.about.includes('id="chirp-flock-help"'));
assert.match(pages.about, /<h2>Chip - The Baby Borb<\/h2>/);
assert.match(pages.about, /Select <strong>Pudge<\/strong>, <strong>Tillie<\/strong>, or <strong>Chip<\/strong>/);
for (const name of ['Pudge', 'Tillie', 'Chip']) {
  assert.ok(pages.about.includes('href="/chirp/search/?q=' + name + '"'), name + ' adventure search');
  assert.ok(pages.about.includes('Explore ' + name + "'s Adventures"), name + ' adventure link label');
}
for (const label of ['Adoption Date', 'Forever Home Date', 'Favourite Foods']) {
  assert.equal(pages.about.split('<strong>' + label + ':</strong>').length - 1, 3, 'consistent profile label: ' + label);
}
for (const label of ['Fruit', 'Vegetables', 'Pellets', 'Treats', 'Other favourites']) {
  assert.ok(pages.about.includes('<strong>' + label + ':</strong>'), 'Diet grouping: ' + label);
}
assert.match(birdLayout, /\.chirp-flock-intro \.chirp-flock-jump\s*\{[^}]*grid-template-columns: repeat\(4, minmax\(0, 1fr\)\);/);
assert.match(birdLayout, /@media \(max-width: 520px\)\s*\{\s*:root\[data-theme="bird"\] \.chirp-flock-intro \.chirp-flock-jump\s*\{[^}]*grid-template-columns: repeat\(2, minmax\(0, 1fr\)\);/);
assert.match(birdLayout, /\.chirp-flock-help h2,\s*:root\[data-theme="bird"\] \.chirp-profile h2\s*\{[^}]*color: #000000;[^}]*margin: 0 0 \.85rem;/, 'Help and profile headings share text styling');
assert.match(birdLayout, /\.chirp-flock-help h2,\s*:root\[data-theme="bird"\] \.chirp-profile h2\s*\{[^}]*padding-bottom: \.45rem;[^}]*border-bottom: 4px solid #29A518;/, 'Help and profile headings share the green divider');
assert.ok(pages.about.includes('assets/js/chirp-flock-tabs.js'));
assert.ok(pages.about.includes('Pudge’s Story') || pages.about.includes('Pudge&#8217;s Story'));
assert.ok(pages.about.includes('Tillie’s Story') || pages.about.includes('Tillie&#8217;s Story'));
assert.ok(pages.about.includes('Chip’s Story') || pages.about.includes('Chip&#8217;s Story'));
assert.doesNotMatch(pages.about, /This is the original flock's historical food diary, not current veterinary feeding advice\./,
  'Diet must not display the removed historical note');
const flockIntro = "Meet Pudge, Tillie, and Chip, the three green-cheeked conures behind Channel Chirp.";
const introPosition = pages.about.indexOf(flockIntro);
const helpPosition = pages.about.indexOf('<section class="chirp-flock-help" id="chirp-flock-help"');
const tabsEndPosition = pages.about.indexOf('</nav>', pages.about.indexOf('id="chirp-flock-tabs"'));
const introSectionEnd = pages.about.indexOf('</section>', tabsEndPosition);
assert.ok(tabsEndPosition > 0 && introPosition > tabsEndPosition &&
  introPosition < introSectionEnd && introSectionEnd < helpPosition,
  'the unique flock introduction remains below the four selectors outside the dismissible help card');
assert.equal(pages.about.split(flockIntro).length - 1, 1, 'the flock introduction appears exactly once');
const flockTabScript = read('assets/js/chirp-flock-tabs.js');
assert.match(flockTabScript, /help\.hidden\s*=\s*Boolean\(selected\)/,
  'selecting any flock tab must hide only the introductory instruction card');
assert.ok(!flockTabScript.includes('chirp-flock-intro') && !flockTabScript.includes('chirp-about-heading'),
  'selecting a profile must leave the permanent flock introduction and title visible');
assert.match(pages.about, /Sunflower seeds, grapes, apple, millet\s*<br\s*\/?>\s*<strong>Personality:<\/strong>\s*The adventurous leader/,
  'Pudge\u2019s personality appears on a separate rendered line');
// Bird profile photos sit beside their stats on wide screens, but stack on mobile.
// Scope the layout to About The Flock so the regular McRetro theme is unaffected.
const flockMediaRule = birdLayout.match(
  /:root\[data-theme="bird"\] \.chirp-flock-panel \.chirp-flock-media \{([^}]+)\}/)?.[1];
assert.ok(flockMediaRule, 'About The Flock must retain a Bird-scoped photo layout');
assert.match(flockMediaRule, /float:\s*right;/, 'every flock photo should align right beside its details');
assert.match(flockMediaRule, /width:\s*min\(44%, 350px\);/, 'photo width must leave room for facts');
assert.match(birdLayout,
  /:root\[data-theme="bird"\] \.chirp-flock-panel \{[^}]*display:\s*flow-root;/,
  'the photo float must stay within its selected profile panel');
assert.match(birdLayout,
  /:root\[data-theme="bird"\] \.chirp-flock-panel h3 \{[^}]*clear:\s*both;/,
  'bird stories must start below the photo and stats');
assert.match(birdLayout,
  /@media \(max-width: 700px\) \{\s*:root\[data-theme="bird"\] \.chirp-flock-panel \.chirp-flock-media \{[^}]*float:\s*none;[^}]*width:\s*auto;/,
  'narrow screens must stack photos instead of squeezing their stats');

const flockPhotoCaptions = [
  'Pudge at the back with his turquoise nest friend in front.',
  'Tillie on the left, Chip on the right.',
  'Chip, our cheeky cinnamon Baby Borb.',
  "A few of the flock's favourite foods."
];
assert.equal((pages.about.match(/<figcaption>/g) || []).length, 4,
  'all four flock photographs must have captions');
for (const caption of flockPhotoCaptions) {
  assert.ok(pages.about.includes(caption), 'original flock photo caption: ' + caption);
}
assert.ok(pages.about.includes('turquoise green-cheeked conure nest buddy in front'),
  'Pudge photo ALT text identifies both birds and their position');
assert.ok(pages.about.includes('Tillie the green-cheeked conure on the left'),
  'Tillie photo ALT text identifies the birds and their position');

for (const file of ['pudge.jpg', 'tillie.jpg', 'chip.jpg', 'bird-food.png']) {
  assert.ok(!exists('assets/images/2018/01/chirp-flock/' + file),
    'do not ship the original-format fallback: ' + file);
}
assert.ok(!exists('chirp/flock/index.html'), 'former /chirp/flock/ must not exist or redirect');
assert.doesNotMatch(pages.about, /redirect_from:|http-equiv="refresh"/i,
  'About is a native route, not a redirect');
assert.match(pages.search, /id="nest-search-input"/);

// Bird search matches McRetro's compact result hierarchy while staying
// scoped to released articles in the shared Pagefind index.
const chirpSearch = pages.search.split('<main class="content-area">')[1]?.split('</main>')[0];
assert.ok(chirpSearch, 'Bird search must have its own main content');
assert.ok(chirpSearch.includes('class="chirp-search-page"'));
assert.ok(chirpSearch.includes('id="chirp-search-heading">Find-a-Squawk</h1>'));
assert.ok(chirpSearch.includes('src="/assets/images/search/search.gif"'));
assert.ok(chirpSearch.includes('<p>Search Channel Chirp adventures!</p>'));
assert.ok(!chirpSearch.includes('Search released Channel Chirp adventures only.'));
assert.match(chirpSearch, /<svg[^>]*class="chirp-search-icon"[^>]*viewBox="0 0 24 24"[^>]*aria-hidden="true"[^>]*>/);
assert.ok(chirpSearch.includes('<circle cx="11" cy="11" r="7"></circle>'));
assert.ok(chirpSearch.includes('<path d="m16 16 5 5"></path>'));
assert.ok(!chirpSearch.includes('>⌕</span>'));
assert.ok(chirpSearch.includes('aria-label="Channel Chirp search results"'));
assert.ok(chirpSearch.includes('role="search" aria-label="Search Channel Chirp"'));
assert.ok(chirpSearch.includes('id="nest-search-input" name="q" type="search"'));
assert.ok(chirpSearch.includes('id="nest-search-clear"'));
assert.match(chirpSearch, /id="nest-search-more" hidden(?:="")?>Load More Results<\/button>/);
const searchControlCss = read('assets/css/page-components.css');
assert.match(searchControlCss, /\.mcretro-search-page #search \.pagefind-ui__button,\s*\.chirp-search-page \.chirp-search-more\s*\{[^}]*margin:\s*1\.25rem auto 0 0;[^}]*background:\s*var\(--archive-filled\);[^}]*font:\s*700 \.9rem\/1\.4 Montserrat/);
assert.match(searchControlCss, /\.chirp-search-more:hover:not\(:disabled\)\s*\{[^}]*background:\s*var\(--archive-filled-hover\);[^}]*transform:\s*none;/);
assert.match(searchControlCss, /\.chirp-search-more:focus-visible\s*\{[^}]*outline:\s*2px solid/);
assert.ok(chirpSearch.includes('id="nest-search-status"'));
assert.ok(chirpSearch.includes('/assets/js/channel-chirp-filter.js'));
assert.ok(!chirpSearch.includes('class="chirp-page-intro"'));
assert.ok(!chirpSearch.includes('class="nest-year-title"'));
assert.ok(!chirpSearch.includes('class="nest-post-card"'));
assert.ok(!chirpSearch.includes('class="nest-adventures"'));
assert.ok(!chirpSearch.includes('/pagefind/pagefind-ui.js'));
assert.ok(!chirpSearch.includes('little-corella-at-the-local-nursery'));
assert.doesNotMatch(chirpSearch, /class="chirp-search-result-title"/, 'results come from Pagefind, not a static catalogue');
for (const post of randomPosts) {
  const html = read(post.url.slice(1) + 'index.html');
  assert.match(html, /data-pagefind-filter="chirp:released"/, post.url);
  assert.match(html, /data-pagefind-meta="date:\d{4}-\d{2}-\d{2}"/, post.url);
}
assert.ok(birdLayout.includes(':root[data-theme="bird"] .chirp-search-page {'));
const iconStyleStart = birdLayout.indexOf(':root[data-theme="bird"] .chirp-search-icon {');
assert.ok(iconStyleStart >= 0, 'Bird magnifier has scoped styling');
const iconStyle = birdLayout.slice(iconStyleStart, birdLayout.indexOf('}', iconStyleStart));
assert.ok(iconStyle.includes('width: 18px;') && iconStyle.includes('height: 18px;'));
assert.ok(iconStyle.includes('flex: 0 0 auto;'));
assert.match(birdLayout, /\.chirp-search-result:focus-within\s*\{[^}]*background:\s*#3D4A3B;[^}]*border-color:\s*#69D65B;[^}]*border-left:\s*3px solid #29A518;[^}]*color:\s*#F5F5F5;/, 'result hover and focus retain a dark green palette');
assert.ok(birdLayout.includes('.chirp-search-result mark {'), 'Bird search matches are highlighted');
assert.match(birdLayout, /\.chirp-search-field input\[type="search"\]\s*\{[^}]*height:\s*100%;[^}]*padding:\s*0;[^}]*background:\s*transparent;/,
  'Bird input stays inside the outer border and never paints over it');
assert.ok(birdLayout.includes('.chirp-search-result[hidden],'),
  'hidden search results stay hidden regardless of CSS rules');
assert.ok(pages.search.includes('channel-chirp.css?v=chirp-aligned-columns'),
  'search loads the newest Bird search stylesheet');


assert.doesNotMatch(pages.soundborb, /Migration in progress/);
assert.match(pages.soundborb, /data-manifest="\/chirp\/soundborb\/clips\.json"/);
assert.match(pages.soundborb, /data-audio-root="\/chirp\/soundborb\/"/);
assert.match(pages.soundborb, /data-tags="\/chirp\/soundborb\/tags\.json"/);
assert.match(pages.soundborb, /src="\/chirp\/soundborb\/soundborb\.js\?v=5"/);
assert.match(pages.soundborb, /href="\/chirp\/soundborb\/soundborb\.css\?v=3"/);
const sampler = read('projects/sb-1/index.html');
assert.ok(pages.soundborb.includes('href="/goodies/" data-theme-exit="standard"'), 'SoundBorb returns to Goodies without JavaScript');
assert.ok(!pages.soundborb.includes('studio.js') && pages.soundborb.includes('id="open-sampler"'));
assert.ok(!sampler.includes('sidebar') && sampler.includes('href="/chirp/soundborb/"'));
for (const asset of ["studio.js","studio.css","sounds.js","exchange.browser.js","sampler.css","sampler.js"]) {
  assert.ok(sampler.includes('"' + asset + '"'));
  assert.ok(read("projects/sb-1/" + asset).length > 0);
  if (asset.startsWith("studio.") || asset==="sounds.js") {
    for (const model of ["su-1","ek-1"]) {
      assert.equal(read("projects/"+model+"/"+asset),read("projects/sb-1/"+asset),model+" should ship the shared "+asset);
    }
  }
}
for (const id of ['random','surprise','party','stop','volume','now-title','progress','queue','queue-count','queue-thirty','play-queue','shuffle','clear','search','clips','empty','count','fav-count','status','bank-mode','randomise','queue-bank','save-bank','view-queue','pads','pad-count','library-category','queue-details','player','hide-player','show-player','selected-play','selected-fav','selected-add','assign','target','audio-error','device-volume']) {
  assert.ok(pages.soundborb.includes('id="sb-' + id + '"'), 'Missing Soundborb control: ' + id);
}
assert.doesNotMatch(pages.soundborb, /class="sb-flock"|\/assets\/images\/2018\/01\/chirp-flock\/(?:pudge|tillie|chip)\.jxl/);
assert.match(pages.soundborb, /<h2 id="sb-sampler-heading">Borb Sampler<\/h2>/);
for (const [id,label] of [['randomise','🎲 Randomise Pads'],['queue-bank','📥 Queue Bank'],['save-bank','💾 Export Bank'],['view-queue','📋 View Queue (0)']]) {
  assert.ok(pages.soundborb.includes('id="sb-'+id+'"'));
  const [emoji, ...words] = label.split(' ');
  assert.ok(pages.soundborb.includes('aria-hidden="true">'+emoji+'</span> <span class="sb-button-label">'+words.join(' ')+'</span></button>'));
}
assert.doesNotMatch(pages.soundborb, /Tap a pad to play a sound|Choose a category or search by recording number|id="sb-library-count"|>Sample Bank<\//);
assert.match(pages.soundborb, /id="sb-bank-mode" aria-label="Sample Bank"/);
assert.match(pages.soundborb, /id="sb-search" type="search" aria-label="Search sounds"/);
assert.match(pages.soundborb, /id="sb-library-category" aria-label="Category"/);
assert.match(pages.soundborb, /id="sb-queue-thirty"[^>]*>Fill Queue to 30<\/button>/);
assert.match(pages.soundborb, /id="sb-random"[^>]*>🦜 Random Borb<\/button>/);
assert.match(pages.soundborb, /id="sb-surprise"[^>]*>🎁 Surprise Me \(10\)<\/button>/);
assert.match(pages.soundborb, /id="sb-party"[^>]*>🎉 Party Parrot<\/button>/);
assert.equal([...pages.soundborb.matchAll(/<footer\b/g)].length, 1, 'One actual site footer');
assert.doesNotMatch(pages.soundborb, /sb-credit|Original Channel Chirp recordings|Soundborb v0\.8/);
assert.match(pages.soundborb, /<h2 id="sb-machine-heading">Play Queue<\/h2>/);
assert.match(pages.soundborb, /<h2 id="sb-library-heading">Sound Library<\/h2>/);
const sb = 'chirp/soundborb/';
const sbManifest = JSON.parse(read(sb + 'clips.json'));
const sbIntegrity = JSON.parse(fs.readFileSync(new URL('./soundborb-integrity.json', import.meta.url), 'utf8'));
assert.equal(sbManifest.clips.length, 509);
const tags = JSON.parse(read(sb + 'tags.json'));
assert.equal(tags.version, 1);
assert.equal(tags.manifest_sha256, createHash('sha256').update(fs.readFileSync(path.join(site, sb, 'clips.json'))).digest('hex'));
assert.deepEqual(tags.categories, ['Chirps','Squawks & Squeals','Kissy Noises','Imitations','Humans','Clicks','Crunch Noises','Purrs','Other Sounds']);
assert.deepEqual(Object.keys(tags.clips).sort(), sbManifest.clips.map(c => c.id).sort());
const kept = sbManifest.clips.filter(c => tags.clips[c.id].disposition === 'keep');
assert.equal(kept.length, 471);
assert.equal(sbManifest.clips.filter(c => tags.clips[c.id].disposition === 'exclude').length, 38);
for (const [i, c] of sbManifest.clips.entries()) {
  const tag = tags.clips[c.id];
  assert.equal(tag.number, i + 1, c.id + ' stable recording number');
  assert.ok(['keep','exclude'].includes(tag.disposition));
  assert.ok(Array.isArray(tag.categories));
  assert.equal(new Set(tag.categories).size, tag.categories.length);
  assert.ok(tag.categories.every(cat => tags.categories.includes(cat)));
  assert.equal(tag.categories.length > 0, tag.disposition === 'keep');
}
assert.deepEqual(tags.categories.map(cat => kept.filter(c => tags.clips[c.id].categories.includes(cat)).length), [106,44,36,134,27,21,88,17,1]);
assert.equal(new Set(sbManifest.clips.map(c => c.id)).size, 509);
assert.equal(new Set(sbManifest.clips.map(c => c.src)).size, 509);
assert.equal(sbIntegrity.files.length, 510);
assert.deepEqual(sbIntegrity.files.map(f => f.path).sort(), ['clips.json', ...sbManifest.clips.map(c => c.src)].sort());
for (const file of sbIntegrity.files) {
  const bytes = fs.readFileSync(path.join(site, sb, file.path));
  assert.equal(bytes.length, file.size, file.path + ' byte count');
  const hash = createHash('sha1').update('blob ' + bytes.length + '\0').update(bytes).digest('hex');
  assert.equal(hash, file.sha, file.path + ' original Git blob hash');
}
assert.deepEqual(fs.readdirSync(path.join(site, sb, 'audio')).sort(), sbManifest.clips.map(c => path.basename(c.src)).sort());
const loudness = JSON.parse(read(sb + 'loudness.json'));
assert.equal(loudness.version, 1);
assert.equal(loudness.profile, 'balanced');
assert.equal(loudness.manifest_sha256, tags.manifest_sha256);
assert.deepEqual(Object.keys(loudness.clips).sort(), kept.map(c => c.id).sort());
assert.deepEqual(fs.readdirSync(path.join(site, sb, 'audio-balanced-v1')).sort(), kept.map(c => path.basename(c.src)).sort());
assert.match(pages.soundborb, /id="sb-normalise"/);
for (const clip of kept) {
  const measured = loudness.clips[clip.id];
  assert.ok(Number.isFinite(measured.gain_db) && measured.gain_db <= 12);
  assert.ok(Number.isFinite(measured.true_peak_dbtp) && measured.true_peak_dbtp <= -2);
  assert.ok(Math.abs(measured.output_lufs - (measured.input_lufs + measured.gain_db)) <= 1.0);
}
// The two public catalogue URLs are exported as JSON references, not fetched by the player.
const sbScript = read(sb + 'soundborb.js');
assert.doesNotMatch(sbScript.replaceAll('https://mcretro.net/chirp/soundborb/tags.json','').replaceAll('https://mcretro.net/chirp/soundborb/clips.json',''), /https?:\/\/|font-awesome|class="fa[rs] /);
execFileSync(process.execPath, ['--check', path.join(site, sb, 'soundborb.js')], {stdio:'inherit'});

assert.match(pages.diet, /Our Diet/);

// Adventures now uses McRetro's five-entry blog roll, not archive cards.
const rollPages = Array.from({length: Math.ceil(randomPosts.length / 5)}, (_, i) => {
  const page = i === 0
    ? pages.adventures
    : read('chirp/adventures/page' + (i + 1) + '/index.html');
  assert.deepEqual(readTabTitles(page), ['Channel Chirp - Adventures'], 'paginated Adventure tab title');
  assert.match(page, /class="blog-list chirp-blog-list"/);
  assert.match(page, /data-chirp-landing="true"/);
  assert.doesNotMatch(page, /class="nest-post-card"|class="nest-year-title"|nest-search-input/);
  return page;
});
const pageEntries = rollPages.map(html => html.split('<main class="content-area">')[1]?.split('</main>')[0]);
assert.ok(exists('blog/index.html'), 'Return Blog exists');
for(const [index, html] of rollPages.entries()){
  const first=pageEntries[index].match(/<h2 class="post-title"><a href="([^"]+)"/)?.[1];
  assert.ok(randomPosts.find(p=>p.url===first), 'first Adventure post has a catalogue date');
  assert.match(html, /<p class="chirp-return"><a class="sidebar-action-link" href="\/blog\/" data-theme-exit="standard">/, 'Adventure page '+(index+1)+' returns to Blog without JavaScript');
}
assert.ok(pages.archive.includes('href="/archive/" data-theme-exit="standard"'), 'Archive index still returns to Archive');
assert.ok(conure.includes('href="/the-first-day/" data-theme-exit="standard"'));
assert.ok(pages.search.includes('href="/search/" data-theme-exit="standard"'));
assert.match(birdLayout,/:root\[data-chirp-landing="true"\] body\.channel-chirp-page > \.site-content\s*\{[^}]*width:\s*100%;/);
assert.ok(pageEntries.every(Boolean), 'every Bird Adventures page must have a main area');
const list = pageEntries.join('\n');
const entries = [...list.matchAll(/<article class="post-entry"/g)].length;
assert.ok(entries > 0, 'released conure blog roll must not be empty');
assert.equal(randomPosts.length, entries, 'all released conures appear once across pages');
assert.equal(new Set(randomPosts.map(post => post.url)).size, entries,
  'random catalogue URLs stay unique');
for (const [index, html] of pageEntries.entries()) {
  const perPage = (html.match(/<article class="post-entry"/g) || []).length;
  assert.equal(perPage, Math.min(5, randomPosts.length - index * 5),
    'Bird Adventures uses the same five posts per page as McRetro');
  assert.match(html, /post-meta-row/);
  assert.match(html, /post-content-preview/);
  assert.match(html, /post-excerpt/);
  assert.match(html, /class="post-title"/);
  assert.match(html, /chirp-roll-heading-date/);
  assert.match(html, /chirp-roll-heading-line/);
  assert.match(html, /Continue reading/);
}
assert.match(list, /The First Day!/);
assert.doesNotMatch(list, /Little Corella at the Local Nursery|Bits, Brass, and Bugs/);
for (const post of randomPosts) {
  assert.match(post.url, /^\/(?![\\/])[^?#]*\/$/);
  assert.ok(post.title && post.date_label);
  assert.ok(list.includes('href="' + post.url + '"'),
    'Adventures lists released article ' + post.url);
  assert.doesNotMatch(post.url, /little-corella-at-the-local-nursery/);
}
assert.equal((list.match(/class="chirp-roll-heading-date"/g) || []).length, entries);
assert.match(list, /id="chirp-month-\d{4}-\d{2}"/);
assert.match(rollPages[0], /aria-label="Channel Chirp Adventures pagination"/);
assert.match(rollPages[0], /href="\/chirp\/adventures\/page2\/"/);
assert.match(rollPages.at(-1), /href="\/chirp\/adventures\/page\d+\/"|rel="prev"/);

const sidebar = pages.nest.split('<div class="sidebar-mode-bird">')[1]?.split('</aside>')[0];
assert.ok(sidebar, 'Bird sidebar exists');
const searchPos = sidebar.indexOf('placeholder="Find-a-Squawk..."');
const calendarPos = sidebar.indexOf('data-chirp-calendar');
const randomPos = sidebar.indexOf('>Random Posts<');
const coolPos = sidebar.indexOf('Cool Links');
assert.ok(searchPos >= 0 && searchPos < calendarPos, 'Bird search is first');
assert.ok(calendarPos < randomPos, 'Bird archive calendar precedes Random Posts');
assert.equal(coolPos, -1, 'Cool Links section is removed from the Bird sidebar');
assert.match(sidebar, /action="\/chirp\/search\/" method="get"/);
assert.match(sidebar, /id="bird-sidebar-search" type="text" name="q"/);
assert.doesNotMatch(sidebar, /id="bird-sidebar-search"[^>]*\brequired\b/);
assert.match(root, /id="sidebar-search" type="text" name="q"/);
assert.doesNotMatch(root, /id="sidebar-search"[^>]*\brequired\b/);
assert.ok(root.includes('/assets/js/sidebar-search.js') && pages.nest.includes('/assets/js/sidebar-search.js'));
assert.match(sidebar, /class="archive-calendar" data-chirp-calendar/);
assert.match(sidebar, /data-chirp-older/);
assert.match(sidebar, /data-chirp-newer/);
assert.match(sidebar, /data-chirp-months/);
const calendarYears = [...sidebar.matchAll(/<option value="(\d{4})" data-counts=/g)].map(match => match[1]);
assert.deepEqual(calendarYears, ['2019', '2018'], 'Bird calendar only displays 2018/2019');
assert.match(sidebar, /href="\/chirp\/archive\/2019\/\d{2}\/"/);
assert.doesNotMatch(sidebar, /href="\/archive\/\d{4}\//);
assert.ok(sidebar.includes('class="archive-all-link sidebar-action-link" href="/chirp/archive/"'));
assert.doesNotMatch(sidebar, /href="\/chirp\/timeline\//, 'Bird sidebar must not link to the retired Timeline');
assert.match(sidebar, /Browse All Archives/);
assert.match(sidebar, /data-chirp-random-posts/);
assert.match(sidebar, /data-chirp-random-shuffle/);
const randomList = sidebar.match(/<ul class="recent-posts-list" data-chirp-random-posts[^>]*>[\s\S]*?<\/ul>/)?.[0];
assert.ok(randomList, 'server-rendered Bird fallback list exists');
const fallbackUrls = [...randomList.matchAll(/<a href="([^"]+)"/g)].map(match => match[1]);
const publishedDates = new Map(randomPosts.map(post => [post.url, post.date]));
assert.ok(fallbackUrls.every(url => publishedDates.has(url)), 'fallback links must be published Bird articles');
const fallbackDates = fallbackUrls.map(url => publishedDates.get(url));
assert.deepEqual(fallbackDates, fallbackDates.slice().sort().reverse(),
  'fallback Bird Random Posts should also be newest-first');
assert.equal((sidebar.match(/<li>/g)||[]).length, 4, 'exactly four released Bird fallback posts');
assert.match(sidebar, /class="recent-posts-more sidebar-action-link" href="\/chirp\/adventures\/"/);
assert.match(sidebar, /<span class="sidebar-action-link__icon" aria-hidden="true">📚<\/span>/);
assert.match(sidebar, /<span class="sidebar-action-link__label">More Posts<\/span>/);
assert.match(sidebar, /class="recent-posts-dial sidebar-action-link" type="button" data-chirp-random-shuffle disabled/);
assert.match(sidebar, /<span class="sidebar-action-link__icon" aria-hidden="true">🎲<\/span>/);
assert.match(sidebar, /<span class="sidebar-action-link__label">Randomise<\/span>/);
assert.doesNotMatch(sidebar, /🎲 Random Posts|☎️|Dial-up|Shuffle again|Browse Adventures/);
assert.doesNotMatch(sidebar, /Cool Links|nest-cool-links|Our Soundboard|Our Diet|data-chirp-random-link/,
  'the sidebar contains no former Cool Links destinations');

assert.ok(exists('assets/js/channel-chirp-archive.js'));
assert.ok(exists('assets/js/channel-chirp-filter.js'));
assert.ok(exists('assets/js/channel-chirp-random.js'));

const mcretroSidebar = pages.nest.split('<div class="sidebar-mode-mcretro">')[1]?.split('<div class="sidebar-mode-bird">')[0];
assert.match(mcretroSidebar, /Recent Posts/);
assert.doesNotMatch(mcretroSidebar, /🎲 Random Posts/);
assert.match(pages.nest, /class="nav-mode-mcretro/);
assert.match(pages.nest, /class="nav-mode-bird"/);
assert.match(birdCss, /:root\[data-theme="bird"\] \.sidebar-mode-mcretro[\s\S]*display: none !important/);
assert.match(birdCss, /:root:not\(\[data-theme="bird"\]\) \.sidebar-mode-bird[\s\S]*display: none !important/);
assert.match(birdLayout, /font-family: 'Korataki'/);
// Bird navigation uses pale green for emoji readability and black labels,
// with only thin green horizontal rules. McRetro Light/Dark stays unchanged.
assert.match(birdCss, /--page-bg:\s*#424242;/);
const desktopNavStart = birdLayout.indexOf(
  ':root[data-theme="bird"] .main-nav {\n  /* Pale green gives navigation emoji'
);
assert.ok(desktopNavStart >= 0, 'Bird desktop navigation styling exists');
const desktopNavBlock = birdLayout.slice(
  desktopNavStart, birdLayout.indexOf('}', desktopNavStart)
);
assert.ok(desktopNavBlock.includes('background: #E7F5E4;'));
assert.ok(desktopNavBlock.includes('border-top: 1px solid #29A518;'));
assert.ok(desktopNavBlock.includes('border-bottom: 1px solid #29A518;'));
assert.ok(!desktopNavBlock.includes('border-left: 6px') &&
          !desktopNavBlock.includes('border-right: 6px'));
const desktopNavLinks = birdLayout.slice(
  birdLayout.indexOf(':root[data-theme="bird"] .main-nav a,'),
  birdLayout.indexOf('/* Post previews use the original Channel Chirp rhythm')
);
assert.ok(desktopNavLinks.includes('color: #000000;'));
assert.ok(!desktopNavLinks.includes('color: #17660D;') && !desktopNavLinks.includes('color: #105B08;'),
  'Bird navigation no longer uses green label text');
assert.ok(desktopNavLinks.includes('outline: 2px solid #17660D;'));
assert.ok(desktopNavLinks.includes('font-weight: 700;'));
assert.ok(desktopNavLinks.includes('text-decoration: none;'));
const mobileNavBlockStart = birdLayout.indexOf(
  ':root[data-theme="bird"] .main-nav .nav-list {'
);
assert.ok(mobileNavBlockStart >= 0);
const mobileNavBlock = birdLayout.slice(
  mobileNavBlockStart, birdLayout.indexOf('}', mobileNavBlockStart)
);
assert.ok(mobileNavBlock.includes('background: #E7F5E4;'));
assert.ok(mobileNavBlock.includes('border-bottom: 1px solid #29A518;'));
const mobileNavLinkStart = birdLayout.indexOf(
  ':root[data-theme="bird"] .main-nav .nav-list li a:visited {'
);
assert.ok(mobileNavLinkStart >= 0);
assert.ok(birdLayout.slice(mobileNavLinkStart, birdLayout.indexOf('}', mobileNavLinkStart))
  .includes('color: #000000;'));

assert.doesNotMatch(birdLayout, /border-left: 6px solid #0C4308/);
assert.ok(pages.nest.includes('<p class="chirp-return"><a class="sidebar-action-link" href="/" data-theme-exit="standard"><span class="sidebar-action-link__icon" aria-hidden="true">🔙</span><span class="sidebar-action-link__label">Return to McRetro.net</span></a></p>'));
const chirpReturnRule = birdLayout.match(
  /:root\[data-chirp-landing="true"\] \.sidebar-mode-bird \.chirp-return \{([^}]+)\}/)?.[1];
assert.ok(chirpReturnRule, 'Bird Return link needs a dedicated bottom divider');
assert.match(chirpReturnRule, /margin:\s*0;/);
assert.match(chirpReturnRule, /padding:\s*\.85rem 0;/,
  'Return link has equal vertical padding between its green dividers');
assert.match(chirpReturnRule, /border-bottom:\s*4px solid #29A518;/,
  'Bird sidebar should end in the same 4px green bar as its other sections');
assert.match(birdLayout,
  /:root\[data-chirp-landing="true"\] body\.channel-chirp-page > \.site-content \{[^}]*padding-bottom:\s*40px;/,
  'the shared content wrapper must reserve a 40px gap before the black footer');
assert.doesNotMatch(birdLayout, /:root\[data-chirp-landing="true"\] \.sidebar-mode-bird \{[^}]*padding-bottom:/,
  'the sidebar must not add a second footer gap');
assert.doesNotMatch(read('assets/css/style.css'),
  /chirp-return/,
  'ordinary McRetro styling must not be changed by the Channel Chirp divider');

// Filled Bird menu hover is intentionally limited to mobile widths.
const desktopBirdHover = birdLayout.slice(
  birdLayout.indexOf(':root[data-theme="bird"] .main-nav a:hover,'),
  birdLayout.indexOf('/* Post previews use the original Channel Chirp rhythm')
);
assert.ok(desktopBirdHover.includes('text-decoration: underline;'));
assert.ok(!desktopBirdHover.includes('background: #C8E5BD;'));
const mobileBirdHover = birdLayout.slice(
  birdLayout.indexOf('@media screen and (max-width: 750px) {'),
  birdLayout.indexOf('/* Existing post metadata is a flex row.')
);
assert.ok(mobileBirdHover.includes('.nav-list li a.nav-mode-bird:hover,'));
assert.ok(mobileBirdHover.includes('background: #C8E5BD;'));
const birdPostsHover = birdLayout.indexOf(':root[data-theme="bird"] .sidebar-mode-bird .recent-posts-list li a:hover,');
assert.ok(birdPostsHover >= 0);
const birdPostsRule = birdLayout.slice(birdPostsHover, birdLayout.indexOf('}', birdPostsHover));
assert.ok(birdPostsRule.includes('text-decoration: underline;'));
assert.ok(!birdPostsRule.includes('background:'));

assert.match(birdLayout, /\.nest-post-card time::after/);
assert.match(birdLayout, /\.post-full \.post-meta::after/);
assert.doesNotMatch(channels, /Visit The Nest: Channel Chirp adventures on McRetro/,
  'Removed Nest promotional copy must not reappear');
assert.match(channels, /href="https:\/\/www\.youtube\.com\/playlist\?list=PLJAZP-TLMPj50jY6ytY53J3bQkgPIbeYP"/,
  'Channel Chirp must link directly to the re-released YouTube playlist');
assert.match(channels, /YouTube Playlist:\s*<a[^>]*>Channel Chirp<\/a>/,
  'Channel Chirp playlist needs its intended label');

// Bird archives reuse the McRetro year accordions and month tiles, with
// counts from only the released Channel Chirp catalogue.
const birdArchive = pages.archive.split('<main class="content-area">')[1]?.split('</main>')[0];
assert.ok(birdArchive, 'Bird archive has its own main content');
assert.ok(birdArchive.includes('class="archive-index chirp-archive-index"'));
assert.ok(birdArchive.includes('href="/chirp/">Home</a>'));
assert.ok(birdArchive.includes('/assets/js/archive-year-deeplink.js'));
assert.doesNotMatch(birdArchive, /href="\/archive\/\d{4}\//);
assert.doesNotMatch(birdArchive, /little-corella-at-the-local-nursery/i);
assert.ok(birdLayout.includes(':root[data-theme="bird"] .chirp-archive-index {'));
// The Bird archive intro must remain legible against charcoal without
// introducing a separate content card or changing regular McRetro themes.
const archiveCssStart = birdLayout.indexOf(':root[data-theme="bird"] .chirp-archive-index {');
assert.ok(archiveCssStart >= 0, 'Bird archive styling exists');
const archiveContainerCss = birdLayout.slice(archiveCssStart, birdLayout.indexOf('}', archiveCssStart));
assert.ok(archiveContainerCss.includes('background: transparent;'),
  'Bird archive stays on the charcoal background');
assert.ok(archiveContainerCss.includes('color: #FFFFFF;'),
  'Archive fallback text is legible');
assert.ok(!archiveContainerCss.includes('box-shadow:') && !archiveContainerCss.includes('border-top:'),
  'Do not add a separate card to Bird archive');
assert.ok(birdLayout.includes('.chirp-archive-index > .post-title,'));
assert.ok(birdLayout.includes('.chirp-archive-index > .archive-index-intro,'));
assert.ok(birdLayout.includes('.chirp-archive-index > .archive-breadcrumbs [aria-current="page"] {'));
assert.ok(birdLayout.includes('.chirp-archive-index > .archive-breadcrumbs a {'));
assert.ok(birdLayout.includes('color: #BDF7B0;'));
assert.ok(pages.archive.includes('href="/assets/css/channel-chirp.css?v=chirp-aligned-columns"'),
  'Bird archive loads fresh stylesheet to avoid a stale dark-on-charcoal heading');
assert.ok(pages.nest.includes('href="/assets/css/channel-chirp.css?v=chirp-aligned-columns"'),
  'Shared template loads the same current Bird stylesheet');

const birdByMonth = new Map();
const chronologicalBirds = [...randomPosts].sort((a, b) =>
  b.date.localeCompare(a.date) || b.url.localeCompare(a.url));
for (const post of chronologicalBirds) {
  const month = post.date.slice(0, 7);
  birdByMonth.set(month, (birdByMonth.get(month) || 0) + 1);
}
// Every published McRetro month advertises the corresponding existing Bird
// archive, or the Bird archive index if no released adventures exist.
let pairedMonths=0, unpairedMonths=0;
for(const year of fs.readdirSync(path.join(site,'archive')).filter(n=>/^\d{4}$/.test(n))){
  for(const number of fs.readdirSync(path.join(site,'archive',year)).filter(n=>/^\d{2}$/.test(n))){
    const file='archive/'+year+'/'+number+'/index.html';
    if(!exists(file))continue;
    const paired=birdByMonth.has(year+'-'+number);
    const target=paired?'/chirp/archive/'+year+'/'+number+'/':'/chirp/archive/';
    assert.ok(read(file).includes('data-chirp-archive-target="'+target+'"'),file+' has correct theme destination');
    assert.ok(exists(target.slice(1)+'index.html'),target+' is published');
    if(paired)pairedMonths++;else unpairedMonths++;
  }
}
assert.equal(pairedMonths,birdByMonth.size,'all released Bird months have standard counterparts');
assert.ok(unpairedMonths>0,'unmatched McRetro months use the archive index');
const availableYears = [...new Set([...birdByMonth.keys()].map(month => month.slice(0, 4)))].sort().reverse();
const archiveYearPanels = [...birdArchive.matchAll(/<details id="year-(\d{4})" class="archive-index-year about-panel panel--teal">/g)]
  .map(match => match[1]);
assert.deepEqual(archiveYearPanels, availableYears, 'Bird archive year sections contain released years only');
const allMonthTiles = [...birdArchive.matchAll(/data-archive-month="(\d{4}-\d{2})" data-article-count="(\d+)"/g)];
assert.equal(allMonthTiles.length, availableYears.length * 12, 'all 12 month tiles exist for each Bird year');
const filledMonthTiles = [...birdArchive.matchAll(/<a class="archive-index-month has-posts" data-archive-month="(\d{4}-\d{2})" data-article-count="(\d+)" href="([^"]+)"/g)];
assert.equal(filledMonthTiles.length, birdByMonth.size, 'only released months link to month archives');
assert.equal(filledMonthTiles.reduce((sum, match) => sum + Number(match[2]), 0), randomPosts.length,
  'every released adventure appears exactly once in archive counts');
for (const [, month, count, href] of filledMonthTiles) {
  assert.equal(Number(count), birdByMonth.get(month), 'published-article count for ' + month);
  const [year, number] = month.split('-');
  assert.equal(href, '/chirp/archive/' + year + '/' + number + '/',
    'year/month tile links to its own Bird archive for ' + month);
}
for (const [month, count] of birdByMonth) {
  const [year, number] = month.split('-');
  const monthPath = 'chirp/archive/' + year + '/' + number + '/index.html';
  assert.ok(exists(monthPath), 'missing released Bird month page for ' + month);
  const monthly = read(monthPath);
  const main = monthly.split('<main class="content-area">')[1]?.split('</main>')[0];
  assert.ok(main, 'monthly archive contains its own main content');
  assert.match(monthly, /<html[^>]*data-chirp-landing="true"/);
  assert.match(main, /class="post-full archive-month chirp-archive-month"/);
  assert.ok(main.includes('href="/chirp/">Home</a>'));
  assert.ok(main.includes('href="/chirp/archive/">Archives</a>'));
  assert.ok(main.includes('href="/chirp/archive/#year-' + year + '">' + year + '</a>'));
  const monthName = new Date(Date.UTC(Number(year), Number(number) - 1, 1))
    .toLocaleString('en-AU', {month: 'long', timeZone: 'UTC'});
  assert.deepEqual(readTabTitles(monthly), ['Channel Chirp - ' + monthName + ' ' + year], 'monthly archive tab title');
  assert.ok(main.includes('<h1 class="post-title">' + monthName + ' ' + year + '</h1>'));
  assert.match(monthly, new RegExp('data-archive-context-year="' + year + '"'));
  const subtitle = main.match(/<p class="archive-month-count">([\s\S]*?)<\/p>/)?.[1]
    ?.replace(/\s+/g, ' ').trim();
  assert.equal(subtitle, count + ' article' + (count === 1 ? '' : 's'));
  const articles = [...main.matchAll(/<article class="post-entry">([\s\S]*?)<\/article>/g)];
  assert.equal(articles.length, count, 'month page has every released article for ' + month);
  const linkedUrls = articles.map(([, card]) => {
    const title = card.indexOf('<h2 class="post-title">');
    const meta = card.indexOf('class="archive-card-meta"');
    const media = card.indexOf('class="archive-card-media"');
    const excerpt = card.indexOf('class="post-excerpt"');
    assert.ok(title >= 0 && meta > title && excerpt > meta,
      'monthly archive preserves title, date and excerpt reading order');
    assert.ok(media < 0 || (media > meta && media < excerpt),
      'monthly media follows metadata and precedes excerpt');
    return card.match(/<h2 class="post-title"><a href="([^"]+)"/)?.[1];
  });
  assert.ok(linkedUrls.every(Boolean), 'each archive card links to its article');
  const releasedUrls = chronologicalBirds.filter(p => p.date.startsWith(month)).map(p => p.url);
  assert.deepEqual(linkedUrls.slice().sort(), releasedUrls.slice().sort(),
    'monthly page contains only the released Bird articles for ' + month);
  assert.doesNotMatch(main, /little-corella-at-the-local-nursery/i);
  assert.ok(monthly.includes('class="nav-mode-bird active" href="/chirp/adventures/"'),
    'Adventures navigation stays highlighted for monthly archives');
}
for (const year of availableYears) {
  const count = chronologicalBirds.filter(post => post.date.startsWith(year)).length;
  assert.match(birdArchive, new RegExp('class="archive-index-year-count">' + count + ' articles?</span>'),
    'release-only count for ' + year);
}
const monthShellStart = birdLayout.indexOf(':root[data-theme="bird"] .post-full.chirp-archive-month {');
assert.ok(monthShellStart >= 0, 'monthly archive override is scoped to Bird only');
const monthShellStyle = birdLayout.slice(monthShellStart, birdLayout.indexOf('}', monthShellStart));
for (const declaration of [
  'background: transparent;',
  'color: #FFFFFF;',
  'border: 0;',
  'padding: 0;',
  'box-shadow: none;'
]) {
  assert.ok(monthShellStyle.includes(declaration), 'month archive shell: ' + declaration);
}
assert.ok(birdLayout.includes(':root[data-theme="bird"] .post-full {\n  background: #FFFFFF;'),
  'ordinary Bird articles retain their white panels');
assert.ok(birdLayout.includes('.chirp-archive-month .archive-month-header > .post-title,'),
  'month heading remains white on charcoal');
assert.ok(birdLayout.includes('.chirp-archive-month .archive-breadcrumbs a {\n  color: #BDF7B0;'),
  'Bird monthly archive breadcrumb remains pale-green on charcoal');
assert.ok(birdLayout.includes('.chirp-archive-month .archive-blog-list .post-entry {\n  background: #FFFFFF;'),
  'individual month article cards stay white');
for (const month of birdByMonth.keys()) {
  const [year, number] = month.split('-');
  assert.ok(read('chirp/archive/' + year + '/' + number + '/index.html')
    .includes('href="/assets/css/channel-chirp.css?v=chirp-aligned-columns"'),
    'all Bird month pages receive the updated stylesheet: ' + month);
}
assert.deepEqual(fs.readdirSync(path.join(site, 'chirp/archive')).sort(),
  ['index.html', ...availableYears].sort(),
  'only approved years plus the archive index are published');
for (const year of availableYears) {
  const months = [...birdByMonth.keys()].filter(month => month.startsWith(year + '-'))
    .map(month => month.slice(5)).sort();
  assert.deepEqual(fs.readdirSync(path.join(site, 'chirp/archive', year)).sort(), months,
    'released-only month directories for ' + year);
  for (const number of months) {
    assert.deepEqual(fs.readdirSync(path.join(site, 'chirp/archive', year, number)), ['index.html'],
      'no historical archive snapshots inside ' + year + '/' + number);
  }
}

console.log('PASS: Bird blog roll spans ' + rollPages.length + ' pages with ' + entries + ' released articles, ordinal dates, filtered archives and scoped styling.');
