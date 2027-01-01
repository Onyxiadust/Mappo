'use strict';
const {launch,page,load,pin,assert,fixtures,sha}=require('./common.cjs');
const [a,b,engine,order='AB',count='5',mode='early']=process.argv.slice(2);
const viewport={width:1280,height:800};
(async()=>{
 const br=await launch(engine);
 try{
  for(let i=0;i<+count;i++)for(const side of order){
   const file=side==='A'?a:b,digest=pin(file,side),p=await page(br,file,viewport);
   for(const map of ['High Pass','Aurelis']){
    await load(p,map);
    const before=await p.evaluate(async()=>{
     await frames();
     const start=window.openAt??0,zoom=el('zoom').textContent;
     const ready=events.find(e=>e.t>=start&&e.primed==='true'&&e.zoom===zoom);
     const art=Math.max(ready.t,events.find(e=>e.kind==='reveal').t);
     const b=el('zoom-in').getBoundingClientRect();
     window.response=null;
     window.addEventListener('click',e=>{
      const input=performance.now();
      if(!e.isTrusted||!el('zoom-in').contains(e.target))throw Error('missed click');
      function tick(){
       if(el('zoom').textContent===zoom||!sharp())return requestAnimationFrame(tick);
       const changed=performance.now();
       requestAnimationFrame(()=>{window.response={input,changed,end:performance.now(),final:el('zoom').textContent}});
      }
      requestAnimationFrame(tick);
     },{once:true,capture:true});
     return {start,art,zoom,x:b.x+b.width/2,y:b.y+b.height/2,background:el('map').dataset.rwReady};
    });
    await p.mouse.click(before.x,before.y);
    await p.waitForFunction(()=>response&&sharp());
    if(mode==='full')await p.waitForFunction(()=>el('map').dataset.rwReady==='true');
    const result=await p.evaluate(async mode=>{
     const d=el('map').dataset;
     const r={...window.response,rev:+el('revision').textContent,history:Mappo.edit.history(),source:d.rwSource};
     if(mode==='full'){
      const c=el('map');
      r.events=events.slice();
      r.pixels=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',c.getContext('2d').getImageData(0,0,c.width,c.height).data)),x=>x.toString(16).padStart(2,'0')).join('');
     }
     return r;
    },mode);
    const raw=fixtures(map);
    assert.equal(result.rev,raw?2:1);assert.equal(result.history.bytes,0);assert.notEqual(before.zoom,result.final);p.check();
    console.log(JSON.stringify({digest,side,engine,version:br.version(),map,viewport,fixture:raw&&sha(raw),order,i,mode,...before,...result,
     primed:before.art-before.start,accepted:result.input-before.start,firstResponse:result.changed-result.input,
     settled:result.end-result.input,total:result.end-before.start}));
   }
   await p.close();p.check();
  }
 }finally{await br.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
