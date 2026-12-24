'use strict';
const {fs,assert,open}=require('./scene.cjs')
const path=process.env.RRS_CANDIDATE||'MappoStudio-RDA-17.html'
const {host,s,api}=open(path)
const {project,appearance}=s
const roadId=s.plan.roads[0].id
function state(value,id=roadId){
 return {...appearance,objects:[{targetId:id,settings:{roadFinish:value}}]}
}
const valid={surface:'cobbles',weathering:40}
const validate=d=>api.nwValidateCanvas(d,project)
for(const value of [null,{}, {surface:'track'}, {...valid,extra:true}, {...valid,surface:'invalid'},
 ...[-1,0.5,101,'10',null].map(weathering=>({...valid,weathering}))])assert.throws(()=>validate(state(value)))
assert.throws(()=>validate(state(valid,project.world.entities.find(e=>e.kind==='building').id)))
for(const surface of ['auto','track','gravel','cobbles','dressed','classic'])for(const weathering of [0,28,100])
 validate(state({surface,weathering}))
console.log('PASS field validation, percent endpoints, all six settings and invalid targets')
const code=fs.readFileSync(path,'utf8').split('<script>(function(){')[1].split('nwMountPreview();\n})();')[0]
const {r17Survey,r17WithFinish,nwCanvasAfterPhysical,nwCreateStructureMeter,r17Default,r17Entrances}=new Function(code+';return {r17Survey,r17WithFinish,nwCanvasAfterPhysical,nwCreateStructureMeter,r17Default,r17Entrances}')()
const applied=r17WithFinish(appearance,[roadId],valid)
assert.deepEqual(r17WithFinish(applied,[roadId],r17Default),appearance)
const copy=structuredClone(project),other=structuredClone(copy.world.entities.find(r=>r.id===roadId))
other.id=roadId.replace(/:[0-9]+$/,':95500')
copy.world.entities.push(other)
const split=nwCanvasAfterPhysical(applied,project,copy,{operation:'road-split',targetId:roadId},[{action:'create',id:other.id}],nwCreateStructureMeter())
assert.deepEqual(split.objects.map(o=>o.settings.roadFinish),[valid,valid])
assert.deepEqual(split.objects.map(o=>o.targetId),[roadId,other.id])
console.log('PASS remove default override and propagate finish in direct road-split appearance handler')
const pt=(x,y)=>({x,y}),road={id:'test',width:4,points:[pt(0,0),pt(100,0)]}
const ring=(l,r)=>[pt(l,-10),pt(r,-10),pt(r,10),pt(l,10)]
const town={kind:'settlement',polygons:[{outer:ring(10,90),holes:[ring(40,60)]}]}
const plan={areas:[town],roads:[road],paths:[{kind:'accessPath',points:[pt(7,2),pt(7,9)],width:2}]}
const q=r17Survey(plan,project).survey(road)
assert.deepEqual(q.spans,[{a:10,b:40},{a:60,b:90}]);assert.equal(q.inside(50),false)
const entrance=r17Entrances(plan)
assert(entrance(pt(7,2.2)));assert(!entrance(pt(9,2.2)))
console.log('PASS a road entering a settlement twice, hole between paved spans and entrance gap')
for(const file of ['Living-Shores-RDA-16','Hillside-Lanes','Highland-Bridges']){
 const bytes=new Uint8Array(fs.readFileSync(file+'.mappo.json'))
 host.open(bytes)
 const before=host.view().document,geometry=before.project.world
 const anchor=host.view().plan.roads[0]?.points[0]??{x:0,y:0}
 function paint(){
  const scene=api.nwPngScene(host.view()),c=require('@napi-rs/canvas').createCanvas(520,380)
  c.ownerDocument=document
  api.nwRenderPresentation(c.getContext('2d'),api.nwComposePresentation(scene,{width:520,height:380,camera:{...anchor,zoom:7}}))
  return c.data()
 }
 const old=paint()
 host.open(host.save())
 const later=host.view().document
 const ordered=o=>[...o].sort((a,b)=>a.id.localeCompare(b.id))
 for(const k of ['entities','relations'])assert(!!require('node:util').isDeepStrictEqual(ordered(later.project.world[k]),ordered(geometry[k])),file+' '+k)
 assert(!!require('node:util').isDeepStrictEqual(later.canvas,before.canvas),file+' appearance')
 assert(old.equals(paint()),file+' editor pixels')
 console.log('PASS',file,host.view().plan.roads.length,'roads, geometry, saved settings and reopened pixels')
}
