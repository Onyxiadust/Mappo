// Exercise the emitted terrain factory on the same detached rings, with
// independently created label and ordinary meters. Keep the predicate real.
'use strict';
const assert=require('node:assert/strict');
const {opened}=require('../rco01/common.cjs');
const {select}=require('../rco06/rv4-select.cjs');
const input=opened(process.argv[2]);
assert.equal(input.sha256,require('./reference.json').sha256);
const {prefix,suffix}=select(input).cuts;
const api=new Function(prefix+'return {nwTerrainModel,nwPhysicalEditMeter,nwValidateAreaShape,nwGeometryPointLocation,nwGeometryPolygonsContact,nwSegmentRelation};'+suffix)();
const label={operation:'building-label'};
function run(rows,enabled,limit=16000000,intent=label){
 const m=api.nwPhysicalEditMeter(limit);
 assert.equal(api.nwTerrainModel.landMeter(m,enabled,intent),m);
 let exact=0;
 const prepare=api.nwTerrainModel.nwCreateTerrainPreparation({
  ...api,nwSegmentRelation(a,b,c,d,m){
   exact++;return api.nwSegmentRelation(a,b,c,d,m);
  }
 });
 let result;
 try{result={bands:prepare(rows,m).bands}}
 catch(error){assert(error.diagnostic,error.stack);result={error:error.diagnostic,message:error.message}}
 return {result,work:m.snapshot(),exact};
}
const from=doc=>doc.project.world.entities.filter(e=>e.kind==='terrainBand');
const source=from(require('../rrs/fixtures/Fernford-RDA-20.mappo.json'));
const compare=(rows,limit)=>{
 const before=run(rows,false,limit),after=run(rows,true,limit);
 assert.deepEqual(after.result,before.result);
 assert.deepEqual(after.work,before.work);
 assert(after.exact<=before.exact);
 return [before,after];
};
for(const [name,rows,count,overlap] of [
 ['Fernford',source,252,0],
 ['Westmarch',from(require('../rrs/fixtures/Westmarch-RV5-06.mappo.json')),93839,196],
 ['Old Trails',from(require('../rrs/fixtures/Old-Trails-RDA-15A.mappo.json')),93839,196]
]){
 const [a,b]=compare(rows);
 assert.equal(a.result.bands.length,rows.length);
 assert.equal(a.exact,count);assert.equal(b.exact,overlap);
 assert.deepEqual(run(rows,true,16000000,{operation:'building-height'}),a);
 assert.deepEqual(run(rows,false),a);
 console.log(JSON.stringify({name,work:a.work.spent,reference:a.exact,label:b.exact}));
}
const p=(x,y)=>({x,y}),box=(x,y,w,h)=>[p(x,y),p(x+w,y),p(x+w,y+h),p(x,y+h)];
const rings=(outer,inner)=>source.map((e,i)=>({...e,geometry:{...e.geometry,polygons:[{outer:i?inner:outer,holes:[]}]}}));
const parent=box(0,0,10,10);
let budgets=0;
for(const [name,rows,ok] of [
 ['inside',rings(parent,box(1,1,8,8)),true],
 ['near',rings(parent,box(Number.EPSILON,1,5,5)),true],
 ['tangent',rings(parent,[p(1,3),p(0,2),p(1,1)]),false],
 ['overlap',rings(parent,box(0,1,4,4)),false],
 ['cross',rings(parent,box(8,2,4,4)),false],
 ['outside',rings(parent,box(13,2,4,4)),false],
 ['concave',rings([p(0,0),p(10,0),p(10,10),p(5,4),p(0,10)],box(1,1,2,2)),true],
 ['oblique',rings([p(0,5),p(5,0),p(10,5),p(5,10)],box(4,4,2,2)),true],
 ['broken',rings(parent,[p(1,1),p(5,1),p(5,1),p(1,6)]),false]
]){
 const [a]=compare(rows);assert.equal(!!a.result.bands,ok,name);
 // Exhaust each individual unit through both disjoint runs and actual contacts.
 for(let n=1;n<=a.work.spent+1;n++){compare(rows,n);budgets++}
}
const bad=structuredClone(source);
bad[1].id=bad[0].id;
assert.match(compare(bad)[0].result.message,/duplicate terrain ID/);
const detached=structuredClone(source);
const first=run(detached,true);
detached[1].geometry.polygons[0].outer[0].x+=100;
assert(!compare(detached)[0].result.bands);
assert.deepEqual(run(source,true),first);
console.log('PASS exact contact, isolated meter, invalid input and',budgets,'work limits');
