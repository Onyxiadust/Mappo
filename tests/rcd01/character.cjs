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
const entity=ids[0],stock=decode(base),before=sha(base.bytes);
const defaults={density:100,limit:0,commerce:50,wealth:50,type:'auto',name:'',roads:50};
const decodeDoc=c=>JSON.parse(new TextDecoder().decode(c.bytes));
function edit(source,options){
 const settings={...defaults,...source.settlementSettings?.get(entity),...options};
 const start=performance.now();
 const c=run({kind:'settlement',source,entity,seed:3726,settings,preserve:true}).city;
 console.log(JSON.stringify(options),Math.round(performance.now()-start),'ms',JSON.stringify(c.characterReport));
 return c;
}
const total=(a,k)=>a.reduce((s,e)=>s+k(e),0);
function check(c){
 const w=decode(c),byId=new Map(w.entities.map(e=>[e.id,e]));
 assert.equal(w.entities.length,stock.entities.length);
 assert.deepEqual(w.relations,stock.relations);
 assert.deepEqual(verify(c),verify(base));
 for(const e of stock.entities){
  const now=byId.get(e.id);
  if(e.kind!=='building'||base.ownership.members.get(e.id)!==entity||base.landmarks.has(e.id)||e.payload.functionalClass!=='access-required'){
   assert.deepEqual(now,e,e.id);
  }else{
   assert.deepEqual(now.geometry.transform,e.geometry.transform);
   assert.deepEqual(now.payload.ports,e.payload.ports);
  }
 }
 assert.equal(sha(base.bytes),before);
 const buildings=w.entities.filter(e=>e.kind==='building'&&base.ownership.members.get(e.id)===entity&&e.payload.functionalClass==='access-required');
 const roofs=new Map(decodeDoc(c).canvas.objects.map(o=>[o.targetId,o.settings.roof?.material]));
 const names=new Set(buildings.filter(e=>/^(merchant|inn|bakery|shop|warehouse|trader)$/i.test(e.payload.label??'')).map(e=>e.id));
 const heights=total(buildings,e=>e.payload.height),volume=total(buildings,e=>area(e.geometry.polygons[0].outer));
 return {names,heights,volume,slate:buildings.filter(e=>roofs.get(e.id)==='slate').length};
}
const low=check(edit(base,{commerce:0})),mild=check(edit(base,{commerce:51})),max=edit(base,{commerce:100}),trade=check(max);
assert(trade.names.size>low.names.size);
for(const name of mild.names)assert(trade.names.has(name));
const rich=edit(max,{wealth:100}),up=check(rich),poor=edit(max,{wealth:0}),down=check(poor);
assert.deepEqual(up.names,trade.names);
assert.deepEqual(down.names,trade.names);
assert(up.heights>down.heights&&up.volume>down.volume&&up.slate>down.slate);
assert(rich.characterReport.details>0);
console.log('PASS fixed streets, lots, entrances, neighbors, landmarks, shops and architecture');
const reset=edit(rich,{commerce:50,wealth:50});
assert.deepEqual(decode(reset),stock);
assert.deepEqual(decodeDoc(reset).canvas,decodeDoc(base).canvas);
console.log('PASS neutral reset restores original world and canvas');
if(!large){
 const repeat=edit(base,{wealth:100,commerce:100});
 assert.deepEqual(decode(repeat),decode(rich));
 assert.deepEqual(decodeDoc(repeat).canvas,decodeDoc(rich).canvas);
 const half=edit(rich,{density:50}),restored=edit(half,{density:100});
 verify(half);check(restored);
 assert.equal(verify(half)[0],Math.round(verify(base)[0]/2));
 const roads=edit(rich,{roads:100});verify(roads);
 assert(roads.plan.roads.length>stock.entities.filter(e=>e.kind==='road').length);
 assert.throws(()=>edit(base,{wealth:101}),/Invalid settlement/);
 assert.throws(()=>edit(base,{commerce:-1}),/Invalid settlement/);
 console.log('PASS repeatability, occupancy, road edits and invalid controls');
}
// Compare the selected businesses with equally sized subsets of the same
// settlement. Use nearest-neighbor distance, independent of the scoring rule.
if(large){
 const buildings=decode(max).entities.filter(e=>e.kind==='building'&&e.payload.functionalClass==='access-required'&&base.ownership.members.get(e.id)===entity&&!base.landmarks.has(e.id));
 const storefronts=buildings.filter(e=>trade.names.has(e.id));
 function separation(rows){
  return rows.reduce((sum,e)=>{
   const p=e.geometry.transform;let d=Infinity;
   for(const v of rows)if(v!==e){
    const q=v.geometry.transform;d=Math.min(d,Math.hypot(q.x-p.x,q.y-p.y));
   }
   return sum+d;
  },0)/rows.length;
 }
 let seed=7295,random=0;
 for(let pass=0;pass<20;pass++){
  const sample=buildings.slice();
  for(let i=sample.length-1;i>0;i--){
   seed=(Math.imul(seed,1664525)+1013904223)>>>0;
   const j=seed%(i+1);
   [sample[i],sample[j]]=[sample[j],sample[i]];
  }
  random+=separation(sample.slice(0,storefronts.length))/20;
 }
 const measured=separation(storefronts);
 console.log('Mean nearest shop in metres',measured,'uniform sample',random);
 assert(measured<random);
}else{
 const fourth=ids[3],city=run({kind:'settlement',source:base,entity:fourth,seed:3726,preserve:true,settings:{...defaults,wealth:100,commerce:100}}).city;
 const outer=structuredClone(ring(city,4));outer[0]={x:-24,y:86};
 const next=run({kind:'town-outline',source:city,entity:fourth,polygons:[{outer,holes:[]}]}).city;
 assert(next.expansion.homes>0);verify(next);
 const byId=new Map(decode(next).entities.map(e=>[e.id,e]));
 for(const e of decode(city).entities)if(e.id!==fourth)assert.deepEqual(byId.get(e.id),e);
 console.log('PASS expansion retains existing styled buildings',next.expansion);
}
