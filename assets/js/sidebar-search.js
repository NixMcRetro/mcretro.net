/* Preserve normal GET searches; blank sidebar submissions open the search page directly. */
(() => {
  'use strict';
  for (const form of document.querySelectorAll('.sidebar .inline-search-form')) {
    form.addEventListener('submit', event => {
      const input = form.querySelector('input[name="q"]');
      if (input && !input.value.trim()) {
        event.preventDefault();
        window.location.assign(form.action);
      }
    });
  }
})();
