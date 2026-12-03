import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const start = require('../../assets/js/channel-chirp-filter.js');

function fixture(query, count = 12) {
  const node = (tag = '') => ({
    tag, children: [], events: {}, hidden: false, disabled: false, value: '',
    append(...items) { this.children.push(...items); },
    replaceChildren(...items) { this.children = items; },
    addEventListener(type, fn) { this.events[type] = fn; },
    focus() { this.focused = true; }
  });
  const ids = Object.fromEntries(['nest-search-input','nest-archive-list','nest-search-status','nest-no-results','nest-search-clear','nest-search-more'].map(id => [id,node()]));
  const doc = {
    getElementById: id => ids[id],
    createElement(tag) {
      if (tag === 'template') return {
        content: {childNodes: []},
        set innerHTML(value) {
          assert.equal(value,'<mark>bird</mark>...');
          this.content.childNodes = [{nodeType:1,tagName:'MARK',textContent:'bird'},{nodeType:3,textContent:'...'}];
        }
      };
      return node(tag);
    },
    createTextNode: text => ({textContent:text})
  };
  const calls = [];
  const pagefind = {async search(term, options) {
    calls.push({term, options});
    return {results: Array.from({length:count}, (_, i) => ({async data() {
      return {url:'/bird-'+i+'/',meta:{title:'Bird '+i,date:'2019-03-20'},filters:{chirp:['released']},excerpt:'<mark>bird</mark>'};
    }}))};
  }};
  const ready = start(Promise.resolve(pagefind), doc, {search:query,href:'https://mcretro.net/chirp/search/'+query});
  return {ids,calls,ready};
}
test('queries the shared index with a mandatory released-only filter, renders excerpts and dates, pages results', async () => {
  const {ids,calls,ready} = fixture('?q=bird');
  await ready;
  assert.deepEqual(calls,[{term:'bird',options:{filters:{chirp:'released'}}}]);
  const root=ids['nest-archive-list'];
  assert.equal(root.children.length,10);
  assert.equal(root.children[0].children[0].children[0].href,'/bird-0/');
  assert.equal(root.children[0].children[1].children[0].textContent,'20th March 2019');
  assert.equal(root.children[0].children[2].children[0].tag,'mark');
  assert.equal(root.children[0].children[2].children[1].textContent,'...');
  assert.equal(ids['nest-search-status'].textContent,'12 adventures found');
  ids['nest-search-more'].events.click();
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(root.children.length,12);
  assert.equal(ids['nest-search-more'].hidden,true);
});
test('blank searches browse newest first; zero results display the empty state', async () => {
  const {ids,calls,ready}=fixture('',0);
  await ready;
  assert.deepEqual(calls,[{term:null,options:{filters:{chirp:'released'},sort:{date:'desc'}}}]);
  assert.equal(ids['nest-no-results'].hidden,false);
  assert.equal(ids['nest-search-clear'].hidden,true);
});
