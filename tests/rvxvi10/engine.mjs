// Pure Engine F checks. No editor launch or mutation of a shipped product.
import assert from 'node:assert/strict';
import {nwEmptyProject,nwCreateStructureMeter} from '../../src/native/engine/world-structure.js';
import {nwValidateGeometryForReview} from '../../src/native/engine/world-geometry.js';
import {nwTerrainDraftSteps} from '../../src/native/engine/world-terrain.js';
import {nwTownAdmission} from '../../src/native/engine/town-generator.js';
import {nwGetDiagnostic} from '../../src/native/engine/world-diagnostic.js';
import {nwEncodeNativeDocument,nwDecodeNativeDocument} from '../../src/native/engine/world-archive.js';

const ns='a'.repeat(32),project=nwEmptyProject('b'.repeat(32),ns,'Draft checks');
const id=n=>'e:'+ns+':'+n;
const row=(i,kind,geometry,payload)=>({id:id(i),kind,origin:'generated',geometry,payload});
const ring=vs=>[{outer:vs.map(([x,y])=>({x,y})),holes:[]}];
const area=vs=>({kind:'area',z:0,polygons:ring(vs)});
project.world.allocation.namespaces[0].highWater=7;
project.world.entities=[
 row(1,'terrainBand',area([[0,0],[100,0],[102,98],[2,100]]),{name:'Rim',parentId:null,deltaMm:3000}),
 row(2,'parcel',area([[3,4],[19,4],[19,18],[3,18]]),{role:'independent'}),
 row(3,'building',{kind:'localArea',transform:{x:8,y:8,z:0,rotation:.2},polygons:ring([[0,0],[4,0],[4,4],[0,4]])},{functionalClass:'decorative',height:3,ports:[]}),
 row(4,'junction',{kind:'point',position:{x:8,y:26,z:0}},{}),
 row(5,'junction',{kind:'point',position:{x:80,y:26,z:0}},{}),
 row(6,'road',{kind:'path',interior:[]},{startId:id(4),endId:id(5),class:'ordinary',width:3,rights:'public'})
];
project.world.relations=[{id:id(7),kind:'admin-owner',sourceId:id(3),targetId:id(2),payload:{}}];
const freeze=x=>{
 if(x&&typeof x==='object'){Object.values(x).forEach(freeze);Object.freeze(x);}
 return x;
};
freeze(project);
const inJob=callback=>nwTerrainDraftSteps((function*(){return callback()})()).next().value;
function check(value,validator=nwValidateGeometryForReview,limit){
 const m=nwCreateStructureMeter(limit);
 try{return {result:nwTownAdmission(m,()=>validator(value,m)),spent:m.snapshot().spent}}
 catch(error){
  const diagnostic=nwGetDiagnostic(error);
  if(!diagnostic)throw error;
  return {diagnostic,spent:m.snapshot().spent};
 }
}
function compare(value,expectFailure=false,validate=nwValidateGeometryForReview){
 const reference=inJob(()=>check(value,validate));
 assert.equal(!!reference.diagnostic,expectFailure,JSON.stringify(reference));
 assert.deepEqual(check(value,validate),reference);
 if(!expectFailure){
  const n=reference.spent;
  for(const limit of [n-1,n,n+1])assert.deepEqual(check(value,validate,limit),inJob(()=>check(value,validate,limit)));
 }
}
const vary=change=>{const q=structuredClone(project);change(q.world);return q};
inJob(()=>{
 // Admit the frozen baseline independently, then revise its surroundings.
 check(project);
 compare(project);
 // Compare every refusal boundary on these six entities to a separate
 // private job exercising the complete structural and geometric walks.
 const spent=check(project).spent;
 for(let n=1;n<=spent+1;n++)assert.deepEqual(check(project,undefined,n),inJob(()=>check(project,undefined,n)));
 compare(structuredClone(project));
 const moved=vary(w=>w.entities[2].geometry.transform.x=0);
 compare(moved,true);
 compare(project);
 compare(vary(w=>w.entities[0].geometry.polygons[0].outer[0].x=9),true);
 compare(vary(w=>w.entities[5].payload.width=20),true);
 compare(vary(w=>w.entities[4].geometry.position.y=105),true);
 compare(project);
 const coast=vary(w=>{
  w.allocation.namespaces[0].highWater=8;
  w.entities.push(row(8,'waterBody',area([[-20,0],[-8,0],[-8,40],[-20,40]]),{waterKind:'lake',name:'Shore'}));
 });
 compare(coast);
 coast.world.entities.at(-1).geometry=area([[-20,0],[10,0],[10,40],[-20,40]]);
 compare(coast,true);
 const terraces=vary(w=>{
  w.allocation.namespaces[0].highWater=10;
  w.entities.push(row(8,'terrainBand',area([[120,0],[220,0],[220,98],[120,98]]),{name:'Neighbor',parentId:null,deltaMm:3000}),
   row(9,'junction',{kind:'point',position:{x:155,y:25,z:0}},{}));
 });
 compare(terraces);
 terraces.world.relations.push({kind:'connection',id:id(10),sourceId:id(6),targetId:id(9),
  payload:{sourcePort:{kind:'endpoint',end:'end'},targetPort:{kind:'endpoint',end:'start'},mode:'pedestrian'}});
 compare(terraces,true);
 assert.match(check(terraces).diagnostic.message,/same supporting surface/);
 const dropped={...project,world:{...project.world,allocation:{version:1,namespaces:[{namespace:ns,highWater:6}]}}};
 compare(dropped,true);
 const added={...project,world:{...project.world,allocation:{version:1,namespaces:[{namespace:ns,highWater:8}]}}};
 compare(added);
 const wrongKind={...project,world:{...project.world,entities:project.world.entities.map(e=>e.kind==='building'?{...e,kind:'parcel'}:e)}};
 compare(wrongKind,true);
 const hidden=vary(w=>Object.defineProperty(w.entities[2].geometry,'other',{value:1}));
 compare(hidden,true);
 compare(vary(w=>{delete w.entities[1].geometry.polygons[0].outer[1]}),true);
 compare(vary(w=>Object.defineProperty(w.entities[2].geometry.transform,'x',{get(){throw Error('accessed getter')}})),true);
 const shallow=vary(w=>Object.freeze(w.entities[2].geometry));
 Object.freeze(shallow);compare(shallow);
 shallow.world.entities[2].geometry.transform.x=NaN;
 compare(shallow,true);
});
console.log('PASS frozen and reconstructed rows, revisions to pose, width, endpoints, rim, allocation and exact work boundaries');

