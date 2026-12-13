// Conservative release-verification scope: only an exact standalone Asteroids edit qualifies.
import {readFileSync, appendFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {pathToFileURL} from 'node:url';
const path="games/asteroids-multiverse/index.html";
const shaRE=/^[0-9a-f]{40}$/;
function isFullBaseline(jobs) {
  if (!Array.isArray(jobs)) return false;
  const has=(job,step)=>{
    const found=jobs.filter(x=>x.name===job);
    return found.length===1 && found[0].conclusion==="success" &&
      Array.isArray(found[0].steps) &&
      found[0].steps.filter(x=>x.name===step && x.conclusion==="success").length===1;
  };
  return has("release-source","Require the exact public corresponding-source release") &&
    has("deploy","Deploy to GitHub Pages") &&
    has("deploy","Verify live VRAMpage runtime, cartridges and source") &&
    has("deploy","Verify live EK-1 runtime and corresponding-source download") &&
    jobs.filter(x=>x.name==="build" && x.conclusion==="success").length===1;
}
function safeComparison(c,baseline,head) {
  return c?.status==="ahead" && c.behind_by===0 &&
    c.base_commit?.sha===baseline && c.merge_base_commit?.sha===baseline &&
    Number.isInteger(c.total_commits) && c.total_commits>0 && c.total_commits<=250 &&
    Array.isArray(c.files) && c.files.length===1 &&
    c.files[0].filename===path && c.files[0].status==="modified" &&
    !c.files[0].previous_filename && shaRE.test(head) &&
    Array.isArray(c.commits) && c.commits.length===c.total_commits &&
    c.commits.at(-1)?.sha===head;
}
async function determineScope({event,head,runId,standalone,now,get}) {
  const full=(reason)=>({scope:"full",reason});
  if (!["push","pull_request"].includes(event)) return full("Manual and scheduled runs require full verification.");
  if (!shaRE.test(head) || !standalone) return full("Unrecognised checkout or non-standalone Asteroids entrypoint.");
  try {
    const result=await get("/actions/workflows/jekyll.yml/runs?branch=main&per_page=15");
    if (!Array.isArray(result.workflow_runs)) return full("Run history unavailable.");
    const runs=result.workflow_runs.filter(r=>String(r.id)!==String(runId) && ["push","workflow_dispatch","schedule"].includes(r.event));
    let baseline;
    const intervening=[];
    for (const run of runs) {
      if (run.head_branch!=="main" || run.status!=="completed" || run.conclusion!=="success" || !shaRE.test(run.head_sha))
        return full("An intervening production run is not confirmed successful.");
      const age=now-Date.parse(run.created_at);
      if (!Number.isFinite(age) || age<0 || age>7*24*60*60*1000) return full("No recent fully verified baseline.");
      if (!Number.isSafeInteger(run.id)) return full("Unrecognised run identifier.");
      const details=await get(`/actions/runs/${run.id}/jobs?per_page=100`);
      if (!Array.isArray(details.jobs) || details.total_count!==details.jobs.length)
        return full("Incomplete baseline job history.");
      if (isFullBaseline(details.jobs)) {baseline=run;break;}
      // A successful full audit does not establish a publication baseline.
      // A failed audit or partially verified publication must force full checks.
      const job=(name)=>{const matches=details.jobs.filter(j=>j.name===name);return matches.length===1?matches[0]:null;};
      const step=(name,stepName,conclusion)=>job(name)?.steps?.filter(s=>s.name===stepName&&s.conclusion===conclusion).length===1;
      if (["workflow_dispatch","schedule"].includes(run.event) && job("deploy")?.conclusion==="skipped" &&
          job("audit")?.conclusion==="success" && job("build")?.conclusion==="success" &&
          job("release-source")?.conclusion==="success" &&
          step("release-source","Require the exact public corresponding-source release","success") &&
          step("audit","Verify live VRAMpage runtime, cartridges and source","success") &&
          step("audit","Verify live EK-1 runtime and corresponding-source download","success")) continue;
      if (run.event!=="push" || job("deploy")?.conclusion!=="success" || job("build")?.conclusion!=="success" ||
          job("release-source")?.conclusion!=="success" ||
          !step("deploy","Deploy to GitHub Pages","success") ||
          !step("deploy","Record reused external verification","success") ||
          !step("release-source","Confirm approved package locally on scoped builds","success") ||
          !step("release-source","Require the exact public corresponding-source release","skipped") ||
          !step("deploy","Verify live VRAMpage runtime, cartridges and source","skipped") ||
          !step("deploy","Verify live EK-1 runtime and corresponding-source download","skipped"))
        return full("Intervening deployment or audit lacks complete verification evidence.");
      intervening.push(run.head_sha);
    }
    if (!baseline) return full("No recent full production verification found.");
    // Confirm all scoped publications since the baseline have the same narrow
    // dependency boundary, not merely a successful overall Actions status.
    for (const sha of intervening) {
      if (!safeComparison(await get(`/compare/${baseline.head_sha}...${sha}`),baseline.head_sha,sha))
        return full("Intervening publication changed other dependencies.");
    }
    const comparison=await get(`/compare/${baseline.head_sha}...${head}`);
    if (!safeComparison(comparison,baseline.head_sha,head)) return full("Shared, unknown, or incomplete dependency comparison.");
    return {scope:"asteroids-only",reason:`Only the standalone Asteroids entrypoint differs from fully verified run ${baseline.id} (${baseline.head_sha}).`};
  } catch {
    return full("Unable to establish verification scope from GitHub history.");
  }
}
export {determineScope};
if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  const e=process.env;
  let standalone=false;
  try {
    const tree=execFileSync('git',['ls-tree','HEAD','--',path],{encoding:'utf8'});
    standalone=/^100644 blob [0-9a-f]{40}\t/.test(tree) &&
      /^<!doctype html>\r?\n/i.test(readFileSync(path,'utf8')) &&
      execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim()===e.GITHUB_SHA;
  } catch { /* Unknown checkout means full verification. */ }
  const get=async suffix=>{
    if(!e.GH_TOKEN || e.GITHUB_REPOSITORY!=='NixMcRetro/mcretro.net') throw Error('Unavailable trusted repository history');
    const response=await fetch(e.GITHUB_API_URL+'/repos/'+e.GITHUB_REPOSITORY+suffix,{
      headers:{Authorization:'Bearer '+e.GH_TOKEN,Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28'},
      signal:AbortSignal.timeout(8000),redirect:'error'
    });
    if(!response.ok)throw Error('GitHub history unavailable');
    return response.json();
  };
  const result=await determineScope({event:e.GITHUB_EVENT_NAME,head:e.GITHUB_SHA,runId:e.GITHUB_RUN_ID,standalone,now:Date.now(),get});
  console.log('Release verification scope: '+result.scope+' - '+result.reason);
  appendFileSync(e.GITHUB_OUTPUT,'scope='+result.scope+'\n');
}
