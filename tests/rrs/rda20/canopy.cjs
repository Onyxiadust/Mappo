// Run at the archive root. Optional arguments are native project paths.
'use strict'
const fs=require('node:fs'),assert=require('node:assert/strict')
const {createCanvas,Path2D,DOMMatrix,ImageData,Canvas}=require('@napi-rs/canvas')
Object.assign(globalThis,{Path2D,DOMMatrix,ImageData,OffscreenCanvas:Canvas,document:{createElement:()=>createCanvas(1,1)}})
const base='MappoStudio-RDA-19.html'
const load=s=>new Function(s.split('<script>(function(){')[1].split('nwMountPreview();\n})();')[0]+
';return {nwCreateEditorHost,nwPngScene,nwPngBounds,nwEvaluateScatter,nwScatterPresentation,nwWoodSets,nwWoodland,nwScatterDisplay,nwScatterPick,nwCreateStructureMeter,nwDrawScatterInstances,nwForestRims,nwDrawStudioScene,yardModel,nwRenderPresentation,nwComposePresentation,coverage:n=>countryCoverage=n,taper:typeof r20CrownSurvey==="function"?r20CrownSurvey:null,radius:typeof r20CrownRadius==="function"?r20CrownRadius:null}')()
const api=load(fs.readFileSync(process.env.RRS_CANDIDATE||'MappoStudio-RDA-20.html','utf8'))
const old=load(fs.readFileSync(base,'utf8'))
const tree=(x,y,k='oak')=>Object.freeze({x,y,sourceKey:'wood',id:'wood:'+x+':'+y,radius:2,scale:1,rotationDegrees:34,priority:2**31,appearance:{kind:'builtin',key:k}})
const measure=(project,trees,amount=100)=>{
 const woods={plots:new Map([['plot',{trees}]])}
 api.taper(woods,project)
 const w=woods.weights
 api.taper(woods,project)
 assert.strictEqual(woods.weights,w)
 const display=api.nwScatterDisplay(project,api.nwCreateStructureMeter(),amount)
 return trees.map(t=>display(t).radius)
}
const nodes=(id,x,y)=>({id,kind:'junction',geometry:{position:{x,y}}})
const road=(startId,endId)=>({id:startId+'-'+endId,kind:'road',payload:{startId,endId,width:6},geometry:{interior:[]}})
const records=[nodes(1,-50,0),nodes(2,0,0),nodes(3,50,0),nodes(4,0,40),road(1,2),road(2,3)]
const world=(...entities)=>({world:{entities}})
const lane=world(...records),fork=world(...records,road(2,4))
const trees=[tree(0,-6),tree(0,-10),tree(0,-15),tree(0,-22),tree(0,-40)]
const single=measure(lane,trees),branch=measure(fork,trees)
assert(branch[0]<single[0]&&branch[1]<single[1]&&branch[2]<single[2]&&branch[3]<single[3])
for(let n=1;n<branch.length;n++)assert(branch[n]>branch[n-1])
assert.equal(branch.at(-1),2)
const edge=measure(lane,[tree(0,-22.2),tree(0,-31.1)],75)
assert(edge[0]>1.8&&edge[0]<1.96&&edge[1]===2)
console.log('PASS rural road 17.2 m gap, radius fraction at 75% coverage',edge[0]/2)
assert.deepEqual(measure(world(...records.slice(0,4),road(1,3)),trees),single)
assert.deepEqual(measure(fork,trees,0),trees.map(t=>t.radius))
const half=measure(fork,trees,50)
for(let i=0;i<trees.length;i++)assert(Math.abs(half[i]-(trees[i].radius+branch[i])*.5)<1e-9)
const t=trees[1],p={x:t.x+branch[1]+.05,y:t.y}
assert.equal(api.nwScatterPick(trees,fork,t.sourceKey,p,100),null)
assert.equal(api.nwScatterPick(trees,fork,t.sourceKey,p,0),t)
assert.equal(api.nwScatterPick(trees,fork,t.sourceKey,t,100),t)
const render=(tree,amount)=>{
 const c=createCanvas(122,118);c.ownerDocument=document
 const view={camera:{x:tree.x,y:tree.y,zoom:19},width:c.width,height:c.height}
 api.nwDrawScatterInstances(c.getContext('2d'),[tree],fork,view,amount)
 return Buffer.from(c.data())
}
assert(!render(t,0).equals(render(t,100)))
const planted={...t}
assert(render(planted,0).equals(render(planted,100)))
assert(render(planted,100).equals(render(t,0)))
assert.equal(api.radius(t,lane,100),single[1])
console.log('PASS sightlines at forks, unsplit and split lane equality, full / half / off, project edit, painted and picked radii, manual tree untouched')
const square={outer:[{x:-10,y:0},{x:10,y:0},{x:10,y:10},{x:-10,y:10}],holes:[]}
for(const kind of ['waterBody','building','terrainBand','accessPath']){
 const geometry=kind==='accessPath'?{points:square.outer}:kind==='building'?{kind:'localArea',polygons:[square],transform:{x:0,y:0,z:0,rotation:Math.PI}}:{kind:'area',polygons:[square]}
 const a=world({kind,id:'test',geometry,payload:{width:1}})
 const line=measure(a,[tree(0,kind==='building'?3:-3),tree(0,-34)])
 assert(line[0]<2&&line[1]===2)
 if(kind==='terrainBand'){
  const fringe=measure(a,[tree(0,-14.5),tree(0,-24.1)],75)
  assert(fringe[0]>1.79&&fringe[0]<1.93&&fringe[1]===2)
  console.log('PASS cliff 12.5 m gap, radius fraction at 75% coverage',fringe[0]/2)
 }
}
console.log('PASS cliff, bank, path and rotated building')
const fixtures=process.argv.length>2?process.argv.slice(2):['Fernford-RDA-20.mappo.json','Wildmere-RDA-20.mappo.json']
let count=0
for(const name of fixtures){
 const bytes=new Uint8Array(fs.readFileSync(name))
 const host=api.nwCreateEditorHost();host.open(bytes)
 const s=api.nwPngScene(host.view())
 const rows=api.nwScatterPresentation(s.scatter,s.project,s.palette).instances
 const ref=old.nwScatterPresentation(s.scatter,s.project,s.palette).instances
 assert.deepEqual(rows,ref)
 assert.deepEqual(api.nwPngBounds(s),old.nwPngBounds(s))
 const items=api.yardModel(s.plan,s.project,s.scatter,rows,s.appearance).items
 const previous=old.yardModel(s.plan,s.project,s.scatter,ref,s.appearance).items
 if(process.env.RRS_CANDIDATE && name==='Wildmere-RDA-20.mappo.json'){
  // RRS-04 appends dry-bank companions. Compare every existing object
  // unchanged, then check the independent indices and kinds of all additions.
  assert.deepEqual(items.slice(0,previous.length),previous)
  const added=items.slice(previous.length)
  assert.equal(added.length,3)
  for(const [i,item] of added.entries()){
   assert.equal(item.r.kind,'scree')
   assert.equal(item.parcelId,'independent:0')
   assert.equal(item.index,4293+i)
  }
  console.log('PASS Wildmere',previous.length,'unchanged objects plus',added.length,'new rock groups')
 }else assert.deepEqual(items,previous)
 const woods=api.nwWoodSets.get(rows)
 assert(woods?.plots?.size)
 const clear=api.nwForestRims(s.plan.areas,api.nwCreateStructureMeter())
 const crowns=[...woods.plots.values()].flatMap(x=>x.trees)
 const reduced=crowns.filter(t=>api.radius(t,s.project,75)<t.radius)
 for(const t of crowns){
  assert.equal(api.radius(t,s.project,0),t.radius)
  const r=api.radius(t,s.project,100)
  assert(r>0&&r<=t.radius&&clear(t,r))
 }
 const others=rows.filter(t=>!crowns.includes(t))
 for(const t of others)assert.equal(api.radius(t,s.project,100),t.radius)
 if(reduced.length){
  const hit=reduced[0]
  const view={camera:{x:hit.x,y:hit.y,zoom:14},width:320,height:250}
  const image=(app,amount,groundDetail)=>{
   const c=createCanvas(view.width,view.height);c.ownerDocument=document
   app.coverage(amount)
   app.nwRenderPresentation(c.getContext('2d'),app.nwComposePresentation(s,{...view,groundDetail}))
   return Buffer.from(c.data())
  }
  assert(image(old,0,true).equals(image(api,0,true)))
  assert(image(old,75,false).equals(image(api,75,false)))
  assert(!image(old,75,true).equals(image(api,75,true)))
 }
 console.log('PASS',name,reduced.length,'of',crowns.length,'grove instances tapered,',others.length,'other scatter sprites unchanged, all cliff gaps, positions and decoration records preserved')
 count+=reduced.length
}
assert(count>0)
