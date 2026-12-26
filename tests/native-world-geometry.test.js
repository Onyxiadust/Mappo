import test from 'node:test';
import assert from 'node:assert/strict';
import { nwEmptyProject,nwCreateStructureMeter } from '../src/native/world-structure.js';
import { nwOrientation,nwSegmentRelation,nwValidateGeometry,nwValidateRoadCorridorContact,nwRoadTerminalDegrees } from '../src/native/world-geometry.js';
const ns='0123456789abcdef0123456789abcdef',wn='fedcba9876543210fedcba9876543210',id=n=>'e:'+ns+':'+n;
const p=(x,y)=>({x,y}),xyz=(x,y)=>({x,y,z:0});
const rect=(x,y,w,h)=>[p(x,y),p(x+w,y),p(x+w,y+h),p(x,y+h)];
const poly=(outer,holes=[])=>({outer,holes});
function fixture(){return nwEmptyProject(wn,ns,'Geometry');}
function add(f,kind,geometry,payload){
 const w=f.world,n=++w.allocation.namespaces[0].highWater;
 const e={id:id(n),kind,origin:'generated',geometry,payload};w.entities.push(e);return e;
}
function junction(f,x,y){return add(f,'junction',{kind:'point',position:xyz(x,y)},{});}
function road(f,a,b,interior=[],width=6){return add(f,'road',{kind:'path',interior},{startId:a.id,endId:b.id,width,class:'ordinary',rights:'public'});}
function land(f,ps,kind='parcel'){return add(f,kind,{kind:'area',z:0,polygons:ps},kind==='parcel'?{role:'independent'}:kind==='region'?{role:'conceptual'}:{});}
function building(f,x,y,ps=[poly(rect(0,0,4,4))],rotation=0){
 return add(f,'building',{kind:'localArea',polygons:ps,transform:{x,y,z:0,rotation}},{functionalClass:'decorative',height:3,ports:[]});
}
function base(){const f=fixture(),a=junction(f,0,0),b=junction(f,20,0);road(f,a,b);return {f,a,b};}
test('filtered orientation handles exact sign, near collinearity and underflow',()=>{
 assert.equal(nwOrientation(p(0,0),p(1,0),p(0,1)),1);
 assert.equal(nwOrientation(p(0,0),p(1,0),p(0,-1)),-1);
 assert.equal(nwOrientation(p(99990,99990),p(99991,99991),p(99992,99992)),0);
 assert.equal(nwOrientation(p(0,0),p(Number.MIN_VALUE,0),p(0,Number.MIN_VALUE)),1);
 assert.equal(nwOrientation(p(0,0),p(1,1),p(2,2+Number.EPSILON*2)),1);
 assert.throws(()=>nwOrientation(p(Infinity,0),p(0,0),p(1,1)),/coordinate/);
});
test('native predicate preserves calibrated intersection classifications across scales and permutations',()=>{
 let cases=0;
 for(const o of [0,1000,99990])for(const s of [0.00001,0.001,0.01,1]){
  const q=(x,y)=>p(o+x*s,o+y*s);
  for(const [a,b,c,d,expected] of [
   [q(0,0),q(2,2),q(0,2),q(2,0),'cross'],
   [q(0,0),q(2,0),q(2,0),q(3,1),'touch'],
   [q(0,0),q(2,0),q(1,0),q(3,0),'overlap'],
   [q(0,0),q(2,0),q(0,0.001),q(2,0.001),'disjoint'],
   [q(0,0),q(2,0),q(1,-0.001),q(1,0.001),'cross'],
   [q(0,0),q(2,0),q(3,0),q(4,0),'disjoint']
  ]){
   assert.equal(nwSegmentRelation(a,b,c,d),expected);
   assert.equal(nwSegmentRelation(c,d,a,b),expected);
   assert.equal(nwSegmentRelation(b,a,d,c),expected);cases++;
  }
 }
 assert.equal(cases,72);
});
test('native geometry permits independent land, conceptual overlap, dead ends and compatible junctions',()=>{
 const {f,b}=base();
 land(f,[poly(rect(2,-2,8,14))]);land(f,[poly(rect(-5,-5,40,30))],'settlement');
 land(f,[poly(rect(0,0,12,12))],'region');land(f,[poly(rect(4,4,12,12))],'region');
 road(f,b,junction(f,20,20));building(f,5,5);
 const before=structuredClone(f),r=nwValidateGeometry(f);
 assert.equal(r.stage,'geometry');assert.equal(r.roads,2);assert.equal(r.buildings,1);assert.deepEqual(f,before);
 f.world.entities.reverse();assert.equal(nwValidateGeometry(f).entityCount,r.entityCount);
});
test('native rings accept concavity, holes, multipart and distant local geometry',()=>{
 const f=fixture();
 land(f,[poly([p(0,0),p(10,0),p(10,10),p(6,10),p(6,5),p(0,5)]),poly(rect(20,0,3,4))]);
 land(f,[poly(rect(40,40,20,20),[rect(45,45,5,5).reverse()])]);
 land(f,[poly(rect(99990,99990,0.02,0.02))]);
 building(f,90,90,[poly(rect(0,0,4,4))],0.7);
 assert.equal(nwValidateGeometry(f).buildings,1);
});
test('native rings refuse winding, repeated vertices, crossing, holes and multipart conflicts',()=>{
 const cases=[
 [poly(rect(0,0,10,10).reverse())],
 [poly([...rect(0,0,10,10),p(0,0)])],
 [poly([p(0,0),p(5,5),p(0,5),p(4,0)])],
 [poly(rect(0,0,10,10),[rect(8,8,4,4).reverse()])],
 [poly(rect(0,0,10,10),[rect(0,2,3,3).reverse()])],
 [poly(rect(0,0,10,10),[rect(2,2,4,4).reverse(),rect(3,3,2,2).reverse()])],
 [poly(rect(0,0,10,10),[rect(2,2,3,3)])],
 [poly(rect(0,0,10,10)),poly(rect(9,9,3,3))],
 [poly(rect(0,0,10,10)),poly(rect(2,2,3,3))],
 [poly(rect(0,0,0.001,1))]
 ];
 for(const ps of cases){const f=fixture();land(f,ps);assert.throws(()=>nwValidateGeometry(f),/Native world geometry/);}
});
test('road crossings, overlap, false shared endpoints and self-crossing paths refuse',()=>{
 for(const [a,b,interior] of [[xyz(10,-10),xyz(10,10),[]],[xyz(10,0),xyz(30,0),[]],[xyz(20,0),xyz(20,10),[]]]){
  const {f}=base();road(f,junction(f,a.x,a.y),junction(f,b.x,b.y),interior);
  assert.throws(()=>nwValidateGeometry(f),/shared junction/);
 }
 const {f,b}=base();road(f,b,junction(f,30,0),[xyz(25,5),xyz(25,-5),xyz(22,5)]);
 assert.throws(()=>nwValidateGeometry(f),/non-simple path/);
 const same=fixture();road(same,junction(same,0,0),junction(same,0,0));
 assert.throws(()=>nwValidateGeometry(same),/edge below/);
});
test('road occupancy checks physical width, not just centerline; near misses remain valid',()=>{
 for(const y of [2.9,3,-1]){
  const {f}=base();building(f,5,y);
  assert.throws(()=>nwValidateGeometry(f),/road intersects building/);
 }
 const {f}=base();building(f,5,3.0001);assert.equal(nwValidateGeometry(f).buildings,1);
 const g=fixture();road(g,junction(g,0,0),junction(g,10,0));building(g,10.5,1,[poly(rect(0,0,1,1))]);
 assert.throws(()=>nwValidateGeometry(g),/road intersects building/);
});
test('building overlap/contact rejects but a building inside a courtyard hole is independent',()=>{
 for(const x of [2,4]){const f=fixture();building(f,0,0);building(f,x,0);assert.throws(()=>nwValidateGeometry(f),/building overlap/);}
 const f=fixture();building(f,0,0,[poly(rect(0,0,20,20),[rect(4,4,12,12).reverse()])]);building(f,7,7);
 assert.equal(nwValidateGeometry(f).buildings,2);
 const g=fixture();building(g,99999,0);assert.throws(()=>nwValidateGeometry(g),/coordinate outside/);
});
test('geometry uses the shared structure meter and fails before budget overflow without mutation',()=>{
 const {f}=base();building(f,5,5);const original=structuredClone(f),r=nwValidateGeometry(f);
 assert(r.work.spent>0);
 assert.equal(nwValidateGeometry(f,nwCreateStructureMeter(r.work.spent)).work.remaining,0);
 const m=nwCreateStructureMeter(r.work.spent-1);
 assert.throws(()=>nwValidateGeometry(f,m),/work exhausted/);
 assert(m.snapshot().remaining>=0);assert.deepEqual(f,original);
});

 
// CW-1 witnesses are independent of the width transaction guard. They use
// authoritative native records and the same exact predicates and treasury.
function cwCheck(f,a,b,m){
 const es=new Map(f.world.entities.map(e=>[e.id,e]));
 return nwValidateRoadCorridorContact(a,b,es,m);
}
test('CW-1 unequal width straight, bent, T, Y and X junction contact is local and direction independent',()=>{
 const layouts=[
  [[-40,0],[40,0]],
  [[-40,0],[30,25]],
  [[-40,0],[40,0],[0,40]],
  [[-40,-25],[40,-25],[0,40]],
  [[-40,0],[40,0],[0,-40],[0,40]],
  [[40,0],[40,12]]
 ];
 for(const layout of layouts){
  const f=fixture(),j=junction(f,0,0);
  const roads=layout.map(([x,y],i)=>{
   const k=junction(f,x,y);
   return i%2?road(f,k,j,[],10):road(f,j,k,[],4);
  });
  assert.equal(nwValidateGeometry(f).roads,roads.length);
  for(let i=0;i<roads.length;i++)for(let k=i+1;k<roads.length;k++){
   assert.doesNotThrow(()=>cwCheck(f,roads[i],roads[k]));
   assert.doesNotThrow(()=>cwCheck(f,roads[k],roads[i]));
  }
 }
 // Approximation of the reported bent connected road, not the owner's archive.
 const f=fixture(),j=junction(f,0,0);
 const a=road(f,j,junction(f,60,20),[xyz(35,0)],8);
 const b=road(f,junction(f,0,-40),j,[],4);
 assert.doesNotThrow(()=>cwCheck(f,a,b));
 assert.doesNotThrow(()=>cwCheck(f,b,a));
});
test('CW-1 acute or short junction approaches require witnessed separation before the next vertex',()=>{
 for(const [x,y] of [[40,2],[2,0],[0,4]]){
  const f=fixture(),j=junction(f,0,0);
  const a=road(f,j,junction(f,40,0),[],4);
  // For the short collinear example use an opposite ray, not centreline overlap.
  const b=road(f,j,junction(f,x===2?-2:x,y),[],4);
  assert.equal(nwValidateGeometry(f).roads,2);
  assert.throws(()=>cwCheck(f,a,b),/junction corridor contact reaches a non-shared vertex/);
  assert.throws(()=>cwCheck(f,b,a),/junction corridor contact reaches a non-shared vertex/);
 }
 // A first short segment that turns away is not a proof of local escape.
 const f=fixture(),j=junction(f,0,0);
 const a=road(f,j,junction(f,40,0),[],4);
 const b=road(f,j,junction(f,0,40),[xyz(0,2)],4);
 assert.throws(()=>cwCheck(f,a,b),/junction corridor contact reaches a non-shared vertex/);
});
test('CW-1 rejects recontact, unrelated touch, crossing, overlap and physical near misses inside corridor',()=>{
 {
  const f=fixture(),j=junction(f,0,0);
  const a=road(f,j,junction(f,40,0),[],4);
  const b=road(f,j,junction(f,30,3),[xyz(0,25),xyz(30,25)],4);
  assert.equal(nwValidateGeometry(f).roads,2);
  assert.throws(()=>cwCheck(f,a,b),/outside permitted shared junction/);
  assert.throws(()=>cwCheck(f,b,a),/outside permitted shared junction/);
 }
 for(const [x1,y1,x2,y2] of [[5,4,35,4],[5,3,35,3],[40,0,40,20],[20,-10,20,10],[10,0,30,0]]){
  const f=fixture(),a=road(f,junction(f,0,0),junction(f,40,0),[],4);
  const b=road(f,junction(f,x1,y1),junction(f,x2,y2),[],4);
  assert.throws(()=>cwCheck(f,a,b),/outside permitted shared junction/);
 }
 const f=fixture(),a=road(f,junction(f,0,0),junction(f,40,0),[],4);
 const b=road(f,junction(f,5,4.001),junction(f,35,4.001),[],4);
 assert.doesNotThrow(()=>cwCheck(f,a,b));
});
test('CW-1 consumes the caller treasury deterministically and never mutates records',()=>{
 const f=fixture(),j=junction(f,0,0),a=road(f,j,junction(f,40,0),[],8),b=road(f,j,junction(f,0,40),[],4);
 const before=structuredClone(f),m=nwCreateStructureMeter();
 cwCheck(f,a,b,m);const spent=m.snapshot().spent;
 assert(spent>0);
 const exact=nwCreateStructureMeter(spent);cwCheck(f,a,b,exact);assert.equal(exact.snapshot().remaining,0);
 const insufficient=nwCreateStructureMeter(spent-1);
 assert.throws(()=>cwCheck(f,a,b,insufficient),/work exhausted/);
 assert.deepEqual(f,before);
});


