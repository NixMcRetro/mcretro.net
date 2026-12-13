import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {Script} from 'node:vm';

// Standalone historical play copies; never alter the downloadable originals.
// A lexical storage substitute keeps old scores/settings away from current games.
export const keyboardAndStorage = String.raw`
const localStorage=(()=>{const values=new Map();return Object.freeze({
 getItem(k){return values.get(String(k))??null;},
 setItem(k,v){values.set(String(k),String(v));},
 removeItem(k){values.delete(String(k));},
 clear(){values.clear();}
});})();
window.addEventListener('keydown',event=>{
 if(event.ctrlKey||event.altKey||event.metaKey)return;
 const el=event.target;
 if(el&&typeof el.closest==='function'&&el.closest('input,textarea,select,[contenteditable]:not([contenteditable="false"])'))return;
 if(el&&el.isContentEditable)return;
 if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(event.key)||
    ((event.key===' '||event.key==='Spacebar')&&!(el&&typeof el.closest==='function'&&el.closest('button,a,[role="button"]'))))
  event.preventDefault();
},{capture:true});
`;
const headAddition = '<meta name="robots" content="noindex"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'unsafe-inline\'; style-src \'unsafe-inline\'; img-src data: blob:; media-src data: blob:; font-src data:; base-uri \'none\'; form-action \'none\'"><script>'+keyboardAndStorage+'</script>';
export function playable(source) {
 assert.equal([...source.matchAll(/<head\b[^>]*>/gi)].length,1);
 const scripts=[...source.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)];
 assert.equal(scripts.length,1);
 assert.doesNotMatch(source,/<script\b[^>]*\bsrc\s*=/i);
 // The original games use unqualified localStorage only, never window.localStorage.
 assert.doesNotMatch(scripts[0][1],/\b(?:window|globalThis|self|document)\s*(?:\.\s*localStorage|\[\s*['"]localStorage['"]\s*\])/);
 new Script(keyboardAndStorage+'\n'+scripts[0][1]);
 const charset=/<meta\s+charset\s*=\s*(?:"[^"]+"|'[^']+'|[^\s>]+)\s*\/?>/i;
 return charset.test(source)?source.replace(charset,tag=>tag+headAddition):source.replace(/<head\b[^>]*>/i,tag=>tag+'<meta charset="utf-8">'+headAddition);
}
export function install(site) {
 const root=resolve(site,'games/asteroids-multiverse/history');
 const versions=JSON.parse(readFileSync(resolve(root,'versions.json'),'utf8'));
 const dest=resolve(root,'play');
 assert.ok(!existsSync(dest),'Unexpected pre-existing historical play directory');
 mkdirSync(dest);
 for(const row of versions){
  for(const id of [row.id,row.play_id])assert.match(id,/^[a-z0-9][a-z0-9.-]*$/);
  const data=readFileSync(resolve(root,'snapshots',row.id+'.txt'));
  assert.equal(createHash('sha1').update('blob '+data.length+'\0').update(data).digest('hex'),row.git_blob);
  const source=new TextDecoder('utf-8',{fatal:true}).decode(data);
  writeFileSync(resolve(dest,row.play_id+'.html'),playable(source),'utf8');
 }
 console.log('PASS: '+versions.length+' standalone historical games generated from exact original snapshots.');
}
if(import.meta.url===pathToFileURL(resolve(process.argv[1])).href)install(process.argv[2]||'_site');
