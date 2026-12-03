/* Find-a-Squawk uses the same Pagefind index as AltaVista, always scoped
 * to the released Channel Chirp articles. Keep the existing Bird controls. */
(function () {
  'use strict';
  function startChirpSearch(pagefindPromise, doc, location, schedule = setTimeout, cancel = clearTimeout) {
    const field = doc.getElementById('nest-search-input');
    const root = doc.getElementById('nest-archive-list');
    const status = doc.getElementById('nest-search-status');
    const empty = doc.getElementById('nest-no-results');
    const clear = doc.getElementById('nest-search-clear');
    const more = doc.getElementById('nest-search-more');
    if (!field || !root || !status || !empty || !clear || !more) return;
    const pageSize = 10;
    let revision = 0, timer, results = [], shown = 0;
    const element = (tag, cls, text) => {
      const node = doc.createElement(tag);
      if (cls) node.className = cls;
      if (text !== undefined) node.textContent = text;
      return node;
    };
    function formatDate(iso) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(iso || '')) return '';
      const date = new Date(iso + 'T00:00:00Z');
      if (!Number.isFinite(date.getTime())) return '';
      const day = date.getUTCDate();
      const suffix = day >= 11 && day <= 13 ? 'th' : ({1:'st',2:'nd',3:'rd'}[day % 10] || 'th');
      return day + suffix + ' ' + date.toLocaleDateString('en-AU', {month:'long',year:'numeric',timeZone:'UTC'});
    }
    // Pagefind supplies escaped text plus <mark> tags. Rebuild only text
    // and mark nodes from an inert template; never insert other HTML.
    function finishExcerpt(excerpt) {
      if (typeof excerpt !== 'string' || !excerpt.trim()) return excerpt;
      const text = excerpt.trimEnd();
      // Keep existing ellipses, including those inside a final highlight.
      if (/(?:\.{3,}|…)(?:<\/mark>)*$/i.test(text)) return text;
      return text.replace(/\.(?=(?:<\/mark>)*$)/i, '') + '...';
    }
    function appendExcerpt(target, excerpt) {
      const template = doc.createElement('template');
      template.innerHTML = finishExcerpt(excerpt) || '';
      for (const node of template.content.childNodes) {
        if (node.nodeType === 1 && node.tagName === 'MARK') {
          target.append(element('mark', '', node.textContent));
        } else {
          target.append(doc.createTextNode(node.textContent || ''));
        }
      }
    }
    function card(data) {
      if (!data.filters?.chirp?.includes('released')) throw Error('Unreleased result');
      const url = new URL(data.meta?.url || data.url, location.href);
      if (url.origin !== new URL(location.href).origin) throw Error('Unexpected result URL');
      const article = element('article', 'chirp-search-result');
      const title = element('h2', 'chirp-search-result-title');
      const link = element('a', '', data.meta?.title || url.pathname);
      link.href = url.pathname + url.search + url.hash;
      title.append(link);
      const excerpt = element('p', 'chirp-search-result-excerpt');
      appendExcerpt(excerpt, data.excerpt);
      article.append(title);
      const iso = data.meta?.date, label = formatDate(iso);
      if (label) {
        const date = element('p', 'chirp-search-result-date');
        const time = element('time', '', label);
        time.dateTime = iso;
        date.append(time);
        article.append(date);
      }
      article.append(excerpt);
      return article;
    }
    function fail(id) {
      if (id !== revision) return;
      root.replaceChildren();
      more.disabled = false;
      status.textContent = 'Search unavailable. Please try again.';
      more.hidden = true;
      empty.hidden = true;
    }
    async function nextPage(id) {
      more.disabled = true;
      try {
        const batch = await Promise.all(results.slice(shown, shown + pageSize).map(r => r.data()));
        if (id !== revision) return;
        root.append(...batch.map(card));
        shown += batch.length;
        more.hidden = shown >= results.length;
      } catch (_) { fail(id); }
      finally { if (id === revision) more.disabled = false; }
    }
    async function search(id, query) {
      try {
        const pagefind = await pagefindPromise;
        if (id !== revision) return;
        const options = {filters: {chirp: 'released'}};
        if (!query) options.sort = {date: 'desc'};
        const response = await pagefind.search(query || null, options);
        if (id !== revision) return;
        results = response.results;
        shown = 0;
        status.textContent = results.length + (results.length === 1 ? ' adventure' : ' adventures') + (query ? ' found' : '');
        empty.hidden = results.length !== 0;
        await nextPage(id);
      } catch (_) { fail(id); }
    }
    function refresh(delay = 0) {
      const id = ++revision;
      const query = field.value.trim();
      cancel(timer);
      clear.hidden = !field.value;
      root.replaceChildren();
      empty.hidden = true;
      more.hidden = true;
      status.textContent = 'Searching adventures…';
      if (delay) timer = schedule(() => search(id, query), delay);
      else return search(id, query);
    }
    field.value = new URLSearchParams(location.search).get('q') || '';
    field.addEventListener('input', () => refresh(200));
    clear.addEventListener('click', () => { field.value = ''; field.focus(); refresh(); });
    more.addEventListener('click', () => { if (!more.disabled) nextPage(revision); });
    return refresh();
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = startChirpSearch;
  else if (typeof document !== 'undefined') {
    const load = import('/pagefind/pagefind.js').then(async pagefind => {
      await pagefind.options({excerptLength: 60});
      return pagefind;
    });
    startChirpSearch(load, document, window.location);
  }
}());
