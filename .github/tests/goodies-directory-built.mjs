#!/usr/bin/env node
/* Behavioural Goodies checks: preserve destinations and visible names, not card markup.
   All local links on this page must resolve in the published Jekyll output. */
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';

const root = path.resolve(process.argv[2] || '_site');
const pagePath = path.join(root, 'goodies/index.html');
assert.ok(existsSync(pagePath), 'Published Goodies page is missing');
const html = readFileSync(pagePath, 'utf8');
const source = readFileSync(new URL('../../goodies.md', import.meta.url), 'utf8');

// Link names and destinations are preservation contracts. New entries and
// different layouts are welcome; silently losing an old project is not.
const preserved = new Map([
  ['/games/asteroids-multiverse/', 'Asteroids Multiverse'],
  ['/projects/modem/', 'Dial-Up Networking'],
  ['/projects/ek-1/', 'Electronic Keyboard (Model EK-1)'],
  ['/projects/sb-1/', 'SoundBorb SB-1'],
  ['/projects/su-1/', 'StepUp SU-1'],
  ['/projects/geocities/', 'GeoCities Rebuild Project'],
  ['/projects/goatpad/', 'GOATPAD 1337'],
  ['/projects/lunchbeat/', 'Lunchbeat'],
  ['/homepages/bowling/', 'The Cyber Lanes'],
  ['/projects/vrampage-md/', 'VRAMpage MD'],
  ['/homepages/fishtankworld/', 'Fish Tank World'],
  ['/homepages/frank/', 'Frank the Snake'],
  ['/homepages/pepper/', 'Pepper the Dog Blog'],
  ['/homepages/sonic/', 'Sonic the Hedgehog Homepage'],
  ['/homepages/space/', 'Space / Planets Webpage'],
  ['/homepages/nature/', 'Super Nature World']
]);
const anchors = [...html.matchAll(/<a\b[^>]*\bhref\s*=\s*(["'])(.*?)\1[^>]*>([\s\S]*?)<\/a>/gi)]
  .map(([, , href, body]) => ({
    href,
    text: body.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim()
  }));
for (const name of ["modem","goatpad","lunchbeat","geocities","vrampage-md"]) {
  assert.ok(!existsSync(path.join(root, 'homepages', name)), 'Obsolete project homepage must not be published: ' + name);
}
assert.ok(existsSync(path.join(root, 'chirp/soundborb/index.html')), 'SoundBorb listening page must be published');
assert.ok(html.includes('href="/chirp/soundborb/"'), 'Goodies links to SoundBorb');
// Intentional retirement: the obsolete browser lab is no longer published.
assert.ok(!existsSync(path.join(root, 'homepages/op-1')), 'Retired browser lab must not be published');
for (const [href, label] of preserved) {
  assert.ok(anchors.some(link => link.href === href && link.text.includes(label)),
    'Goodies lost the visible "' + label + '" link to ' + href);
}

// Validate the links authored on Goodies, not unrelated global navigation.
// Both Markdown and HTML links are supported, so neither syntax is mandated.
const authored = [
  ...[...source.matchAll(/\bhref\s*=\s*(["'])(.*?)\1/gi)].map(match => match[2]),
  // Markdown images are not navigational links; the floppy GIF is verified below.
  ...[...source.matchAll(/(!?)\[[^\]\n]*\]\((\/[^)\s]+)\)/g)]
    .filter(match => match[1] !== '!')
    .map(match => match[2])
];
let checked = 0;
for (const rawUrl of new Set(authored)) {
  if (rawUrl.startsWith('#')) {
    assert.ok(html.includes('id="' + rawUrl.slice(1) + '"'),
      'Goodies has a broken on-page link: ' + rawUrl);
    continue;
  }
  if (!rawUrl.startsWith('/') || rawUrl.startsWith('//')) continue;
  const pathname = rawUrl.split(/[?#]/, 1)[0];
  const targetPath = path.resolve(root, '.' + decodeURIComponent(pathname));
  assert.ok(targetPath.startsWith(root + path.sep), 'Goodies link escapes site root: ' + rawUrl);
  const file = pathname.endsWith('/') ? path.join(targetPath, 'index.html') : targetPath;
  assert.ok(existsSync(file), 'Goodies points to a missing published page: ' + rawUrl);
  assert.ok(anchors.some(link => link.href === rawUrl),
    'Goodies link not present in the rendered page: ' + rawUrl);
  checked++;
}

// Keep the user-curated historical Cool Links list deduplicated and visible.
assert.match(source, /Homepages<\/summary>/, 'Homepages accordion heading is missing');
assert.match(source, /Cool Links<\/summary>/, 'Goodies Cool Links accordion is missing');
assert.doesNotMatch(source, /Still Under Construction/, 'Obsolete construction accordion remains');
const coolLinkNames = [
  'ASSEMblergames.com',
  'Sega World Sydney',
  'Segata Sanshiro Music Video',
  'Ship to Shore Theme Music',
  'The Cover Project',
  'XBOX Archive',
  'Macintosh Garden',
  'Pippi Longstocking Theme Song',
  'The Vintage Computing Files Archive',
  'VOGONS Vintage Driver Library',
  "Peter H. S. Madsen's Animated GIF Archive"
];
for (const name of coolLinkNames) {
  assert.equal(source.split('**[' + name + '](').length - 1, 1,
    'Cool Links must contain exactly one entry for ' + name);
  // Jekyll may encode an apostrophe as an HTML entity or a curly quote.
  const normaliseApostrophes = text => text.replace(/&#(?:0*39|0*8217);|&#x(?:0*27|0*2019);|&(?:apos|rsquo);|[\u2018\u2019]/gi, "'");
  assert.ok(anchors.some(link => normaliseApostrophes(link.text).includes(name)),
    'Cool Links entry is not visible in built HTML: ' + name);
}

const panelSections = [...source.matchAll(/<details class="about-panel panel--teal" markdown="1">([\s\S]*?)<\/details>/g)]
  .map(match => match[1]);
const panelHeading = panel => panel.match(/<\/span>\s*([^<]+)<\/summary>/)?.[1];
const expectedSections = [
  'Cool Links', 'File Server', 'Games', 'Homepages',
  'Photo Gallery', 'Projects', 'Super Secret Recipes'
];
const sectionCollator = new Intl.Collator('en', {sensitivity: 'base'});
assert.deepEqual(expectedSections, [...expectedSections].sort(sectionCollator.compare),
  'Top-level Goodies accordion headings must also be alphabetised');
assert.deepEqual(panelSections.map(panelHeading), expectedSections,
  'Goodies sections are independent accordions sorted alphabetically');
const panelByName = name => panelSections[expectedSections.indexOf(name)];
assert.match(panelByName('Games'), /\[Asteroids Multiverse\]\(\/games\/asteroids-multiverse\/\)/,
  'Asteroids Multiverse must appear in the Games accordion');
assert.match(panelByName('Homepages'), /\[The Cyber Lanes\]\(\/homepages\/bowling\/\)/, 'The Cyber Lanes belongs in Homepages');
assert.doesNotMatch(panelByName('Projects'), /\[The Cyber Lanes\]/, 'Bowling is not a software project');
assert.doesNotMatch(panelByName('Projects'), /\[File Server\]|\[Photo Gallery\]/,
  'Files and photos must not appear among interactive projects');
const externalArchives = [
  ['File Server', 'https://files.mcretro.net/index.html', 'Visit File Server (Coming Soon)'],
  ['Photo Gallery', 'https://photos.mcretro.net/index.html', 'Browse the Photo Gallery']
];
for (const [panelName, href, label] of externalArchives) {
  const expectedLink = '<a class="goodies-archive-button" href="' + href +
    '" target="_blank" rel="noopener noreferrer">';
  assert.ok(panelByName(panelName).includes(expectedLink),
    label + ' must be a styled link opening in a new tab with secure rel');
  assert.ok(html.includes(expectedLink),
    label + ' must be present in the published page');
  assert.ok(anchors.some(link => link.href === href && link.text.includes(label)),
    label + ' must remain a visible working hyperlink');
}
assert.doesNotMatch(panelByName('File Server'), /<button\b[^>]*disabled/,
  'File Server is intentionally a live link to its current 404 until launch');
assert.match(panelByName('File Server'), /404 page/,
  'File Server explicitly describes its current 404 destination');
const goodiesStyles = readFileSync(new URL('../../assets/css/page-components.css', import.meta.url), 'utf8');
assert.match(goodiesStyles, /\.goodies-archive-actions\s*\{[^}]*grid-template-columns:\s*minmax\(0, 1fr\);/,
  'Both archive buttons must span their accordion');
assert.match(goodiesStyles, /\.goodies-archive-button\s*\{[^}]*width:\s*100%;/,
  'Archive action links fill their grid');
// Only sort the leading bold item titles, not secondary links within
// descriptions (such as historical homepages' own photo galleries).
const entryNames = panel => panel.split('\n')
  .filter(line => /\*\*[^\n]*\[([^\]]+)\]\(/.test(line))
  .map(line => line.match(/\[([^\]]+)\]\(/)?.[1])
  .filter(Boolean);
const collator = new Intl.Collator('en', {sensitivity:'base'});
for (const section of ['Cool Links', 'Games', 'Homepages', 'Projects']) {
  const names = entryNames(panelByName(section));
  assert.deepEqual(names, [...names].sort(collator.compare),
    section + ' must list entries alphabetically by name');
}
const recipeNames = [...panelByName('Super Secret Recipes').matchAll(/^- \[([^\]]+)\]/gm)].map(match => match[1]);
assert.deepEqual(recipeNames, [...recipeNames].sort(collator.compare),
  'Recipes must list items alphabetically by name');


// Goodies now features the rotating floppy; keep its original file-copy GIF
// as an archived asset. Both must survive the published Jekyll build.
const floppy = '/assets/images/goodies/floppy-download.gif';
const historicFloppy = '/assets/images/goodies/filecopy.gif';
assert.ok(source.includes('src="' + floppy + '"'),
  'The Goodies source no longer references the rotating floppy GIF');
assert.ok(html.includes('src="' + floppy + '"'),
  'The rotating Goodies floppy animation is missing from the built page');
assert.ok(existsSync(path.join(root, floppy.slice(1))),
  'The rotating Goodies floppy GIF was not published');
assert.ok(existsSync(path.join(root, historicFloppy.slice(1))),
  'The historical Goodies file-copy GIF was not preserved');
console.log('PASS: ' + preserved.size + ' historical and active links, ' +
  checked + ' authored internal destinations, section anchors, rotating floppy and historical file-copy GIF.');
