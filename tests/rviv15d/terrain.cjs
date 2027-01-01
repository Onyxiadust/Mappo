'use strict';
const assert=require('node:assert/strict');
const {opened}=require('../rco01/common.cjs');
const {select}=require('../rco06/rv4-select.cjs');
const input=opened(process.argv[2]);
assert.equal(input.sha256,require('./reference.json').sha256);
const {prefix,suffix}=select(input).cuts;
const api=new Function(prefix+'return {nwTerrainSupports,nwTerrainModel,nwPhysicalEditMeter,nwValidateAreaShape,nwGeometryPointLocation,nwGeometryPolygonsContact,nwSegmentRelation};'+suffix)();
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
  if(enabled)api.nwTerrainModel.landMeter(m,true,{operation:'building-label'});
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
  const m=meter();api.nwTerrainModel.landMeter(m,true,{operation:'building-label'});p.check(a,m);
  assert.equal(p.counts().shapes,a.length*i);
  const other=probe();other.check(a,m);assert.deepEqual(other.counts(),{shapes:a.length,segments:result.segments});
 }
 console.log(JSON.stringify({name,shapes:result.shapes,segments:result.segments,work:result.steps.map(r=>r.work.spent)}));
}
const box=(x,y,w,h)=>[{x,y},{x:x+w,y},{x:x+w,y:y+h},{x,y:y+h}];
const pair=(child=box(1,1,8,8))=>structuredClone(source).map((e,i)=>({...e,geometry:{...e.geometry,polygons:[{outer:i?child:box(0,0,10,10),holes:[]}]}}));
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
 const b=pair();mutate(b);compare(a,b);assert.deepEqual(a,pair());
}
// Results are local to a meter and a bound set of predicates. A different
// operation or an ordinary host still recomputes both shapes.
for(const [qualified,operation] of [[false,'building-label'],[true,'building-height']]){
 const p=probe(),m=meter();
 api.nwTerrainModel.landMeter(m,qualified,{operation});
 assert.equal(api.nwTerrainModel.labelMeter(m),false);
 p.check(a,m);p.check(a,m);assert.equal(p.counts().shapes,4);
}
const probeFault=()=>{
 let shapes=0,armed=true;
 const prepare=api.nwTerrainModel.nwCreateTerrainPreparation({...api,nwValidateAreaShape(...args){
  if(++shapes===2&&armed)throw Error('shape failure');
  return api.nwValidateAreaShape(...args);
 }});
 const m=api.nwTerrainModel.landMeter(meter(),true,{operation:'building-label'});
 assert.throws(()=>prepare(a,m),/shape failure/);
 armed=false;prepare(a,m);assert.equal(shapes,4);
};
probeFault();
// Exercise the exact 70% threshold on crossings, safe interiors and a
// contrasting non-road surface. Both paths must fail on the same work unit.
let samples=0;
const nid=i=>'e:'+'d'.repeat(32)+':'+i;
for(const slope of [undefined,0,70,71,99]){
 const rows=pair();
 if(slope!==undefined)rows[1].payload.slopePercent=slope;
 for(const [kind,x]of [['junction',1],['junction',5],['parcel',.5],['waterBody',.5]]){
  const geometry=kind==='junction'?{kind:'point',position:{x,y:5}}:{kind:'area',polygons:[{outer:box(x,3,1,1),holes:[]}],z:0};
  const subject={id:nid(1),kind,geometry,payload:{waterKind:'lake'}};
  function check(label,limit){
   const m=meter(limit),p=api.nwTerrainModel.nwCreateTerrainPreparation(api);
   if(label)api.nwTerrainModel.landMeter(m,true,{operation:'building-label'});
   try{
    const model=p(rows,m),entities=new Map([...rows,subject].map(e=>[e.id,e]));
    api.nwTerrainSupports(entities,[],model,m,[]);
    return {work:m.snapshot()};
   }catch(e){assert(e.diagnostic,e.stack);return {work:m.snapshot(),error:e.diagnostic,message:e.message}}
  }
  const ref=check(false);
  assert.equal(!!ref.error,x!==5&&(kind==='waterBody'||slope===undefined||slope>70),kind+' '+slope+' '+x);
  for(let n=1;n<=ref.work.spent+1;n++){
   assert.deepEqual(check(true,n),check(false,n));samples++;
  }
 }
}
console.log('PASS',budgets,'paired terrain budgets and',samples,'slope work limits, failure recovery and independent meters');