const date='2026-12-27T00:00:00.000Z';
const doc={format:'mappo-project',formatVersion:1,appVersion:'0.4.0-dev',documentId:'d:'+'d'.repeat(32),createdAt:date,savedAt:date,project:nwEmptyProject('b'.repeat(32),ns,'Archive')};
const bytes=nwEncodeNativeDocument(doc);
function decode(bytes,draft){
 const m=nwCreateStructureMeter();
 try{
  const result=draft?nwTownAdmission(m,()=>nwDecodeNativeDocument(bytes,m)):nwDecodeNativeDocument(bytes,m);
  return result;
 }catch(error){
  const diag=nwGetDiagnostic(error);if(!diag)throw error;
  return {diag,spent:m.snapshot().spent};
 }
}
inJob(()=>{
 const full=decode(bytes,false);assert.equal(full.diag,undefined);
 assert.deepEqual(decode(bytes,true),full);
 for(const change of [w=>w.bad=1,w=>delete w.name,w=>w.entities.push(null),w=>w.allocation.namespaces[0].highWater=-1]){
  const q=structuredClone(doc);change(q.project.world);
  const invalid=new TextEncoder().encode(JSON.stringify(q));
  const expected=decode(invalid,false);assert(expected.diag);
  assert.deepEqual(decode(invalid,true),expected);
 }
 assert.deepEqual(decode(bytes,true),full);
});
console.log('PASS independent decode and malformed input diagnostics');
