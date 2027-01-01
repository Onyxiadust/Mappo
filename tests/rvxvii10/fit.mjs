// Compare the indexed terrace guard to the previous direct walk using
// the real Engine F predicates, including exact work exhaustion behavior.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {compileFunction} from 'node:vm';
import {nwCreateStructureMeter as meter} from '../../src/native/engine/world-structure.js';
import * as geometry from '../../src/native/engine/world-geometry.js';
import common from '../rco01/common.cjs';
const prev=readFileSync(process.argv[2]);
assert.equal(common.sha(prev),JSON.parse(readFileSync(new URL('../rvxvi10/reference.json',import.meta.url))).sha256);
const {source}=common.script(prev.toString());
const read=file=>readFileSync(new URL('../../src/'+file,import.meta.url),'utf8');
function part(text,start,end){
 const a=text.indexOf(start),b=text.indexOf(end,a);
 assert(a>=0&&b>a);
 return text.slice(a,b);
}
const boxes=part(read('native/engine/world-geometry.js'),'function nwGeoBox(','// RC-3B:');
const predicates={
 nwGeometryWorldPolygons:geometry.nwGeometryWorldPolygons,
 nwGeometryPathHitsPolygons:geometry.nwGeometryPathHitsPolygons,
 nwGeoSegmentsNear:geometry.nwGeometrySegmentsNear
};
function compile(body){
 return compileFunction(boxes+body+'\nreturn terraceGuard;',Object.keys(predicates))(...Object.values(predicates));
}
const direct=compile(part(source,'function terraceGuard(','function generatedTerraces('));
const indexed=compile(part(read('consolidation/elevation/validation/terrace-homes.js'),'function terraceGuard(','export function generatedTerraces('));
const ring=[];
for(let i=0;i<16;i++)ring.push({x:4*i,y:0});
for(let i=0;i<16;i++)ring.push({x:64,y:4*i});
for(let i=0;i<16;i++)ring.push({x:64-4*i,y:64});
for(let i=0;i<16;i++)ring.push({x:0,y:64-4*i});
const rows=[0,1].map(id=>({kind:'terrainBand',payload:{deltaMm:1000},id:'rim'+id,geometry:{
 polygons:[{outer:ring.map(p=>({...p,x:p.x+id*76})),holes:[]}]}}));
