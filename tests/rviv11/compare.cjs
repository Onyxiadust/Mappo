'use strict';
const {api,load,request,drain,doc,sha,assert}=require('./common.cjs');
const a=api(process.argv[2],'A'),b=api(process.argv[3],'B');
const settings=density=>({density,roads:50,commerce:50,wealth:50,farms:50,limit:0,type:'auto',name:'Heights'});
const run=(e,req)=>drain(e.nwLocalStudioSteps(structuredClone(req))).result;
const same=(req,label)=>{
 const before=sha(req.source.bytes);
 const left=run(a,req),right=run(b,req);
 assert.equal(sha(left.city.bytes),sha(right.city.bytes),label);
 assert.deepStrictEqual(right,left,label);
 assert.equal(sha(req.source.bytes),before);
 const {city}=right,world=doc(city).project.world;
 const w=doc(req.source).project.world;
 b.nwCheckWorldBox(world,city.recipe);
 const m=b.nwCreateStructureMeter(),homes=b.nwSettlementHomes(world,m);
 assert.equal(homes.size,req.source.ownership.towns.size);
 for(const [id,count] of homes)assert(count>0,id);
 const by=new Map(world.entities.map(e=>[e.id,e]));
 const access=new Map(world.relations.filter(x=>x.kind==='access-binding').map(x=>[x.sourceId,x.targetId]));
 let aux=0,principals=0,neighbors=0,roads=0;
 for(const e of world.entities)if(e.kind==='building'){
  if(e.payload.functionalClass==='access-required'){principals++;assert.equal(by.get(access.get(e.id))?.kind,'accessPath')}
  else{aux++;assert(!access.has(e.id))}
 }
 const local=new Set(req.source.summary.towns.roads);
 for(const e of w.entities){
  const other=req.source.ownership.members.get(e.id);
  if(other&&other!==req.entity){neighbors++;assert.deepEqual(by.get(e.id),e)}
  if(e.kind==='settlement')assert.deepEqual(by.get(e.id),e);
  if(e.kind==='road'&&(!local.has(e.id)||req.source.roadSettings?.has(e.id)||right.densityOnly)){
   roads++;assert.deepEqual(by.get(e.id),e);
  }
 }
 assert(roads&&neighbors);
 const h=b.nwCreateEditorHost();h.open(city.bytes,{studioDraft:true});
 assert.deepEqual(h.view().document.project.world,world);
 console.log(JSON.stringify({label,hash:sha(city.bytes),counts:[...homes.values()],roads,neighbors,principals,aux,parcels:world.entities.filter(e=>e.kind==='parcel').length,trees:city.wilderness?.instances.length}));
 return right;
};
for(const name of ['hill','dense','world'])same(request(load(name),1,42),name);
const source=load('world'),town=source.summary.regionPlan.centers[0],street=source.summary.towns.roads[0];
const base=source.plan.roads.find(x=>x.id===street);
source.roadSettings=new Map([[street,{base,values:b.nwRoadDefaults(base)}]]);
Object.assign(source.recipe.regionPlan,{locked:true,pin:[town.x,town.y]});
const d=doc(source);
d.project.world.policies.locks.push({targetId:street,aspect:'geometry'});
source.bytes=new TextEncoder().encode(JSON.stringify(d));
const locked=same(request(source,1,73,settings(100)),'locked street and pinned center');
assert.deepEqual(doc(locked.city).project.world.policies,d.project.world.policies);
assert.deepEqual(locked.city.recipe.regionPlan.pin,[town.x,town.y]);
const low=same(request(load('hill'),1,73,settings(0)),'zero rebuild');
assert.equal(low.homes,1);
const restored=same(request(low.city,1,73,settings(100),true),'restore reserve');
assert(restored.densityOnly&&restored.homes>1);
const minimal=same(request(restored.city,1,73,settings(0),true),'zero preserve');
assert(minimal.densityOnly&&minimal.homes===1);
for(const change of [{entity:'missing'},{settings:settings(101)}]){
 const req={...request(load('hill'),1,42),...change},before=structuredClone(req);
 for(const e of [a,b]){
  assert.throws(()=>drain(e.nwLocalStudioSteps(req)),/Choose a populated settlement|Invalid settlement setting/);
  assert.deepEqual(req,before);
 }
}
console.log('PASS full results, access, owners, locks, outlines, neighbors, bounds, rejection and recovery');
