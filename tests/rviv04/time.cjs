// Trusted input to second animation frame. No raster reads or profiling.
'use strict';
const {launch}=require('./browser.cjs'),assert=require('node:assert/strict');
const [ref,app,engine,map,first,mode='full']=process.argv.slice(2);
const order=first==='A'?['A','B']:['B','A'],runs={};
const log=data=>console.log(JSON.stringify({engine,map,first,...data}));
async function one(side,task,i){
 const {p,button,slider,state,settle,id}=runs[side];
 await p.bringToFront();
 const profile=i%2?'Flat':'Hipped',key=i%2?'ArrowLeft':'ArrowRight';
 if(task==='key'){await p.mouse.move(4,4);await slider.focus();}
 const prior=await state();
 if(task==='click'){
  // Approach and settle over the option separately. Start the click
  // timer at its trusted dispatch, not while scrolling to the button.
  await button(profile).hover();await settle();
 }
 await p.evaluate(name=>{
  window.finished=new Promise(resolve=>window.addEventListener(name,e=>{
   const start=performance.now();let work;
   window.addEventListener(name,()=>work=performance.now()-start,{once:true});
   requestAnimationFrame(()=>requestAnimationFrame(()=>resolve({trusted:e.isTrusted,ms:performance.now()-start,work})));
  },{capture:true,once:true}));
 },task==='click'?'click':'keydown');
 if(task==='click')await button(profile).click();
 else await slider.press(key);
 const sample=await p.evaluate(()=>window.finished),after=await state();
 assert(sample.trusted);assert(Number.isFinite(sample.work));
 assert.equal(after.revision,prior.revision+1);assert.equal(after.selected,id);
 assert.equal(after.physical,prior.physical);assert.equal(after.history.undo,Math.min(prior.history.undo+1,32));
 if(task==='click')assert.equal(after.roof.profile,profile.toLowerCase());
 else{
  assert.equal(after.focus,'nw-building-height-range');
  assert.equal(after.roof.visualHeightMetres,prior.slider+(i%2?-.5:.5));
 }
 log({side,task,i,...sample,value:task==='click'?after.roof.profile:after.slider,revision:after.revision});
}
async function drag(side){
 const {p,slider,settle,state,id}=runs[side];
 await p.bringToFront();await slider.focus();await settle();
 const prior=await state(),box=await slider.boundingBox(),y=box.y+box.height/2;
 const move=(x,steps=1)=>p.mouse.move(box.x+x,y,{steps});
 await move(2);
 await p.evaluate(()=>{
  const s=document.querySelector('#nw-building-height-range');
  window.drag={times:[],frames:[],values:[],trusted:true};
  s.addEventListener('input',e=>{
   drag.trusted&&=e.isTrusted;drag.times.push(performance.now());drag.values.push(+s.value);
  });
  s.addEventListener('pointerdown',e=>{
   drag.active=e.isTrusted;
   function tick(){if(drag.active){drag.frames.push(performance.now());requestAnimationFrame(tick)}}
   requestAnimationFrame(tick);
  },{once:true});
  window.addEventListener('pointerup',e=>{
   drag.active=false;drag.up=performance.now();drag.end=+s.value;
   window.done=new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(performance.now()-drag.up))));
  },{capture:true,once:true});
 });
 await p.mouse.down();await move(box.width-2,48);await move(2,48);await p.mouse.up();
 const release=await p.evaluate(()=>window.done),raw=await p.evaluate(()=>drag);
 const after=await state();
 const intervals=arr=>arr.slice(1).map((x,i)=>x-arr[i]);
 const frames=intervals(raw.frames),input=intervals(raw.times);
 log({side,task:'drag',release,frames,input,end:raw.end,final:after.slider,values:raw.values});
 assert(raw.trusted&&frames.length>=60&&input.length>=60);
 assert(raw.values.includes(30)&&raw.end===0);
 assert.equal(after.revision,prior.revision+1);assert.equal(after.physical,prior.physical);
 assert.equal(after.roof.visualHeightMetres,0);assert.equal(after.slider,0);assert.equal(after.selected,id);
}
(async()=>{
 try{
  for(const side of mode==='pilot'?['B']:order){
   const h=runs[side]=await launch(side==='A'?ref:app,side,engine,map);
   log({side,pin:h.pin,version:h.version,id:h.id,initial:await h.state()});
  }
  for(const task of ['click','key'])for(let i=0;i<=(mode==='pilot'?3:10);i++)
   for(const side of i%2?order.slice().reverse():order)if(runs[side])await one(side,task,i);
  if(mode!=='pilot')for(const side of order)await drag(side);
 }finally{for(const h of Object.values(runs))await h.close()}
 log({pass:true});
})();
