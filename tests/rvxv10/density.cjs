'use strict';
const {script,sha}=require('../rco01/common.cjs'),fs=require('node:fs'),assert=require('node:assert/strict');
const [file,mode='sample']=process.argv.slice(2);
const body=fs.readFileSync(file);
assert.equal(sha(body),require(mode==='baseline'?'../rcountry01/reference.json':'./reference.json').sha256);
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
function streets(city){
 return decode(city).entities.filter(e=>e.kind==='road'||e.kind==='junction');
}
function sites(city){
 return decode(city).entities.filter(e=>e.kind==='building'&&e.payload.functionalClass==='access-required')
  .map(e=>JSON.stringify(e.geometry)).sort();
}
function connected(city){
 const extra=new Set();
 for(const row of city.summary.local.rows)if(row.town){
  const group=city.streetGroups.get(row.center)??[];
  assert.equal(group.length,row.roads);
  for(const id of group)extra.add(id);
 }
 assert(extra.size>0);
 const roads=streets(city).filter(e=>e.kind==='road');
 const nodes=new Set(),pending=[];
 for(const {id,payload:{startId:a,endId:b}} of roads){
  if(extra.has(id))pending.push([a,b]);
  else{nodes.add(a);nodes.add(b)}
 }
 assert.equal(pending.length,extra.size);
 while(pending.length){
  const i=pending.findIndex(([a,b])=>nodes.has(a)||nodes.has(b));
  assert(i>=0,'detached secondary street');
  const [[a,b]]=pending.splice(i,1);nodes.add(a);nodes.add(b);
 }
 console.log('PASS connected secondary streets',extra.size);
}
function exercise(p,base,city){
 const full=verify(city);
 for(const level of [0,50,100]){
  const recipe={...p,regionPlan:{...p.regionPlan,density:{0:level}}};
  const result=region(recipe,base);
  const totals=verify(result);
  assert.deepEqual(streets(result),streets(city));
  assert.deepEqual(totals,full.map(n=>Math.max(1,Math.round(n*level/100))));
  console.log('PASS world occupancy',level,totals);
 }
 const entity=Array.from(city.ownership.towns).find(([,i])=>i===1)[0];
 function edit(source,density,limit=0,preserve=true){
  const settings={density,limit,roads:50,commerce:50,farms:50,wealth:50,type:'auto',name:''};
  return run({kind:'settlement',source,entity,seed:3726,preserve,settings});
 }
 let current=city;
 for(const [level,limit] of [[50,0],[100,8],[0,0],[100,0]]){
  const r=edit(current,level,limit);
  assert(r.densityOnly);current=r.city;
  const totals=verify(current);
  assert.deepEqual(streets(current),streets(city));
  assert.deepEqual(totals,[limit||Math.max(1,Math.round(full[0]*level/100)),...full.slice(1)]);
  console.log('PASS settlement occupancy',level,limit,totals);
 }
 assert.deepEqual(sites(current),sites(city));
 console.log('PASS restored home footprints');
 const regen=edit(current,100,0,false),rebuilt=regen.city;console.log('New streets',regen.streets);
 const totals=verify(rebuilt);
 assert.deepEqual(totals.slice(1),full.slice(1));
 assert(totals[0]>109&&regen.streets>0);
 console.log('PASS explicit local regeneration',totals);
}
const presets=[{}, {seed:139871,plan:214853,count:2},{seed:5772,plan:9971,count:3}];
for(const [i,edits] of presets.entries()){
 if(process.env.ONLY&&String(i)!==process.env.ONLY)continue;
 const p=structuredClone(require('../rdensity01/world.json'));
 if(i){p.seed=edits.seed;p.regionPlan.seed=edits.plan;p.regionPlan.count=edits.count;}
 const start=Date.now();
 const base=terrain(p),city=region(p,base,i+1);
 const s=city.summary;verify(city);
 const world=JSON.parse(new TextDecoder().decode(city.bytes)).project.world;
 console.log('World',i,JSON.stringify({homes:s.buildings.counts,settlementLots:s.parcels.counts,roads:s.local.rows.map(r=>r.roads),length:Math.round(s.local.length),scale:s.local.scale,cores:s.towns.cores.map(c=>[c.center,c.requested,c.target,c.homes]),entities:world.entities.length,ms:Date.now()-start}));
 if(mode==='full'){
  assert(s.buildings.counts.reduce((a,b)=>a+b,0)>[198,143,245][i]);
  connected(city);
  if(i===0)exercise(p,base,city);
 }
}
