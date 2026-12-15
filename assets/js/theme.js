/* Light, Dark and Bird. Bird is a released-post filter, not merely a palette. */
(function () {
  'use strict';
  var key = 'mcretro-theme';
  var standardKey = 'mcretro-last-standard-theme';
  var media = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : { matches: false };
  var sessionChoice = null;
  var sessionStandardChoice = null;
  var themes = ['light', 'dark', 'bird'];
  var actionLabels = { light: 'Switch to Dark Mode', dark: 'Visit Channel Chirp', bird: 'Switch to Light Mode' };
  var colours = { light: '#FFF8DC', dark: '#191D27', bird: '#424242' };
  var root = document.documentElement;
  var landing = root.getAttribute('data-chirp-landing') === 'true';
  var conureArticle = root.getAttribute('data-chirp-article') === 'true';
  var unrelatedPosts = root.getAttribute('data-chirp-unrelated') === 'true';

  // Carry the visible experience when following a link: Light/Dark from
  // ordinary McRetro pages, Bird from Channel Chirp. A saved preference alone
  // is not enough to identify the origin of an article navigation.
  // The intent is one-shot, bound to the destination, and tab-local.
  var navigationThemeKey = 'mcretro-next-article-theme';
  function consumeNavigationTheme() {
    var raw = null;
    try {
      raw = window.sessionStorage.getItem(navigationThemeKey);
      window.sessionStorage.removeItem(navigationThemeKey);
    } catch (error) { return null; }
    if (!raw) return null;
    try {
      var intent = JSON.parse(raw);
      var age = Date.now() - intent.at;
      if (intent.path === window.location.pathname &&
          themes.indexOf(intent.theme) !== -1 &&
          Number.isFinite(age) && age >= 0 && age <= 60000) return intent.theme;
    } catch (error) { /* Ignore malformed or expired navigation state. */ }
    return null;
  }
  // Browser history keeps an article's chosen view through reload and
  // back/forward, without changing its URL or modifying global preferences.
  var historyThemeKey = 'mcretro-conure-standard-view';
  function readHistoryStandardTheme() {
    if (!conureArticle) return null;
    try {
      var entry = window.history.state && window.history.state[historyThemeKey];
      if (entry && entry.path === window.location.pathname &&
          (entry.theme === 'light' || entry.theme === 'dark')) return entry.theme;
    } catch (error) { /* History state may be unavailable. */ }
    return null;
  }
  function writeHistoryStandardTheme(theme) {
    if (!conureArticle) return;
    try {
      var state = window.history.state;
      if (state !== null && typeof state !== 'object') return;
      var next = Object.assign({}, state || {});
      if (theme === 'light' || theme === 'dark') {
        next[historyThemeKey] = {path: window.location.pathname, theme: theme};
      } else {
        delete next[historyThemeKey];
      }
      window.history.replaceState(next, '');
    } catch (error) { /* The current page still works without history state. */ }
  }
  var incomingNavigationTheme = consumeNavigationTheme();
  if (conureArticle) {
    if (incomingNavigationTheme) {
      // An explicit Bird arrival must also clear any older Light/Dark
      // history override for this browser entry.
      writeHistoryStandardTheme(incomingNavigationTheme);
    } else {
      incomingNavigationTheme = readHistoryStandardTheme();
    }
  }

  function captureStandardNavigation(event) {
    if (event.defaultPrevented || event.metaKey || event.ctrlKey ||
        event.shiftKey || event.altKey ||
        (typeof event.button === 'number' && event.button !== 0)) return;
    var theme = root.getAttribute('data-theme');
    if (theme !== 'light' && theme !== 'dark' &&
        !(theme === 'bird' && (landing || conureArticle))) return;
    var anchor = event.target && event.target.closest && event.target.closest('a[href]');
    if (!anchor || anchor.hasAttribute('download') ||
        anchor.hasAttribute('data-chirp-view-post') || anchor.hasAttribute('data-theme-exit') ||
        (anchor.target && anchor.target !== '_self')) return;
    try {
      var destination = new URL(anchor.href, window.location.href);
      if (destination.origin !== window.location.origin ||
          destination.pathname === window.location.pathname) return;
      if (theme !== 'bird' && isChirpDestination(destination.pathname)) rememberBirdReturn();
      window.sessionStorage.setItem(navigationThemeKey, JSON.stringify({
        path: destination.pathname, theme: theme, at: Date.now()
      }));
    } catch (error) { /* Navigation remains functional if storage is blocked. */ }
  }

  // SoundBorb is a project URL with the same Channel Chirp theme behaviour.
  function isChirpDestination(path) {
    return /^\/chirp(?:\/|$)/.test(path) || /^\/projects\/sb-1(?:\/index\.html|\/)?$/.test(path);
  }

  // Keep the exact McRetro URL throughout a Bird visit in this browser tab.
  // Bird pagination, archives and shared articles cannot overwrite it.
  // A normal McRetro arrival or an explicit return ends the visit.
  var birdReturnKey = 'mcretro-bird-return-url';
  var chirpResumeKey = 'mcretro-chirp-resume-url';

  // A remembered route is data, never an executable URL. Validate both
  // before restoring a ticket and immediately before the navigation sink.
  function localDestination(value) {
    if (typeof value !== 'string' || !/^\/(?![\/\\])/.test(value) ||
        /[\u0000-\u001f\u007f\\]/.test(value)) return null;
    try {
      var url = new URL(value, window.location.origin);
      if ((url.protocol !== 'https:' && url.protocol !== 'http:') ||
          url.origin !== window.location.origin || url.username || url.password ||
          !/^\/(?![\/\\])/.test(url.pathname)) return null;
      return url;
    } catch (error) { return null; }
  }

  function navigateLocal(value) {
    if (!window.location || typeof window.location.assign !== 'function') return false;
    var destination = localDestination(value);
    if (!destination) return false;
    // Use an explicit non-executable scheme and the validated same-origin
    // host. Never reparse a reconstructed path as a network-relative URL.
    var suffix = destination.host + destination.pathname + destination.search + destination.hash;
    if (destination.protocol === 'https:') window.location.assign('https://' + suffix);
    else window.location.assign('http://' + suffix);
    return true;
  }

  // Capture the current input as well as the URL, even before the search
  // debounce updates the address bar. Leave unrelated parameters and anchors.
  function currentLocation() {
    var path = window.location.pathname || '/';
    var url = new URL(path + (window.location.search || '') + (window.location.hash || ''), window.location.origin);
    var field = /^\/search(?:\/index\.html|\/)?$/.test(path)
      ? document.querySelector('#search input.pagefind-ui__search-input')
      : /^\/chirp\/search(?:\/index\.html|\/)?$/.test(path)
        ? document.querySelector('#nest-search-input') : null;
    if (field) {
      var query = field.value.trim();
      if (query !== (url.searchParams.get('q') || '')) {
        if (query) url.searchParams.set('q', query);
        else url.searchParams.delete('q');
        url.search = url.searchParams.toString().replace(/\+/g, '%20');
      }
    }
    return url.pathname + url.search + url.hash;
  }

  function rememberChirpResume() {
    // A shared canonical article is also a valid Bird destination.
    if (!landing && !conureArticle) return;
    try {
      window.sessionStorage.setItem(chirpResumeKey, JSON.stringify({
        url: currentLocation(), version: 1, article: !landing && conureArticle
      }));
    } catch (error) { /* Keep the usual paired routes if storage is blocked. */ }
  }

  function consumeChirpResume() {
    var raw;
    try {
      raw = window.sessionStorage.getItem(chirpResumeKey);
      window.sessionStorage.removeItem(chirpResumeKey);
      var value = JSON.parse(raw);
      if (!value || value.version !== 1 || typeof value.url !== 'string' ||
          value.url.charAt(0) !== '/' || value.url.slice(0, 2) === '//') return null;
      var target = localDestination(value.url);
      if (!target) return null;
      var chirpPath = isChirpDestination(target.pathname);
      if (!chirpPath && value.article !== true) return null;
      // Explicitly carry Bird into a shared article, even if that browser
      // history entry previously had a standard-mode override.
      if (!chirpPath && target.pathname !== window.location.pathname) window.sessionStorage.setItem(navigationThemeKey, JSON.stringify({
        path: target.pathname, theme: 'bird', at: Date.now()
      }));
      return target.pathname + target.search + target.hash;
    } catch (error) { return null; }
  }
  function clearBirdReturn() {
    try { window.sessionStorage.removeItem(birdReturnKey); }
    catch (error) { /* Theme switching must still work without storage. */ }
  }
  function rememberBirdReturn() {
    var path = window.location.pathname || '/';
    if (path.charAt(0) !== '/' || path.slice(0, 2) === '//' ||
        isChirpDestination(path)) return;
    try {
      window.sessionStorage.setItem(birdReturnKey, JSON.stringify({
        url: currentLocation(),
        version: 2
      }));
    } catch (error) { /* With storage blocked, keep the normal Nest fallback. */ }
  }
  function consumeBirdReturn() {
    var raw = null;
    try {
      raw = window.sessionStorage.getItem(birdReturnKey);
      window.sessionStorage.removeItem(birdReturnKey);
    } catch (error) { return null; }
    if (!raw) return null;
    try {
      var value = JSON.parse(raw);
      if (!value || typeof value.url !== 'string' ||
          value.url.charAt(0) !== '/' || value.url.slice(0, 2) === '//') return null;
      if (value.version !== 2) return null; // Discard old fallback-only tickets.
      var target = localDestination(value.url);
      if (!target || isChirpDestination(target.pathname)) return null;
      return target.pathname + target.search + target.hash;
    } catch (error) { return null; }
  }

  function savedTheme() {
    try {
      var value = window.localStorage.getItem(key);
      return themes.indexOf(value) !== -1 ? value : null;
    } catch (error) {
      return sessionChoice;
    }
  }

  function systemTheme() {
    return media.matches ? 'dark' : 'light';
  }

  function savedStandardTheme() {
    try {
      var value = window.localStorage.getItem(standardKey);
      return value === 'light' || value === 'dark' ? value : null;
    } catch (error) {
      return sessionStandardChoice;
    }
  }

  function lastStandardTheme() {
    return savedStandardTheme() || systemTheme();
  }

  function rememberStandard(theme) {
    sessionStandardChoice = theme;
    try { window.localStorage.setItem(standardKey, theme); }
    catch (error) { /* Still available in this tab. */ }
  }

  function persist(theme) {
    incomingNavigationTheme = null;
    if (conureArticle) writeHistoryStandardTheme(null);
    var previous = savedTheme();
    if (theme === 'light' || theme === 'dark') rememberStandard(theme);
    // When opening /chirp/ directly, retain the previously selected standard
    // colour even though the main preference is about to become Bird.
    else if (theme === 'bird' && (previous === 'light' || previous === 'dark')) {
      rememberStandard(previous);
    }
    try { window.localStorage.setItem(key, theme); }
    catch (error) { sessionChoice = theme; }
  }

  function effectiveTheme() {
    // The URL decides the experience. Bird cannot hijack an ordinary McRetro
    // link, and an explicit /chirp/ destination is always displayed in Bird.
    if (landing) return 'bird';
    if (conureArticle && incomingNavigationTheme) return incomingNavigationTheme;
    var chosen = savedTheme();
    if (unrelatedPosts && chosen === 'bird') return lastStandardTheme();
    return chosen || systemTheme();
  }

  function updatePresentation(forcedTheme) {
    var theme = forcedTheme || effectiveTheme();
    root.setAttribute('data-theme', theme);
    var browserColour = document.querySelector('meta[name="theme-color"]');
    if (browserColour) browserColour.setAttribute('content', colours[theme]);
    var button = document.querySelector('[data-theme-toggle]');
    if (button) {
      var action = actionLabels[theme];
      button.setAttribute('aria-label', action);
      button.setAttribute('title', action);
    }
    return theme;
  }

  function pairedSearchTarget(path, fieldSelector) {
    // Use the current input, not a stale query from the address bar.
    // A deliberately cleared input stays empty on the counterpart page.
    var field = document.querySelector(fieldSelector);
    var query = field ? field.value.trim() : new URL(window.location.href).searchParams.get('q');
    return path + (query ? '?q=' + encodeURIComponent(query) : '');
  }

  function navigationTarget(theme, isUserChange, previousTheme) {
    // Only the user's theme-toggle click changes destinations.
    // Loading a link, restoring history or syncing another tab never does.
    if (!isUserChange || !window.location) return null;
    var path = window.location.pathname || '';
    if (theme === 'bird') {
      if (!landing && previousTheme !== 'bird') {
        rememberBirdReturn();
        var resume = consumeChirpResume();
        if (resume) {
          if (resume === path + (window.location.search || '') + (window.location.hash || '')) return null;
          return resume;
        }
      }
      // On the first visit, navigate to the matching section when available.
      if (path === '/' || path === '/index.html') return '/chirp/';
      if (/^\/about\/?$/.test(path)) return '/chirp/about/';
      if (/^\/blog(?:\/page\d+)?\/?$/.test(path)) return '/chirp/adventures/';
      if (/^\/goodies\/?$/.test(path)) return '/projects/sb-1/';
      if (/^\/search(?:\/index\.html|\/)?$/.test(path)) {
        return pairedSearchTarget('/chirp/search/', '#search input.pagefind-ui__search-input');
      }
      // Archive dates are generated from the released Bird catalogue.
      // A month without Bird posts goes to the archive index, never the Nest.
      if (/^\/archive(?:\/index\.html|\/)?$/.test(path)) return '/chirp/archive/';
      var month = /^\/archive\/(\d{4})\/(0[1-9]|1[0-2])(?:\/index\.html|\/)?$/.exec(path);
      if (month) {
        var pairedMonth = '/chirp/archive/' + month[1] + '/' + month[2] + '/';
        // The server-generated attribute only confirms that this exact month
        // exists. It cannot supply an arbitrary navigation destination.
        return root.getAttribute('data-chirp-archive-target') === pairedMonth
          ? pairedMonth : '/chirp/archive/';
      }
      // Other McRetro pages still enter the Nest; conure articles can stay put.
      if (unrelatedPosts || (!landing && !conureArticle)) {
        return '/chirp/';
      }
    }
    if (theme !== 'bird' && previousTheme === 'bird') {
      rememberChirpResume();
      var remembered = consumeBirdReturn();
      if (remembered) {
        if (remembered === path + (window.location.search || '') + (window.location.hash || '')) return null;
        return remembered;
      }
    }
    if (theme !== 'bird' && landing) {
      if (/^\/chirp\/?$/.test(path)) return '/';
      if (/^\/chirp\/about\/?$/.test(path)) return '/about/';
      if (/^\/projects\/sb-1(?:\/index\.html|\/)?$/.test(path)) return '/goodies/';
      // Adventures and Blog are paired sections with independent pagination.
      if (/^\/chirp\/adventures(?:\/page\d+)?(?:\/index\.html|\/)?$/.test(path)) return '/blog/';
      if (/^\/chirp\/archive(?:\/\d{4}\/\d{2})?(?:\/index\.html|\/)?$/.test(path)) {
        return path.replace(/^\/chirp/, '').replace(/\/index\.html$/, '/').replace(/\/?$/, '/');
      }
      if (/^\/chirp\/search(?:\/index\.html|\/)?$/.test(path)) {
        return pairedSearchTarget('/search/', '#nest-search-input');
      }
      // Other Nest destinations keep their existing Blog fallback.
      return '/blog/';
    }
    return null;
  }

  // Opening /chirp/ explicitly opts into Bird while preserving the last
  // Light/Dark preference for ordinary McRetro URLs.
  if (landing) persist('bird');
  else if (effectiveTheme() !== 'bird') clearBirdReturn();
  updatePresentation();

  function ready() {
    // Delegation covers Pagefind links added after load and Find-a-Squawk
    // links whose titles get dynamically highlighted.
    document.addEventListener('click', captureStandardNavigation, true);
    var button = document.querySelector('[data-theme-toggle]');
    if (button) {
      button.addEventListener('click', function () {
        var current = root.getAttribute('data-theme');
        var next = themes[(themes.indexOf(current) + 1) % themes.length];
        persist(next);
        updatePresentation(next);
        var target = navigationTarget(next, true, current);
        if (target) navigateLocal(target);
      });
    }

    // A released conure article can enter Bird Mode in place. Keep its
    // canonical URL and the user's last Light/Dark preference unchanged.
    // The link remains a working route to Adventures without JavaScript.
    var chirpLinks = document.querySelectorAll ? document.querySelectorAll('[data-chirp-view-post]') : [];
    Array.prototype.forEach.call(chirpLinks, function (link) {
      link.addEventListener('click', function (event) {
        if (event.defaultPrevented || event.metaKey || event.ctrlKey ||
            event.shiftKey || event.altKey || (typeof event.button === 'number' && event.button !== 0)) return;
        event.preventDefault();
        if (root.getAttribute('data-theme') !== 'bird') rememberBirdReturn();
        persist('bird');
        updatePresentation('bird');
      });
    });

    // Explicit exit links restore the remembered McRetro colour scheme.
    var exits = document.querySelectorAll ? document.querySelectorAll('[data-theme-exit]') : [];
    Array.prototype.forEach.call(exits, function (link) {
      link.addEventListener('click', function (event) {
        if (event && (event.defaultPrevented || event.metaKey || event.ctrlKey ||
            event.shiftKey || event.altKey || (typeof event.button === 'number' && event.button !== 0))) return;
        var choice = link.getAttribute('data-theme-exit');
        if (choice === 'standard') choice = lastStandardTheme();
        if (choice === 'light' || choice === 'dark') {
          var previousTheme = root.getAttribute('data-theme');
          persist(choice);
          updatePresentation(choice);
          if ((landing || conureArticle) && event) {
            var target = navigationTarget(choice, true, previousTheme);
            if (conureArticle || (target && localDestination(target))) event.preventDefault();
            if (target) navigateLocal(target);
          }
        }
      });
    });
    updatePresentation();
  }

  function systemChanged() {
    // An older saved Bird preference without a standard choice falls back
    // to the device colour scheme and should still follow its changes.
    if (!savedTheme() ||
        (unrelatedPosts && savedTheme() === 'bird' && !savedStandardTheme())) {
      updatePresentation();
    }
  }

  if (media.addEventListener) media.addEventListener('change', systemChanged);
  else if (media.addListener) media.addListener(systemChanged);
  window.addEventListener('storage', function (event) {
    if (event.key === key || event.key === standardKey || event.key === null) {
      updatePresentation();
    }
  });
  // Back/forward-cache restoration must also respect the page's own URL.
  window.addEventListener('pageshow', function (event) {
    if (event.persisted) {
      if (landing) persist('bird');
      else if (effectiveTheme() !== 'bird') clearBirdReturn();
      updatePresentation();
    }
  });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ready);
  else ready();
})();
