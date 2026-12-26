import test from 'node:test';
import assert from 'node:assert/strict';
import { archiveOnlyCss, selectSuites, websiteCaseSelected } from './browser-suites.mjs';

const web = {website:true,soundborb:false,websiteScope:'full'}, both = {website:true,soundborb:true,websiteScope:'full'};
const scoped = (websiteScope,soundborb=false) => ({website:websiteScope!=='none',soundborb,websiteScope});
const css = 'assets/css/overrides.css', layout = '_layouts/default.html';
const read = (before,after) => (p,side)=> (side==='before'?before:after)[p];
const old = '.site-header { color: red; }\n.archive-month-header { padding-bottom: .75rem; }\n@media screen and (max-width: 750px) { .archive-month .archive-breadcrumbs, .archive-index > .archive-breadcrumbs { margin-bottom: .5rem; } .sidebar { display: none; } }';
const next = '.site-header { color: red; }\n.archive-month-header { --archive-heading-gap: .625rem; padding-bottom: var(--archive-heading-gap); }\n@media screen and (min-width: 861px) { .archive-month-header { margin-top: -.25rem; } }\n@media screen and (max-width: 750px) { .archive-index > .archive-breadcrumbs { margin-bottom: .5rem; } .sidebar { display: none; } }';
const html = '<link rel="stylesheet" href="/assets/css/overrides.css?v=old">';
const fresh = html.replace('v=old','v=new');

test('archive-only geometry, version bump and browser assertions skip audio',()=>{
  assert.equal(archiveOnlyCss(old,next),true);
  assert.deepEqual(selectSuites([css,layout,'.github/tests/css-visual-compare.mjs'],read({[css]:old,[layout]:html},{[css]:next,[layout]:fresh})),web);
});
test('shared selectors, selector expansion, nested imports and shared layout require both',()=>{
  for (const change of [
    next.replace('color: red','color: blue'),
    next.replace('.archive-month-header { --archive','.archive-month-header, .sb-panel { --archive'),
    next.replace('.sidebar { display: none; }','.sidebar { display: block; }'),
    next+'\n@import "other.css";',
    next+'\n@supports (display: grid) { .archive-month-header { margin: 0; } }',
  ]) assert.deepEqual(selectSuites([css],read({[css]:old},{[css]:change})),both);
  assert.deepEqual(selectSuites([layout],read({[layout]:html},{[layout]:fresh+'<script src="other.js"></script>'})),both);
});
test('unknown files, shared dependencies, malformed CSS and missing blobs fail closed',()=>{
  for (const p of ['assets/js/theme.js','assets/css/style.css','_includes/header.html','_config.yml','Gemfile.lock','package-lock.json','.github/workflows/css-visual-compare.yml','.github/tests/browser-suites.mjs','unknown.txt']) {
    assert.deepEqual(selectSuites([p],()=>{throw Error('unexpected read');}),both);
  }
  assert.deepEqual(selectSuites([css],read({[css]:old},{[css]:'.archive-month-header {'})),both);
  assert.deepEqual(selectSuites([css],()=>{throw Error('deleted file');}),both);
  assert.deepEqual(selectSuites([],()=>{}),both);
});
test('audio-only and mixed changes preserve audio validation',()=>{
  assert.deepEqual(selectSuites(['projects/goatpad/index.html'],()=>{}),scoped('none',true));
  assert.deepEqual(selectSuites(['.github/tests/soundborb-integrity.json'],()=>{}),scoped('none',true));
  assert.deepEqual(selectSuites(['chirp/archive/2018/02/index.html','chirp/soundborb/clips.json'],()=>{}),scoped('archive',true));
  assert.deepEqual(selectSuites(['_layouts/archive.html','assets/js/archive-calendar.js'],()=>{}),scoped('archive'));
});

test('page-local text and links run only their existing responsive scenarios',()=>{
  const before='---\nlayout: default\ntitle: Goodies\n---\nOld text';
  const after=before.replace('Old text','New text [project](/projects/su-1/)');
  const files={'goodies.md':before,'about.md':before,'channels.md':before,'chirp/about/index.md':before};
  const revised=Object.fromEntries(Object.keys(files).map(p=>[p,after]));
  for(const [p,scope] of [['goodies.md','goodies'],['about.md','about'],['channels.md','channels'],['chirp/about/index.md','bird-about']])
    assert.deepEqual(selectSuites([p],read(files,revised)),scoped(scope));
  assert.deepEqual(selectSuites(['goodies.md','channels.md'],read(files,revised)),scoped('channels,goodies'));
  assert.deepEqual(selectSuites(['goodies.md','.github/tests/goodies-directory-built.mjs'],read(files,revised)),scoped('goodies'));
  assert.deepEqual(selectSuites(['goodies.md','projects/sb-1/index.html'],read(files,revised)),scoped('goodies',true));
  for(const unsafe of [after.replace('layout: default','layout: post'),after+'<script src="/test.js"></script>',after+'{% include unknown.html %}','No front matter'])
    assert.deepEqual(selectSuites(['goodies.md'],read(files,{'goodies.md':unsafe})),both);
  assert.deepEqual(selectSuites(['goodies.md','_includes/header.html'],read(files,revised)),both);
});
test('narrow scopes preserve affected checks and exclude unrelated scenarios',()=>{
  assert.equal(websiteCaseSelected('light-goodies-open','goodies'),true);
  assert.equal(websiteCaseSelected('dark-goodies-open','goodies'),true);
  assert.equal(websiteCaseSelected('bird-home','goodies'),false);
  assert.equal(websiteCaseSelected('dark-channels-open','channels,goodies'),true);
  assert.equal(websiteCaseSelected('dark-goodies-open','channels,goodies'),true);
  assert.equal(websiteCaseSelected('light-month','archive'),true);
  assert.equal(websiteCaseSelected('bird-month','archive'),true);
  assert.equal(websiteCaseSelected('bird-search','search'),true);
  assert.equal(websiteCaseSelected('dark-dialup-connected','modem'),true);
  assert.equal(websiteCaseSelected('dark-recipe','modem'),false);
  assert.equal(websiteCaseSelected('dark-recipe','full'),true);
  assert.equal(websiteCaseSelected('dark-recipe','none'),false);
  assert.throws(()=>websiteCaseSelected('dark-recipe','unknown'),/Unknown website scope/);
  assert.deepEqual(selectSuites(['projects/modem/index.html'],()=>{}),scoped('modem'));
  assert.deepEqual(selectSuites(['search/index.md'],()=>{}),scoped('search'));
  assert.deepEqual(selectSuites(['projects/sb-1/index.html'],()=>{}),scoped('none',true));
  assert.deepEqual(selectSuites([css],read({[css]:old},{[css]:next})),scoped('archive'));
});
