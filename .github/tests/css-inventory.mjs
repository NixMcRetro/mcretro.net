// Advisory inventory, not a dead-CSS remover. Run after a Jekyll build.
// Source and generated token evidence can miss dynamic class construction,
// and a literal match can be prose or script rather than actual DOM usage.
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import postcss from 'postcss';
import selectorParser from 'postcss-selector-parser';

const sheets = [
  'assets/css/style.css','assets/css/overrides.css','assets/css/page-components.css',
  'assets/css/dialup.css','assets/css/bird-theme.css','assets/css/channel-chirp.css',
  'assets/css/sticky-navigation.css','chirp/soundborb/soundborb.css'
];
const built = path.resolve(process.argv[2] || '_site');
const out = path.resolve(process.argv[3] || 'css-comparison');
if (!fs.statSync(built).isDirectory()) throw Error('Build the site first');
fs.mkdirSync(out,{recursive:true});
const rules=[], parseWarnings=[], candidates=new Set();
const inventory=[];
for(const file of sheets){
  const root=postcss.parse(fs.readFileSync(file,'utf8'),{from:file});
  let count=0;
  root.walkRules(rule=>{
    const context=[];
    for(let p=rule.parent;p&&p.type!=='root';p=p.parent){
      if(p.type==='atrule')context.unshift('@'+p.name+' '+p.params);
    }
    if(context.some(x=>/^@(?:-\w+-)?keyframes\b/.test(x)))return;
    const tokens=new Set();
    let selector=rule.selector;
    try{
      const parsed=selectorParser().astSync(selector);
      selector=parsed.toString().trim().replace(/\s+/g,' ');
      parsed.walkClasses(n=>tokens.add(n.value));
      parsed.walkIds(n=>tokens.add(n.value));
    }catch(error){parseWarnings.push({file,line:rule.source.start.line,selector,message:error.message});}
    for(const token of tokens)candidates.add(token);
    rules.push({file,line:rule.source.start.line,context:context.join(' > '),selector,tokens:[...tokens],
      declarations:rule.nodes.filter(n=>n.type==='decl').map(n=>({property:n.prop,value:n.value,important:!!n.important}))});
    count++;
  });
  inventory.push({file,rules:count,bytes:fs.statSync(file).size});
}
const seen={source:new Map(),built:new Map()};
const scanned={source:0,built:0};
function scan(file,kind,label){
  const content=fs.readFileSync(file,'utf8');
  scanned[kind]++;
  for(const match of content.matchAll(/[A-Za-z0-9_-]+/g)){
    const token=match[0];
    if(!candidates.has(token))continue;
    const item=seen[kind].get(token)||{files:0,examples:[]};
    // Each file counts once per token, retaining up to three examples.
    if(item.last!==label){item.files++;item.last=label;if(item.examples.length<3)item.examples.push(label);}
    seen[kind].set(token,item);
  }
}
const sourceFiles=execFileSync('git',['ls-files','-z'],{maxBuffer:32*1024*1024}).toString().split('\0');
for(const file of sourceFiles){
  if(!file||/^\.github\//.test(file)||!/\.(?:html?|md|markdown|liquid|js|mjs|ts|json|ya?ml|svg)$/i.test(file))continue;
  if(fs.existsSync(file)&&fs.statSync(file).isFile())scan(file,'source',file);
}
function walk(dir){
  for(const entry of fs.readdirSync(dir,{withFileTypes:true})){
    const file=path.join(dir,entry.name);
    if(entry.isDirectory())walk(file);
    else if(entry.isFile()&&/\.(?:html?|js|mjs)$/i.test(entry.name))scan(file,'built',path.relative(built,file));
  }
}
walk(built);
const groups=new Map(), declarations=new Map();
for(const rule of rules){
  const key=rule.context+'\0'+rule.selector;
  if(!groups.has(key))groups.set(key,[]);
  groups.get(key).push({file:rule.file,line:rule.line});
  for(const dec of rule.declarations){
    const dk=key+'\0'+dec.property;
    if(!declarations.has(dk))declarations.set(dk,[]);
    declarations.get(dk).push({file:rule.file,line:rule.line,...dec});
  }
}
const repeated=[...groups].filter(([,items])=>items.length>1).map(([key,items])=>({context:key.split('\0')[0],selector:key.split('\0')[1],locations:items}));
const crossFile=[...declarations].filter(([,items])=>new Set(items.map(x=>x.file)).size>1).map(([key,items])=>{
  const [context,selector,property]=key.split('\0');
  return {context,selector,property,valuesDiffer:new Set(items.map(x=>x.value+'!'+x.important)).size>1,locations:items};
});
const unmatched=rules.filter(r=>r.tokens.some(t=>!seen.source.has(t)&&!seen.built.has(t))).map(r=>({file:r.file,line:r.line,context:r.context,selector:r.selector,missingLiteralTokens:r.tokens.filter(t=>!seen.source.has(t)&&!seen.built.has(t))}));
const tokenEvidence=[...candidates].sort().map(token=>({token,source:seen.source.get(token)||null,built:seen.built.get(token)||null}));
const report={scope:sheets,limitations:[
  'Exact selector/context grouping only: overlapping selectors, shorthand/longhand effects, specificity, media overlap and cascade layers need manual analysis.',
  'A missing literal token is a review lead, never proof of unused CSS. Dynamic, escaped, conditional and third-party markup may not be visible.',
  'A token hit may be prose, markup, script or data rather than a live selector match. This scans text, not runtime coverage.',
  'Independent application CSS is excluded. The generated site may contain independent applications; their token hits are conservative evidence, not proof of shared-site usage.'
],inventory,scanned,repeated,crossFile,unmatched,tokenEvidence,parseWarnings};
fs.writeFileSync(path.join(out,'css-inventory.json'),JSON.stringify(report,null,2)+'\n');
const lines=['# Shared CSS evidence inventory','','Advisory only; do not delete rules from these results alone.','',
  '| Stylesheet | Rules | Bytes |','| --- | ---: | ---: |',...inventory.map(x=>'| '+x.file+' | '+x.rules+' | '+x.bytes+' |'),'',
  'Source files scanned: '+scanned.source+'. Generated files scanned: '+scanned.built+'.',
  'Repeated selector/context groups (including cross-file): '+repeated.length+'.',
  'Exact cross-file selector/context/property groups: '+crossFile.length+' ('+crossFile.filter(x=>x.valuesDiffer).length+' with differing values or importance).',
  'Rules with at least one absent literal class/ID: '+unmatched.length+'.','Selector parse warnings: '+parseWarnings.length+'.','',
  '## Missing literal token review leads','',...unmatched.map(x=>'- '+x.file+':'+x.line+' — '+x.selector+' — '+x.missingLiteralTokens.join(', ')),'',
  'See css-inventory.json for full token evidence, repeated rules, cross-file declarations and limitations.'];
fs.writeFileSync(path.join(out,'css-inventory.md'),lines.join('\n')+'\n');
console.log(lines.slice(0,18).join('\n'));
