import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const read = path => readFileSync(new URL('../../' + path, import.meta.url), 'utf8');
const footer = read('_includes/footer.html');
const css = read('assets/css/style.css');

test('shared footer has no inline styles', () => {
  assert.doesNotMatch(footer, /\bstyle\s*=/i);
  for (const name of ['footer-rule', 'footer-badges', 'footer-badge', 'footer-details']) {
    assert.ok(footer.includes('class="' + name + '"'));
    assert.ok(css.includes('.site-footer .' + name + ' {'));
  }
});

test('McRetro retains eight footer badges with the new animated toggle', () => {
  const strip = footer.match(/<div class="footer-badges">([\s\S]*?)<\/div>/)?.[1] || '';
  const names = [
    'cc-by-nc-nd.svg', 'nsnow3.gif', 'ie4get.gif', 'icqdl.gif',
    'gaaaay.gif', 'tor.gif', 'mircnow.gif', 'dogecoin.gif'
  ];
  const badges = [...strip.matchAll(/<img\b[^>]*class="footer-badge"[^>]*>/g)];
  assert.equal(badges.length, names.length);
  assert.deepEqual(badges.map(([tag]) => tag.match(/src="\/assets\/images\/footer\/([^"]+)"/)?.[1]), names);
  for (const [tag] of badges) {
    assert.match(tag, /\bheight="31"/);
    assert.match(tag, /\bwidth="88"/);
    assert.match(tag, /\balt="[^"]+"/);
  }
  assert.match(strip, /<button\b[^>]*data-no-straight-toggle[^>]*aria-pressed="false"/);
  assert.match(strip, /title="Best viewed with absolutely no straight lines\."/);
  assert.doesNotMatch(footer, /src="\/assets\/images\/footer\/debian\.gif"/);
  const original = readFileSync(new URL('../../assets/images/footer/debian.gif', import.meta.url));
  assert.match(original.subarray(0, 6).toString('ascii'), /^GIF8[79]a$/);
  const replacement = readFileSync(new URL('../../assets/images/footer/gaaaay.gif', import.meta.url));
  assert.match(replacement.subarray(0, 6).toString('ascii'), /^GIF8[79]a$/);
  assert.equal(replacement.readUInt16LE(6), 88);
  assert.equal(replacement.readUInt16LE(8), 31);
  assert.doesNotMatch(footer, /biggayroll\.gif|footer-pride/);
  const hamster = readFileSync(new URL('../../assets/images/footer/biggayroll.gif', import.meta.url));
  assert.match(hamster.subarray(0, 6).toString('ascii'), /^GIF8[79]a$/);
  assert.match(footer, /counter\.gif/);
});

test('Channel Chirp puts the active-only exit toggle in its sidebar, not the footer', () => {
  const chirp = footer.match(/<footer class="site-footer site-footer--chirp"[^>]*>([\s\S]*?)<\/footer>/)?.[1] || '';
  const sidebar = read('_includes/channel-chirp-sidebar.html');
  assert.doesNotMatch(chirp, /data-no-straight-toggle|gaaaay\.gif/);
  assert.match(sidebar, /<button\b[^>]*class="no-straight-toggle chirp-gay-exit"[^>]*data-no-straight-toggle[^>]*data-no-straight-exit-only\s+hidden\b[^>]*aria-pressed="false"/);
  assert.match(sidebar, /src="\/assets\/images\/footer\/gaaaay\.gif"/);
  assert.match(read('assets/css/no-straight-lines.css'), /\.no-straight-toggle\[hidden\]\s*\{\s*display:\s*none\s*!important/);
});

test('visitor counter alignment targets its actual nested markup', () => {
  assert.match(footer, /<span class="footer-detail-line">You are visitor number <img\b/);
  assert.match(read('assets/css/overrides.css'), /\.site-footer \.footer-detail-line > img\s*\{\s*vertical-align: middle;/);
});

test('McRetro footer uses one consistent gap and retains its theme-aware divider', () => {
  assert.doesNotMatch(footer, /<br\s*\/?\s*>/);
  assert.match(css, /\.site-footer:not\(\.site-footer--chirp\) \{[^}]*--footer-gap: 1\.3rem;[^}]*gap: var\(--footer-gap\);[^}]*padding-block: var\(--footer-gap\);/);
  const expected = new Map([
    ['footer-rule', ['border: 0.5px solid var(--border);', 'text-align: center;', 'margin: 0 auto;', 'width: 100%;']],
    ['footer-badges', ['display: flex;', 'flex-wrap: wrap;', 'justify-content: center;', 'gap: 4px 6px;']],
    ['footer-badge', ['margin: 0;']],
    ['footer-details', ['max-width: 80%;', 'min-width: 50%;', 'margin: 0 auto;', 'text-align: center;']]
  ]);
  for (const [name, declarations] of expected) {
    const start = css.indexOf('.site-footer .' + name + ' {');
    assert.ok(start >= 0, name + ' CSS missing');
    const block = css.slice(start, css.indexOf('}', start));
    for (const declaration of declarations) assert.ok(block.includes(declaration), name + ': ' + declaration);
  }
});

test('RSS feed uses a themed inline SVG in the footer, not the sidebar', () => {
  const sidebar = read('_includes/sidebar.html');
  const overrides = read('assets/css/overrides.css');
  assert.match(footer, /class="footer-rss-link" href="\{\{ '\/feed\.xml' \| relative_url \}\}"/);
  assert.match(footer, /<svg class="footer-rss-icon"[^>]*aria-hidden="true"/);
  const finalLine = footer.slice(footer.lastIndexOf('<span class="footer-detail-line">'), footer.indexOf('</p>', footer.lastIndexOf('<span class="footer-detail-line">')));
  assert.ok(finalLine.indexOf('We are powered by') < finalLine.indexOf('footer-rss-link'));
  assert.match(finalLine, /GitHub Pages<\/a>\.\s*<a class="footer-rss-link"/);
  assert.match(finalLine, /<span class="footer-rss-text">RSS Feed<\/span><\/a>\./);
  assert.doesNotMatch(finalLine, /<span aria-hidden="true"> · <\/span>/);
  assert.doesNotMatch(sidebar, /sidebar-rss-link|Subscribe via RSS/);
  assert.match(footer, /since sometime in the mid-1990s\./);
  assert.doesNotMatch(footer, /<i>sometime<\/i>/);
  assert.match(overrides, /\.site-footer \.footer-rss-icon \{/);
  const rssLinkCss = overrides.match(/\.site-footer \.footer-rss-link \{([^}]+)\}/)?.[1] || '';
  const rssIconCss = overrides.match(/\.site-footer \.footer-rss-icon \{([^}]+)\}/)?.[1] || '';
  assert.match(rssLinkCss, /display: inline;/);
  assert.doesNotMatch(rssLinkCss, /inline-flex|vertical-align: middle/);
  assert.match(rssIconCss, /vertical-align: -0\.12em;/);
  assert.match(rssLinkCss, /text-decoration: none;/);
  assert.match(overrides, /\.site-footer \.footer-rss-link:hover \.footer-rss-text/);
  assert.match(overrides, /\.site-footer \.footer-rss-link:focus-visible \.footer-rss-text/);
  assert.match(overrides, /text-underline-offset: 0\.12em;/);
  assert.match(overrides, /:root\[data-theme="dark"\] \.site-footer \.footer-rss-icon \{/);
});

test('Gay Mode cursor effects remain opt-in and use an external rainbow cursor', () => {
  const source = read('assets/js/no-straight-lines.js');
  const styles = read('assets/css/no-straight-lines.css');
  assert.match(styles, /:root\[data-no-straight-lines\]\s*\{\s*cursor: var\(--pride-cursor, url\("\/assets\/images\/footer\/rainbow-cursor\.svg"\)\) 2 2, auto;/);
  assert.match(read('assets/images/footer/rainbow-cursor.svg'), /<svg\b/);
  assert.match(styles, /pointer-events: none;/);
  assert.match(source, /if \(!enabled \|\| reducedMotion\.matches/);
  assert.match(source, /document\.addEventListener\("pointermove"/);
  assert.match(source, /document\.addEventListener\("click"/);
  assert.match(source, /target\.closest\("\[data-no-straight-toggle\]"\)/);
  assert.match(source, /event\.pointerType !== "mouse" && event\.pointerType !== "pen"/);
  assert.doesNotMatch(source, /preventDefault\(|stopPropagation\(/);
});

test('sunset lesbian and gay men glitter palettes each preserve seven stripes', () => {
  const source = read('assets/js/no-straight-lines.js');
  const raw = source.match(/const palettes = (\[[\s\S]*?\n  \]);/)?.[1];
  assert.ok(raw);
  const palettes = JSON.parse(raw);
  assert.deepEqual(palettes.map(palette => palette.length), [6, 5, 7, 3, 4, 7, 3, 4]);
  assert.deepEqual(palettes[2], ["#d52d00", "#ef7627", "#ff9a56", "#ffffff", "#d162a4", "#b55690", "#a30262"]);
});

test('rainbow trail starts behind a conventional pointer and wonkiness spans all page regions', () => {
  const source = read('assets/js/no-straight-lines.js');
  const styles = read('assets/css/no-straight-lines.css');
  assert.match(source, /const tailX = x \+ \(arrow \? 11 : 4\)/);
  assert.match(source, /const tailY = y \+ \(arrow \? 20 : 15\)/);
  assert.match(source, /x: tailX \+/);
  assert.match(source, /y: tailY \+/);
  for (const selector of ['.logo-area > .site-logo', '.nav-list > li > a', '.widgettitle', '.post-content :is(', '.footer-details .footer-detail-line']) {
    assert.ok(styles.includes(selector), selector);
  }
  assert.match(styles, /rotate: var\(--wonky-angle\)/);
  assert.match(styles, /rotate: var\(--wonky-counter-angle\)/);
  assert.doesNotMatch(styles, /(?:^|\n)\s*:root\[data-no-straight-lines\] body\s*\{/);
});

function gayModeFixture({reduced = false, persisted = false} = {}) {
  const handlers = {}, winHandlers = {}, timers = new Map(), frames = new Map();
  let nextId = 0, storage = persisted ? '1' : '0', now = 1000, searchObserver, motionListener;
  const drawn = [];
  const ctx = {setTransform(){}, clearRect(){}, save(){}, restore(){}, rotate(){},
    translate(x,y){drawn.push([x,y]);}, beginPath(){}, moveTo(){}, lineTo(){}, closePath(){}, fill(){}, fillRect(){}};
  class Element {
    constructor(attrs = {}) {this.attrs = {...attrs}; this.children = []; this.textContent = ''; this.listeners = {};}
    getAttribute(name){return this.attrs[name] ?? null;}
    hasAttribute(name){return name in this.attrs;}
    setAttribute(name,value){this.attrs[name] = String(value);}
    removeAttribute(name){delete this.attrs[name];}
    toggleAttribute(name,value){if(value)this.setAttribute(name,'');else this.removeAttribute(name);}
    addEventListener(name,fn){this.listeners[name]=fn;}
    appendChild(child){this.children.push(child);child.parentElement=this;}
    remove(){if(this.parentElement)this.parentElement.children=this.parentElement.children.filter(c=>c!==this);}
    closest(selector){return selector === '[data-no-straight-toggle]' && this.hasAttribute('data-no-straight-toggle') ? this : null;}
    getBoundingClientRect(){return {left:10,top:20,width:88,height:31};}
    getContext(){return ctx;}
  }
  const root = new Element(), body = new Element(), cycle = new Element();
  const toggle = new Element({'data-no-straight-toggle':'','aria-pressed':'false'});
  const exit = new Element({'data-no-straight-toggle':'','data-no-straight-exit-only':''});
  const png = new Element({href:'/favicon.png?v=original',type:'image/png',sizes:'32x32'});
  const ico = new Element({href:'/favicon.ico?v=original'});
  const status = new Element();status.textContent = 'Searching adventures…';
  const search = new Element();search.querySelectorAll = () => [status];
  const document = {
    documentElement:root,body,
    querySelectorAll(s) {
      if(s === '[data-no-straight-toggle]') return [toggle,exit];
      if(s.startsWith('link[')) return [png,ico];
      return [];
    },
    querySelector(s){return s === '.textcycle' ? cycle : s.startsWith('#search') ? search : null;},
    createElement(){return new Element();},
    addEventListener(name,fn){handlers[name]=fn;}
  };
  const motion = {matches:reduced,addEventListener(_,fn){motionListener=fn;}};
  runInNewContext(read('assets/js/no-straight-lines.js'),{
    document,Element,window:{matchMedia:()=>motion,innerWidth:800,innerHeight:600,addEventListener(n,fn){winHandlers[n]=fn;}},
    sessionStorage:{getItem:()=>storage,setItem(_,v){storage=v;}},
    CSS:{supports:()=>false},getComputedStyle:()=>({cursor:'url(rainbow-cursor-1.svg)'}),
    performance:{now:()=>now},Math:Object.assign(Object.create(Math),{random:()=>0}),
    requestAnimationFrame(fn){frames.set(++nextId,fn);return nextId;},
    cancelAnimationFrame(id){frames.delete(id);},
    setInterval(fn){timers.set(++nextId,fn);return nextId;},
    clearInterval(id){timers.delete(id);},
    MutationObserver:class{constructor(fn){this.fn=fn;}observe(node){if(node===search)searchObserver=this.fn;}disconnect(){}}
  });
  const target = new Element();
  const event = {target,detail:1,button:0,clientX:100,clientY:100};
  return {root,body,cycle,toggle,exit,png,ico,status,timers,drawn,handlers,event,
    get storage(){return storage;},
    enable(){toggle.listeners.click({...event,target:toggle});},
    escape(){handlers.keydown({key:'Escape',target});},
    searchChanged(text){status.textContent=text;searchObserver();},
    motion(value){motion.matches=value;motionListener();},
    advance(ms){now+=ms;const pending=[...frames.values()];frames.clear();pending.forEach(fn=>fn(now));}
  };
}

test('Gay Mode restores original favicons, taglines and exit state; all palettes change without blocking clicks', () => {
  const app=gayModeFixture({reduced:true});
  assert.equal(app.root.hasAttribute('data-no-straight-lines'),false);
  assert.equal(app.png.getAttribute('href'),'/favicon.png?v=original');
  assert.equal(app.cycle.children.length,0);
  assert.equal(app.exit.hidden,true);
  app.enable();
  assert.equal(app.storage,'1');
  assert.equal(app.exit.hidden,false);
  assert.equal(app.root.getAttribute('data-pride-palette'),'0');
  assert.equal(app.png.getAttribute('href'),'/assets/favicon/favicon-pride.svg');
  assert.equal(app.ico.getAttribute('type'),'image/svg+xml');
  assert.equal(app.cycle.children[0].textContent,'🌈 Straight lines are a known issue');
  assert.equal(app.timers.size,0);
  assert.equal(app.status.hasAttribute('data-no-straight-loading'),true);
  app.searchChanged('12 adventures found');
  assert.equal(app.status.hasAttribute('data-no-straight-loading'),false);
  app.handlers.click(app.event);
  assert.equal(app.root.getAttribute('data-pride-palette'),'1');
  app.handlers.click(app.event);
  assert.equal(app.root.getAttribute('data-pride-palette'),'0');
  app.handlers.dblclick(app.event);
  assert.equal(app.body.children.length,0,'reduced motion does not create canvas');
  app.motion(false);
  assert.equal(app.timers.size,1);
  [...app.timers.values()][0]();
  assert.equal(app.cycle.children[0].textContent,'🧪 Successfully failed heterosexual compatibility testing!');
  app.escape();
  assert.equal(app.storage,'0');
  assert.equal(app.root.hasAttribute('data-pride-palette'),false);
  assert.deepEqual(app.png.attrs,{href:'/favicon.png?v=original',type:'image/png',sizes:'32x32'});
  assert.deepEqual(app.ico.attrs,{href:'/favicon.ico?v=original'});
  assert.equal(app.cycle.children.length,0);
  assert.equal(app.timers.size,0);
  assert.equal(app.exit.hidden,true);
  assert.equal(app.toggle.getAttribute('aria-pressed'),'false');
});

test('persisted Gay Mode draws a symmetric heart contour and Escape removes its canvas', () => {
  const app=gayModeFixture({persisted:true});
  assert.equal(app.root.hasAttribute('data-no-straight-lines'),true);
  app.handlers.dblclick({...app.event,detail:2});
  app.advance(400);
  assert.equal(app.drawn.length,96);
  assert.ok(Math.min(...app.drawn.map(p=>p[0])) < 40);
  assert.ok(Math.max(...app.drawn.map(p=>p[0])) > 160);
  assert.ok(Math.abs(app.drawn[0][0]-100)<1e-6);
  assert.ok(Math.abs(app.drawn[24][0]+app.drawn[72][0]-200)<1e-6);
  assert.ok(Math.abs(app.drawn[24][1]-app.drawn[72][1])<1e-6);
  app.escape();
  assert.equal(app.body.children.length,0);
  app.handlers.click(app.event);
  assert.equal(app.body.children.length,0);
});

test('pride cursors retain the original arrow shape and use the exact glitter colours', () => {
  const source=read('assets/js/no-straight-lines.js');
  const palettes=JSON.parse(source.match(/const palettes = (\[[\s\S]*?\n  \]);/)[1]);
  for(let i=0;i<palettes.length;i++){
    const svg=read('assets/images/footer/rainbow-cursor'+(i?'-'+i:'')+'.svg');
    assert.match(svg,/width="24" height="24"/);
    assert.match(svg,/M2 2L2 19L7 14L11 22L15 20L11 12L18 12Z/);
    assert.deepEqual([...svg.matchAll(/stop-color="(#[a-f0-9]+)"/g)].map(m=>m[1]),palettes[i].flatMap(c=>[c,c]));
  }
  const original=readFileSync(new URL('../../assets/favicon/favicon-96x96.png',import.meta.url));
  const svg=read('assets/favicon/favicon-pride.svg');
  const embedded=svg.match(/data:image\/png;base64,([^"]+)/)[1];
  assert.deepEqual(Buffer.from(embedded,'base64'),original);
});


test('acknowledgement is shared by both footer presentations without location dependence', () => {
  const statement = read('_includes/acknowledgement-of-country.html');
  assert.equal(statement.trim(), "<div class=\"acknowledgement-of-country\" data-pagefind-ignore=\"all\">\n  <p>I acknowledge the Traditional Custodians of the Country on which I live, and pay my respects to Elders past and present.</p>\n  <p class=\"acknowledgement-closing\">Always was, always will be Aboriginal land.</p>\n</div>");
  assert.equal(footer.split('{% include acknowledgement-of-country.html %}').length, 3);
  assert.ok(footer.trim().endsWith('</footer>\n{% include acknowledgement-of-country.html %}\n{% endunless %}'));
  assert.match(footer, /<footer class="site-footer site-footer--chirp"[^>]*>[\s\S]*?\{% include acknowledgement-of-country.html %\}\s*<\/footer>/);
  const band = css.match(/(?:^|\n)\.acknowledgement-of-country \{([^}]+)\}/)?.[1] || '';
  assert.match(band, /width: 100%;/);
  assert.match(band, /flex-shrink: 0;/);
  assert.match(band, /text-align: center;/);
  assert.doesNotMatch(statement, /<a\b|<img\b|<script\b|data-no-straight|style=/);
});

test('acknowledgement uses compact regular text and Chirp copyright styles cannot reset its centring', () => {
  const band = css.match(/(?:^|\n)\.acknowledgement-of-country \{([^}]+)\}/)?.[1] || '';
  assert.match(band, /font-size: \.8125rem;/);
  assert.match(band, /font-weight: 400;/);
  assert.match(band, /padding: \.65rem 5%;/);
  assert.match(band, /background: #000000;/);
  assert.match(band, /color: #E6E6E6;/);
  assert.match(band, /border: 0;/);
  assert.match(css, /\.acknowledgement-of-country > p \{[^}]*margin: 0 auto;/);
  const bird = read('assets/css/channel-chirp.css');
  assert.doesNotMatch(bird, /\.site-footer--chirp p\s*[,\{]/);
  assert.match(bird, /\.site-footer--chirp > p\s*\{/);
});

test('stacked McRetro sidebar retains just the thin footer divider', () => {
  const overrides = read('assets/css/overrides.css');
  assert.match(overrides, /@media screen and \(max-width: 860px\) \{\s*\.sidebar-mode-mcretro > \.widget:last-of-type \{\s*border-bottom: 0;\s*padding-bottom: 0;\s*margin-bottom: 0;/);
  assert.doesNotMatch(overrides, /\.sidebar > \.widget:last-of-type/);
});
