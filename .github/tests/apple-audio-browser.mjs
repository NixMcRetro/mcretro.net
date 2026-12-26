// Real browser audio integration. Linux WebKit is not a physical iPhone.
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import {chromium, webkit, firefox} from 'playwright';
import { visualArtifacts, captureOpenPages } from './browser-diagnostics.mjs';
const captureVisuals = visualArtifacts();

const root=path.resolve(process.argv[2]||'_site');
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.json':'application/json','.mp3':'audio/mpeg','.opus':'audio/ogg','.png':'image/png','.svg':'image/svg+xml','.woff2':'font/woff2'};
const server=http.createServer(async(req,res)=>{
  try {
    let file=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));
    if(!file.startsWith(root+path.sep)) throw Error('Path outside site');
    if((await fs.stat(file)).isDirectory())file=path.join(file,'index.html');
    const bytes=await fs.readFile(file);
    const headers={'Content-Type':mime[path.extname(file)]||'application/octet-stream','Accept-Ranges':'bytes'};
    const range=req.headers.range;
    if(range){
      const match=/^bytes=(\d+)-(\d*)$/.exec(range);
      if(!match){res.writeHead(416,{'Content-Range':'bytes */'+bytes.length});return res.end();}
      const start=Number(match[1]),end=Math.min(match[2]?Number(match[2]):bytes.length-1,bytes.length-1);
      if(start>end){res.writeHead(416,{'Content-Range':'bytes */'+bytes.length});return res.end();}
      const data=bytes.subarray(start,end+1);
      res.writeHead(206,{...headers,'Content-Range':'bytes '+start+'-'+end+'/'+bytes.length,'Content-Length':data.length});return res.end(data);
    }
    res.writeHead(200,{...headers,'Content-Length':bytes.length});res.end(bytes);
  }catch{res.writeHead(404);res.end();}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin='http://127.0.0.1:'+server.address().port;
