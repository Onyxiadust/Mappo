// Run from the repository root with Node 24. One JSON record per operation.
// Instrument in memory only. Each case starts in its own process.
import {registerHooks} from 'node:module';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {cpus} from 'node:os';
const cases={
 medium:[1200,960,'random',0],small:[720,560,'random',0],
 mountains:[1200,960,'mountains',4],large:[2000,1600,'random',8],
 stress:[2000,1600,'random',20],wooded:[1200,960,'watershed',6]
};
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
const {nwPlanTerrain}=await import(prefix+'settlement-plan.js');
const [width,height,form,count]=cases[name],stress=name==='stress';
const recipe={...nwEarthPreset(),form,width,height,formatVersion:28,wildBase:27,stage:25,baseVersion:17,
 intensity:stress?'high':'medium',roughness:stress?100:55,wild:{seed:42,cover:name==='wooded'?90:75,farms:48},
 water:{mode:'mixed',seed:42,width:stress?24:12,count:stress?6:0,lakes:stress?4:0,coasts:stress?2:0,shore:'natural',density:stress?'exact':'moderate',locked:false},
 regionPlan:{town:'auto',count,pin:null,seed:42,locked:false,streetSeed:42,parcelSeed:42,buildingSeed:42,density:{0:100},architecture:{...NW_ARCHITECT_DEFAULTS,labels:true,share:35}}};
function measure(op,fn){
 if(process.env.AUDIT)seen=new Map();
 times={};const before=process.memoryUsage().heapUsed,t=performance.now();
 let value,error;
 try{value=fn();}catch(e){error=e.message;process.exitCode=1;}
 const ms=performance.now()-t,heap=process.memoryUsage().heapUsed;
 const c=value?.city??value;
 const counts=c?.plan?{buildings:c.plan.areas.filter(a=>a.kind==='building').length,settlements:c.plan.areas.filter(a=>a.kind==='settlement').length,
 roads:c.plan.roads.length,trees:c.wilderness?.instances.length,bytes:c.bytes.length}:undefined;
 // Compare generated archives across builds without masking ID references.
 // Assign each fresh namespace its own stable ordinal in first-use order.
 let archiveDigest;
 if(process.env.PARITY&&c?.bytes){
  const ids=new Map();
  const {createdAt,savedAt,...archive}=JSON.parse(new TextDecoder().decode(c.bytes));
  const text=JSON.stringify(archive).replace(/[0-9a-f]{32}/g,id=>{
   if(!ids.has(id))ids.set(id,'namespace-'+ids.size);
   return ids.get(id);
  });
  archiveDigest=createHash('sha256').update(text).digest('hex');
 }
 emit({name,run,op,archiveDigest,geometryFrequency:seen?[...seen.values()]:undefined,ms,heapBefore:before,heapAfter:heap,peakKiB:process.resourceUsage().maxRSS,counts,times,error});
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
