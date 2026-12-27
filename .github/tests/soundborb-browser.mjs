// Run against the real generated Jekyll site: node .github/tests/soundborb-browser.mjs _site
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { chromium } from 'playwright';
import { visualArtifacts, captureFailure, captureOpenPages } from './browser-diagnostics.mjs';
const captureVisuals = visualArtifacts();
const screenshotDir = path.resolve('soundborb-preview');

const root = path.resolve(process.argv[2] || '_site');
const types = {'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.json':'application/json','.mp3':'audio/mpeg','.jxl':'image/jxl','.woff2':'font/woff2','.png':'image/png','.svg':'image/svg+xml'};
const server = http.createServer(async (req,res) => {
  try {
    const url = new URL(req.url, 'http://localhost');
    let file = path.resolve(root, '.' + decodeURIComponent(url.pathname));
    if (file !== root && !file.startsWith(root + path.sep)) throw Error('Invalid path');
    if ((await fs.stat(file)).isDirectory()) file = path.join(file, 'index.html');
    const data = await fs.readFile(file);
    res.writeHead(200, {'Content-Type':types[path.extname(file)] || 'application/octet-stream', 'Content-Length':data.length});
    res.end(data);
  } catch { res.writeHead(404); res.end('Not found'); }
});
await new Promise(resolve => server.listen(0,'127.0.0.1',resolve));
const origin = 'http://127.0.0.1:' + server.address().port;
let browser;
try {
  browser = await chromium.launch({headless:true, args:['--enable-features=JXL']});
  const page = await browser.newPage({viewport:{width:1100,height:850}});
  const errors = [];
  const externalSoundRequests = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('request', req => { if (/channelchirp\.com|font-awesome/i.test(req.url())) externalSoundRequests.push(req.url()); });
  await page.addInitScript(() => {
    window.__sbPlayed = [];
    const original = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function (...args) {
      if (/\/soundborb\/audio(?:-balanced-v1)?\//.test(this.src)) {
        const media = this;
        this.addEventListener('playing', () => window.__sbPlayed.push({src:media.currentSrc || media.src, duration:media.duration}), {once:true});
      }
      return original.apply(this,args);
    };
  });
  const load = async () => {
    await page.goto(origin + '/chirp/soundborb/?all');
    await page.waitForFunction(() => document.querySelector('#sb-queue-thirty') && !document.querySelector('#sb-queue-thirty').disabled);
    assert.equal(await page.locator('#sb-count').textContent(), '137 of 471 sounds');
    assert.equal(await page.locator('html').getAttribute('data-theme'), 'bird');
  };
  const stop = async () => { await page.locator('#sb-stop').click(); await page.waitForFunction(() => document.querySelector('#sb-now-label').textContent === 'Selected Sound' && !document.querySelector('#soundborb .is-playing')); };
  const played = async (count) => page.waitForFunction(n => window.__sbPlayed.length >= n && window.__sbPlayed.at(-1).duration > 0, count, {timeout:20000});
  await load();
  // Full previews are opt-in; failed checks capture the active page before closing.
  if (captureVisuals) await fs.mkdir(screenshotDir, {recursive:true});
  await page.evaluate(async () => { await document.fonts.ready; });
  assert.equal(await page.locator('#soundborb img').count(),0,'No flock portraits on Soundborb');
  const sidebarPalette = await page.locator('.sidebar-mode-bird [data-chirp-random-shuffle]').evaluate(el => {
    const s = getComputedStyle(el);
    return [s.backgroundColor, s.color, s.borderTopColor];
  });
  for (const id of ['random','surprise','party','randomise','queue-bank','save-bank','view-queue']) {
    const palette = await page.locator('#sb-' + id).evaluate(el => {
      const s = getComputedStyle(el);
      return [s.backgroundColor, s.color, s.borderTopColor];
    });
    assert.deepEqual(palette, sidebarPalette, id + ' shares the sidebar button palette');
  }
  const randomBorb = page.locator('#sb-random');
  assert.equal(await randomBorb.evaluate(el => getComputedStyle(el).backgroundColor), 'rgb(231, 245, 228)', 'Random Borb uses a pale green background for parrot visibility');
  assert.equal(await randomBorb.evaluate(el => getComputedStyle(el).color), 'rgb(23, 102, 13)');
  await randomBorb.hover();
  assert.equal(await randomBorb.evaluate(el => getComputedStyle(el).backgroundColor), 'rgb(214, 236, 205)', 'Random Borb retains pale green hover');
  await page.mouse.move(0, 0);
  assert.equal(await page.locator('#sb-pads .sb-waveform').count(),0);
  assert.doesNotMatch(await page.locator('#soundborb').innerText(), /categories represented/);
  assert.equal(await page.locator('footer').count(),1);
  assert.equal(await page.locator('#soundborb > .sb-panel').count(),4);
  const panels = await page.locator('#soundborb > .sb-panel').evaluateAll(els => els.map(el => { const r=el.getBoundingClientRect(), s=getComputedStyle(el); return {top:r.top,bottom:r.bottom,background:s.backgroundColor,border:s.borderLeftWidth}; }));
  assert.ok(panels.every(p => p.background === 'rgb(255, 255, 255)' && p.border === '4px'));
  assert.ok(panels.slice(1).every((p,i) => p.top-panels[i].bottom >= 12));
  assert.equal((await page.locator('.sidebar-mode-bird [data-chirp-random-shuffle] .sidebar-action-link__label').textContent()).trim(),'Randomise');
  assert.equal((await page.locator('.sidebar-mode-bird [data-chirp-random-shuffle] .sidebar-action-link__icon').textContent()).trim(),'🎲');
  assert.equal((await page.locator('.sidebar-mode-mcretro .archive-all-link .sidebar-action-link__label').textContent()).trim(),'Browse All Archives');
  assert.equal(await page.locator('#soundborb .sb-credit').count(),0);
  assert.equal(await page.locator('#sb-machine-heading').textContent(),'Play Queue');
  assert.equal(await page.locator('#sb-library-heading').textContent(),'Sound Library');
  assert.doesNotMatch(await page.locator('#soundborb').innerText(), /[—–·]/u);
  await page.locator('#sb-queue-details summary').click();
  for (const selector of ['.sb-random-toolbar button','.sb-queue-toolbar button','.sb-tabs button']) {
    const boxes = await page.locator('#soundborb '+selector).evaluateAll(els => els.map(el => { const r=el.getBoundingClientRect(); return {center:r.x+r.width/2,width:r.width,y:r.y}; }));
    assert.ok(boxes.length >= (selector === '.sb-tabs button' ? 2 : 3));
    assert.ok(boxes.every(b => Math.abs(b.width-boxes[0].width)<1 && Math.abs(b.y-boxes[0].y)<1), selector+' should have equal-width items in a row');
    const step=boxes[1].center-boxes[0].center;
    assert.ok(boxes.slice(1).every((b,i) => Math.abs(b.center-boxes[i].center-step)<1), selector+' should have even spacing');
  }
  await page.locator('#sb-queue-details summary').click();
  const checkFooterGap = async (label) => {
    const gap = await page.evaluate(() => {
      const wrapper = document.querySelector('.site-content');
      const footer = document.querySelector('.site-footer--chirp');
      const sidebar = document.querySelector('.sidebar-mode-bird .chirp-return');
      const card = document.querySelector('#soundborb');
      const bottom = Math.max(sidebar.getBoundingClientRect().bottom, card.getBoundingClientRect().bottom);
      return {padding:getComputedStyle(wrapper).paddingBottom, gap:footer.getBoundingClientRect().top-bottom};
    });
    assert.equal(gap.padding,'40px',label+' shared footer padding');
    assert.ok(gap.gap >= 39 && gap.gap <= 42,label+' visual footer gap: '+JSON.stringify(gap));
    console.log(label+' footer gap: '+gap.gap+'px');
  };
  // Exercise the actual content-width breakpoints, not just device names.
  const columnCounts = new Set();
  const verifyPadGeometry = async () => {
    const layout = await page.locator('#sb-pads').evaluate(grid => {
      const rect = el => { const r = el.getBoundingClientRect(); return {x:r.x,y:r.y,w:r.width,h:r.height,right:r.right,bottom:r.bottom}; };
      return {width:grid.getBoundingClientRect().width, columns:getComputedStyle(grid).gridTemplateColumns.split(' ').length,
        overflow:grid.scrollWidth > grid.clientWidth + 1,
        pads:[...grid.querySelectorAll('.sb-pad')].map(p => {
          const play=p.querySelector('.sb-play'), top=p.querySelector('.sb-pad-top'), number=p.querySelector('.sb-pad-number'), duration=p.querySelector('.sb-pad-duration'), icon=p.querySelector('.sb-play-icon'), category=p.querySelector('.sb-pad-category');
          return {pad:rect(p),play:rect(play),top:rect(top),number:rect(number),duration:rect(duration),icon:rect(icon),category:rect(category),actions:[...p.querySelectorAll('.sb-card-actions button')].map(rect),
            radius:parseFloat(getComputedStyle(p).borderTopLeftRadius), iconSize:parseFloat(getComputedStyle(icon).fontSize), categorySize:parseFloat(getComputedStyle(category).fontSize),
            overflow:[play,top,category].some(el=>el.scrollWidth>el.clientWidth+1 || el.scrollHeight>el.clientHeight+1)};
        })};
    });
    assert.equal(layout.columns,layout.width>=580?4:layout.width>=310?3:2);
    columnCounts.add(layout.columns);
    assert.equal(layout.overflow,false);
    assert.equal(layout.pads.length,12);
    for (const p of layout.pads) {
      assert.ok(p.radius>=8 && p.play.h>=112 && p.iconSize>p.categorySize,'Rounded tactile play face with prominent icon');
      assert.ok(!p.overflow,'Pad text fits: '+JSON.stringify(p));
      assert.ok(p.number.right<=p.duration.x+1 && p.number.x<p.duration.x,'ID and duration occupy opposite top corners');
      assert.ok(p.top.bottom<=p.icon.y+1 && p.icon.bottom<=p.category.y+1,'Metadata, play icon, and category are stacked');
      assert.ok(Math.abs(p.icon.x+p.icon.w/2-(p.play.x+p.play.w/2))<1,'Icon centred horizontally');
      assert.ok(Math.abs(p.category.x+p.category.w/2-(p.play.x+p.play.w/2))<1,'Category centred horizontally');
      assert.equal(p.actions.length,2);
      assert.ok(p.actions.every(a=>a.h>=44 && a.w>=44 && a.y>=p.play.bottom-1),'Separate 44px action targets');
      assert.ok(Math.abs(p.actions[0].w-p.actions[1].w)<1 && Math.abs(p.actions[0].h-p.actions[1].h)<1,'Equal action targets');
    }
  };
  for (const width of [320,390,520,768,1100]) {
    await page.setViewportSize({width,height:850});
    await verifyPadGeometry();
  }
  assert.deepEqual([...columnCounts].sort(),[2,3,4],'All three responsive pad layouts exercised');
  const padFace = page.locator('#sb-pads .sb-play').first();
  assert.equal(await padFace.evaluate(el=>getComputedStyle(el).backgroundColor),'rgb(247, 248, 246)');
  assert.equal(await padFace.locator('..').evaluate(el=>getComputedStyle(el).borderTopColor),'rgb(104, 117, 104)');
  assert.equal(await page.locator('#sb-pads .sb-card-fav').first().evaluate(el=>getComputedStyle(el).backgroundColor),'rgb(255, 255, 255)');
  assert.equal(await page.locator('#sb-clips .sb-library-number').first().evaluate(el=>getComputedStyle(el).backgroundColor),'rgb(247, 248, 246)');
  assert.equal(await page.locator('[data-filter="favourites"]').evaluate(el=>getComputedStyle(el).backgroundColor),'rgb(247, 248, 246)');
  const verifyLibrary = async () => {
    const layout = await page.locator('.sb-library-controls').evaluate(el => {
      const fields=[...el.children].map(f=>{const r=f.getBoundingClientRect(),s=getComputedStyle(f);return {y:r.y,h:r.height,w:r.width,font:s.fontFamily,size:s.fontSize,border:s.borderTopColor};});
      return {width:el.getBoundingClientRect().width, fields, overflow:el.scrollWidth>el.clientWidth+1};
    });
    assert.equal(layout.fields.length,2);
    assert.equal(layout.overflow,false);
    const [a,b]=layout.fields;
    assert.ok(a.h>=44 && b.h>=44 && a.font===b.font && a.size===b.size && a.border===b.border);
    assert.equal(a.border,'rgb(104, 117, 104)');
    if(layout.width>=440) assert.ok(Math.abs(a.y-b.y)<1 && Math.abs(a.w-b.w)<1);
    else assert.ok(b.y>a.y && Math.abs(a.w-b.w)<1);
  };
  const verifyBankControls = async () => {
    const geometry=await page.locator('.sb-sampler').evaluate(el=>{
      const rect=e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height};};
      return {width:el.querySelector('.sb-bank-controls').getBoundingClientRect().width,bank:[...el.querySelector('.sb-bank-controls').children].map(rect),actions:[...el.querySelector('.sb-bank-actions').children].map(rect),overflow:el.querySelector('.sb-bank-controls').scrollWidth>el.querySelector('.sb-bank-controls').clientWidth+1,
        icons:[...el.querySelectorAll('.sb-pad .sb-play-icon svg,.sb-card-actions svg')].map(rect)};
    });
    const [select,random]=geometry.bank;
    assert.ok(select.h>=44 && Math.abs(select.h-random.h)<1,'Bank field and randomise match heights');
    assert.equal(geometry.overflow,false);
    if(geometry.width<=500)assert.ok(random.y>select.y&&Math.abs(select.w-random.w)<1,'Stack full-width bank controls before clipping');
    else assert.ok(Math.abs(select.y-random.y)<1);
    if(geometry.width>265)assert.ok(geometry.actions.every(a=>Math.abs(a.h-geometry.actions[0].h)<1&&Math.abs(a.w-geometry.actions[0].w)<1&&Math.abs(a.y-geometry.actions[0].y)<1),'Equal bank actions');
    assert.equal(geometry.icons.length,36);
    assert.ok(geometry.icons.every(i=>i.w>=22&&i.h>=22),'Consistent readable vector icons');
  };
  await verifyLibrary();
  await verifyBankControls();
  await page.setViewportSize({width:390,height:844});
  await verifyBankControls();
  await verifyLibrary();
  await page.setViewportSize({width:1100,height:850});
  assert.equal(await page.locator('#sb-library-count').count(),0);
  assert.equal(await page.locator('#sb-bank-mode').getAttribute('aria-label'),'Sample Bank');
  assert.equal(await page.locator('#sb-search').getAttribute('aria-label'),'Search sounds');
  assert.equal(await page.locator('#sb-library-category').getAttribute('aria-label'),'Category');
  for(const [id,label] of [['randomise','🎲 Randomise Pads'],['queue-bank','📥 Queue Bank'],['save-bank','💾 Export Bank'],['view-queue','📋 View Queue (0)']]) assert.equal(await page.locator('#sb-'+id).textContent(),label);
  if (captureVisuals) await page.locator('.sb-library').screenshot({path:path.join(screenshotDir,'library-desktop.png'),animations:'disabled'});
  await padFace.hover();
  assert.equal(await padFace.evaluate(el=>getComputedStyle(el).backgroundColor),'rgb(214, 236, 205)');
  await page.mouse.move(0,0);
  if (captureVisuals) await page.locator('.sb-sampler').screenshot({path:path.join(screenshotDir,'sampler-desktop.png'),animations:'disabled'});
  await page.setViewportSize({width:390,height:844});
  if (captureVisuals) await page.locator('.sb-sampler').screenshot({path:path.join(screenshotDir,'sampler-mobile.png'),animations:'disabled'});
  await page.setViewportSize({width:1100,height:850});
  await checkFooterGap('Desktop');
  if (captureVisuals) await page.screenshot({path:path.join(screenshotDir,'desktop.png'),animations:'disabled',fullPage:true});
  await page.setViewportSize({width:390,height:844});
  await checkFooterGap('Mobile');
  if (captureVisuals) await page.screenshot({path:path.join(screenshotDir,'mobile.png'),animations:'disabled',fullPage:true});
  await page.setViewportSize({width:1100,height:850});
  const tags = JSON.parse(await fs.readFile(path.join(root,'chirp/soundborb/tags.json'),'utf8'));
  const manifest = JSON.parse(await fs.readFile(path.join(root,'chirp/soundborb/clips.json'),'utf8'));
  const byId = new Map(manifest.clips.map(c=>[c.id,c]));
  const catalogue = await page.evaluate(tags => Object.fromEntries(Object.entries(tags.clips)
    .map(([id,t]) => [id, SoundBorbNames.lookup(id,t.number)])), tags);
  const groups = await page.evaluate(()=>SoundBorbNames.groups);
  assert.equal(groups.length,11);
  for (const [id,t] of Object.entries(tags.clips)) {
    if (t.disposition==='exclude') assert.equal(catalogue[id],null);
    else {
      assert.ok(groups.includes(catalogue[id].group));
      assert.match(catalogue[id].name,/^#\d{3} [A-Za-z]+ [A-Za-z]+$/);
    }
  }
  const verifyPadLabels = async () => {
    const cards = await page.locator('#sb-pads .sb-pad').evaluateAll(pads=>pads.map(p=>({id:p.dataset.clipId,number:p.querySelector('.sb-pad-number').textContent,duration:p.querySelector('.sb-pad-duration').textContent,category:p.querySelector('.sb-pad-category').textContent})));
    for (const p of cards) {
      assert.equal(p.number,'#'+String(tags.clips[p.id].number).padStart(3,'0'));
      assert.equal(p.category,catalogue[p.id].label);
      assert.equal(p.duration,byId.get(p.id).duration.toFixed(1)+'s');
    }
  };
  const bankIds = async () => page.locator('#sb-pads .sb-pad').evaluateAll(els => els.map(el => el.dataset.clipId));
  const verifyMix = async () => {
    const ids = await bankIds();
    await verifyPadLabels();
    assert.equal(ids.length,12);
    assert.equal(new Set(ids).size,12);
    assert.ok(ids.every(id => tags.clips[id].disposition === 'keep'));
    assert.deepEqual([...new Set(ids.map(id => catalogue[id].group))].sort(), [...groups].sort());
  };
  await verifyMix();
  for (let i=0;i<5;i++) { await page.locator('#sb-randomise').click(); await verifyMix(); }
  await page.locator('#sb-bank-mode').selectOption('Chirps');
  assert.ok((await bankIds()).every(id => catalogue[id].group==='Chirps'));
  await page.locator('#sb-queue-bank').click();
  assert.equal(await page.locator('#sb-queue-count').textContent(),'12 sounds');
  assert.equal(await page.locator('#sb-view-queue').textContent(),'📋 View Queue (12)');
  await page.locator('#sb-randomise').click();
  assert.equal(await page.locator('#sb-queue-count').textContent(),'12 sounds','Randomisation preserves queue');
  await page.locator('#sb-view-queue').click();
  await page.locator('#sb-clear').click();
  assert.equal(await page.locator('#sb-clips .sb-library-number').count(),137);
  await page.locator('#sb-library-category').selectOption('all');
  assert.equal(await page.locator('#sb-clips .sb-library-number').count(),471);
  assert.equal(await page.locator('#sb-count').textContent(),'471 sounds');
  const excluded = Object.values(tags.clips).find(tag => tag.disposition === 'exclude');
  await page.locator('#sb-search').fill('#' + excluded.number);
  assert.equal(await page.locator('#sb-clips .sb-library-number').count(),0);
  await page.locator('#sb-search').fill('double kiss');
  assert.equal(await page.locator('#sb-clips [data-id="chirperz-101"]').count(),1);
  await page.locator('#sb-search').fill('beep-boop-001');
  await page.waitForFunction(() => document.querySelectorAll('#sb-clips .sb-library-number').length === 1);
  assert.equal(await page.locator('#sb-count').textContent(),'1 of 471 sounds');
  await page.evaluate(() => { document.activeElement.blur(); window.scrollTo(0,0); });
  await page.waitForFunction(() => window.scrollY === 0);
  if (captureVisuals) await page.screenshot({path:path.join(screenshotDir,'desktop-search.png'),animations:'disabled',fullPage:true});
  await page.locator('#sb-clips .sb-library-number').click();
  await played(1);
  assert.equal(await page.locator('#sb-normalise').isChecked(),true);
  assert.match(await page.evaluate(() => window.__sbPlayed[0].src), /audio-balanced-v1\/beep-boop-001\.mp3$/);
  await stop();
  await page.locator('#sb-normalise').uncheck();
  await page.locator('#sb-clips .sb-library-number').click();
  await played(2);
  assert.match(await page.evaluate(() => window.__sbPlayed.at(-1).src), /audio\/beep-boop-001\.mp3$/);
  await stop();
  await page.locator('#sb-selected-fav').click();
  assert.equal(await page.locator('#sb-fav-count').textContent(),'1');
  await load();
  assert.equal(await page.locator('#sb-normalise').isChecked(),false,'Original loudness preference persists');
  await page.locator('[data-filter="favourites"]').click();
  assert.equal(await page.locator('#sb-clips .sb-library-number').count(),1);
  await page.locator('#sb-clips .sb-library-number').click();
  await played(1);
  assert.match(await page.evaluate(() => window.__sbPlayed[0].src), /beep-boop-001\.mp3$/);
  await stop();
  await page.locator('#sb-normalise').check();
  await page.route('**/audio-balanced-v1/beep-boop-001.mp3',route => route.abort());
  await page.locator('#sb-clips .sb-library-number').click();
  await played(2);
  assert.match(await page.evaluate(() => window.__sbPlayed.at(-1).src), /audio\/beep-boop-001\.mp3$/);
  assert.match(await page.locator('#sb-audio-error').textContent(), /Playing the original recording/);
  await stop();
  await page.unroute('**/audio-balanced-v1/beep-boop-001.mp3');
  await page.locator('#sb-hide-player').click();
  assert.equal(await page.locator('#sb-player').isVisible(),false);
  assert.equal(await page.locator('#sb-show-player').isVisible(),true);
  await page.locator('#sb-show-player').click();
  assert.equal(await page.locator('#sb-player').isVisible(),true);
  assert.match(await page.locator('#sb-now-title').textContent(), /^#001 - /);
  await page.locator('[data-filter="all"]').click();
  await page.locator('#sb-view-queue').click();
  await page.locator('#sb-queue-thirty').click();
  assert.equal(await page.locator('#sb-queue .sb-queue-item').count(),30);
  assert.equal(await page.locator('#sb-queue-count').textContent(),'30 sounds');
  const firstQueue = await page.locator('#sb-queue .sb-queue-item .sb-queue-text').allTextContents();
  await page.locator('#sb-queue-thirty').click();
  assert.deepEqual(await page.locator('#sb-queue .sb-queue-item .sb-queue-text').allTextContents(),firstQueue);
  await page.locator('#sb-queue .sb-queue-remove').first().click();
  assert.equal(await page.locator('#sb-queue .sb-queue-item').count(),29);
  await page.locator('#sb-queue-thirty').click();
  assert.equal(await page.locator('#sb-queue .sb-queue-item').count(),30);
  assert.deepEqual((await page.locator('#sb-queue .sb-queue-item .sb-queue-text').allTextContents()).slice(0,29),firstQueue.slice(1));
  await page.evaluate(() => { document.activeElement.blur(); window.scrollTo(0,0); });
  if (captureVisuals) await page.screenshot({path:path.join(screenshotDir,'desktop-queue.png'),animations:'disabled',fullPage:true});
  let n = await page.evaluate(() => window.__sbPlayed.length);
  await page.locator('#sb-play-queue').click();
  await played(n+1);
  await stop();
  await page.locator('#sb-clear').click();
  assert.equal(await page.locator('#sb-queue-count').textContent(),'0 sounds');
  n = await page.evaluate(() => window.__sbPlayed.length);
  await page.locator('#sb-surprise').click();
  await played(n+1);
  assert.equal(await page.locator('#sb-queue .sb-queue-item').count(),10);
  await stop();
  n = await page.evaluate(() => window.__sbPlayed.length);
  await page.locator('#sb-party').click();
  await played(n+2);
  assert.equal(await page.locator('#sb-party').getAttribute('aria-pressed'),'true');
  await page.locator('#sb-hide-player').click();
  n = await page.evaluate(() => window.__sbPlayed.length);
  await played(n+1);
  assert.equal(await page.locator('#sb-player').isVisible(),false);
  await page.locator('#sb-show-player').click();
  assert.equal(await page.locator('#sb-party').getAttribute('aria-pressed'),'true');
  await stop();
  assert.equal(await page.locator('#sb-party').getAttribute('aria-pressed'),'false');
  n = await page.evaluate(() => window.__sbPlayed.length);
  await page.locator('#sb-random').click();
  await played(n+1);
  await stop();
  // Check keyboard activation, independent actions, partial banks and export.
  await page.setViewportSize({width:1100,height:850});
  await page.locator('#sb-view-queue').click();
  await page.locator('#sb-clear').click();
  assert.equal(await page.locator('#sb-queue-count').textContent(),'0 sounds');
  await page.locator('#sb-bank-mode').selectOption('mix');
  const id = (await bankIds()).sort((a,b)=>byId.get(b).duration-byId.get(a).duration)[0];
  const pad = page.locator('#sb-pads .sb-pad').filter({has:page.locator('button[data-action="play"][data-id="'+id+'"]')});
  const play = pad.locator('.sb-play');
  const fav = pad.locator('.sb-card-fav');
  const add = pad.locator('.sb-queue-add');
  await play.focus();
  await page.keyboard.press('Tab');
  assert.ok(await fav.evaluate(el=>el===document.activeElement && el.matches(':focus-visible')),'Keyboard focus moves from pad to favourite');
  const wasFavourite = await fav.getAttribute('aria-pressed');
  await page.keyboard.press('Space');
  assert.notEqual(await fav.getAttribute('aria-pressed'),wasFavourite);
  await page.keyboard.press('Space');
  assert.equal(await fav.getAttribute('aria-pressed'),wasFavourite);
  await page.keyboard.press('Tab');
  assert.ok(await add.evaluate(el=>el===document.activeElement));
  await page.keyboard.press('Enter');
  assert.equal(await page.locator('#sb-queue-count').textContent(),'1 sound');
  assert.equal(await play.getAttribute('aria-pressed'),'false','Queue action does not play the pad');
  await page.locator('#sb-view-queue').click();
  await page.locator('#sb-clear').click();
  n = await page.evaluate(()=>window.__sbPlayed.length);
  await page.mouse.move(0,0);
  await play.press('Enter');
  await played(n+1);
  assert.ok(await play.evaluate(el=>el.getAttribute('aria-pressed')==='true' && el.closest('.sb-pad').classList.contains('is-playing') && getComputedStyle(el).backgroundColor==='rgb(24, 119, 12)'),'Active pad uses darker playback colour');
  await stop();
  await page.locator('#sb-bank-mode').selectOption('favourites');
  assert.equal(await page.locator('#sb-pads > *').count(),12);
  assert.equal(await page.locator('#sb-pads .sb-pad-empty').count(),11);
  await verifyPadLabels();
  const exported = page.waitForEvent('download');
  await page.locator('#sb-save-bank').click();
  const download = await exported;
  assert.equal(download.suggestedFilename(),'soundborb-bank.json');
  const bank = JSON.parse(await fs.readFile(await download.path(),'utf8'));
  assert.equal(bank.format,'soundborb-sample-bank');
  assert.equal(bank.version,1);
  assert.equal(bank.slots.length,12);
  assert.deepEqual(bank.slots,[...(await bankIds()),...Array(11).fill(null)]);
  // A separate touch-enabled context starts with independent favourites.
  const touch = await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
  try {
    await touch.goto(origin+'/chirp/soundborb/?all');
    await touch.waitForFunction(()=>document.querySelectorAll('#sb-pads .sb-pad').length===12);
    await touch.locator('#sb-pads .sb-card-fav').first().tap();
    assert.equal(await touch.locator('#sb-pads .sb-card-fav').first().getAttribute('aria-pressed'),'true');
    await touch.locator('#sb-pads .sb-queue-add').first().tap();
    assert.equal(await touch.locator('#sb-queue-count').textContent(),'1 sound');
    assert.equal(await touch.locator('#sb-pads .sb-play').first().getAttribute('aria-pressed'),'false');
  } catch (error) {
    await captureFailure(touch,screenshotDir,'soundborb-touch-failure');
    throw error;
  } finally { await touch.close(); }
  await page.setViewportSize({width:375,height:812});

  assert.ok(await page.evaluate(() => document.querySelector('#soundborb').scrollWidth <= document.querySelector('#soundborb').clientWidth + 1), 'Soundborb must fit narrow screens');
  // Listening is independent. Carry the selected recording to the new instrument.
  await page.goto(origin+'/chirp/listen/?from=bookmark#soundborb');
  await page.waitForURL(origin+'/chirp/soundborb/?from=bookmark#soundborb');
  await page.waitForSelector('#sb-clips button');
  assert.equal(await page.locator('#sb-volume').inputValue(),'100');
  assert.equal(await page.locator('.sb-random-toolbar button').count(),3);
  assert.equal(await page.locator('[data-panel-choice]').count(),0);
  await page.locator('#sb-queue-link').click();
  assert.ok(await page.locator('#sb-queue-details').evaluate(e=>e.open));
  for (const width of [1440, 860, 375]) {
    await page.setViewportSize({width, height:850});
    const [left, right] = await page.evaluate(() => {
      const rect = selector => document.querySelector(selector).getBoundingClientRect();
      const header = rect('.logo-area');
      const main = rect('#soundborb');
      const sidebar = rect('.sidebar');
      return [main.left - header.left, Math.max(main.right, sidebar.right) - header.right];
    });
    assert.ok(Math.abs(left) <= 1 && Math.abs(right) <= 1, 'SoundBorb aligns with the masthead at '+width);
  }
  await page.locator('#sb-clips button').first().click();
  await played(1);
  assert.equal(await page.locator('#sb-pads').isVisible(), false);
  assert.equal(await page.locator('#mms').count(), 0);
  const chosenClip = await page.locator('#sb-selected-play').getAttribute('data-id');
  await page.locator('#open-sampler').click();
  await page.waitForSelector('#mms:not([inert])');
  assert.equal(new URL(page.url()).pathname, '/projects/sb-1/');
  const pads = page.locator('#sb-pads .sb-pad');
  assert.equal(await pads.count(), 12);
  assert.equal(await pads.first().getAttribute('data-clip-id'), chosenClip);
  await pads.first().click();
  await played(1);
  const filter = page.locator('[data-filter="favourites"]');
  await filter.click();
  assert.equal(await filter.getAttribute('aria-pressed'),'true');
  await filter.click();
  assert.equal(await filter.getAttribute('aria-pressed'),'false');
  assert.deepEqual(externalSoundRequests,[]);
  assert.deepEqual(errors,[]);
  console.log('Soundborb Chromium playback, favourites persistence, queues, Party Parrot, search and narrow layout passed.');
} catch (error) {
  await captureOpenPages(browser,screenshotDir,'soundborb');
  throw error;
} finally {
  if (browser) await browser.close();
  await new Promise(resolve => server.close(resolve));
}
