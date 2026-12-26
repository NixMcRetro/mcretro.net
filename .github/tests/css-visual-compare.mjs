// Compare old/new CSS on identical, real generated Jekyll markup.
// External requests, motion and random draws are controlled only in the test.
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs/promises';
import {readFileSync} from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {execFileSync} from 'node:child_process';
import {chromium} from 'playwright';
import { visualArtifacts, captureFailure } from './browser-diagnostics.mjs';
import { websiteCaseSelected } from './browser-suites.mjs';

const root = path.resolve(process.argv[2] || '_site');
const currentOnly = process.argv[3] === '--current';
const websiteScope = currentOnly ? (process.env.WEBSITE_SCOPE || 'full') : 'full';
const captureVisuals = !currentOnly || visualArtifacts();
const base = currentOnly ? 'HEAD' : process.argv[3];
if (!base) throw Error('Usage: node .github/tests/css-visual-compare.mjs _site --current|BASE_COMMIT');
const output = path.resolve(process.argv[4] || 'css-comparison');
if (captureVisuals) await fs.mkdir(output,{recursive:true});
const sheets = [
  'assets/css/style.css','assets/css/overrides.css','assets/css/page-components.css','assets/css/dialup.css','assets/css/bird-theme.css',
  'assets/css/channel-chirp.css','assets/css/sticky-navigation.css','chirp/soundborb/soundborb.css'
];
const imageTemp = await fs.mkdtemp(path.join(os.tmpdir(),'css-compare-jxl-'));
const decoded = new Map();
const originals = new Map(sheets.map(p=>{
  // The baseline may predate this extracted sheet; its rules then live in
  // style.css and overrides.css. Serve an empty sheet at the new link.
  if(['assets/css/dialup.css','assets/css/page-components.css'].includes(p)&&!execFileSync('git',['ls-tree','--name-only',base,'--',p]).toString().trim())return ['/'+p,Buffer.alloc(0)];
  return ['/'+p,execFileSync('git',['show',base+':'+p])];
}));
// This comparison normally serves candidate markup to both CSS versions.
// A pre-fix footer template rendered no Chirp footer on shared articles.
// Reconstruct just that old markup contract when comparing with such a base.
const legacySearchArrows = !execFileSync('git',['show',base+':assets/css/overrides.css']).toString().includes('.pagefind-ui__result-nested .pagefind-ui__result-link::before');
const nestSplashMigration = !execFileSync('git',['show',base+':assets/css/channel-chirp.css']).toString().includes('chirp-home-crossfade');
const returnAlignmentMigration = !execFileSync('git',['show',base+':assets/css/channel-chirp.css']).toString().includes('Centre the Return link between the two green dividers');
const sharedChromeMigration = !execFileSync('git',['show',base+':assets/css/channel-chirp.css']).toString().includes('Shared sidebar geometry comes from McRetro');
const compactSearchMigration = !execFileSync('git',['show',base+':assets/css/page-components.css']).toString().includes('Compact count spacing:');
const loadMoreMigration = !originals.get('/assets/css/page-components.css').toString().includes('Shared Load More Results control:');
const birdSearchBorderMigration = !originals.get('/assets/css/channel-chirp.css').toString().includes('The wrapper owns the border and fill');
const controlsSearchMigration = !originals.get('/assets/css/page-components.css').toString().includes('Search inputs use the locally available regular Montserrat weight.');
const searchPolishMigration = !execFileSync('git',['show',base+':assets/css/page-components.css']).toString().includes('Keep the button entirely inside the input border');
const searchAlignmentMigration = !execFileSync('git',['show',base+':assets/css/page-components.css']).toString().includes('Shared search geometry:');
const stableSearchHoverMigration = !execFileSync('git',['show',base+':assets/css/page-components.css']).toString().includes('Reserve the accent width even at rest');
const sharedSearchMigration = !execFileSync('git',['show',base+':assets/js/channel-chirp-filter.js']).toString().includes("filters: {chirp: 'released'}");
const legacyAltaVistaSearch = !execFileSync('git',['show',base+':search/index.html']).toString().includes('altavista-search-heading');
const legacySharedFooter = /\{% if page\.channel_chirp == true %\}/.test(
  execFileSync('git',['show',base+':_includes/footer.html']).toString());
const types = {'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8',
  '.js':'text/javascript; charset=utf-8','.json':'application/json','.mp3':'audio/mpeg',
  '.jxl':'image/jxl','.woff2':'font/woff2','.png':'image/png','.svg':'image/svg+xml',
  '.gif':'image/gif','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.wasm':'application/wasm'};
