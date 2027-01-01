// RV3-01 and RV3-02. Run under Node 24 from the repository root. Probes exist only
// in this process. Never replace a validation or persist a generated draft.
import {registerHooks} from 'node:module';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {cases,rv2Recipe} from './rv2-recipes.mjs';
const [mode='edits',name='medium']=process.argv.slice(2);
assert(['edits','validation','trial','survey','terrain','identities','network','local','archive'].includes(mode)&&Object.hasOwn(cases,name));
const hash=data=>createHash('sha256').update(data).digest('hex');
if(mode==='validation')Error.stackTraceLimit=40;
const html=hash(readFileSync('artifacts/native-preview/mappo-new-world.html'));
const root=new URL('../../src/native/',import.meta.url).href;
const stages={
 'preview-generation':'nwRegionalTownDraft nwAttachTown',
 'mountains':'nwMountainBands nwBuildLandscape','waterways':'nwWaterways',
 'settlement-plan':'nwPlanSettlements','regional-highways':'nwRegionalHighways',
 'local-streets':'nwLocalStreets nwNeighborhood','street-parcels':'nwStreetParcels',
 'wild-country':'nwWildCountry nwWildSurvey','engine/world-geometry':'nwValidateGeometry',
 'engine/world-relationships':'nwValidateRelationships','engine/world-scatter':'nwEvaluateScatter',
 'engine/world-archive':'nwEncodeNativeDocument nwDecodeNativeDocument'
};
if(mode==='archive')stages['engine/world-archive']+=' nwArchiveWrite nwArchiveParse';
const emit=data=>console.log(JSON.stringify({html,name,...data}));
function digest(bytes){
 const {createdAt,savedAt,...doc}=JSON.parse(new TextDecoder().decode(bytes));
 const ids=new Map();
 return hash(JSON.stringify(doc).replace(/[0-9a-f]{32}/g,id=>{
  if(!ids.has(id))ids.set(id,'namespace-'+ids.size);
  return ids.get(id);
 }));
}
let trace=[],counts={},checks=[];
const sorted=(_,v)=>v&&typeof v==='object'&&!Array.isArray(v)?
 Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v;
