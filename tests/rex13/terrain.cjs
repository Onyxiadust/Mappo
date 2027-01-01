'use strict';
const {script,sha}=require('../rco01/common.cjs'),fs=require('node:fs'),assert=require('node:assert/strict');
const [file,mode='sample']=process.argv.slice(2);
const body=fs.readFileSync(file);
assert.equal(sha(body),(mode==="before"?require("../rex12/reference.json"):require("./reference.json")).sha256);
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
p.width=600;p.height=480;p.regionPlan.count=2;p.regionPlan.pin=[-174,-150];
const base=region(p,terrain(p)),ids=[...base.ownership.towns.keys()];
const ring=(city,n)=>city.plan.areas.find(a=>a.id===ids[n-1]).polygons[0].outer;

function inside({x,y},r){let yes=false;for(let i=0,j=r.length-1;i<r.length;j=i++){
 const a=r[i],b=r[j];
 if((a.y>y)!==(b.y>y)&&x<(b.x-a.x)*(y-a.y)/(b.y-a.y)+a.x)yes=!yes;
}return yes}
const initial=sha(base.bytes),entity=ids[0],stock=decode(base);
const [first,second]=[3,10].map(i=>stock.entities.find(e=>e.kind==='terrainBand'&&e.id.endsWith(':'+i)));
const depth=p=>[first,second].filter(e=>inside(p,e.geometry.polygons[0].outer)).length;
const original=new Set(base.streetGroups.get(1));
let cursor=0;
for(const c of base.summary.towns?.cores??[]){
 if(c.center===1)for(const id of base.summary.towns.roads.slice(cursor,cursor+c.streets))original.add(id);
 cursor+=c.streets;
}
function inspect(city,label){
 const counts=verify(city),w=decode(city),byId=new Map(w.entities.map(e=>[e.id,e]));
 const local=city.rebuiltStreets?.get(1)??original,ramps=[],lots=[0,0,0];
 for(const a of city.plan.areas)if(a.kind==='parcel'&&inside(a.polygons[0].outer[0],ring(city,1))){
  const vs=a.polygons[0].outer;
  const level=depth(vs[0]);
  assert(vs.every(v=>depth(v)===level));
  lots[level]++;
 }
 assert.equal(lots.reduce((a,b)=>a+b),counts[0]);
 for(const id of local){
  const e=byId.get(id);
  assert.equal(e.kind,'road');
  if(e.payload.class!=='ramp')continue;
  ramps.push(id);
  const [a,b]=[e.payload.startId,e.payload.endId].map(k=>byId.get(k).geometry.position);
  assert.equal(Math.abs(depth(a)-depth(b)),1);
  const step=depth(a)>depth(b)?depth(a):depth(b);
  assert(Math.abs([first,second][step-1].payload.deltaMm)<=250*Math.hypot(a.x-b.x,a.y-b.y));
  assert(!w.relations.some(r=>r.kind==='connection'&&r.targetId===id));
  for(const point of [a,b])assert(inside(point,ring(city,1)));
 }
 console.log(label,'homes',counts,'lots by tier',lots,'local ramps',ramps.length);
 if(baseline){assert.equal(ramps.length,0);assert.equal(lots[2],0);}
 else{assert(lots.every(n=>n>0));assert(ramps.length>=2);}
 return ramps;
}
const ramps=inspect(base,'Generated');
const reroll=seed=>run({kind:'settlement',source:base,entity,seed,preserve:false}).city;
const rebuilt=reroll(3726),added=inspect(rebuilt,'Regenerated');
const next=new Map(decode(rebuilt).entities.map(e=>[e.id,e]));
assert.deepEqual(ring(base,1),ring(rebuilt,1));
for(const e of stock.entities){
 if(e.kind==='terrainBand'||e.kind==='waterBody'||e.kind==='road'&&(!original.has(e.id)||ramps.includes(e.id))||
    base.ownership.members.get(e.id)===ids[1])assert.deepEqual(next.get(e.id),e,e.id);
}
if(!baseline){
 assert(added.length>ramps.length);
 assert.deepEqual(decode(reroll(3726)),decode(rebuilt));
 const other=reroll(1111);
 inspect(other,'New seed');
 assert.notDeepEqual(decode(other),decode(rebuilt));
 // Compact settlement 3 already has protected crossings. It can reuse
 // existing ordinary streets when there is no room for another branch.
 const q=structuredClone(require('../rdensity01/world.json'));
 q.width=360;q.height=300;q.regionPlan.count=6;
 const small=region(q,terrain(q),2),target=[...small.ownership.towns.keys()][2];
 const result=run({kind:'settlement',source:small,entity:target,seed:3726,preserve:false});
 assert.equal(result.streets,0);
 assert(verify(result.city)[2]>0);
 console.log('PASS retained street frontage',result.homes,'homes');
}
assert.equal(sha(base.bytes),initial);
console.log('PASS protected terrain, regional roads, neighbors, outline and home access');
