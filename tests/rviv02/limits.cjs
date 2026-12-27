'use strict';
const assert=require('node:assert/strict');
const {opened}=require('../rco01/common.cjs');
const {select}=require('../rco06/rv4-select.cjs');
const input=opened(process.argv[2]);
assert.equal(input.sha256,require('./reference.json').sha256);
const {prefix,suffix}=select(input).cuts;
const api=new Function(prefix+'return {nwRetainHistory,nwHistoryStorage,nwPackFluentHistoryBytes,nwHistoryMatchesBytes,nwUnpackHistoryBytes,nwTerrainModel,nwPhysicalEditMeter,nwValidateAreaShape,nwGeometryPointLocation,nwGeometryPolygonsContact,nwSegmentRelation};'+suffix)();
const meter=(n=16000000)=>api.nwPhysicalEditMeter(n);
const bands=name=>require('../rrs/fixtures/'+name+'.mappo.json').project.world.entities.filter(e=>e.kind==='terrainBand');
const source=bands('Fernford-RDA-20');
const probe=()=>{
 let shapes=0,segments=0;
 const check=api.nwTerrainModel.nwCreateTerrainPreparation({...api,
  nwValidateAreaShape(...args){shapes++;return api.nwValidateAreaShape(...args)},
  nwSegmentRelation(...args){segments++;return api.nwSegmentRelation(...args)}
 });
 return {check,counts:()=>({shapes,segments})};
};
function run(rows,second,enabled,limit){
 const m=meter(limit),p=probe();
 const steps=[];
 for(const input of [rows,second]){
  if(enabled)api.nwTerrainModel.replayMeter(m);
  try{steps.push({value:p.check(input,m).bands,work:m.snapshot()})}
  catch(e){assert(e.diagnostic,e.stack);steps.push({error:e.diagnostic,message:e.message,work:m.snapshot()});break}
 }
 return {steps,...p.counts()};
}
function compare(a,b,n){
 const normal=run(a,b,false,n),replay=run(a,b,true,n);
 assert.deepEqual(replay.steps,normal.steps);
 return replay;
}
for(const name of ['Westmarch-RV5-06','Fernford-RDA-20','Old-Trails-RDA-15A']){
 const a=bands(name),b=structuredClone(a);
 const result=compare(a,b);
 assert(result.steps[1].value);assert.equal(result.shapes,a.length);
 assert.equal(result.segments,name.startsWith('Fernford')?0:196);
 const p=probe();
 for(let i=1;i<=2;i++){
  const m=meter();api.nwTerrainModel.replayMeter(m);p.check(a,m);
  assert.equal(p.counts().shapes,a.length*i);
  const other=probe();other.check(a,m);assert.deepEqual(other.counts(),{shapes:a.length,segments:result.segments});
 }
 console.log(JSON.stringify({name,shapes:result.shapes,segments:result.segments,work:result.steps.map(r=>r.work.spent)}));
}
const box=(x,y,w,h)=>[{x,y},{x:x+w,y},{x:x+w,y:y+h},{x,y:y+h}];
const pair=(child=box(1,1,8,8))=>source.map((e,i)=>({...e,geometry:{...e.geometry,polygons:[{outer:i?child:box(0,0,10,10),holes:[]}]}}));
const a=pair();
let budgets=0;
for(const b of [pair(),pair(box(2,2,3,3)),pair(box(0,1,4,4)),pair(box(8,2,5,5)),pair(box(15,15,2,2)),pair(box(1,1,0,0)),pair().reverse()]){
 const limit=compare(a,b).steps[1].work.spent;
 for(let n=1;n<=limit+1;n++){compare(a,b,n);budgets++}
}
for(const mutate of [
 v=>v[1].payload.parentId=null,v=>v[1].payload.parentId=v[1].id,
 v=>v[1].id=v[0].id,v=>v[0].payload.deltaMm=0,
 v=>v[0].payload.deltaMm++,v=>v[1].geometry.polygons[0].outer[0].x=NaN
]){
 const b=pair();mutate(b);compare(a,b);
}
const cap=16777216,retain=(items,m=meter())=>api.nwRetainHistory(items,m,32,cap);
const entry=bytes=>({themeEdit:true,bytes});
const tooMuch=e=>e.diagnostic?.code==='RESOURCE_EXHAUSTED';
const full=entry(cap);
assert.equal(retain([full]).total,cap);
assert.deepEqual(retain([entry(1),full]).history,[full]);
assert.throws(()=>retain([entry(cap+1)]),tooMuch);
const items=Array.from({length:33},(_,i)=>entry(i+1));
assert.deepEqual(retain(items).history,items.slice(1));
assert.throws(()=>retain(items,meter(1)),tooMuch);
const data=Uint8Array.from({length:20000},(_,i)=>i%197),edited=data.slice();edited[9999]^=1;
const packed=api.nwPackFluentHistoryBytes(data,edited,[],meter());
const size=api.nwHistoryStorage([{packed}],meter(),true).bytes;
assert.equal(retain([entry(1),entry(cap-size),{packed}]).total,cap);
for(const [side,bytes] of [data,edited].entries()){
 assert.deepEqual(api.nwUnpackHistoryBytes(packed,side,meter()),bytes);
 assert(api.nwHistoryMatchesBytes(packed,side,bytes,meter()));
 assert(!api.nwHistoryMatchesBytes(packed,side,side?data:edited,meter()));
 assert.throws(()=>api.nwHistoryMatchesBytes(packed,side,bytes,meter(1)),tooMuch);
}
console.log('PASS replay limits, ring changes, isolation, byte and entry eviction, exhaustion and',budgets,'work limits');
