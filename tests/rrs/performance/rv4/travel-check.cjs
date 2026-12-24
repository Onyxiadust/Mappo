const assert=require('node:assert/strict'),fs=require('node:fs')
const {createCanvas}=require('@napi-rs/canvas')
const source=fs.readFileSync(process.argv[3],'utf8')
const start=source.indexOf('function nwTravelLand(')
const end=source.indexOf('function nwDrawCameraFrame(',start)
let paints=0,allocations=0,reuse=0,models=0
const canvas=createCanvas(640,360),c=canvas.getContext('2d')
canvas.ownerDocument={createElement(){allocations++;return createCanvas(1,1)}}
const context=(...args)=>createCanvas(...args)
const extract=(a,b)=>source.slice(source.indexOf(a),source.indexOf(b,source.indexOf(a)))
const surfaceModel={items:[{id:'tree'}]}
function paint(ctx,frame,options){
 if(options.travelSheet)return api.motion(ctx,frame,options,options.travelSheet)
 paints++
 ctx.fillStyle=options.hover?'#0000ff':'#218566'
 ctx.fillRect(0,0,640,360)
 return {detailed:1}
}
const api=new Function('nwCameraPresentation', `
 const countryCoverage=60,vergeDensity=10,rel10dContours=true
 const nwAtlases=new WeakMap(),nwCameraStill=new WeakMap()
 const nwParcelPresentation=p=>p,nwMatchingPlan=p=>p
 ${extract('function nwRenderBuffer(','const NW_PALETTE_IMAGES=')}
 ${extract('function nwFitCamera(','function nwWorldToScreen(')}
 ${extract('function nwPaletteRenderBounds(','// Shared geometry for accepted')}
 ${extract('function nwPreviewCrop(','function nwSlowPreviewMiss(')}
 ${source.slice(start,end)}
 return {show:nwTravelPresentation,sheets:nwTravelSheets,motion:nwTravelMotion,pose:nwTravelPose,still:nwCameraStill}
`)(paint)
let scene={plan:{bounds:{minX:-180,maxX:180,minY:-100,maxY:100},
 areas:[{kind:'building',id:'roof',polygons:[{outer:[{x:96,y:8},{x:104,y:8},{x:104,y:-8},{x:96,y:-8}],holes:[]}]}],
 roads:[{id:'road',points:[{x:-120,y:0},{x:140,y:0}],width:4}],paths:[]},
 appearance:{objects:[{targetId:'roof',settings:{roof:{color:'#a93022ff'}}}]}}
let opts={allowPreview:true,terrainMode:'relief',selected:[]}
function frame(x=0,z=8,motion=false,over={},settings={}){
 const view={width:640,height:360,dpr:1,mode:'artistic',camera:{x,y:0,zoom:z},groundDetail:true,...settings}
 api.show(c,{scene,view},{...opts,motion,...over})
 return api.sheets.get(c)
}
const pixel=(x,y)=>Array.from(c.getImageData(x,y,1,1).data)
const initial=frame()
const original=initial.near.surface
assert.equal(initial.world.surface.width*initial.world.surface.height<=1000000,true)
assert.equal(paints,1)
const startAllocs=allocations
for(let i=0;i<120;i++){
 const pose=frame(i-60,[.5,1,2,5,8,16,24][i%7],true)
 assert.equal(pose,initial)
 assert(pose.active)
 assert.equal(pose.near.surface,original)
 assert.equal(allocations,startAllocs)
}
assert.equal(paints,1)
frame(100,8,true)
assert.deepEqual(pixel(320,180),[169,48,34,255])
frame(0,8,true)
assert.deepEqual(pixel(320,180),[33,133,102,255])
frame(35,8,true)
assert.deepEqual(pixel(120,180),[33,133,102,255])
assert.equal(pixel(625,180)[3],255)
assert.notDeepEqual(pixel(625,180),[33,133,102,255])
// Interactive layers, hover and preview pixels cannot enter a clean replay.
frame(0,8,false,{hover:'roof'})
assert.equal(pixel(320,180)[2],255)
frame(0,8,true)
assert.deepEqual(pixel(320,180),[33,133,102,255])
assert.equal(paints,2)
assert(!frame(0,8,false,{restoring:true}).active)
assert.equal(paints,3)
for(const opt of [{selected:['roof']},{lighting:{angle:1}},{contrastOutlines:true}]){
 const before=api.sheets.get(c)
 const after=frame(0,8,false,opt)
 assert.notEqual(before,after)
}
const replacement=frame(0,8,false,{}, {groundDetail:false})
scene={...scene,revision:2}
const fresh=frame(0,8,false,{}, {groundDetail:false})
assert.notEqual(fresh,replacement)
assert.notEqual(fresh.world.surface,replacement.world.surface)
for(const opt of [{live:{}},{mountainDraft:{}},{roofDraft:{}},{allowPreview:false},{terrainMode:'elevation'},{marquee:{}},{yardUI:{busy:()=>true}}]){
 const count=paints
 assert(!frame(0,8,true,opt).active)
 assert.equal(paints,count+1)
}
const near={surface:createCanvas(800,480),key:[scene],camera:{x:1,y:-2,zoom:8},original:true,ratio:1,w:800,h:480,model:surfaceModel}
api.still.set(c,near)
assert.equal(frame().near,near)
frame(10,6,true,{yardUI:{frame(model){assert.equal(model,surfaceModel);models++}},presentLayer(i,x,y,scale,w,h,below){
 assert.equal(i,near);assert(below)
 assert.equal(scale,.75)
 assert(Math.abs((400-8-x)*scale-260)<1e-6)
 assert(Math.abs((240-16-y)*scale-180)<1e-6)
 reuse++
 return true
}})
assert.equal(reuse,1);assert.equal(models,1)
console.log('PASS 120 moving frames without repaints or allocations, sharp reversals, uncovered roads and roofs, hover isolation, restore, selection, style changes, edits, exclusions, world alignment and yard hit data')
