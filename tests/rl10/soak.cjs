'use strict';
// Bounded long-map exercise. One offline Chromium page, with no script
// injection into the application or workers. Excludes worker and GPU heaps.
const fs=require('node:fs'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url'),{chromium}=require('playwright');
const {sha}=require('../rco01/common.cjs');
const [file,fixture]=process.argv.slice(2);
const archive=JSON.parse(fs.readFileSync(fixture));
const world=archive.project.world;
const homes=world.entities.filter(e=>e.kind==='building'&&e.payload.functionalClass==='access-required');
assert(world.entities.length>=1500&&homes.length>300);
const cycles=Number(process.env.SOAK_CYCLES||12),heaps=[],errors=[];
assert(Number.isInteger(cycles)&&cycles>=3&&cycles<=40);
const opts=process.env.CHROMIUM||(fs.existsSync('/tmp/chromium')?'/tmp/chromium':undefined);
(async()=>{
 const b=await chromium.launch({executablePath:opts});
 const guard=setTimeout(()=>{console.error('FAIL soak exceeded time budget');process.exitCode=1;b.close().catch(()=>{})},150000+cycles*25000);
 try{
  console.log('RL-08/10 Chromium',b.version(),sha(fs.readFileSync(file)),world.entities.length,'entities',homes.length,'access-required buildings');
  const p=await b.newPage({offline:true,viewport:{width:1366,height:768}});
  p.setDefaultTimeout(23000);
  p.on('crash',()=>errors.push('page crash'));
  p.on('pageerror',e=>errors.push(e.message));
  const dev=await p.context().newCDPSession(p);
  await p.goto(pathToFileURL(file).href);
  await p.waitForFunction(()=>window.Mappo&&!document.querySelector('#nw-startup'));
  async function settle(){
   await p.waitForTimeout(450);
   await p.waitForFunction(()=>{
    const c=document.getElementById('nw-map');
    return c.dataset.rwMotion==='false'&&c.dataset.rwRestore!=='pending';
   });
   return p.evaluate(()=>{
    const c=document.getElementById('nw-map'),ctx=c.getContext('2d');
    if(ctx.isContextLost?.())throw Error('Lost camera context');
    const rgb=new Uint32Array(ctx.getImageData(0,0,c.width,c.height).data.buffer),colors=new Set();
    for(let i=0;i<rgb.length;i+=257)colors.add(rgb[i]);
    return {zoom:document.getElementById('nw-zoom').textContent,colors:colors.size};
   });
  }
  async function sample(name){
   await dev.send('HeapProfiler.collectGarbage');
   const {usedSize,backingStorageSize}=await dev.send('Runtime.getHeapUsage');
   assert(Number.isFinite(usedSize)&&usedSize>0);
   const heap=Math.round(usedSize/1024);heaps.push(heap);
   console.log(name,'post-GC main page KiB',JSON.stringify({heap,backing:Math.round(backingStorageSize/1024)}));
  }
  const load=async()=>{
   const t=homes[0].geometry.transform;
   archive.workspace={schemaVersion:2,view:{fitOnLoad:false,camera:{x:t.x,y:t.y,zoom:4}}};
   const h=await p.evaluate(text=>{
    Mappo.world.importArchive({text,replace:true});
    return Mappo.edit.history();
   },JSON.stringify(archive));
   assert.equal(h.undo,0);assert.equal(h.redo,0);
   const v=await settle();assert.equal(v.zoom,'4.00 px/m');assert(v.colors>40);
   return v;
  };
  const checkMap=async changes=>{
   const d=JSON.parse(await p.evaluate(()=>Mappo.world.exportArchive()));
   // Compare complete canonical physical and visual data without printing
   // the world on failure. Editing a label may opt the file into a domain.
   const expected=structuredClone(world);
   for(const [id,label] of changes)expected.entities.find(e=>e.id===id).payload.label=label;
   const equal=require('node:util').isDeepStrictEqual;
   assert(equal(d.project.world,expected),'physical state differs after camera or replacement');
   for(const k of ['canvas','scatter','palette','artwork','matching'])assert(equal(d[k],archive[k]),'changed '+k);
  };
  let v=await load();
  await checkMap([]);await sample('baseline');
  const m=p.mouse,box=await p.locator('#nw-map').boundingBox();
  const x=box.x+box.width/2,y=box.y+box.height/2;
  for(let i=0;i<cycles;i++){
   const changes=homes.slice(i*2,i*2+2).map((e,j)=>[e.id,'Launch '+i+' '+j]);
   const h=await p.evaluate(({changes,last})=>{
    const e=Mappo.edit;
    for(const [id,label] of changes){
     const q={operation:'building-label',targetId:id,label};
     const discarded=e.preview({...q,label:'Discarded'});
     e.cancel(discarded.reviewId);
     const accepted=e.preview(q);
     const r=e.apply(accepted.reviewId,[id]);
     if(r.presentationFault)throw Error('Apply presentation fault');
    }
    if(last){e.undo();e.redo()}
    return e.history();
   },{changes,last:i===cycles-1});
   assert.equal(h.undo,2);assert.equal(h.redo,0);assert(h.bytes>0&&h.bytes<=h.byteLimit);
   await m.move(x,y);await m.down({button:'middle'});
   await m.move(x+80,y-34,{steps:5});await m.up({button:'middle'});
   // Reverse direction before allowing the camera to settle.
   for(const delta of [-102,-102,62,-64])await m.wheel(0,delta);
   const moved=await settle();assert.notEqual(moved.zoom,v.zoom);assert(moved.colors>40);
   await checkMap(changes);
   console.log('cycle',i+1,'zoom',moved.zoom,'colors',moved.colors,'history bytes',h.bytes);
   await m.wheel(0,120);await m.wheel(0,-45);
   // Replace while camera recovery may still be pending, on the same page.
   v=await load();await checkMap([]);await sample('replace '+(i+1));
   assert.deepEqual(errors,[]);
  }
  console.log('heap delta KiB from first replacement',heaps.at(-1)-heaps[1]);
  console.log(`PASS ${cycles+1} large loads, ${cycles*2} rejected-by-user reviews, ${cycles*2} applied labels, undo/redo, ${cycles} pan/zoom bursts, ${cycles} replacements`);
 }finally{clearTimeout(guard);await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
