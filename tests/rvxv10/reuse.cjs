'use strict';
const {script,sha}=require('../rco01/common.cjs'),fs=require('node:fs'),assert=require('node:assert/strict');
const [file,mode='candidate']=process.argv.slice(2);
const body=fs.readFileSync(file);
assert.equal(sha(body),require(mode==='baseline'?'../rcountry01/reference.json':'./reference.json').sha256);
let seq=0,reply;
globalThis.DedicatedWorkerGlobalScope=Object;
globalThis.postMessage=data=>{if(!data.stage)reply=structuredClone(data)};
require('node:vm').runInThisContext(script(body.toString()).source);
assert(reply?.ready);
function run(request,measure=true){
 const start=performance.now();reply=null;
 globalThis.onmessage({data:{id:++seq,request:structuredClone(request),measure}});
 if(reply?.error)throw Error(reply.error);
 const {result,metrics}=reply;
 if(!measure)assert(!metrics);
 return {result,metrics,ms:Math.round(performance.now()-start)};
}
const p=structuredClone(require('../rdensity01/world.json'));
const {stage,baseVersion,regionPlan,wildBase,wild,...rest}=p;
const terrain=()=>run({kind:'terrain',recipe:{...rest,formatVersion:baseVersion},tune:{}},false).result;
const base=terrain();
const generate=(cover,token=1,source=base)=>run({kind:'regional',source,recipe:{...p,wild:{...wild,cover}},token,tune:{}});
function snapshot(city){
 const doc=JSON.parse(new TextDecoder().decode(city.bytes)),w=doc.project.world;
 const ids=new Map(w.entities.map((e,i)=>[e.id,i]));
 const geometry=sha(Buffer.from(JSON.stringify(w.entities.map(e=>[e.kind,e.geometry]),(k,v)=>ids.has(v)?ids.get(v):v)));
 const vegetation=sha(Buffer.from(JSON.stringify([doc.scatter,doc.palette,city.wilderness?.instances],
  (k,v)=>k==='definitionId'&&ids.has(v)?ids.get(v):v)));
 const owners=[...city.ownership.members].map(([id,owner])=>[ids.get(id),ids.get(owner)]);
 return {geometry,vegetation,homes:city.summary.buildings.counts,owners};
}
const first=generate(75),initial=snapshot(first.result);
const times=[];
for(const level of [75,32,0,86,75,75]){
 const {result,metrics,ms}=generate(level);
 const now=snapshot(result);
 assert.equal(now.geometry,initial.geometry);
 assert.deepEqual(now.homes,initial.homes);
 assert.deepEqual(now.owners,initial.owners);
 if(level===75)assert.deepEqual(now,initial);
 if(level===0)assert.equal(result.summary.wild.patches,0);
 if(mode==='candidate'){
  if(times.length===0||times.length===5){assert.equal(metrics.hits,1);assert.equal(metrics.admissions,0)}
  else{assert.equal(metrics.physicalReuse,1);assert.equal(metrics.layoutReuse,1)}
 }
 times.push(ms);
 console.log(level,ms,metrics?.fitReuse,now.vegetation);
}
const changed=terrain();
assert.notDeepEqual(changed.bytes,base.bytes);
const fresh=generate(75,1,changed);
assert(!fresh.metrics?.hits);
assert.deepEqual(snapshot(fresh.result),initial);
console.log('PASS',mode,'cover, clearing, identical rerun and same-token terrain replacement',times);
