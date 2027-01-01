// node --expose-internals tests/batch11/world.cjs HTML SHA256
'use strict';
const assert=require('node:assert/strict');
const {opened}=require('../rco01/common.cjs');
const {select}=require('../rco06/rv4-select.cjs');
const [file,pin]=process.argv.slice(2),input=opened(file);
assert.equal(input.sha256,pin);
const {prefix,suffix}=select(input).cuts;
const {nwPrepareTerrainBands:prepare,nwPropertySurvey:survey,terraceRule}=new Function(prefix+
 'return {nwPrepareTerrainBands,nwPropertySurvey,terraceRule};'+suffix)();
const pt=(x,y)=>({x,y}),key=n=>'e:40a550eb0b31e5d55c277b3cf084db28:'+n;
const box=(x,y,w,h)=>[{outer:[pt(x,y),pt(x+w,y),pt(x+w,y+h),pt(x,y+h)],holes:[]}];
function band(n,parentId,deltaMm,polygons,slopePercent){
 return {id:key(n),kind:'terrainBand',origin:'authored',geometry:{kind:'area',z:0,polygons},
  payload:{name:'Tier',deltaMm,parentId,...(slopePercent==null?{}:{slopePercent})}};
}
const root=band(1,null,20000,box(0,0,120,120));
const pit=s=>band(2,root.id,-5000,box(40,40,40,40),s);
for(const slope of [0,30,70,71,99,undefined]){
 const rows=[root,pit(slope)];
 for(const bands of [rows,rows.slice().reverse()]){
  const model=prepare(bands);
  const read=x=>model.surface(pt(x,60),undefined,true);
  const width=slope<=70?45*(1-.91*slope/100)**1.45+1:0;
  for(const x of [-1,0,10,35,39,40,41,80,81,120,121]){
   const raw=model.surface(pt(x,60));
   const full=read(x),{effectiveHeightMm,...contour}=full;
   assert(Object.isFrozen(full));assert.deepEqual(contour,raw);
   assert(!Object.hasOwn(raw,'effectiveHeightMm'));
   const d=Math.max(0,40-x,x-80),t=width?Math.min(1,d/width):1;
   const expected=(x>=0&&x<=120?20000:0)-(d===0?5000:5000*(1-t)**2*(1+2*t));
   assert(Math.abs(effectiveHeightMm-expected)<1e-8,JSON.stringify({slope,x,expected,effectiveHeightMm}));
  }
  assert.throws(()=>read(Infinity));
 }
}
const home=x=>({id:key(3),kind:'building',geometry:{kind:'localArea',polygons:box(0,0,5,5),transform:{x,y:53,z:0,rotation:0}}});
for(const [x,blocked] of [[40.1,true],[40.499,true],[40.501,false],[41,false]]){
 const b=home(x),before={entities:[root,pit(70),b]},after={entities:[root,pit(71),b]};
 if(blocked)assert.throws(()=>terraceRule(before,after),e=>e.diagnostic.code==='GEOMETRIC_CONFLICT');
 else assert.doesNotThrow(()=>terraceRule(before,after));
 assert.doesNotThrow(()=>terraceRule(after,before));
}
console.log('PASS 132 nested terrain samples, exact raw query shape, signed shoulders and setback transitions');

// Survey a bent deck split across two carriers in both directions.
const parcel={id:key(4),kind:'parcel',geometry:{polygons:box(0,0,30,30)}};
const junction=(id,x,y)=>({id:key(id),kind:'junction',geometry:{position:pt(x,y)}});
const road=(id,a,b)=>({id:key(id),kind:'road',geometry:{interior:[]},payload:{startId:key(a),endId:key(b),width:2}});
const network=[parcel,junction(5,0,15),junction(6,15,15),junction(7,15,30),road(8,5,6),road(9,6,7)];
const interval=(id,fromDistance,toDistance)=>({carrierId:key(id),fromDistance,toDistance});
const deck=intervals=>({id:key(10),kind:'bridgeSpan',geometry:{intervals},payload:{deckWidth:8}});
const query=(entities,relations=[])=>survey({world:{entities,relations}},parcel.id,1);
const ordinary=query(network);
const a=query([...network,deck([interval(8,6,15),interval(9,0,8)])]);
const b=query([...network,deck([interval(9,8,0),interval(8,15,6)])]);
assert.deepEqual(a.cells,b.cells);assert.equal(a.clearSpan,b.clearSpan);
const inside=ordinary.cells.filter(({x,y})=>{
 const d1=Math.hypot(x-Math.max(6,Math.min(x,15)),y-15);
 const d2=Math.hypot(x-15,y-Math.max(15,Math.min(y,23)));
 return Math.min(d1,d2)>4+ordinary.step*Math.SQRT1_2;
});
assert(inside.length>0&&inside.length<ordinary.cells.length);
assert.deepEqual(a.cells,inside);assert.equal(a.open,inside.length*.25);
console.log('PASS sliced and reversed deck intervals, round ends and overlap',ordinary.open,a.open);

// The final leg, not the first leg or the chord, defines a bent drive's front.
const building=home(10);building.geometry.transform.y=12;
const points=[pt(12,12),pt(12,6),pt(22,6)];
function drive(reverse){
 const path={id:key(11),kind:'accessPath',geometry:{points:reverse?[...points].reverse():points},payload:{width:1}};
 const relations=[
  {kind:'access-binding',sourceId:building.id,targetId:path.id,payload:{providerPort:{end:reverse?'end':'start'}}},
  {kind:'connection',sourceId:path.id,targetId:key(12),payload:{sourcePort:{end:reverse?'start':'end'}}},
 ];
 const original=JSON.stringify(path);
 const result=query([parcel,building,path,junction(13,23,0),junction(14,23,30),road(12,13,14)],relations);
 assert.equal(JSON.stringify(path),original);
 return result;
}
const normal=drive(false),reversed=drive(true);
assert.deepEqual(normal.front,pt(1,0));
for(const k of ['front','zones','cells','open','clearSpan','buildings'])assert.deepEqual(normal[k],reversed[k]);
console.log('PASS reversed bent driveway and unchanged stored geometry',pin);