test('junction-local dead-end cap requires actual incidence, straight geometry and open rays',()=>{
 const f=fixture(),j=junction(f,0,0),a=road(f,j,junction(f,40,0),[],4),end=junction(f,0,2),b=road(f,j,end,[],4);
 const es=()=>new Map(f.world.entities.map(e=>[e.id,e]));
 const check=(a,b)=>{const m=nwCreateStructureMeter(),e=es();return nwValidateRoadCorridorContact(a,b,e,m,nwRoadTerminalDegrees(e,m));};
 nwValidateGeometry(f);assert.doesNotThrow(()=>check(a,b));assert.doesNotThrow(()=>check(b,a));
 // A genuine second incident road at the short terminal cannot use cap permission.
 const c=road(f,end,junction(f,0,20),[],4);assert.throws(()=>check(a,b),/non-shared vertex/);
 f.world.entities=f.world.entities.filter(e=>e.id!==c.id);
 end.geometry.position=xyz(2,.2);assert.throws(()=>check(a,b),/non-shared vertex/);
 end.geometry.position=xyz(0,20);b.geometry.interior=[xyz(0,2)];assert.doesNotThrow(()=>check(a,b));
 // Actual bend returns close to the first road after escaping the local disc.
 end.geometry.position=xyz(30,3);b.geometry.interior=[xyz(0,2),xyz(0,20),xyz(30,20)];
 assert.throws(()=>check(a,b),/non-shared vertex|outside permitted shared junction/);
});

