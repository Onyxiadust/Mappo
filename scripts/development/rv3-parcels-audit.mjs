// Node 24 diagnostic. Supply the previous street-parcels.js and
// world-buildings.js in one directory. Both paths use the current engine.
import {registerHooks} from 'node:module';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import assert from 'node:assert/strict';
import {rv2Recipe} from './rv2-recipes.mjs';
const reference=process.argv[2];
assert(reference,'Pass a directory containing the reference parcel and building modules');
let input;
globalThis.__rv316=(network,p)=>{input??={network,p};};
registerHooks({load(url,ctx,next){
 const mod=next(url,ctx);
 const {pathname,search}=new URL(url);
 if(!pathname.endsWith('/native/street-parcels.js')&&!pathname.endsWith('/native/world-buildings.js'))return mod;
 const old=search==='?reference';
 let source=old?readFileSync(join(reference,pathname.split('/').at(-1)),'utf8'):String(mod.source);
 if(pathname.endsWith('/street-parcels.js')){
  if(old)source=source.replace("'./world-buildings.js'","'./world-buildings.js?reference'");
  else source=source.replace('const source=JSON.parse','globalThis.__rv316(network,p);const source=JSON.parse');
  source+='\nexport {nwStreetLots};';
 }
 return {...mod,source};
}});
const {nwMountainWorld}=await import('../../src/native/mountains.js');
const {nwEarthPreset}=await import('../../src/native/earth.js');
const {NW_ARCHITECT_DEFAULTS}=await import('../../src/native/architecture-rules.js');
const {nwTerrainDraftSteps}=await import('../../src/native/engine/world-terrain.js');
const before=await import('../../src/native/street-parcels.js?reference');
const after=await import('../../src/native/street-parcels.js');
nwMountainWorld(rv2Recipe('stress',nwEarthPreset,NW_ARCHITECT_DEFAULTS));
const {network,p}=input,original=network.bytes.slice();
const {project}=JSON.parse(new TextDecoder().decode(original));
function run(fn){
 function* work(){return fn();}
 return nwTerrainDraftSteps(work()).next().value;
}
const rows=[];
for(let i=-1;i<7;i++){
 const row={};
 for(const api of i%2?[after,before]:[before,after]){
  const start=performance.now(),layout=run(()=>api.nwStreetLots(network,p,project.world,1,null));
  row[api===before?'before':'after']=performance.now()-start;
  const data=JSON.stringify(layout);
  if(row.data)assert(row.data===data,'lot order or coordinates changed');
  else row.data=data;
 }
 delete row.data;
 if(i>=0)rows.push(row);
}
console.log(JSON.stringify(rows));
for(const density of [100,70,0]){
 const recipe={...p,regionPlan:{...p.regionPlan,density:{0:density}}};
 const build=api=>run(()=>api.nwStreetParcels(network,recipe,null));
 const a=build(before),b=build(after);
 for(const key of ['bytes','summary','plan','propertyLabels','propertyCanvas','landmarks','planning','frontage'])
  assert.deepEqual(b[key],a[key],key);
 assert.deepEqual(network.bytes,original);
 console.log(JSON.stringify({density,lots:b.summary.parcels.count,buildings:b.summary.buildings.count,expanded:b.summary.buildings.expanded}));
}
