/* Preserve normal GET searches; blank sidebar submissions use the default query. */
(() => {
  'use strict';
  for (const form of document.querySelectorAll('.sidebar .inline-search-form')) {
    form.addEventListener('submit', () => {
      const input = form.querySelector('input[name="q"]');
      if (input && !input.value.trim()) input.value = 'search';
    });
  }
})();
