'use strict';
const {script,sha}=require('../rco01/common.cjs'),fs=require('node:fs'),assert=require('node:assert/strict');
const [file,mode='sample']=process.argv.slice(2);
const body=fs.readFileSync(file);
assert.equal(sha(body),(mode==="before"?require("../rex14/reference.json"):require("./reference.json")).sha256);
const {source}=script(body.toString());
let reply,seq=0;
globalThis.DedicatedWorkerGlobalScope=Object;
globalThis.postMessage=data=>{if(data.stage){if(process.env.PROGRESS)console.log(data.stage);return}reply=structuredClone(data)};
require('node:vm').runInThisContext(source);
assert(reply?.ready);
function run(request){
 reply=null;globalThis.onmessage({data:{id:++seq,request}});
 if(reply?.error)throw Error(reply.error);
 return reply.result;
}
function terrain(p){
 const {stage,baseVersion,regionPlan,wildBase,wild,...recipe}=p;
 return run({kind:'terrain',recipe:{...recipe,formatVersion:baseVersion},tune:{}});
}
function region(p,source,token=1){
 return run({kind:'regional',recipe:p,source,token,tune:{}});
}
const decode=city=>JSON.parse(new TextDecoder().decode(city.bytes)).project.world;
function verify(city){
 const world=decode(city),entities=new Map(world.entities.map(e=>[e.id,e])),owners=new Map(),access=new Map(),connections=new Map();
 for(const r of world.relations){
  if(r.kind==='admin-owner')owners.set(r.sourceId,r.targetId);
  if(r.kind==='access-binding')access.set(r.sourceId,r.targetId);
  if(r.kind==='connection')connections.set(r.sourceId,r.targetId);
 }
 const counts=city.summary.regionPlan.centers.map(()=>0);
 for(const e of world.entities){
  if(e.kind!=='building'||e.payload.functionalClass!=='access-required')continue;
  let id=e.id;
  while(owners.has(id))id=owners.get(id);
  const index=city.ownership.towns.get(id);
  if(index)counts[index-1]++;
  const path=access.get(e.id);
  assert.equal(entities.get(path)?.kind,'accessPath');
  assert.equal(entities.get(connections.get(path))?.kind,'road');
 }
 assert.deepEqual(counts,city.summary.buildings.counts);
 assert(counts.every(n=>n>0));
 return counts;
}
const p=structuredClone(require('../rdensity01/world.json'));
p.width=360;p.height=300;p.regionPlan.count=6;
const land=terrain(p);
function build(seed){
 const city=run({kind:'regional',recipe:p,source:land,token:1,tune:seed===undefined?{}:{characterSeed:seed}});
 const counts=verify(city);
 if(seed===undefined){
  assert(!city.settlementSettings);
  return city;
 }
 const table=[...city.settlementSettings.values()].map(({density,roads,commerce,wealth})=>[density,roads,commerce,wealth]);
 assert.equal(table.length,6);
 for(let i=0;i<table.length;i++){
  const row=table[i],capacity=city.summary.parcels.eligible[i];
  assert(row.every(n=>Number.isInteger(n)&&n>=0&&n<=100));
  assert.equal(counts[i],Math.max(1,Math.round(capacity*row[0]/100)));
 }
 for(let i=0;i<4;i++)assert(new Set(table.map(r=>r[i])).size>1);
 assert.equal(city.summary.seeds.character,seed);
 assert(city.characterReport.sites>0);
 console.log(seed,JSON.stringify(table),'homes',counts,'roads',city.plan.roads.length,'shops',city.characterReport.shops);
 return city;
}
const legacy=build(),a=build(123),b=build(0),replay=build(123);
assert.deepEqual(a.settlementSettings,replay.settlementSettings);
assert.equal(sha(a.bytes),sha(replay.bytes));
assert.notDeepEqual(a.settlementSettings,b.settlementSettings);
assert.notEqual(a.plan.roads.length,b.plan.roads.length);
assert.notEqual(a.characterReport.shops,b.characterReport.shops);
const positions=c=>c.summary.regionPlan.centers.map(({x,y})=>[x,y]);
assert.deepEqual(positions(a),positions(b));
assert.deepEqual(positions(a),positions(legacy));
assert.deepEqual(a.summary.highways,b.summary.highways);
const first=sha(a.bytes);
const town=[...a.ownership.towns.keys()][3],before=a.settlementSettings.get(town);
const edit=(source,settings)=>run({kind:'settlement',source,entity:town,seed:3726,preserve:true,settings}).city;
const one=edit(a,{...before,density:0});
assert.equal(verify(one)[3],1);
const restored=edit(one,before);
assert.deepEqual(verify(restored),verify(a));
for(const [id,value] of a.settlementSettings)if(id!==town)assert.deepEqual(one.settlementSettings.get(id),value);
assert.equal(sha(a.bytes),first);
assert.equal(sha(build().bytes),sha(legacy.bytes));
console.log('PASS independent seed changes, exact draft replay, access, occupancy, manual overrides, legacy defaults');
