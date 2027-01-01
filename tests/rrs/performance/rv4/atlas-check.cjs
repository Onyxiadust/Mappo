const fs=require('node:fs'),assert=require('node:assert/strict')
const {createCanvas}=require('@napi-rs/canvas')
const html=fs.readFileSync(process.argv[3],'utf8')
const code=html.slice(html.indexOf('const nwAtlases='),html.indexOf('function nwCameraUncached('))
let draws=0,models=0,clock,partial=0
const doc={hidden:true},model={items:[]}
function draw(c,{scene,view},options){
 draws++;c.fillStyle=scene.appearance.objects[0]?.settings.roof.color??'#003366'
 if(view.width<1280)partial++
 c.fillRect(0,0,view.width,view.height)
 options.yardUI?.frame?.(model)
}
const f=Function('nwCameraUncached','nwRenderPresentation','nwRenderBuffer','setTimeout','clearTimeout',`
const nwCameraStill=new WeakMap(),nwGroundJobs=new WeakMap(),countryCoverage=40,vergeDensity=30,rel10dPrefix='demo'
${code}
return {render:nwCameraPresentation,cache:nwAtlases,dirty:nwAtlasRoofChanges}`)(draw,draw,()=>createCanvas(1,1),fn=>clock=fn,()=>{})
const canvas=createCanvas(1280,720),ctx=canvas.getContext('2d')
canvas.ownerDocument=doc
let scene={plan:{areas:[{kind:'building',id:'a',polygons:[{outer:[{x:-20,y:20},{x:20,y:-20}]}]}]},worldId:'1',appearance:{objects:[]}}
const view={width:1280,height:720,dpr:1,mode:'artistic',quality:'maximum',groundDetail:true}
function run(x=0,y=0,zoom=1,options={},s=scene,v={}){
 const start=draws
 f.render(ctx,{scene:s,view:{...view,camera:{x,y,zoom},...v}},{yardUI:{frame(m){models++;return m.items}},...options})
 return draws-start
}
assert.equal(run(),1)
assert.equal(run(),0)
assert.equal(models,2)
assert.equal(run(1600),1)
assert.equal(run(0,0,2),1)
assert.equal(run(),0)
assert.equal(run(1600,0,1,{motion:true}),0)
assert.equal(run(0,0,2),0)
assert.equal(run(0.5),1)
assert.equal(run(0.5),0)
assert.equal(run(128),1)
assert(partial>0)
assert.equal(run(128),0)
for(const opt of [{selected:'a'},{live:{}},{hover:'a'},{marquee:{}},{roofDraft:{}},{allowPreview:false},{terrainMode:'physical'},{yardUI:{busy:()=>true}}])
 assert.equal(run(0,0,1,opt),1)
assert.equal(run(),0)
const changed={...scene,appearance:{objects:[{targetId:'a',settings:{roof:{color:'#007711'}}}]}}
assert.equal(f.dirty(scene,changed).length,1)
scene=changed
assert.equal(run(1600),0)
assert.equal(run(),1)
assert.equal(run(),0)
assert.equal(run(0,0,1,{},scene,{roadDetail:false}),1)
assert.equal(run(0,0,1,{},scene,{roadDetail:false}),0)
assert.equal(run(),1)
scene={...scene,plan:{...scene.plan}}
assert.equal(run(),1)
for(let i=1;i<40;i++)run(3000*i)
const data=f.cache.get(ctx)
assert(data.items.size<=192&&data.evictions>0)
assert.equal(run(),1)
console.log('PASS disjoint regions, multiple zoom levels, phase, partial fills, overlays, local roof edit, scene and style changes, eviction',data.items.size)