test('Inactive native F compact actual2Klayout preserves all six lifecycles and original independent law',async()=>{
 const {inactiveFRuntime}=await import('../scripts/development/native-inactive-f.mjs'),{measureCoronationLayout}=await import('../scripts/development/royal-coronation.mjs'),r=await measureCoronationLayout('compact',{runtime:inactiveFRuntime});assert.equal(r.status,'passed');assert.equal(r.rows.length,6);for(const x of r.rows){assert.equal(x.status,'passed',x.id);assert.equal(x.independent.status,'passed');assert.equal(x.work.review.limit,2000000);assert.equal(x.work.apply.limit,4000000);for(const k of ['undoWork','redoWork']){assert(x[k].success);assert.equal(x[k].limit,4000000);}}console.log('NATIVE_F_LAYOUT '+JSON.stringify(r));
});

import {nwCheckTerrainOccupancy,nwValidateGeometry as nwVerifyOccupiedGeometry} from '../src/native/engine/world-geometry.js';
import {nwPrepareTerrainBands,nwTerrainMetres,nwTerrainRelativeMm} from '../scripts/development/royal-elevation-model.mjs';
const ep=(x,y)=>({x,y});
const er=(x,y,w,h)=>[ep(x,y),ep(x+w,y),ep(x+w,y+h),ep(x,y+h)];
const eid=n=>'e:0123456789abcdef0123456789abcdef:'+n;
const eb=(n,outer,deltaMm,parentId=null)=>({id:eid(n),kind:'terrainBand',origin:'authored',geometry:{kind:'area',z:0,polygons:[{outer,holes:[]}]},payload:{name:'Band '+n,parentId,deltaMm}});
const eqSurface=(model,x,y,bandId,heightMm)=>assert.deepEqual(model.surface(ep(x,y)),{kind:'surface',bandId,heightMm});
test('elevation detached signed millimetres and nested cliff queries',async()=>{
 const {verifyTerrainHost}=await import('../scripts/development/royal-elevation-host-proof.mjs');
 await verifyTerrainHost();
 const rows=[eb(1,er(0,0,100,100),25000),eb(2,er(20,20,60,60),35000,eid(1)),eb(3,er(40,40,20,20),-20000,eid(2)),eb(4,er(150,0,20,20),-10000),eb(5,er(155,5,10,10),10000,eid(4))];
 const before=structuredClone(rows),model=nwPrepareTerrainBands(rows);assert.deepEqual(rows,before);
 eqSurface(model,-1,0,null,0);eqSurface(model,10,10,eid(1),25000);eqSurface(model,30,30,eid(2),60000);eqSurface(model,50,50,eid(3),40000);eqSurface(model,151,1,eid(4),-10000);eqSurface(model,160,10,eid(5),0);
 assert.deepEqual(model.surface(ep(20,30)),{kind:'cliff',bandId:eid(2),parentId:eid(1),parentHeightMm:25000,bandHeightMm:60000});
 assert.equal(nwTerrainRelativeMm(60000,25000),35000);assert.equal(nwTerrainMetres('-0.001'),-1);assert.equal(nwTerrainMetres('100000.000'),100000000);
 for(const text of ['0.0001','NaN','Infinity','1e3','100000.001','-100000.001',' 1',''])assert.throws(()=>nwTerrainMetres(text));
 assert.throws(()=>nwTerrainRelativeMm(100000000,-100000000));
 // The query view owns immutable copies and is invariant to roster order.
 rows[0].payload.deltaMm=1;eqSurface(model,10,10,eid(1),25000);
 const restored=nwPrepareTerrainBands(JSON.parse(JSON.stringify(model.bands)).reverse());assert.deepEqual(restored.bands,model.bands);eqSurface(restored,50,50,eid(3),40000);
});
test('elevation detached strict hierarchy and invalid topology',()=>{
 // RE-01B: inspect the same final candidate in either insertion order.
 const plateau=eb(99,er(0,0,10,10),-1000);
 function occupancy(make,conflict=true){
  const f=fixture(),object=make(f),before=JSON.stringify(f);
  for(const rows of [[plateau,...f.world.entities],[...f.world.entities,plateau]]){
   const map=new Map(rows.map(e=>[e.id,e])),meter=nwCreateStructureMeter();
   const run=()=>nwCheckTerrainOccupancy(map,meter);
   if(conflict)assert.throws(run,error=>error.diagnostic?.code==='GEOMETRIC_CONFLICT'&&error.diagnostic.affectedRecordIds.includes(object.id)&&error.diagnostic.affectedRecordIds.includes(plateau.id));
   else run();
   assert.throws(()=>nwCheckTerrainOccupancy(map,nwCreateStructureMeter(meter.snapshot().spent-1)),error=>error.diagnostic?.code==='RESOURCE_EXHAUSTED');
  }
  assert.equal(JSON.stringify(f),before);
 }
 occupancy(f=>junction(f,10,10));
 occupancy(f=>building(f,9,9));
 occupancy(f=>building(f,12,5,undefined,Math.PI/2));
 occupancy(f=>land(f,[poly(rect(-5,-5,20,20))]));
 occupancy(f=>land(f,[poly(rect(-5,4,20,1))],'waterBody'));
 occupancy(f=>land(f,[poly(rect(-5,-5,20,20),[rect(-1,-1,12,12).reverse()])],'waterBody'),false);
 occupancy(f=>road(f,junction(f,-5,-3),junction(f,15,-3)));
 occupancy(f=>road(f,junction(f,-5,-3.001),junction(f,15,-3.001)),false);
 const path=(f,y)=>add(f,'accessPath',{kind:'freePath',points:[xyz(-5,y),xyz(15,y)]},{width:2,rights:'public'});
 occupancy(f=>path(f,11));
 occupancy(f=>path(f,11.001),false);
 occupancy(f=>add(f,'bridgeSpan',{kind:'carrierIntervals',intervals:[{carrierId:path(f,12).id,fromDistance:4,toDistance:16}]},{name:'Deck',deckWidth:4}));
 occupancy(f=>land(f,[poly(rect(-5,-5,20,20))],'region'),false);
 occupancy(f=>land(f,[poly(rect(-5,-5,20,20))],'settlement'),false);
 occupancy(f=>building(f,100,100),false);
 // Occupied surfaces in the maintained graph. Retain the exclusion cases
 // above for edits to the ground itself, including reverse insertion order.
 const verify=(bands,make,valid)=>{
  const f=fixture();f.world.entities.push(...structuredClone(bands));f.world.allocation.namespaces[0].highWater=bands.length;
  make(f);
  for(const broadPhase of ['scan','adaptive']){
   f.world.entities.reverse();
   const run=()=>nwVerifyOccupiedGeometry(f,nwCreateStructureMeter(),{broadPhase});
   if(valid)run();else assert.throws(run,e=>e.diagnostic?.code==='GEOMETRIC_CONFLICT'&&e.message.includes('cliff'));
  }
 };
 const notch=eb(1,[ep(0,0),ep(100,0),ep(100,100),ep(60,100),ep(60,30),ep(40,30),ep(40,100),ep(0,100)],-5000);
 verify([notch],f=>building(f,25,50,undefined,Math.PI/3),true);
 verify([notch],f=>building(f,38,48,undefined,-Math.PI/4),false);
 verify([notch],f=>land(f,[poly(rect(20,40,60,10))]),false);
 verify([notch],f=>road(f,junction(f,10,50),junction(f,90,50)),false);
 verify([notch],f=>road(f,junction(f,10,27),junction(f,90,27)),false);
 verify([notch],f=>road(f,junction(f,10,26.999),junction(f,90,26.999)),true);
 const nested=[eb(1,er(0,0,100,100),10000),eb(2,er(30,30,20,20),-10000,eid(1))];
 verify(nested,f=>building(f,40,40),true);
 verify(nested,f=>land(f,[poly(rect(15,15,60,60))]),false);
 verify(nested,f=>land(f,[poly(rect(15,15,60,60),[rect(25,25,30,30).reverse()])]),true);
 verify(nested,f=>building(f,0,0,[poly(rect(35,35,5,5)),poly(rect(105,35,5,5))]),false);
 verify(nested,f=>junction(f,50,40),false);
 verify(nested,f=>junction(f,49.999,40),true);
 const root=eb(1,er(0,0,100,100),1000),child=eb(2,er(20,20,20,20),1000,eid(1));
 const concave=eb(1,[ep(0,0),ep(100,0),ep(100,100),ep(60,100),ep(60,30),ep(40,30),ep(40,100),ep(0,100)],1000);
 const invalid=[[root,eb(2,er(10,10,10,10),1)],[root,eb(2,er(90,90,20,20),1)],[root,eb(2,er(100,20,20,20),1)],[root,eb(2,er(0,0,100,100),1,eid(1))],[root,eb(2,er(0,10,10,10),1,eid(1))],[root,child,eb(3,er(25,25,5,5),1,eid(1))],[concave,eb(2,er(20,40,60,10),1,eid(1))],[eb(1,er(0,0,10,10),1,eid(1))],[eb(1,er(0,0,100,100),1,eid(2)),child],[child],[root,root],[eb(1,er(0,0,10,10),0)],[eb(1,er(0,0,10,10),1.5)],[eb(1,er(0,0,10,10),Infinity)],[eb(1,er(0,0,10,10),100000001)],[eb(1,er(0,0,10,10).reverse(),1)],[eb(1,[ep(0,0),ep(10,10),ep(0,10),ep(10,0)],1)],[eb(1,er(0,0,100,100),100000000),eb(2,er(10,10,10,10),1,eid(1))]];
 for(const rows of invalid)assert.throws(()=>nwPrepareTerrainBands(rows),undefined,JSON.stringify(rows));
 const depth=Array.from({length:17},(_,i)=>eb(i+1,er(i,i,100-i*2,100-i*2),1,i?eid(i):null));
 eqSurface(nwPrepareTerrainBands(depth.slice(0,16)),50,50,eid(16),16);assert.throws(()=>nwPrepareTerrainBands(depth),/nesting depth/);
 const malformed=structuredClone(root);Object.defineProperty(malformed.payload,'deltaMm',{get(){throw Error('getter executed');},enumerable:true});assert.throws(()=>nwPrepareTerrainBands([malformed]),/record field/);
 assert.throws(()=>nwPrepareTerrainBands([root],nwCreateStructureMeter(10)),e=>e.diagnostic?.code==='RESOURCE_EXHAUSTED');
});
test('elevation detached surface oracle on integer rectangular terraces',()=>{
 const rects=[{n:1,x:0,y:0,w:30,h:30,parent:null,delta:1000,abs:1000},{n:2,x:5,y:5,w:20,h:20,parent:1,delta:2000,abs:3000},{n:3,x:10,y:10,w:10,h:10,parent:2,delta:-4000,abs:-1000},{n:4,x:40,y:0,w:10,h:10,parent:null,delta:-500,abs:-500}];
 const model=nwPrepareTerrainBands(rects.map(r=>eb(r.n,er(r.x,r.y,r.w,r.h),r.delta,r.parent===null?null:eid(r.parent))).reverse());
 let count=0;for(let x=-1;x<=51;x++)for(let y=-1;y<=31;y++){
  const hits=rects.filter(r=>x>=r.x&&x<=r.x+r.w&&y>=r.y&&y<=r.y+r.h),edge=hits.find(r=>x===r.x||x===r.x+r.w||y===r.y||y===r.y+r.h);
  if(edge)assert.deepEqual(model.surface(ep(x,y)),{kind:'cliff',bandId:eid(edge.n),parentId:edge.parent===null?null:eid(edge.parent),parentHeightMm:edge.parent===null?0:rects.find(r=>r.n===edge.parent).abs,bandHeightMm:edge.abs});
  else{const r=hits.at(-1);eqSurface(model,x,y,r?eid(r.n):null,r?.abs??0);}count++;
 }assert.equal(count,1749);
});