function run(test,pad,generated,drive,x,y,limit,repeat){
 const m=meter(limit);
 try{
  const guard=test(rows,m,pad,generated);
  let hit;
  if(drive)hit=guard.drive([{x,y},{x:x+2,y}],1,m);
  else{
   const e={kind:'building',geometry:{kind:'localArea',transform:{x,y,z:0,rotation:0},
    polygons:[{outer:[{x:0,y:0},{x:3,y:0},{x:3,y:4},{x:0,y:4}],holes:[]}]}};
   let prior;
   if(repeat){
    const before=m.snapshot().spent,ps=geometry.nwGeometryWorldPolygons(e,m);
    prior={ps,work:m.snapshot().spent-before};
   }
   hit=guard(e,null,m,prior);
  }
  return {hit,...m.snapshot()};
 }catch(err){
  if(err.diagnostic?.code!=='RESOURCE_EXHAUSTED')throw err;
  return {failure:err.diagnostic,...m.snapshot()};
 }
}
let cases=0;
for(const [pad,generated,drive] of [[.5,false,false],[3.03,true,false],[.65,true,true]]){
 for(const x of [1,28,89,135])for(const y of [pad-1e-6,pad,pad+1e-6,30,59,68]){
  for(const repeat of drive?[false]:[false,true]){
   const runAt=(test,limit)=>run(test,pad,generated,drive,x,y,limit,repeat);
   const expected=runAt(direct);
   assert(!expected.failure);
   for(const limit of [expected.spent-1,expected.spent,expected.spent+1]){
    assert.deepEqual(runAt(indexed,limit),runAt(direct,limit));cases++;
   }
  }
 }
}
console.log('PASS',cases,'ordered cliff guards, repeated projections, access paths and budget boundaries');
// Reject a bend, admit a different bend, reject a street widening, and
// inspect the still-pending candidate. Exercise the read boundary on both
// a frozen input and a writable pending draft without a browser or worker.
const uplands=part(read('native/preview-generation.js'),'function* nwWorldUplandsSteps(','function* nwFinishUplands(');
const raw={project:{world:{entities:[
 {kind:'road',geometry:{interior:[]},payload:{width:4}},
 {kind:'building',payload:{height:7}},
 {kind:'accessPath',geometry:{points:[{x:2,y:3},{x:4,y:5}]}}
],relations:[{kind:'connection',payload:{targetPort:{kind:'roadStation',distance:6}}}]}}};
const frozen=structuredClone(raw);
function freeze(o){
 if(o&&typeof o==='object'){Object.values(o).forEach(freeze);Object.freeze(o);}
}
freeze(frozen);
const city={frontage:new Map([['fixture',1]])};
const finish=function*(base,recipe,pass){
 const rejected=pass.read(base,'bends').project.world;
 rejected.entities[0].geometry.interior=[{x:1,y:2}];
 rejected.relations[0].payload.targetPort.distance=7;
 rejected.entities.reverse();
 const chosen=pass.read(base,'bends');
 assert.deepEqual(chosen,raw);
 chosen.project.world.entities[0].geometry.interior=[{x:2,y:1}];
 chosen.project.world.relations[0].payload.targetPort.distance=8;
 const prior=structuredClone(chosen);
 pass.accept(base,recipe,chosen);
 const growth=pass.read(base,'growth').project.world;
 growth.entities[0].payload.width++;
 growth.entities[1].payload.height++;
 growth.entities[2].geometry.points[0].x++;
 growth.entities[2].geometry.points.splice(1,0,{x:3,y:4});
 growth.relations.pop();
 assert.deepEqual(chosen,prior);
 assert.deepEqual(pass.read(base,'growth'),prior);
 assert.deepEqual(frozen,raw);
 return base;
};
const combined=compileFunction(uplands+'\nreturn nwWorldUplandsSteps;',
 ['nwFinishUplands','nwReadGenerationDocument','nwOrderRegionalDraft'])(finish,()=>frozen,()=>{});
assert.equal(combined(city,{}).next().value,city);
console.log('PASS rejected street and district edits leave the source and pending draft unchanged');

const data={project:{world:{allocation:{namespaces:[{highWater:6}]},entities:[
 {id:'fixture',kind:'building',geometry:{polygons:[]},payload:{height:7}},
 {id:'drive',kind:'accessPath',geometry:{points:[{x:1,y:2}]}},
 {id:'lot',kind:'parcel',geometry:{polygons:[]}}
],relations:[{kind:'access-binding',sourceId:'fixture',targetId:'drive',payload:{entrance:{key:'main'}}}]}},canvas:{objects:[{targetId:'fixture'}]}};
const input=structuredClone(data);freeze(input);
const branches=function*(base,recipe,pass){
 for(const phase of ['frontage',undefined]){
  const copy=pass.read(base,phase),w=copy.project.world;
  assert.equal(w.entities[2],input.project.world.entities[2]);
  w.entities[0].payload.height=3;w.entities[0].geometry.polygons=[1];
  w.entities[1].geometry.points[0].x++;
  w.relations[0].payload.entrance.key='other';
  w.entities.reverse();w.relations.push({});copy.canvas.objects.pop();
  if(!phase)w.allocation.namespaces[0].highWater++;
  assert.deepEqual(pass.read(base,phase),data);
  assert.deepEqual(input,data);
 }
 return base;
};
const from=compileFunction(uplands+'\nreturn nwWorldUplandsSteps;',
 ['nwFinishUplands','nwReadGenerationDocument','nwOrderRegionalDraft'])(branches,()=>input,()=>{});
assert.equal(from(city,{}).next().value,city);
console.log('PASS rejected frontage and shelf proposals isolate edits, retain unrelated parcel');
