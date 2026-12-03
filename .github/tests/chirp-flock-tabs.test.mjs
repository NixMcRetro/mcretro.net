import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const code = readFileSync(new URL('../../assets/js/chirp-flock-tabs.js', import.meta.url), 'utf8');
const names = ['pudge', 'tillie', 'chip', 'diet'];

function setup(hash = '') {
  const panels = Object.fromEntries(names.map(name => [name, {hidden: true}]));
  const help = {hidden: false};
  const handlers = {};
  let focused = null;
  const tabs = names.map(name => ({
    dataset: {flockTab: name},
    attrs: {'aria-controls': name, 'aria-selected': 'false'},
    getAttribute(key) { return this.attrs[key]; },
    setAttribute(key, value) { this.attrs[key] = value; },
    closest() { return this; },
    focus() { focused = name; }
  }));
  const container = {
    querySelectorAll() { return tabs; },
    contains(tab) { return tabs.includes(tab); },
    addEventListener(type, listener) { handlers[type] = listener; }
  };
  const window = {
    location: new URL('https://mcretro.net/chirp/about/?test=1' + hash),
    history: {replaceState(_state, _title, url) { window.location = new URL(url); }},
    addEventListener(type, listener) { handlers[type] = listener; }
  };
  runInNewContext(code, {URL, window, document: {
    getElementById(id) {
      if (id === 'chirp-flock-tabs') return container;
      if (id === 'chirp-flock-help') return help;
      return panels[id];
    }
  }});
  const tabFor = name => tabs[names.indexOf(name)];
  return {
    click(name) { handlers.click({target: tabFor(name)}); },
    key(name, key) { handlers.keydown({target: tabFor(name), key, preventDefault() {}}); },
    hashChange(hash) { window.location.hash = hash; handlers.hashchange(); },
    assertState(selected, idle = 'pudge') {
      for (const tab of tabs) {
        const name = tab.dataset.flockTab;
        assert.equal(panels[name].hidden, name !== selected, name + ' visibility');
        assert.equal(tab.getAttribute('aria-selected'), String(name === selected));
        assert.equal(tab.tabIndex, name === (selected || idle) ? 0 : -1);
      }
      assert.equal(help.hidden, Boolean(selected));
    },
    get hash() { return window.location.hash; },
    get search() { return window.location.search; },
    get focused() { return focused; }
  };
}

test('each name opens, closes on a second click and reopens on a third', () => {
  for (const name of names) {
    const app = setup();
    app.assertState(null);
    app.click(name);
    app.assertState(name);
    assert.equal(app.hash, '#' + name);
    app.click(name);
    app.assertState(null, name);
    assert.equal(app.hash, '');
    assert.equal(app.search, '?test=1');
    app.click(name);
    app.assertState(name);
    assert.equal(app.hash, '#' + name);
  }
});

test('deep links open profiles and switching keeps only one open', () => {
  const app = setup('#pudge');
  app.assertState('pudge');
  app.click('pudge');
  app.assertState(null);
  app.click('tillie');
  app.click('chip');
  app.assertState('chip');
  app.hashChange('#diet');
  app.assertState('diet');
  app.hashChange('');
  app.assertState(null);
});

test('keyboard arrows, Home, End and Escape retain existing behaviour', () => {
  const app = setup('#pudge');
  app.key('pudge', 'ArrowRight');
  app.assertState('tillie');
  assert.equal(app.focused, 'tillie');
  app.key('tillie', 'End');
  app.assertState('diet');
  app.key('diet', 'Home');
  app.assertState('pudge');
  app.key('pudge', 'Escape');
  app.assertState(null);
  assert.equal(app.hash, '');
  assert.equal(app.focused, 'pudge');
});
