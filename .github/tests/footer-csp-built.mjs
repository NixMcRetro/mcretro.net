import { readFileSync } from 'node:fs';

const path = process.argv[2];
if (!path) throw new Error('Expected generated HTML path');
const html = readFileSync(path, 'utf8');
const match = html.match(/<footer\b[^>]*class="site-footer"[^>]*>[\s\S]*?<\/footer>/i);
if (!match) throw new Error('Generated footer missing');
if (/\bstyle\s*=/i.test(match[0])) throw new Error('Inline CSS remains in generated footer');
for (const name of ['footer-rule', 'footer-badges', 'footer-badge', 'footer-details']) {
  if (!match[0].includes('class="' + name + '"')) throw new Error('Missing class: ' + name);
}
if (/biggayroll\.gif|footer-pride/.test(match[0])) throw new Error('Standalone hamster must not render');
console.log('Generated footer contains no inline style attributes');

const bands = [...html.matchAll(/<div class="acknowledgement-of-country"[^>]*>[\s\S]*?<\/div>/g)];
const standardBand = bands.find(band => band.index > html.lastIndexOf('</footer>'));
if (!standardBand || !standardBand[0].includes("I acknowledge the Traditional Custodians of the Country on which I live, and pay my respects to Elders past and present.") || !standardBand[0].includes("Always was, always will be Aboriginal land.")) throw new Error('Expected complete acknowledgement after the standard footer');
