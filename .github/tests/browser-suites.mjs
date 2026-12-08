// Select the cheapest safe browser suite. Unknown/shared changes fail closed.
import { execFileSync } from 'node:child_process';
import { appendFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import postcss from 'postcss';

const archiveSelectors = new Set([
  '.archive-month .archive-breadcrumbs',
  '.archive-index > .archive-breadcrumbs',
  '.archive-month-header',
  '.archive-month-header > .post-title',
  '.archive-month-count',
]);
const archiveRule = node => node.type === 'rule' &&
  node.selector.split(',').every(s => archiveSelectors.has(s.trim().replace(/\s+/g,' '))) &&
  node.nodes.every(n => n.type === 'decl' || n.type === 'comment');

function sharedCss(source) {
  // Only direct rules, or rules inside a top-level media query, can be
  // excluded. All other selectors, at-rules, declarations and ordering
  // must remain unchanged. Parse errors force the full suite.
  const root = postcss.parse(source);
  function canonical(node, scoped = false) {
    if (node.type === 'comment') return null;
    if (scoped && archiveRule(node)) return null;
    if (node.type === 'decl') return [node.type,node.prop,node.value,!!node.important];
    if (node.type === 'rule') return [node.type,node.selector,node.nodes.map(n=>canonical(n)).filter(n=>n!==null)];
    if (node.type === 'atrule') {
      const media = scoped && node.name === 'media' && Array.isArray(node.nodes);
      const children = node.nodes?.map(n=>canonical(n,media)).filter(n=>n!==null);
      if (media && children.length===0 && node.nodes.some(archiveRule)) return null;
      return [node.type,node.name,node.params,children??null];
    }
    if (node.type === 'root') return node.nodes.map(n=>canonical(n,true)).filter(n=>n!==null);
    throw Error('Unsupported CSS node '+node.type);
  }
  return JSON.stringify(canonical(root));
}
export function archiveOnlyCss(before, after) {
  return sharedCss(before) === sharedCss(after);
}

function cacheKeyOnly(before, after) {
  const key = /(<link rel="stylesheet" href="\/assets\/css\/overrides\.css\?v=)[A-Za-z0-9._-]+(">)/g;
  const normalise = s => s.replace(key,'$1VERSION$2');
  return before !== after && normalise(before) === normalise(after) &&
    (before.match(key)||[]).length===1 && (after.match(key)||[]).length===1;
}

const audioOnly = p => p.startsWith('homepages/goatpad/') ||
  ['.github/tests/apple-audio-browser.mjs','.github/tests/soundborb-browser.mjs',
   '.github/tests/soundborb-loudness.py','.github/tests/soundborb-integrity.json'].includes(p);

export function selectSuites(paths, read) {
  if (!paths.length) return {website:true,soundborb:true};
  try {
    const websiteOnly = p => {
      if (p === 'assets/css/overrides.css') return archiveOnlyCss(read(p,'before'),read(p,'after'));
      if (p === '_layouts/default.html') return cacheKeyOnly(read(p,'before'),read(p,'after'));
      return p === '_layouts/archive.html' || p === '.github/tests/css-visual-compare.mjs' ||
        p === '.github/tests/css-inventory.mjs' ||
        p.startsWith('archive/') || p.startsWith('chirp/archive/') ||
        ['assets/js/archive-calendar.js','assets/js/archive-year-deeplink.js',
         'assets/js/channel-chirp-archive.js'].includes(p);
    };
    // Keep the entire website suite for ordinary changes. Only the known
    // isolated archive surface can skip the separate audio integration.
    return {website:paths.some(p=>!audioOnly(p)),soundborb:!paths.every(websiteOnly)};
  } catch (error) {
    console.warn('Conservative full-suite fallback:',error.message);
    return {website:true,soundborb:true};
  }
}

function main() {
  let result;
  if (process.env.EVENT === 'pull_request') {
    const git = (...args)=>execFileSync('git',args,{encoding:'utf8',maxBuffer:32*1024*1024});
    try {
      const paths = git('diff','--name-only','--no-renames','-z','HEAD^1','HEAD').split('\0').filter(Boolean);
      result = selectSuites(paths,(p,side)=>git('show',(side==='before'?'HEAD^1':'HEAD')+':'+p));
      console.log('Changed paths:',JSON.stringify(paths));
    } catch (error) {
      console.warn('Unable to classify merge commit; run both suites:',error.message);
      result = {website:true,soundborb:true};
    }
  } else {
    const suite = process.env.SUITE || 'website';
    if (!['website','soundborb','both'].includes(suite)) throw Error('Unknown suite');
    result = {website:suite!=='soundborb',soundborb:suite!=='website'};
    if (process.env.BASELINE && !result.website) throw Error('Historical baseline requires website suite');
  }
  console.log('Selected suites:',JSON.stringify(result));
  appendFileSync(process.env.GITHUB_OUTPUT,`website=${result.website}\nsoundborb=${result.soundborb}\n`);
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
