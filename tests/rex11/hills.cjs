'use strict';
const {script,sha}=require('../rco01/common.cjs'),fs=require('node:fs'),assert=require('node:assert/strict');
const [file,mode='sample']=process.argv.slice(2);
const body=fs.readFileSync(file);
assert.equal(sha(body),(mode==="before"?require("../rcd02/reference.json"):require("./reference.json")).sha256);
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
const area=r=>Math.abs(r.reduce((v,p,i)=>{const q=r[(i+1)%r.length];return v+p.x*q.y-p.y*q.x},0))/2;

function inside({x,y},r){let yes=false;for(let i=0,j=r.length-1;i<r.length;j=i++){
 const a=r[i],b=r[j];
 if((a.y>y)!==(b.y>y)&&x<(b.x-a.x)*(y-a.y)/(b.y-a.y)+a.x)yes=!yes;
}return yes}
const settings={density:100,limit:0,commerce:50,farms:50,wealth:50,type:'auto',name:'',roads:50};
const initial=sha(base.bytes);
function expand(n,index,remove,vertices,levels,cliff,roads=50){
 const entity=ids[n-1],outer=structuredClone(ring(base,n)),start=base;
 outer.splice(index,remove,...vertices.map(([x,y])=>({x,y})));
 const request={kind:'town-outline',source:{...base,settlementSettings:new Map([[entity,{...settings,roads}]])},entity,polygons:[{outer,holes:[]}]};
 const city=run(request).city;
 const w=decode(city),prior=decode(start),all=new Map(w.entities.map(e=>[e.id,e])),rels=new Map(w.relations.map(r=>[r.id,r]));
 const roots=new Set(),retained=new Set();
 for(const e of prior.entities){
  retained.add(e.id);
  if(e.id!==entity)assert.deepEqual(all.get(e.id),e,e.id);
  if(e.kind==='road'){roots.add(e.payload.startId);roots.add(e.payload.endId)}
 }
 for(const r of prior.relations)assert.deepEqual(rels.get(r.id),r);
 const newRoads=w.entities.filter(e=>e.kind==='road'&&!retained.has(e.id));
 const reachable=new Set(roots);
 for(let i=0;i<newRoads.length;i++)for(const {payload:{startId:a,endId:b}} of newRoads){
  if(reachable.has(a))reachable.add(b);
  if(reachable.has(b))reachable.add(a);
 }
 for(const e of newRoads){
  assert(reachable.has(e.payload.startId)&&reachable.has(e.payload.endId));
  assert(city.rebuiltStreets.get(n).has(e.id));
 }
 const lots=city.plan.areas.filter(a=>a.kind==='parcel'&&!retained.has(a.id));
 for(const lot of lots)for(const v of lot.polygons[0].outer){
  assert(inside(v,ring(city,n))&&!inside(v,ring(start,n)),JSON.stringify(v));
 }
 const growth=city.expansion,counts=verify(city);
 assert.equal(growth.streets,newRoads.length);
 assert.equal(growth.homes,lots.length);
 assert.equal(growth.homes,counts[n-1]-verify(start)[n-1]);
 assert.equal(city.landmarks.size,start.landmarks.size);
 assert(Math.abs(area(ring(city,n))-area(ring(start,n))-growth.gained+growth.lost)<1e-6);
 const ramps=newRoads.filter(e=>e.payload.class==='ramp');
 const bands=levels.map(id=>w.entities.find(e=>e.kind==='terrainBand'&&e.id.endsWith(':'+id)));
 const on=(p,e)=>inside(p,e.geometry.polygons[0].outer);
 const homes=[0,0,0];
 for(const lot of lots){
  const vertices=lot.polygons[0].outer;
  const depth=v=>bands.filter(e=>on(v,e)).length;
  assert(vertices.every(v=>depth(v)===depth(vertices[0])));
  homes[depth(vertices[0])]++;
 }
 for(const ramp of ramps){
  const {startId,endId}=ramp.payload;
  const [a,b]=[startId,endId].map(id=>all.get(id).geometry.position);
  const steps=bands.filter(e=>on(a,e)!==on(b,e));
  assert.equal(steps.length,1);
  assert(Math.abs(steps[0].payload.deltaMm)<=250*Math.hypot(b.x-a.x,b.y-a.y));
  assert(!w.relations.some(r=>r.kind==='connection'&&r.targetId===ramp.id));
  assert(newRoads.some(e=>e!==ramp&&[e.payload.startId,e.payload.endId].includes(endId)));
 }
 console.log({n,roads,streets:growth.streets,added:growth.homes,ramps:ramps.length,homes});
 if(baseline||!roads){
  assert.equal(homes[1]+homes[2],0);
  assert.equal(ramps.length,0);
  if(!roads)assert.equal(growth.streets,0);
  return;
 }
 assert(homes.every(count=>count>0));
 if(!cliff){assert.equal(ramps.length,0);return;}
 assert(ramps.length>=2);
 assert(JSON.parse(new TextDecoder().decode(city.bytes)).requiredDomains.includes('mappo.ramps/1'));
 if(roads!==50)return;
 const repeat=run(request).city;
 assert.deepEqual(decode(repeat),w);
 const adjust=(source,density)=>run({kind:'settlement',entity,source,seed:3726,preserve:true,settings:{...settings,density}}).city;
 const thin=adjust(city,50),restored=adjust(thin,100);
 verify(thin);verify(restored);
 assert.deepEqual(restored.summary.buildings.counts,counts);
 for(const check of [thin,restored]){
  const records=new Map(decode(check).entities.map(e=>[e.id,e]));
  for(const ramp of ramps)assert.deepEqual(records.get(ramp.id),ramp);
 }
}
expand(4,4,4,[[70,73],[148,77],[148,136],[48,136]],[7,16],false);
for(const density of baseline?[50]:[50,100,0])
 expand(6,4,3,[[-100,-143],[-15,-139],[-12,-68],[-80,-80]],[3,10],true,density);
assert.equal(sha(base.bytes),initial);
console.log(baseline?'PASS reproduced empty higher ground':'PASS connected terrace growth, protected originals, grade, access, replay and density');
