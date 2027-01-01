// Differential checks against the previous offline editor. Test-only access
// to private validation scopes comes from the pinned script in each file.
'use strict';
const assert=require('node:assert/strict');
const {opened}=require('../rco01/common.cjs'),{select}=require('../rco06/rv4-select.cjs');
function load(path,pin){
 const src=opened(path);assert.equal(src.sha256,pin);
 const {prefix,suffix}=select(src).cuts;
 return Function(prefix+'return {nwBeginInfrastructureStructure,nwPhysicalEditMeter,nwValidateGeometry,nwTerrainModel,observeAcceleration,nwCreateGeometryIndexContext};'+suffix)();
}
const before=load(process.argv[2],require('../rviv15f/reference.json').sha256);
const after=load(process.argv[3],require('./reference.json').sha256);
function freeze(o){
 if(o&&typeof o==='object'&&!Object.isFrozen(o)){
  for(const v of Object.values(o))freeze(v);
  Object.freeze(o);
 }
 return o;
}
const base=freeze(require('../rrs/fixtures/Fernford-RDA-20.mappo.json').project);
const es=base.world.entities,buildings=es.filter(e=>e.kind==='building');
const [a,b]=buildings,request={operation:'building-label',targetId:a.id};
const change=(entities,extra={})=>freeze({...base,world:{...base.world,entities,...extra}});
const replace=(e,patch)=>change(es.map(v=>v===e?{...v,...patch}:v));
const renamed=text=>replace(a,{payload:{...a.payload,label:text}});
const ordinary=renamed('Pine 1'),next=renamed('Pine 2');
function run(api,project,{limit=16000000,apply=false,qualified=true,intent=request,telemetry=false,index=null,root=base}={}){
 const m=api.nwPhysicalEditMeter(limit),close=api.nwBeginInfrastructureStructure(m,apply);
 try{
  api.nwTerrainModel.landMeter(m,qualified,intent,root);
  const {rows,value}=api.observeAcceleration(()=>api.nwValidateGeometry(project,m,{broadPhase:'adaptive',indexContext:index,pairTelemetry:telemetry}));
  const pairs=rows.filter(r=>r.kind==='road-building-pair'||r.kind==='building-pair').reduce((n,r)=>n+r.calls,0);
  return {record:{value,work:m.snapshot()},pairs};
 }catch(e){
  assert(e.diagnostic,e.stack);
  return {record:{error:e.diagnostic,message:e.message,work:m.snapshot()}};
 }finally{close()}
}
let checks=0;
function compare(input,opts={}){
 const ref=run(before,input,opts),actual=run(after,input,opts);
 assert.deepEqual(actual.record,ref.record);checks++;
 return {...actual,normal:ref.pairs};
}
const cold=compare(ordinary),warm=compare(next);
assert(cold.record.value&&cold.pairs===cold.normal&&cold.normal>0);
// Both releases already have 15E spatial reuse in the candidate scopes.
// Compare warm against cold within each release and require exact parity.
assert.equal(warm.pairs,warm.normal);
assert(warm.pairs<cold.pairs && warm.normal<cold.normal);
for(const apply of [false,true]){
 if(apply){
  const first=compare(ordinary,{apply});assert.equal(first.normal,first.pairs);
  const second=compare(next,{apply});
  assert.equal(second.pairs,second.normal);
  assert(second.pairs<first.pairs && second.normal<first.normal);
  const original=compare(base,{apply});assert.equal(original.normal,original.pairs);
 }
 const end=compare(ordinary,{apply}).record.work.spent;
 for(const limit of new Set([1,2,3,4,8,12,20,100,200,500,1000,1500,2000,3000,
   ...Array.from({length:47},(_,i)=>Math.floor((i+1)*end/48)),end-2,end-1,end,end+1])){
  const record=compare(next,{apply,limit}).record;
  if(limit<end)assert.equal(record.error.code,'RESOURCE_EXHAUSTED');
  else assert(record.value);
 }
}
for(const opts of [{qualified:false},{intent:{operation:'building-height',targetId:a.id}},{telemetry:true},{intent:{...request,targetId:b.id}}]){
 const r=compare(next,opts);assert.equal(r.pairs,r.normal);assert(r.normal>0);
}
const parcel=es.find(e=>e.kind==='parcel');
for(const input of [
 change([...es].reverse()),change(es,{relations:[...base.world.relations]}),
 replace(parcel,{geometry:structuredClone(parcel.geometry)}),
 replace(a,{geometry:structuredClone(a.geometry)}),
 replace(a,{payload:{...a.payload,height:a.payload.height+1}}),
 structuredClone(base)
]){
 compare(ordinary);
 const r=compare(freeze(input));assert(r.record.value);assert.equal(r.pairs,r.normal);assert(r.normal>0);
}
const invalid=structuredClone(base.world.relations);
invalid[0].targetId='e:'+'e'.repeat(32)+':1';
const allocation=structuredClone(base.world.allocation);allocation.namespaces[0].highWater=0;
for(const input of [
 replace(a,{geometry:b.geometry}),replace(b,{geometry:a.geometry}),
 replace(a,{payload:{...a.payload,label:'\n'}}),change([...es,a]),
 change(es,{relations:invalid}),change(es,{allocation})
]){
 compare(ordinary);
 const r=compare(input);assert(r.record.error);
 const recovered=compare(next);assert(recovered.record.value);
}
// Updating one or more grid buckets changes metered sort order. Exercise
// the same retained index through a shifted city and a return to its origin.
const city=freeze(require('../rrs/fixtures/Westmarch-RV5-06.mappo.json').project);
const subject=city.world.entities.find(e=>e.kind==='building');
const opts={root:city,intent:{...request,targetId:subject.id}};
const shift=freeze({...city,world:{...city.world,entities:city.world.entities.map(e=>e===subject?
 {...e,geometry:{...e.geometry,transform:{...e.geometry.transform,x:e.geometry.transform.x+5000}}}:e)}});
const contexts=[before,after].map(api=>api.nwCreateGeometryIndexContext());
for(const project of [city,city,shift,city,city]){
 const [ref,test]=[before,after].map((api,i)=>run(api,project,{...opts,index:contexts[i]}));
 assert.deepEqual(test.record,ref.record);checks++;
 if(project===city)assert(test.record.value);
 console.log(JSON.stringify({grid:test.record.value?.indexLifecycle,error:test.record.error?.code,pairs:test.pairs,prior:ref.pairs}));
}
console.log('PASS',checks,'incremental comparisons, exact charges, role isolation, invalidation and recovery');
