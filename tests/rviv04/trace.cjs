'use strict';
const {launch}=require('./browser.cjs'),assert=require('node:assert/strict');
const [file,side,engine,map]=process.argv.slice(2);
function probe(){
 let surface;
 const backgrounds=new WeakSet();
 const proto=CanvasRenderingContext2D.prototype;
 window.samples=[];
 for(const name of ['drawImage','setTransform','fillRect']){
  const original=proto[name];
  proto[name]=function(...args){
   const c=this.canvas;
   if(name==='setTransform'&&c.id==='nw-map'){
    const stack=new Error().stack.split('\n').filter(s=>s.trim()!=='Error');
    if(stack[1]?.includes('paintScene')){
     // Older traces can include asynchronous event registration frames.
     // Only synchronous calls belong to the current paint.
     const cut=stack.findIndex(s=>s.includes('Callback*')||s.includes('EventHandlerNonNull*'));
     const call=x=>stack.slice(0,cut<0?stack.length:cut).some(s=>s.includes(x));
     samples.push({event:'frame',time:performance.now(),area:c.width*c.height,rev:document.querySelector('#nw-revision')?.textContent,review:!document.querySelector('#nw-apply')?.disabled,selection:call('inspectSelection@')||call('inspectSelection ('),commit:call('commitReview@')||call('commitReview ('),via:stack.slice(2,12).map(l=>l.split('@')[0].split(' (')[0]),queued:call('mapFrames')||call('queue/ticket'),terrainWrites:0,terrainPixels:0,terrainReads:0,captures:0,restores:0,full:0,restoredPixels:0});
    }
   }else if(samples.length&&name==='drawImage'){
    if(backgrounds.has(args[0]))samples.at(-1).terrainReads++;
    const copy=args.length===3&&args[0]?.width===c.width&&args[0]?.height===c.height;
    const caller=copy?new Error().stack.split('\n').filter(s=>s.trim()!=='Error')[1]:'';
    if(caller?.includes('capture')){
     backgrounds.add(c);samples.at(-1).terrainWrites++;samples.at(-1).terrainPixels+=c.width*c.height;
    }
    if(args[0]?.id==='nw-map'&&caller?.includes('presentEditor')){
     samples.at(-1).captures++;surface=c;
    }
    if(c.id==='nw-map'&&args[0]===surface){
     const a=samples.at(-1);a.restores++;a.restoredPixels+=args.length===9?args[7]*args[8]:c.width*c.height;
    }
   }else if(samples.length&&name==='fillRect'&&c.id==='nw-map'&&args[2]>=c.width&&args[3]>=c.height)samples.at(-1).full++;
   return original.apply(this,args);
  };
 }
}
(async()=>{
 const {p,button,slider,state,settle,close,pin,id}=await launch(file,side,engine,map,probe);
 try{
  const sample=async(action,doit)=>{
   await p.evaluate(()=>{window.samples=[]});await doit();await settle();
   const frames=await p.evaluate(()=>samples),s=await state();
   console.log(JSON.stringify({side,engine,map,pin,id,action,frames,s}));
   assert.equal(s.selected,id);
   if(action!=='hover'){
    assert.equal(frames.filter(f=>f.review).length,side==='A'?1:0,action);
    assert.equal(frames.filter(f=>f.captures).length,1,action);
   }
   if(action==='drag'&&side==='B')assert(frames.some(f=>f.terrainReads>0),'no terrain reuse');
   assert.equal(await p.evaluate(()=>!!Mappo.edit.lastFault()),false);
  };
  await sample('hover',()=>button('Hipped').hover());
  await sample('click',()=>button('Hipped').click());
  await sample('flat',()=>button('Flat').click());
  await p.mouse.move(4,4);await slider.focus();await settle();
  await sample('key',()=>slider.press('ArrowRight'));
  const box=await slider.boundingBox();
  await sample('drag',async()=>{
   await p.mouse.move(box.x+box.width*.3,box.y+box.height/2);await p.mouse.down();
   await p.mouse.move(box.x+box.width*.6,box.y+box.height/2,{steps:5});await p.mouse.up();
  });
 }finally{await close()}
})();
