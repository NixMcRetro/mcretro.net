// The player, catalogue, favourites and queue are shared with Channel Chirp.
(() => {
  const $=id=>document.getElementById(id);
  if(new URLSearchParams(location.search).has('listen')){
    location.replace('/chirp/soundborb/');
    return;
  }
  const keys=['C','C♯','D','D♯','E','F','F♯','G','G♯','A','A♯','B'];
  function waveform(canvas,clip){
    const ctx=canvas.getContext('2d'),{width,height}=canvas;
    ctx.clearRect(0,0,width,height);
    if(!clip)return;
    const values=clip.waveform;
    const peak=Math.max(.001,...values);
    const step=width/values.length;
    ctx.fillStyle=canvas.id==='wave'?'#2a3b25':'#c9cbbf';
    values.forEach((v,i)=>{
      const h=Math.max(3,height*Math.sqrt(v/peak));
      ctx.fillRect(i*step,(height-h)/2,step*.8,h);
    });
  }
  let current;
  function display(clip,active){
    $('sb-now-label').textContent=active?'► Playing':clip?'Sample select':'Ready';
    $('sb-now-title').textContent=clip?'#'+String(clip.number).padStart(3,'0')+'  '+clip.collection:'Select a sound';
    $('duration').textContent=clip?clip.duration.toFixed(2)+' SEC':'';
    if(current!==clip){waveform($('wave'),clip);current=clip;}
    $('sb-assign').textContent=clip?'Set #'+String(clip.number).padStart(3,'0'):'Set pad';
  }
  function pad(clip,i,locked,trigger){
    const b=document.createElement('button');
    b.className='sb-pad sb-play';
    b.innerHTML='<span><b></b><small></small></span><canvas width="192" height="32" aria-hidden="true"></canvas><strong></strong>';
    const n=String(i+1).padStart(2,'0');
    b.querySelector('b').textContent=n;
    b.querySelector('small').textContent=keys[i]+'4';
    b.querySelector('small').dataset.id=clip?'#'+String(clip.number).padStart(3,'0'):keys[i]+'4';
    if(clip)b.querySelector('small').append('  #'+String(clip.number).padStart(3,'0'));
    b.disabled=!!locked;
    const label=locked?'SU-1 track':clip?clip.collection:'Add sound';
    b.querySelector('strong').textContent=label;
    b.setAttribute('aria-label','Pad '+n+' '+(clip?clip.title:label));
    if(clip){
      b.dataset.clipId=clip.id;
      b.title=clip.title;
      waveform(b.querySelector('canvas'),clip);
    }
    b.onclick=()=>{
      $('sb-target').value=String(i);
      $('sb-target').dispatchEvent(new Event('change'));
      if(clip)trigger(clip.id);
      else $('sb-search').focus();
    };
    return b;
  }
  function markTarget(){
    const i=$('sb-target').selectedIndex;
    Array.from($('sb-pads').children).forEach((b,n)=>b.classList.toggle('target',n===i));
  }
  $('sb-target').onchange=markTarget;
  window.Sampler={pad,display,markTarget};
})();
