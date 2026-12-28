'use strict';
const {script,sha}=require('../rco01/common.cjs'),fs=require('node:fs'),assert=require('node:assert/strict');
const [file]=process.argv.slice(2);
const body=fs.readFileSync(file);
assert.equal(sha(body),require("./reference.json").sha256);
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
const large=process.argv[3]==='large';
if(!large){p.width=360;p.height=300;p.regionPlan.count=6;}
const land=terrain(p);
function check(city){
 verify(city);
 const d=JSON.parse(new TextDecoder().decode(city.bytes));
 assert(d.requiredDomains.includes('mappo.property-tags/1'));
 const tags=new Map();
 for(const e of d.project.world.entities){
  if(!['building','parcel'].includes(e.kind)){assert(!e.payload.tags);continue}
  const list=e.payload.tags;
  assert(list?.length>1,e.id);
  assert.equal(new Set(list).size,list.length);
  assert(!list.includes('modest')||!list.includes('wealthy'));
  if(e.kind==='building')assert.notEqual(list[0],'vacant');
  tags.set(e.id,list);
 }
 assert(tags.size);
 return tags;
}
if(large){
 const full=run({kind:'regional',recipe:p,source:land,token:1,tune:{characterSeed:4294967295}});
 console.log('Large draft',p.width,p.height,verify(full),'properties',check(full).size,full.characterReport);
 process.exit(0);
}
const generate=(recipe,token)=>run({kind:'regional',recipe,source:land,token,tune:{characterSeed:123}});
const a=generate(p,1),tags=check(a),held=sha(a.bytes);
const hidden=structuredClone(p);
hidden.regionPlan.architecture.labels=false;
const b=generate(hidden,2),quiet=check(b);
const diff=[...tags].filter(([k,v])=>JSON.stringify(quiet.get(k))!==JSON.stringify(v));
console.log('sign visibility',tags.size,quiet.size,'differences',diff.length,diff.slice(0,3).map(([id,t])=>[t,quiet.get(id)]));
assert.equal(diff.length,0);
const town=[...a.ownership.towns.keys()][1],base=a.settlementSettings.get(town);
const edit=(source,settings,preserve=true)=>run({kind:'settlement',source,entity:town,seed:3726,preserve,settings}).city;
const high=edit(a,{...base,commerce:100,wealth:90});
const low=edit(high,{...base,commerce:0,wealth:15});
const shopCount=city=>decode(city).entities.filter(e=>city.ownership.members.get(e.id)===town&&e.kind==='building'&&e.payload.tags.includes('commercial')).length;
console.log('commercial buildings',shopCount(high),shopCount(low));
assert(shopCount(high)>shopCount(low));
for(const city of [high,low,edit(a,base,false),edit(a,undefined,false)]){
 const current=check(city);
 for(const [id,t] of tags)if(a.ownership.members.has(id)&&a.ownership.members.get(id)!==town)assert.deepEqual(current.get(id),t);
}
const legacy=region(p,land,3);
check(legacy);
const living=structuredClone(p);living.regionPlan.town='living';
const civilized=generate(living,4);
console.log('living civilization',check(civilized).size);
assert.equal(held,sha(a.bytes));
console.log('PASS regional, seeded, hidden signs, commerce, wealth, regeneration, unrelated settlements and legacy preset');
const {stage,regionPlan,wild,wildBase,...earth}=p;
const {town:townMode,architecture,buildingSeed,density,...sites}=regionPlan;
const lots=region({...earth,formatVersion:22,regionPlan:sites},land,5);
const parcels=decode(lots).entities.filter(e=>e.kind==='parcel');
assert(parcels.length&&parcels.every(e=>e.payload.tags[0]==='vacant'));
const simple=region({...earth,formatVersion:24,regionPlan:{...sites,buildingSeed,density}},land,6);
check(simple);
const {x,y}=a.summary.regionPlan.centers[0];
const found=run({kind:'found',source:land,recipe:{...earth,formatVersion:18,founding:{x,y,seed:123,locked:false,target:5}}});
const homes=decode(found).entities.filter(e=>e.kind==='building');
assert(homes.length&&homes.every(e=>e.payload.tags.length));
console.log('PASS vacant plots',parcels.length,'simple world and founding homes',homes.length);
const entity=[...legacy.ownership.towns.keys()][3];
const outer=structuredClone(legacy.plan.areas.find(e=>e.id===entity).polygons[0].outer);
outer.splice(4,4,{x:70,y:73},{x:148,y:77},{x:148,y:136},{x:48,y:136});
const expanded=run({kind:'town-outline',source:legacy,entity,polygons:[{outer,holes:[]}]}).city;
const grew=check(expanded),original=check(legacy);
assert(grew.size>original.size);
for(const [id,t] of original)assert.deepEqual(grew.get(id),t);
console.log('PASS expansion retained',original.size,'and tagged',grew.size-original.size,'new properties');
