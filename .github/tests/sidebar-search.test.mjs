import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const code = readFileSync(new URL('../../assets/js/sidebar-search.js', import.meta.url), 'utf8');

test('blank sidebar searches open the bare search URL, preserving entered queries', () => {
  const forms = ['/search/', '/chirp/search/'].map(action => {
    const input = {value: ''};
    return {
      input, action,
      querySelector(selector) { assert.equal(selector, 'input[name="q"]'); return input; },
      addEventListener(event, handler) { assert.equal(event, 'submit'); this.submit = handler; }
    };
  });
  const navigations = [];
  runInNewContext(code, {window: {location: {assign(url) { navigations.push(url); }}}, document: {
    querySelectorAll(selector) { assert.equal(selector, '.sidebar .inline-search-form'); return forms; }
  }});
  for (const form of forms) {
    for (const value of ['', '  ', 'Pudge', 'Sega Mega Drive', 'search']) {
      form.input.value = value;
      let prevented = false;
      navigations.length = 0;
      form.submit({preventDefault() { prevented = true; }});
      assert.equal(form.input.value, value);
      if (!value.trim()) {
        assert.equal(prevented, true);
        assert.deepEqual(navigations, [form.action]);
      } else {
        assert.equal(prevented, false);
        assert.deepEqual(navigations, []);
      }
    }
  }
});