try{
  for(const [name,type] of Object.entries({chromium,webkit,firefox})){
    const browser=await type.launch();
    try{
      const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:name==='webkit'});
      await page.addInitScript(()=>{
        // Simulate older Safari's absent Object.hasOwn and one autoplay rejection.
        window.__starts=[];window.__block=false;
        const original=HTMLMediaElement.prototype.play;
        HTMLMediaElement.prototype.play=function(...args){
          if(/\/soundborb\/audio(?:-balanced-v1)?\//.test(this.src)){
            if(window.__block){window.__block=false;return Promise.reject(new DOMException('Blocked','NotAllowedError'));}
            this.addEventListener('playing',()=>window.__starts.push(this.currentSrc),{once:true});
          }
          return original.apply(this,args);
        };
        const hasOwn=Object.hasOwn;
        Object.defineProperty(Object,'hasOwn',{value:undefined,writable:true,configurable:true});
        window.__restoreHasOwn=()=>{Object.hasOwn=hasOwn;};
      });
      await page.goto(origin+'/chirp/soundborb/?all');
      await page.waitForFunction(()=>document.querySelectorAll('#sb-pads .sb-pad').length===12);
      await page.evaluate(()=>window.__restoreHasOwn());
      // Real WebKit and Chromium use SVG, not platform-dependent glyphs.
      const controls=await page.locator('.sb-sampler').evaluate(el=>{
        const rect=e=>{const r=e.getBoundingClientRect();return {y:r.y,w:r.width,h:r.height};};
        return {bank:[...el.querySelector('.sb-bank-controls').children].map(rect),actions:[...el.querySelector('.sb-bank-actions').children].map(rect),icons:[...el.querySelectorAll('.sb-pad .sb-play-icon svg,.sb-card-actions svg')].map(rect)};
      });
      assert.ok(controls.bank[1].y>controls.bank[0].y&&Math.abs(controls.bank[0].h-controls.bank[1].h)<1&&Math.abs(controls.bank[0].w-controls.bank[1].w)<1,'Mobile bank controls stack evenly');
      assert.ok(controls.actions.every(a=>Math.abs(a.h-controls.actions[0].h)<1&&Math.abs(a.w-controls.actions[0].w)<1),'Equal mobile bank buttons');
      assert.equal(controls.icons.length,36);
      assert.ok(controls.icons.every(i=>i.w>=22&&i.h>=22),'Readable vector icons');
      const favourite=page.locator('.sb-card-fav').first();
      const activate=()=>name==='firefox'?favourite.click():favourite.tap();
      await activate();
      assert.equal(await favourite.locator('svg').getAttribute('data-icon'),'hearted');
      await activate();
      assert.equal(await page.locator('.sb-card-fav').first().locator('svg').getAttribute('data-icon'),'heart');
      if (captureVisuals) {
        await fs.mkdir('soundborb-preview',{recursive:true});
        await page.locator('.sb-sampler').screenshot({path:'soundborb-preview/sampler-'+name+'-touch.png',animations:'disabled'});
      }
      if(name==='firefox'){
        console.log('firefox: responsive sampler controls and vector favourite states passed');
        await page.close();
        continue;
      }
      await page.evaluate(()=>{window.__block=true;});
      await page.locator('#sb-pads .sb-play').first().tap();
      await page.locator('#sb-audio-error').waitFor({state:'visible'});
      assert.match(await page.locator('#sb-audio-error').textContent(),/Playback was blocked/);
      await page.locator('#sb-pads .sb-play').first().tap();
      await page.waitForFunction(()=>window.__starts.length>=1);
      assert.equal(await page.locator('#sb-audio-error').isVisible(),false);
      assert.match(await page.evaluate(()=>window.__starts.at(-1)), /audio-balanced-v1\//);
      await page.locator('#sb-stop').tap();
      await page.locator('#sb-normalise').uncheck();
      let previous=await page.evaluate(()=>window.__starts.length);
      await page.locator('#sb-pads .sb-play').first().tap();
      await page.waitForFunction(n=>window.__starts.length>n,previous);
      assert.match(await page.evaluate(()=>window.__starts.at(-1)), /audio\//);
      await page.locator('#sb-stop').tap();
      await page.locator('#sb-normalise').check();
      let n=await page.evaluate(()=>window.__starts.length);
      await page.locator('#sb-surprise').tap();
      await page.waitForFunction(n=>window.__starts.length>=n+2,n,{timeout:30000});
      await page.locator('#sb-stop').tap();
      n=await page.evaluate(()=>window.__starts.length);
      await page.locator('#sb-party').tap();
      await page.waitForFunction(n=>window.__starts.length>=n+2,n,{timeout:30000});
      await page.locator('#sb-stop').tap();
      await page.close();
      // Check the real sampler in a fresh context with the engine's native APIs.
      const sampler=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:name==='webkit'});
      await sampler.goto(origin+'/chirp/soundborb/');
      const clip=sampler.locator('#sb-clips button').first();
      const selected=await clip.getAttribute('data-id');
      assert.ok(selected);
      // Hold playback pending to verify that the handoff only needs selection.
      await sampler.evaluate(()=>{ HTMLMediaElement.prototype.play=()=>new Promise(()=>{}); });
      await clip.tap();
      await sampler.waitForFunction(id=>document.querySelector('#sb-selected-play').dataset.id===id,selected);
      assert.equal(await sampler.locator('#open-sampler').getAttribute('href'),'/projects/sb-1/?clip='+encodeURIComponent(selected));
      await sampler.locator('#open-sampler').tap();
      await sampler.waitForSelector('#mms:not([inert])');
      const pads=sampler.locator('#sb-pads .sb-pad');
      assert.equal(await pads.count(),12);
      assert.equal(await pads.first().getAttribute('data-clip-id'),selected);
      assert.ok(await sampler.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
      await sampler.evaluate(()=>{
        const play=HTMLMediaElement.prototype.play;
        HTMLMediaElement.prototype.play=function(...args){
          this.addEventListener('playing',()=>window.padPlaying=true,{once:true});
          return play.apply(this,args);
        };
      });
      await pads.first().tap();
      await sampler.waitForFunction(()=>window.padPlaying);
      await sampler.locator('#sb-stop').tap();
      await sampler.close();
      const goat=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:name==='webkit'});
      await goat.addInitScript(()=>{
        window.__decoded=0;window.__sources=0;window.__decodeFail=false;
        const context=window.AudioContext||window.webkitAudioContext;
        const decode=context.prototype.decodeAudioData;
        context.prototype.decodeAudioData=function(...args){
          if(window.__decodeFail)return Promise.reject(new DOMException('Unsupported','EncodingError'));
          return decode.apply(this,args).then(buffer=>{window.__decoded++;return buffer;});
        };
        const start=AudioBufferSourceNode.prototype.start;
        AudioBufferSourceNode.prototype.start=function(...args){window.__sources++;return start.apply(this,args);};
      });
      await goat.goto(origin+'/projects/goatpad/');
      await goat.evaluate(()=>{window.__decodeFail=true;});
      await goat.locator('#startAudio').tap();
      await goat.waitForFunction(()=>document.querySelector('#audioStatus').textContent.includes('Ogg Opus'));
      assert.equal(await goat.locator('#startAudio').isEnabled(),true);
      await goat.evaluate(()=>{window.__decodeFail=false;});
      await goat.locator('#startAudio').tap();
      await goat.waitForFunction(()=>document.querySelector('#startAudio').hidden||(!document.querySelector('#startAudio').disabled&&document.querySelector('#audioStatus').textContent),null,{timeout:20000});
      if(await goat.locator('#startAudio').isVisible()){
        // A WebKit build with no decoder is allowed only if it reports that limitation,
        // never if it silently fails. Chromium must decode the real recordings.
        assert.equal(name,'webkit');
        assert.match(await goat.locator('#audioStatus').textContent(),/Ogg Opus/);
        console.log(name+': Ogg Opus decoder unavailable; unsupported-format notice verified, actual playback not covered.');
      }else{
        assert.ok(await goat.evaluate(()=>window.__decoded>=8),'Eight real initial samples decoded');
        if(await goat.locator('#autoGoat').getAttribute('aria-pressed')==='true')await goat.locator('#autoGoat').tap();
        const pad=goat.locator('button[data-sample="11"]');
        if(!(await pad.evaluate(el=>el.classList.contains('active'))))await pad.tap();
        await goat.waitForFunction(()=>window.__sources>0,null,{timeout:20000});
        console.log(name+': real GOATPAD Opus sample playback passed');
      }
      await goat.close();
      console.log(name+': Soundborb MP3 tap, recovery, Surprise Me and Party Parrot passed');
    }catch(error){
      await captureOpenPages(browser,'soundborb-preview','audio-'+name);
      throw error;
    }finally{await browser.close();}
  }
}finally{await new Promise(r=>server.close(r));}
