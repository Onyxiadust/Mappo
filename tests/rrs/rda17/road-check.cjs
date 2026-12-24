// Uses real Studio/editor decoration survey. Run at the archive root.
const {open,assert}=require('./scene.cjs')
const {s,rows,host,get,api}=open(process.argv[2]||'MappoStudio-RDA-17.html')
const {yardModel,freeYard,nwScatterPresentation,roadsideStops,lifeSizes}=api
const instances=nwScatterPresentation(s.scatter,s.project,s.palette).instances
function survey(plan,project=s.project,appearance=s.appearance,obstacles=instances){
 return yardModel(plan,project,s.scatter,obstacles,appearance).lots.get(freeYard).rows
}
const tags=['forksign','tuft','wildflowers','pebbles']
const types=new Set(tags)
for(const k of tags)assert(rows.some(r=>r.kind===k),k)
api.validateDecorations(rows)
assert.deepEqual(api.nwValidateCanvas({...s.appearance,decorations:rows,landscapeEdited:true},s.project).state.decorations,rows)
assert.equal(rows.filter(r=>r.kind==='forksign').length,1)
const rest=roadsideStops(rows)
assert(rest.length>0)
const water=rows.find(r=>r.kind==='trough'&&r.variant===1),i=rows.indexOf(water)
assert.deepEqual(rows.slice(i,i+5).map(r=>r.kind),['trough','hitch','bench','grainbag','crate'])
const omit=rows.filter((r,n)=>n!==i)
assert.equal(roadsideStops(omit).length,rest.length-1)
assert.deepEqual(survey(s.plan,s.project,{...s.appearance,decorationDensity:0}),[])
const few=survey(s.plan,s.project,{...s.appearance,decorationDensity:30})
assert(few.length>0&&few.length<rows.length)
assert.deepEqual(survey(s.plan,s.project,{...s.appearance,landscapeEdited:true,decorations:omit}),omit)
assert.deepEqual(survey(s.plan,s.project,{...s.appearance,landscapeEdited:true,decorations:[]}),[])
assert.deepEqual(survey(s.plan),rows)
console.log('PASS tags, rest components, independent edits, deletion, validation and 0% / 30% / 100% density',0,few.length,rows.length)
const sortedPlan={...s.plan,roads:[...s.plan.roads].reverse()}
const reversed={...s.project,world:{...s.project.world,entities:[...s.project.world.entities].reverse()}}
assert.deepEqual(survey(sortedPlan,reversed),rows)
host.open(host.save())
assert.deepEqual(get().lots.get(freeYard).rows,rows)
console.log('PASS order reversal, native save/reopen, exact identities, positions and styles')
const dist=(p,a,b)=>{
 const u=b.x-a.x,v=b.y-a.y
 const t=Math.max(0,Math.min(1,((p.x-a.x)*u+(p.y-a.y)*v)/(u*u+v*v||1)))
 return Math.hypot(a.x+t*u-p.x,a.y+t*v-p.y)
}
const chain=(p,ps)=>Math.min(...ps.slice(1).map((b,j)=>dist(p,ps[j],b)))
const fresh=[...rows.filter(r=>types.has(r.kind)),...rows.slice(i,i+5)]
for(const obj of fresh){
 const radius=Math.hypot(...lifeSizes[obj.kind])*obj.scale/2
 for(const e of [...s.plan.roads,...s.plan.paths]){
  assert(chain(obj,e.points)>radius+e.width/2,obj.kind+' intrudes on a road, deck or entrance')
 }
 for(const e of s.plan.areas.filter(a=>['parcel','building','waterBody','terrainBand'].includes(a.kind))){
  for(const p of e.polygons)for(const ring of [p.outer,...p.holes])
   assert(chain(obj,[...ring,ring[0]])>radius,obj.kind+' crosses a parcel, building, water or cliff edge')
 }
 for(const tree of instances)if(tree.radius)assert(Math.hypot(tree.x-obj.x,tree.y-obj.y)>tree.radius+radius,obj.kind+' touches a tree')
}
console.log('PASS independent swept-geometry check for',fresh.length,'new objects and rest components')
const X=(x,y)=>({x,y}),id=i=>'e:test:'+i
const roads=[X(0,-93),X(-60,60),X(60,60)].map((p,i)=>({id:id(i+5),points:[X(0,0),p],width:4}))
const p={areas:[],roads,paths:[],junctions:[],bounds:{minX:-120,minY:-120,maxX:120,maxY:120}}
const entities=roads.map((r,i)=>({kind:'road',id:r.id,payload:{startId:id(1),endId:id(i+2)}}))
const world={world:{id:'w:123abcdef',entities}}
const sample=(patch={},project=world)=>survey({...p,...patch},project,s.appearance,[])
const rural=sample()
const sign=rural.find(r=>r.kind==='forksign')
assert(sign&&sign.x<1e-7&&sign.y>5&&sign.forkAngle===90&&Math.abs(sign.turn)<1e-8)
assert(!sample({roads:roads.slice(0,2)}).some(r=>r.kind==='forksign'))
assert(!sample({roads:[{...roads[0],incline:'ramp'},...roads.slice(1)]}).some(r=>r.kind==='forksign'))
assert(!sample({roads:[{...roads[0],footpath:true},...roads.slice(1)]}).some(r=>r.kind==='forksign'))
const protectedNode={world:{...world.world,policies:{locks:[{targetId:id(1)}]}}}
assert(!sample({},protectedNode).some(r=>r.kind==='forksign'))
const shaped=sample({roads:roads.map(r=>({...r,points:[r.points[0],X(r.points[1].x/2,r.points[1].y/2),r.points[1]]}))})
assert.deepEqual(shaped.map(o=>o.kind),rural.map(o=>o.kind))
assert(rural.every((o,i)=>Math.hypot(o.x-shaped[i].x,o.y-shaped[i].y)<1e-8))
console.log('PASS real fork angle, two-arm bend exclusion, grades, footpaths, locks, insertion of collinear vertices')
const places=new Set([...tags,'trough'])
const poly=[X(-110,-110),X(110,-110),X(110,110),X(-110,110)]
for(const kind of ['parcel','building','waterBody','settlement']){
 const area={id:id(30),kind,waterKind:'lake',polygons:[{outer:poly,holes:[]}]}
 const rows=sample({areas:[area]})
 assert(!rows.some(r=>types.has(r.kind)||r.kind==='trough'&&r.variant===1),kind)
}
const stop=roadsideStops(rural)[0]
assert(stop)
for(const kind of ['accessPath','bridgeSpan']){
 const obstacle={id:id(22),kind,width:4,points:[X(stop.x-8,stop.y),X(stop.x+8,stop.y)]}
 const result=sample({paths:[obstacle]})
 for(const r of result.filter(r=>places.has(r.kind)))assert(chain(r,obstacle.points)>obstacle.width/2+Math.hypot(...lifeSizes[r.kind])*r.scale/2)
 assert(!roadsideStops(result).some(p=>Math.hypot(p.x-stop.x,p.y-stop.y)<.01))
}
console.log('PASS town, parcel, house, water, entrance and bridge exclusion')
