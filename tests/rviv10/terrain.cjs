'use strict';
const {api,input,plateaus,world,convert,dry,step,assert,sha}=require('./common.cjs');
const [a,b,mode='controls',...files]=process.argv.slice(2);
const A=api(a,'A'),B=api(b,'B'),apps=[A,B];
const pins=[input(a,'A').sha256,input(b,'B').sha256];
const log=r=>console.log(JSON.stringify(r));
for(const e of apps)e.nwEnableStudioReuse();
const key=(cache,last)=>[!!last&&cache.geography.bands===last.bands,!!last?.hydrology&&cache.geography.hydrology===last.hydrology];
const entries=c=>JSON.parse(Buffer.from(c.bytes).toString()).project.world.entities;
const hash=c=>sha(c.bytes);
const realDate=Date,cryptoObject=globalThis.crypto,secure=cryptoObject.getRandomValues;
function fixed(e,p,tune,cache,only=false){
 let n=0;
 try{
  globalThis.Date=class extends realDate{constructor(...args){super(...(args.length?args:['2026-12-26T12:00:00.000Z']))}};
  cryptoObject.getRandomValues=arr=>{
   assert(arr instanceof Uint8Array&&arr.length===16);arr.fill(0);new DataView(arr.buffer,arr.byteOffset).setUint32(12,++n);return arr;
  };
  return step(e,p,tune,cache,only).city;
 }finally{globalThis.Date=realDate;cryptoObject.getRandomValues=secure}
}
function equal(x,y){
 assert.equal(hash(x),hash(y),'archive bytes');
 assert.deepEqual(x.bands,y.bands);assert.deepEqual(x.channels,y.channels);
 assert.deepEqual(x.summary,y.summary);assert.deepEqual(x.survey,y.survey);
 assert.deepEqual(x.planning,y.planning);assert.deepEqual(x.plan,y.plan);
}
function performanceRun(){
 for(const [label,preset] of [['Plateaus',plateaus],['World',world(A)]]){
  const stores=[{},{}],ids=new Set();
  for(const [i,e] of apps.entries())step(e,convert(e,preset),{},stores[i]);
  for(let j=0;j<10;j++)for(const i of j%2?[1,0]:[0,1]){
   const e=apps[i];
   for(const action of j%2?['reuse','fresh']:['fresh','reuse']){
    const cache=action==='reuse'?stores[i]:{},prior=cache.geography;
    const t=performance.now(),p=convert(e,preset),converted=performance.now()-t;
    const {city,stages}=step(e,p,{},cache),ms=performance.now()-t;
    assert.equal(p.formatVersion,17);assert.equal(city.worldId!==undefined,true);assert(!ids.has(city.worldId));ids.add(city.worldId);
    assert.deepEqual(key(cache,prior),Array(2).fill(action==='reuse'));
    log({pin:pins[i],label,i,j,action,converted,ms,shape:stages[0][1],trace:stages[1][1],check:stages[2][1],bands:city.bands.length,worldId:city.worldId});
   }
  }
 }
}
function controls(){
 const wet=convert(B,plateaus),main=convert(B,world(B)),flip=o=>Object.fromEntries(Object.entries(o).reverse());
 const legacy={...wet,formatVersion:16,water:{count:1,mode:'rivers',width:12,seed:42,locked:false}};
 let n=0;
 function run(label,p,tune,cache,expected){
  const prior=cache.geography,full=fixed(A,p,tune,null),draft=fixed(B,p,tune,cache);
  equal(full,draft);
  const g=cache.geography;assert.deepEqual(Object.keys(g).sort(),['bands','hydrology','landKey','waterKey']);
  if(g.hydrology)assert.deepEqual(Object.keys(g.hydrology).sort(),['report','waters']);
  assert.notEqual(g.bands,draft.bands);
  assert.deepEqual(key(cache,prior),expected,label);
  const items=entries(draft),parents=items.filter(r=>r.payload.parentId);
  // Archive order is canonical by ID. It differs from construction order
  // at double-digit IDs. Resolve parents using the allocated band IDs.
  const byId=new Map(items.map(row=>[row.id,row]));
  const ns=items[0].id.split(':')[1],id=i=>'e:'+ns+':'+(i+1);
  for(const [i,band] of draft.bands.entries()){
   const row=byId.get(id(i));assert.equal(row.kind,'terrainBand');
   assert.equal(row.payload.name,band.name);
   const target=band.parent;
   if(target!==null)assert(Number.isInteger(target)&&target>=0&&target<i&&byId.get(id(target)).kind==='terrainBand');
   assert.equal(row.payload.parentId,target===null?null:id(target));
  }
  const waters=items.filter(r=>r.kind==='waterBody');
  if(p.formatVersion===15)assert.equal(waters.length,0);
  assert.equal(draft.recipe.name,p.name);
  log({label,n:++n,pin:pins[1],archive:hash(draft),expected,parents:parents.length,waters:waters.length});
  return draft;
 }
 const hit=[true,true],cold=[false,false],partial=[true,false];
 const c={};
 const first=run('initial',wet,{},c,cold);
 const saved=structuredClone(c.geography);
 first.bands[0].outer[0].x+=10;
 assert.deepEqual(c.geography,saved);
 run('mutation isolation',wet,{},c,hit);
 run('title',{...wet,name:'Other'}, {},c,hit);
 run('order',{...flip(wet),water:flip(wet.water)}, {},c,hit);
 run('land lock',{...wet,locked:true},{},c,hit);
 run('water lock',{...wet,water:{...wet.water,locked:true}},{},c,hit);
 run('downstream tuning',wet,{treeDensity:30,joining:20,spacing:20,sizes:10,crossings:15,links:10,groveSize:5},c,hit);
 run('disable water',dry(wet),{},c,partial);
 run('same water',wet,{},c,partial);
 run('disable again',dry(wet),{},c,partial);
 run('new water seed',{...wet,water:{...wet.water,seed:6}},{},c,partial);
 run('new dry land',{...dry(wet),seed:14},{},c,cold);
 assert.equal(c.geography.hydrology,null);
 run('wet different land',wet,{},c,cold);
 run('format 16',legacy,{},c,partial);
 run('format 17 restored',wet,{},c,partial);
 run('source replacement',main,{},c,cold);
 run('new session',main,{},{},cold);
 const baseline={};
 fixed(B,wet,{},baseline);
 for(const [k,v]of Object.entries({form:'hills',width:730,height:570,seed:43,intensity:'high',roughness:44}))
  run(k,{...wet,[k]:v},{},{...baseline},cold);
 for(const [k,v]of Object.entries({mode:'mixed',count:1,width:9,seed:17,lakes:2,coasts:1,density:'moderate',shore:'islands'}))
  run('water '+k,{...wet,water:{...wet.water,[k]:v}},{},{...baseline},partial);
 for(const k of ['peaks','height','steepness','cluster'])run('tune '+k,wet,{[k]:20},{...baseline},cold);
 for(const k of ['length','winding','branching','lakeSize','lakePosition'])run('tune '+k,wet,{[k]:20},{...baseline},partial);
 const prior=structuredClone(c.geography);
 for(const p of [{...main,seed:-1},{...main,name:''},{...main,water:{...main.water,width:0}},{...main,extra:1}]){
  assert.throws(()=>step(B,p,{},c));assert.deepEqual(c.geography,prior);
 }
 const x=step(B,main,{},c).city,y=step(B,main,{},c).city;
 const doc=v=>JSON.parse(Buffer.from(v.bytes).toString());
 assert.notEqual(doc(x).documentId,doc(y).documentId);assert.notEqual(x.worldId,y.worldId);
 assert.notEqual(entries(x)[0].id,entries(y)[0].id);
 log({pass:true,n,refused:4,freshIdentities:true,pins});
}
function replay(){
 for(const file of files){
  const rows=require('node:fs').readFileSync(file,'utf8').trim().split('\n').map(JSON.parse);
  assert.equal(rows.length,19);
  const caches=[new Map(),new Map()];
  for(const r of rows){
   assert(pins.includes(r.digest));
   const jobs=r.requests.filter(x=>x.kind==='terrain');
   if(['lock','water-lock'].includes(r.label)){assert.equal(jobs.length,0);continue}
   assert.equal(jobs.length,1,r.label);
   const req=jobs[0],{port,recipe,tune,terrainOnly}=req;
   const hits=[];
   const results=apps.map((e,i)=>{
    if(!caches[i].has(port))caches[i].set(port,{});
    const cache=caches[i].get(port),prior=cache.geography;
    const city=fixed(e,recipe,tune,cache,terrainOnly);
    const [land,water]=key(cache,prior);
    hits.push({land,water:recipe.formatVersion===17?water:null});
    return city;
   });
   equal(...results);
   if(['rename','reorder'].includes(r.label)){
    assert.equal(hits[0].water,false);assert.equal(hits[1].water,true);assert(hits[1].land);
   }else if(r.label==='rivers'){
    // This replacement also restores the previous title and key order.
    // It changes only the water inputs, so require a fresh water trace.
    assert.deepEqual(hits,[{land:false,water:false},{land:true,water:false}]);
   }else assert.deepEqual(hits[0],hits[1]);
   if(r.label==='reopen'){assert.equal(port,2);assert(!hits[1].land)}
   log({file,label:r.label,port,hits,hash:hash(results[0]),stages:req.stages});
  }
 }
}
if(mode==='score')performanceRun();else if(mode==='replay')replay();else controls();