test('RV2 draft reuses exact terrain comparisons only within one job and preserves work limits',async()=>{
 const {nwTerrainDraftSteps,nwCreateTerrainPreparation}=await import('../src/native/engine/world-terrain.js');
 const geometry=await import('../src/native/engine/world-geometry.js');
 const {nwCreateStructureMeter:meter}=await import('../src/native/engine/world-structure.js');
 let shapes=0,pairs=0;
 const prepare=nwCreateTerrainPreparation({...geometry,
  nwValidateAreaShape(...args){shapes++;return geometry.nwValidateAreaShape(...args);},
  nwSegmentRelation(...args){pairs++;return geometry.nwSegmentRelation(...args);}
 });
 const rows=[eb(1,er(0,0,100,100),100),eb(2,er(10,10,10,10),20,eid(1))];
 const cold=meter();prepare(rows,cold);
 const cost=cold.snapshot().spent;
 function failure(){
  const m=meter(cost-1);
  assert.throws(()=>prepare(rows,m),/work exhausted/);
  return m.snapshot();
 }
 const exhausted=failure();
 function* job(){
  const m=meter();prepare(rows,m);assert.equal(m.snapshot().spent,cost);
  yield 1;
  const changed=structuredClone(rows);changed[1].payload.deltaMm=40;
  const exact=meter(cost);
  eqSurface(prepare(changed,exact),15,15,eid(2),140);
  assert.equal(exact.snapshot().remaining,0);
  yield 2;
  assert.deepEqual(failure(),exhausted);
  changed[1].payload.parentId=null;
  assert.throws(()=>prepare(changed),/disjoint/);
  changed[1].payload.parentId=eid(1);
  changed[1].geometry.polygons[0].outer[0].x=0;
  assert.throws(()=>prepare(changed),/strictly contained/);
  changed[1].geometry.polygons[0].outer[0].x=20;
  assert.throws(()=>prepare(changed),/edge|ring/);
  throw Error('stop job');
 }
 const steps=nwTerrainDraftSteps(job());
 assert.equal(steps.next().value,1);
 function checkCold(){
  const before=[shapes,pairs];prepare(rows);
  assert.equal(shapes,before[0]+2);assert.ok(pairs>before[1]);
 }
 checkCold();
 const before=[shapes,pairs];
 assert.equal(steps.next().value,2);
 assert.deepEqual([shapes,pairs],before);
 assert.throws(()=>steps.next(),/stop job/);
 checkCold();
});

