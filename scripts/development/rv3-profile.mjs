// RV3-07. Run one recipe per fresh Node 24 process. No production instrumentation.
import {registerHooks} from 'node:module';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {cases,rv2Recipe} from './rv2-recipes.mjs';
const [name,mode='profile',...edits]=process.argv.slice(2);
// Diagnostic only. Keep entity IDs stable to isolate byte-dependent Undo costs.
const namespaceDigit=process.env.RV3_NAMESPACE_DIGIT;
if(namespaceDigit!==undefined)assert(/^[a-f0-9]$/.test(namespaceDigit));
assert(Object.hasOwn(cases,name)&&['control','profile'].includes(mode));
const root=new URL('../../src/native/',import.meta.url).href;
const hash=data=>createHash('sha256').update(data).digest('hex');
const html=hash(readFileSync('artifacts/native-preview/mappo-new-world.html'));
function digest(bytes){
 const {createdAt,savedAt,...doc}=JSON.parse(new TextDecoder().decode(bytes));
 const ids=new Map();
 return hash(JSON.stringify(doc).replace(/[0-9a-f]{32}/g,id=>{
  if(!ids.has(id))ids.set(id,'namespace-'+ids.size);
  return ids.get(id);
 }));
}
let profile;
if(mode==='profile')profile=await import('./rv3-timing.mjs');
registerHooks({load(url,ctx,next){
 const mod=next(url,ctx);
 if(!url.startsWith(root)||!url.endsWith('.js'))return mod;
 const file=url.slice(root.length,-3);
 let source=Buffer.from(mod.source).toString();
 if(file==='mountains'&&namespaceDigit!==undefined){
  const token='const ns=nwSecureNamespace(),project=';
  assert.equal(source.split(token).length,2);
  source=source.replace(token,`const ns='${namespaceDigit}'.repeat(32),project=`);
 }
 if(file==='mountains')source+='\nexport {nwRegionalDraft,nwTunedWorld};';
 return {...mod,source:profile?profile.instrument(file,source):source};
}});
const {nwTunedWorld,nwRegionalDraft}=await import(root+'mountains.js');
const {nwPlanTerrain,nwRegionRecipe}=await import(root+'settlement-plan.js');
const {nwEarthPreset}=await import(root+'earth.js');
const {NW_ARCHITECT_DEFAULTS}=await import(root+'architecture-rules.js');
const original=rv2Recipe(name,nwEarthPreset,NW_ARCHITECT_DEFAULTS),baseline={};
let base;
for(const label of ['prime',...edits]){
 const raw=structuredClone(original),tune={};
 if(label==='densityOne')raw.regionPlan.density[baseline.network.city.summary.regionPlan.centers.at(-1).id]=70;
 else if(label==='buildingSeed')raw.regionPlan.buildingSeed++;
 else if(label==='treeDensity')tune.treeDensity=25;
 else assert.equal(label,'prime');
 const cache=label==='prime'?baseline:{...baseline,local:Object.fromEntries(Object.entries(baseline.local).map(([k,v])=>[k,v instanceof Map?new Map(v):v]))};
 const recipe=nwRegionRecipe(raw);
 profile?.reset();
 const start=performance.now();
 base??=nwTunedWorld(nwPlanTerrain(recipe),tune);
 const city=nwRegionalDraft(base,recipe,cache,tune);
 const ms=performance.now()-start;
 const timing=profile?.finish(ms);
 const t=performance.now(),copy=structuredClone(city),cloneMs=performance.now()-t;
 assert.equal(copy.bytes.length,city.bytes.length);
 console.log(JSON.stringify({html,name,mode,namespaceDigit,label,ms,cloneMs,digest:digest(city.bytes),bytes:city.bytes.length,
  buildings:city.plan.areas.filter(a=>a.kind==='building').length,timing}));
}
