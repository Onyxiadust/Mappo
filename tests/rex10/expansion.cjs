'use strict';
const {script,sha}=require('../rco01/common.cjs'),fs=require('node:fs'),assert=require('node:assert/strict');
const [file,mode='sample']=process.argv.slice(2);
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
const large=mode==='large';
if(!large){p.width=360;p.height=300;p.regionPlan.count=6;}
const base=region(p,terrain(p)),ids=[...base.ownership.towns.keys()];
const ring=(city,n)=>city.plan.areas.find(a=>a.id===ids[n-1]).polygons[0].outer;
const area=r=>Math.abs(r.reduce((v,p,i)=>{const q=r[(i+1)%r.length];return v+p.x*q.y-p.y*q.x},0))/2;
const n=large?1:4,entity=ids[n-1],original=ring(base,n);
function inside({x,y},r){let yes=false;for(let i=0,j=r.length-1;i<r.length;j=i++){
 const a=r[i],b=r[j];
 if((a.y>y)!==(b.y>y)&&x<(b.x-a.x)*(y-a.y)/(b.y-a.y)+a.x)yes=!yes;
}return yes}
function move(source,index,x,y){
 const outer=structuredClone(ring(source,n));outer[index]={x,y};
 return run({kind:'town-outline',source,entity,polygons:[{outer,holes:[]}]}).city;
}
const oldData=decode(base),old=new Map(oldData.entities.map(e=>[e.id,JSON.stringify(e)]));
const settings={density:100,limit:0,commerce:50,farms:50,wealth:50,type:'auto',name:'',roads:50};
const outer=structuredClone(original);
outer.splice(4,4,{x:70,y:73},{x:148,y:77},{x:148,y:136},{x:48,y:136});
const expand=(options={},source=base)=>run({kind:'town-outline',source:{...source,settlementSettings:new Map([[entity,{...settings,...options}]])},entity,polygons:[{outer,holes:[]}]}).city;

const initial=sha(base.bytes);
function inspect(start,city,label){
 const w=decode(city),prior=decode(start),all=new Map(w.entities.map(e=>[e.id,e])),rels=new Map(w.relations.map(r=>[r.id,r]));
 const roots=new Set(),retained=new Set();
 for(const e of prior.entities){
  retained.add(e.id);
  if(e.id!==entity)assert.deepEqual(all.get(e.id),e,e.id);
  if(e.kind==='road'){roots.add(e.payload.startId);roots.add(e.payload.endId)}
 }
 for(const r of prior.relations)assert.deepEqual(rels.get(r.id),r);
 const roads=w.entities.filter(e=>e.kind==='road'&&!retained.has(e.id));
 const reachable=new Set(roots);
 for(let i=0;i<roads.length;i++)for(const {payload:{startId:a,endId:b}} of roads){
  if(reachable.has(a))reachable.add(b);
  if(reachable.has(b))reachable.add(a);
 }
 for(const e of roads){
  assert(reachable.has(e.payload.startId)&&reachable.has(e.payload.endId));
  assert(city.rebuiltStreets.get(n).has(e.id));
 }
 const lots=city.plan.areas.filter(a=>a.kind==='parcel'&&!retained.has(a.id));
 for(const lot of lots)for(const v of lot.polygons[0].outer){
  assert(inside(v,ring(city,n))&&!inside(v,ring(start,n)),JSON.stringify(v));
 }
 const growth=city.expansion,counts=verify(city);
 assert.equal(growth.streets,roads.length);
 assert.equal(growth.homes,lots.length);
 assert.equal(growth.homes,counts[n-1]-verify(start)[n-1]);
 assert.equal(city.landmarks.size,start.landmarks.size);
 assert(Math.abs(area(ring(city,n))-area(ring(start,n))-growth.gained+growth.lost)<1e-6);
 console.log(label,JSON.stringify(growth),'total',counts[n-1]);
 return city;
}
if(large){
 for(const drag of [[9,196,292],[7,488,465]]){
  const start=performance.now();
  const city=inspect(base,move(base,...drag),'capital');
  assert(city.expansion.streets>0&&city.expansion.homes>0);
  console.log('Verified',Math.round(performance.now()-start),'ms');
 }
 assert.equal(sha(base.bytes),initial);
 console.log('PASS independent large expansions');
}else{
const start=performance.now(),west=inspect(base,move(base,0,-24,86),'west');
const east=inspect(west,move(west,6,124,84.5),'east');
assert(west.expansion.homes>=2&&east.expansion.streets&&east.expansion.homes);
console.log('Two releases',Math.round(performance.now()-start),'ms');
const contents=city=>{
 const value=JSON.parse(new TextDecoder().decode(city.bytes));
 delete value.savedAt;
 return value;
};
assert.deepEqual(contents(move(west,6,124,84.5)),contents(east));
const back=move(east,0,15.5,86);
assert(!back.expansion.gained&&back.transfers.left>=2);
assert.equal(decode(back).entities.length,decode(east).entities.length);
verify(back);
const tiny=inspect(base,move(base,0,15,86),'small strip');
assert(!tiny.expansion.homes&&tiny.expansion.reason);
const narrow=inspect(base,move(base,6,78,81),'narrow triangle');
assert(!narrow.expansion.homes&&narrow.expansion.reason);
assert.throws(()=>move(base,0,-280,86),/beyond the map/);
assert.throws(()=>move(base,0,-85,86),/overlap/);
assert.equal(sha(base.bytes),initial);
console.log('PASS deterministic replay, contraction, inaccessible land, invalid edits and atomicity');
const wide=inspect(base,expand(),'wide'),dense=inspect(base,expand({roads:100}),'high roads');
assert(dense.expansion.streets>wide.expansion.streets&&wide.expansion.streets>1);
assert(wide.plan.areas.some(a=>a.kind==='parcel'&&!old.has(a.id)&&a.polygons[0].outer[0].x>110));
assert(!inspect(base,expand({roads:0}),'existing only').expansion.streets);
assert(!inspect(base,expand({density:0}),'zero').expansion.homes);
assert.equal(inspect(base,expand({limit:6}),'cap').expansion.homes,2);
const adjust=(source,density)=>run({kind:'settlement',source,entity,preserve:true,seed:3726,settings:{...settings,density}}).city;
const thin=adjust(base,50);
assert(thin.reserves.has(entity));
const half=inspect(thin,expand({density:50},thin),'half');
assert(half.expansion.homes>0&&half.expansion.homes<wide.expansion.homes);
const restored=adjust(half,100),full=new Map(decode(restored).entities.map(e=>[e.id,e]));
verify(restored);
for(const e of thin.reserves.get(entity).entities)assert.deepEqual(full.get(e.id),e);
assert.equal(sha(base.bytes),initial);
console.log('PASS multiple fronts, road and home densities, protected sites and limits');
}
