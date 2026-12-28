// API calls drain the same steps synchronously. Only Studio schedules
// checkpoints between browser paints. Each yield precedes the named work.
export function nwFinishStudioSteps(iterator){
 for(;;){
  const step=iterator.next();
  if(step.done)return step.value;
 }
}

export function nwStudioProgress(stage,make,button,cancel,abort=()=>{}){
 const box=make(stage,'div','earth-progress');
 box.hidden=true;
 const copy=make(box,'div'),title=make(copy,'strong','earth-progress-stage');
 title.setAttribute('role','status');
 title.setAttribute('aria-atomic','true');
 const info=make(copy,'span','earth-progress-detail');
 const track=make(copy,'div','earth-progress-track'),bar=make(track,'div');
 track.setAttribute('role','progressbar');
 track.setAttribute('aria-labelledby',title.id);
 const metrics=make(box,'div','earth-progress-metrics');
 const percent=make(metrics,'strong'),elapsed=make(metrics,'span','earth-elapsed');
 const stop=button(box,'earth-cancel','Cancel',()=>{if(active){clear();cancel();}});
 const slow=make(copy,'span','earth-progress-slow','Still working. Cancel to stop this preview.');
 slow.hidden=true;slow.style.cssText='color:#f5d490;font-size:12px';
 const stale=new Error('Superseded preview');
 let active,clock,dismiss;
 function clear(){
  if(active)abort();
  active=null;clearInterval(clock);clearTimeout(dismiss);
  stage.removeAttribute('aria-busy');box.hidden=true;
 }
 function start(label,local=false){
  clear();
  const began=performance.now();
  const tick=()=>{
   const seconds=(performance.now()-began)/1000;
   elapsed.textContent=seconds.toFixed(1)+' s';
   const hidden=seconds<5||!active;
   if(slow.hidden!==hidden)slow.hidden=hidden;
  };
  let value=0;
  // Stage weights estimate work, not time. Fallback routes and cache
  // hits can revisit or skip stages. Never move backward on retries.
  function show(n,text,note=''){
   value=Math.max(value,n);
   title.textContent=text;info.textContent=note;info.hidden=!note;
   percent.textContent=value?(value<100?'≈':'')+value+'%':'';
   bar.style.width=value+'%';
   if(value)track.setAttribute('aria-valuenow',String(value));
   else track.removeAttribute('aria-valuenow');
   track.setAttribute('aria-valuetext',!value?text:value===100?'Complete':value+'% estimated · '+text);
   tick();
  }
  function check(){if(active!==job)throw stale;}
  async function step(n,text,note){
   check();show(n,text,note);
   // A timer alone can run before paint. Yield a rendering opportunity
   // and an input turn before starting the next synchronous segment.
   await new Promise(done=>requestAnimationFrame(()=>setTimeout(done,16)));
   check();
  }
  const job={step,report(n,text,note){if(active===job)show(n,text,note);},async run(iterator){
   for(;;){
    check();
    const part=iterator.next();
    if(part.done)return part.value;
    await step(...part.value);
   }
  },current:()=>active===job,finish(text){
   check();clearInterval(clock);active=null;
   show(100,text);box.style.pointerEvents='none';stop.hidden=true;stage.removeAttribute('aria-busy');
   dismiss=setTimeout(clear,650);
  }};
  active=job;stage.setAttribute('aria-busy','true');box.classList.toggle('local',local);
  box.style.pointerEvents='';stop.hidden=false;box.hidden=false;show(0,label);clock=setInterval(tick,100);
  return job;
 }
 return {start,clear};
}
