// Directly exercise the private canonical writer of each pinned standalone.
// No change to product characters, scope registration or admission logic.
'use strict';
const assert=require('node:assert/strict');
const {opened,sha}=require('../rco01/common.cjs'),{select}=require('../rco06/rv4-select.cjs');
function load(file,pin,extended){
 const bytes=opened(file);assert.equal(bytes.sha256,pin);
 const {prefix,suffix}=select(bytes).cuts;
 const fields='nwPhysicalEditMeter,nwCanonicalWorldBytes,nwProjectRecordEnds,NW_PALETTE_PROJECT_BOUNDS,nwCreateResearchCanonicalScribe,nwWithResearchCanonicalScribe,nwArchiveCanonicalProject,nwEmptyProject';
 return Function(prefix+'return {'+fields+(extended?',nwLabelOrders,nwLabelSections':'')+'};'+suffix)();
}
const apis=[load(process.argv[2],require('../rviv15f/reference.json').sha256,false),load(process.argv[3],require('./reference.json').sha256,true)];
function freeze(o){
 if(o&&typeof o==='object'&&!Object.isFrozen(o)){
  for(const v of Object.values(o))freeze(v);
  Object.freeze(o);
 }
 return o;
}
function town(n){
 const ns='b'.repeat(32),p=apis[0].nwEmptyProject('a'.repeat(32),ns,'Café 河');
 p.world.allocation.namespaces[0].highWater=n;
 p.world.entities=Array.from({length:n},(_,i)=>({
  id:'e:'+ns+':'+(i+1),kind:'building',origin:'authored',
  geometry:{kind:'localArea',polygons:[{outer:[{x:0,y:0},{x:5,y:0},{x:5,y:4},{x:0,y:4}],holes:[]}],
   transform:{x:i*20,y:0,z:0,rotation:0}},
  payload:{functionalClass:'decorative',ports:[],height:3,label:'בית '+i}
 })).reverse();
 return freeze(p);
}
const replace=(p,t,patch)=>freeze({...p,world:{...p.world,entities:p.world.entities.map(e=>e===t?{...e,...patch}:e)}});
function rename(p,t,label){
 const payload={...t.payload,label};if(!label)delete payload.label;
 return replace(p,t,{payload});
}
const limit=16000000;
let comparisons=0,refusals=0,bounds=0;
function pair(base,t){
 const handles=apis.map(api=>{
  const m=api.nwPhysicalEditMeter(limit),token={targetId:t.id};
  const scribe=api.nwCreateResearchCanonicalScribe(base,m,null,token);
  return {api,scribe,token,setup:m.snapshot()};
 });
 assert.deepEqual(handles[0].setup,handles[1].setup);
 assert.equal(handles[0].scribe.retainedBytes,handles[1].scribe.retainedBytes);
 function run(handle,p,n,ordered,foreign){
  const {api,scribe,token}=handle,m=api.nwPhysicalEditMeter(n),stats={calls:0,reused:0,bytes:0};
  try{
   const result=api.nwWithResearchCanonicalScribe(m,scribe,stats,()=>{
    if(ordered)return api.nwArchiveCanonicalProject(p,m);
    return api.nwCanonicalWorldBytes(p,m,true);
   },foreign??token);
   if(ordered)return {ok:true,work:m.snapshot(),ids:result.world.entities.map(e=>e.id),
    fast:api.nwLabelSections?.has(result.world.entities)};
   const {project,nodes,maxDepth}=api.NW_PALETTE_PROJECT_BOUNDS.get(result);
   assert.equal(project,p);
   const ends=api.nwProjectRecordEnds(result);
   assert.equal(ends.length,2+p.world.entities.length+p.world.relations.length);
   return {ok:true,bytes:result,ends,stats,nodes,maxDepth,work:m.snapshot()};
  }catch(e){
   assert(e.diagnostic,e.stack);
   return {ok:false,error:e.diagnostic,message:e.message,work:m.snapshot(),stats};
  }
 }
 function check(p,{n=limit,ordered=false,fast,foreign}={}){
  const [x,y]=handles.map(h=>run(h,p,n,ordered,foreign));
  if(ordered&&y.ok){
   if(fast!==undefined)assert.equal(y.fast,fast);
   delete x.fast;delete y.fast;
  }
  assert.deepEqual(y,x);comparisons++;
  if(!y.ok)refusals++;
  if(y.bytes){
   // Mutating the returned buffer must never affect subsequent calls.
   assert.notEqual(y.bytes,x.bytes);
   y.hash=sha(y.bytes);y.bytes.fill(0);
  }
  return y;
 }
 return {token:handles[1].token,check};
}
for(const base of [town(7),town(8),town(12),freeze(require('../rrs/fixtures/Fernford-RDA-20.mappo.json').project)]){
 const candidates=base.world.entities.filter(e=>e.kind==='building').sort((a,b)=>a.id<b.id?-1:1);
 for(const t of [candidates[0],candidates.at(-1),candidates[2]]){
  const {check,token}=pair(base,t);
  const enough=base.world.entities.length+base.world.relations.length>=8;
  const one=rename(base,t,'東京 🦊 "Église" \\');
  const a=check(one);assert(a.ok);
  assert.equal(check(one).hash,a.hash);
  const order=apis[1].nwLabelOrders.get(token);
  if(enough)assert(order.left&&order.right&&order.relationBytes);
  else assert.equal(order,undefined);
  for(const p of [base,one,rename(base,t,'e\u0301'),rename(base,t,'x'.repeat(80)),rename(base,t,'')]){
   assert(check(p).ok);
   assert(check(p,{ordered:true,fast:enough}).ok);
  }
  const other=candidates.find(e=>e!==t);
  for(const p of [rename(one,other,'Second'),freeze(structuredClone(one)),
   freeze({...one,world:{...one.world,relations:[...one.world.relations]}})]){
   assert(check(p,{ordered:true,fast:false}).ok);
   assert(check(p).ok);
  }
  assert(!check(rename(base,t,'bad\nlabel')).ok);
  assert.equal(check(one).hash,a.hash);
  if(t===candidates[0]){
   const different=pair(base,other);
   assert(different.check(one,{ordered:true,fast:false,foreign:token}).ok);
   assert.equal(different.check(one,{foreign:token}).hash,a.hash);
   for(const p of [base,one]){
    const work=check(p,{ordered:true}).work.spent;
    for(let n=1;n<=work+1;n++){
     assert.equal(check(p,{n,ordered:true}).ok,n>=work);bounds++;
    }
    const total=check(p).work.spent;
    for(const n of [total-1,total,total+1])assert.equal(check(p,{n}).ok,n>=total);
   }
  }
 }
}
console.log(JSON.stringify({pass:true,comparisons,refusals,bounds}));
