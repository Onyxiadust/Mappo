'use strict';
// Exercise the offline Generation Studio worker exactly as emitted. Clone
// messages at the port boundary. No editor profile or network connection.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const {spawnSync}=require('node:child_process');
const {script,sha}=require('../rco01/common.cjs');
const [file]=process.argv.slice(2);
if(!global.gc){
 const child=spawnSync(process.execPath,['--expose-gc',__filename,file],{stdio:'inherit',timeout:150000});
 if(child.error)throw child.error;
 process.exit(child.status??1);
}
const body=fs.readFileSync(file);
console.log('RL-07/08/10',process.version,sha(body));
const {source}=script(body.toString());
let serial=0,reply;
globalThis.DedicatedWorkerGlobalScope=Object;
globalThis.postMessage=data=>{if(!data.stage)reply=structuredClone(data)};
vm.runInThisContext(source);
assert(reply?.ready);
function request(input,rejection){
 reply=null;
 globalThis.onmessage({data:{id:++serial,request:structuredClone(input),measure:true}});
 assert.equal(reply?.id,serial);
 const result=reply.result,error=reply.error;
 reply=null;
 if(rejection){
  assert(!result,rejection+' unexpectedly returned a scene');
  assert.equal(typeof error,'string');
  assert(error.length>0&&!/TypeError|undefined is|cannot read|call stack/i.test(error),error);
  console.log('refused',rejection,error.slice(0,150));
  return;
 }
 if(error)throw Error(error);
 assert(result);
 return result;
}
function recipe(){
 const p=structuredClone(require('../rdensity01/world.json'));
 p.width=360;p.height=300;p.regionPlan.count=6;
 return p;
}
function land(p,rejection){
 const {stage,baseVersion,regionPlan,wildBase,wild,...terrain}=p;
 return request({kind:'terrain',recipe:{...terrain,formatVersion:baseVersion},tune:{}},rejection);
}
function city(p,terrain,seed,rejection){
 return request({kind:'regional',source:terrain,recipe:p,token:1,
  tune:seed===undefined?{}:{characterSeed:seed}},rejection);
}
// A fresh terrain creates a new archive ID, world ID, timestamp and
// allocation namespace. Keep every physical record and its ordinal.
function normalized(scene){
 const world=JSON.parse(Buffer.from(scene.bytes)).project.world;
 const id=world.id,ns=world.allocation.namespaces[0].namespace;
 return sha(JSON.stringify(world).replaceAll(id,'WORLD').replaceAll(ns,'NAMESPACE'));
}
function inspect(scene,p,name){
 const {project}=JSON.parse(Buffer.from(scene.bytes)),{world}=project;
 assert.equal(project.schemaVersion,12);
 const records=new Map(world.entities.map(e=>[e.id,e]));
 assert.equal(records.size,world.entities.length);
 const owns=new Map(),paths=new Map(),roads=new Map(),rels=new Set();
 for(const r of world.relations){
  assert(!rels.has(r.id));rels.add(r.id);
  if(r.kind==='admin-owner')owns.set(r.sourceId,r.targetId);
  if(r.kind==='access-binding')paths.set(r.sourceId,r.targetId);
  if(r.kind==='connection')roads.set(r.sourceId,r.targetId);
 }
 const towns=world.entities.filter(e=>e.kind==='settlement');
 assert(towns.length>0);
 assert.equal(towns.length,scene.ownership.towns.size);
 const counts=towns.map(()=>0);
 for(const e of world.entities){
  if(e.kind!=='building'||e.payload.functionalClass!=='access-required')continue;
  let id=e.id,depth=0;
  while(owns.has(id)){assert(++depth<=owns.size,'ownership cycle');id=owns.get(id);assert(records.has(id))}
  const index=scene.ownership.towns.get(id);
  if(index)counts[index-1]++;
  const path=paths.get(e.id);
  assert.equal(records.get(path)?.kind,'accessPath');
  assert.equal(records.get(roads.get(path))?.kind,'road');
 }
 assert.deepEqual(counts,scene.summary.buildings.counts);
 assert(counts.every(n=>n>=1));
 const {plan}=scene;
 let points=0;
 function point(v,id){
  assert(Number.isFinite(v.x)&&Number.isFinite(v.y));
  assert(Math.abs(v.x)<=p.width/2+1e-6&&Math.abs(v.y)<=p.height/2+1e-6,
   name+' outside requested world '+JSON.stringify([id,v]));
  points++;
 }
 for(const a of plan.areas)for(const poly of a.polygons)for(const ring of [poly.outer,...poly.holes]){
  assert(ring.length>=3);
  for(const v of ring)point(v,a.id);
 }
 for(const road of [...plan.paths,...plan.roads])for(const v of road.points)point(v,road.id);
 for(const j of plan.junctions)point(j.position,j.id);
 assert(points>0);
 console.log(name,world.entities.length,'entities',points,'points',counts.join('/'),'homes',scene.bytes.length,'bytes',sha(scene.bytes).slice(0,16));
 return counts;
}
const max=4294967295;
function batch(){
 const p=recipe(),terrain=land(p),initial=sha(terrain.bytes);
 const first=city(p,terrain,max),digest=sha(first.bytes);
 inspect(first,p,'six settlements');
 assert.equal(first.summary.seeds.character,max);
 const settings=structuredClone(first.settlementSettings);
 first.bytes[0]^=1;
 first.settlementSettings.clear();
 const clone=city(p,terrain,max);
 assert.equal(sha(clone.bytes),digest);
 assert.deepEqual(clone.settlementSettings,settings);
 const reroll=city(p,terrain,0);
 inspect(reroll,p,'character zero');
 assert.notDeepEqual(reroll.settlementSettings,settings);
 assert.notEqual(sha(reroll.bytes),digest);
 assert.deepEqual(reroll.summary.highways,clone.summary.highways);
 assert.deepEqual(reroll.summary.regionPlan.centers.map(({x,y})=>[x,y]),clone.summary.regionPlan.centers.map(({x,y})=>[x,y]));
 for(const [key,mutate] of [
  ['negative count',r=>r.regionPlan.count=-1],
  ['density overflow',r=>r.regionPlan.density[0]=101],
  ['noninteger street seed',r=>r.regionPlan.streetSeed=1.1],
  ['negative forest cover',r=>r.wild.cover=-1]
 ]){
  const bad=structuredClone(p);mutate(bad);
  request({kind:"terrain",recipe:bad,tune:{}},key);
  city(bad,terrain,max,"regional "+key);
 }
 assert.equal(sha(terrain.bytes),initial);
 assert.equal(sha(city(p,terrain,max).bytes),digest);
 const low=structuredClone(p);low.regionPlan.density[0]=0;
 const sparse=city(low,terrain);
 assert(inspect(sparse,low,'zero density').every(n=>n===1));
 const dense=city(p,terrain);
 const full=inspect(dense,p,'full density');
 assert(full.reduce((n,k)=>n+k)>sparse.summary.buildings.counts.length);
 assert.deepEqual(full,dense.summary.parcels.eligible.map(n=>Math.max(1,n)));
 const target=[...clone.ownership.towns.keys()][1];
 for(const n of [0,100]){
  const options={...clone.settlementSettings.get(target),density:n,roads:n,commerce:n,wealth:n};
  const updated=request({kind:'settlement',source:clone,entity:target,seed:3726,preserve:true,settings:options}).city;
  const rows=inspect(updated,p,'local sliders '+n);
  if(!n)assert.equal(rows[1],1);
  for(const [k,v]of settings)if(k!==target)assert.deepEqual(updated.settlementSettings.get(k),v);
  assert.equal(sha(clone.bytes),digest);
 }
 return normalized(clone);
}
const digest=batch();
for(const [name,mutate] of [
 ['undersized',p=>p.width=239],['oversized',p=>p.height=6001],['seed overflow',p=>p.seed=max+1],
 ['fractional roughness',p=>p.roughness=.1],['invalid land form',p=>p.form='missing'],
 ['invalid water count',p=>p.water.count=-1],['invalid channel width',p=>p.water.width=0],
 ['invalid seed lock',p=>p.locked='true']
]){
 const p=recipe();mutate(p);land(p,name);
}
function extreme(name,size,form,seed,roughness,wet,cover){
 const p=recipe();p.width=size;p.height=size;p.seed=seed;p.form=form;p.roughness=roughness;
 p.intensity=roughness?'high':'low';p.water.seed=seed;p.water.density=wet;p.wild.cover=cover;
 p.regionPlan.count=1;
 const terrain=land(p);
 assert.equal(terrain.summary.seeds.terrain,seed);
 if(size===6000){
  console.log(name,'terrain only',terrain.plan.areas.length,'areas',terrain.bytes.length,'bytes');
  return;
 }
 const c=city(p,terrain,seed);inspect(c,p,name);
}
extreme('minimum dry',240,'plains',0,0,'arid',0);
extreme('rugged',480,'mountains',max,100,'moderate',100);
extreme('flooded',480,'mixed',45,55,'flooded',100);
extreme('maximum dry',6000,'plateaus',max,0,'arid',0);
function rerun(){
 const p=recipe(),t=land(p),s=city(p,t,max);
 assert.equal(normalized(s),digest);
 assert.equal(sha(city(p,t,max).bytes),sha(s.bytes));
}
for(let i=0;i<6;i++){
 rerun();global.gc();
 const {heapUsed,external,rss}=process.memoryUsage();
 console.log('regenerated',i+1,'post-GC KiB',JSON.stringify({heap:Math.round(heapUsed/1024),external:Math.round(external/1024),rss:Math.round(rss/1024)}));
}
console.log('PASS',serial,'worker requests, malformed inputs, cache isolation, deterministic replay, road access and boundaries');