const server = http.createServer(async (req,res)=>{
  try {
    const url=new URL(req.url,'http://localhost');
    let file=path.resolve(root,'.'+decodeURIComponent(url.pathname));
    if(file!==root&&!file.startsWith(root+path.sep))throw Error('Invalid path');
    if((await fs.stat(file)).isDirectory())file=path.join(file,'index.html');
    const data=await fs.readFile(file);
    res.writeHead(200,{'Content-Type':types[path.extname(file)]||'application/octet-stream','Content-Length':data.length});
    res.end(data);
  } catch {res.writeHead(404);res.end('Not found');}
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const origin='http://127.0.0.1:'+server.address().port;
const cases=[
  {name:'light-home',theme:'light',route:'/'},
  {name:'dark-home',theme:'dark',route:'/'},
  {name:'light-blog',theme:'light',route:'/blog/'},
  {name:'dark-blog',theme:'dark',route:'/blog/'},
  ...(currentOnly ? ['light','dark'].map(theme=>({name:theme+'-month',theme,route:'/archive/2018/12/',standardMonth:true})) : []),
  {name:'light-search',theme:'light',route:'/search/',search:true},
  {name:'dark-search',theme:'dark',route:'/search/',search:true},
  {name:'bird-home',theme:'bird',route:'/chirp/'},
  {name:'bird-adventures',theme:'bird',route:'/chirp/adventures/'},
  {name:'bird-soundborb',theme:'bird',route:'/chirp/soundborb/?all',sound:true},
  {name:'bird-article',theme:'bird',route:'/apple-chips/'},
  ...(currentOnly ? [{name:'bird-short-adventure',theme:'bird',route:'/the-very-last-goodnight-chirpies/'}] : []),
  {name:'bird-archive',theme:'bird',route:'/chirp/archive/'},
  {name:'bird-month',theme:'bird',route:'/chirp/archive/2018/02/'},
  {name:'bird-about',theme:'bird',route:'/chirp/about/'},
  {name:'bird-diet',theme:'bird',route:'/chirp/diet/'},
  {name:'bird-search',theme:'bird',route:'/chirp/search/'},
  {name:'bird-open-menu',theme:'bird',route:'/chirp/',menu:true,mobileOnly:true},
  ...['light','dark'].flatMap(theme=>[
    {name:theme+'-about-open',theme,route:'/about/',panel:'My Internet History'},
    {name:theme+'-channels-open',theme,route:'/channels/',panel:'Nix McRetro'},
    {name:theme+'-goodies-open',theme,route:'/goodies/',panel:'File Server'},
    {name:theme+'-recipe',theme,route:'/recipes/mars-bar-slice/'},
    {name:theme+'-released-article',theme,route:'/apple-chips/'}
  ]),
  ...['light','dark'].flatMap(theme=>['explorer','wizard','setup','progress','connected','minimised'].map(modem=>({name:theme+'-dialup-'+modem,theme,route:'/projects/modem/',modem})))
];
const widths=[{name:'desktop',width:1100,height:850},{name:'mobile',width:390,height:844}];
const properties=['display','position','visibility','color','background-color','font-family','font-size','font-weight','line-height','text-transform','width','height','min-width','max-width','margin-top','margin-bottom','padding-top','padding-bottom','padding-left','padding-right','border-top-width','border-left-width','border-top-color','border-left-color','grid-template-columns','column-gap','row-gap','align-items','justify-content','overflow-x','overflow-y','opacity'];
const targets=['.site-header','.main-nav','.site-content','.content-area','.sidebar','.site-footer','.site-logo','.post-entry','.post-title','.post-meta','.pagefind-ui__button','#soundborb','.sb-panel','.sb-flock','.sb-flock a','.sb-heading-row','.sb-machine .sb-note','.sb-toolbar button','.sb-card','.sb-queue-item','.mcretro-modem-page','.mcretro-modem-explorer','.mcretro-modem-explorer-titlebar','.mcretro-modem-shortcut','.mcretro-modem-dialog','.mcretro-modem-card','.mcretro-modem-titlebar','.mcretro-modem-fields input','.mcretro-modem-controls button','.mcretro-modem-progress-message','.mcretro-modem-connected-layout','.mcretro-modem-connected-buttons button','.mcretro-modem-create-form','.mcretro-modem-taskbar','.theme-toggle','.nav-toggle','.main-nav a','.site-logo--bird','.bird-tagline','.nest-year-title','.nest-post-card','.nest-widget','.sidebar-mode-bird .widget','.post-full','.post-date','.chirp-profile','.chirp-flock-jump','.chirp-search-form','.archive-index-month','.about-running-cat','.channels-tv-art','.goodies-floppy-art','.goodies-floppy-frame','.channels-art','.about-panel[open]','.goodies-archive-button','.goodies-archive-actions','body[data-recipe-page="true"] .content-area > h2','body[data-recipe-page="true"] .media-caption','.chirp-view-invitation','.chirp-view-invitation a'];
async function verifyRestingSearchOutline(card, expectedColor, expectedFill) {
  const actual=await card.evaluate(el=>{
    const s=getComputedStyle(el);
    return [s.outlineColor,s.outlineWidth,s.outlineStyle,s.outlineOffset,s.backgroundColor];
  });
  assert.deepEqual(actual,[expectedColor,'1px','solid','-1px',expectedFill],'unhovered result has a distinct outline and subtle fill');
}
async function verifySearchDateOrder(page, selector, titleSelector, excerptSelector) {
  const dates=page.locator(selector);
  await dates.first().waitFor({state:'visible'});
  const checks=await dates.evaluateAll((elements,{titleSelector,excerptSelector})=>elements.map(date=>{
    const title=date.previousElementSibling, excerpt=date.nextElementSibling;
    if(!title?.matches(titleSelector)||!excerpt?.matches(excerptSelector))return false;
    const a=title.getBoundingClientRect(), b=date.getBoundingClientRect(), c=excerpt.getBoundingClientRect();
    const root=parseFloat(getComputedStyle(document.documentElement).fontSize);
    return Math.abs(b.top-a.bottom-.15*root)<1&&Math.abs(c.top-b.bottom-.45*root)<1;
  }),{titleSelector,excerptSelector});
  assert.ok(checks.length>0&&checks.every(Boolean),'dated results render title, date, excerpt with consistent gaps');
}
async function verifyLoadMore(page, button) {
  await button.waitFor({state:'visible',timeout:25000});
  await button.scrollIntoViewIfNeeded();
  await page.mouse.move(0,0);
  await button.evaluate(el=>el.blur());
  const measure = () => button.evaluate(el=>{
    const s=getComputedStyle(el), r=el.getBoundingClientRect();
    const parent=el.parentElement.getBoundingClientRect();
    return {
      rect:[r.x+window.scrollX,r.y+window.scrollY,r.width,r.height],
      leftOffset:Math.abs(r.x-parent.x),
      fontWeight:s.fontWeight, fontSize:s.fontSize, radius:s.borderRadius,
      outline:s.outlineStyle, transform:s.transform, shadow:s.boxShadow,
      decoration:s.textDecorationLine, background:s.backgroundColor
    };
  });
  const normal=await measure();
  assert.ok(normal.leftOffset<1,'Load More Results left-aligned within results column');
  assert.equal(normal.fontWeight,'700');
  assert.equal(normal.radius,'4px');
  assert.ok(normal.rect[3]>=44);
  assert.equal(normal.outline,'none');
  await button.hover();
  const hovered=await measure();
  assert.deepEqual(hovered.rect,normal.rect,'hover must not move or resize control');
  assert.notEqual(hovered.background,normal.background);
  assert.equal(hovered.outline,'none','pointer hover must not show a keyboard focus ring');
  assert.equal(hovered.transform,'none');
  assert.equal(hovered.shadow,'none');
  assert.equal(hovered.decoration,'none');
  await page.mouse.move(0,0);
}

async function verifyStableScrollbarLayout() {
  const browser = await chromium.launch({
    headless: true,
    ignoreDefaultArgs: ['--hide-scrollbars'],
    args: ['--disable-features=OverlayScrollbar']
  });
  try {
    const width = 1920;
    const page = await browser.newPage({viewport: {width, height: 1080}, colorScheme: 'light', reducedMotion: 'reduce'});
    await page.route('**/*', route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
    await page.goto(origin + '/about/', {waitUntil: 'load'});
    await page.evaluate(() => document.fonts.ready);
    const collapsedHeight = await page.evaluate(() => document.documentElement.scrollHeight);
    await page.setViewportSize({width, height: collapsedHeight + 60});

    const measure = () => page.evaluate(() => {
      const root = document.documentElement;
      const boxes = ['.header-inner', '.content-area'].map(selector => {
        const {x, width} = document.querySelector(selector).getBoundingClientRect();
        return [x, width];
      });
      return {boxes, overflows: root.scrollHeight > innerHeight, scrollbarWidth: innerWidth - root.clientWidth};
    });
    const collapsed = await measure();
    assert.equal(collapsed.overflows, false, 'the closed About page fits the viewport');

    const summary = page.locator('details.about-panel > summary').filter({hasText: 'My Internet History'});
    await summary.click();
    const expanded = await measure();
    assert.ok(expanded.overflows && expanded.scrollbarWidth > 0, 'opening About creates a classic scrollbar');
    assert.deepEqual(expanded.boxes, collapsed.boxes, 'the scrollbar preserves header and content alignment');

    await summary.click();
    const closed = await measure();
    assert.equal(closed.overflows, false, 'closing the panel removes vertical overflow');
    assert.deepEqual(closed.boxes, collapsed.boxes, 'closing the panel preserves header and content alignment');
  } finally {
    await browser.close();
  }
}

let browser;
let count=0;
const differences=[];
try{
  if (currentOnly && websiteCaseSelected('light-about-open', websiteScope)) {
    await verifyStableScrollbarLayout();
  }
  browser=await chromium.launch({headless:true});
  for(const scenario of cases)for(const viewport of widths){
    if(!websiteCaseSelected(scenario.name,websiteScope))continue;
    if(scenario.mobileOnly&&viewport.name!=='mobile')continue;
    if(currentOnly && scenario.sound)continue; // Dedicated Soundborb workflow covers this.
    const label=scenario.name+'-'+viewport.name;
    // Fresh paired renders can differ by a few antialiased pixels on Chromium.
    // Keep every attempt, require exact measured styles on every attempt,
    // and require at least one exact screenshot pair. Never use pixel tolerance.
    let matched=false;
    for(let attempt=1;attempt<=3;attempt++){
    const captures={};
    const suffix=attempt===1?'':'-retry'+(attempt-1);
    for(const variant of (currentOnly ? ['after'] : ['before','after'])){
      const context=await browser.newContext({viewport:{width:viewport.width,height:viewport.height},reducedMotion:'reduce',deviceScaleFactor:1,colorScheme:scenario.theme==='dark'?'dark':'light'});
      const page=await context.newPage();
      try {
      await page.addInitScript(theme=>{
        // Seed only the initial page of this fresh browser context, not each
        // navigation: otherwise the test overwrites the theme chosen by clicks.
        if(!localStorage.getItem('mcretro-theme')){
          localStorage.setItem('mcretro-theme',theme);
          localStorage.setItem('mcretro-last-standard-theme',theme==='dark'?'dark':'light');
        }
        let seed=117;
        Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
      },scenario.theme);
      await page.route('**/*',async route=>{
        const url=new URL(route.request().url());
        if(url.origin!==origin)return route.abort();
        if(variant==='before'&&legacySharedFooter&&route.request().resourceType()==='document'){
          const response=await route.fetch();
          if(response.ok()){
            let html=await response.text();
            if(/<html[^>]*data-chirp-article="true"/.test(html)&&
               !/<html[^>]*data-chirp-landing="true"/.test(html)){
              html=html.replace(/<footer class="site-footer site-footer--chirp"[^>]*>[\s\S]*?<\/footer>/,'');
              return route.fulfill({response,body:html});
            }
          }
          return route.fulfill({response});
        }
        if(variant==='before'&&originals.has(url.pathname))return route.fulfill({status:200,contentType:'text/css; charset=utf-8',body:originals.get(url.pathname)});
        // Bundled Chromium does not reliably decode JPEG XL. Decode the real
        // local asset identically for both variants, without changing the site.
        if(route.request().resourceType()==='image' && /\.jxl$/i.test(url.pathname)){
          const file=path.resolve(root,'.'+decodeURIComponent(url.pathname));
          assert.ok(file.startsWith(root+path.sep),'Invalid image path');
          if(!decoded.has(file)){
            const png=path.join(imageTemp,'image-'+decoded.size+'.png');
            execFileSync('djxl',[file,png],{stdio:'ignore'});
            decoded.set(file,readFileSync(png));
          }
          return route.fulfill({status:200,contentType:'image/png',body:decoded.get(file)});
        }
        return route.continue();
      });
      if(scenario.modem)await page.clock.install({time:new Date('2026-11-29T10:00:00Z')});
      await page.goto(origin+scenario.route,{waitUntil:'load'});
      assert.equal(await page.locator('html').getAttribute('data-theme'),scenario.theme,label+' theme');
      if(scenario.panel){
        const summary=page.locator('details.about-panel > summary').filter({hasText:scenario.panel});
        await summary.click();
        assert.equal(await summary.locator('..').getAttribute('open'),'');
      }
      if(scenario.menu){
        const toggle=page.locator('.nav-toggle');
        await toggle.click();
        assert.equal(await toggle.getAttribute('aria-expanded'),'true');
      }
      if(scenario.search){
        await page.locator('#search input').first().waitFor();
        await page.locator('#search input').first().fill('Sega');
        await page.locator('#search .pagefind-ui__button').first().waitFor({timeout:25000});
      }
      if(scenario.modem){
        const dial=page.locator('#mcretro-modem-page');
        await page.locator('.mcretro-modem-explorer').waitFor();
        if(scenario.modem==='wizard'){
          await page.locator('[data-modem-new]').click();
          await page.locator('#mcretro-modem-new-connection[open]').waitFor();
        }else if(scenario.modem!=='explorer'){
          await page.locator('[data-modem-launch][data-modem-target="blog-random"]').click();
          await dial.locator('[data-modem-setup]').waitFor();
          if(scenario.modem!=='setup'){
            await dial.locator('[data-modem-connect]').click();
            await dial.locator('[data-modem-progress]').waitFor();
            if(scenario.modem==='connected'||scenario.modem==='minimised'){
              // Skip Connection navigates away; advance the simulated dial timer instead.
              await page.clock.fastForward(60000);
              await dial.locator('[data-modem-connected]').waitFor();
              await dial.locator('[data-modem-details]').click();
              if(scenario.modem==='minimised'){
                await dial.locator('[data-modem-minimize]').click();
                await page.locator('#mcretro-modem-taskbar').waitFor();
              }
            }
          }
        }
      }
      if(scenario.sound){
        await page.waitForFunction(()=>!document.querySelector('#sb-queue-thirty').disabled);
        await page.locator('#sb-queue-thirty').click();
        await page.locator('#sb-search').fill('beep-boop-001');
        await page.waitForFunction(()=>document.querySelectorAll('#soundborb .sb-card').length===1);
      }
      await page.evaluate(async()=>{
        await document.fonts.ready;
        // Wait for images in the actual viewport before freezing animations.
        await Promise.all([...document.images].filter(img=>{
          const r=img.getBoundingClientRect();
          return r.bottom>0&&r.top<innerHeight&&r.right>0&&r.left<innerWidth;
        }).map(async img=>{img.loading='eager';try{await img.decode();}catch{}}));
        // Animated GIFs are still live even with reduced-motion CSS. Freeze
        // them to a neutral placeholder in both variants, preserving geometry.
        for(const img of document.images){
          if(!/\.gif(?:$|\?)/i.test(img.getAttribute('src')||''))continue;
          if(!img.complete)continue;
          const w=img.naturalWidth,h=img.naturalHeight;
          if(w&&h){const c=document.createElement('canvas');c.width=w;c.height=h;img.src=c.toDataURL();}
        }
      });
      await page.addStyleTag({content:'*,*::before,*::after{animation:none!important;transition:none!important;scroll-behavior:auto!important;caret-color:transparent!important}'});
      // Only the requested removal of decorative arrows is normalised in old
      // search screenshots. New markup/CSS is independently asserted below.
      if(variant==='before'&&legacySearchArrows&&scenario.search){
        await page.addStyleTag({content:'#search .pagefind-ui__result-nested .pagefind-ui__result-link::before{content:none!important}'});
      }
      await page.evaluate(()=>{document.activeElement?.blur();window.scrollTo(0,0);});
      await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
      // All geometry and selected computed styles are captured in stable DOM order.
      const styles=await page.evaluate(({targets,properties})=>targets.flatMap(selector=>[...document.querySelectorAll(selector)].filter(e=>e.getClientRects().length).slice(0,40).map((e,i)=>{
        const style=getComputedStyle(e),r=e.getBoundingClientRect();
        return {selector,i,rect:[r.x,r.y,r.width,r.height].map(n=>Math.round(n*100)/100),properties:Object.fromEntries(properties.map(p=>[p,style.getPropertyValue(p)]))};
      })),{targets,properties});
      if (variant==='after' && ['light-blog','dark-blog'].includes(scenario.name)) {
        const gaps = await page.evaluate(() => {
          const entries = [...document.querySelectorAll('.blog-list:not(.archive-blog-list):not(.chirp-blog-list) > .post-entry')];
          const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
          return {expected: rem * (innerWidth > 750 ? 1.5 : 1), entries: entries.slice(0,-1).map(entry => {
            const style = getComputedStyle(entry);
            const rect = entry.getBoundingClientRect();
            const row = entry.querySelector('.post-meta-row').getBoundingClientRect();
            const next = entry.nextElementSibling.querySelector('.post-title').getBoundingClientRect();
            const link = getComputedStyle(entry.querySelector('.read-more'));
            return {above: rect.bottom - parseFloat(style.borderBottomWidth) - row.bottom,
              below: next.top - rect.bottom, linkDisplay: link.display, linkMargin: link.marginBottom};
          })};
        });
        assert.ok(gaps.entries.length > 0, 'Blog contains post dividers');
        for (const gap of gaps.entries) {
          assert.ok(Math.abs(gap.above-gaps.expected)<1, 'Space above divider is compact: '+JSON.stringify(gap));
          assert.ok(Math.abs(gap.below-gaps.expected)<1, 'Space below divider is equal: '+JSON.stringify(gap));
          assert.equal(gap.linkDisplay,'inline','Continue reading stays in the excerpt line');
          assert.equal(gap.linkMargin,'0px','Continue reading adds no bottom margin');
        }
      }
      if (variant==='after' && scenario.theme==='bird') {
        // Compare common metrics against the reference sidebar on the same
        // page, without changing the stored theme or navigating.
        const parity = await page.evaluate(() => {
          const html=document.documentElement;
          const measure=mode=>{
            html.setAttribute('data-theme',mode);
            const sidebar=document.querySelector(mode==='bird'?'.sidebar-mode-bird':'.sidebar-mode-mcretro');
            const specs=[
              ['.widgettitle',['font-family','font-size','font-weight','line-height','letter-spacing','margin-bottom']],
              ['.search-widget',['margin-bottom','padding-top','padding-bottom','border-bottom-width']],
              ['.archive-widget',['margin-bottom','padding-top','padding-bottom','border-bottom-width']],
              ['.archive-calendar-nav',['min-height','grid-template-columns']],
              ['.archive-calendar-month',['min-height','padding-top','padding-bottom','line-height']],
              ['.inline-search-form input',['font-family','font-size','line-height','padding-top','padding-bottom']],
              ['.archive-all-link',['min-height','font-size','padding-top','padding-bottom']]
            ];
            const values=specs.map(([selector,props])=>{
              const style=getComputedStyle(sidebar.querySelector(selector));
              return [selector,props.map(p=>style.getPropertyValue(p))];
            });
            if(innerWidth>750) {
              const nav=getComputedStyle(document.querySelector('.main-nav'));
              values.push(['nav',[nav.paddingTop,nav.paddingBottom,nav.borderTopWidth,nav.borderBottomWidth]]);
            }
            return values;
          };
          const original=html.getAttribute('data-theme');
          try { return [measure('bird'),measure('light'),measure('dark')]; }
          finally { html.setAttribute('data-theme',original); }
        });
        assert.deepEqual(parity[0],parity[1],'Bird shared metrics match Light');
        assert.deepEqual(parity[0],parity[2],'Bird shared metrics match Dark');
      }
      if (variant==='after' && scenario.theme==='bird') {
        const row=page.locator('.sidebar-mode-bird .chirp-return');
        const geometry=await row.evaluate(el=>{
          const previous=el.previousElementSibling;
          const s=getComputedStyle(el);
          const r=el.getBoundingClientRect(), link=el.querySelector('a').getBoundingClientRect();
          const root=document.documentElement;
          return {landing:root.getAttribute('data-chirp-landing')==='true',
            article:root.getAttribute('data-chirp-article')==='true',
            rem:parseFloat(getComputedStyle(root).fontSize),
            before:r.top-previous.getBoundingClientRect().bottom,
            above:link.top-r.top,
            below:r.bottom-parseFloat(s.borderBottomWidth)-link.bottom,
            border:parseFloat(s.borderBottomWidth),
            paddingTop:parseFloat(s.paddingTop),paddingBottom:parseFloat(s.paddingBottom),
            rowWidth:r.width,linkWidth:link.width};
        });
        assert.ok(Math.abs(geometry.rowWidth-geometry.linkWidth)<1,label+' Return link fills its row');
        if(geometry.landing){
          assert.equal(geometry.border,4,label+' dedicated Chirp page retains lower divider');
          assert.ok(Math.abs(geometry.before)<1&&Math.abs(geometry.above-geometry.below)<1,
            label+' Return link is vertically centred between dividers: '+JSON.stringify(geometry));
        }else{
          assert.ok(geometry.article,label+' expected shared Adventure layout');
          assert.equal(geometry.border,0,label+' shared Adventure has no added lower divider');
          for(const padding of [geometry.paddingTop,geometry.paddingBottom]){
            assert.ok(Math.abs(padding-geometry.rem*.2)<1,label+' retain compact Adventure return row');
          }
        }
      }
      if (variant==='after' && scenario.name==='bird-home') {
        const flock=page.locator('.chirp-home-flock');
        const photo=flock.locator('.chirp-home-flock-photo');
        const measure=()=>flock.evaluate(el=>{
          const r=el.getBoundingClientRect(),s=getComputedStyle(el);
          return [r.x,r.y,r.width,r.height,s.borderTopWidth,s.paddingTop];
        });
        await page.mouse.move(0,0);
        const rest=await measure();
        assert.equal(rest[4],'1px'); assert.equal(rest[5],'1px');
        assert.equal(await photo.evaluate(el=>getComputedStyle(el).opacity),'0');
        await flock.hover();
        assert.equal(await photo.evaluate(el=>getComputedStyle(el).opacity),'1');
        assert.deepEqual(await measure(),rest,'crossfade does not shift frame');
        await page.mouse.move(0,0);
        await flock.focus();
        assert.equal(await photo.evaluate(el=>getComputedStyle(el).opacity),'1');
        await flock.blur();
      }
      const screenshot=captureVisuals ? await page.screenshot({path:path.join(output,label+suffix+'-'+variant+'.png'),animations:'disabled',fullPage:false}) : null;
      captures[variant]={styles,screenshot};
      if (variant==='after' && await page.locator('.site-footer').count()) {
        const band=page.locator('.acknowledgement-of-country:visible');
        assert.equal(await band.count(),1,'one visible acknowledgement on the page');
        const bounds=await band.evaluate(el=>{
          const r=el.getBoundingClientRect(), s=getComputedStyle(el);
          const paragraphs=[...el.querySelectorAll('p')];
          const footers=[...document.querySelectorAll('.site-footer')].filter(f=>getComputedStyle(f).display!=='none');
          // The root box excludes any space reserved for the scrollbar.
          return {x:r.x,width:r.width,layoutWidth:document.documentElement.getBoundingClientRect().width,
            top:r.top,bottom:r.bottom,footerBottom:Math.max(...footers.map(f=>f.getBoundingClientRect().bottom)),
            footerX:footers[0]?.getBoundingClientRect().x,footerWidth:footers[0]?.getBoundingClientRect().width,
            insideChirp:!!el.closest('.site-footer--chirp'),
            align:s.textAlign,background:s.backgroundColor,color:s.color,borderTop:parseFloat(s.borderTopWidth),
            parentBackground:getComputedStyle(el.parentElement).backgroundColor,
            fits:paragraphs.every(p=>p.scrollWidth<=p.clientWidth+1),
            typography:paragraphs.map(p=>{
              const style=getComputedStyle(p), box=p.getBoundingClientRect();
              const range=document.createRange(); range.selectNodeContents(p);
              const centre=r.left+r.width/2;
              return {weight:style.fontWeight,size:parseFloat(style.fontSize),
                boxOffset:Math.abs(box.left+box.width/2-centre),
                lineOffsets:[...range.getClientRects()].filter(rect=>rect.width>0).map(rect=>Math.abs(rect.left+rect.width/2-centre))};
            }),
            rootFont:parseFloat(getComputedStyle(document.documentElement).fontSize),
            paddingTop:parseFloat(s.paddingTop),paddingBottom:parseFloat(s.paddingBottom),
            lines:paragraphs.map(p=>p.textContent)};
        });
        if(bounds.insideChirp) {
          assert.ok(Math.abs(bounds.footerX)<1&&Math.abs(bounds.footerWidth-bounds.layoutWidth)<1,'combined Bird footer spans page width');
          assert.ok(bounds.bottom<=bounds.footerBottom+1,'acknowledgement inside Bird footer');
        } else {
          assert.ok(Math.abs(bounds.x)<1&&Math.abs(bounds.width-bounds.layoutWidth)<1,'acknowledgement spans page width');
          assert.ok(bounds.top>=bounds.footerBottom-1,'acknowledgement follows visible footer');
          assert.equal(bounds.background,'rgb(0, 0, 0)','black closing strip in Light and Dark');
          assert.equal(bounds.color,'rgb(230, 230, 230)');
          const gaps=await page.locator('.site-footer:not(.site-footer--chirp):visible').evaluate(el=>{
            const rule=el.querySelector('.footer-rule').getBoundingClientRect();
            const badges=el.querySelector('.footer-badges').getBoundingClientRect();
            const details=el.querySelector('.footer-details').getBoundingClientRect();
            const band=el.nextElementSibling.getBoundingClientRect();
            const images=[...el.querySelectorAll('.footer-badge')].map(img=>img.getBoundingClientRect());
            return {expected:parseFloat(getComputedStyle(document.querySelector('.sidebar-mode-mcretro .archive-widget')).paddingBottom),
              gaps:[badges.top-rule.bottom,details.top-badges.bottom,band.top-details.bottom],
              imageTop:Math.min(...images.map(r=>r.top))-rule.bottom,
              imageBottom:details.top-Math.max(...images.map(r=>r.bottom)),
              sizes:images.map(r=>[r.width,r.height])};
          });
          for(const gap of [...gaps.gaps,gaps.imageTop,gaps.imageBottom]) {
            assert.ok(Math.abs(gap-gaps.expected)<1,'retro footer gap matches sidebar divider spacing: '+gap);
          }
          assert.ok(gaps.sizes.every(([w,h])=>Math.abs(w-88)<1&&Math.abs(h-31)<1),'retain original badge dimensions');
          const dividers=await page.locator('.sidebar-mode-mcretro').evaluate(el=>{
            const last=el.querySelector('.widget:last-of-type');
            const rule=document.querySelector('.site-footer:not(.site-footer--chirp) .footer-rule');
            return {stacked:matchMedia('(max-width: 860px)').matches,
              lastWidth:parseFloat(getComputedStyle(last).borderBottomWidth),
              precedingWidth:parseFloat(getComputedStyle(el.querySelector('.archive-widget')).borderBottomWidth),
              footerWidth:parseFloat(getComputedStyle(rule).borderTopWidth),
              lastMargin:parseFloat(getComputedStyle(last).marginBottom)};
          });
          assert.equal(dividers.lastWidth,dividers.stacked?0:4,'remove redundant divider only when sidebar stacks');
          assert.equal(dividers.precedingWidth,4,'keep other sidebar dividers');
          assert.ok(dividers.footerWidth>0,'keep thin footer rule');
          if(dividers.stacked) assert.equal(dividers.lastMargin,0,'remove redundant final widget margin');
          if(dividers.stacked) {
            const above=await page.locator('.site-footer:not(.site-footer--chirp):visible').evaluate(el=>
              el.querySelector('.footer-rule').getBoundingClientRect().top-
              document.querySelector('.sidebar-mode-mcretro .recent-posts-actions').getBoundingClientRect().bottom);
            assert.ok(Math.abs(above-gaps.expected)<1,'equal sidebar-sized gap above footer divider: '+above);
          }
        }
        assert.equal(bounds.align,'center');
        assert.equal(bounds.borderTop,0,'no extra divider');
        assert.ok(bounds.fits,'no text overflow');
        for(const type of bounds.typography) {
          assert.equal(type.weight,'400','acknowledgement is regular weight');
          assert.ok(Math.abs(type.size-bounds.rootFont*.8125)<.1,'compact text');
          assert.ok(type.boxOffset<1,'paragraph box centred');
          assert.ok(type.lineOffsets.length>0&&type.lineOffsets.every(offset=>offset<2),'actual text lines centred, including wrapped lines');
        }
        assert.ok(bounds.paddingTop<=bounds.rootFont*.66&&bounds.paddingBottom<=bounds.rootFont*.66,'compact vertical padding');
        assert.deepEqual(bounds.lines,["I acknowledge the Traditional Custodians of the Country on which I live, and pay my respects to Elders past and present.","Always was, always will be Aboriginal land."]);
        if(scenario.theme==='bird') {
          assert.ok(bounds.insideChirp);
          assert.equal(bounds.background,'rgba(0, 0, 0, 0)');
          assert.equal(bounds.parentBackground,'rgb(0, 0, 0)');
          assert.equal(bounds.color,'rgb(230, 230, 230)');
          assert.equal(await page.locator('.sidebar-mode-bird .chirp-gay-exit').isVisible(),false);
        }
      }
      const verifyClosingEdge=async()=>{
        const bar=page.locator('body > .site-footer--chirp:visible, body > .acknowledgement-of-country:visible');
        assert.equal(await bar.count(),1,'exactly one visible closing bar');
        const g=await bar.evaluate(el=>{
          const r=el.getBoundingClientRect(), content=document.querySelector('.site-content').getBoundingClientRect();
          const scroll=window.scrollY;
          return {bottom:r.bottom+scroll,top:r.top+scroll,contentBottom:content.bottom+scroll,
            pageHeight:document.documentElement.scrollHeight,viewportHeight:innerHeight};
        });
        assert.ok(Math.abs(g.bottom-g.pageHeight)<1,'closing bar is the last visible page element: '+JSON.stringify(g));
        assert.ok(g.bottom>=g.viewportHeight-1,'no page background below the closing bar: '+JSON.stringify(g));
        assert.ok(g.top>=g.contentBottom-1,'closing bar does not overlap content or stacked sidebar');
        return g;
      };
      // Test the shared closing-edge invariant on all representative routes,
      // not just the page which exposed the missing full-height shell.
      if(currentOnly && variant==='after' && await page.locator('body > .site-footer:visible').count()){
        const natural=await verifyClosingEdge();
        if(['light-home','dark-home','bird-home','bird-short-adventure'].includes(scenario.name)){
          await page.setViewportSize({width:viewport.width,height:natural.pageHeight+200});
          await page.evaluate(()=>window.scrollTo(0,0));
          const tall=await verifyClosingEdge();
          assert.ok(Math.abs(tall.bottom-tall.viewportHeight)<1,'short page closes at the viewport bottom');
          assert.ok(Math.abs(tall.pageHeight-tall.viewportHeight)<1,'short page has no unnecessary scroll');
          await page.setViewportSize({width:viewport.width,height:viewport.height});
          await verifyClosingEdge();
        }
      }
      // A tall viewport must not leave page background below the standard closing band.
      if(currentOnly && variant==='after' && viewport.name==='desktop' && ['light-home','dark-home'].includes(scenario.name)){
        await page.setViewportSize({width:1440,height:1800});
        await page.evaluate(()=>window.scrollTo(0,0));
        const geometry=await page.locator('body > .acknowledgement-of-country').evaluate(el=>({
          bottom:el.getBoundingClientRect().bottom,
          height:innerHeight,
          documentHeight:document.documentElement.scrollHeight,
          footerBottom:el.previousElementSibling.getBoundingClientRect().bottom
        }));
        assert.ok(Math.abs(geometry.bottom-geometry.height)<1,'standard closing band reaches the viewport bottom');
        assert.ok(Math.abs(geometry.bottom-geometry.documentHeight)<1,'short page has no extra vertical scroll');
        assert.ok(Math.abs(geometry.footerBottom-(await page.locator('body > .acknowledgement-of-country').evaluate(el=>el.getBoundingClientRect().top)))<1,'standard footer and closing band remain adjacent');
        await page.setViewportSize({width:viewport.width,height:viewport.height});
      }
      // Verify the real candidate's visible footer, including switching the
      // same canonical article into Bird Mode and back without navigation.
      if(variant==='after'&&['bird-article','bird-short-adventure','light-released-article','dark-released-article'].includes(scenario.name)){
        const standard=page.locator('.site-footer:not(.site-footer--chirp)');
        const chirp=page.locator('.site-footer--chirp');
        const verifyFooter=async theme=>{
          assert.equal(await page.locator('html').getAttribute('data-theme'),theme);
          assert.equal(await standard.count(),1);
          assert.equal(await chirp.count(),1);
          assert.equal(await standard.isVisible(),theme!=='bird');
          assert.equal(await chirp.isVisible(),theme==='bird');
          assert.equal(await page.locator('.acknowledgement-of-country:visible').count(),1);
          assert.equal(await chirp.locator('.acknowledgement-of-country').isVisible(),theme==='bird');
          if(theme==='bird'){
            const footer=await chirp.evaluate(el=>{
              const style=getComputedStyle(el), r=el.getBoundingClientRect();
              const content=document.querySelector('.site-content');
              return {background:style.backgroundColor,color:style.color,width:r.width,
                layoutWidth:document.documentElement.getBoundingClientRect().width,
                gap:getComputedStyle(content).paddingBottom,
                link:el.querySelector('a').textContent};
            });
            assert.equal(footer.background,'rgb(0, 0, 0)');
            assert.equal(footer.color,'rgb(255, 255, 255)');
            assert.equal(footer.width,footer.layoutWidth);
            assert.equal(footer.gap,'40px');
            assert.match(footer.link,/^\d{4} Channel Chirp$/);
          }
        };
        await verifyFooter(scenario.theme);
        if(scenario.theme!=='bird'){
          const url=page.url();
          await page.locator('[data-chirp-view-post]').click();
          await verifyFooter('bird');
          if(currentOnly) await verifyClosingEdge();
          assert.equal(page.url(),url);
          await page.locator('[data-theme-toggle]').click();
          await verifyFooter('light');
          if(currentOnly) await verifyClosingEdge();
          assert.equal(page.url(),url);
        }
      }
      if(variant==='after' && (scenario.search || scenario.name==='bird-search' || ['light-home','dark-home','bird-home'].includes(scenario.name))){
        const sidebarSearch=page.locator((scenario.theme==='bird'?'.sidebar-mode-bird':'.sidebar-mode-mcretro')+' .search-widget');
        const onSearchPage=scenario.search || scenario.name==='bird-search';
        assert.equal(await sidebarSearch.isVisible(),!(onSearchPage && viewport.width<=860),'sidebar search is hidden only on stacked search pages');
      }
      if(variant==='after'&&scenario.search){
        const heading=page.locator('.mcretro-search-heading');
        const input=page.locator('#search input.pagefind-ui__search-input');
        assert.equal(await heading.locator('h1').textContent(),'AltaVista Search');
        assert.equal(await heading.locator('p').textContent(),'The most powerful and useful guide to the Net!');
        const geometry=await input.evaluate(el=>{
          const h=document.querySelector('.mcretro-search-heading').getBoundingClientRect();
          const m=document.querySelector('.content-area').getBoundingClientRect();
          const r=el.getBoundingClientRect();
          return [h.x,m.x,r.x,r.width,m.width];
        });
        assert.ok(Math.abs(geometry[0]-geometry[1])<1&&Math.abs(geometry[2]-geometry[1])<1);
        assert.ok(Math.abs(geometry[3]-Math.min(600,geometry[4]))<1,'AltaVista input is capped at 600px and fills narrower columns');
        assert.ok(await input.evaluate(el=>Math.abs(el.closest('form').getBoundingClientRect().width-document.querySelector('.content-area').getBoundingClientRect().width)<1),'AltaVista form and results retain the full column');
        const clearButton = page.locator('#search .pagefind-ui__search-clear');
        await clearButton.waitFor({state:'visible'});
        const bounds=await clearButton.evaluate(el=>{
          const button=el.getBoundingClientRect();
          const field=document.querySelector('#search .pagefind-ui__search-input').getBoundingClientRect();
          return button.top>=field.top+1 && button.bottom<=field.bottom-1 &&
            button.left>=field.left+1 && Math.abs(button.right-(field.right-1))<.5;
        });
        assert.ok(bounds,'Clear button fits inside search input border');
        const boxStyle=await input.evaluate(el=>{
          const s=getComputedStyle(el), sidebar=getComputedStyle(document.querySelector('.sidebar-mode-mcretro .inline-search-form'));
          const clear=getComputedStyle(document.querySelector('#search .pagefind-ui__search-clear'));
          const go=getComputedStyle(document.querySelector('.sidebar-mode-mcretro .inline-search-form button'));
          return [s.borderRadius,s.borderTopWidth,s.borderTopColor===sidebar.borderTopColor,s.height,clear.borderRadius,clear.backgroundColor===go.backgroundColor,clear.color===go.color,clear.fontWeight];
        });
        assert.deepEqual(boxStyle,['0px','1px',true,'44px','0px',true,true,'700'],'AltaVista matches boxy sidebar search');
        await verifySearchDateOrder(page,'#search .mcretro-search-result-date','.pagefind-ui__result-title','.pagefind-ui__result-excerpt');
        await verifyLoadMore(page,page.locator('#search .pagefind-ui__button').first());
        await page.evaluate(()=>window.scrollTo(0,0));
        assert.equal(await input.evaluate(el=>getComputedStyle(el).fontWeight),'400');
        await clearButton.hover();
        assert.equal(await clearButton.evaluate(el=>getComputedStyle(el).textDecorationLine),'none');
        assert.match(await page.locator('#search .pagefind-ui__result-excerpt').first().textContent(),/(?:\.{3}|…)$/);
        const result=page.locator('#search .pagefind-ui__result').first();
        const link=result.locator('.pagefind-ui__result-link').first();
        const sectionLink=page.locator('#search .pagefind-ui__result-nested .pagefind-ui__result-link').first();
        await sectionLink.waitFor();
        const section=await sectionLink.evaluate(el=>{
          const r=el.getBoundingClientRect();
          return {before:getComputedStyle(el,'::before').content,
            after:getComputedStyle(el,'::after').content,
            position:getComputedStyle(el).position,
            z:getComputedStyle(el).zIndex,href:el.getAttribute('href')};
        });
        assert.equal(section.before,'none','no decorative section arrow');
        assert.equal(section.after,'none','section links must not stretch across the card');
        assert.equal(section.position,'relative');
        assert.equal(section.z,'2');
        assert.ok(section.href.includes('#'),'section links retain anchor destination');
        await sectionLink.click({trial:true});
        await result.waitFor();
        const colors=()=>result.evaluate(el=>{
          const s=getComputedStyle(el);
          return [s.backgroundColor,s.borderTopColor,s.borderLeftColor,s.borderLeftWidth];
        });
        const expected=scenario.theme==='dark'
          ? ['rgb(41, 58, 85)','rgb(147, 197, 253)','rgb(147, 197, 253)','3px']
          : ['rgb(234, 242, 255)','rgb(6, 69, 132)','rgb(6, 69, 132)','3px'];
        await page.mouse.move(0,0);
        await link.blur();
        const titleGeometry = () => link.evaluate(el => {
          const r = el.getBoundingClientRect();
          // Playwright may scroll a result into view; compare document coordinates.
          return [r.x + window.scrollX, r.y + window.scrollY, r.width, r.height];
        });
        const rest = await titleGeometry();
        await verifyRestingSearchOutline(result,scenario.theme==='dark'?'rgb(101, 118, 128)':'rgb(133, 143, 133)',scenario.theme==='dark'?'rgb(36, 43, 56)':'rgb(255, 253, 242)');
        await result.hover();
        assert.deepEqual(await titleGeometry(),rest,'AltaVista title does not move on hover');
        assert.equal(await link.evaluate(el=>getComputedStyle(el).textDecorationLine),'none','no title underline on hover');
        const countGap=await input.evaluate(el=>{
          const count=document.querySelector('#search .pagefind-ui__message');
          return count.getBoundingClientRect().top-el.getBoundingClientRect().bottom;
        });
        assert.ok(countGap>=0&&countGap<=16,'AltaVista result count stays close to search input: '+countGap);
        assert.deepEqual(await colors(),expected,'result hover uses the Archive-blue palette');
        if (captureVisuals) await page.screenshot({path:path.join(output,label+suffix+'-result-hover-after.png'),animations:'disabled',fullPage:false});
        await page.mouse.move(0,0);
        await link.focus();
        assert.deepEqual(await titleGeometry(),rest,'AltaVista title does not move on focus');
        assert.deepEqual(await colors(),expected,'keyboard focus highlights the complete result');
        if (captureVisuals) await page.screenshot({path:path.join(output,label+suffix+'-result-focus-after.png'),animations:'disabled',fullPage:false});
        await link.blur();
        // Check real paired search navigation, including edits not reflected in
        // the address bar. Do this after visual captures so they stay comparable.
        const query='birds & seeds';
        await input.fill(query);
        if(scenario.theme==='light'){
          const originalUrl=page.url();
          await page.locator('[data-theme-toggle]').click();
          assert.equal(await page.locator('html').getAttribute('data-theme'),'dark');
          assert.equal(page.url(),originalUrl);
          assert.equal(await input.inputValue(),query);
        }
        await Promise.all([
          page.waitForURL(url=>url.pathname==='/chirp/search/'&&url.searchParams.get('q')===query),
          page.locator('[data-theme-toggle]').click()
        ]);
        assert.equal(await page.locator('html').getAttribute('data-theme'),'bird');
        assert.equal(await page.locator('#nest-search-input').inputValue(),query);
        const edited='another bird';
        await page.locator('#nest-search-input').fill(edited);
        await Promise.all([
          page.waitForURL(url=>url.pathname==='/search/'&&url.searchParams.get('q')===query),
          page.locator('[data-theme-toggle]').click()
        ]);
        assert.equal(await page.locator('html').getAttribute('data-theme'),'light');
        await page.waitForFunction(value=>document.querySelector('#search input.pagefind-ui__search-input')?.value===value,query);
        await page.locator('[data-theme-toggle]').click();
        await Promise.all([
          page.waitForURL(url=>url.pathname==='/chirp/search/'&&url.searchParams.get('q')===edited),
          page.locator('[data-theme-toggle]').click()
        ]);
        assert.equal(await page.locator('#nest-search-input').inputValue(),edited);
      }
      if(currentOnly&&variant==='after'&&(scenario.standardMonth||scenario.name==='bird-month')){
        const header=page.locator('.archive-month .archive-month-header');
        assert.equal(await header.locator('h1').textContent(),scenario.standardMonth?'December 2018':'February 2018');
        assert.match(await header.locator('.archive-month-count').textContent(),/^\d+ articles?$/);
        await page.evaluate(()=>window.scrollTo(0,0));
        await page.waitForFunction(()=>window.scrollY===0&&!document.querySelector('.site-header').hasAttribute('data-nav-condensed'));
        const geometry=await header.evaluate(el=>{
          const nav=el.querySelector('.archive-breadcrumbs'), title=el.querySelector('.post-title'), count=el.querySelector('.archive-month-count');
          const primary=document.querySelector('#primary-navigation').getBoundingClientRect();
          const masthead=document.querySelector('.site-header').getBoundingClientRect();
          const sidebar=document.querySelector('.site-content > .sidebar').getBoundingClientRect();
          const n=nav.getBoundingClientRect(), t=title.getBoundingClientRect(), c=count.getBoundingClientRect();
          const s=getComputedStyle(count), rem=parseFloat(getComputedStyle(document.documentElement).fontSize);
          const h=getComputedStyle(el), first=el.nextElementSibling.querySelector('.post-entry');
          return {rem, beforeBreadcrumb:n.top-primary.bottom,breadcrumbGap:t.top-n.bottom,titleGap:c.top-t.bottom,countSize:parseFloat(s.fontSize),countWeight:s.fontWeight,padding:parseFloat(h.paddingBottom),outsideHeader:n.top-masthead.bottom,sidebarGap:sidebar.top-primary.bottom,firstGap:first.getBoundingClientRect().top-el.getBoundingClientRect().bottom,cardMargin:parseFloat(getComputedStyle(first).marginBottom)};
        });
        assert.ok(Math.abs(geometry.breadcrumbGap-geometry.rem*.375)<1,'compact gap below breadcrumbs');
        assert.ok(Math.abs(geometry.titleGap-geometry.rem*.25)<1,'article count closely follows month title');
        assert.ok(Math.abs(geometry.padding-geometry.rem*.875)<1,'extra breathing room below article count');
        assert.ok(geometry.padding>geometry.breadcrumbGap&&geometry.breadcrumbGap>geometry.titleGap,'monthly heading reads as a compact group');
        assert.ok(Math.abs(geometry.beforeBreadcrumb-geometry.breadcrumbGap)<1,'equal gaps above and below breadcrumbs: '+JSON.stringify(geometry));
        assert.ok(geometry.outsideHeader>=-.5,'breadcrumbs are not obscured by the sticky header');
        if(viewport.width>860) assert.ok(Math.abs(geometry.sidebarGap-20)<1,'preserve the desktop sidebar position');
        assert.ok(Math.abs(geometry.firstGap-geometry.cardMargin)<1,'first article gap matches archive card spacing');
        assert.ok(Math.abs(geometry.countSize-geometry.rem)<.1,'article count is secondary to month title');
        assert.equal(geometry.countWeight,'600');
        if(scenario.name==='bird-month'){
          assert.equal(await header.locator('.archive-month-count').evaluate(el=>getComputedStyle(el).color),'rgb(255, 255, 255)');
          assert.equal(await header.evaluate(el=>getComputedStyle(el).borderBottomColor),'rgb(41, 165, 24)');
        }
      }
      if(variant==='after'&&scenario.name==='bird-month'){
        const month='/archive/2018/02/';
        await Promise.all([
          page.waitForURL(url=>url.pathname===month),
          page.locator('[data-theme-toggle]').click()
        ]);
        assert.equal(await page.locator('html').getAttribute('data-theme'),'light');
        await page.locator('[data-theme-toggle]').click();
        assert.equal(await page.locator('html').getAttribute('data-theme'),'dark');
        await Promise.all([
          page.waitForURL(url=>url.pathname==='/chirp'+month),
          page.locator('[data-theme-toggle]').click()
        ]);
        assert.equal(await page.locator('html').getAttribute('data-theme'),'bird');
      }
      if(variant==='after'&&scenario.name==='bird-search'){
        const search=page.locator('#nest-search-input');
        const geometry=()=>page.locator('.site-content').evaluate(el=>{
          const main=el.querySelector('.content-area').getBoundingClientRect();
          const side=el.querySelector('.sidebar').getBoundingClientRect();
          return [el.getBoundingClientRect().width,main.x,main.width,side.x,side.width];
        });
        assert.equal(await search.evaluate(el=>getComputedStyle(el).fontWeight),'400');
        const fieldWidth=await search.evaluate(el=>{
          const r=el.closest('.chirp-search-field').getBoundingClientRect();
          const m=document.querySelector('.content-area').getBoundingClientRect();
          const results=document.querySelector('.chirp-search-results').getBoundingClientRect();
          return [r.x,m.x,r.width,m.width,results.width];
        });
        assert.ok(Math.abs(fieldWidth[0]-fieldWidth[1])<1&&Math.abs(fieldWidth[2]-Math.min(600,fieldWidth[3]))<1,'Find-a-Squawk is left-aligned and capped at 600px');
        assert.ok(Math.abs(fieldWidth[4]-fieldWidth[3])<1,'Bird search results retain the full column');
        const fieldBorder = await search.evaluate(el=>{
          const field=el.closest('.chirp-search-field');
          const r=field.getBoundingClientRect(), input=el.getBoundingClientRect();
          const style=getComputedStyle(field);
          return {
            top:input.top-r.top-parseFloat(style.borderTopWidth),
            bottom:r.bottom-input.bottom-parseFloat(style.borderBottomWidth),
            background:getComputedStyle(el).backgroundColor,
            widths:[style.borderTopWidth,style.borderRightWidth,style.borderBottomWidth,style.borderLeftWidth]
          };
        });
        assert.ok(fieldBorder.top>=-.1 && fieldBorder.bottom>=-.1,'Bird input must not overlap the wrapper border');
        assert.equal(fieldBorder.background,'rgba(0, 0, 0, 0)');
        assert.deepEqual(fieldBorder.widths,['1px','1px','1px','1px']);
        await search.fill('birds');
        const clear=page.locator('#nest-search-clear');
        await clear.waitFor({state:'visible'});
        const boxStyle=await search.evaluate(el=>{
          const s=getComputedStyle(el.closest('.chirp-search-field')), sidebar=getComputedStyle(document.querySelector('.sidebar-mode-bird .inline-search-form'));
          const clear=getComputedStyle(document.querySelector('#nest-search-clear'));
          const go=getComputedStyle(document.querySelector('.sidebar-mode-bird .inline-search-form button'));
          return [s.borderRadius,s.borderTopColor===sidebar.borderTopColor,s.height,clear.borderRadius,clear.backgroundColor===go.backgroundColor,clear.color===go.color,clear.fontWeight];
        });
        assert.deepEqual(boxStyle,['0px',true,'44px','0px',true,true,'700'],'Find-a-Squawk matches boxy sidebar search');
        await clear.hover();
        assert.equal(await clear.evaluate(el=>getComputedStyle(el).textDecorationLine),'none');
        await page.locator('.chirp-search-result').first().waitFor({timeout:25000});
        assert.ok(await page.locator('.chirp-search-result-date time').first().isVisible());
        await verifySearchDateOrder(page,'.chirp-search-result-date','.chirp-search-result-title','.chirp-search-result-excerpt');
        assert.match(await page.locator('.chirp-search-result-excerpt').first().textContent(),/(?:\.{3}|…)$/);
        const birdResult = page.locator('.chirp-search-result').first();
        const birdLink = birdResult.locator('.chirp-search-result-title a');
        const birdGeometry = () => birdLink.evaluate(el => {
          const r=el.getBoundingClientRect();
          return [r.x+window.scrollX,r.y+window.scrollY,r.width,r.height];
        });
        await page.mouse.move(0,0);
        const birdRest = await birdGeometry();
        await verifyRestingSearchOutline(birdResult,'rgb(141, 159, 133)','rgb(56, 56, 56)');
        const verifyBirdActivePalette=async()=>{
          await page.waitForFunction(()=>{
            const card=document.querySelector('.chirp-search-result');
            const s=getComputedStyle(card);
            return s.backgroundColor==='rgb(61, 74, 59)'&&s.borderTopColor==='rgb(105, 214, 91)'&&s.borderLeftColor==='rgb(41, 165, 24)';
          });
          assert.deepEqual(await birdResult.evaluate(el=>[
            getComputedStyle(el).color,
            getComputedStyle(el.querySelector('.chirp-search-result-title a')).color,
            getComputedStyle(el.querySelector('.chirp-search-result-date')).color,
            getComputedStyle(el).borderLeftWidth
          ]),['rgb(245, 245, 245)','rgb(189, 247, 176)','rgb(216, 216, 216)','3px'],'Bird active card retains readable light text and green accent');
        };
        await birdResult.hover();
        await verifyBirdActivePalette();
        assert.deepEqual(await birdGeometry(),birdRest,'Bird title does not move on hover');
        assert.equal(await birdLink.evaluate(el=>getComputedStyle(el).textDecorationLine),'none','no Bird title underline on hover');
        const countGap=await search.evaluate(el=>{
          const field=el.closest('.chirp-search-field');
          return document.querySelector('#nest-search-status').getBoundingClientRect().top-field.getBoundingClientRect().bottom;
        });
        assert.ok(countGap>=0&&countGap<=16,'Bird result count stays close to search input: '+countGap);
        await page.mouse.move(0,0);
        await birdLink.focus();
        await verifyBirdActivePalette();
        assert.equal(await birdResult.evaluate(el=>getComputedStyle(el).outlineWidth),'2px','Bird keyboard focus retains its outline');
        assert.deepEqual(await birdGeometry(),birdRest,'Bird title does not move on focus');
        await birdLink.blur();
        const populated=await geometry();
        await search.fill('car');
        await verifyLoadMore(page,page.locator('#nest-search-more'));
        await search.fill('zzzz-no-adventures-zzzz');
        await page.locator('#nest-no-results').waitFor({state:'visible',timeout:25000});
        assert.equal(await page.locator('.chirp-search-result').count(),0);
        assert.deepEqual(await geometry(),populated,'empty search preserves full content and sidebar widths');
      }
      if(variant==='after' && scenario.name==='bird-about'){
        const tab=page.locator('[data-flock-tab="pudge"]');
        const buttons=page.locator('#chirp-flock-tabs button');
        const boxes=await buttons.evaluateAll(els=>els.map(el=>{
          const r=el.getBoundingClientRect();
          return {width:r.width,height:r.height,x:r.x,y:r.y};
        }));
        assert.equal(boxes.length,4);
        assert.ok(boxes.every(b=>Math.abs(b.width-boxes[0].width)<1&&b.height>=44),'equal-width, touch-friendly flock selectors');
        const columns=viewport.name==='mobile'?2:4;
        assert.equal(new Set(boxes.map(b=>Math.round(b.x))).size,columns,'responsive flock selector columns');
        const headingStyle=locator=>locator.evaluate(el=>{
          const s=getComputedStyle(el);
          return [s.fontFamily,s.fontSize,s.fontWeight,s.lineHeight,s.color,s.textAlign,s.marginBottom,s.paddingBottom,s.borderBottomWidth,s.borderBottomStyle,s.borderBottomColor];
        });
        const helpHeading=page.locator('#chirp-flock-help h2');
        await helpHeading.waitFor({state:'visible'});
        const helpStyle=await headingStyle(helpHeading);
        await tab.hover();
        assert.equal(await tab.evaluate(el=>getComputedStyle(el).textDecorationLine),'none');
        await tab.click();
        assert.equal(await tab.getAttribute('aria-selected'),'true');
        const profileHeading=page.locator('#pudge > h2');
        await profileHeading.waitFor({state:'visible'});
        assert.deepEqual(await headingStyle(profileHeading),helpStyle,'Help heading matches Pudge profile heading');
        assert.equal(await tab.evaluate(el=>getComputedStyle(el).textDecorationLine),'none');
        await tab.click();
        assert.equal(await tab.getAttribute('aria-selected'),'false');
      }
      if(variant==='after' && scenario.name.endsWith('-goodies-open')){
        const action=page.locator('.goodies-archive-actions .goodies-archive-button:visible').first();
        const full=await action.evaluate(el=>Math.abs(el.getBoundingClientRect().width-el.parentElement.getBoundingClientRect().width)<1&&el.getBoundingClientRect().height>=44);
        assert.ok(full,'Goodies archive button fills its panel');
      }
      if(variant==='after' && ['light-home','dark-home','bird-home'].includes(scenario.name)){
        const scope=scenario.theme==='bird'?'.sidebar-mode-bird':'.sidebar-mode-mcretro';
        const actionGeometry=await page.locator(scope).evaluate(el=>{
          const archive=el.querySelector('.archive-all-link');
          const group=el.querySelector('.recent-posts-actions');
          const calendar=el.querySelector('.archive-calendar');
          const rect=e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height,right:r.right};};
          const actions=[...group.querySelectorAll('.sidebar-action-link')];
          const ret=el.querySelector('.chirp-return a.sidebar-action-link');
          return {archive:rect(archive),calendar:rect(calendar),group:rect(group),pair:actions.map(rect),styles:[archive,...actions,...(ret?[ret]:[])].map(a=>{const s=getComputedStyle(a);return [s.fontFamily,s.fontSize,s.fontWeight,s.backgroundColor,s.color,s.borderRadius,s.minHeight];}),returnButton:ret?rect(ret):null,returnRow:ret?rect(ret.parentElement):null};
        });
        const near=(a,b)=>Math.abs(a-b)<1;
        assert.ok(near(actionGeometry.archive.w,actionGeometry.calendar.w)&&near(actionGeometry.archive.x,actionGeometry.calendar.x),'archive action spans calendar');
        const [left,right]=actionGeometry.pair;
        assert.ok(near(left.w,right.w)&&near(left.h,right.h)&&near(left.y,right.y)&&near(left.x,actionGeometry.group.x)&&near(right.right,actionGeometry.group.right),'sidebar pair fills two equal columns');
        const minActionHeight=viewport.width<=860?44:38;
        const actionRects=[actionGeometry.archive,...actionGeometry.pair,...(actionGeometry.returnButton?[actionGeometry.returnButton]:[])];
        assert.ok(actionRects.every(r=>r.h>=minActionHeight),'sidebar actions meet responsive minimum height');
        assert.ok(actionGeometry.styles.every(s=>s[5]==='0px'&&s[6]===minActionHeight+'px'),'sidebar actions are square and use responsive minimum height');
        assert.ok(actionGeometry.styles.every(s=>s.every((v,i)=>v===actionGeometry.styles[0][i])),'sidebar actions share visual styling');
        if(actionGeometry.returnButton)assert.ok(near(actionGeometry.returnButton.w,actionGeometry.returnRow.w),'return action spans sidebar');
        const tile=page.locator(scope+' a.archive-calendar-month.has-posts').first();
        await tile.hover();
        assert.equal(await tile.locator('.archive-calendar-month-name').evaluate(el=>getComputedStyle(el).textDecorationLine),'none');
        const form=page.locator(scope+' .inline-search-form');
        await form.locator('input').fill('');
        const destination=scenario.theme==='bird'?'/chirp/search/':'/search/';
        await Promise.all([
          page.waitForURL(url=>url.pathname===destination&&url.search===''&&url.hash===''),
          form.locator('button').click()
        ]);
      }
      if (variant==='after' && currentOnly && scenario.name==='bird-home') {
        // Existing session flag must reveal the badge only in the Bird sidebar.
        await page.evaluate(()=>sessionStorage.setItem('mcretro-no-straight-lines','1'));
        await page.reload({waitUntil:'domcontentloaded'});
        const exit=page.locator('.sidebar-mode-bird .chirp-gay-exit');
        await exit.waitFor({state:'visible'});
        assert.equal(await exit.getAttribute('aria-pressed'),'true');
        assert.equal(await page.locator('.site-footer--chirp [data-no-straight-toggle]').count(),0);
        const ack=page.locator('.acknowledgement-of-country:visible');
        assert.equal(await ack.evaluate(el=>getComputedStyle(el).rotate),'none');
        await exit.click();
        await exit.waitFor({state:'hidden'});
        assert.equal(await page.locator('html').getAttribute('data-no-straight-lines'),null);
        assert.equal(await page.evaluate(()=>sessionStorage.getItem('mcretro-no-straight-lines')),'0');
      }
      if (variant==='after' && currentOnly && ['light-home','dark-home','bird-home'].includes(scenario.name)) {
        const row=page.locator('.nav-item--mobile-only');
        const destination=scenario.theme==='bird'?'/chirp/search/':'/search/';
        assert.equal(await row.count(),1);
        assert.equal(await row.isVisible(),false,'search shortcut hidden on desktop or collapsed menu');
        if(viewport.name==='mobile') {
          await page.evaluate(()=>window.scrollTo(0,0));
          const toggle=page.locator('.nav-toggle');
          await toggle.click();
          const menuLabels=await page.locator('.nav-list .nav-text:visible').allTextContents();
          assert.deepEqual(menuLabels,scenario.theme==='bird'?['Home','Adventures','SoundBorb','Random','Search','About']:['Home','Blog','Channels','Goodies','Random','Search','About']);
          const search=row.getByRole('link',{name:'Search',exact:true});
          assert.equal(await search.count(),1,'only current theme search link is accessible');
          assert.equal(await search.getAttribute('href'),destination);
          await search.click();
          await page.waitForURL(url=>url.pathname===destination);
          assert.equal(await page.locator('html').getAttribute('data-theme'),scenario.theme);
          await page.locator('.nav-toggle').click();
          assert.equal(await page.locator('.nav-item--mobile-only').getByRole('link',{name:'Search',exact:true}).getAttribute('aria-current'),'page');
        }
      }
      if (captureVisuals) await fs.writeFile(path.join(output,label+suffix+'-'+variant+'.json'),JSON.stringify(styles,null,2));
      } catch (error) {
        await captureFailure(page,output,label+suffix+'-'+variant+'-failure');
        throw error;
      } finally {
        await context.close();
      }
    }
    if(currentOnly){
      matched=true;
      console.log('PASS '+label+': current-page browser checks');
      break;
    }
    try{
      const before=captures.before.styles, after=captures.after.styles;
      if((loadMoreMigration&&(scenario.search||scenario.name==='bird-search'))||(birdSearchBorderMigration&&scenario.name==='bird-search')||(legacyAltaVistaSearch&&scenario.search)||((sharedSearchMigration||stableSearchHoverMigration||searchAlignmentMigration||searchPolishMigration||compactSearchMigration||controlsSearchMigration)&&(scenario.search||scenario.name==='bird-search'))){
        // Requested redesign: capture both renders, verify the new heading,
        // full-width field and result hover/focus colors above, and retain exact shared
        // masthead/navigation styling. Only this page's search area changes.
        const chrome=styles=>styles.filter(e=>['.site-header','.main-nav','.site-logo','.theme-toggle','.nav-toggle','.main-nav a'].includes(e.selector));
        if ((searchAlignmentMigration||sharedChromeMigration) && scenario.name==='bird-search') {
          // The Bird search masthead intentionally loses its extra nav padding.
          const controls=styles=>chrome(styles).filter(e=>['.site-logo','.theme-toggle','.nav-toggle'].includes(e.selector));
          assert.deepEqual(controls(after),controls(before),label+' unchanged wordmark and controls');
        } else {
          assert.deepEqual(chrome(after),chrome(before),label+' unchanged masthead/navigation');
        }
      }else if(nestSplashMigration&&scenario.name==='bird-home'){
        const stable=styles=>styles.filter(e=>!['.site-content','.content-area','.sidebar','.site-footer'].includes(e.selector));
        assert.deepEqual(stable(after),stable(before),label+' unchanged shared components');
      }else if(returnAlignmentMigration&&scenario.theme==='bird'&&scenario.name!=='bird-article'&&!sharedChromeMigration){
        // Only the sidebar's final row and any downstream footer position may change.
        const stable=styles=>styles.filter(e=>!['.site-content','.sidebar','.site-footer'].includes(e.selector));
        assert.deepEqual(stable(after),stable(before),label+' unchanged components outside return row');
      }else if(sharedChromeMigration&&scenario.theme==='bird'){
        // Header height and sidebar heading height intentionally change;
        // shared metrics were directly checked above. Preserve horizontal
        // geometry of the content, sidebar and controls.
        const shell=styles=>styles.filter(e=>['.content-area','.sidebar','.site-logo','.theme-toggle','.nav-toggle'].includes(e.selector))
          .map(e=>({selector:e.selector,i:e.i,x:e.rect[0],width:e.rect[2]}));
        assert.deepEqual(shell(after),shell(before),label+' unchanged horizontal shell');
      }else if(legacySharedFooter&&scenario.name==='bird-article'){
        // The new copyright footer is intentionally different. Require all
        // other geometry and styles to match, allowing only the exact 40px
        // shared-content padding/height change. Verify the candidate footer
        // above, and still require exact viewport pixels (footer offscreen).
        const oldFooter=before.filter(e=>e.selector==='.site-footer');
        const newFooter=after.filter(e=>e.selector==='.site-footer');
        assert.equal(oldFooter.length,1);
        assert.equal(newFooter.length,1);
        assert.ok(oldFooter[0].rect[1]>=viewport.height&&newFooter[0].rect[1]>=viewport.height,
          'intentional footer change must be outside the compared viewport');
        const oldContent=before.find(e=>e.selector==='.site-content');
        const newContent=after.find(e=>e.selector==='.site-content');
        assert.equal(oldContent.properties['padding-bottom'],'0px');
        assert.equal(newContent.properties['padding-bottom'],'40px');
        assert.ok(Math.abs(newContent.rect[3]-oldContent.rect[3]-40)<0.02);
        const normalise=styles=>styles.filter(e=>e.selector!=='.site-footer').map(e=>
          e.selector!=='.site-content'?e:{...e,rect:e.rect.slice(0,3),
            properties:Object.fromEntries(Object.entries(e.properties).filter(([p])=>!['height','padding-bottom'].includes(p)))});
        assert.deepEqual(normalise(after),normalise(before),label+' unchanged article geometry');
      }else{
        assert.deepEqual(after,before,label+' computed styles/geometry');
      }
    }
    catch(error){differences.push(label+' computed styles/geometry');console.error(error.message.slice(0,3500));break;}
    if((loadMoreMigration&&(scenario.search||scenario.name==='bird-search'))||(birdSearchBorderMigration&&scenario.name==='bird-search')||(legacyAltaVistaSearch&&scenario.search)||((sharedSearchMigration||stableSearchHoverMigration||searchAlignmentMigration||searchPolishMigration||compactSearchMigration||controlsSearchMigration)&&(scenario.search||scenario.name==='bird-search'))){
      matched=true;
      console.log('PASS '+label+': intentional shared-search changes; candidate search interactions and geometry verified, paired screenshots retained');
      break;
    }
    if(nestSplashMigration&&scenario.name==='bird-home'){
      matched=true;
      console.log('PASS '+label+': intentional Nest artwork change, frame and crossfade verified');
      break;
    }
    if(returnAlignmentMigration&&scenario.theme==='bird'&&scenario.name!=='bird-article'){
      matched=true;
      console.log('PASS '+label+': intentional Return row alignment; paired screenshots retained');
      break;
    }
    if(sharedChromeMigration&&scenario.theme==='bird'){
      matched=true;
      console.log('PASS '+label+': intentional shared chrome alignment; paired screenshots retained');
      break;
    }
    if(captures.before.screenshot.equals(captures.after.screenshot)){
      matched=true;
      console.log('PASS '+label+': exact viewport screenshot and measured styles (attempt '+attempt+')');
      break;
    }
    console.warn(label+' screenshot differs on attempt '+attempt+'; paired artifacts retained');
    }
    if(!matched&&!differences.includes(label+' computed styles/geometry'))differences.push(label+' screenshot pixels');
    count++;
  }
  assert.ok(count>0,'Selected website scope must exercise at least one scenario: '+websiteScope);
  assert.deepEqual(differences,[],'CSS visual comparison differences');
  console.log('PASS: '+count+' real-page desktop/mobile '+(currentOnly?'checks.':'comparisons.'));
}finally{
  if(browser)await browser.close();
  await new Promise(resolve=>server.close(resolve));
  await fs.rm(imageTemp,{recursive:true,force:true});
}
