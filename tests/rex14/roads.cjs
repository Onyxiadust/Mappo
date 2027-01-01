'use strict';
const {script,sha}=require('../rco01/common.cjs'),fs=require('node:fs'),assert=require('node:assert/strict');
const [file,mode='sample']=process.argv.slice(2);
const body=fs.readFileSync(file);
assert.equal(sha(body),(mode==="before"?require("../rex13/reference.json"):require("./reference.json")).sha256);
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
const local=(c,n)=>{
 if(c.rebuiltStreets?.has(n))return c.rebuiltStreets.get(n);
 const ids=new Set(c.streetGroups?.get(n));let start=0;
 for(const row of c.summary.towns?.cores??[]){if(row.center===n)for(const id of c.summary.towns.roads.slice(start,start+row.streets))ids.add(id);start+=row.streets}return ids;
};
const edit=(source,n,roads,density,limit=0)=>run({kind:'settlement',source,entity:ids[n-1],seed:3726,preserve:true,settings:{density,limit,roads,commerce:50,farms:50,wealth:50,type:'auto',name:''}}).city;
const counts=(city,n)=>[city.plan.roads.filter(r=>local(city,n).has(r.id)).length,verify(city)[n-1]];

const snapshot=sha(base.bytes);
const roadIds=c=>c.plan.roads.map(r=>r.id).sort();
// The generator allocates the inter-settlement network before local
// streets. Local main streets can also be 5 m wide.
const highway=c=>{
 const serial=r=>Number(r.id.split(':').at(-1));
 const roads=c.plan.roads.slice().sort((a,b)=>serial(a)-serial(b)).slice(0,c.summary.highways.roads);
 const length=roads.reduce((sum,r)=>sum+r.points.slice(1).reduce((v,b,i)=>v+Math.hypot(b.x-r.points[i].x,b.y-r.points[i].y),0),0);
 // Later terrain fitting can bend a surveyed path. Walk its actual
 // endpoints to check connectivity rather than using the survey length.
 const key=p=>p.x+','+p.y,seen=new Set([key(c.summary.regionPlan.centers[0])]);
 for(const k of seen)for(const r of roads){
  const a=key(r.points[0]),b=key(r.points.at(-1));
  if(a===k)seen.add(b);
  if(b===k)seen.add(a);
 }
 for(const center of c.summary.regionPlan.centers)assert(seen.has(key(center)));
 assert(length>0);
 for(const n of c.ownership.towns.values())for(const r of roads)assert(!local(c,n).has(r.id));
 return roads;
};
const checkLinks=(a,b)=>{
 const main=highway(a);
 assert(main.length);
 assert.deepEqual(highway(b),main);
 assert.deepEqual(b.summary.highways.disconnected,[]);
 verify(b);
};
const zero=edit(base,2,0,0),low=edit(base,2,50,0);
console.log('Town 2 [local streets, homes]',counts(base,2),'both zero',counts(zero,2),'buildings zero',counts(low,2));
checkLinks(base,zero);checkLinks(base,low);
if(baseline){
 assert.deepEqual(counts(zero,2),[28,1]);
 assert.deepEqual(counts(low,2),[37,1]);
}else{
 assert.deepEqual(counts(zero,2),[0,1]);
 assert.deepEqual(counts(low,2),[1,1]);
 const partial=edit(base,2,50,20);
 const count=counts(partial,2);
 assert(count[0]>1&&count[0]<counts(base,2)[0]);
 const restored=edit(low,2,50,100);
 assert.deepEqual(roadIds(restored),roadIds(base));
 assert.deepEqual(verify(restored),verify(base));
 const full=edit(zero,2,0,100);
 assert.equal(counts(full,2)[0],0);
 assert(counts(full,2)[1]>1);
 const high=edit(full,2,100,100),override=edit(high,2,100,0);
 assert.deepEqual(roadIds(high),roadIds(override));
 assert.equal(verify(override)[1],1);
 assert.deepEqual(counts(edit(override,2,0,0),2),[0,1]);
 const upper=edit(base,1,0,0);
 checkLinks(base,upper);
 const branches=new Set(base.shelfStreets.flatMap(row=>row[2]));
 const remaining=upper.plan.roads.filter(r=>branches.has(r.id)).length;
 assert(remaining<branches.size);
 assert.deepEqual(counts(upper,2),counts(base,2));
 const lock=base.plan.roads.find(r=>local(base,1).has(r.id)&&r.incline&&!roadIds(upper).includes(r.id));
 assert(lock);
 const held=edit({...base,roadSettings:new Map([[lock.id,{}]])},1,0,0);
 assert.deepEqual(held.plan.roads.find(r=>r.id===lock.id),lock);
 console.log('PASS occupancy, exact street restoration, explicit high setting, protected ramp, hillside branches',branches.size,'to',remaining);
}
assert.equal(sha(base.bytes),snapshot);
const summit=structuredClone(p);
summit.regionPlan.pin=[-90,-150];
const peak=region(summit,terrain(summit),2),h=peak.summary.highways;
const ramps=highway(peak).filter(r=>r.incline==='ramp');
const diagonal=ramps.filter(r=>r.points.length===2&&r.points[0].x!==r.points[1].x&&r.points[0].y!==r.points[1].y);
console.log('Summit route',h.length.toFixed(2),'m, grades',ramps.map(r=>r.grade.toFixed(2)),'%, diagonals',diagonal.length,'switchbacks',h.switchbacks);
assert.equal(h.connected,2);
assert.equal(ramps.length,2);
assert(ramps.every(r=>r.grade<=25&&Math.abs(r.riseMm)===5000));
assert.equal(diagonal.length,baseline?0:1);
assert.equal(h.switchbacks,baseline?1:0);
if(!baseline){
 assert(h.length<337);
 const single=structuredClone(require('../rdensity01/world.json'));
 single.width=360;single.height=300;single.regionPlan.count=1;
 const alone=region(single,terrain(single),3);
 const change=(c,n)=>run({kind:'settlement',source:c,entity:[...c.ownership.towns.keys()][n-1],seed:3726,preserve:true,
  settings:{density:0,limit:0,roads:0,commerce:50,farms:50,wealth:50,type:'auto',name:''}}).city;
 assert.deepEqual(counts(change(alone,1),1),[1,1]);
 const large=structuredClone(require('../rdensity01/world.json'));
 large.width=1200;large.height=960;large.regionPlan.count=3;
 const three=region(large,terrain(large),4);
 const after=change(three,3);
 checkLinks(three,after);
 assert.equal(verify(after)[2],1);
 console.log('PASS isolated feeder and large mountain settlement',counts(three,3),'to',counts(after,3));
}
