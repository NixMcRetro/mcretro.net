---
layout: default
title: Soundborb - Channel Chirp
permalink: /chirp/soundborb/
channel_chirp: true
chirp_tab_title: Soundborb
pagefind: false
soundborb: true
---
<section class="sb" id="soundborb" aria-labelledby="sb-title" data-manifest="/chirp/soundborb/clips.json" data-tags="/chirp/soundborb/tags.json" data-audio-root="/chirp/soundborb/">
  <section class="chirp-page-intro sb-panel sb-intro" aria-labelledby="sb-title">
  <h1 id="sb-title">Soundborb</h1>
  <p>Play sounds from the flock, randomise a sample bank, or put together your own little concert.</p>
  <div class="sb-toolbar sb-random-toolbar" role="group" aria-label="Random playback">
    <button type="button" class="sb-primary" id="sb-random">🦜 Random Borb</button>
    <button type="button" id="sb-surprise">🎁 Surprise Me (10)</button>
    <button type="button" id="sb-party" aria-pressed="false">🎉 Party Parrot</button>
  </div>
  </section>
  <section class="chirp-page-intro sb-panel sb-sampler" aria-labelledby="sb-sampler-heading">
    <div class="sb-heading-row"><h2 id="sb-sampler-heading">Borb Sampler</h2><span id="sb-pad-count" aria-live="polite">Loading…</span></div>
    <p>Tap a pad to play a sound, or randomise the bank to discover more borbs.</p>
    <div class="sb-bank-controls">
      <label for="sb-bank-mode">Sample Bank</label>
      <select id="sb-bank-mode" disabled><option value="mix">Random Mix (All Categories)</option><option value="favourites">Favourites</option></select>
      <button type="button" class="sb-primary" id="sb-randomise" disabled>↻ Randomise Pads</button>
    </div>
    <div class="sb-bank-actions">
      <button type="button" id="sb-queue-bank" disabled>+ Queue Bank</button>
      <button type="button" id="sb-save-bank" disabled>Save Bank (Export)</button>
      <button type="button" id="sb-view-queue">View Queue (0)</button>
    </div>
    <div id="sb-pads" class="sb-pad-grid" aria-label="Sampler pads"></div>
    <p id="sb-bank-note" class="sb-note" aria-live="polite" hidden></p>
  </section>
  <section class="chirp-page-intro sb-panel sb-library" aria-labelledby="sb-library-heading">
    <div class="sb-heading-row"><h2 id="sb-library-heading">Sound Library</h2><span id="sb-count" aria-live="polite">Loading sounds…</span></div>
    <p>Choose a category or search by recording number. Tap a number to play; favourite or queue it in the player.</p>
    <div class="sb-filters">
      <div class="sb-tabs" role="group" aria-label="Filter sounds">
        <button type="button" class="sb-tab is-active" data-filter="all" aria-pressed="true">All Sounds</button>
        <button type="button" class="sb-tab" data-filter="favourites" aria-pressed="false">♡ Favourites (<span id="sb-fav-count">0</span>)</button>
      </div>
      <label class="sb-search">Search <input id="sb-search" type="search" placeholder="Find a borb…" autocomplete="off"></label>
    </div>
    <div class="sb-library-controls">
      <label for="sb-library-category">Category</label>
      <select id="sb-library-category" disabled><option value="all">All Categories</option></select>
    </div>
    <p id="sb-library-count" class="sb-note" aria-live="polite"></p>
    <div id="sb-clips" class="sb-number-grid"><p>Loading sounds…</p></div>
    <p id="sb-empty" hidden>No matching sounds. Try a different search or filter.</p>
  </section>
  <section class="chirp-page-intro sb-panel sb-machine" aria-labelledby="sb-machine-heading">
    <div class="sb-heading-row"><h2 id="sb-machine-heading">Play Queue</h2><span id="sb-queue-count">0 sounds</span></div>
    <details id="sb-queue-details">
      <summary><span class="sb-queue-show">Show Queue</span><span class="sb-queue-hide">Hide Queue</span></summary>
    <ol id="sb-queue" aria-label="Queued sounds"><li class="sb-queue-placeholder">Add sounds using the + buttons.</li></ol>
    <div class="sb-toolbar sb-queue-toolbar">
      <button class="sb-primary" type="button" id="sb-play-queue" disabled>▶ Play Queue</button>
      <button type="button" id="sb-queue-thirty" disabled>Fill Queue to 30</button>
      <button type="button" id="sb-shuffle" disabled>Shuffle</button>
      <button type="button" id="sb-clear" disabled>Clear</button>
    </div>
    </details>
    <p class="sb-note">Party Parrot shuffles through the entire collection on repeat. Stop it whenever you've had enough!</p>
  </section>
  <section class="sb-player" id="sb-player" aria-label="Playback controls">
    <div class="sb-now"><span id="sb-now-label">Now Playing</span><strong id="sb-now-title">Choose a sound</strong><div class="sb-playing-progress" aria-hidden="true"><span id="sb-progress"></span></div></div>
    <div class="sb-player-actions" role="group" aria-label="Selected sound controls">
      <button type="button" id="sb-selected-play" data-action="play" disabled aria-label="Play selected sound">▶</button>
      <button type="button" id="sb-selected-fav" data-action="favourite" disabled aria-label="Favourite selected sound" aria-pressed="false">♡</button>
      <button type="button" id="sb-selected-add" data-action="add" disabled aria-label="Add selected sound to queue">+</button>
      <button type="button" id="sb-stop">■ Stop</button>
    </div>
    <label class="sb-volume">Volume <input id="sb-volume" type="range" min="0" max="100" value="80"></label>
    <button type="button" id="sb-hide-player" aria-label="Hide player" title="Hide player" aria-controls="sb-player">×</button>
  </section>
  <button type="button" id="sb-show-player" aria-controls="sb-player" hidden>Show Player</button>
  <p class="sb-status visually-hidden" id="sb-status" role="status" aria-live="polite"></p>
  <noscript><p>Soundborb needs JavaScript to play and organise the recordings.</p></noscript>
</section>
<script src="/chirp/soundborb/soundborb.js?v=20261204-v2" defer></script>
