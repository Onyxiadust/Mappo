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
const presets=[{width:360,height:300,count:6},{},{seed:139871,plan:214853,count:2},{seed:5772,plan:9971,count:3},{width:240,height:240,count:10}];
let completed=0,retained=0,changed=0;
const paths=c=>new Map(c.plan.roads.map(r=>[r.id,JSON.stringify([r.width,r.points])]));
function includes(smaller,bigger){
 for(const [id,geometry] of smaller)assert.equal(bigger.get(id),geometry,id);
}
for(const [i,opts] of presets.entries()){
 if(mode==='small'&&i)continue;
 const p=structuredClone(require('../rdensity01/world.json'));
 if(opts.width){p.width=opts.width;p.height=opts.height;}
 if(opts.seed){p.seed=opts.seed;p.regionPlan.seed=opts.plan;}
 if(opts.count)p.regionPlan.count=opts.count;
 const base=region(p,terrain(p),1+i),bytes=sha(base.bytes),stock=paths(base);
 const counts=verify(base);
 const locals=new Set([...(base.summary.towns?.roads??[]),...[...base.streetGroups.values()].flat()]);
 const protectedRoads=new Map([...stock].filter(([id])=>!locals.has(id)));
 const before=new Map(decode(base).entities.map(e=>[e.id,e]));
 console.log('Base',i,counts,stock.size);
 for(const [entity,n] of base.ownership.towns){
  if(i===4&&!base.summary.regionPlan.centers[n-1].compact)continue;
  const edit=(roads,source=base,delta={})=>run({kind:'settlement',entity,source,seed:3726,preserve:true,
    settings:{density:100,limit:0,commerce:50,farms:50,wealth:50,type:'auto',name:'',roads,...delta}}).city;
  const networks=[],rows=[];
  for(const roads of [0,55,100]){
   const start=performance.now();
   const next=edit(roads),ms=Math.round(performance.now()-start);
   const now=paths(next),tally=verify(next);
   networks.push(now);
   assert.equal(sha(base.bytes),bytes);
   assert.equal(next.settlementSettings.get(entity).roads,roads);
   includes(protectedRoads,now);
   const after=new Map(decode(next).entities.map(e=>[e.id,e]));
   let kept=0;
   for(const [id,town] of base.ownership.members){
    if(town!==entity)assert.deepEqual(after.get(id),before.get(id));
    else if(after.has(id)){assert.deepEqual(after.get(id),before.get(id));kept++;}
   }
   for(const [j,k] of counts.entries())if(j!==n-1)assert.equal(tally[j],k);
   if(roads===100)retained+=kept;
   rows.push([now.size-stock.size,tally[n-1],kept,ms]);
  }
  console.log('Town',i,n,JSON.stringify(rows));
  includes(networks[0],stock);includes(stock,networks[1]);includes(networks[1],networks[2]);
  if(networks[2].size>networks[1].size)changed++;
  if(i===4||i===0&&n>=3)assert(networks[2].size>networks[1].size);
  if(i===0&&n===4){
   assert(networks[0].size<stock.size);
   const high=edit(100),low=edit(0,high);
   verify(low);includes(paths(low),paths(high));
   const newStyle=edit(100,high,{wealth:76});
   verify(newStyle);assert.deepEqual(paths(newStyle),paths(high));
   const outlined=edit(100,{...base,changedOutlines:new Set([entity])});
   verify(outlined);includes(stock,paths(outlined));
   console.log('PASS later wealth change kept streets and reshaped draft respected density');
   const less=edit(100,base,{density:0});
   assert.equal(verify(less)[n-1],1);
   const pinned=[...stock.keys()].find(id=>!networks[0].has(id));
   const locked=edit(0,{...base,roadSettings:new Map([[pinned,{}]])});
   assert.equal(paths(locked).get(pinned),stock.get(pinned));
   assert.throws(()=>edit(101),/Invalid settlement/);
   assert.throws(()=>edit(-1),/Invalid settlement/);
   console.log('PASS apply then decrease, protected road, occupancy minimum, invalid controls');
  }
  completed++;
 }
}
assert(retained>0);
console.log('PASS',{completed,changed,retained});
