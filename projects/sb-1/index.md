---
layout: default
title: SoundBorb SB-1 - McRetro Music Studio
permalink: /projects/sb-1/
channel_chirp: true
chirp_tab_title: SoundBorb SB-1
pagefind: false
soundborb: true
---
<section class="sb" id="soundborb" aria-labelledby="sb-title" data-manifest="/chirp/soundborb/clips.json" data-tags="/chirp/soundborb/tags.json" data-loudness="/chirp/soundborb/loudness.json" data-audio-root="/chirp/soundborb/">
  <section class="chirp-page-intro sb-panel sb-intro" aria-labelledby="sb-title">
  <h1 id="sb-title">SoundBorb SB-1</h1>
  <p>Listen to the <a href="/chirp/">Channel Chirp</a> flock or build a 12-pad instrument.
  </p>
  <div class="sb-modes" role="group" aria-label="SoundBorb workspace">
    <button data-panel-choice="listen">Listen</button>
    <button data-panel-choice="pads">My Pads</button>
    <button data-panel-choice="queue">Queue</button>
    <button data-panel-choice="all">All</button>
  </div>
  <p class="sb-note">Play a library sound, choose a pad, then tap Set Pad.</p>
  <div class="sb-toolbar sb-random-toolbar" role="group" aria-label="Random playback">
    <button type="button" class="sb-primary" id="sb-random">🦜 Random Borb</button>
    <button type="button" id="sb-surprise">🎁 Surprise Me (10)</button>
    <button type="button" id="sb-party" aria-pressed="false">🎉 Party Parrot</button>
  </div>
  <div class="sb-loudness"><label><input type="checkbox" id="sb-normalise" aria-describedby="sb-normalise-note" checked disabled> Normalise Loudness</label><span class="sb-note" id="sb-normalise-note">Checking balanced audio…</span></div>
  </section>
  <section class="chirp-page-intro sb-panel sb-sampler" aria-labelledby="sb-sampler-heading">
    <div class="sb-heading-row"><h2 id="sb-sampler-heading">Borb Sampler</h2><span id="sb-pad-count" aria-live="polite">Loading…</span></div>
    <div class="sb-bank-controls">
      <select id="sb-bank-mode" aria-label="Sample Bank" disabled><option value="mix">Random Mix (All Categories)</option><option value="favourites">Favourites</option></select>
      <button type="button" class="sb-primary" id="sb-randomise" disabled><span class="sb-button-emoji" aria-hidden="true">🎲</span> <span class="sb-button-label">Randomise Pads</span></button>
    </div>
    <div class="sb-bank-actions">
      <button type="button" id="sb-queue-bank" disabled><span class="sb-button-emoji" aria-hidden="true">📥</span> <span class="sb-button-label">Queue Bank</span></button>
      <button type="button" id="sb-save-bank" disabled><span class="sb-button-emoji" aria-hidden="true">💾</span> <span class="sb-button-label">Export Bank</span></button>
      <button type="button" id="sb-view-queue"><span class="sb-button-emoji" aria-hidden="true">📋</span> <span class="sb-button-label">View Queue (0)</span></button>
    </div>
    <div id="sb-pads" class="sb-pad-grid" aria-label="Sampler pads"></div>
    <p id="sb-bank-note" class="sb-note" aria-live="polite" hidden></p>
    <p class="sb-note">Choose Make a Beat above to sequence these pads. Export Bank saves recording references for manual import. Programmed pads keep their sounds when a new bank is shorter.</p>
  </section>
  <section class="chirp-page-intro sb-panel sb-library" aria-labelledby="sb-library-heading">
    <div class="sb-heading-row"><h2 id="sb-library-heading">Sound Library</h2><span id="sb-count" aria-live="polite">Loading sounds…</span></div>
    <div class="sb-filters">
      <div class="sb-tabs" role="group" aria-label="Filter sounds">
        <button type="button" class="sb-tab is-active" data-filter="all" aria-pressed="true">All Sounds</button>
        <button type="button" class="sb-tab" data-filter="favourites" aria-pressed="false"><svg class="sb-icon" data-icon="heart" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 20.5 4.1 12.8C-1 7.7 6.2 1.4 12 7c5.8-5.6 13 0.7 7.9 5.8Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg> <span>Favourites (<span id="sb-fav-count">0</span>)</span></button>
      </div>
      <div class="sb-library-controls">
        <input id="sb-search" type="search" aria-label="Search sounds" placeholder="Find a borb…" autocomplete="off">
        <select id="sb-library-category" aria-label="Category" disabled><option value="all">All Categories</option></select>
      </div>
    </div>
    <div class="sb-assign">
      <select id="sb-target" aria-label="Destination pad"></select>
      <button id="sb-assign" disabled>Set Pad</button>
      <output id="sb-assigned"></output>
    </div>
    <div id="sb-clips" class="sb-number-grid"><p>Loading sounds…</p></div>
    <p id="sb-empty" hidden>No matching sounds. Try a different search or filter.</p>
  </section>
  <section class="chirp-page-intro sb-panel sb-machine" aria-labelledby="sb-machine-heading">
    <div class="sb-heading-row"><h2 id="sb-machine-heading">Play Queue</h2><span id="sb-queue-count">0 sounds</span></div>
    <details id="sb-queue-details">
      <summary><span class="sb-queue-show">Show Queue</span><span class="sb-queue-hide">Hide Queue</span></summary>
    <ol id="sb-queue" aria-label="Queued sounds"><li class="sb-queue-placeholder">Add sounds using the + buttons.</li></ol>
    <div class="sb-toolbar sb-queue-toolbar">
      <button class="sb-primary" type="button" id="sb-play-queue" disabled><svg class="sb-icon" data-icon="play" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path fill="currentColor" d="M6 3.5 21 12 6 20.5Z"/></svg> <span>Play Queue</span></button>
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
      <button type="button" id="sb-selected-play" data-action="play" disabled aria-label="Play selected sound"><svg class="sb-icon" data-icon="play" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path fill="currentColor" d="M6 3.5 21 12 6 20.5Z"/></svg></button>
      <button type="button" id="sb-selected-fav" data-action="favourite" disabled aria-label="Favourite selected sound" aria-pressed="false"><svg class="sb-icon" data-icon="heart" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 20.5 4.1 12.8C-1 7.7 6.2 1.4 12 7c5.8-5.6 13 0.7 7.9 5.8Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg></button>
      <button type="button" id="sb-selected-add" data-action="add" disabled aria-label="Add selected sound to queue"><svg class="sb-icon" data-icon="plus" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg></button>
      <button type="button" id="sb-stop"><svg class="sb-icon" data-icon="stop" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect x="5" y="5" width="14" height="14" rx="1" fill="currentColor"/></svg> <span>Stop</span></button>
    </div>
    <label class="sb-volume">Volume <input id="sb-volume" type="range" min="0" max="100" value="80"></label>
    <span id="sb-device-volume" class="sb-note" hidden>Use device volume</span>
    <button type="button" id="sb-hide-player" aria-label="Hide player" title="Hide player" aria-controls="sb-player"><svg class="sb-icon" data-icon="close" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="m6 6 12 12M18 6 6 18" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg></button>
  </section>
  <button type="button" id="sb-show-player" aria-controls="sb-player" hidden>Show Player</button>
  <p id="sb-audio-error" role="alert" hidden></p>
  <p class="sb-status visually-hidden" id="sb-status" role="status" aria-live="polite"></p>
  <noscript><p>SoundBorb SB-1 needs JavaScript to play and organise the recordings.</p></noscript>
  <p class="sb-note">More music: <a href="/projects/ek-1/">Electronic Keyboard EK-1</a>, <a href="/projects/su-1/">StepUp SU-1</a>, and <a href="/goodies/">Goodies</a>.</p>
</section>
<link rel="stylesheet" href="/projects/sb-1/studio.css">
<script src="/projects/sb-1/exchange.browser.js" defer></script>
<script src="/projects/sb-1/studio.js" defer></script>
<script src="/chirp/soundborb/soundborb.js?v=mms1" defer></script>