test('RV2 survey rows match exact terrain heights, edges and work charges',async()=>{
 const {nwCreateStructureMeter:meter}=await import('../src/native/engine/world-structure.js');
 const outer=[[0,0],[8,0],[10,2],[10,10],[7,10],[7,5],[4,5],[4,10],[0,10],[-2,2]].map(([x,y])=>ep(x,y));
 const bands=[eb(1,outer,120),eb(2,outer.map(p=>ep(1+p.x/5,1+p.y/5)),-30,eid(1))];
 const plain=nwPrepareTerrainBands(bands),indexed=nwPrepareTerrainBands(bands,meter(),{scanRows:true});
 for(const y of [-1,0,1,1.4,2,3,5,8,10,11,5,0]){
  for(let x=-3;x<=11;x+=.25){
   const a=meter(),b=meter(),p=ep(x,y);
   assert.deepEqual(indexed.surface(p,b),plain.surface(p,a));
   assert.deepEqual(b.snapshot(),a.snapshot());
   const limit=a.snapshot().spent-1;
   const left=meter(limit),right=meter(limit);
   assert.throws(()=>plain.surface(p,left),/work exhausted/);
   assert.throws(()=>indexed.surface(p,right),/work exhausted/);
   assert.deepEqual(right.snapshot(),left.snapshot());
  }
 }
});

