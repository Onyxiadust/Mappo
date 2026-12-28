'use strict';
// Time each progress interval in the shipped worker. Use the same terrain,
// roads and buildings on both versions. Do not insert hooks in the product.
const fs=require('node:fs'),assert=require('node:assert/strict');
const {script,sha}=require('../rco01/common.cjs');
const [file,mode='candidate']=process.argv.slice(2),body=fs.readFileSync(file);
assert.equal(sha(body),require(mode==='baseline'?'../rvxvi10/reference.json':'./reference.json').sha256);
const {source}=script(body.toString());
let reply,start,stage,timings,seq=0;
function tick(next){
 const now=performance.now();
 if(stage!=null)timings[stage]=(timings[stage]||0)+(now-start);
 start=now;stage=next;
}
globalThis.DedicatedWorkerGlobalScope=Object;
globalThis.postMessage=data=>{if(data.stage){tick(data.stage[0]);return}reply=structuredClone(data)};
// Offline parity fixture only. Give both workers identical fresh identifiers.
if(process.env.CONTROLLED){
 const Clock=Date;
 globalThis.Date=class extends Clock{
  static now(){return Clock.parse('2026-12-27T12:00:00.000Z')}
  constructor(...args){super(...(args.length?args:[Date.now()]))}
 };
 let ordinal=0;
 globalThis.crypto.getRandomValues=array=>{
  array.fill(0);
  new DataView(array.buffer,array.byteOffset,array.byteLength).setUint32(array.byteLength-4,++ordinal);
  return array;
 };
}
require('node:vm').runInThisContext(process.env.TEST_VARIANT?require('./variants.cjs')(source,process.env.TEST_VARIANT):source);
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
 const archive=process.env.CONTROLLED?sha(city.bytes):undefined;
 const full=process.env.CONTROLLED?sha(Buffer.from(JSON.stringify([doc,city.plan,city.ownership,city.wilderness?.instances],
  (k,v)=>['savedAt','createdAt'].includes(k)?null:v instanceof Map||v instanceof Set?[...v]:v))):undefined;
 const trace=process.argv[5]==='trace'?reply.metrics:undefined;
 console.log(JSON.stringify({i,homes,total,ms,geometry,covers,archive,full,trace,maxRSS:process.resourceUsage().maxRSS}));
}
