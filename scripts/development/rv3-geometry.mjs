// RV3-10. Capture actual regional proposals in memory, then replay the
// geometry pass in both modes with a fresh scope per run. Node 24 only.
import {registerHooks} from 'node:module';
import assert from 'node:assert/strict';
import {cases,rv2Recipe} from './rv2-recipes.mjs';
const name=process.argv[2]??'stress';
assert(Object.hasOwn(cases,name));
// Pass 'law' to compare RV3-11 with RV3-10 geometry enabled in both modes.
const law=process.argv[3]==='law';
const proposals=[];
let capture=true,enabled=true,hits;
globalThis.__rv310={
 record(project){if(capture)proposals.push(structuredClone(project));return law||enabled;},
 enabled(){return enabled;},
 hit(k){if(hits)hits[k]++;}
};
registerHooks({load(url,ctx,next){
 const mod=next(url,ctx);
 if(law&&url.endsWith('/engine/world-structure.js')){
  const source=String(mod.source).replace('allocation.admitted=ids;', 'if(globalThis.__rv310.enabled())allocation.admitted=ids;');
  assert.notEqual(source,String(mod.source));
  return {...mod,source};
 }
 if(law&&url.endsWith('/engine/world-relationships.js')){
  const source=String(mod.source).replace('nwDraftEntranceClear(nwLawPathFrom', '(globalThis.__rv310.enabled()?nwDraftEntranceClear:nwLawBuildingEntranceClear)(nwLawPathFrom')
   .replace('m.spend(old.cost);','globalThis.__rv310.hit("entrance");m.spend(old.cost);');
  assert(source.includes('hit("entrance")')&&source.includes('enabled()?'));
  return {...mod,source};
 }
 if(!url.endsWith('/engine/world-geometry.js'))return mod;
 let source=String(mod.source);
 for(const [token,probe] of [
  ['const cache=nwGeoDraftCache(m);','const cache=nwGeoDraftCache(m)&&globalThis.__rv310.record(project)?nwGeoDraftCache(m):null;'],
  ['m.spend(old.cost-', 'globalThis.__rv310.hit("shape");m.spend(old.cost-'],
  ['before.remaining>=cost){m.spend(cost);','before.remaining>=cost){globalThis.__rv310.hit("pair");m.spend(cost);']
 ]){
  assert.equal(source.split(token).length,2,token);
  source=source.replace(token,probe);
 }
 return {...mod,source};
}});
const root=new URL('../../src/native/',import.meta.url).href;
const {nwMountainWorld}=await import(root+'mountains.js');
const {nwEarthPreset}=await import(root+'earth.js');
const {NW_ARCHITECT_DEFAULTS}=await import(root+'architecture-rules.js');
const {nwTerrainDraftSteps}=await import(root+'engine/world-terrain.js');
const {nwTownAdmission}=await import(root+'engine/town-generator.js');
const {nwCreateStructureMeter,nwPhysicalEditMeter,NW_LIMITS}=await import(root+'engine/world-structure.js');
const {nwValidateGeometryForReview}=await import(root+'engine/world-geometry.js');
const {nwValidateRelationships}=await import(root+'engine/world-relationships.js');
const validate=law?nwValidateRelationships:nwValidateGeometryForReview;
const {nwGetDiagnostic}=await import(root+'engine/world-diagnostic.js');
nwMountainWorld(rv2Recipe(name,nwEarthPreset,NW_ARCHITECT_DEFAULTS));
capture=false;
assert(proposals.length);
function* replay(){
 const results=[];
 for(const project of proposals){
  const m=project.world.entities.length>NW_LIMITS.entities?nwPhysicalEditMeter(12000000):nwCreateStructureMeter();
  let result;
  try{result=nwTownAdmission(m,()=>validate(project,m));}
  catch(e){result=nwGetDiagnostic(e);if(!result)throw e;}
  results.push({result,work:m.snapshot()});
 }
 return results;
}
let reference;
for(let i=0;i<4;i++)for(enabled of i%2?[true,false]:[false,true]){
 hits={shape:0,pair:0,entrance:0};
 const start=performance.now(),results=nwTerrainDraftSteps(replay()).next().value,ms=performance.now()-start;
 if(reference)assert.deepEqual(results,reference);
 else reference=results;
 if(enabled)assert(hits.shape>0);
 if(law)assert.equal(hits.entrance>0,enabled);
 console.log(JSON.stringify({name,law,proposals:proposals.length,i,enabled,ms,hits}));
}
