'use strict';
const {main,assert,load}=require('./common.cjs');
main(async p=>{
 const t=require('./target.cjs')();await p.setViewportSize({width:1280,height:800});
 const doc=await load(p,'Crownreach',t.point);
 const map=p.locator('#nw-map'),b=await map.boundingBox(),x=b.x+b.width/2,y=b.y+b.height/2;
 await map.focus();await p.mouse.move(x,y);await p.evaluate(()=>frames());await p.mouse.click(x,y);await p.evaluate(()=>frames());
 assert.equal((await p.locator('#nw-selected-id').textContent()).trim(),t.id);
 const order=[['parcel',17148],['region',6145],['region',6149],['settlement',19271],['building',2614]];
 for(let i=0;i<=10;i++)for(const [kind,suffix] of order){
  const id=t.id.replace(/:\d+$/,':'+suffix);
  assert.equal(doc.project.world.entities.find(e=>e.id===id).kind,kind);
  await p.evaluate(id=>{
   window.keyDone=new Promise(resolve=>{
    window.addEventListener('keydown',e=>{
     const t=performance.now(),r={trusted:e.isTrusted,focus:document.activeElement.id};
     window.addEventListener('keydown',()=>{r.handler=performance.now()-t},{once:true});
     requestAnimationFrame(()=>{
      r.first=performance.now()-t;
      requestAnimationFrame(()=>resolve({...r,second:performance.now()-t,match:el('selected-id').textContent.trim()===id,card:!!el('editor-card').getClientRects().length}));
     });
     setTimeout(()=>resolve({timeout:true}),2500);
    },{capture:true,once:true});
   });
  },id);
  await p.keyboard.press('c');const r=await p.evaluate(()=>keyDone);
  console.log(JSON.stringify({i,kind,suffix,...r}));assert(r.match&&r.card&&r.trusted&&Number.isFinite(r.handler)&&r.focus==='nw-map');
 }
 assert.deepEqual(await p.evaluate(()=>Mappo.world.getSnapshot().project),doc.project);
 if(process.argv[5]?.endsWith("2"))await require("./policy.cjs")(p,doc,t,order,process.argv[4]);
}).catch(e=>{console.error(e.stack);process.exitCode=1});
