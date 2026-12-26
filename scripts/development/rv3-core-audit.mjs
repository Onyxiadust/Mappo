// Node 24 diagnostic only. Replay the same surveyed roads with both planners.
import {registerHooks} from 'node:module';
import assert from 'node:assert/strict';
import {rv2Recipe} from './rv2-recipes.mjs';
let capture,mode='capture',admissions=0,groups=0;
globalThis.__rv314={
 capture(city,p){capture??={city,p};},
 admit(){admissions++;},
 group(doc){
  groups++;
  if(mode==='invalid'){
   const w=doc.project.world;
   w.entities.push(structuredClone(w.entities[0]));
  }
  if(mode==='unexpected')throw new TypeError('injected group failure');
 }
};
registerHooks({load(url,ctx,next){
 const mod=next(url,ctx);
 if(!url.endsWith('/native/preview-generation.js'))return mod;
 let source=String(mod.source);
 for(const [before,after] of [
  ['function* nwWorldTownsSteps(city,p,local){','globalThis.__rv314.capture(city,p);'],
  ['function nwAdmitTown(city,p,doc){','globalThis.__rv314.admit();'],
  ['if(group&&towns.cores.length)try{','globalThis.__rv314.group(source);']
 ]){
  assert.equal(source.split(before).length,2);
  source=source.replace(before,before+after);
 }
 return {...mod,source:source+'\nexport {nwBuildTownCores};'};
}});
const {nwMountainWorld}=await import('../../src/native/mountains.js');
const {nwEarthPreset}=await import('../../src/native/earth.js');
const {NW_ARCHITECT_DEFAULTS}=await import('../../src/native/architecture-rules.js');
const {nwWorldTowns,nwBuildTownCores}=await import('../../src/native/preview-generation.js');
const {nwTerrainDraftSteps}=await import('../../src/native/engine/world-terrain.js');
nwMountainWorld(rv2Recipe('stress',nwEarthPreset,NW_ARCHITECT_DEFAULTS));
const {city,p}=capture,original=city.bytes.slice();
let reference,serial;
const timing=process.argv.includes('--timing');
const cases=timing?['serial','group',...Array.from({length:5},(_,i)=>i%2?['group','serial']:['serial','group']).flat()]:['serial','group','invalid','unexpected','cancel'];
for(mode of cases){
 const local={cores:new Map(),support:new Map()};
 admissions=groups=0;
 const start=performance.now();
 let ms;
 const steps=nwTerrainDraftSteps(mode==='serial'?nwBuildTownCores(city,p,local,false):nwWorldTowns(city,p,true,local));
 function run(){
  let step;
  do{step=steps.next();}while(!step.done);
  return step.value;
 }
 if(mode==='unexpected'||mode==='cancel'){
  if(mode==='unexpected')assert.throws(run,/injected group failure/);
  else{
   for(let i=0;i<city.summary.regionPlan.centers.length;i++)assert(!steps.next().done);
   steps.return();
  }
  assert.deepEqual(local,{cores:new Map(),support:new Map()});
 }else{
  const result=run();
  ms=performance.now()-start;
  if(mode==='serial'){
   if(reference)assert.deepEqual(result.bytes,reference.bytes);
   reference=result;serial=admissions;
   assert(result.summary.towns.cores.length>1);
  }else{
   assert.equal(groups,1);
   assert.equal(admissions,mode==='group'?1:serial+1);
   assert.deepEqual(result.bytes,reference.bytes);
   assert.deepEqual(result.summary,reference.summary);
   assert.deepEqual(result.plan,reference.plan);
  }
 }
 assert.deepEqual(city.bytes,original);
 console.log(JSON.stringify({mode,admissions,groups,ms}));
}
