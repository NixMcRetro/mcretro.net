import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const read = file => readFileSync(new URL('../../' + file, import.meta.url), 'utf8');
const layout = read('_layouts/default.html');
const searchHTML = read('search/index.html');
const navJS = read('assets/js/mobile-navigation.js');
const searchJS = read('assets/js/search-page.js');

function element() {
  const handlers = {};
  const attrs = {};
  const classes = new Set();
  const el = {
    addEventListener(type, fn) { handlers[type] = fn; },
    fire(type, event = {}) { handlers[type]?.(event); },
    setAttribute(key, value) { attrs[key] = String(value); },
    getAttribute(key) { return attrs[key] ?? null; },
    classList: {
      toggle(name, on) { if (on) classes.add(name); else classes.delete(name); },
      remove(name) { classes.delete(name); },
      contains(name) { return classes.has(name); }
    },
    contains(target) { return target === el; },
    focus() { el.focused = true; }
  };
  return el;
}

test('HTML loads the new scripts without changing random-post wiring', () => {
  assert.ok(layout.includes("'/assets/js/mobile-navigation.js' | relative_url"));
  assert.ok(layout.includes("'/assets/js/random-post.js' | relative_url"));
  assert.ok(!layout.includes('random-post-urls.html'));
  assert.ok(!layout.includes("document.querySelector('.nav-toggle')"));
  assert.ok(searchHTML.includes('<script src="/assets/js/search-page.js?v=20261203-search-polish"></script>'));
  assert.ok(searchHTML.indexOf('/pagefind/pagefind-ui.js') < searchHTML.indexOf('/assets/js/search-page.js'));
  assert.ok(!searchHTML.includes('new PagefindUI('));
});

test('navigation retains toggle, outside-click, Escape and focus behaviour', () => {
  const toggle = element(), nav = element(), doc = element();
  doc.querySelector = selector => selector === '.nav-toggle' ? toggle : selector === '[data-nav]' ? nav : null;
  runInNewContext(navJS, { document: doc });
  let stopped = false;
  toggle.fire('click', { stopPropagation() { stopped = true; } });
  assert.equal(stopped, true);
  assert.equal(nav.getAttribute('data-nav'), 'open');
  assert.equal(toggle.getAttribute('aria-expanded'), 'true');
  doc.fire('click', { target: {} });
  assert.equal(nav.getAttribute('data-nav'), '');
  toggle.fire('click', { stopPropagation() {} });
  doc.fire('keydown', { key: 'Escape' });
  assert.equal(nav.getAttribute('data-nav'), '');
  assert.equal(toggle.getAttribute('aria-expanded'), 'false');
  assert.equal(toggle.focused, true);
});

test('navigation script ignores pages lacking navigation', () => {
  const doc = element();
  doc.querySelector = () => null;
  assert.doesNotThrow(() => runInNewContext(navJS, { document: doc }));
});

function searchFixture(query) {
  const win = element(), root = {};
  win.location = {search:query, href:'https://mcretro.net/search/'+query};
  let config, triggered, observer, rendered;
  const link = {href:'https://mcretro.net/bird/',parentElement:{after(node){rendered=node;}}};
  const excerpt = {after(node){rendered=node;}};
  const inner = {querySelector(selector) {
    if (selector.includes('result-link')) return link;
    if (selector.includes('result-excerpt')) return excerpt;
    return rendered;
  }};
  root.querySelectorAll = () => [inner];
  runInNewContext(searchJS, {
    window: win,
    document: {getElementById:()=>root,createElement:()=>({})},
    URL, URLSearchParams,
    MutationObserver: class {constructor(fn){observer=fn;} observe(){}},
    PagefindUI: class {constructor(arg){config=arg;} triggerSearch(q){triggered=q;}}
  });
  win.fire('DOMContentLoaded');
  return {config,triggered,observer,date:()=>rendered};
}
test('AltaVista applies URL query, retains global scope and renders article dates', () => {
  const {config,triggered,observer,date}=searchFixture('?q=potato');
  assert.equal(config.element,'#search');
  assert.equal(config.showSubResults,true);
  assert.equal(config.excerptLength,60);
  assert.equal(config.pageSize,10);
  assert.equal(config.showImages,false);
  assert.equal(config.filters,undefined);
  assert.equal(triggered,'potato');
  const result={url:'/bird/',meta:{date:'2019-03-20'}};
  const display = config.processResult(result);
  assert.equal(display.meta.date,undefined,'no duplicate date metadata tag');
  assert.equal(result.meta.date,'2019-03-20','indexed metadata stays intact');
  observer();
  assert.equal(date().dateTime,'2019-03-20');
  assert.equal(date().textContent,'20th March 2019');
  observer();
  assert.equal(date().textContent,'20th March 2019');
});
test('search without a query leaves the input unchanged', () => {
  assert.equal(searchFixture('').triggered,undefined);
});

test('search excerpts gain one trailing ellipsis without losing highlights', () => {
  const {config}=searchFixture('');
  const result=config.processResult({meta:{},excerpt:'A <mark>bird</mark>.',sub_results:[{excerpt:'Already done...'},{excerpt:'More <mark>birds</mark>'},{excerpt:''}]});
  assert.equal(result.excerpt,'A <mark>bird</mark>...');
  assert.equal(result.sub_results[0].excerpt,'Already done...');
  assert.equal(result.sub_results[1].excerpt,'More <mark>birds</mark>...');
  assert.equal(result.sub_results[2].excerpt,'');
});
