const assert=require('node:assert/strict'),fs=require('fs')
const source=fs.readFileSync(process.argv[3],'utf8')
// Stop at the end of the camera caches. Village paint follows them in RDA-19.
const code=source.slice(source.indexOf('function nwPreviewCrop('),source.indexOf(source.includes('const r19LandCache=')?'const r19LandCache=':'function nwRenderPresentation('))
let renders=0,copies=0,shown=null,drawView=null
const buildSurface=()=>({width:1,height:1,getContext(){return {save(){},restore(){},drawImage(){},setTransform(){}}}})
const cam=new Function('nwRenderPresentation','nwRenderBuffer',`
 const nwCameraImages=new WeakMap(),nwCliffStores=new WeakMap(),nwCameraCosts=new WeakMap(),nwCameraStill=new WeakMap()
 const vergeDensity=100,countryCoverage=75,rel10dPrefix='demo:';let rel10dContours=true
 ${code}
 return {stores:nwCliffStores,toggle(){rel10dContours=!rel10dContours},images:nwCameraImages,draw:nwDrawCameraFrame,still:nwCameraStill}`)((ctx,frame,options)=>{
 renders++;drawView=frame.view
 options.yardUI?.frame({items:[1,2,3]})
 return {count:renders}
},buildSurface)
const scene={plan:{areas:[]}}
function setup(width=1280,height=717,dpr=1){
 const ctx={canvas:{width:Math.round(width*dpr),height:Math.round(height*dpr)},save(){},restore(){},resetTransform(){},drawImage(s,x,y,w,h,...rest){
  copies++;shown=[x,y,w,h,...rest]
  assert(s.width*s.height<=5000000)
  assert(x>=-1e-6&&y>=-1e-6&&x+w<=s.width+1e-6&&y+h<=s.height+1e-6)
 }}
 let frames=0
 const yardUI={frame(model){frames++;assert.equal(model.items.length,3);return model.items}}
 function run(x,y,opts={},v={},world=scene){
  const camera={x,y,zoom:1}
  const start=renders
  cam.draw(ctx,{scene:world,view:{width,height,dpr,camera,mode:'artistic',...v}},{yardUI,...opts})
  return renders-start
 }
 return {ctx,run,count:()=>frames}
}
for(const ratio of [1,1.25,2]){
 const {run,ctx,count}=setup(640,400,ratio)
 assert.equal(run(0,0),1)
 const image=cam.still.get(ctx)
 assert(image.padded)
 assert.equal(run(-60,32,{motion:true}),0)
 assert.equal(run(-60,32,{restoring:true}),0)
 assert.equal(count(),3)
 assert.deepEqual(shown.slice(0,2),[Math.ceil(80*ratio)-60*ratio,Math.ceil(50*ratio)-32*ratio])
 assert.equal(run(12,-16,{restoring:true}),0)
 assert.equal(run(12.125,-16,{restoring:true}),1)
 assert.equal(run(220,-16,{restoring:true}),1)
 assert.equal(run(220,-16,{restoring:true},{waterDetail:false}),1)
 assert.equal(run(220,-16,{restoring:true},{waterDetail:false},{plan:{areas:[]}}),1)
 assert.equal(run(220,-16,{restoring:true},{camera:{x:220,y:-16,zoom:2}}),1)
 assert(!cam.still.get(ctx).padded)
}
for(const opts of [{selected:'id'},{live:{}},{marquee:{}},{roofDraft:{}},{mountainDraft:{}},{allowPreview:false},{terrainMode:'elevation'},{yardUI:{busy:()=>true,frame(){}}}]){
 const {run,ctx}=setup()
 run(0,0);assert.equal(run(4,2,{...opts,restoring:true}),1)
 assert(!cam.still.has(ctx))
}
for(const dims of [[3900,2000],[1031,650,1.25]]){
 const {run,ctx}=setup(...dims);run(0,0);assert(!cam.still.get(ctx)?.padded)
}
console.log('PASS crop alignment, reversal, yard model, fractional fallback, bounds, zoom, edits, display changes and pixel cap')
{
 const {run,ctx}=setup()
 run(0,0);const clean=cam.still.get(ctx)
 assert.equal(run(0,0,{hover:'roof'}),1)
 assert.equal(cam.still.get(ctx),clean)
 assert.equal(run(-144,48,{motion:true}),0)
 assert.equal(run(-144,48,{restoring:true}),0)
 assert.equal(run(0,0,{hover:'roof'},{waterDetail:false}),1)
 assert(!cam.still.has(ctx))
 console.log('PASS hover paints directly, drag reuses clean artwork and display changes discard it')
}
for(const [w,h] of [[1920,1080],[3200,900],[3840,1080],[5120,1440],[7680,2160]]){
 const {run,ctx}=setup(w,h)
 run(0,0)
 const still=cam.still.get(ctx)
 if(w<=3840){
  assert(still.padded)
  assert.equal(run(144,48,{motion:true}),0)
  assert.equal(run(144,48,{restoring:true}),0)
 }else assert(!still)
 for(const x of [1,2,3,4]){
  run(w*x,1,{motion:true})
  const images=cam.images.get(ctx).images
  assert(images.length<=2)
  assert(images.reduce((n,i)=>n+i.surface.width*i.surface.height,0)<=6000000)
 }
 console.log('PASS',w,h,'surface budget and large pan fallback')
}
for(const w of [1280,3200,3840]){
 const {ctx,run}=setup(w,900)
 run(0,0)
 const original=cam.still.get(ctx).surface
 const zoom=(z,x=-144,y=48)=>run(x,y,{restoring:true},{camera:{x,y,zoom:z}})
 assert.equal(zoom(1.18),1)
 assert.equal(cam.still.get(ctx).surface,original)
 assert.equal(zoom(1.0000000000000002),0)
 assert.equal(zoom(1.18),1)
 assert.equal(zoom(1,-144.5),1)
 assert.equal(zoom(1.18),1)
 assert.equal(run(-144,48,{restoring:true},{waterDetail:false}),1)
 console.log('PASS',w,'zoom reversal, fractional fallback, setting change')
}
for(const band of [{id:'demo:123',generatedTerrain:true},{id:'manual'}]){
 const world={plan:{areas:[{kind:'terrainBand',...band}]}}
 const {ctx,run}=setup(3200,900)
 const paint=(x,o)=>run(x,0,o,{},world)
 assert.equal(paint(0,{}),1)
 assert(cam.still.get(ctx).padded)
 assert.equal(paint(10,{motion:true}),0)
 assert.equal(paint(24,{motion:true}),0)
 cam.toggle()
 assert.equal(paint(24,{motion:true}),1)
 assert.equal(paint(36,{motion:true}),0)
 assert.equal(paint(36,{restoring:true}),1)
 assert(cam.still.get(ctx).padded&&!cam.images.has(ctx))
 assert.equal(paint(48,{motion:true}),0)
 assert.equal(paint(36,{restoring:true}),0)
 assert.equal(paint(36,{hover:'sign'}),1)
 assert.equal(paint(48,{motion:true}),0)
 assert.equal(paint(48,{restoring:true}),band.generatedTerrain?0:1)
 assert.equal(paint(60,{motion:true}),0)
 assert.equal(paint(60,{restoring:true}),band.generatedTerrain?0:1)
 assert.equal(paint(48,{motion:true,selected:'one'}),1)
 assert.equal(paint(60,{motion:true,selected:'one'}),1)
 assert.equal(paint(60,{motion:true,terrainMode:'elevation'}),1)
 assert.equal(paint(70,{motion:true,terrainMode:'elevation'}),1)
 assert(!cam.still.has(ctx)&&!cam.images.has(ctx))
 console.log('PASS',band.id,'preview reuse, contour toggle, exact restoration and editing exclusions')
}
{
 const world={plan:{areas:[{kind:'terrainBand',id:'demo:1',generatedTerrain:true}]}}
 const {ctx,run}=setup(3200,900)
 const pan=(x,y,moving)=>run(x,y,moving?{motion:true}:{restoring:true},{},world)
 assert.equal(run(0,0,{},{},world),1)
 for(let i=1;i<=6;i++){
  assert.equal(pan(144*i,48*i,true),0)
  assert.equal(pan(144*i,48*i,false),i%2===0?1:0)
 }
 assert.equal(pan(864.25,288,false),1)
 console.log('PASS repeated same-direction gestures, half-margin refresh and fractional fallback')
}
// RV4-11. Ordinary repaints may use only sharp, matching artwork.
for(const dpr of [1,1.25,2]){
 const {run,ctx,count}=setup(1280,717,dpr)
 if(dpr===1.25)continue // fractional backing is tested above
 assert.equal(run(0,0),1)
 const src=cam.still.get(ctx)
 for(const dx of [0,2,4,0,-6,12]){
  assert.equal(run(dx,2),0)
  assert.equal(cam.still.get(ctx),src)
  assert.deepEqual(shown.slice(0,2),[(src.surface.width-1280*dpr)/2+dx*dpr,(src.surface.height-717*dpr)/2-2*dpr])
 }
 assert.equal(count(),7)
 assert.equal(run(81,0),1)
 assert.equal(run(81.125,0),1)
 assert.equal(run(83,0,{}, {camera:{x:83,y:0,zoom:1.01}}),1)
 assert.equal(run(83,0),1)
 assert.equal(run(83,0,{}, {groundDetail:false}),1)
 assert.equal(run(83,0,{}, {groundDetail:false,quality:'performance'}),1)
 assert.equal(run(83,0,{}, {groundDetail:false,quality:'performance',architecture:{roofDetail:false}}),1)
 assert.equal(run(83,0,{}, {groundDetail:false,quality:'performance',architecture:{roofDetail:false}},{plan:{areas:[]}}),1)
}
console.log('PASS ordinary repaint crops, recentering, pixel alignment, zoom, yard replay and invalidation')
{
 const {run,ctx}=setup()
 run(0,0)
 const visible={used:3},old={used:1}
 const store={active:true,frame:4,items:new Map([['visible',visible],['old',old]])}
 cam.stores.set(ctx,store)
 assert.equal(run(2,0),0)
 assert.equal(visible.used,4)
 assert.equal(old.used,1)
 store.frame++
 assert.equal(run(4,0),0)
 assert.equal(visible.used,5)
 store.frame++
 assert.equal(run(4,0,{},{roadDetail:false}),1)
 assert.equal(visible.used,5)
 console.log('PASS recent shadow stamps survive valid crops only')
}
