import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {visualArtifacts,captureFailure,captureOpenPages} from './browser-diagnostics.mjs';

test('routine PRs opt out; manual and local runs retain full visual output',()=>{
  assert.equal(visualArtifacts({BROWSER_VISUAL_ARTIFACTS:'0'}),false);
  assert.equal(visualArtifacts({BROWSER_VISUAL_ARTIFACTS:'1'}),true);
  assert.equal(visualArtifacts({}),true);
});

test('failure diagnostics are bounded and do not mask test errors',async t=>{
  const dir=await fs.mkdtemp(path.join(os.tmpdir(),'browser-diagnostics-'));
  t.after(()=>fs.rm(dir,{recursive:true,force:true}));
  const calls=[];
  const page={isClosed:()=>false,screenshot:async options=>{calls.push(options);await fs.writeFile(options.path,'fixture');}};
  assert.equal(await captureFailure(page,dir,'failed'),true);
  assert.equal(calls[0].timeout,5000);
  assert.equal(calls[0].fullPage,false);
  assert.equal(await fs.readFile(path.join(dir,'failed.png'),'utf8'),'fixture');
  assert.equal(await captureFailure({isClosed:()=>true},dir,'closed'),false);
  assert.equal(await captureFailure({isClosed:()=>false,screenshot:async()=>{throw Error('browser closed');}},dir,'unavailable'),false);
  await captureOpenPages({contexts:()=>[{pages:()=>[page]}]},dir,'audio');
  assert.equal(await fs.readFile(path.join(dir,'audio-failure-1.png'),'utf8'),'fixture');
  assert.deepEqual((await fs.readdir(dir)).sort(),['audio-failure-1.png','failed.png']);
});
