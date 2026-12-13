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
assert.equal(versions.length,9);
assert.equal(new Set(versions.map(v=>v.version)).size,versions.length);
assert.deepEqual(readdirSync(resolve(root,'snapshots')).sort(),versions.map(v=>v.version+'.txt').sort());
const script=s=>{const matches=[...s.matchAll(/<script>([\s\S]*?)<\/script>/g)];assert.equal(matches.length,1);new Script(matches[0][1]);};
script(page);
assert.ok(page.includes("setAttribute('sandbox','allow-scripts allow-downloads')"));
assert.ok(!page.includes('allow-same-origin'));
assert.ok(page.includes("crypto.subtle.digest('SHA-1',all)"));
assert.ok(page.includes("host.replaceChildren()"));
assert.ok(page.includes('href="../"'));
for(const row of versions){
 const {version,commit,git_blob}=row;
 assert.match(version,/^\d+\.\d+\.\d+$/);assert.match(commit,/^[a-f0-9]{40}$/);assert.match(git_blob,/^[a-f0-9]{40}$/);
 const path=resolve(root,'snapshots',version+'.txt');assert.ok(statSync(path).isFile());
 const data=readFileSync(path);const actual=createHash('sha1').update('blob '+data.length+'\0').update(data).digest('hex');
 assert.equal(actual,git_blob,'Historical bytes altered: '+version);
 const sourceBlob=execFileSync('git',['rev-parse','HEAD:'+relative+'/snapshots/'+version+'.txt'],{encoding:'utf8'}).trim();
 assert.equal(sourceBlob,git_blob,'Repository snapshot differs: '+version);
 const source=data.toString('utf8');assert.ok(source.includes('<title>Asteroids Multiverse - '+version+'</title>'));
 script(source);
 assert.doesNotMatch(source,/<script\b[^>]*\bsrc\s*=/i);
 assert.ok(page.includes('data-version="'+version+'" data-blob="'+git_blob+'"'));
 assert.ok(page.includes('href="snapshots/'+version+'.txt" download="Asteroids-Multiverse-'+version+'.html"'));
 assert.ok(page.includes('/blob/'+commit+'/games/asteroids-multiverse/index.html'));
}
console.log('PASS: nine exact historical snapshots, JavaScript syntax, archive links, and sandbox configuration.');
