import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const code = readFileSync(new URL('../../assets/js/channel-chirp-random.js', import.meta.url), 'utf8');
const sample = Array.from({length: 10}, (_, i) => ({
  url: '/chirp-post-' + i + '/',
  title: 'Bird adventure ' + i,
  date: '2018-01-' + String(i + 1).padStart(2, '0'),
  date_label: '1st January 2018'
}));

function setup({theme='bird', fail=false, current='/chirp-post-0/', randomValue=null, withRandomLink=false, randomDestination=false, withSidebar=true}={}) {
  const children = [];
  const listeners = {};
  let mutation;
  let fetches = 0;
  const redirects = [];
  const replacements = [];
  const randomLinks = Array.from({length: withRandomLink ? 2 : 0}, (_, index) => ({
    setAttribute() {}, removeAttribute() {},
    addEventListener(type, listener) {
      listeners[index === 0 ? 'random:' + type : 'random:' + index + ':' + type] = listener;
    }
  }));
  const list = {replaceChildren(fragment) {
    children.splice(0, children.length, ...fragment.children);
  }};
  const button = {
    disabled: true,
    addEventListener(type, listener) { listeners[type] = listener; }
  };
  const root = {theme, getAttribute(name) {
    assert.equal(name, 'data-theme');
    return this.theme;
  }};
  const document = {
    documentElement: root,
    querySelector(selector) {
      if (selector === '[data-chirp-random-posts]') return withSidebar ? list : null;
      if (selector === '[data-chirp-random-shuffle]') return withSidebar ? button : null;
      if (selector === '[data-chirp-random-destination]') return randomDestination ? {} : null;
      return null;
    },
    querySelectorAll(selector) {
      assert.equal(selector, '[data-chirp-random-link]');
      return randomLinks;
    },
    createElement(tag) {
      const element = { tag, children: [], appendChild(child) {this.children.push(child);} };
      return element;
    },
    createDocumentFragment() {
      return {children: [], appendChild(child) {this.children.push(child);}};
    }
  };
  const fakeFetch = async () => {
    fetches++;
    if (fail) throw Error('Offline');
    return {ok: true, json: async () => sample};
  };
  class Observer {
    constructor(cb) {mutation = cb;}
    observe(node, options) {
      assert.equal(node, root);
      assert.deepEqual(Array.from(options.attributeFilter), ['data-theme']);
    }
  }
  runInNewContext(code, {
    document, fetch: fakeFetch, MutationObserver: Observer,
    window: {location: {
      pathname: current,
      assign(url) { redirects.push(url); },
      replace(url) { replacements.push(url); }
    }},
    ...(randomValue === null ? {} : {Math: {min: Math.min, floor: Math.floor, random: () => randomValue}})
  });
  return {
    button, list, children, root, listeners, redirects, replacements,
    fetchCount:()=>fetches,
    changeTheme(next) { root.theme = next; mutation(); }
  };
}
const flush = async () => { await new Promise(resolve => setImmediate(resolve)); };

test('Bird mode selects four distinct released posts, excluding the current page', async () => {
  const app = setup();
  await flush();
  assert.equal(app.fetchCount(), 1);
  assert.equal(app.button.disabled, false);
  assert.equal(app.children.length, 4);
  const urls = app.children.map(item => item.children[0].href);
  assert.equal(new Set(urls).size, 4);
  assert.ok(urls.every(url => sample.some(x => x.url === url) && url !== '/chirp-post-0/'));
  assert.ok(app.children.every(item => item.children[1].textContent.includes('January')));
  app.listeners.click();
  assert.equal(app.children.length, 4);
  assert.equal(new Set(app.children.map(item => item.children[0].href)).size, 4);
  assert.equal(app.fetchCount(), 1, 'Shuffle reuses cached list');
});

test('Random Posts keep random selection but display the four results newest-first', async () => {
  const app = setup({randomValue: 0});
  const dates = new Map(sample.map(post => [post.url, post.date]));
  const visibleDates = () => app.children.map(item => dates.get(item.children[0].href));
  const newestFirst = arr => arr.slice().sort().reverse();
  await flush();
  assert.deepEqual(visibleDates(), newestFirst(visibleDates()));
  const before = app.children.map(item => item.children[0].href);
  app.listeners.click();
  assert.deepEqual(visibleDates(), newestFirst(visibleDates()));
  assert.notDeepEqual(app.children.map(item => item.children[0].href).slice().sort(),
    before.slice().sort(), 'shuffle must still change the random selection');
});

