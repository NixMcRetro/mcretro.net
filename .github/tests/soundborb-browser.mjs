// Run against the real generated Jekyll site: node .github/tests/soundborb-browser.mjs _site
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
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
    assert.equal(await page.locator('#sb-count').textContent(), '509 sounds');
    assert.equal(await page.locator('html').getAttribute('data-theme'), 'bird');
  };
  const stop = async () => { await page.locator('#sb-stop').click(); await page.waitForFunction(() => document.querySelector('#sb-now-title').textContent === 'Choose a sound'); };
  const played = async (count) => page.waitForFunction(n => window.__sbPlayed.length >= n && window.__sbPlayed.at(-1).duration > 0, count, {timeout:20000});
  await load();
  // Capture the actual PR build before interactive assertions, so failures still
  // leave a visual record. No preview is published to production.
  const screenshotDir = path.resolve('soundborb-preview');
  await fs.mkdir(screenshotDir, {recursive:true});
  await page.evaluate(async () => { await document.fonts.ready; await Promise.all([...document.querySelectorAll('#soundborb img')].map(async img => { img.loading = 'eager'; try { await img.decode(); } catch {} })); });
  console.log('Portrait decode: ' + JSON.stringify(await page.locator('#soundborb img').evaluateAll(imgs => imgs.map(img => ({src:img.getAttribute('src'),width:img.naturalWidth,height:img.naturalHeight})))));
  // Chromium's bundled build may not include JPEG XL. For the visual
  // preview only, route the three existing portraits through a lossless
  // decode; the generated site and its production JXL assets stay untouched.
  const missingPortraits = await page.locator('#soundborb img').evaluateAll(imgs => imgs.filter(img => !img.naturalWidth).map(img => img.getAttribute('src')));
  if (missingPortraits.length) {
    const converted = new Map();
    for (const src of missingPortraits) {
      assert.match(src, /^\/assets\/images\/2018\/01\/chirp-flock\/(pudge|tillie|chip)\.jxl$/);
      const png = path.join(screenshotDir,path.basename(src,'.jxl')+'.png');
      execFileSync('djxl',[path.join(root,src.slice(1)),png],{stdio:'inherit'});
      converted.set(src,await fs.readFile(png));
      await fs.unlink(png);
    }
    await page.route('**/assets/images/2018/01/chirp-flock/*.jxl',async route => {
      const src = new URL(route.request().url()).pathname;
      if (converted.has(src)) await route.fulfill({status:200,contentType:'image/png',body:converted.get(src)});
      else await route.continue();
    });
    await page.reload();
    await page.waitForFunction(() => !document.querySelector('#sb-queue-thirty').disabled);
    await page.evaluate(async () => { await document.fonts.ready; await Promise.all([...document.querySelectorAll('#soundborb img')].map(async img => { img.loading = 'eager'; await img.decode(); })); });
    console.log('Preview uses PNG decoding of existing JXL portraits; website files unchanged.');
  }
  assert.ok(await page.locator('#soundborb img').evaluateAll(imgs => imgs.every(img => img.naturalWidth > 0)));
  assert.equal(await page.locator('footer').count(),1);
  assert.equal(await page.locator('#soundborb > .sb-panel').count(),3);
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
  for (const selector of ['.sb-flock a','.sb-random-toolbar button','.sb-queue-toolbar button','.sb-tabs button']) {
    const boxes = await page.locator('#soundborb '+selector).evaluateAll(els => els.map(el => { const r=el.getBoundingClientRect(); return {center:r.x+r.width/2,width:r.width,y:r.y}; }));
    assert.ok(boxes.length >= (selector === '.sb-tabs button' ? 2 : 3));
    assert.ok(boxes.every(b => Math.abs(b.width-boxes[0].width)<1 && Math.abs(b.y-boxes[0].y)<1), selector+' should have equal-width items in a row');
    const step=boxes[1].center-boxes[0].center;
    assert.ok(boxes.slice(1).every((b,i) => Math.abs(b.center-boxes[i].center-step)<1), selector+' should have even spacing');
  }
  const checkFooterGap = async (label) => {
    const gap = await page.evaluate(() => {
      const wrapper = document.querySelector('.site-content');
      const footer = document.querySelector('.site-footer--chirp');
      const sidebar = document.querySelector('.sidebar-mode-bird .chirp-return');
      const card = document.querySelector('#soundborb .sb-library');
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
  assert.ok(await page.locator('#soundborb .sb-group').count() > 1);
  await page.locator('#sb-search').fill('beep-boop-001');
  await page.waitForFunction(() => document.querySelectorAll('#soundborb .sb-card').length === 1);
  assert.doesNotMatch(await page.locator('#soundborb').innerText(), /[—–·]/u);
  await page.evaluate(() => { document.activeElement.blur(); window.scrollTo(0,0); });
  await page.waitForFunction(() => window.scrollY === 0);
  await page.screenshot({path:path.join(screenshotDir,'desktop-search.png'),animations:'disabled',fullPage:true});
  await page.locator('#soundborb .sb-card-fav').click();
  assert.equal(await page.locator('#sb-fav-count').textContent(),'1');
  await load();
  await page.locator('[data-filter="favourites"]').click();
  assert.equal(await page.locator('#soundborb .sb-card').count(),1);
  await page.locator('#soundborb .sb-play').click();
  await played(1);
  assert.match(await page.evaluate(() => window.__sbPlayed[0].src), /beep-boop-001\.mp3$/);
  await stop();
  await page.locator('[data-filter="all"]').click();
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