globalThis.__rv3=(key,fn)=>function(...args){
 counts[key]=(counts[key]??0)+1;
 if(mode==='archive'&&['nwArchiveWrite','nwArchiveParse'].includes(key)){
  const meter=args[1],before=meter.snapshot().remaining,start=performance.now();
  try{return fn.apply(this,args);}
  finally{checks.push([key,before-meter.snapshot().remaining,performance.now()-start]);}
 }
 if(mode==='validation'&&key==='nwValidateGeometry'){
  const [project,meter,options={}]=args;
  const data=hash(JSON.stringify(project,sorted));
  const frames=new Error().stack.split('\n').slice(2).map(s=>s.trim().replace(root,''));
  const caller=frames[0];
  const path=frames.filter(f=>/nw(EncodeNativeDocument|DecodeNativeDocument|ValidateRelationships|ValidateGeometryForReview|TownAdmission)|\b(admit|stage|open|review|prepare|applyMove)\b/.test(f)).map(f=>f.split(' (')[0]);
  const shape=Object.keys(options).sort().map(k=>[k,typeof options[k]==='object'&&options[k]!==null?'opaque':String(options[k])]);
  const before=meter?.snapshot?.().remaining;
  let ok=false;
  try{const result=fn.apply(this,args);ok=true;return result;}
  finally{
   checks.push({data,caller,path,shape,ok,charge:before===undefined?null:before-meter.snapshot().remaining});
  }
 }
 const result=fn.apply(this,args);
 if(mode!=='validation'&&result?.bytes&&['nwBuildLandscape','nwPlanSettlements','nwRegionalHighways','nwLocalStreets','nwStreetParcels','nwWildCountry'].includes(key))
  trace.push([key,result.bytes]);
 return result;
};
globalThis.__localHit=key=>counts[key]=(counts[key]??0)+1;
registerHooks({load(url,ctx,next){
 const mod=next(url,ctx);
 if(!url.startsWith(root))return mod;
 const file=url.slice(root.length,-3);
 if(!stages[file])return mod;
 let source=Buffer.from(mod.source).toString();
 // Test-only map entity namespaces. Production keeps its entropy source.
 if(file==='mountains'&&mode==='identities'){
  assert(source.includes('const ns=nwSecureNamespace(),project='));
  source=source.replace('const ns=nwSecureNamespace(),project=', 'const ns=globalThis.__rv3Namespace,project=');
 }
 if(mode==='local'){
  const probes={
   'street-parcels':['groups[groups.length-1]=prior.lots;', 'lots'],
   'preview-generation':['?prior.draft:', 'core'],
   'local-streets':['block=prior.block;', 'street']
  };
  if(probes[file]){
   const [part,k]=probes[file];
   assert(source.includes(part));
   const call='globalThis.__localHit("'+k+'")';
   source=source.replace(part,k==='core'?'?('+call+',prior.draft):':'{'+call+';'+part+'}');
  }
 }
 if(file==='mountains')source+='\nexport {nwRegionalDraft,nwTunedWorld,nwTerrainSteps};';
 for(const fn of stages[file].split(' ')){
  assert(source.includes('function '+fn+'('),fn);
  source+='\n'+fn+'=globalThis.__rv3("'+fn+'",'+fn+');';
 }
 return {...mod,source};
}});
const {nwTunedWorld,nwRegionalDraft,nwMountainWorld,nwTerrainSteps}=await import(root+'mountains.js');
const {nwPlanTerrain,nwRegionRecipe}=await import(root+'settlement-plan.js');
const {nwEarthPreset}=await import(root+'earth.js');
const {NW_ARCHITECT_DEFAULTS}=await import(root+'architecture-rules.js');
const original=rv2Recipe(name,nwEarthPreset,NW_ARCHITECT_DEFAULTS);
if(mode==='archive'){
 const start=performance.now(),city=nwMountainWorld(original);
 const elapsed=performance.now()-start;
 emit({elapsed,counts,checks,trace:trace.map(([k,b])=>[k,digest(b)]),digest:digest(city.bytes)});
}else if(mode==='identities'){
 assert.equal(name,'stress');
 let reference,editedReference;
 for(const digit of ['0','f']){
  globalThis.__rv3Namespace=digit.repeat(32);
  const city=nwMountainWorld(original);
  const result={label:digit,buildings:city.plan.areas.filter(a=>a.kind==='building').length,digest:digest(city.bytes)};
  emit(result);
  assert.equal(result.buildings,1286);
  if(reference)assert.equal(result.digest,reference.digest);
  reference=result;
  // RV3-11B. The first building move used to exhaust Apply during Undo
  // accounting for the zero namespace and silently select a smaller layout.
  const edited=structuredClone(original);
  edited.regionPlan.density[city.summary.regionPlan.centers.at(-1).id]=70;
  const changed=nwMountainWorld(edited);
  const density={label:digit+'-density',buildings:changed.plan.areas.filter(a=>a.kind==='building').length,digest:digest(changed.bytes)};
  emit(density);
  // Density can only remove homes in the target settlement. Earlier
  // generations used a different network and could grow when thinned.
  const before=city.summary.buildings.counts,expected=before.slice();
  expected[expected.length-1]=Math.max(1,Math.round(before.at(-1)*.7));
  assert.deepEqual(changed.summary.buildings.counts,expected);
  assert.deepEqual(changed.plan.roads,city.plan.roads);
  const outlines=c=>c.plan.areas.filter(a=>a.kind==='settlement').map(a=>a.polygons);
  assert.deepEqual(outlines(changed),outlines(city));
  assert.equal(density.buildings,1270);
  if(editedReference)assert.equal(density.digest,editedReference.digest);
  editedReference=density;
 }
}else if(mode==='terrain'){
 const {nwFinishStudioSteps}=await import(root+'studio-progress.js');
 const recipe=nwPlanTerrain(nwRegionRecipe(original)),cache={};
 function build(label,p,tune,slot){
  counts={};trace=[];
  const start=performance.now(),result=nwFinishStudioSteps(nwTerrainSteps(p,tune,false,slot));
  const row={label,ms:performance.now()-start,counts,digest:digest(result.bytes)};
  assert(counts.nwBuildLandscape&&counts.nwValidateGeometry);
  emit(row);
  return row;
 }
 const first=build('prime',recipe,{},cache);
 for(const key of ['repeat','locked','treeDensity','waterSeed','winding','branching','length','lakeSize','lakePosition','height','peaks','cluster','steepness','seed','width','roughness']){
  const p=structuredClone(recipe),tune={};
  if(key==='locked')p.locked=p.water.locked=true;
  else if(key==='waterSeed')p.water.seed++;
  else if(['seed','width','roughness'].includes(key))p[key]--;
  else if(key!=='repeat')tune[key]=25;
  const hit=build(key,p,tune,{...cache}),cold=build(key+'-fresh',p,tune,null);
  assert.equal(hit.digest,cold.digest,key);
  const same=['repeat','locked','treeDensity'].includes(key);
  if(same)assert.equal(hit.digest,first.digest);
  assert.equal(!!hit.counts.nwWaterways,!same,key);
  assert.equal(!!hit.counts.nwMountainBands,['height','peaks','cluster','steepness','seed','width','roughness'].includes(key),key);
 }
}else if(mode==='validation'){
 const city=nwMountainWorld(original);
 assert.equal(checks.length,counts.nwValidateGeometry);
 emit({mode,digest:digest(city.bytes),counts,checks});
}else{
 await auditEdits();
}
async function auditEdits(){
 // Fork each trial from the same primed regional cache. Separate shallow
 // copies model one control at a time, including Studio's token resets.
 const baseline={},recipe=nwRegionRecipe(original);
 let terrain;
 function run(label,raw,cache,tune={},rebuild=false){
  trace=[];counts={};
  const p=nwRegionRecipe(raw),start=performance.now();
  const base=rebuild?nwTunedWorld(nwPlanTerrain(p),tune):terrain;
  if(label==='prime')terrain=base;
  const city=nwRegionalDraft(base,p,cache,tune);
  const ms=performance.now()-start;
  const stages=trace.map(([key,bytes])=>[key,digest(bytes)]);
  const cloneStart=performance.now();
  const clone=structuredClone(city);
  const cloneMs=performance.now()-cloneStart;
  assert.equal(clone.bytes.length,city.bytes.length);
  const result={label,ms,cloneMs,counts,stages,digest:digest(city.bytes),bytes:city.bytes.length,
   buildings:city.plan.areas.filter(a=>a.kind==='building').length};
  emit(result);
  return result;
 }
 const prime=run('prime',recipe,baseline,{},true);
 const digestBefore=digest(baseline.physical.bytes);
 if(mode==='local'){
  const last=baseline.network.city.summary.regionPlan.centers.at(-1).id;
  const keys=name==='medium'?['densityOne','buildingSeed','labels','parcelSeed','streetSeed','spacing','planSeed']:['densityOne','buildingSeed'];
  for(const [i,key] of keys.entries()){
   const raw=structuredClone(original),tune={};
   if(key==='densityOne')raw.regionPlan.density[last]=70;
   else if(key==='labels')raw.regionPlan.architecture.labels=false;
   else if(key==='spacing')tune.spacing=25;
   else if(key==='planSeed')raw.regionPlan.seed++;
   else raw.regionPlan[key]++;
   const local=Object.fromEntries(Object.entries(baseline.local).map(([k,v])=>[k,v instanceof Map?new Map(v):v]));
   const warm=()=>run(key,raw,{...baseline,local},tune);
   const control=()=>run(key+'-control',raw,{...baseline,local:null},tune);
   const results=(i%2?[control,warm]:[warm,control]).map(fn=>fn());
   const [a,b]=i%2?results.reverse():results;
   assert.equal(a.digest,b.digest,key);
   assert.deepEqual(a.stages,b.stages,key);
   assert.equal(a.buildings,b.buildings,key);
   // Each reused local template already went through its standalone
   // town check. The actual weld and archive checks still run.
   for(const check of ['nwValidateGeometry','nwValidateRelationships'])
    assert.equal(a.counts[check]+(a.counts.core??0),b.counts[check],check);
   for(const check of ['nwAttachTown','nwEncodeNativeDocument','nwDecodeNativeDocument'])
    assert.equal(a.counts[check],b.counts[check],check);
   assert.equal(digest(baseline.physical.bytes),digestBefore);
   if(key==='streetSeed')assert(!a.counts.street&&!a.counts.core);
   if(key==='parcelSeed')assert(!a.counts.lots);
   if(key==='buildingSeed')assert(!a.counts.core);
  }
  return;
 }
 if(mode==='network'){
  const before=digest(baseline.network.city.bytes);
  for(const [i,key] of (name==='medium'?['buildingSeed','streetSeed','parcelSeed','labels','density','seed','spacing','links']:['buildingSeed']).entries()){
   const raw=structuredClone(original),tune={};
   const hit=i<4;
   if(key==='labels')raw.regionPlan.architecture.labels=false;
   else if(key==='density')raw.regionPlan.density[0]=90;
   else if(key==='spacing'||key==='links')tune[key]=25;
   else raw.regionPlan[key]++;
   const reuse={...baseline};
   const warm=()=>run(key,raw,reuse,tune);
   const cold=()=>run(key+'-fresh',raw,{},tune);
   const results=(i%2?[cold,warm]:[warm,cold]).map(fn=>fn());
   const [a,b]=i%2?results.reverse():results;
   assert.equal(a.digest,b.digest,key);
   assert.equal(a.buildings,b.buildings,key);
   assert.equal(!!a.counts.nwPlanSettlements,!hit,key);
   assert.equal(!!a.counts.nwRegionalHighways,!hit,key);
   assert(a.counts.nwValidateGeometry&&a.counts.nwStreetParcels);
   assert.equal(digest(baseline.network.city.bytes),before);
   if(key==='buildingSeed'){
    const back=run('return',recipe,reuse);
    assert.equal(back.digest,prime.digest);
    assert.deepEqual(back.stages.map(([k])=>k),['nwWildCountry']);
    assert(back.counts.nwValidateGeometry>0);
    const again=run('again',raw,reuse,tune);
    assert.equal(again.digest,a.digest);
    assert.deepEqual(again.stages.map(([k])=>k),['nwWildCountry']);
   }
  }
  return;
 }
 if(mode==='survey'){
  assert.equal(prime.counts.nwWildSurvey,1);
  for(const [i,key] of ['treeDensity','groveSize','joining'].entries()){
   const tune={[key]:25};
   const cached=()=>run(key,recipe,{...baseline},tune);
   const cold=()=>run(key+'-rescan',recipe,{...baseline,wildSurvey:null},tune);
   const [a,b]=(i%2?[cold,cached]:[cached,cold]).map(fn=>fn());
   assert.equal(a.digest,b.digest);
   assert.equal((i%2?b:a).counts.nwWildSurvey,undefined);
   assert.equal((i%2?a:b).counts.nwWildSurvey,1);
   assert(a.counts.nwValidateGeometry>0);
   assert.equal(a.counts.nwValidateGeometry,b.counts.nwValidateGeometry);
  }
  const stale=run('stale',recipe,{...baseline,wildSurvey:{...baseline.wildSurvey,text:'different',grid:null}});
  assert.equal(stale.counts.nwWildSurvey,1);
  assert.equal(stale.digest,prime.digest);
  assert.equal(digest(baseline.physical.bytes),digestBefore);
  return;
 }
 if(mode==='trial'){
  // Reuse one upstream snapshot across a single
  // advanced foliage change. Always call the actual wilderness generator
  // and archive admission, then compare against the normal cache miss.
  const tune={treeDensity:25};
  const cached=()=>run('retain-physical',recipe,{...baseline},tune);
  const normal=()=>run('invalidate',recipe,{},tune);
  const sequence=Object.keys(cases).indexOf(name)%2?[normal,cached]:[cached,normal];
  const [a,b]=sequence.map(fn=>fn());
  assert.equal(a.digest,b.digest);
  assert.equal(a.buildings,b.buildings);
  const hit=a.label==='retain-physical'?a:b;
  assert.deepEqual(hit.stages.map(([key])=>key),['nwWildCountry']);
  assert(hit.counts.nwValidateGeometry>0);
  if(name==='medium'){
   const nested={...recipe,formatVersion:29,sculptBase:28,sculpt:{grade:6,water:false,area:0,height:0,protect:[],groves:{}}};
   const reuse={...baseline};
   run('sculpt-prime',nested,reuse,{});
   for(const [label,t] of [['groveSize',{groveSize:-25}],['joining',{joining:35}],['reset',{}]]){
    const result=run(label,nested,reuse,t);
    const fresh=run(label+'-fresh',nested,{},t);
    assert.equal(result.digest,fresh.digest);
    assert.deepEqual(result.stages.map(([k])=>k),['nwWildCountry']);
   }
  }
  assert.equal(digest(baseline.physical.bytes),digestBefore);
  return;
 }
 for(const [key,value] of Object.entries({
  repeat:null,cover:80,farms:55,wildSeed:43,locked:true,labels:false,
  density:{0:90},buildingSeed:43,parcelSeed:43,streetSeed:43,seed:43,
  treeDensity:25,spacing:25,waterSeed:43,terrainSeed:43
 })){
  const p=structuredClone(original),tune={};
  if(key==='repeat'){}
  else if(key==='cover'||key==='farms')p.wild[key]=value;
  else if(key==='wildSeed')p.wild.seed=value;
  else if(key==='labels')p.regionPlan.architecture.labels=value;
  else if(key==='treeDensity'||key==='spacing')tune[key]=value;
  else if(key==='waterSeed')p.water.seed=value;
  else if(key==='terrainSeed')p.seed=value;
  else p.regionPlan[key]=value;
  const rebuild=key==='waterSeed'||key==='terrainSeed';
  // The lock probe forces a downstream call. The Studio itself skips it.
  const cache=rebuild||key==='spacing'?{}:{...baseline,frontage:{...baseline.frontage}};
  const result=run(key,p,cache,tune,rebuild);
  if(key==='repeat')assert.equal(result.digest,prime.digest);
  if(process.env.VERIFY){
   const fresh=run(key+'-fresh',p,{},tune,true);
   assert.equal(result.digest,fresh.digest,key);
  }
 }
}
