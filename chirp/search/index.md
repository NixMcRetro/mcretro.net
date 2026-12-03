---
layout: default
title: Find-a-Squawk - Channel Chirp Search
permalink: /chirp/search/
channel_chirp: true
chirp_tab_title: Find-a-Squawk
pagefind: false
---
<section class="chirp-search-page" aria-labelledby="chirp-search-heading">
  <header class="chirp-search-heading">
    <img src="/assets/images/search/search.gif" width="35" height="35" alt="" aria-hidden="true">
    <div>
      <h1 id="chirp-search-heading">Find-a-Squawk</h1>
      <p>Search Channel Chirp adventures!</p>
    </div>
  </header>
  <div class="chirp-search-form" role="search" aria-label="Search Channel Chirp">
    <label class="visually-hidden" for="nest-search-input">Search the flock</label>
    <div class="chirp-search-field">
      <svg class="chirp-search-icon" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">
        <circle cx="11" cy="11" r="7"></circle>
        <path d="m16 16 5 5"></path>
      </svg>
      <input id="nest-search-input" name="q" type="search" autocomplete="off" placeholder="Search the flock...">
      <button id="nest-search-clear" class="chirp-search-clear" type="button" hidden>Clear</button>
    </div>
  </div>
  <p id="nest-search-status" class="chirp-search-status" role="status" aria-live="polite">Loading adventures…</p>
  <div id="nest-archive-list" class="chirp-search-results" aria-label="Channel Chirp search results">
  </div>
  <button type="button" class="chirp-search-more" id="nest-search-more" hidden>Show More Results</button>
  <p class="nest-no-results chirp-search-empty" id="nest-no-results" hidden>No chirps matched that search. Try a different word!</p>
</section>
<script src="/assets/js/channel-chirp-filter.js?v=20261203-search-polish" defer></script>
