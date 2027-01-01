'use strict';
// Time each progress interval in the shipped worker. Use the same terrain,
// roads and buildings on both versions. Do not insert hooks in the product.
const fs=require('node:fs'),assert=require('node:assert/strict');
const {script,sha}=require('../rco01/common.cjs');
const [file,mode='candidate']=process.argv.slice(2),body=fs.readFileSync(file);
assert.equal(sha(body),require(mode==='baseline'?'../rcountry01/reference.json':'./reference.json').sha256);
const {source}=script(body.toString());
let reply,start,stage,timings,seq=0;
function tick(next){
 const now=performance.now();
 if(stage!=null)timings[stage]=(timings[stage]||0)+(now-start);
 start=now;stage=next;
}
globalThis.DedicatedWorkerGlobalScope=Object;
globalThis.postMessage=data=>{if(data.stage){tick(data.stage[0]);return}reply=structuredClone(data)};
require('node:vm').runInThisContext(source);
assert(reply?.ready);
function run(request){
 reply=null;globalThis.onmessage({data:{id:++seq,request,measure:process.argv[5]==='trace'}});
 if(reply?.error)throw Error(reply.error);
 return reply.result;
}
const fixtures=[{}, {seed:139871,plan:214853,count:2},{seed:5772,plan:9971,count:3}];
for(const [i,edits] of fixtures.entries()){
 if(i&&process.argv[4]==='first')break;
 const p=structuredClone(require('../rdensity01/world.json'));
 if(i){p.seed=edits.seed;p.regionPlan.seed=edits.plan;p.regionPlan.count=edits.count;}
 const {stage:s,baseVersion,regionPlan,wildBase,wild,...recipe}=p;
 timings={};tick(0);
 const terrain=run({kind:'terrain',recipe:{...recipe,formatVersion:baseVersion},tune:{}});
 const city=run({kind:'regional',recipe:p,source:terrain,token:i+1,tune:{}});
 tick(null);
 const total=Math.round(Object.values(timings).reduce((a,b)=>a+b,0));
 const ms=Object.fromEntries(Object.entries(timings).map(([k,v])=>[k,Math.round(v)]));
 const doc=JSON.parse(new TextDecoder().decode(city.bytes));
 const keys=new Map(doc.project.world.entities.map((e,i)=>[e.id,i]));
 const geometry=sha(Buffer.from(JSON.stringify(doc.project.world.entities.map(e=>[e.kind,e.geometry]),(k,v)=>keys.has(v)?keys.get(v):v)));
 const homes=city.summary.buildings.counts;
 assert.deepEqual(homes,[[197,62,37],[149,79],[183,96,57]][i]);
 const covers=city.summary.wild.counts;
 if(mode!=='baseline')assert(!covers.orchard&&!covers.pasture);
 console.log(JSON.stringify({i,homes,total,ms,geometry,covers,maxRSS:process.resourceUsage().maxRSS}));
}
