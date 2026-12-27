(() => {
'use strict';
const $ = id => document.getElementById(id);
const library = JSON.parse($('data').textContent);
$('data').remove();
const base = library.rows, format = 'soundborb-review-1', version = library.version;
const storageKey = format + ':' + version;
const player = $('audio'), list = $('list'), undo = [];
const fresh = () => ({format, version, groups:[...library.groups], index:0,
  rows:base.map(({id,number,name,category})=>({id,number,name,category,reviewed:false}))});
let state = fresh(), matches = [], playing = -1, animation, unsaved = false;
const current = () => state.rows[state.index];
const number = row => '#' + String(row.number).padStart(3,'0');
const changed = i => state.rows[i].name !== base[i].name || state.rows[i].category !== base[i].category;
function problem(value) {
  if (typeof value !== 'string' || !value.trim()) return 'Please enter a name.';
  if (value.length > 40) return 'Please keep names to 40 characters.';
  if (/[·•–—…\u0000-\u001f\u007f-\u009f]/u.test(value)) return 'Use ordinary hyphens, commas or full stops in names.';
  return '';
}
function validate(input) {
  if (input?.format !== format || input.version !== version || !Array.isArray(input.rows)
      || input.rows.length !== base.length || !Number.isInteger(input.index) || !base[input.index])
    throw Error('Choose a review exported from this sound library.');
  const groups = input.groups;
  if (!Array.isArray(groups) || !groups.length || groups.some(g=>problem(g)||g!==g.trim())
      || new Set(groups.map(g=>g.toLowerCase())).size !== groups.length) throw Error('Check the category names.');
  const rows = input.rows.map(({id, number, name, category, reviewed}, i)=>{
    if (id!==base[i].id || number!==base[i].number || problem(name) || name!==name.trim()
        || !groups.includes(category) || typeof reviewed!=='boolean') throw Error('Check recording '+base[i].number+'.');
    return {id,number,name,category,reviewed};
  });
  return {format,version,groups,rows,index:input.index};
}
function save() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(state));
    $('storage').textContent='Saved in this browser';
    $('storage').className='';
  } catch {
    $('storage').textContent='Export to save changes';
    $('storage').className='warning';
  }
}
function remember() {
  undo.push(JSON.stringify(state));
  if (undo.length>50) undo.shift();
  $('undo').disabled=false;
  unsaved=true;
}
function note(text='') { $('message').textContent=text; }
function options(select, groups, value, showCount=false) {
  const entries=groups.map(g=>new Option(g+(showCount?' ('+state.rows.filter(r=>r.category===g).length+')':''),g));
  if (select.id==='filter') entries.unshift(new Option('All Categories',''));
  select.replaceChildren(...entries);
  select.value=groups.includes(value)?value:select.options[0]?.value||'';
}
function matching() {
  const q=$('query').value.trim().toLowerCase(), g=$('filter').value, f=$('status').value;
  return state.rows.flatMap((r,i)=>{
    if (g && r.category!==g || f==='todo' && r.reviewed || f==='done' && !r.reviewed || f==='changed' && !changed(i)) return [];
    if (q && ![number(r),r.name,r.category,base[i].name,base[i].source].some(s=>s.toLowerCase().includes(q))) return [];
    return [i];
  });
}
function icon(which) {
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  const use=document.createElementNS(svg.namespaceURI,'use');
  use.setAttribute('href','#i-'+which); svg.append(use); svg.setAttribute('aria-hidden','true');
  return svg;
}
function renderList() {
  const fragment=document.createDocumentFragment();
  for (const i of matches) {
    const r=state.rows[i], b=document.createElement('button');
    b.dataset.index=i;
    b.setAttribute('aria-current',String(i===state.index));
    const id=document.createElement('span'), text=document.createElement('span'), small=document.createElement('small'), end=document.createElement('span');
    id.className='id';id.textContent=number(r);
    text.textContent=r.name;small.textContent=r.category;text.append(small);
    end.className='end';
    if (changed(i)) end.append(icon('edit'));
    if (r.reviewed) {
      const tick=icon('check');tick.classList.add('checked');end.append(tick);
    }
    b.setAttribute('aria-label',[id.textContent,r.name,r.category,r.reviewed?'reviewed':'to review',changed(i)?'edited':''].join(' '));
    b.append(id,text,end);
    fragment.append(b);
  }
  list.replaceChildren(fragment);
  $('total').textContent=matches.length+' '+(matches.length===1?'sound':'sounds');
  const active=list.querySelector('[aria-current=true]');
  if(active) {
    const y=active.getBoundingClientRect().top-list.getBoundingClientRect().top;
    if(y<0 || y+active.offsetHeight>list.clientHeight) list.scrollTop+=y-list.clientHeight/3;
  }
}
function resetFilters() { $('filter').value=$('status').value=$('query').value=''; }
function draw() {
  const canvas=$('wave'), ctx=canvas.getContext('2d'), data=base[state.index].wave;
  const w=canvas.clientWidth,h=canvas.clientHeight,scale=devicePixelRatio||1;
  if (!w || !h) return;
  if (canvas.width!==Math.round(w*scale) || canvas.height!==Math.round(h*scale)) {
    canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale);
  }
  ctx.setTransform(scale,0,0,scale,0,0);ctx.clearRect(0,0,w,h);
  const progress=player.currentTime/(player.duration||1), max=Math.max(.001,...data);
  $('seek').value=progress*1000;
  const n=Math.min(144,Math.floor(w/3));
  for(let i=0;i<n;i++){
    const t=i/n*(data.length-1), a=Math.floor(t), f=t-a;
    const level=(data[a]*(1-f)+data[a+1]*f)/max;
    const bar=3+(h-8)*Math.sqrt(level);
    ctx.fillStyle=i/n<progress?'#ffb26d':'#a5ddbd';
    ctx.fillRect(i*w/n,(h-bar)/2,w/n*.64,bar);
  }
}
function syncPlayer(){
  const active=!player.paused;
  $('play').setAttribute('aria-label',active?'Pause':'Play');
  $('play').replaceChildren(icon(active?'pause':'play'));
  cancelAnimationFrame(animation);
  function tick(){draw();if(!player.paused)animation=requestAnimationFrame(tick);}
  tick();
}
async function play() {
  try { await player.play(); }
  catch(e){ if(e.name!=='AbortError')note('Could not play this sound. Try pressing Play again.'); }
}
function toggle(){if(player.paused)play();else player.pause();}
function show(auto=false){
  const i=state.index, r=current(), original=base[i], pos=matches.indexOf(i);
  const empty=pos===-1;
  $('panel').hidden=empty;$('empty').hidden=!empty;
  $('none').textContent=$('status').value==='todo'?'All sounds in this selection have been reviewed.':'Try another category or clear the search.';
  $('undo').disabled=!undo.length;
  if(empty){
    player.pause();
  }else{
    $('number').textContent='SOUND '+number(r);
    $('title').textContent=$('name').value=r.name;
    $('source').textContent='From '+original.source;
    $('duration').textContent=original.duration.toFixed(2)+' s';
    $('original').textContent=changed(i)?'Was '+original.name+' ('+original.category+')':'';
    $('done').querySelector('span').textContent=r.reviewed?'Mark Unreviewed':'Mark Reviewed';
    $('prev').disabled=pos===0;$('next').disabled=pos===matches.length-1;
    $('error').hidden=true;
    options($('category'),state.groups,r.category);
    if(playing!==i){
      player.pause();playing=i;
      const bytes = Uint8Array.from(atob(library.audio[i]), c => c.charCodeAt(0));
      if (player.src) URL.revokeObjectURL(player.src);
      player.src = URL.createObjectURL(new Blob([bytes], {type:'audio/mpeg'}));
      draw();
    }
    if(auto){player.currentTime=0;play();}
  }
  const count=state.rows.filter(row=>row.reviewed).length;
  $('count').textContent=count+' of '+base.length+' reviewed';
  $('percent').textContent=Math.floor(count*100/base.length)+'%';
  $('progress').max=base.length;$('progress').value=count;
  renderList();save();
}
function commit(){
  const name=$('name').value.trim();
  const error=problem(name);
  if (!$('panel').hidden && error) {
    $('error').textContent=error;$('error').hidden=false;$('name').focus();return false;
  }
  if (!$('panel').hidden && current().name!==name) {
    remember();current().name=name;$('title').textContent=name;
    const orig=base[state.index];
    $('original').textContent=changed(state.index)?'Was '+orig.name+' ('+orig.category+')':'';
    const active=list.querySelector('[aria-current=true]');
    if(active) {
      active.children[1].firstChild.textContent=name;
      if(changed(state.index) && !active.lastChild.querySelector('svg:not(.checked)'))
        active.lastChild.prepend(icon('edit'));
    }
    save();
  }
  return true;
}
function select(i, auto=$('autoplay').checked) {
  if(i===undefined || !commit())return;
  note();state.index=i;show(auto);
}
function filter(){
  if(!commit())return;
  matches=matching();
  if(matches.length && !matches.includes(state.index))state.index=matches[0];
  show();
}
function refresh(){
  options($('filter'),state.groups,$('filter').value);
  matches=matching();
  if(!matches.includes(state.index)) {resetFilters();matches=matching();}
  show();
}
function step(delta){select(matches[matches.indexOf(state.index)+delta]);}
$('prev').onclick=()=>step(-1);$('next').onclick=()=>step(1);
$('query').oninput=filter;$('filter').onchange=filter;$('status').onchange=filter;
$('clear').onclick=()=>{resetFilters();filter();};
list.onclick=e=>{
  const b=e.target.closest('button');if(!b)return;
  select(Number(b.dataset.index),true);
  if(matchMedia('(max-width:800px)').matches)$('editor').scrollIntoView({block:'start'});
};
$('play').onclick=toggle;
$('loop').onclick=()=>{player.loop=!player.loop;$('loop').setAttribute('aria-pressed',String(player.loop));};
$('seek').oninput=()=>{if(Number.isFinite(player.duration))player.currentTime=player.duration*$('seek').value/1000;draw();};
player.onplay=player.onpause=player.onended=player.onloadedmetadata=syncPlayer;
new ResizeObserver(draw).observe($('wave'));
$('name').oninput=()=>{$('title').textContent=$('name').value;$('error').hidden=true;};
$('name').onchange=commit;
$('name').onkeydown=e=>{
  if (e.key==='Enter'){e.preventDefault();if(commit())$('name').blur();}
  if (e.key==='Escape'){$('name').value=current().name;$('name').blur();show();}
};
$('category').onchange=()=>{
  if(!commit()){$('category').value=current().category;return;}
  remember();current().category=$('category').value;refresh();
};
$('done').onclick=()=>{
  if(!commit())return;
  remember();const r=current(), prev=state.index;
  r.reviewed=!r.reviewed;
  const pos=matches.indexOf(prev);
  const upcoming=matches.slice(pos+1).concat(matches.slice(0,pos));
  matches=matching();
  const next=upcoming.find(i=>matches.includes(i)&&!state.rows[i].reviewed);
  if(r.reviewed && next!==undefined) state.index=next;
  else if(matches.length&&!matches.includes(prev))state.index=matches[0];
  if(!matches.length){resetFilters();matches=matching();}
  note(r.reviewed && next===undefined?'Selection reviewed. Export a copy to keep your progress.':'');
  show(prev!==state.index && $('autoplay').checked);
};
$('undo').onclick=()=>{
  if(!undo.length)return;
  state=JSON.parse(undo.pop());unsaved=true;note('Last change undone.');refresh();
};
document.addEventListener('keydown',e=>{
  if($('dialog').open || e.altKey || e.metaKey || e.ctrlKey || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName) || $('panel').hidden)return;
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();step(e.key==='ArrowRight'?1:-1);}
  if(e.code==='Space' && e.target.tagName!=='BUTTON'){e.preventDefault();toggle();}
});
function impact(){
  const from=$('from').value, target=$('target').value;
  const n=state.rows.filter(r=>r.category===from).length;
  $('impact').textContent=target?'Move '+n+' '+(n===1?'sound':'sounds')+' into '+target+' and remove '+from+'?':'Add a second category to merge.';
  $('merge').querySelector('button').disabled=!target;
}
function categoryDetails(){
  const g=$('from').value;
  $('replacement').value=g;
  options($('target'),state.groups.filter(name=>name!==g),'',true);
  $('dialogError').textContent='';
  impact();
}
$('manage').onclick=()=>{
  if(!commit())return;
  $('new').value='';
  options($('from'),state.groups,current().category,true);
  categoryDetails();$('dialog').showModal();
};
$('close').onclick=()=>$('dialog').close();
$('from').onchange=categoryDetails;$('target').onchange=impact;
function categoryEdit(kind){
  const old=$('from').value;
  const value=$(kind==='add'?'new':kind==='rename'?'replacement':'target').value.trim();
  const error=problem(value);
  if(error){$('dialogError').textContent=error;return;}
  if(kind!=='merge' && state.groups.some(g=>g.toLowerCase()===value.toLowerCase() && !(kind==='rename'&&g===old))){
    $('dialogError').textContent='That category already exists. You can merge the two instead.';return;
  }
  if(kind==='merge'&&!confirm($('impact').textContent))return;
  remember();
  if(kind==='add'){
    state.groups.push(value);current().category=value;
    note('Added '+value+' and assigned it to '+number(current())+'.');
  }else{
    state.groups=kind==='merge'?state.groups.filter(g=>g!==old):state.groups.map(g=>g===old?value:g);
    for(const r of state.rows)if(r.category===old)r.category=value;
    note(kind==='merge'?'Merged '+old+' into '+value+'.':'Renamed '+old+' to '+value+'.');
  }
  $('dialog').close();refresh();
}
for(const id of ['add','rename','merge'])$(id).onsubmit=e=>{e.preventDefault();categoryEdit(id);};
$('export').onclick=()=>{
  if(!commit())return;
  const a=document.createElement('a'), data=new Blob([JSON.stringify(state,null,2)],{type:'application/json'});
  a.href=URL.createObjectURL(data);a.download='SoundBorb-review.json';
  document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
  unsaved=false;
  note('Keep SoundBorb-review.json to resume or send it back for the studio update.');
};
$('open').onclick=()=>{if(commit())$('file').click();};
$('file').onchange=async()=>{
  try{
    const file=$('file').files[0];if(!file)return;
    if(file.size>2000000)throw Error('Choose a SoundBorb review JSON file.');
    const loaded=validate(JSON.parse(await file.text()));
    if(!confirm('Open this review with '+loaded.rows.filter(r=>r.reviewed).length+' reviewed sounds? This replaces the current review. You can undo it.'))return;
    remember();state=loaded;resetFilters();refresh();note('Review loaded.');
  } catch(e){alert('No changes made. '+e.message);}
  finally{$('file').value='';}
};
window.addEventListener('beforeunload',e=>{
  if(unsaved || (!$('panel').hidden && $('name').value.trim()!==current().name)){
    e.preventDefault();e.returnValue=true;
  }
});
try{
  const saved=localStorage.getItem(storageKey);
  if(saved)state=validate(JSON.parse(saved));
}catch(e){note('Could not load a saved review. Use Open Review to restore a backup.');}
refresh();
})();
