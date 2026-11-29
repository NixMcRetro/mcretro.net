// Verify an insertion-only CSS documentation change against a Git baseline.
import { execFileSync } from 'node:child_process';
import assert from 'node:assert/strict';

const [base, head = 'HEAD'] = process.argv.slice(2);
if (!base) throw new Error('Usage: node .github/tests/css-documentation-only.mjs BASE [HEAD]');
const git = (...args) => execFileSync('git', args, {maxBuffer: 32 * 1024 * 1024});
const resolve = ref => git('rev-parse', '--verify', ref + '^{commit}').toString().trim();
const left = resolve(base), right = resolve(head);
const paths = ref => git('ls-tree','-r','--name-only','-z',ref).toString().split('\0').filter(p=>p.endsWith('.css')).sort();
const files = paths(left);
assert.deepEqual(paths(right), files, 'Tracked CSS inventory changed');
let added = 0;
for (const file of files) {
  const original = git('show',left+':'+file).toString('utf8');
  const candidate = git('show',right+':'+file).toString('utf8');
  // Find actual CSS comment tokens, ignoring quoted strings and escapes.
  const comments = [];
  let quote = null;
  for (let i=0;i<candidate.length;) {
    const c=candidate[i];
    if (quote) {
      if (c==='\\') { i+=2; continue; }
      if (c===quote) quote=null;
      i++; continue;
    }
    if (c==='\\') { i+=2; continue; }
    if (c==='"' || c==="'") { quote=c; i++; continue; }
    if (candidate.startsWith('/*',i)) {
      const end=candidate.indexOf('*/',i+2);
      assert.ok(end>=0, file+': unterminated CSS comment');
      if (candidate.startsWith('/* CSS-DOC:',i) && (i===0 || candidate[i-1]==='\n') && candidate[end+2]==='\n') {
        comments.push({start:i,end:end+3});
      }
      i=end+2; continue;
    }
    i++;
  }
  // Compare in original order; preserve any already existing CSS-DOC comments.
  let a=0,b=0,count=0;
  for (const {start,end} of comments) {
    const preceding=candidate.slice(b,start);
    assert.equal(original.slice(a,a+preceding.length), preceding, file+': non-documentation content changed');
    a+=preceding.length;
    const block=candidate.slice(start,end);
    if (original.startsWith(block,a)) a+=block.length;
    else count++;
    b=end;
  }
  assert.equal(original.slice(a), candidate.slice(b), file+': non-documentation content changed');
  added+=count;
  console.log(file+': '+count+' new comment blocks; original text preserved');
}
assert.ok(added>0,'No new CSS-DOC comment blocks found');
console.log('PASS: '+files.length+' stylesheets, '+added+' new comment blocks, no other CSS changes.');
