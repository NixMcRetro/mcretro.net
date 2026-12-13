import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync,readdirSync,statSync} from 'node:fs';
import {resolve} from 'node:path';
import {Script,runInNewContext} from 'node:vm';
import {execFileSync} from 'node:child_process';
import {playable,keyboardAndStorage} from './asteroids-history-play.mjs';

const relative='games/asteroids-multiverse/history';
const root=resolve(process.argv[2]||'_site',relative);
const versions=JSON.parse(readFileSync(resolve(root,'versions.json'),'utf8'));
const page=readFileSync(resolve(root,'index.html'),'utf8');
function dateInfo(row) {
 const iso=row.origin==='git'?row.git_commit_date:row.archive_date+'+11:00';
 assert.match(iso,/^2026-12-\d{2}T\d{2}:\d{2}:\d{2}(?:Z|\+11:00)$/);
 const parts=Object.fromEntries(new Intl.DateTimeFormat('en-AU',{timeZone:'Australia/Sydney',day:'numeric',month:'long',year:'numeric',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date(iso)).map(x=>[x.type,x.value]));
 const day=Number(parts.day),suffix=day%100>=11&&day%100<=13?'th':({1:'st',2:'nd',3:'rd'}[day%10]||'th');
 return {iso,label:day+suffix+' '+parts.month+' '+parts.year+', '+parts.hour+':'+parts.minute};
}
assert.equal(versions.length,42);
assert.equal(versions[0].id,'snake');
assert.equal(versions[0].git_blob,'d424a36781152038483e75336eab3ffe9f22d34f');
assert.equal(versions.filter(r=>r.origin==='local').length,33);
assert.equal(versions.filter(r=>r.origin==='git').length,9);
assert.equal(new Set(versions.map(v=>v.id)).size,versions.length);
assert.equal(new Set(versions.map(v=>v.git_blob)).size,versions.length);
assert.equal(new Set(versions.map(v=>v.play_id)).size,versions.length);
assert.deepEqual(readdirSync(resolve(root,'snapshots')).sort(),versions.map(v=>v.id+'.txt').sort());
assert.deepEqual(readdirSync(resolve(root,'play')).sort(),versions.map(v=>v.play_id+'.html').sort());
assert.doesNotMatch(page,/<(?:iframe|script)\b/i);
assert.ok(page.includes('href="../"'));
assert.doesNotMatch(page, /assigned retrospectively|Early version numbers/);
assert.doesNotMatch(page, /[\u2013\u2014]/);
assert.doesNotMatch(page, /github\.com|Recovered timestamp|Development Museum/);
assert.equal((page.match(/>Play<\/a>/g)||[]).length,42);
assert.equal((page.match(/>Download<\/a>/g)||[]).length,42);
assert.equal((page.match(/<time datetime=/g)||[]).length,42);
assert.ok(page.includes('Date and Time (AEDT)'));
assert.equal(dateInfo(versions[0]).label,'10th December 2026, 14:30');
assert.equal(dateInfo(versions.find(r=>r.id==='1.4.2')).label,'11th December 2026, 03:34');
assert.equal(dateInfo(versions.find(r=>r.id==='1.5.29')).label,'13th December 2026, 16:11');
assert.equal((page.match(/href="play\//g)||[]).length,42);
const prototypes=versions.filter(r=>r.archive_version);
assert.deepEqual(prototypes.map(r=>r.archive_version),['0.1.0','0.2.0','0.2.1','0.3.0','0.4.0','0.5.0','0.5.1','0.6.0','0.7.0','0.8.0','0.9.0']);
assert.deepEqual(prototypes.map(r=>r.archive_date),prototypes.map(r=>r.archive_date).sort());
assert.ok(prototypes.every(r=>!r.version&&r.play_id===r.archive_version));
assert.equal(versions[0].play_id,'snake');
let handler;
const context={window:{addEventListener(type,fn,options){assert.equal(type,'keydown');assert.equal(options.capture,true);handler=fn;}},localStorage:{getItem(){throw Error('Unexpected real storage read')},setItem(){throw Error('Unexpected real storage write')}}};
runInNewContext(keyboardAndStorage+'\nlocalStorage.setItem("score", "123");if(localStorage.getItem("score")!=="123")throw Error("In-memory storage failed");',context);
function prevented(key,options={}){let prevented=false;handler({key,target:null,preventDefault(){prevented=true},...options});return prevented;}
for(const key of ['ArrowUp','ArrowDown','ArrowLeft','ArrowRight',' '])assert.ok(prevented(key));
assert.ok(!prevented('ArrowUp',{target:{closest:()=>true}}));
assert.ok(!prevented('ArrowLeft',{altKey:true}));
assert.ok(!prevented(' ',{target:{closest:selector=>selector.startsWith('button')}}));
for(const row of versions){
 const {id,git_blob,play_id}=row;
 assert.match(id,/^[a-z0-9][a-z0-9.-]*$/);assert.match(git_blob,/^[a-f0-9]{40}$/);
 const path=resolve(root,'snapshots',id+'.txt');assert.ok(statSync(path).isFile());
 const data=readFileSync(path);const actual=createHash('sha1').update('blob '+data.length+'\0').update(data).digest('hex');
 assert.equal(actual,git_blob,'Historical bytes altered: '+id);
 const sourceBlob=execFileSync('git',['rev-parse','HEAD:'+relative+'/snapshots/'+id+'.txt'],{encoding:'utf8'}).trim();
 assert.equal(sourceBlob,git_blob,'Repository snapshot differs: '+id);
 const source=data.toString('utf8');assert.ok(source.includes('<title>'+row.source_title+'</title>'),'Original title differs: '+id);
 const scripts=[...source.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)];assert.equal(scripts.length,1);new Script(scripts[0][1]);
 assert.equal(readFileSync(resolve(root,'play',play_id+'.html'),'utf8'),playable(source));
 const name=id==='snake'?'Snake':row.archive_version||row.version;
 const date=dateInfo(row);
 assert.ok(page.includes('<tr><td>'+name+'</td><td><time datetime="'+date.iso+'">'+date.label+'</time></td>'));
 assert.ok(page.includes('href="play/'+play_id+'.html"'));
 assert.ok(page.includes('href="snapshots/'+id+'.txt" download="'));
 if(row.origin==='git'){
  assert.match(row.commit,/^[a-f0-9]{40}$/);
  // Historical commit provenance remains in versions.json, not the public listing.
 }else{
  assert.equal(data.length,row.size);
  assert.equal(createHash('sha256').update(data).digest('hex'),row.sha256);
 }
}
console.log('PASS: 42 exact originals, 42 standalone play pages, retrospective versions, keyboard scroll suppression, temporary storage and directory links.');
