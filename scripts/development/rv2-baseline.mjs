// Run from the repository root with Node 24. One JSON record per operation.
// Instrument in memory only. Each case starts in its own process.
import {registerHooks} from 'node:module';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {cpus} from 'node:os';
import {cases,rv2Recipe} from './rv2-recipes.mjs';
const [mode,...args]=process.argv.slice(2);
const emit=data=>console.log(JSON.stringify(data));
if(mode!=='--case'){
 const names=args.length?[mode,...args]:mode?[mode]:Object.keys(cases);
 const repeats=Number(process.env.REPEATS||3);
 if(!Number.isSafeInteger(repeats)||repeats<1||names.some(k=>!Object.hasOwn(cases,k)))throw Error('Invalid runs or case name');
 emit({node:process.version,audit:!!process.env.AUDIT,detail:!!process.env.DETAIL,plain:!!process.env.PLAIN,generateOnly:!!process.env.GENERATE_ONLY,cpu:cpus()[0].model,repeats,html:createHash('sha256').update(readFileSync('artifacts/native-preview/mappo-new-world.html')).digest('hex')});
 for(let i=1;i<=repeats;i++)for(const name of names){
  const r=spawnSync(process.execPath,[fileURLToPath(import.meta.url),'--case',name,String(i)],{timeout:180000,stdio:'inherit'});
  if(r.status!==0){emit({name,i,error:r.error?.message||r.signal||r.status});process.exitCode=1;}
 }
 process.exit();
}
const [name,run]=args;
const stages={
 'mountains':'nwMountainBands nwBuildLandscape nwStudioReshapeSettlement nwStudioReshapeLake',
 'waterways':'nwWaterways','topography':'nwSurveyTerrain nwSurveyExtent',
 'settlement-plan':'nwPlanSettlements','regional-highways':'nwRegionalHighways',
 'preview-generation':'nwWorldTowns nwWorldUplands','local-streets':'nwLocalStreets',
 'street-parcels':'nwStreetParcels nwStreetLots','world-buildings':'nwWorldBuildings',
 'wild-country':'nwWildCountry nwCommitForests nwForestOutline',
 'studio-regenerate':'nwRegenerateSettlement','engine/world-scatter':'nwEvaluateScatter',
 'engine/world-archive':'nwEncodeNativeDocument nwDecodeNativeDocument',
 'engine/world-geometry':'nwValidateGeometry','engine/world-relationships':'nwValidateRelationships',
 'engine/preview-renderer':'nwRenderPlan'
};
if(process.env.DETAIL){
 stages['preview-generation']+=' nwWorldClimb nwFitRegionalFrontage nwAdmitTown';
 stages['river-town']='nwSerpentineRoads';
 stages.waterfront='nwMetropolis';
}
if(process.env.AUDIT){
 stages.terraces='nwSettleShelves';
 stages['land-survey']='nwRoyalSurvey';
}
let times={},stack=[],seen;
globalThis.__rv2=(key,fn)=>function(...params){
 const row=times[key]??={calls:0,self:0,total:0};
 // Separate audit only. Equal data does not imply equal validation options or authority.
 if(seen&&key==='nwValidateGeometry'){
  const canonical=JSON.stringify(params[0],(_,v)=>v&&typeof v==='object'&&!Array.isArray(v)?
   Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v);
  const signature=createHash('sha256').update(canonical).digest('hex');
  seen.set(signature,(seen.get(signature)??0)+1);
 }
 const item={nested:0};stack.push(item);
 const start=performance.now();
 try{return fn.apply(this,params);}
 finally{
  const elapsed=performance.now()-start;
  stack.pop();if(stack.length)stack.at(-1).nested+=elapsed;
  row.calls++;row.total+=elapsed;row.self+=elapsed-item.nested;
 }
};
const prefix=new URL('../../src/native/',import.meta.url).href;
registerHooks({load(url,ctx,next){
 const mod=next(url,ctx);
 if(!url.startsWith(prefix))return mod;
 const file=url.slice(prefix.length,-3);
 let source=Buffer.from(mod.source).toString();
 if(file==='mountains')source+='\nexport {nwRegionalDraft,nwTunedWorld};';
 if(!process.env.PLAIN)for(const k of stages[file]?.split(' ')??[]){
  if(!source.includes('function '+k+'('))throw Error('Missing probe '+k);
  source+='\n'+k+'=globalThis.__rv2("'+k+'",'+k+');';
 }
 return {...mod,source};
}});
const m=await import(prefix+'mountains.js'),w=await import(prefix+'wild-country.js');
const {nwRegenerateSettlement}=await import(prefix+'studio-regenerate.js');
const {nwEarthPreset}=await import(prefix+'earth.js');
const {NW_ARCHITECT_DEFAULTS}=await import(prefix+'architecture-rules.js');
const {nwSettlementHomes}=await import(prefix+'engine/world-relationships.js');
const {nwCreateStructureMeter}=await import(prefix+'engine/world-structure.js');
const {nwPlanTerrain}=await import(prefix+'settlement-plan.js');
const recipe=rv2Recipe(name,nwEarthPreset,NW_ARCHITECT_DEFAULTS);
function measure(op,fn){
 if(process.env.AUDIT)seen=new Map();
 times={};const before=process.memoryUsage().heapUsed,cpu=process.cpuUsage(),t=performance.now();
 let value,error;
 try{value=fn();}catch(e){error=e.message;process.exitCode=1;}
 const ms=performance.now()-t,used=process.cpuUsage(cpu),cpuMs=(used.user+used.system)/1000,heap=process.memoryUsage().heapUsed;
 const c=value?.city??value;
 const counts=c?.plan?{buildings:c.plan.areas.filter(a=>a.kind==='building').length,settlements:c.plan.areas.filter(a=>a.kind==='settlement').length,
 roads:c.plan.roads.length,trees:c.wilderness?.instances.length,bytes:c.bytes.length}:undefined;
 // Compare generated archives across builds without masking ID references.
 // Assign each fresh namespace its own stable ordinal in first-use order.
 let archiveDigest;
 if(process.env.PARITY&&c?.bytes){
  const ids=new Map();
  const {createdAt,savedAt,...archive}=JSON.parse(new TextDecoder().decode(c.bytes));
  if(counts?.settlements){
   const homes=nwSettlementHomes(archive.project.world,nwCreateStructureMeter());
   counts.minimumHomes=Math.min(...homes.values());
   if(homes.size!==counts.settlements||counts.minimumHomes<1){
    error='Settlement ownership check failed';process.exitCode=1;
   }
  }
  const text=JSON.stringify(archive).replace(/[0-9a-f]{32}/g,id=>{
   if(!ids.has(id))ids.set(id,'namespace-'+ids.size);
   return ids.get(id);
  });
  archiveDigest=createHash('sha256').update(text).digest('hex');
 }
 emit({name,run,op,archiveDigest,geometryFrequency:seen?[...seen.values()]:undefined,ms,cpuMs,heapBefore:before,heapAfter:heap,peakKiB:process.resourceUsage().maxRSS,counts,times,error});
 return c;
}
const city=measure('generate',()=>m.nwMountainWorld(recipe));
if(process.env.GENERATE_ONLY||!city||name!=='medium')process.exit();
const lake=city.plan.areas.find(a=>a.waterKind==='lake'),town=city.plan.areas.find(a=>a.kind==='settlement');
const shift=polys=>{const q=structuredClone(polys);q[0].outer[0].x+=0.1;return q;};
const grove=city.wilderness.sources.find(s=>city.wilderness.forestLayers.has(s.key));
measure('forest vertex',()=>w.nwForestOutline(city,grove.key,shift(grove.operations[0].shape.polygons)));
measure('forest regenerate',()=>w.nwCommitForests(city,grove.key,282));
measure('lake vertex',()=>m.nwStudioReshapeLake(city,lake.id,shift(lake.polygons)));
measure('settlement vertex',()=>m.nwStudioReshapeSettlement(city,town.id,shift(town.polygons)));
measure('settlement regenerate',()=>nwRegenerateSettlement(city,town.id,282));
const cache={},base=m.nwTunedWorld(nwPlanTerrain(recipe),{});
measure('prime regional cache',()=>m.nwRegionalDraft(base,recipe,cache,{}));
measure('cover 75 to 80',()=>m.nwRegionalDraft(base,{...recipe,wild:{...recipe.wild,cover:80}},cache,{}));
measure('density 100 to 90',()=>m.nwRegionalDraft(base,{...recipe,regionPlan:{...recipe.regionPlan,density:{0:90}}},cache,{}));
