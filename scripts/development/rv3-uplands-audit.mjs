// Node 24 only. Hold the surveyed input fixed and compare full editor output.
import {registerHooks} from 'node:module';
import assert from 'node:assert/strict';
import {rv2Recipe} from './rv2-recipes.mjs';
let input,mode='capture',admissions=0,checks=0;
globalThis.__rv315={
 capture(city,p){input??={city,p};},
 check(){checks++;},
 admit(doc){
  admissions++;
  if(admissions!==1)return;
  if(mode==='invalid'){
   const w=doc.project.world;
   w.entities.push(structuredClone(w.entities[0]));
  }
  if(mode==='unexpected')throw new TypeError('injected final failure');
 }
};
registerHooks({load(url,ctx,next){
 const mod=next(url,ctx);
 if(!url.endsWith('/native/preview-generation.js'))return mod;
 let source=String(mod.source);
 for(const [token,call] of [
  ['function* nwWorldUplandsSteps(city,p){','capture(city,p)'],
  ['function nwAdmitTown(city,p,doc){','admit(doc)'],
  ['accept(base,recipe,doc){','check()']
 ]){
  assert.equal(source.split(token).length,2);
  source=source.replace(token,token+'globalThis.__rv315.'+call+';');
 }
 return {...mod,source:source+'\nexport {nwFinishUplands,nwSerialUplands};'};
}});
const {nwMountainWorld}=await import('../../src/native/mountains.js');
const {nwEarthPreset}=await import('../../src/native/earth.js');
const {NW_ARCHITECT_DEFAULTS}=await import('../../src/native/architecture-rules.js');
const {nwWorldUplands,nwFinishUplands,nwSerialUplands}=await import('../../src/native/preview-generation.js');
const {nwTerrainDraftSteps}=await import('../../src/native/engine/world-terrain.js');
nwMountainWorld(rv2Recipe('stress',nwEarthPreset,NW_ARCHITECT_DEFAULTS));
const {city,p}=input;
const original=structuredClone(city);
let reference,serial;
const timing=process.argv.includes('--timing');
const cases=timing?['serial','group',...Array.from({length:5},(_,i)=>i%2?['group','serial']:['serial','group']).flat()]:['serial','group','invalid','unexpected','cancel'];
for(mode of cases){
 admissions=checks=0;
 const start=performance.now();
 let ms;
 const steps=nwTerrainDraftSteps(mode==='serial'?nwFinishUplands(city,p,nwSerialUplands):nwWorldUplands(city,p,true));
 function run(){
  let step;
  do{step=steps.next();}while(!step.done);
  return step.value;
 }
 if(mode==='unexpected')assert.throws(run,/injected final failure/);
 else if(mode==='cancel'){
  assert(!steps.next().done);
  assert(checks>0);
  steps.return();
  assert.equal(admissions,0);
 }else{
  const result=run();
  ms=performance.now()-start;
  if(mode==='serial'){
   assert(admissions>1);
   serial=admissions;
   reference??=result;
  }else{
   assert.equal(checks,serial);
   assert.equal(admissions,mode==='group'?1:1+serial);
  }
  for(const key of ['bytes','summary','plan','propertyLabels','propertyCanvas','landmarks','planning'])
   assert.deepEqual(result[key],reference[key],key);
 }
 assert.deepEqual(structuredClone(city),original,'upstream city changed');
 console.log(JSON.stringify({mode,admissions,checks,ms}));
}
