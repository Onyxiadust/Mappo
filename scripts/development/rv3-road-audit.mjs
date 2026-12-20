// Node 24 only. Replay a real unpopulated regional proposal in isolation.
// Inject faults only in the grouped trial and let the production retry run.
import {registerHooks} from 'node:module';
import assert from 'node:assert/strict';
import {rv2Recipe} from './rv2-recipes.mjs';
let capture,mode='capture',checks=0,groups=0;
globalThis.__rv313={
 capture(project,q,survey,request,seed,reserve){
  if(!capture&&reserve?.connectedOnly)
   capture={project:structuredClone(project),q,survey,request,seed,reserve:{...reserve}};
 },
 check(){checks++;},
 group(project){
  groups++;
  if(mode==='conflict'){
   const w=project.world,ns=w.allocation.namespaces[0];
   const road=structuredClone(w.entities.find(e=>e.kind==='road'&&e.payload.class==='ordinary'));
   road.id='e:'+ns.namespace+':'+(++ns.highWater);
   w.entities.push(road);
  }
  if(mode==='unexpected')throw new TypeError('unexpected trial failure');
  return mode==='budget';
 }
};
registerHooks({load(url,ctx,next){
 const mod=next(url,ctx);
 if(url.endsWith('/native/terraces.js')){
  const token='if(reserve?.connectedOnly){';
  const source=String(mod.source).replace(token,'globalThis.__rv313.capture(project,q,survey,request,seed,reserve);'+token);
  assert.notEqual(source,String(mod.source));
  return {...mod,source:source+'\nexport {nwPlanShelves};'};
 }
 if(!url.endsWith('/native/mountain-roads.js'))return mod;
 let source=String(mod.source);
 for(const [before,after] of [
  ['function nwCheckMountainNetwork(project,indexed){','function nwCheckMountainNetwork(project,indexed,limit){globalThis.__rv313.check();'],
  ['const meter=nwCreateStructureMeter();','const meter=nwCreateStructureMeter(limit);'],
  ['if(used)try{nwCheckMountainNetwork(project,true);','if(used)try{nwCheckMountainNetwork(project,true,globalThis.__rv313.group(project)?1:undefined);']
 ]){
  assert.equal(source.split(before).length,2,before);
  source=source.replace(before,after);
 }
 return {...mod,source};
}});
const {nwMountainWorld}=await import('../../src/native/mountains.js');
const {nwEarthPreset}=await import('../../src/native/earth.js');
const {NW_ARCHITECT_DEFAULTS}=await import('../../src/native/architecture-rules.js');
const {nwSettleShelves,nwPlanShelves}=await import('../../src/native/terraces.js');
const {nwMountainRoads}=await import('../../src/native/mountain-roads.js');
const {nwTerrainDraftSteps}=await import('../../src/native/engine/world-terrain.js');
nwMountainWorld(rv2Recipe('stress',nwEarthPreset,NW_ARCHITECT_DEFAULTS));
assert(capture);
const {q,survey,request,seed}=capture;
let expected,reference;
for(mode of ['serial','grouped','conflict','budget','unexpected']){
 const project=structuredClone(capture.project),reserve={...capture.reserve};
 checks=groups=0;
 function* trial(){
  const result=mode==='serial'?nwPlanShelves(project,q,survey,request,seed,reserve,nwMountainRoads):
   nwSettleShelves(project,q,survey,request,seed,reserve);
  const before=structuredClone(project);
  reserve.populate();
  return {before,project,result,corridors:reserve.corridors};
 }
 const run=()=>nwTerrainDraftSteps(trial()).next().value;
 if(mode==='unexpected'){
  assert.throws(run,/unexpected trial failure/);
  assert.deepEqual(project,capture.project);
  assert.deepEqual(reserve,capture.reserve);
 }else{
  const actual=run();
  if(mode==='serial'){
   assert(checks>1);
   reference=checks;
   expected=actual;
  }else{
   assert.equal(groups,1);
   assert.equal(checks,mode==='grouped'?1:reference+1);
   assert.deepEqual(actual,expected);
  }
 }
 console.log(JSON.stringify({mode,checks,groups}));
}
