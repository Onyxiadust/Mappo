// RRS-05. Adapted from the RDA-20 generated-world probe.
// One new World and fresh IDs per run. Compare the same source geometry with both rendering engines.
'use strict'
const fs=require('node:fs'),assert=require('node:assert/strict')
const {createCanvas,Path2D,DOMMatrix,ImageData,Canvas}=require('@napi-rs/canvas')
Object.assign(globalThis,{Path2D,DOMMatrix,ImageData,OffscreenCanvas:Canvas,document:{createElement:()=>createCanvas(1,1)}})
const [, , app, historical] = process.argv
assert(app && historical, 'Pass the candidate and RDA-19 HTML paths.')
const sha=b=>require('node:crypto').createHash('sha256').update(b).digest('hex')
const previous=fs.readFileSync(historical,'utf8')
assert.equal(sha(previous),'0b4f8056cd8ff6bb2cb0acbe69ff2524c28f6b5f143394abafaa3b1eebc68a7a','Expected the verified RDA-19 intermediate')
const html=fs.readFileSync(app,'utf8')
console.log(app,sha(html))
const source=html.split('<script>(function(){')[1].split('nwMountPreview();\n})();')[0]
function read(s){
 return new Function(s+';return {livingBanks,nwMountainWorld,nwWorldPreset,nwDrawStudioScene,decoratedWorld,nwCreateEditorHost,nwPngScene,nwRenderPresentation,nwComposePresentation,nwScatterPresentation,yardModel,freeYard,decorationPreview,validateDecorations}')()
}
const api=read(source)
const {livingBanks,nwMountainWorld,nwWorldPreset,decoratedWorld,nwCreateEditorHost,nwPngScene,nwScatterPresentation,yardModel,freeYard,decorationPreview,validateDecorations}=api
const old=read(previous.split('<script>(function(){')[1].split('nwMountPreview();')[0])
const recipe=require('./wildmere.json')
const world=nwMountainWorld(nwWorldPreset(recipe))
const count=(rows,f)=>rows.reduce((c,r)=>{const k=f(r);c[k]=(c[k]||0)+1;return c},{})
const documentBefore=JSON.parse(new TextDecoder().decode(world.bytes)),project=documentBefore.project
console.log('Fresh World',project.world.id,count(project.world.entities,x=>x.kind))
const poses=[
 ['cliff',54,17,19.7],
 ['marsh',164,-20,21],
 ['edge',-99,122,18.8],
 ['fork',-48,-5,13.8],
 ['overview',-8,51,3.55]
].map(([label,x,y,zoom])=>[label,{x,y,zoom}])
const density=70, w=1170,h=780
function render(impl,scene,camera,studio=false){
 const c=createCanvas(w,h)
 if(studio)impl.nwDrawStudioScene(world,c.getContext('2d'),camera,w,h,'relief',density)
 else {
  c.ownerDocument=document
  impl.nwRenderPresentation(c.getContext('2d'),impl.nwComposePresentation(scene,{width:w,height:h,camera}))
 }
 return c
}
const raw=decoratedWorld(world.bytes,density)
const host=nwCreateEditorHost();host.open(raw)
const wild=world.wilderness
const crowns=wild.instances.filter(t=>['pine','oak'].includes(t.appearance.key))
console.log('Forest instances',wild.instances.length,'tree crowns',crowns.length,'forest layers',wild.forestLayers.size)
assert(crowns.length>500&&wild.forestLayers.size)
const plots=world.plan.areas.filter(a=>a.kind==='parcel')
const cliffs=world.plan.areas.filter(a=>a.kind==='terrainBand'&&a.slopePercent===100)
const waters=world.plan.areas.filter(a=>a.kind==='waterBody').flatMap(a=>livingBanks(a))
const damp=[]
for(const shore of waters)for(let s=0;s<shore.total;s+=1){
 const p=shore.sample(s)
 if(shore.conditions(s,p).habitat==='wetland')damp.push(p)
}
assert(cliffs.length&&plots.length&&damp.length)
const camera=Object.fromEntries(poses)
function onscreen(site,p){
 const {x,y,zoom}=camera[site]
 return Math.abs(x-p.x)*zoom<w/2&&Math.abs(y-p.y)*zoom<h/2
}
assert(damp.some(p=>onscreen('marsh',p)),'Missing a sheltered wetland bend')
assert(plots.some(a=>a.polygons[0].outer.some(p=>onscreen('edge',p))),'Missing a parcel edge')
function distance(p,points,ring=false){
 let best=Infinity
 for(let i=ring?0:1;i<points.length;i++){
  const a=points[i?i-1:points.length-1],b=points[i],dx=b.x-a.x,dy=b.y-a.y
  const t=Math.min(1,Math.max(0,((p.x-a.x)*dx+(p.y-a.y)*dy)/(dx*dx+dy*dy||1)))
  best=Math.min(best,Math.hypot(p.x-a.x-dx*t,p.y-a.y-dy*t))
 }
 return best
}
const gap=(site,lines)=>Math.min(...crowns.filter(p=>onscreen(site,p)).map(p=>Math.min(...lines.map(([pts,rim,r])=>distance(p,pts,rim)-p.radius-r))))
const rockGap=gap('cliff',cliffs.map(a=>[a.polygons[0].outer,true,0]))
const laneGap=gap('fork',world.plan.roads.map(r=>[r.points,false,r.width/2]))
console.log('Visible tree clearance',rockGap.toFixed(1),'m from cliff,',laneGap.toFixed(1),'m from lane,',damp.filter(p=>onscreen('marsh',p)).length,'wetland samples on lake bend')
assert(rockGap>0&&rockGap<23&&laneGap>0&&laneGap<23)
const firstStudio=render(api,null,camera.cliff,true)
const entry=decorationPreview.get(world)
const original=yardModel(world.plan,entry.project,world.forestDrafts??wild,wild.instances,entry.appearance)
const auto=original.lots.get(freeYard).rows
validateDecorations(auto)
assert(!documentBefore.canvas?.decorations?.length&&!documentBefore.canvas?.landscapeEdited)
assert(!documentBefore.canvas?.objects?.some(r=>r.settings.yard))
console.log('Automatic decorations',original.items.length,'independent',auto.length,'parcel-owned',original.items.length-auto.length)
function confirm(host){
 const scene=nwPngScene(host.view())
 const instances=nwScatterPresentation(scene.scatter,scene.project,scene.palette).instances
 const loaded=yardModel(scene.plan,scene.project,scene.scatter,instances,scene.appearance)
 assert.deepEqual(scene.project.world,project.world)
 assert.equal(scene.appearance.decorationDensity,density)
 assert(!scene.appearance.decorations?.length&&!scene.appearance.landscapeEdited)
 assert.deepEqual(loaded.items,original.items)
 assert.deepEqual(instances,wild.instances)
 return scene
}
const first=confirm(host)
console.log('PASS Use world preserved the physical project, all forest instances and all automatic decorations.')
function difference(one,two,also=null){
 const a=one.data(),b=two.data()
 const mask=new Uint8Array(w*h)
 let total=0,n=0,common=0
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
  const k=(j*w+i)*4
  if(Math.max(Math.abs(a[k]-b[k]),Math.abs(a[k+1]-b[k+1]),Math.abs(a[k+2]-b[k+2]))>=5){
   total++
   mask[k/4]=1
   if(j>.25*h&&j<.75*h&&i>.25*w&&i<.75*w){n++;if(also?.[k/4])common++}
  }
 }
 return {counts:[n,total],mask,common}
}
const frames=[]
for(const [label,pose] of poses){
 const editor=render(api,first,pose)
 const before=render(old,first,pose)
 const studio=label==='cliff'?firstStudio:render(api,null,pose,true)
 const preview=render(old,null,pose,true)
 const field=difference(editor,before),draft=difference(studio,preview,field.mask)
 console.log(label,'pixels differing from RDA-19 [centre,total], editor / Studio',field.counts,draft.counts,'shared centre',draft.common)
 assert(field.counts[0]>250&&draft.counts[0]>250&&draft.common>250,'Missing local change near '+label)
 frames.push(sha(editor.data()))
 // These four independent framebuffers have no further owners or consumers.
 for (const frame of [editor,before,studio,preview]) frame.width=frame.height=1
 globalThis.gc?.()
}
const bytes=host.save()
const reopened=nwCreateEditorHost()
reopened.open(bytes)
const second=confirm(reopened)
for(const [index,[label,pose]] of poses.entries()){
 const frame=render(api,second,pose)
 assert.equal(sha(frame.data()),frames[index],'Pixels changed after reopen at '+label)
 frame.width=frame.height=1
 globalThis.gc?.()
}
console.log('PASS native save and reopen preserved all placements and identical editor pixels at',frames.length,'sites.')