test('RV2 road clearance agrees with exact integer projection and preserves tangency',async()=>{
 const {nwGeometrySegmentsNear:near}=await import('../src/native/engine/world-geometry.js');
 const meter=nwCreateStructureMeter();
 const hit=(q,a,b,r)=>near(q,q,a,b,r,meter);
 // Independent integer reference for both end caps and the open segment.
 for(const [x,y] of [[3,4],[-4,3],[12,-5],[0,8],[7,0],[0,0]]){
  const a=p(0,0),b=p(x,y),length=x*x+y*y;
  for(let i=-12;i<=12;i++)for(let j=-12;j<=12;j++)for(const r of [0,1,3,5]){
   const dot=i*x+j*y;
   const expected=dot<=0?i*i+j*j<=r*r:dot>=length?(i-x)**2+(j-y)**2<=r*r:
    (i*y-j*x)**2<=r*r*length;
   assert.equal(hit(p(i,j),a,b,r),expected);
  }
 }
 const a=p(0,0),b=p(30,40),q=p(11,23);
 for(const scale of [2**-510,1,1024]){
  const at=point=>p(point.x*scale,point.y*scale);
  assert.equal(hit(at(q),at(a),at(b),5*scale),true);
  assert.equal(hit(at(q),at(b),at(a),(5-2**-50)*scale),false);
 }
});

