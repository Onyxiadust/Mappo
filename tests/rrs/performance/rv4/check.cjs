const fs=require('fs'),assert=require('node:assert/strict')
function load(v){
 const src=fs.readFileSync(v,'utf8').split('<script>(function(){')[1].split('nwMountPreview();\n})();')[0]
 const start=src.indexOf('function nwMountNavigator(')
 const part=(a,b)=>src.slice(src.indexOf(a,start),src.indexOf(b,src.indexOf(a,start)))
 return new Function(src+`;return {still:nwCameraStill,cache:nwCameraImages,cost:nwCameraCosts,miss:typeof nwSlowPreviewMiss==='function'?nwSlowPreviewMiss:null, make(win,api){
 const doc={querySelector:()=>null},history=nwViewHistory(),keys=new Set();`+part(' let cached=null,scale',';\n')+';'+part(' function move(next',' function place(')+part(' function schedule(){',' function stop(')+part(' function wheel(delta',' function keydown(')+';return {wheel,nwScreenToWorld,'+(v!=='07'?part('  holdZoomPreview(miss)','  record:(a,b)'):'holdZoomPreview(){return false}')+'}}}')()
}
const old=load(process.argv[2]),next=load(process.argv[3])
const anchor={x:201,y:192},w=1280,h=717
function run(lib,deltas,dt,reduced,miss){
 let t=0,cb,pose={x:30,y:-3,zoom:1.1},deadline,holds=0,draws=0
 const nav=lib.make({performance:{now:()=>t},requestAnimationFrame(f){cb=f;return 1},matchMedia:()=>({matches:reduced})},{busy:()=>false,camera:()=>pose,set(p,d){pose=p;deadline=d}})
 const world=()=>nav.nwScreenToWorld(anchor,pose,w,h),before=world()
 for(let i=0;i<deltas.length||cb;i++){
  if(i<deltas.length)nav.wheel(deltas[i],anchor,w,h)
  const f=cb;cb=null;t+=dt;if(f)f(t)
  if(nav.holdZoomPreview(()=>miss))holds++;else draws++
  assert(t<10000)
 }
 const after=world()
 assert(Math.hypot(before.x-after.x,before.y-after.y)<1e-8)
 return {pose,deadline,holds,draws,t}
}
let tests=0
for(const deltas of [[82],[-82],[1],[400],[-400],Array(10).fill(27),Array.from({length:24},(_,i)=>i<12?-27:27)])
 for(const reduced of [false,true])for(const dt of [8,16,33,120])for(const miss of [true,false]){
 const a=run(old,deltas,dt,reduced,miss),b=run(next,deltas,dt,reduced,miss)
 for(const k of ['x','y','zoom'])assert(Math.abs(a.pose[k]-b.pose[k])<1e-8)
 if(!miss||reduced)assert.deepEqual({...a,deadline:b.deadline},b)
 if(deltas.length>1)assert(b.draws>=deltas.length/2)
 tests++
}
const ctx={},pose={x:0,y:0,zoom:1},still={w,h,camera:pose,original:true}
next.still.set(ctx,still);next.cost.set(ctx,5)
assert(!next.miss(ctx,{...pose,zoom:.9},w,h))
next.cost.set(ctx,100)
assert(next.miss(ctx,{...pose,zoom:.9},w,h))
assert(!next.miss(ctx,{...pose,zoom:1.1},w,h))
assert(!next.miss(ctx,pose,w,h))
next.cache.set(ctx,{slow:true,images:[still,{...still,w:w*1.25,h:h*1.25,original:false}]})
assert(!next.miss(ctx,{...pose,zoom:.9},w,h))
assert(next.miss(ctx,{...pose,zoom:.7},w,h))
assert(run(next,[82],16,false,true).holds>0)
console.log('PASS',tests,'wheel sequences, anchors, reversals, continuous input, reduced motion and coverage')
