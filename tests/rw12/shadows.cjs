// node --expose-internals tests/rw12/shadows.cjs verified-editor.html [--rw12|--rw13|--rw14]
// Each restore gets a fresh store. Only the previous worker's stamps survive.
const assert=require('node:assert/strict');
const {opened}=require('../rco01/common.cjs');
const {select}=require('../rco06/rv4-select.cjs');
const archived=process.argv[3];
assert([undefined,'--rw12','--rw13','--rw14'].includes(archived));
const reference=archived==='--rw12'?require('./reference.json'):
 archived==='--rw13'?require('../rw13/reference.json'):
 archived==='--rw14'?require('../rw14/reference.json'):require('../../scripts/development/current-preview.cjs').currentPreview().reference;
assert.equal(process.argv.length,archived?4:3);
const input=opened(process.argv[2]);
if(archived)assert.equal(reference.milestone,'RW-'+archived.slice(4));
assert.equal(input.sha256,reference.sha256);
assert.equal(input.bytes.length,reference.bytes);
const {prefix,suffix}=select(input).cuts;
const win={},doc={defaultView:win,currentScript:{textContent:'test'},
 getElementById:id=>id==='nw-startup'?{}:null};
const factory=new Function('globalThis','document','window',
 prefix+'return {nwCliffStores,nwCliffStamp};'+suffix);
const {nwCliffStores,nwCliffStamp}=factory(win,doc,win);

function rig(){
 let strokes=0,allocations=0,store;
 const draws=[];
 const ownerDocument={createElement(kind){
  assert.equal(kind,'canvas');allocations++;
  const target={setTransform(){},translate(){},beginPath(){},moveTo(){},lineTo(){},closePath(){},
   isContextLost(){return !!this.lost},
   stroke(){assert(this.shadowBlur>0);strokes++}};
  return {getContext(type){assert.equal(type,'2d');return target}};
 }};
 const ctx={canvas:{ownerDocument},globalCompositeOperation:'source-over',
  save(){},restore(){},resetTransform(){},
  drawImage(surface,x,y){draws.push({surface,x,y})}};
 function restore(refill=1){
  store={items:new Map(),previous:store?.items,pixels:0,active:true,frame:1,refill};
  nwCliffStores.set(ctx,store);
  return store;
 }
 function paint({id='rim',left=100,top=80,width=170,height=90,W=1024,H=768,
   a=1,d=1,zoom=4,alpha=.75,drop=12,cut=false,bend=0}={}){
  ctx.canvas.width=W;ctx.canvas.height=H;ctx.globalAlpha=alpha;
  ctx.getTransform=()=>({a,d,b:0,c:0,e:0,f:0});
  const path=[{x:left,y:top},{x:left+width,y:top},{x:left+width-bend,y:top+height},
   {x:left,y:top+height}];
  return nwCliffStamp(ctx,id,path,cut?[path]:null,.38*drop,drop,zoom,left,top);
 }
 return {restore,paint,draws,get strokes(){return strokes},get allocations(){return allocations}};
}

// Rebuild the eligibility list across three jobs. Both replay hits consume
// the same one-refill allowance as a newly rendered stamp.
for(const cut of [false,true]){
 const h=rig();
 const first=h.restore();
 assert(h.paint({cut}));
 const stamp=first.items.get('rim');
 assert.equal(h.strokes,1);
 for(const [dx,dy] of [[0,0],[60,-12]]){
  const next=h.restore();
  assert(h.paint({cut,left:100+dx,top:80+dy}));
  const current=next.items.get('rim');
  assert.equal(current.surface,stamp.surface);
  assert.equal(next.previous.size,0);
  assert.equal(next.pixels,stamp.w*stamp.h);
  assert.equal(next.refill,0);
  assert.equal(current.left,100+dx);
  assert.equal(current.top,80+dy);
  assert.deepEqual(h.draws.at(-1),{surface:stamp.surface,x:stamp.x+dx,y:stamp.y+dy});
  assert.equal(h.paint({id:'extra'}),false);
 }
 assert.equal(h.draws.length,3);
 assert.equal(h.strokes,1);
 assert.equal(h.allocations,1);
}

// No previous stamp may bypass the ordinary paint or coverage checks.
for(const [reason,change] of Object.entries({
 alpha:{alpha:.5},phase:{left:100.125},vertical:{top:80.5},zoom:{zoom:5},
 drop:{drop:12.125},cut:{cut:true},width:{W:1100},height:{H:800},scale:{a:2,d:2},
 clipped:{left:-160},geometry:{bend:1},different:{id:'other'},lost:{}
})){
 const h=rig(),first=h.restore();
 assert(h.paint());
 if(reason==='lost')first.items.get('rim').target.lost=true;
 h.restore();
 assert(h.paint(change),reason);
 assert.equal(h.strokes,2,reason);
 assert.notEqual(h.draws[0].surface,h.draws[1].surface,reason);
}

// Document restores borrow a shallow copy of the editor's cache. A
// hit can read the same pixels. A miss must leave its source intact so
// both a cancelled pan and a later map reopen can still use the stamp.
if(!archived){
 const h=rig(),original=h.restore();
 assert(h.paint());
 const first=original.items.get('rim');
 const size=[first.surface.width,first.surface.height];
 const copy=h.restore();
 copy.borrowed=true;
 copy.items.set('rim',{...first});
 copy.pixels=original.pixels;
 delete copy.previous;
 assert(h.paint());
 assert.strictEqual(h.draws.at(-1).surface,first.surface);
 assert.equal(h.strokes,1);
 assert(h.paint({width:278}));
 assert.equal(h.strokes,2);
 assert.notStrictEqual(h.draws.at(-1).surface,first.surface);
 assert.deepEqual([first.surface.width,first.surface.height],size);
 assert.equal(copy.refill,0);
 console.log('PASS pending document paint preserves the original shadow surface');
}

// Even exact prior hits cannot exceed the entry, pixel, or refill budget.
for(const limit of ['entries','pixels','refill']){
 const h=rig();
 const size={W:3200,H:2200};
 h.restore();assert(h.paint(size));
 const next=h.restore(limit==='refill'?0:Infinity);
 if(limit==='entries')for(let i=0;i<96;i++)assert(h.paint({id:'edge'+i,...size,width:10,height:10}));
 if(limit==='pixels'){
  // A large, valid shadow leaves less space than the original stamp needs.
  assert(h.paint({id:'edge',...size,width:2957,height:1956}));
  const old=next.previous.get('rim');
  assert(next.pixels<=6000000&&next.pixels+old.w*old.h>6000000);
 }
 const before=[h.strokes,h.draws.length,next.pixels,next.items.size];
 assert.equal(h.paint(size),false,limit);
 assert.deepEqual([h.strokes,h.draws.length,next.pixels,next.items.size],before,limit);
}
console.log('PASS worker shadow replay, integral translations, invalidation, clipping and budgets');
