import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const code = readFileSync(new URL('../../assets/js/sidebar-search.js', import.meta.url), 'utf8');

test('both sidebar searches default to search when blank, preserving entered queries', () => {
  const forms = ['/search/', '/chirp/search/'].map(action => {
    const input = {value: ''};
    return {
      input, action,
      querySelector(selector) { assert.equal(selector, 'input[name="q"]'); return input; },
      addEventListener(event, handler) { assert.equal(event, 'submit'); this.submit = handler; }
    };
  });
  runInNewContext(code, {document: {
    querySelectorAll(selector) { assert.equal(selector, '.sidebar .inline-search-form'); return forms; }
  }});
  for (const form of forms) {
    for (const [before, after] of [['', 'search'], ['  ', 'search'], ['Pudge', 'Pudge'], ['Sega Mega Drive', 'Sega Mega Drive']]) {
      form.input.value = before;
      form.submit();
      assert.equal(form.input.value, after);
      const url = new URL(form.action, 'https://mcretro.net');
      url.searchParams.set('q', form.input.value);
      assert.equal(url.pathname, form.action);
      assert.equal(url.searchParams.get('q'), after);
    }
  }
});