test('Light and Dark never fetch Bird-only data until Bird is activated', async () => {
  const app = setup({theme:'light'});
  await flush();
  assert.equal(app.fetchCount(), 0);
  app.changeTheme('dark');
  await flush();
  assert.equal(app.fetchCount(), 0);
  app.changeTheme('bird');
  await flush();
  assert.equal(app.fetchCount(), 1);
  assert.equal(app.children.length, 4);
  app.changeTheme('light');
  app.changeTheme('bird');
  await flush();
  assert.equal(app.fetchCount(), 1, 'Returning to Bird does not refetch');
});

test('Failed fetch preserves progressive-enhancement fallback and disables Shuffle', async () => {
  const app = setup({fail:true});
  await flush();
  assert.equal(app.fetchCount(), 1);
  assert.equal(app.button.disabled, true);
  assert.equal(app.children.length, 0, 'Fallback DOM was never replaced');
});

test('Randomise changes the four displayed posts even when the random draw repeats them', async () => {
  const app = setup({randomValue: 0});
  await flush();
  const before = app.children.map(item => item.children[0].href).sort();
  assert.equal(before.length, 4);
  app.listeners.click();
  const after = app.children.map(item => item.children[0].href).sort();
  assert.notDeepEqual(after, before, 'a different article should appear when alternatives exist');
  assert.equal(new Set(after).size, 4);
  assert.equal(app.fetchCount(), 1, 'reuses the same released-only catalogue');
});

test('Homepage random post link chooses a released conure URL, excluding the current article', async () => {
  const app = setup({withRandomLink:true, randomValue:0});
  await flush();
  let prevented = false;
  await app.listeners['random:click']({preventDefault() { prevented = true; }});
  assert.ok(prevented);
  assert.deepEqual(app.redirects, ['/chirp-post-1/']);
  assert.equal(app.fetchCount(), 1, 'random link reuses the sidebar catalogue');
});

test('Homepage random post link falls back to Adventures when the catalogue fails', async () => {
  const app = setup({withRandomLink:true, fail:true});
  await flush();
  await app.listeners['random:click']({preventDefault() {}});
  assert.deepEqual(app.redirects, ['/chirp/adventures/']);
});


test('Bird navbar and Nest Random links reuse one released-only catalogue', async () => {
  const app = setup({withRandomLink:true, randomValue:0});
  await flush();
  assert.ok(app.listeners['random:click'], 'Nest link is wired');
  assert.ok(app.listeners['random:1:click'], 'navbar Random is wired');
  await app.listeners['random:click']({preventDefault() {}});
  await app.listeners['random:1:click']({preventDefault() {}});
  assert.deepEqual(app.redirects, ['/chirp-post-1/', '/chirp-post-1/']);
  assert.equal(app.fetchCount(), 1, 'both Random links share the Bird catalogue');
});

test('Bird Random links fall back to Adventures on a failed catalogue request', async () => {
  const app = setup({withRandomLink:true, fail:true});
  await flush();
  await app.listeners['random:click']({preventDefault() {}});
  await app.listeners['random:1:click']({preventDefault() {}});
  assert.deepEqual(app.redirects, ['/chirp/adventures/', '/chirp/adventures/']);
});

test('Random links work without sidebar widgets', async () => {
  const app = setup({withRandomLink:true, withSidebar:false, randomValue:0});
  await flush();
  await app.listeners['random:click']({preventDefault() {}});
  assert.deepEqual(app.redirects, ['/chirp-post-1/']);
  assert.equal(app.fetchCount(), 1);
});

test('The native /chirp/random/ route picks an article on page load', async () => {
  const app = setup({current:'/chirp/random/', randomDestination:true, randomValue:0});
  await flush();
  assert.deepEqual(app.replacements, ['/chirp-post-0/']);
  assert.deepEqual(app.redirects, [], 'automatic navigation replaces random intermediary');
  assert.equal(app.fetchCount(), 1);
});

test('The native /chirp/random/ route preserves its manual fallback when offline', async () => {
  const app = setup({current:'/chirp/random/', randomDestination:true, fail:true});
  await flush();
  assert.deepEqual(app.replacements, []);
  assert.deepEqual(app.redirects, []);
  assert.equal(app.fetchCount(), 1);
});

test('Modified clicks use the native Random URL for a new tab', async () => {
  const app = setup({withRandomLink:true, randomValue:0});
  await flush();
  let cancelled = false;
  await app.listeners['random:click']({
    metaKey:true,
    preventDefault() { cancelled = true; }
  });
  assert.equal(cancelled, false);
  assert.deepEqual(app.redirects, []);
});