test('RV2 parcel midpoint checks preserve holes, shared edges and slivers',async()=>{
 const {nwClassifyOccupiedArea:classify}=await import('../src/native/engine/world-geometry.js');
 const land=[poly(rect(0,0,10,10),[rect(3,3,4,4).reverse()])];
 const check=(x,y,w,h)=>classify([poly(rect(x,y,w,h))],land);
 assert.equal(check(4,4,2,2),'disjoint');
 assert.equal(check(3,3,4,4),'boundary-contact');
 assert.equal(check(0,0,3,10),'contained');
 assert.equal(check(10,0,1,1),'boundary-contact');
 assert.equal(check(10-2**-49,0,1,1),'partial-overlap');
 // A horizontal ray through the diamond's tips must count only one
 // crossing on the right, even when its midpoint is exactly level.
 const diamond=[poly([p(-8,0),p(0,-8),p(8,0),p(0,8)])];
 for(const x of [-2,0,2])assert.equal(classify([poly(rect(x,-1,1,2))],diamond),'contained');
 assert.equal(classify([poly(rect(-9,-1,1,2))],diamond),'boundary-contact');
 assert.equal(classify([poly(rect(7,5,1,1))],diamond),'disjoint');
});

test('RV3-10 | draft geometry tracks poses, road endpoints, widths, pair order and exact budget failures',async()=>{
 const {nwEmptyProject:empty,nwCreateStructureMeter:meter}=await import('../src/native/engine/world-structure.js');
 const {nwValidateGeometryForReview:check}=await import('../src/native/engine/world-geometry.js');
 const {nwTerrainDraftSteps}=await import('../src/native/engine/world-terrain.js');
 const {nwTownAdmission}=await import('../src/native/engine/town-generator.js');
 const {nwGetDiagnostic}=await import('../src/native/engine/world-diagnostic.js');
 const f=empty(wn,ns,'Draft');
 const start=junction(f,0,0),end=junction(f,40,40);
 const diagonal=road(f,start,end);
 const home=building(f,0,9.5);
 const parcel=land(f,[poly(rect(50,50,20,20))]);
 const a=building(f,80,80,[poly([p(0,0),p(6,0),p(0,6)])]);
 const b=building(f,80,80,[poly([p(6,6),p(1,6),p(6,1)])]);
 function run(project,limit){
  const m=meter(limit);
  try{return {value:nwTownAdmission(m,()=>check(project,m)),work:m.snapshot()};}
  catch(e){const error=nwGetDiagnostic(e);if(!error)throw e;return {error,work:m.snapshot()};}
 }
 const reference=run(f);
 assert.ok(reference.value,reference.error?.message);
 const cost=reference.work.spent;
 const limits=[1,Math.floor(cost/2),cost-1,cost];
 const expected=limits.map(n=>run(f,n));
 const cases=[
  ()=>diagonal.payload.width=10,
  ()=>end.geometry.position.x=12,
  ()=>diagonal.geometry.interior=[xyz(2,12)],
  ()=>home.geometry.transform.y=5,
  ()=>home.geometry.transform.rotation=-Math.PI/4,
  ()=>home.geometry.polygons[0].outer[1].x=12,
  ()=>parcel.geometry.polygons[0].outer.reverse(),
  ()=>parcel.geometry.polygons[0].holes.push(rect(90,90,2,2).reverse()),
  ()=>a.geometry.polygons[0].outer[1].x=9,
  ()=>b.geometry.transform.x=78
 ];
 function* job(){
  assert.deepEqual(run(f),reference);
  yield;
  const clone=structuredClone(f);
  for(const [i,n] of limits.entries())assert.deepEqual(run(clone,n),expected[i]);
  for(const change of cases){
   assert.deepEqual(run(f),reference);
   change();
   const candidate=structuredClone(f);
   const result=run(f);
   assert.equal(result.error?.code,'GEOMETRIC_CONFLICT',change.toString());
   yield {candidate,result};
   for(const [i,e] of f.world.entities.entries())Object.assign(e,structuredClone(clone.world.entities[i]));
  }
  f.world.entities.reverse();
  yield {candidate:f,result:run(f)};
 }
 const steps=nwTerrainDraftSteps(job());
 assert.equal(steps.next().done,false);
 // Outside a step the same admission API runs a fresh independent check.
 for(const {candidate,result} of steps)assert.deepEqual(run(candidate),result);
});

