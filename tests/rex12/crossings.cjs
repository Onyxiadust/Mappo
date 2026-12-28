'use strict';
const {script,sha}=require('../rco01/common.cjs'),fs=require('node:fs'),assert=require('node:assert/strict');
const [file,mode='sample']=process.argv.slice(2);
const body=fs.readFileSync(file);
assert.equal(sha(body),(mode==="before"?require("../rex11/reference.json"):require("./reference.json")).sha256);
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
const baseline=mode==='before';
p.width=360;p.height=300;p.regionPlan.count=6;
const base=region(p,terrain(p)),ids=[...base.ownership.towns.keys()];
const ring=(city,n)=>city.plan.areas.find(a=>a.id===ids[n-1]).polygons[0].outer;

function inside({x,y},r){let yes=false;for(let i=0,j=r.length-1;i<r.length;j=i++){
 const a=r[i],b=r[j];
 if((a.y>y)!==(b.y>y)&&x<(b.x-a.x)*(y-a.y)/(b.y-a.y)+a.x)yes=!yes;
}return yes}
const settings={density:100,limit:0,commerce:50,farms:50,wealth:50,type:'auto',name:'',roads:50};
const initial=sha(base.bytes);
function compare(n,index,remove,vertices,levels,stepped){
 const entity=ids[n-1],seed=3726;
 const edit=(source,roads)=>run({kind:'settlement',entity,seed,source,preserve:true,settings:{...settings,roads}}).city;
 const outer=structuredClone(ring(base,n));
 outer.splice(index,remove,...vertices.map(([x,y])=>({x,y})));
 // Leave the added land without branches. Only the density slider can
 // connect it in the rest of this test.
 const source=run({kind:'town-outline',source:edit(base,0),entity,polygons:[{outer,holes:[]}]}).city;
 assert.equal(source.expansion.streets,0);
 const before=sha(source.bytes),world=decode(source),old=new Map(world.entities.map(e=>[e.id,e]));
 globalThis.onmessage({data:{streetSurvey:1,entity,source,seed}});
 const sketch=reply.plan.chosen;
 const tiers=levels.map(id=>world.entities.find(e=>e.kind==='terrainBand'&&e.id.endsWith(':'+id)));
 const tier=p=>tiers.filter(b=>inside(p,b.geometry.polygons[0].outer)).length;
 const line=({a,b,width,ramp})=>JSON.stringify([a.x,a.y,b.x,b.y,width,ramp?'ramp':'ordinary']);
 let previous=[];
 for(const level of baseline?[100]:[55,100]){
  const city=edit(source,level);
  verify(city);
  const w=decode(city),all=new Map(w.entities.map(e=>[e.id,e]));
  for(const e of old.values())if(['road','terrainBand','waterBody'].includes(e.kind))assert.deepEqual(all.get(e.id),e);
  const fresh=w.entities.filter(e=>e.kind==='road'&&!old.has(e.id));
  const points=e=>[e.payload.startId,e.payload.endId].map(id=>all.get(id).geometry.position);
  const lines=fresh.map(e=>{
   const [a,b]=points(e);
   return line({a,b,width:e.payload.width,ramp:e.payload.class==='ramp'});
  }).sort();
  for(const s of previous)assert(lines.includes(s));
  if(level===100)assert.deepEqual(lines,sketch.map(line).sort());
  previous=lines;
  const reachable=new Set();
  for(const e of old.values())if(e.kind==='road'){
   reachable.add(e.payload.startId);reachable.add(e.payload.endId);
  }
  for(let i=0;i<fresh.length;i++)for(const {payload:{startId:a,endId:b}} of fresh){
   if(reachable.has(a)||reachable.has(b)){reachable.add(a);reachable.add(b)}
  }
  for(const e of fresh)assert(reachable.has(e.payload.startId)&&reachable.has(e.payload.endId));
  const ramps=fresh.filter(e=>e.payload.class==='ramp');
  for(const e of ramps){
   const [a,b]=points(e);
   assert.equal(Math.abs(tier(a)-tier(b)),1);
   assert(Math.hypot(b.x-a.x,b.y-a.y)>=20);
   assert(!w.relations.some(r=>r.kind==='connection'&&r.targetId===e.id));
   assert(fresh.some(other=>other!==e&&[other.payload.startId,other.payload.endId].includes(e.payload.endId)));
  }
  const lots=[0,0,0];
  for(const a of city.plan.areas)if(a.kind==='parcel'&&!old.has(a.id)){
   const vertices=a.polygons[0].outer,k=tier(vertices[0]);
   assert(vertices.every(v=>tier(v)===k));lots[k]++;
  }
  console.log('Settlement',n,'density',level,'streets',fresh.length,'ramps',ramps.length,'new lots by level',lots);
  if(!stepped)assert.equal(ramps.length,0);
  if(baseline)assert.equal(lots[1]+lots[2],0);
  else if(level===100){
   if(stepped)assert(ramps.length>=2);
   assert(lots.every(count=>count>0));
   verify(edit(city,0));
  }
  assert.equal(sha(source.bytes),before);
 }
}
compare(6,4,3,[[-100,-143],[-15,-139],[-12,-68],[-80,-80]],[3,10],true);
compare(4,4,4,[[70,73],[148,77],[148,136],[48,136]],[7,16],false);
assert.equal(sha(base.bytes),initial);
console.log(baseline?'PASS reproduced density barrier':'PASS matching sketch, connected grades, access, partial and full density, decrease and source integrity');
