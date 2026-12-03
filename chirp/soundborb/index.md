---
layout: default
title: Soundborb - Channel Chirp
permalink: /chirp/soundborb/
channel_chirp: true
chirp_tab_title: Soundborb
pagefind: false
soundborb: true
---
<section class="sb" id="soundborb" aria-labelledby="sb-title" data-manifest="/chirp/soundborb/clips.json" data-audio-root="/chirp/soundborb/">
  <section class="chirp-page-intro sb-panel sb-intro" aria-labelledby="sb-title">
  <h1 id="sb-title">Soundborb</h1>
  <p>Chirps, squawks, chatter and the occasional imitation from Pudge, Tillie, Chip and one of the borb parents. Pick a sound or put together your own little concert.</p>
  <div class="sb-flock" aria-label="Meet the flock">
    <a href="/chirp/about/#pudge"><img src="/assets/images/2018/01/chirp-flock/pudge.jxl" alt="Pudge at the back with his nest friend in front" loading="lazy" decoding="async"><span>Pudge</span></a>
    <a href="/chirp/about/#tillie"><img src="/assets/images/2018/01/chirp-flock/tillie.jxl" alt="Tillie on the left, beside Chip" loading="lazy" decoding="async"><span>Tillie</span></a>
    <a href="/chirp/about/#chip"><img src="/assets/images/2018/01/chirp-flock/chip.jxl" alt="Chip, the cinnamon conure" loading="lazy" decoding="async"><span>Chip</span></a>
  </div>
  <div class="sb-toolbar sb-random-toolbar" role="group" aria-label="Random playback">
    <button type="button" class="sb-primary" id="sb-random">Random Borb</button>
    <button type="button" id="sb-surprise">Surprise Me (10)</button>
    <button type="button" id="sb-party" aria-pressed="false">🦜 Party Parrot</button>
  </div>
  <section class="sb-player" aria-label="Playback controls">
    <div class="sb-now"><span>Now Playing</span><strong id="sb-now-title">Choose a sound</strong><div class="sb-playing-progress" aria-hidden="true"><span id="sb-progress"></span></div></div>
    <button type="button" id="sb-stop">■ Stop</button>
    <label class="sb-volume">Volume <input id="sb-volume" type="range" min="0" max="100" value="80"></label>
  </section>
  </section>
  <section class="chirp-page-intro sb-panel sb-machine" aria-labelledby="sb-machine-heading">
    <div class="sb-heading-row"><h2 id="sb-machine-heading">Play Queue</h2><span id="sb-queue-count">0 sounds</span></div>
    <ol id="sb-queue" aria-label="Queued sounds"><li class="sb-queue-placeholder">Add sounds using the + buttons.</li></ol>
    <div class="sb-toolbar sb-queue-toolbar">
      <button class="sb-primary" type="button" id="sb-play-queue" disabled>▶ Play Queue</button>
      <button type="button" id="sb-queue-thirty" disabled>Fill Queue to 30</button>
      <button type="button" id="sb-shuffle" disabled>Shuffle</button>
      <button type="button" id="sb-clear" disabled>Clear</button>
    </div>
    <p class="sb-note">Party Parrot shuffles through the entire collection on repeat. Stop it whenever you've had enough!</p>
  </section>
  <section class="chirp-page-intro sb-panel sb-library" aria-labelledby="sb-library-heading">
    <div class="sb-heading-row"><h2 id="sb-library-heading">Sound Library</h2><span id="sb-count" aria-live="polite">509 sounds</span></div>
    <p>Open a recording to browse its clips, or search across the whole library. Most individual bird identities are unconfirmed.</p>
    <div class="sb-filters">
      <div class="sb-tabs" role="group" aria-label="Filter sounds">
        <button type="button" class="sb-tab is-active" data-filter="all" aria-pressed="true">All Sounds</button>
        <button type="button" class="sb-tab" data-filter="favourites" aria-pressed="false">♡ Favourites (<span id="sb-fav-count">0</span>)</button>
      </div>
      <label class="sb-search">Search <input id="sb-search" type="search" placeholder="Find a chirp…" autocomplete="off"></label>
    </div>
    <div id="sb-clips"><p>Loading sounds…</p></div>
    <p id="sb-empty" hidden>No matching sounds. Try a different search or filter.</p>
  </section>
  <p class="sb-status visually-hidden" id="sb-status" role="status" aria-live="polite"></p>
  <noscript><p>Soundborb needs JavaScript to play and organise the recordings.</p></noscript>
</section>
<script src="/chirp/soundborb/soundborb.js" defer></script>
