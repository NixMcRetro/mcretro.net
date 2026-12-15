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

// Exact page-local surfaces only. Unknown or shared changes run both suites.
const full = () => ({website:true,soundborb:true,websiteScope:'full'});
const audioOnly = p => p.startsWith('projects/goatpad/') ||
  p.startsWith('projects/sb-1/') || p.startsWith('chirp/soundborb/') ||
  p.startsWith('.github/assets/soundborb-balanced-v1/') ||
  ['.github/tests/apple-audio-browser.mjs','.github/tests/soundborb-browser.mjs',
   '.github/tests/soundborb-loudness.py','.github/tests/soundborb-integrity.json',
   '.github/tests/soundborb-release.py','.github/tests/soundborb-cache.py',
   '.github/soundborb-release.json'].includes(p);

const localPages = new Map([
  ['about.md','about'], ['channels.md','channels'], ['goodies.md','goodies'],
  ['chirp/about/index.md','bird-about']
]);

// A local Markdown page must retain its routing/layout metadata. Liquid,
// inline scripts/styles and malformed or missing blobs require full coverage.
function localContentOnly(before,after) {
  const front = s => /^---\r?\n[\s\S]*?\r?\n---(?:\r?\n|$)/.exec(s)?.[0];
  const a=front(before), b=front(after);
  const active = /<(?:script|style)\b|(?:\{\{|\{%)/i;
  return !!a && a===b && !active.test(before.slice(a.length)) && !active.test(after.slice(b.length));
}

const scopeCases = {
  about: /^(?:light|dark)-about-open$/,
  channels: /^(?:light|dark)-channels-open$/,
  goodies: /^(?:light|dark)-goodies-open$/,
  'bird-about': /^bird-about$/,
  archive: /^(?:(?:light|dark)-(?:home|blog|month)|bird-(?:home|adventures|archive|month))$/,
  search: /^(?:(?:light|dark)-(?:home|search)|bird-(?:home|search|open-menu))$/,
  modem: /^(?:light|dark)-(?:home|goodies-open|dialup-.+)$/
};

export function websiteCaseSelected(name,scope='full') {
  if (scope==='full') return true;
  if (scope==='none') return false;
  const scopes=scope.split(',');
  if (scopes.some(s=>!Object.hasOwn(scopeCases,s))) throw Error('Unknown website scope: '+scope);
  return scopes.some(s=>scopeCases[s].test(name));
}

export function selectSuites(paths,read) {
  if (!paths.length) return full();
  try {
    const scopes=new Set();
    let soundborb=false;
    for(const p of paths) {
      if(audioOnly(p)){soundborb=true;continue;}
      if(localPages.has(p)){
        if(!localContentOnly(read(p,'before'),read(p,'after')))return full();
        scopes.add(localPages.get(p));continue;
      }
      if(p==='assets/css/overrides.css'){
        if(!archiveOnlyCss(read(p,'before'),read(p,'after')))return full();
        scopes.add('archive');continue;
      }
      if(p==='_layouts/default.html'){
        if(!cacheKeyOnly(read(p,'before'),read(p,'after')))return full();
        scopes.add('archive');continue;
      }
      if(p==='_layouts/archive.html'||p.startsWith('archive/')||p.startsWith('chirp/archive/')||
         ['assets/js/archive-calendar.js','assets/js/archive-year-deeplink.js',
          'assets/js/channel-chirp-archive.js'].includes(p)){scopes.add('archive');continue;}
      if(p.startsWith('search/')||p.startsWith('chirp/search/')){scopes.add('search');continue;}
      if(p.startsWith('projects/modem/')){scopes.add('modem');continue;}
      if(p==='.github/tests/goodies-directory-built.mjs'){scopes.add('goodies');continue;}
      // Changes to the browser test harness itself must exercise every
      // website scenario. Shared application code and unknown paths run both.
      if(['.github/tests/css-visual-compare.mjs','.github/tests/css-inventory.mjs'].includes(p)){
        scopes.add('full');continue;
      }
      return full();
    }
    return {website:scopes.size>0,soundborb,
      websiteScope:scopes.has('full')?'full':([...scopes].sort().join(',')||'none')};
  } catch(error) {
    console.warn('Conservative full-suite fallback:',error.message);
    return full();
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
      result = full();
    }
  } else {
    const suite = process.env.SUITE || 'website';
    if (!['website','soundborb','both'].includes(suite)) throw Error('Unknown suite');
    result = {website:suite!=='soundborb',soundborb:suite!=='website',websiteScope:suite==='soundborb'?'none':'full'};
    if (process.env.BASELINE && !result.website) throw Error('Historical baseline requires website suite');
  }
  console.log('Selected suites:',JSON.stringify(result));
  appendFileSync(process.env.GITHUB_OUTPUT,`website=${result.website}\nsoundborb=${result.soundborb}\nwebsite_scope=${result.websiteScope}\n`);
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
