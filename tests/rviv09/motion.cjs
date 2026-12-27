'use strict';
// Trusted, continuously paced gestures. The active interval count starts
// after the editor acknowledges movement. Restoration is timed independently.
const {pin,launch,page,fixtures,load,assert,sha}=require('./common.cjs');
const [file,side,engine,mode='measure',...specs]=process.argv.slice(2);
const digest=pin(file,side);
async function gesture(p,map,kind,cache){
 const pan=kind==='pan',r=await p.locator('#nw-map').boundingBox(),x=r.x+r.width/2,y=r.y+r.height/2;
 await p.mouse.move(x,y);
 await p.evaluate(async pan=>{
  await frames();
  const c=el('map'),n=performance.now(),state=window.pathData={n,trusted:0,raf:[],wall:[],cacheReady:c.dataset.rwReady,overview:c.dataset.rwOverview};
  const key=pan?'pointermove':'wheel';
  const record=e=>{
   if(!e.isTrusted||!(pan?e.buttons&4:e.deltaY))return;
   state.first??=performance.now();state.last=performance.now();state.trusted++;
  };
  c.addEventListener(key,record,true);
  window.disarm=()=>c.removeEventListener(key,record,true);
  function tick(t){
   if(state.trusted&&c.dataset.rwMotion==='true'){
    state.raf.push(t);state.wall.push(performance.now());
   }else if(state.raf.length){state.interrupted=true;return;}
   if(state.raf.length<91)requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
 },pan);
 if(pan)await p.mouse.down({button:'middle'});
 for(let i=0;i<390;i++){
  if(pan)await p.mouse.move(x+6*(12-Math.abs((i+1)%24-12)),y);
  else await p.mouse.wheel(0,i%24<12?10:-10);
  await p.waitForTimeout(8);
  if(await p.evaluate(()=>pathData.interrupted||pathData.raf.length===91))break;
 }
 if(pan)await p.mouse.up({button:'middle'});
 const partial=await p.evaluate(()=>{disarm();return pathData});
 if(partial.interrupted||partial.raf.length!==91)throw Error(JSON.stringify({map,kind,cache,got:partial.raf.length,trusted:partial.trusted}));
 await p.waitForFunction(()=>sharp());
 const final=await p.evaluate(async()=>{
  await frames();
  const d=el('map').dataset;
  return {end:performance.now(),restored:sharp(),source:d.rwSource,restore:d.rwRestore,zoom:el('zoom').textContent,rev:+el('revision').textContent,history:Mappo.edit.history()};
 });
 const {raf,wall,first,last,trusted}=partial;
 const intervals=raf.slice(1).map((v,i)=>v-raf[i]);
 assert(trusted>2&&final.restored&&final.rev===2&&!final.history.bytes);
 const worst=intervals.indexOf(Math.max(...intervals));
 return {map,kind,cache,...partial,...final,intervals,firstMotion:wall[0]-first,restoreMs:final.end-last,over:intervals.filter(v=>v>25).length,peak:intervals[worst],worstAt:wall[worst+1]};
}
(async()=>{
 const br=await launch(engine);
 try{
  for(const spec of specs.length?specs:['Fernford-zoom','Small-pan','Fernford-pan','Small-zoom']){
   const [map,kind]=spec.split('-'),viewport=map==='Small'?(process.env.ULTRAWIDE==='1'?{width:3440,height:1440}:{width:2560,height:720}):{width:1536,height:838};
   const p=await page(br,file,viewport,mode==='trace');
   const captures=[];
   let cd;
   if(engine==='chromium'&&mode==='trace'){
    cd=await p.context().newCDPSession(p);
    cd.on('Tracing.dataCollected',e=>{for(const v of e.value)if(/GC|RasterTask|CompositeLayers|DrawFrame|Paint|Layout|TimeStamp|AnimationFrame|UpdateLayerTree|PrePaint/.test(v.name)&&((v.dur||0)>2000||v.name==='TimeStamp'))captures.push([v.name,v.ts,v.dur,v.pid,v.tid,v.args?.data?.message])});
    await cd.send('Tracing.start',{categories:'devtools.timeline,v8,blink.user_timing,cc,disabled-by-default-devtools.timeline',transferMode:'ReportEvents'});
    await p.evaluate(()=>console.timeStamp('probe-'+performance.now()));
   }
   await load(p,map);
   for(const cache of ['cold','warm']){
    if(cache==='warm')await p.waitForFunction(()=>sharp()&&el('map').dataset.rwReady==='true');
    const result=await gesture(p,map,kind,cache);p.check();
    console.log(JSON.stringify({side,pin:digest,engine,version:br.version(),viewport,fixture:sha(fixtures(map)),...result}));
   }
   if(cd){
    const ended=new Promise(r=>cd.once('Tracing.tracingComplete',r));
    await cd.send('Tracing.end');await ended;await cd.detach();
   }
   if(mode==='trace')console.log(JSON.stringify({trace:spec,events:await p.evaluate(()=>events),captures}));
   await p.close();p.check();
  }
 }finally{await br.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
