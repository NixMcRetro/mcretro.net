import test from 'node:test';
import assert from 'node:assert/strict';
import { archiveOnlyCss, selectSuites } from './browser-suites.mjs';

const web = {website:true,soundborb:false}, both = {website:true,soundborb:true};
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
  assert.deepEqual(selectSuites(['homepages/goatpad/index.html'],()=>{}),{website:false,soundborb:true});
  assert.deepEqual(selectSuites(['.github/tests/soundborb-integrity.json'],()=>{}),{website:false,soundborb:true});
  assert.deepEqual(selectSuites(['chirp/archive/2018/02/index.html','chirp/soundborb/clips.json'],()=>{}),both);
  assert.deepEqual(selectSuites(['_layouts/archive.html','assets/js/archive-calendar.js'],()=>{}),web);
});
