import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync,readdirSync,statSync} from 'node:fs';
import {resolve} from 'node:path';
import {Script} from 'node:vm';
import {execFileSync} from 'node:child_process';

const relative='games/asteroids-multiverse/history';
const root=resolve(process.argv[2]||'_site',relative);
const versions=JSON.parse(readFileSync(resolve(root,'versions.json'),'utf8'));
const page=readFileSync(resolve(root,'index.html'),'utf8');
assert.equal(versions.length,42);
assert.equal(versions[0].id,'snake');
assert.equal(versions[0].git_blob,'d424a36781152038483e75336eab3ffe9f22d34f');
assert.equal(versions.filter(r=>r.origin==='local').length,33);
assert.equal(versions.filter(r=>r.origin==='git').length,9);
assert.equal(new Set(versions.map(v=>v.id)).size,versions.length);
assert.equal(new Set(versions.map(v=>v.git_blob)).size,versions.length);
assert.deepEqual(readdirSync(resolve(root,'snapshots')).sort(),versions.map(v=>v.id+'.txt').sort());
const script=s=>{const matches=[...s.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)];assert.equal(matches.length,1);new Script(matches[0][1]);return matches[0][1];};
const pageScript=script(page);
assert.ok(page.includes("setAttribute('sandbox','allow-scripts allow-downloads')"));
assert.ok(!page.includes('allow-same-origin'));
assert.ok(page.includes("crypto.subtle.digest('SHA-1',all)"));
assert.ok(page.includes("host.replaceChildren()"));
assert.ok(page.includes('href="../"'));
assert.ok(page.includes('Snake — the inspiration'));
assert.equal((page.match(/data-version="/g)||[]).length,versions.length);
assert.ok(pageScript.includes("if(version==='rizz-teleport')"));
assert.ok(pageScript.includes("const localStorage=(()=>{const values=new Map();"));
for(const row of versions){
 const {id,git_blob}=row;
 assert.match(id,/^[a-z0-9][a-z0-9.-]*$/);assert.match(git_blob,/^[a-f0-9]{40}$/);
 const path=resolve(root,'snapshots',id+'.txt');assert.ok(statSync(path).isFile());
 const data=readFileSync(path);const actual=createHash('sha1').update('blob '+data.length+'\0').update(data).digest('hex');
 assert.equal(actual,git_blob,'Historical bytes altered: '+id);
 const sourceBlob=execFileSync('git',['rev-parse','HEAD:'+relative+'/snapshots/'+id+'.txt'],{encoding:'utf8'}).trim();
 assert.equal(sourceBlob,git_blob,'Repository snapshot differs: '+id);
 const source=data.toString('utf8');assert.ok(source.includes('<title>'+row.source_title+'</title>'),'Original title differs: '+id);
 const originalScript=script(source);
 assert.doesNotMatch(source,/<script\b[^>]*\bsrc\s*=/i);
 assert.ok(page.includes('data-version="'+id+'" data-blob="'+git_blob+'"'));
 assert.ok(page.includes('href="snapshots/'+id+'.txt" download="'));
 if(row.origin==='git'){
  assert.match(row.commit,/^[a-f0-9]{40}$/);
  assert.ok(page.includes('/blob/'+row.commit+'/games/asteroids-multiverse/index.html'));
 }else{
  assert.equal(data.length,row.size);
  assert.equal(createHash('sha256').update(data).digest('hex'),row.sha256);
 }
 if(id==='rizz-teleport'){
  assert.equal(row.preview_storage,true);
  new Script("const localStorage=(()=>{const values=new Map();return Object.freeze({getItem(k){return values.get(String(k))??null;},setItem(k,v){values.set(String(k),String(v));}});})();\n"+originalScript);
 }
}
console.log('PASS: 42 exact historical games including Snake; original bytes, checksums, JavaScript syntax, archive links and sandbox configuration.');
