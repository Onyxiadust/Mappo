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

// Untrusted scanner failures and unusual identifiers must agree with the
// ordinary reader even when generation has retained matching shapes.
const asBytes=s=>new TextEncoder().encode(s);
const text=new TextDecoder().decode(bytes);
const key='"format"';
const duplicate=text.replace(key,'"for\\u006dat":"x",'+key);
const bad=[
 duplicate,text.replace(key,'"__proto__"'),text.replace(key,'"constructor"'),
 text.replace(key,'"prototype"'),text.replace(key,'"\\ud800"'),
 text.replace(key,'"bad\nkey"'),text.slice(0,-3),text+' false',
 text.replace('"schemaVersion":12','"schemaVersion":-0'),
 text.replace('"schemaVersion":12','"schemaVersion":1e999')
];
inJob(()=>{
 for(const data of [...bad.map(asBytes),Uint8Array.of(0xc0,0x80)]){
  const full=decode(data,false);assert(full.diag);
  assert.deepEqual(decode(data,true),full);
 }
 for(const name of ['A "quoted" place','line\nbreak','x\\y','晴れ','🌿']){
  const q=structuredClone(doc);q.project.world.name=name;
  const data=nwEncodeNativeDocument(q);
  assert.deepEqual(decode(data,true),decode(data,false));
 }
 for(const suffix of ['','0','00','01','-1','+1','1.0','x','９','1e2','8','9999999999999999']){
  compare(vary(w=>{w.entities[2].id='e:'+ns+':'+suffix}),true);
 }
 compare(vary(w=>{w.entities[3].id=w.entities[2].id}),true);
 compare(vary(w=>{w.relations[0].payload.extra=false}),true);
 compare(vary(w=>{w.relations[0].targetId=w.entities[2].id}),true);
 compare(vary(w=>{w.entities[2].geometry.transform.x=-0}),true);
 compare(vary(w=>{w.entities[1].geometry.polygons[0].outer.reverse()}),true);
 compare(vary(w=>{w.entities[2].geometry[Symbol('extra')]=1}),true);
 compare(vary(w=>{Object.setPrototypeOf(w.entities[2].geometry,{})}),true);
 compare(vary(w=>{w.entities[2].geometry.polygons.foo=1}),true);
 compare(project);
});
console.log('PASS duplicate decoded names, unsafe keys, escapes, UTF-8, address grammar, changed relations and in-memory adversaries');

import {nwCreateFactCache,nwAttachFacts} from '../../src/native/engine/world-facts.js';
import {nwOpenGeometryReview,nwCreateGeometryIndexContext,nwResetGeometryIndexContext} from '../../src/native/engine/world-geometry.js';
import {nwValidateRelationships,nwWithResearchRelationshipGrid} from '../../src/native/engine/world-relationships.js';
import {NW_LIMITS} from '../../src/native/engine/world-structure.js';
function stageCopy(source,staging,limit){
 const copy=freeze(structuredClone(source)),m=nwCreateStructureMeter(limit),facts=nwCreateFactCache();
 const token=nwCreateGeometryIndexContext(),scope=nwOpenGeometryReview(m,token,{staging});
 let result;
 try{
  facts.registerWorld(copy,m,staging);
  nwAttachFacts(m,facts);
  result=nwWithResearchRelationshipGrid(m,()=>nwValidateRelationships(copy,m));
 }catch(error){
  const diag=nwGetDiagnostic(error);if(!diag)throw error;
  result={diag};
 }finally{scope.close();nwResetGeometryIndexContext(token);}
 return {result,work:m.snapshot().spent,facts:facts.stats()};
}
// The earlier geometry-only fixture intentionally has a parcel as an
// owner. Use a region for the valid relationship case, and keep the
// parcel owner as a negative control for this independent stage.
const staged=freeze(vary(w=>{
 w.entities[1].kind='region';w.entities[1].payload.role='conceptual';
}));
inJob(()=>{
 assert(!check(staged).diagnostic);
 const conflict=stageCopy(project,false);
 assert.equal(conflict.result.diag.code,'RELATIONSHIP_CONFLICT');
 assert.deepEqual(stageCopy(project,true),conflict);
 const baseline=stageCopy(staged,false);
 assert(!baseline.result.diag,JSON.stringify(baseline.result.diag));
 for(let n=1;n<=baseline.work+1;n++)assert.deepEqual(stageCopy(staged,true,n),stageCopy(staged,false,n));
 for(const change of [
  w=>w.entities[2].geometry.transform.x=0,
  w=>w.entities[2].geometry.polygons[0].outer.reverse(),
  w=>w.entities[0].payload.deltaMm=0,
  w=>w.entities[5].payload.width=20,
  w=>w.relations[0].targetId=id(6)
 ]){
  const q=structuredClone(staged);change(q.world);const expected=stageCopy(q,false);
  assert.deepEqual(stageCopy(q,true),expected);
 }
 assert.deepEqual(stageCopy(staged,true),baseline);
 console.log('PASS staged host all work boundaries and independent fact state',baseline.work);
});
const pressure=structuredClone(doc),w=pressure.project.world;
const count=NW_LIMITS.entities-1;
w.allocation.namespaces[0].highWater=count;
for(let i=1;i<=count;i++)w.entities.push(row(i,'junction',{kind:'point',position:{x:i%128,y:Math.floor(i/128),z:0}},{}));
inJob(()=>{
 const original=nwEncodeNativeDocument(pressure);
 const m=nwCreateStructureMeter(),draft=nwTownAdmission(m,()=>nwEncodeNativeDocument(pressure,m));
 assert.deepEqual(original,draft);
 const full=decode(original,false);
 assert(!full.diag);
 assert.deepEqual(decode(draft,true),full);
 w.entities.at(-1).id=id(1);
 const malformed=asBytes(JSON.stringify(pressure));
 const refusal=decode(malformed,false);assert(refusal.diag);
 assert.deepEqual(decode(malformed,true),refusal);
 console.log('PASS pressure archive near capacity, duplicate at end',count,'entities',original.length,'bytes');
});
