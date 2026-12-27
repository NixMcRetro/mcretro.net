/* Soundborb v2. Static audio soundboard; no trackers or external services. */
(() => {
  'use strict';
  const root = document.getElementById('soundborb');
  if (!root) return;
  const $ = (id) => document.getElementById(id);
  const sampler = window.Sampler;
  if(!sampler && !location.search && matchMedia('(max-width: 600px)').matches){
    root.dataset.waiting='true';
  }
  const audio = new Audio();
  audio.preload = 'none';
  try { audio.volume = 0.8; } catch (_) { /* Hardware-controlled volume. */ }
  const volumeInput = $('sb-volume');
  if (Math.abs(audio.volume - 0.8) > 0.01) {
    volumeInput.closest('label').hidden = true;
    $('sb-device-volume').hidden = false;
  }
  // Probe below full scale to detect devices with hardware-only volume.
  if (!volumeInput.closest('label').hidden) audio.volume = Number(volumeInput.value) / 100;
  const state = { clips: [], byId: new Map(), favourites: new Set(), filter: 'all', query: '', selected: null, queue: [], playing: null, machine: false, machineIndex: -1, requestedToken: 0, party: false, partyDeck: [], partyRound: 0, partyLast: null, partyFailures: 0 };
  const normaliseInput = $('sb-normalise');
  const loudnessKey = 'channelchirp-soundborb-loudness-v1';
  let normalise = true;
  let balancedAvailable = false;
  let balancedSource = false;
  try { normalise = localStorage.getItem(loudnessKey) !== 'off'; } catch (_) {}
  normaliseInput.checked = normalise;
  normaliseInput.addEventListener('change', () => {
    normalise = normaliseInput.checked;
    try { localStorage.setItem(loudnessKey, normalise ? 'on' : 'off'); } catch (_) {}
    status(normalise ? 'Balanced loudness enabled for the next recording' : 'Original loudness enabled for the next recording');
  });
  const categories = [];
  const padCount = 12;
  let bank = [];
  const storageKey = 'channelchirp-soundborb-favourites-v1';
  try { const saved = JSON.parse(localStorage.getItem(storageKey) || '[]'); if (Array.isArray(saved)) state.favourites = new Set(saved.filter((s) => typeof s === 'string')); } catch (_) { /* Private browsing may block local storage. */ }
  const status = (message) => { $('sb-status').textContent = message; };
  function playbackNotice(message = '') {
    const notice = $('sb-audio-error');
    notice.textContent = message;
    notice.hidden = !message;
  }
  const fullUrl = (relative) => new URL(relative, root.dataset.audioRoot.endsWith('/') ? new URL(root.dataset.audioRoot, location.href) : new URL(root.dataset.audioRoot + '/', location.href)).href;
  const humanCount = (n) => n + (n === 1 ? ' sound' : ' sounds');
  function saveFavourites() { try { localStorage.setItem(storageKey, JSON.stringify([...state.favourites])); } catch (_) {} }
  function shuffle(array) { const copy = [...array]; for (let i = copy.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [copy[i], copy[j]] = [copy[j], copy[i]]; } return copy; }
  // Inline vector geometry avoids platform-specific emoji and font glyphs.
  const iconPaths = {"play":"<path fill=\"currentColor\" d=\"M6 3.5 21 12 6 20.5Z\"/>","pause":"<path fill=\"currentColor\" d=\"M5 4h5v16H5zm9 0h5v16h-5z\"/>","heart":"<path d=\"M12 20.5 4.1 12.8C-1 7.7 6.2 1.4 12 7c5.8-5.6 13 0.7 7.9 5.8Z\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linejoin=\"round\"/>","hearted":"<path d=\"M12 20.5 4.1 12.8C-1 7.7 6.2 1.4 12 7c5.8-5.6 13 0.7 7.9 5.8Z\" fill=\"currentColor\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linejoin=\"round\"/>","plus":"<path d=\"M12 5v14M5 12h14\" stroke=\"currentColor\" stroke-width=\"2.4\" stroke-linecap=\"round\"/>","stop":"<rect x=\"5\" y=\"5\" width=\"14\" height=\"14\" rx=\"1\" fill=\"currentColor\"/>","close":"<path d=\"m6 6 12 12M18 6 6 18\" stroke=\"currentColor\" stroke-width=\"2.4\" stroke-linecap=\"round\"/>"};
  function icon(name) {
    return '<svg class="sb-icon" data-icon="' + name + '" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' + iconPaths[name] + '</svg>';
  }
  function setIcon(element, name) {
    if (element.querySelector('svg[data-icon="' + name + '"]')) return;
    element.innerHTML = icon(name);
  }
  const numberLabel = (clip) => '#' + String(clip.number).padStart(3, '0');
  function actionButton(clip, action, label, className, content) {
    const button = document.createElement('button');
    button.type = 'button'; button.className = className; button.dataset.action = action;
    button.dataset.id = clip.id; button.setAttribute('aria-label', label + ' ' + clip.title);
    button.title = label + ' ' + clip.title; button.textContent = content;
    return button;
  }
  function makeClipCard(clip) {
    const card = document.createElement('article'); card.className = 'sb-card sb-pad'; card.dataset.clipId = clip.id;
    const play = actionButton(clip, 'play', 'Play', 'sb-play', '');
    const top = document.createElement('span'); top.className = 'sb-pad-top';
    const number = document.createElement('span'); number.className = 'sb-pad-number'; number.textContent = numberLabel(clip);
    const duration = document.createElement('span'); duration.className = 'sb-pad-duration'; duration.textContent = clip.duration.toFixed(1) + 's';
    top.append(number, duration);
    const label = document.createElement('span'); label.className = 'sb-pad-category'; label.textContent = clip.label;
    const playIcon = document.createElement('span'); playIcon.className = 'sb-play-icon'; playIcon.setAttribute('aria-hidden', 'true'); setIcon(playIcon, "play");
    play.append(top, playIcon, label);
    const actions = document.createElement('div'); actions.className = 'sb-card-actions';
    const fav = actionButton(clip, 'favourite', 'Favourite', 'sb-card-fav', '');
    setIcon(fav, state.favourites.has(clip.id) ? 'hearted' : 'heart');
    fav.setAttribute('aria-pressed', String(state.favourites.has(clip.id)));
    const add = actionButton(clip, 'add', 'Add to queue', 'sb-queue-add', '');
    setIcon(add, 'plus');
    actions.append(fav, add); card.append(play, actions); return card;
  }
  /* A balanced bank uses distinct representatives, even if a recording has multiple tags. */
  function chooseBank(mode) {
    if (mode !== 'mix') return shuffle(state.clips.filter(c => mode === 'favourites' ? state.favourites.has(c.id) : c.categories.includes(mode))).slice(0, padCount);
    // Match categories to distinct clips, processing small categories first.
    const pools = new Map(categories.map(cat => [cat, shuffle(state.clips.filter(c => c.categories.includes(cat)))]));
    const assigned = new Map();
    function match(cat, visited) {
      for (const clip of pools.get(cat)) {
        if (visited.has(clip.id)) continue;
        visited.add(clip.id);
        if (!assigned.has(clip.id) || match(assigned.get(clip.id), visited)) { assigned.set(clip.id, cat); return true; }
      }
      return false;
    }
    for (const cat of [...categories].sort((a,b) => pools.get(a).length - pools.get(b).length)) match(cat, new Set());
    const selected = [...assigned.keys()].map(id => state.byId.get(id));
    return shuffle([...selected, ...shuffle(state.clips.filter(c => !assigned.has(c.id))).slice(0, Math.max(0, padCount - selected.length))]).slice(0, padCount);
  }
  function renderBank() {
    const grid = $('sb-pads');
    grid.replaceChildren();
    for(let i=0;i<padCount;i++){
      const clip=bank[i];
      if(sampler){
        grid.append(sampler.pad(clip,i,protectedPad(i),id=>playClip(id)));
        continue;
      }
      const card=clip?makeClipCard(clip):document.createElement('div');
      if(!clip)card.className='sb-pad-empty';
      const edit=document.createElement('button');
      edit.className='sb-edit-pad';
      edit.textContent='Pad '+(i+1)+(clip?' Swap':' Add');
      edit.onclick=()=>{
        target.value=String(i);
        $('sb-search').focus();
      };
      if(protectedPad(i)){edit.disabled=true;edit.textContent='SU-1 track '+(i+1);}
      card.append(edit);grid.append(card);
    }
    const options=Array.from(target.options);
    options.forEach((option,i)=>option.disabled=Boolean(protectedPad(i)));
    const reserved=options.filter(option=>option.disabled).length;
    target.disabled=reserved===padCount;
    $('sb-randomise').disabled=target.disabled;
    if(target.selectedIndex<0 || options[target.selectedIndex].disabled){
      target.selectedIndex=options.findIndex(option=>!option.disabled);
    }
    sampler?.markTarget();
    if(sampler && !state.selected)state.selected=bank.find(Boolean)?.id;
    const occupied=bank.filter(Boolean).length;
    $('sb-pad-count').textContent = occupied + ' / ' + padCount + ' pads';
    const note = $('sb-bank-note');
    if(reserved){
      const local=studioPattern.tracks.some(t=>t.sample?.source==='local');
      note.textContent=reserved+(reserved===1?' pad is':' pads are')+' reserved for SU-1 tracks. '+
        (local?'Edit those tracks in SU-1.':'Clear unwanted MIDI steps in SU-1 to free their pads.');
    }else if(sampler){
      note.textContent=occupied<padCount?'Tap an empty pad, choose a sound and press Set.':'';
    }else{
      note.textContent=occupied<padCount?'Only '+humanCount(occupied)+' available in this selection.':'';
    }
    note.hidden = !note.textContent;
    $('sb-queue-bank').disabled = !occupied;
    $('sb-save-bank').disabled = $('sb-queue-bank').disabled;
    updatePlayingUI();
  }
  function randomiseBank() {
    const chosen=chooseBank($('sb-bank-mode').value);
    bank=Array.from({length:padCount},(_,i)=>{
      if(protectedPad(i))return undefined;
      return chosen.shift() || (studioPattern?.tracks[i]?.events.length ? bank[i] : undefined);
    });
    renderBank(); status('Sampler bank randomised');
  }
  function addToQueue(ids) {
    state.queue.push(...ids.filter(id => state.byId.has(id)));
    renderQueue(); status(humanCount(ids.length) + ' added to queue');
  }
  function saveBank() {
    if (!bank.some(Boolean)) return;
    const payload = { format: 'soundborb-sample-bank', version: 1, catalogue: 'https://mcretro.net/chirp/soundborb/tags.json', manifest: 'https://mcretro.net/chirp/soundborb/clips.json', slots: Array.from({length: padCount}, (_, i) => bank[i]?.id || null) };
    const url = URL.createObjectURL(new Blob([JSON.stringify(payload, null, 2) + '\n'], {type: 'application/json'}));
    const link = document.createElement('a'); link.href = url; link.download = 'soundborb-bank.json'; link.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  // Compact library: one lightweight button per unique clip, no pagination.
  function libraryMatches() {
    return state.clips.filter(clip => {
      if (state.filter === 'favourites' && !state.favourites.has(clip.id)) return false;
      const numeric = /^#?\d+$/.test(state.query);
      return numeric ? Number(state.query.replace('#','')) === clip.number : (clip.title + ' ' + clip.legacyTags + ' ' + clip.categories.join(' ') + ' ' + clip.collection + ' ' + clip.id + ' ' + (clip.source || '')).toLowerCase().includes(state.query);
    });
  }
  function renderCards() {
    const matches = libraryMatches();
    const select = $('sb-library-category');
    // Search is global, as on the original site. Restore category on clearing it.
    select.disabled = Boolean(state.query) || !state.clips.length;
    const selectedCategory = state.query ? 'all' : select.value;
    const clips = matches.filter(c => selectedCategory === 'all' || c.categories.includes(selectedCategory));
    const frag = document.createDocumentFragment();
    for (const clip of clips) {
      const button = actionButton(clip, 'play', 'Play', 'sb-library-number', numberLabel(clip));
      button.title = clip.title + ' (' + clip.duration.toFixed(1) + 's)';
      if(sampler){
        const label=document.createElement('span'), duration=document.createElement('small');
        label.textContent=clip.label;
        duration.textContent=clip.duration.toFixed(2)+'s';
        button.append(label,duration);
      }
      button.insertAdjacentHTML('beforeend', icon('hearted'));
      frag.append(button);
    }
    $('sb-clips').replaceChildren(frag);
    $('sb-empty').hidden = clips.length !== 0;
    $('sb-count').textContent = clips.length === state.clips.length ? humanCount(clips.length) : clips.length + ' of ' + state.clips.length + ' sounds';
    $('sb-fav-count').textContent = String(state.favourites.size);
    updatePlayingUI();
  }
  function updatePlayingUI() {
    $('sb-assign').disabled=!state.selected||target.disabled;

    root.querySelectorAll('.sb-card').forEach((card) => {
      const active = state.playing === card.dataset.clipId && !audio.paused;
      card.classList.toggle('is-playing', active);
      const play = card.querySelector('.sb-play');
      setIcon(play.querySelector('.sb-play-icon'), active ? 'pause' : 'play');
      play.setAttribute('aria-pressed', String(active));
      play.setAttribute('aria-label', (active ? 'Pause ' : 'Play ') + state.byId.get(card.dataset.clipId).title);
    });
    const selected = state.byId.get(state.selected);
    const samplerLink=$('open-sampler');
    if(samplerLink){
      samplerLink.href='/projects/sb-1/'+(selected?'?clip='+encodeURIComponent(selected.id):'');
      samplerLink.textContent=selected?'Send '+numberLabel(selected)+' to pad 1 in SB-1 →':'Make music in the SB-1 sampler →';
    }
    const active = Boolean(selected && state.playing === selected.id && !audio.paused);
    $('sb-now-label').textContent = active ? 'Now Playing' : selected ? 'Selected Sound' : 'Now Playing';
    $('sb-now-title').textContent = selected ? selected.title : 'Choose a sound';
    for (const [name, action, label] of [['play','play',active?'Pause':'Play'], ['fav','favourite','Favourite'], ['add','add','Add to queue']]) {
      const b = $('sb-selected-' + name);
      b.disabled = !selected;
      b.dataset.id = selected ? selected.id : '';
      b.setAttribute('aria-label', label + ' ' + (selected ? selected.title : 'selected sound'));
      b.title = b.getAttribute('aria-label');
    }
    setIcon($('sb-selected-play'), active ? 'pause' : 'play');
    $('sb-selected-play').setAttribute('aria-pressed', String(active));
    const favourite = Boolean(selected && state.favourites.has(selected.id));
    setIcon($('sb-selected-fav'), favourite ? 'hearted' : 'heart');
    $('sb-selected-fav').setAttribute('aria-pressed', String(favourite));
    $('sb-clips').querySelectorAll('.sb-library-number').forEach(button => {
      const id = button.dataset.id;
      const playing = state.playing === id && !audio.paused;
      button.classList.toggle('is-playing', playing);
      button.classList.toggle('is-selected', state.selected === id);
      button.classList.toggle('is-favourite', state.favourites.has(id));
      button.setAttribute('aria-pressed', String(playing));
      const clip = state.byId.get(id);
      button.setAttribute('aria-label', (playing ? 'Pause ' : 'Play ') + clip.title + (state.favourites.has(id) ? ', favourite' : ''));
    });
    if(sampler){
      sampler.display(selected,active);
      for(const pad of $('sb-pads').children){
        pad.classList.toggle('is-playing',active && pad.dataset.clipId===selected.id);
      }
    }
    const queuePlaying = state.machine && !audio.paused;
    $('sb-play-queue').innerHTML = icon(queuePlaying ? 'pause' : 'play') + ' <span>' + (queuePlaying ? 'Pause Queue' : 'Play Queue') + '</span>';
    const partyButton = $('sb-party');
    if(partyButton){
    partyButton.setAttribute('aria-pressed', String(state.party));
    partyButton.classList.toggle('is-active', state.party);
    partyButton.innerHTML = state.party
      ? icon('stop') + ' <span>Stop Party Parrot</span>'
      : '🎉 Party Parrot';
    }
    $('sb-queue-thirty').disabled = !state.clips.length;
    $('sb-queue').querySelectorAll('.sb-queue-item').forEach((li) => li.classList.toggle('is-current', state.machine && Number(li.dataset.index) === state.machineIndex));
  }
  let handledErrorToken = -1;
  function handlePlaybackError(token, error) {
    if (token !== state.requestedToken || handledErrorToken === token) return;
    handledErrorToken = token;
    if (error?.name === 'NotAllowedError') {
      stopPlayback('Playback blocked');
      playbackNotice('Playback was blocked. Tap a pad or Play Queue to try again.');
      return;
    }
    if (balancedSource && state.playing) {
      // If a derived asset is missing or cannot decode, retry the untouched MP3 once.
      void playClip(state.playing, state.machine, state.party, true);
      return;
    }
    if (state.party) {
      state.partyFailures++;
      if (state.partyFailures >= state.clips.length) { stopPlayback('Party Parrot stopped because the sounds could not be loaded.'); playbackNotice('Could not load the recordings. Check your connection and try again.'); }
      else playNextParty();
    } else {
      stopPlayback('Could not play this sound. Please try another.');
      playbackNotice('Could not play this sound. Check your connection or try another recording.');
    }
  }
  async function playClip(id, asMachine = false, asParty = false, originalFallback = false) {
    const clip = state.byId.get(id); if (!clip) return;
    const token = ++state.requestedToken;
    playbackNotice();
    delete root.dataset.waiting;
    audio.pause(); state.playing = id; state.selected = id;
    if (!asMachine) { state.machine = false; state.machineIndex = -1; }
    if (!asParty) { state.party = false; state.partyDeck = []; state.partyRound = 0; }
    balancedSource = balancedAvailable && normalise && !originalFallback;
    audio.src = fullUrl(balancedSource ? 'audio-balanced-v1/' + clip.id + '.mp3' : clip.src); audio.load();
    // The listener can open SB-1 or save a favourite before playback starts.
    $('sb-progress').style.width = '0%';
    updatePlayingUI();
    try {
      await audio.play();
      if (token !== state.requestedToken) return;
      state.partyFailures = 0;
      if (originalFallback) playbackNotice('Balanced audio could not load. Playing the original recording.');
      status((state.party ? 'Party Parrot: ' : 'Playing ') + clip.title);
    } catch (error) { handlePlaybackError(token, error); return; }
    updatePlayingUI(); renderQueue();
  }
  function stopPlayback(message = 'Playback stopped') {
    playbackNotice();
    state.requestedToken++; balancedSource = false; audio.pause(); audio.removeAttribute('src'); audio.load();
    state.playing = null; state.machine = false; state.machineIndex = -1;
    state.party = false; state.partyDeck = []; state.partyRound = 0; state.partyLast = null; state.partyFailures = 0;
    $('sb-progress').style.width = '0%'; status(message); updatePlayingUI(); renderQueue();
  }
  function togglePlay(id) {
    // Manually selecting a chirp leaves Party Parrot mode, even if it is the currently playing sound.
    if (state.party) { void playClip(id); return; }
    if (state.playing === id) { if (!audio.paused) { audio.pause(); state.machine = false; status('Paused ' + state.byId.get(id).title); updatePlayingUI(); return; } const token = state.requestedToken; audio.play().then(() => { if (token === state.requestedToken) { playbackNotice(); updatePlayingUI(); } }).catch(error => handlePlaybackError(token, error)); return; }
    void playClip(id);
  }
  function playNextParty() {
    if (!state.party || !state.clips.length) return;
    if (!state.partyDeck.length) {
      const nextDeck = shuffle(state.clips.map((clip) => clip.id));
      // No immediate repeat at the boundary between two shuffled passes.
      if (nextDeck.length > 1 && nextDeck[0] === state.partyLast) {
        const swapAt = 1 + Math.floor(Math.random() * (nextDeck.length - 1));
        [nextDeck[0], nextDeck[swapAt]] = [nextDeck[swapAt], nextDeck[0]];
      }
      state.partyDeck = nextDeck;
      state.partyRound++;
    }
    const id = state.partyDeck.shift();
    state.partyLast = id;
    void playClip(id, false, true);
  }
  function toggleParty() {
    if (state.party) { stopPlayback('Party Parrot stopped'); return; }
    if (!state.clips.length) { status('Sounds are still loading.'); return; }
    stopPlayback('Starting Party Parrot');
    state.party = true;
    playNextParty();
  }
  function fillQueueToThirty() {
    if (!state.clips.length) return;
    const wanted = Math.max(0, 30 - state.queue.length);
    if (!wanted) { status('Your queue already has 30 or more sounds.'); return; }
    const existing = new Set(state.queue);
    const picks = shuffle(state.clips.filter((c) => !existing.has(c.id))).slice(0, wanted).map((c) => c.id);
    state.queue.push(...picks);
    renderQueue();
    status(picks.length + ' random sounds added to your queue');
  }
  function playQueueFrom(index) {
    if (index < 0 || index >= state.queue.length) { stopPlayback('Queue finished'); return; }
    $('sb-queue-details').open = true;
    state.machine = true; state.machineIndex = index; void playClip(state.queue[index], true);
  }
  function renderQueue() {
    const list = $('sb-queue'); list.replaceChildren();
    if (state.queue.length === 0) { const li = document.createElement('li'); li.className = 'sb-queue-placeholder'; li.innerHTML = "Add sounds using the + buttons."; list.append(li); }
    state.queue.forEach((id, index) => {
      const clip = state.byId.get(id); if (!clip) return;
      const li = document.createElement('li'); li.className = 'sb-queue-item'; li.dataset.index = String(index); if (state.machine && index === state.machineIndex) li.classList.add('is-current');
      const number = document.createElement('span'); number.className = 'sb-queue-index'; number.textContent = String(index + 1).padStart(2, '0');
      const label = document.createElement('span'); label.className = 'sb-queue-text'; label.textContent = clip.title;
      const remove = document.createElement('button'); remove.className = 'sb-queue-remove'; remove.dataset.removeIndex = String(index); remove.title = 'Remove ' + clip.title; remove.setAttribute('aria-label', 'Remove ' + clip.title + ' from queue'); remove.type = 'button'; setIcon(remove, 'close');
      li.append(number,label,remove); list.append(li);
    });
    $('sb-queue-count').textContent = humanCount(state.queue.length);
    const queueLabel = 'View Queue (' + state.queue.length + ')';
    $('sb-view-queue').querySelector('.sb-button-label').textContent = queueLabel;
    if ($('sb-queue-link')) $('sb-queue-link').textContent = queueLabel;
    for (const id of ['sb-play-queue', 'sb-shuffle', 'sb-clear']) $(id).disabled = state.queue.length === 0;
    $('sb-queue-thirty').disabled = state.clips.length === 0;
    updatePlayingUI();
  }
  root.addEventListener('click', (event) => {
    const button = event.target.closest('button[data-action]'); if (!button) return;
    const {action, id} = button.dataset;
    if (!state.byId.has(id)) return;
    if (action === 'play') togglePlay(id);
    if (action === 'add') addToQueue([id]);
    if (action === 'favourite') {
      state.favourites.has(id) ? state.favourites.delete(id) : state.favourites.add(id); saveFavourites();
      // Keep bank positions and focus intact when favouriting a clip.
      root.querySelectorAll('button[data-action="favourite"]').forEach(b => {
        if (b.dataset.id === id) { b.setAttribute('aria-pressed', String(state.favourites.has(id))); setIcon(b, state.favourites.has(id) ? 'hearted' : 'heart'); }
      });
      if (state.filter === 'favourites') { const libraryFocus = $('sb-clips').contains(document.activeElement); renderCards(); if (libraryFocus) $('sb-search').focus(); }
      else $('sb-fav-count').textContent = String(state.favourites.size);
      updatePlayingUI();
      status('Favourites updated');
    }
  });
  $('sb-randomise').addEventListener('click', randomiseBank);
  $('sb-bank-mode').addEventListener('change', randomiseBank);
  $('sb-queue-bank').addEventListener('click', () => addToQueue(bank.filter(Boolean).map(c => c.id)));
  $('sb-save-bank').addEventListener('click', saveBank);
  function openQueue(){
    $('sb-queue-details').open = true;
    $('sb-machine-heading').scrollIntoView({block:'start'});
    $('sb-queue-details').querySelector('summary').focus({preventScroll:true});
  }
  $('sb-view-queue').addEventListener('click',openQueue);
  $('sb-queue-link')?.addEventListener('click',openQueue);
  $('sb-queue').addEventListener('click', (event) => {
    const button = event.target.closest('button[data-remove-index]'); if (!button) return;
    const index = Number(button.dataset.removeIndex);
    state.queue.splice(index, 1);
    if (state.machine) { if (index < state.machineIndex) state.machineIndex--; else if (index === state.machineIndex) { stopPlayback('Current queue item removed'); return; } }
    renderQueue();
  });
  $('sb-random')?.addEventListener('click', () => { if (state.clips.length) { const id = state.clips[Math.floor(Math.random() * state.clips.length)].id; void playClip(id); } });
  $('sb-surprise')?.addEventListener('click', () => { if (!state.clips.length) return; state.queue = shuffle(state.clips).slice(0, 10).map((c) => c.id); renderQueue(); playQueueFrom(0); });
  $('sb-queue-thirty').addEventListener('click', fillQueueToThirty);
  $('sb-party')?.addEventListener('click', toggleParty);
  $('sb-stop').addEventListener('click', () => stopPlayback());
  // Collapse the transport without interrupting playback or selection.
  $('sb-hide-player')?.addEventListener('click', () => {
    $('sb-player').hidden = true;
    $('sb-show-player').hidden = false;
    $('sb-show-player').focus({preventScroll:true});
  });
  $('sb-show-player')?.addEventListener('click', () => {
    $('sb-player').hidden = false;
    $('sb-show-player').hidden = true;
    $('sb-hide-player').focus({preventScroll:true});
  });
  $('sb-play-queue').addEventListener('click', () => {
    if (!state.queue.length) return;
    if (state.machine && !audio.paused) { audio.pause(); updatePlayingUI(); status('Queue paused'); return; }
    if (state.machine && audio.paused && state.playing) { const token = state.requestedToken; audio.play().then(() => { if (token === state.requestedToken) { playbackNotice(); updatePlayingUI(); status('Queue resumed'); } }).catch(error => handlePlaybackError(token, error)); return; }
    playQueueFrom(0);
  });
  $('sb-shuffle').addEventListener('click', () => { stopPlayback('Queue shuffled'); state.queue = shuffle(state.queue); renderQueue(); });
  $('sb-clear').addEventListener('click', () => { stopPlayback('Queue cleared'); state.queue = []; renderQueue(); });
  volumeInput.addEventListener('input', (event) => {
    const requested = Number(event.target.value) / 100;
    try { audio.volume = requested; } catch (_) {}
    if (Math.abs(audio.volume - requested) > 0.01) {
      volumeInput.closest('label').hidden = true;
      $('sb-device-volume').hidden = false;
    }
  });
  $('sb-library-category').addEventListener('change', renderCards);
  $('sb-search').addEventListener('input', (event) => { state.query = event.target.value.trim().toLowerCase(); renderCards(); });
  root.querySelectorAll('[data-filter]').forEach(button => button.addEventListener('click', () => {
    state.filter = sampler && state.filter === 'favourites' ? 'all' : button.dataset.filter;
    $('sb-library-category').value = 'all';
    root.querySelectorAll('[data-filter]').forEach(b => {
      const on = b.dataset.filter === state.filter;
      b.classList.toggle('is-active',on);
      b.setAttribute('aria-pressed',String(on));
    });
    renderCards();
  }));
  audio.addEventListener('timeupdate', () => { $('sb-progress').style.width = (audio.duration && Number.isFinite(audio.duration) ? 100*audio.currentTime/audio.duration : 0) + '%'; });
  audio.addEventListener('play', updatePlayingUI); audio.addEventListener('pause', updatePlayingUI);
  audio.addEventListener('ended', () => {
    if (state.party) playNextParty();
    else if (state.machine && state.machineIndex + 1 < state.queue.length) playQueueFrom(state.machineIndex + 1);
    else stopPlayback(state.machine ? 'Queue finished' : 'Chirp finished');
  });
  audio.addEventListener('error', () => { if (audio.src && audio.error) handlePlaybackError(state.requestedToken, audio.error); });
  const params=new URLSearchParams(location.search);
  if(!sampler) root.dataset.panel=params.has('all')?'all':'listen';
  let studioPattern;
  // SU-1's stock MIDI sketch predates generated flags. Only convert its
  // unedited parts, leaving custom notes and local recordings protected.
  const sketchNames=['Kick sketch','Snare sketch','Hat sketch','Percussion','Bass line','Chords','Lead','Accent'];
  function sketchRow(row,i){
    return row?.type==='midi' && row.id==='t'+(i+1) && row.name===sketchNames[i] &&
      row.program===0 && row.channel===i+1 && row.events.length>0 &&
      row.events.every(e=>e.note===36+i*5 && e.velocity===100 && e.gateTicks===60 && e.tick%120===0);
  }
  function fillSketch(){
    if(!studioPattern?.tracks.some(sketchRow))return;
    const used=new Set(bank.filter(Boolean).map(c=>c.id));
    const percussion=['Clicks','Crunches','Rustles'];
    const pool=shuffle(state.clips.filter(c=>c.duration<=1.5 && !used.has(c.id) &&
      c.categories.some(group=>percussion.includes(group))));
    for(let i=0;i<padCount;i++){
      if(!bank[i] && !protectedPad(i) && pool.length)bank[i]=pool.pop();
    }
  }
  const protectedPad=i=>{
    const row=studioPattern?.tracks[i];
    return row && !sketchRow(row,i) && row.sample?.source!=='soundborb' && (row.sample || row.events.length);
  };
  const target=$('sb-target');
  for(let i=1;i<=padCount;i++)target.add(new Option('Pad '+i,String(i-1)));
  $('sb-assign').onclick=()=>{
    const clip=state.byId.get(state.selected);
    if(!clip){status('Play a sound to select it first');return;}
    const index=Number(target.value);
    if(protectedPad(index)){$('sb-assigned').textContent='Choose an empty pad. SU-1 uses that row.';return;}
    bank[index]=clip;
    fillSketch();
    renderBank();
    $('sb-assigned').textContent=numberLabel(clip)+' → Pad '+(index+1);
    for(let offset=1;offset<=padCount;offset++){
      const next=(index+offset)%padCount;
      if(!target.options[next].disabled){target.selectedIndex=next;break;}
    }
    sampler?.markTarget();
  };
  function startStudio(){
    window.MMS?.mount('sb',{
      catalogue:()=>state.clips,
      read(project){
        const ids=Array.from({length:padCount},(_,i)=>bank[i]?.id||null);
        const profile=normaliseInput.checked?'balanced':'original';
        if(!ids.some(Boolean))return;
        const source=structuredClone(project.pattern);
        source?.tracks.forEach((row,i)=>{
          if(!ids[i] || !sketchRow(row,i))return;
          row.events=row.events.map(({tick,velocity})=>({tick,velocity,generated:true}));
          delete row.channel;
          delete row.program;
          row.type='sample';
          row.sample={source:'soundborb',id:ids[i],profile};
          row.name=ids[i];
        });
        const next=MMS.build(source,ids,profile);
        next.tracks.forEach(t=>{
          if(t.sample?.source==='soundborb' && t.name===t.sample.id){
            const clip=state.byId.get(t.sample.id);
            t.name=clip.name;
          }
        });
        project.pattern=StepUpExchange.importPattern(JSON.stringify(next));
      },
      load(project){
        studioPattern=project.pattern;
        const ids=MMS.slots(project.pattern);
        if(!ids.some(Boolean)){
          bank=[];state.selected=null;renderBank();
          if(studioPattern?.tracks.some(sketchRow))return 'Set a sound to fill the other pads with percussion and keep your beat.';
          return target.disabled?'All pads are in use by SU-1.':'Play a recording and assign it to an empty pad.';
        }
        if(ids.some(id=>id&&!state.byId.has(id)))throw Error('Recording no longer available.');
        bank=ids.map(id=>state.byId.get(id));
        state.selected=bank.find(Boolean)?.id;
        normalise=project.pattern.tracks.find(t=>t.sample?.source==='soundborb').sample.profile==='balanced';
        normaliseInput.checked=normalise&&balancedAvailable;
        renderBank();
        return 'Your beat stays in place when you swap a sound.';
      }
    });
  }
  async function init() {
    try {
      const optionalLoudness = fetch(root.dataset.loudness, {cache:'no-cache'}).then(r => r.ok ? r.json() : null).catch(() => null);
      const responses = await Promise.all([root.dataset.manifest, root.dataset.tags].map(url => fetch(url, {cache:'no-cache'})));
      if (responses.some(r => !r.ok)) throw Error('Catalogue or classifications unavailable');
      const [data, tags] = await Promise.all(responses.map(r => r.json()));
      if (!Array.isArray(data.clips) || !Array.isArray(tags.categories) || tags.version !== 1 || !tags.clips || typeof tags.clips !== 'object') throw Error('Invalid catalogue');
      if (!tags.categories.length || tags.categories.length > padCount || new Set(tags.categories).size !== tags.categories.length || tags.categories.some(c => typeof c !== 'string' || !c)) throw Error('Invalid categories');
      if (Object.keys(tags.clips).length !== data.clips.length || new Set(data.clips.map(c => c.id)).size !== data.clips.length) throw Error('Catalogue mismatch');
      const numbers = new Set(); const approved = [];
      for (const clip of data.clips) {
        const tag = Object.prototype.hasOwnProperty.call(tags.clips, clip.id) && tags.clips[clip.id];
        if (!tag || !Number.isInteger(tag.number) || tag.number < 1 || numbers.has(tag.number) || !['keep','exclude'].includes(tag.disposition) || !Array.isArray(tag.categories) || new Set(tag.categories).size !== tag.categories.length || tag.categories.some(c => !tags.categories.includes(c))) throw Error('Invalid clip classification');
        numbers.add(tag.number);
        if (tag.disposition === 'exclude') { if (tag.categories.length) throw Error('Excluded sound has tags'); continue; }
        if (!tag.categories.length || clip.src !== 'audio/' + clip.id + '.mp3' || !Number.isFinite(clip.duration) || clip.duration <= 0 || !Array.isArray(clip.waveform) || !clip.waveform.length || clip.waveform.some(w => !Number.isFinite(w) || w < 0)) throw Error('Invalid playable clip');
        const sound=window.SoundBorbNames?.lookup(clip.id,tag.number);
        const label=sound?.label || tag.categories.join(' / ');
        const prefix=numberLabel(tag);
        approved.push({...clip, number: tag.number, label, name:prefix+' '+label,
          categories:sound?[sound.group]:tag.categories, legacyTags:[...tag.categories,...(sound?.aliases||[])].join(' '), title:prefix+' - '+label});
      }
      if (!approved.length) throw Error('No playable clips');
      const used=new Set(approved.flatMap(c=>c.categories));
      const order=[...(window.SoundBorbNames?.groups||[]),...tags.categories];
      categories.push(...[...new Set(order)].filter(cat=>used.has(cat)));
      state.clips = approved.sort((a,b) => a.number - b.number);
      state.byId = new Map(state.clips.map((c) => [c.id,c]));
      const loudness = await optionalLoudness;
      balancedAvailable = Boolean(loudness && loudness.version === 1 && loudness.profile === 'balanced' &&
        loudness.manifest_sha256 === tags.manifest_sha256 && loudness.clips &&
        Object.keys(loudness.clips).length === approved.length &&
        approved.every(c => Object.prototype.hasOwnProperty.call(loudness.clips, c.id) &&
          Number.isFinite(loudness.clips[c.id].gain_db)));
      normaliseInput.disabled = !balancedAvailable;
      normaliseInput.checked = balancedAvailable && normalise;
      $('sb-normalise-note').textContent = balancedAvailable ? 'Applies to the next recording.' : 'Balanced audio unavailable. Original recordings will play.';
      state.favourites = new Set([...state.favourites].filter(id => state.byId.has(id)));
      for (const cat of categories) { const opt = document.createElement('option'); opt.value = cat; opt.textContent = cat; $('sb-bank-mode').append(opt); const libraryOpt = opt.cloneNode(); libraryOpt.textContent = cat + ' (' + state.clips.filter(c => c.categories.includes(cat)).length + ')'; $('sb-library-category').append(libraryOpt); }
      $('sb-library-category').options[0].textContent = 'All Categories (' + state.clips.length + ')';
      $('sb-library-category').value = sampler?'all':categories[0]; $('sb-library-category').disabled = false;
      $('sb-bank-mode').disabled = false; $('sb-randomise').disabled = false;
      renderCards(); renderQueue(); randomiseBank();
      if(sampler && state.byId.has(params.get('clip')) && !params.has('mms')){
        bank[0]=state.byId.get(params.get('clip'));state.selected=bank[0].id;renderBank();
      }
      startStudio(); status(humanCount(state.clips.length) + ' ready');
    } catch (error) { $('sb-clips').textContent = 'Sorry, the chirps could not load. Please refresh this page.'; $('sb-count').textContent = 'Unavailable'; $('sb-pad-count').textContent = 'Unavailable'; $('sb-bank-note').textContent = 'Unable to load the approved catalogue.'; $('sb-bank-note').hidden = false; status('Failed to load chirps: ' + error.message); }
  }
  void init();
})();
