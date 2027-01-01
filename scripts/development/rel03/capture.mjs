// Run in a fresh Node process. This loader is scoped to this process only.
import {registerHooks} from 'node:module';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const dir=process.argv[2];
assert(dir,'supply a scratch directory');
mkdirSync(dir,{recursive:true});
const baseline=JSON.parse(readFileSync(new URL('../rel02/world.json',import.meta.url)));
const target=new URL('../../../src/native/engine/world-geometry.js',import.meta.url).href;
const marker='export const nwPrepareTerrainBands=nwCreateTerrainPreparation(';
let installed=false,active=false,models,cache,firstFailure,seed;
const hooks=registerHooks({load(url,context,next){
 const result=next(url,context);
 if(url!==target)return result;
 const source=Buffer.from(result.source).toString();
 assert.equal(source.split(marker).length,2);
 installed=true;
 return {...result,source:source.replace(marker,'const prepareOriginal=nwCreateTerrainPreparation(')+
 '\nexport function nwPrepareTerrainBands(...args){return globalThis.__rel03Observe(prepareOriginal(...args))}\n'};
}});
globalThis.__rel03Observe=original=>{
 if(!active)return original;
 let model;
 return Object.freeze({...original,surface(...args){
  const answer=original.surface(...args);
  if(!active)return answer;
  if(!model){
   const key=JSON.stringify(original.bands.map(b=>[b.id,b.payload.parentId,b.payload.deltaMm,b.geometry.polygons[0].outer]));
   if(!models.has(key))models.set(key,{bands:JSON.parse(key),queries:new Map()});
   model=models.get(key);
  }
  const {x,y}=args[0];
  // Shadow failures are reported outside the planner, even if it catches errors.
  if(!firstFailure)try{
   model.adapter??=terrain(model.bands,cache);
   const shadow=model.adapter.surface({x,y});
   assert.deepEqual(shadow,answer);
  }catch(error){firstFailure=new Error(JSON.stringify({seed,x,y,answer}),{cause:error});}
  const key=x+','+y;
  const prior=model.queries.get(key);
  if(prior){
   if(answer.kind!==prior[2].kind||answer.bandId!==prior[2].bandId||answer.heightMm!==prior[2].heightMm||answer.kind==='cliff')assert.deepEqual(answer,prior[2]);
   prior[3]++;
  }else model.queries.set(key,[x,y,answer,1]);
  return answer;
 }});
};
const {nwWorldPreset,nwMountainWorld}=await import('../../../src/native/mountains.js');
assert(installed);
hooks.deregister();
const {terrain}=await import('./bands.mjs');
const hash=o=>createHash('sha256').update(JSON.stringify(o)).digest('hex');
for(const {recipe,result} of baseline.rows){
 models=new Map();cache=new Map();seed=recipe.seed;
 active=true;
 const city=nwMountainWorld(nwWorldPreset(structuredClone(recipe)));
 active=false;
 if(firstFailure)throw firstFailure;
 const {project,canvas,palette,scatter}=JSON.parse(new TextDecoder().decode(city.bytes));
 const sha256=hash(JSON.stringify([project,canvas,palette,scatter]).replace(/[0-9a-f]{32}/g,'namespace'));
 const counts={};
 for(const e of project.world.entities)counts[e.kind]=(counts[e.kind]??0)+1;
 const cores=city.summary.towns.cores;
 assert.deepEqual({sha256,counts,relations:project.world.relations.length,bytes:city.bytes.length,
  requested:cores.reduce((n,c)=>n+c.requested,0),target:cores.reduce((n,c)=>n+c.target,0)},result);
 const trace=Array.from(models.values(),m=>({bands:m.bands,queries:[...m.queries.values()]}));
 assert(trace.length);
 writeFileSync(dir+'/'+recipe.seed+'.gz',gzipSync(JSON.stringify({sha256,trace})));
 console.log(recipe.name,trace.map(t=>[t.bands.length,t.queries.length,t.queries.reduce((n,q)=>n+q[3],0)]));
}