test('RV3-10 | coincident road endpoints still require a shared junction and failed candidates never seed clearance',async()=>{
 const {nwEmptyProject:empty,nwCreateStructureMeter:meter}=await import('../src/native/engine/world-structure.js');
 const {nwValidateGeometryForReview:check}=await import('../src/native/engine/world-geometry.js');
 const {nwTerrainDraftSteps}=await import('../src/native/engine/world-terrain.js');
 const {nwTownAdmission}=await import('../src/native/engine/town-generator.js');
 const f=empty(wn,ns,'Links');
 const a=junction(f,0,0),b=junction(f,10,10),c=junction(f,20,0),other=junction(f,10,10);
 road(f,a,b);
 const out=road(f,b,c);
 function validate(){
  const m=meter();
  return nwTownAdmission(m,()=>check(f,m));
 }
 function* job(){
  const original=validate();
  assert.deepEqual(validate(),original);
  yield;
  out.payload.startId=other.id;
  for(let i=0;i<2;i++)assert.throws(validate,/compatible shared junction/);
  out.payload.startId=b.id;
  assert.deepEqual(validate(),original);
  yield;
  c.geometry.position=xyz(5,5);
  assert.throws(validate,/compatible shared junction/);
 }
 const steps=nwTerrainDraftSteps(job());
 assert.equal(steps.next().done,false);
 assert.equal(steps.next().done,false);
 assert.equal(steps.next().done,true);
 assert.throws(validate,/compatible shared junction/);
});

test('RV3-12 | multilevel grid preserves signed boundaries, dense order, fallback and exact query budgets',async()=>{
 const {nwBuildObstructionGrid:build,nwQueryObstructionGrid:query,nwSetResearchGridSize:setSize}=await import('../src/native/engine/world-geometry.js');
 const {nwCreateStructureMeter:meter}=await import('../src/native/engine/world-structure.js');
 const box=(x,y,w=1,h=w)=>({minX:x,minY:y,maxX:x+w,maxY:y+h});
 for(const size of [8,16,32]){
  const m=meter();
  if(size!==16)setSize(m,size);
  const cells=[[-512,-512],[511,511],[-513,511],[512,-512],[-511,-513],[510,512],[0,-1],[-1,0]];
  const boxes=cells.map(([x,y])=>box((x+.25)*size,(y+.25)*size));
  for(let i=0;i<28;i++)boxes.push(box(-1,-1,2));
  boxes.push(box(-20000,-20000,40000));
  const grid=build(boxes.map(box=>({box})),m);
  for(let i=0;i<6;i++)assert.deepEqual(query(grid,boxes[i],0,m),[i,36]);
  const center=box(0,0,0),q=meter(),hits=query(grid,center,0,q);
  assert.deepEqual(hits,Array.from({length:31},(_,i)=>i+6));
  const spent=q.snapshot().spent;
  assert.deepEqual(query(grid,center,0,meter(spent)),hits);
  assert.throws(()=>query(grid,center,0,meter(spent-1)),/work exhausted/);
  assert.equal(query(grid,boxes.at(-1),0,m),null);
  assert.equal(query(null,center,0,m),null);
 }
});

test('RV3-12 | projected buildings with holes retain terrain charges and invalidate on movement',async()=>{
 const {nwEmptyProject:empty,nwCreateStructureMeter:meter}=await import('../src/native/engine/world-structure.js');
 const {nwValidateGeometry:validate}=await import('../src/native/engine/world-geometry.js');
 const f=empty(wn,ns,'Ridge');
 const a=building(f,10,10,[poly(rect(0,0,12,10),[rect(3,2,4,4).reverse()])],Math.PI/8);
 land(f,[poly(rect(60,60,4,4))]);
 building(f,-25,5);
 const band=eb(4,rect(0,0,50,50),5000);
 add(f,band.kind,band.geometry,band.payload);
 const m=meter();
 validate(f,m);
 const cost=m.snapshot().spent;
 assert.equal(cost,701); // Measured on the RV3-11B reference.
 assert.throws(()=>validate(f,meter(cost-1)),/work exhausted/);
 a.geometry.transform.x=1;
 assert.throws(()=>validate(f,meter()),/cliff/);
 a.geometry.transform.x=10;
 validate(f,meter(cost));
});

test('RV3-16 | separated plot edges retain clearance charges and exact tangency',async()=>{
 const {nwGeometrySegmentsNear:near}=await import('../src/native/engine/world-geometry.js');
 for(const swap of [false,true])for(const direction of [-1,1]){
  const point=(x,y)=>swap?p(y,x*direction):p(x*direction,y);
  const a=point(0,0),b=point(0,20),c=point(4,14),d=point(4,2);
  for(const ends of [[a,b,c,d],[d,c,b,a]]){
   const meter=nwCreateStructureMeter(5);
   assert.equal(near(...ends,4-Number.EPSILON*2,meter),false);
   assert.equal(meter.snapshot().spent,5);
   const short=nwCreateStructureMeter(4);
   assert.throws(()=>near(...ends,3,short),/work exhausted/);
   assert.equal(short.snapshot().spent,4);
   assert.equal(near(...ends,4,nwCreateStructureMeter()),true);
  }
 }
});
