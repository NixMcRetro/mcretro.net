import {determineScope} from './release-verification-scope.mjs';
const path="games/asteroids-multiverse/index.html";
async function scopeTests() {
  const a="a".repeat(40),b="b".repeat(40),now=Date.parse("2026-12-14T00:00:00Z");
  const step=name=>({name,conclusion:"success"});
  const jobs=[{name:"release-source",conclusion:"success",steps:[step("Require the exact public corresponding-source release")]},{name:"build",conclusion:"success",steps:[]},{name:"deploy",conclusion:"success",steps:[step("Deploy to GitHub Pages"),step("Verify live VRAMpage runtime, cartridges and source"),step("Verify live EK-1 runtime and corresponding-source download")]}];
  const run={id:101,event:"push",head_branch:"main",status:"completed",conclusion:"success",head_sha:a,created_at:"2026-12-13T00:00:00Z"};
  const compare={status:"ahead",behind_by:0,base_commit:{sha:a},merge_base_commit:{sha:a},total_commits:2,commits:[{sha:"c".repeat(40)},{sha:b}],files:[{filename:path,status:"modified"}]};
  let count=0;
  const check=async(expected,{runs=[run],details={jobs,total_count:jobs.length},comparison=compare,event="push",standalone=true,fail=false}={})=>{
    const get=async(url)=>{if(fail)throw Error("network");if(url.startsWith("/actions/workflows/"))return {workflow_runs:runs};if(url.startsWith("/actions/runs/"))return details;if(url.startsWith("/compare/"))return comparison;throw Error("unknown");};
    const r=await determineScope({event,head:b,runId:999,standalone,now,get});
    if(r.scope!==expected)throw Error(`Expected ${expected}, got ${r.scope}: ${r.reason}`);
    count++;
  };
  await check("asteroids-only");
  await check("asteroids-only",{event:"pull_request"});
  await check("full",{event:"schedule"});
  await check("full",{event:"workflow_dispatch"});
  await check("full",{standalone:false});
  await check("full",{fail:true});
  await check("full",{runs:[]});
  await check("full",{runs:[{...run,conclusion:"failure"}]});
  await check("full",{runs:[{...run,status:"in_progress",conclusion:null},run]});
  await check("full",{runs:[{...run,created_at:"2026-12-01T00:00:00Z"}]});
  await check("full",{details:{jobs,total_count:4}});
  await check("full",{details:{jobs:jobs.map(j=>j.name==="deploy"?{...j,steps:j.steps.slice(0,2)}:j),total_count:3}});
  for(const filename of ["goodies.md","_config.yml",".github/workflows/jekyll.yml","homepages/vrampage-md/app.js",".github/ek1-release.json","unknown"]) {
    await check("full",{comparison:{...compare,files:[...compare.files,{filename,status:"modified"}]}});
  }
  await check("full",{comparison:{...compare,files:[{filename:path,status:"renamed",previous_filename:"other"}]}});
  await check("full",{comparison:{...compare,files:[{filename:path,status:"added"}]}});
  await check("full",{comparison:{...compare,merge_base_commit:{sha:b}}});
  await check("full",{comparison:{...compare,behind_by:1}});
  await check("full",{comparison:{...compare,total_commits:251}});
  await check("full",{comparison:{...compare,files:[]}});
  await check("full",{comparison:{...compare,files:null}});
  await check("full",{comparison:{...compare,commits:[]}});
  await check("full",{comparison:{...compare,commits:[{sha:"c".repeat(40)},{sha:a}]}});
  await check("full",{runs:[{...run,event:"schedule",conclusion:"failure"},run]});
  const scopedHead="d".repeat(40);
  const scopedRun={...run,id:102,head_sha:scopedHead};
  const scopedJobs=[
    {...jobs[0],steps:[{name:"Require the exact public corresponding-source release",conclusion:"skipped"},step("Confirm approved package locally on scoped builds")]},
    jobs[1],
    {...jobs[2],steps:[step("Deploy to GitHub Pages"),step("Record reused external verification"),{name:"Verify live VRAMpage runtime, cartridges and source",conclusion:"skipped"},{name:"Verify live EK-1 runtime and corresponding-source download",conclusion:"skipped"}]}
  ];
  const auditRun={...run,id:103,event:"schedule",head_sha:scopedHead};
  const auditJobs=[jobs[0],jobs[1],{name:"deploy",conclusion:"skipped",steps:[]},{name:"audit",conclusion:"success",steps:jobs[2].steps.slice(1)}];
  const chain=async(expected,{first=scopedRun,firstJobs=scopedJobs,interveningFiles=compare.files}={})=>{
    const get=async url=>{
      if(url.startsWith("/actions/workflows/"))return {workflow_runs:[first,run]};
      if(url.includes("/actions/runs/"+first.id+"/"))return {jobs:firstJobs,total_count:firstJobs.length};
      if(url.includes("/actions/runs/101/"))return {jobs,total_count:jobs.length};
      if(url.endsWith(scopedHead))return {...compare,commits:[{sha:"c".repeat(40)},{sha:scopedHead}],files:interveningFiles};
      if(url.endsWith(b))return compare;
      throw Error("unknown");
    };
    const r=await determineScope({event:"push",head:b,runId:999,standalone:true,now,get});
    if(r.scope!==expected)throw Error("Chain test: expected "+expected+", got "+r.scope+" "+r.reason);
    count++;
  };
  await chain("asteroids-only");
  await chain("full",{interveningFiles:[{filename:"goodies.md",status:"modified"}]});
  await chain("full",{firstJobs:scopedJobs.map(j=>j.name==="deploy"?{...j,steps:j.steps.filter(s=>s.name!=="Record reused external verification")}:j)});
  await chain("asteroids-only",{first:auditRun,firstJobs:auditJobs});
  await chain("full",{first:auditRun,firstJobs:auditJobs.filter(j=>j.name!=="audit")});
  return count;
}
console.log('PASS: '+await scopeTests()+' release verification scope cases');
