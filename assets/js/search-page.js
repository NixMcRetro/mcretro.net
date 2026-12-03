window.addEventListener('DOMContentLoaded', () => {
  const root = document.getElementById('search');
  if (!root) return;
  const dates = new Map();
  const key = url => {
    const parsed = new URL(url, window.location.href);
    return parsed.pathname.replace(/index\.html$/, '').replace(/\/$/, '');
  };
  function formatDate(iso) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(iso || '')) return '';
    const date = new Date(iso + 'T00:00:00Z');
    if (!Number.isFinite(date.getTime())) return '';
    const day = date.getUTCDate();
    const suffix = day >= 11 && day <= 13 ? 'th' : ({1:'st',2:'nd',3:'rd'}[day % 10] || 'th');
    return day + suffix + ' ' + date.toLocaleDateString('en-AU', {month:'long',year:'numeric',timeZone:'UTC'});
  }
  function finishExcerpt(excerpt) {
    if (typeof excerpt !== 'string' || !excerpt.trim()) return excerpt;
    const text = excerpt.trimEnd();
    // Keep existing ellipses, including those inside a final highlight.
    if (/(?:\.{3,}|…)(?:<\/mark>)*$/i.test(text)) return text;
    return text.replace(/\.(?=(?:<\/mark>)*$)/i, '') + '...';
  }
  function addDates() {
    root.querySelectorAll('.pagefind-ui__result-inner').forEach(inner => {
      const link = inner.querySelector('.pagefind-ui__result-title > .pagefind-ui__result-link');
      if (!link) return;
      const iso = dates.get(key(link.href));
      const label = formatDate(iso);
      let date = inner.querySelector('.mcretro-search-result-date');
      if (!label) { if (date) date.remove(); return; }
      if (date && date.dateTime === iso) return;
      if (!date) {
        date = document.createElement('time');
        date.className = 'mcretro-search-result-date';
        const excerpt = inner.querySelector('.pagefind-ui__result-excerpt');
        (excerpt || link.parentElement).after(date);
      }
      date.dateTime = iso;
      date.textContent = label;
    });
  }
  new MutationObserver(addDates).observe(root, {childList:true, subtree:true});
  const ui = new PagefindUI({
    element: '#search',
    showSubResults: true,
    excerptLength: 60,
    pageSize: 10,
    showImages: false,
    processResult(result) {
      if (result.meta?.date) dates.set(key(result.meta.url || result.url), result.meta.date);
      // Keep the indexed metadata intact; omit the default UI's duplicate tag.
      const {date, ...meta} = result.meta || {};
      return {
        ...result,
        meta,
        excerpt: finishExcerpt(result.excerpt),
        ...(Array.isArray(result.sub_results) ? {
          sub_results: result.sub_results.map(sub => ({...sub, excerpt: finishExcerpt(sub.excerpt)}))
        } : {})
      };
    }
  });
  const query = new URLSearchParams(window.location.search).get('q');
  if (query) ui.triggerSearch(query);
});
