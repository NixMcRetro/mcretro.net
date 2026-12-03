// Run against the real generated Jekyll site: node .github/tests/soundborb-browser.mjs _site
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { chromium } from 'playwright';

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
      if (this.src.includes('/chirp/soundborb/audio/')) {
        const media = this;
        this.addEventListener('playing', () => window.__sbPlayed.push({src:media.currentSrc || media.src, duration:media.duration}), {once:true});
      }
      return original.apply(this,args);
    };
  });
  const load = async () => {
    await page.goto(origin + '/chirp/soundborb/');
    await page.waitForFunction(() => document.querySelector('#sb-queue-thirty') && !document.querySelector('#sb-queue-thirty').disabled);
    assert.equal(await page.locator('#sb-count').textContent(), '471 sounds');
    assert.equal(await page.locator('html').getAttribute('data-theme'), 'bird');
  };
  const stop = async () => { await page.locator('#sb-stop').click(); await page.waitForFunction(() => document.querySelector('#sb-now-label').textContent === 'Selected Sound' && !document.querySelector('#soundborb .is-playing')); };
  const played = async (count) => page.waitForFunction(n => window.__sbPlayed.length >= n && window.__sbPlayed.at(-1).duration > 0, count, {timeout:20000});
  await load();
  // Capture the actual PR build before interactive assertions, so failures still
  // leave a visual record. No preview is published to production.
  const screenshotDir = path.resolve('soundborb-preview');
  await fs.mkdir(screenshotDir, {recursive:true});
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
  await checkFooterGap('Desktop');
  await page.screenshot({path:path.join(screenshotDir,'desktop.png'),animations:'disabled',fullPage:true});
  await page.setViewportSize({width:390,height:844});
  await checkFooterGap('Mobile');
  await page.screenshot({path:path.join(screenshotDir,'mobile.png'),animations:'disabled',fullPage:true});
  await page.setViewportSize({width:1100,height:850});
  const tags = JSON.parse(await fs.readFile(path.join(root,'chirp/soundborb/tags.json'),'utf8'));
  const bankIds = async () => page.locator('#sb-pads .sb-pad').evaluateAll(els => els.map(el => el.dataset.clipId));
  const verifyMix = async () => {
    const ids = await bankIds();
    assert.equal(ids.length,12);
    assert.equal(new Set(ids).size,12);
    assert.ok(ids.every(id => tags.clips[id].disposition === 'keep'));
    assert.deepEqual([...new Set(ids.flatMap(id => tags.clips[id].categories))].sort(), [...tags.categories].sort());
  };
  await verifyMix();
  for (let i=0;i<5;i++) { await page.locator('#sb-randomise').click(); await verifyMix(); }
  await page.locator('#sb-bank-mode').selectOption('Chirps');
  assert.ok((await bankIds()).every(id => tags.clips[id].categories.includes('Chirps')));
  await page.locator('#sb-queue-bank').click();
  assert.equal(await page.locator('#sb-queue-count').textContent(),'12 sounds');
  await page.locator('#sb-randomise').click();
  assert.equal(await page.locator('#sb-queue-count').textContent(),'12 sounds','Randomisation preserves queue');
  await page.locator('#sb-view-queue').click();
  await page.locator('#sb-clear').click();
  assert.equal(await page.locator('#sb-clips .sb-library-number').count(),106);
  await page.locator('#sb-library-category').selectOption('all');
  assert.equal(await page.locator('#sb-clips .sb-library-number').count(),471);
  const excluded = Object.values(tags.clips).find(tag => tag.disposition === 'exclude');
  await page.locator('#sb-search').fill('#' + excluded.number);
  assert.equal(await page.locator('#sb-clips .sb-library-number').count(),0);
  await page.locator('#sb-search').fill('beep-boop-001');
  await page.waitForFunction(() => document.querySelectorAll('#sb-clips .sb-library-number').length === 1);
  await page.evaluate(() => { document.activeElement.blur(); window.scrollTo(0,0); });
  await page.waitForFunction(() => window.scrollY === 0);
  await page.screenshot({path:path.join(screenshotDir,'desktop-search.png'),animations:'disabled',fullPage:true});
  await page.locator('#sb-clips .sb-library-number').click();
  await played(1);
  assert.match(await page.evaluate(() => window.__sbPlayed[0].src), /beep-boop-001\.mp3$/);
  await stop();
  await page.locator('#sb-selected-fav').click();
  assert.equal(await page.locator('#sb-fav-count').textContent(),'1');
  await load();
  await page.locator('[data-filter="favourites"]').click();
  assert.equal(await page.locator('#sb-clips .sb-library-number').count(),1);
  await page.locator('#sb-clips .sb-library-number').click();
  await played(1);
  assert.match(await page.evaluate(() => window.__sbPlayed[0].src), /beep-boop-001\.mp3$/);
  await stop();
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
  await page.screenshot({path:path.join(screenshotDir,'desktop-queue.png'),animations:'disabled',fullPage:true});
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
  await page.setViewportSize({width:375,height:812});
  assert.ok(await page.evaluate(() => document.querySelector('#soundborb').scrollWidth <= document.querySelector('#soundborb').clientWidth + 1), 'Soundborb must fit narrow screens');
  assert.deepEqual(externalSoundRequests,[]);
  assert.deepEqual(errors,[]);
  console.log('Soundborb Chromium playback, favourites persistence, queues, Party Parrot, search and narrow layout passed.');
} finally {
  if (browser) await browser.close();
  await new Promise(resolve => server.close(resolve));
}
