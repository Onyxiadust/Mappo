import {nwSettlementProfiles,nwTaggedDraft,nwApplyCharacter,nwCharacterSurvey,nwShopTarget,nwHouseLook} from './settlement-character.js';
import {nwSettlementDelta} from './settlement-expansion.js';
import {nwConstructRiverBanks} from './engine/world-water.js';
import {nwBoundRiver,nwOnMap,nwCheckWorldBox,nwFitWorldOutlines,nwCheckPaint} from './world-bounds.js';
import {nwTerrainDraftSteps} from './engine/world-terrain.js';
import {nwLedgerMeasure} from './engine/world-ledger.js';
import {nwStudioRunner,nwServeStudio} from './studio-worker.js';
import {nwRestoreStudioSurvey,nwEnableStudioReuse,nwOpenStudioDraft} from './generation-foundation.js';
import {nwStudioProgress,nwFinishStudioSteps} from './studio-progress.js';
import {nwEvaluateScatter} from './engine/world-scatter.js';
import {nwStreetSurvey,nwStreetSelection,nwRegenerateSettlement,nwOccupiedDraft,nwStudioSummary,nwStudioCenter} from './studio-regenerate.js';
import {nwVertexInsertionHit} from './preview-vertices.js';
import {nwCheckSettlementBoundary} from './preview-settlement.js';
import {nwStudioSections,nwStudioCamera} from './studio-controls.js';
import {nwGeometryPolygonsContact,nwGeometryPointLocation,nwValidateAreaShape} from './engine/world-geometry.js';
import {nwNormalizeLandIntent,nwReserveLand} from './engine/world-land.js';
import {nwKeepSettlementHomes,nwSettlementHomes} from './engine/world-relationships.js';
import {nwWorldTowns,nwWorldUplands} from './preview-generation.js';
import {nwSculptDraft} from './sculpt.js';
import {nwWildCountry,nwForestDefaults,nwForestOutline,nwForestPreview,nwCommitForests} from './wild-country.js';
import {nwDrawScatterInstances} from './preview-scatter.js';
import {nwStreetParcels,nwSpreadSites} from './street-parcels.js';
import {nwLocalStreets} from './local-streets.js';
import {nwRegionalHighways,nwReachableSites} from './regional-highways.js';
import {nwPlanSettlements,nwPlanTerrain,nwRegionRecipe} from './settlement-plan.js';
import {nwFirstSettlement,nwFoundingRecipe,nwFoundingTerrain} from './first-settlements.js';
import {nwMountGreatSurvey} from './great-survey.js';
import {nwDiagnosticCodeIs,nwIsCandidateRefusal} from './engine/world-diagnostic.js';
import {nwReadWaterways,nwWaterways,nwWaterSelection} from './waterways.js';
import {nwDeluge,nwDryEarth} from './deluge.js';
import {nwEarthPreset,nwEarthTypes,nwEarthKind,nwNaturalRelief,nwReadEarth,nwIndependentBands} from './earth.js';
import {nwDrawTradeSigns,nwEstateSurface,nwArchitecturePanel,nwTerrainRoofs} from './preview-architects.js';
import {nwArchitectRecipe,NW_ARCHITECT_DEFAULTS} from './architecture-rules.js';
import {nwPlotRecipe} from './surveyors.js';
import {nwGrowthRecipe} from './living-kingdom.js';
import {nwRoadCharter} from './kings-roads.js';
import {nwKingdomRecipe} from './kingdom.js';
import {nwAutomaticTown,nwStartGeneration} from './generation-foundation.js';
import {nwHillRecipe} from './hill-lords.js';
import {nwRoofOptions} from './preview-architecture.js';
import {nwTerraceRecipe} from './terraces.js';
import {NW_SITING} from './high-ground.js';
import {NW_NATURAL_FORMS,nwNaturalOrder} from './natural-order.js';
// Royal Topography RT-02. Geometry depends only on the portable recipe.
// Fresh editor identities and timestamps are deliberately outside the seed.
import {nwDrawNative,nwFitCamera,nwWorldToScreen} from './engine/preview-renderer.js';
import {nwEmptyProject,nwCreateStructureMeter,nwPlanAddresses,NW_LIMITS} from './engine/world-structure.js';
import {nwSecureNamespace,nwAppearanceDocumentCapabilities} from './engine/preview-host.js';
import {nwSurveyTerrain} from './topography.js';
import {NW_APP_VERSION} from './version.js';

export const NW_MOUNTAIN_DEFAULTS=Object.freeze({format:'mappo-mountain-preset',formatVersion:1,name:'Highwatch',seed:42,
 form:'range',span:960,levels:5,rise:20,peaks:3,roughness:55,bearing:15});

// Form-specific defaults express the final width as a fraction of the rim.
const NW_SHATTERED_FORMS=Object.freeze({
 valley:['Valley',46,'Wide shoulders and a winding floor'],
 basin:['Basin',56,'A broad bowl enclosed on every side'],
 ravine:['Ravine',22,'A narrow, twisting incision'],
 canyon:['Canyon',40,'Stepped walls following a sinuous channel'],
 mesa:['Mesa',74,'A flat crown above angular escarpments'],
 depression:['Depression',30,'An irregular hollow with a compact low point']
});

function nwShatteredBands(p,noise,point){
 const {form,levels}=p,rough=p.roughness/100,mesa=form==='mesa';
 const [title]=NW_SHATTERED_FORMS[form],bands=[];
 const phase=(1+noise())*Math.PI,tilt=noise();
 const add=(k,outer)=>{
  const name=k===levels-1?title+(mesa?' crown':' floor'):k===0?title+(mesa?' base':' rim'):title+' shelf '+(k+1);
  bands.push({name,level:k+1,parent:k?k-1:null,deltaMm:(mesa?1:-1)*p.rise*1000,outer});
 };
 // Vary individual ledges within less than half the nominal spacing.
 // Ordered radii on common rays (or widths at common stations) cannot cross.
 function scale(k){
  const f=k/(levels-1);
  const shift=k&&k<levels-1?.28*noise()*rough:0;
  return 1-(1-p.interior/100)*(f+shift/(levels-1));
 }
 if(mesa||form==='basin'||form==='depression'){
  const basin=form==='basin',n=mesa?14:36;
  const aspect=mesa?.56:basin?.79:.91;
  const rays=Array.from({length:n},(_,i)=>{
   const a=(i+.19*noise())*2*Math.PI/n;
   const x=Math.cos(a),y=Math.sin(a);
   // A superellipse gives the mesa a more angular rim than a basin.
   const shoulder=mesa?Math.pow(x**6+y**6,-1/6):1;
   const lobe=Math.sin(3*a+phase)+.52*Math.cos(5*a-phase);
   const radius=shoulder*(1+.055*tilt*x+rough*((basin?.065:mesa?.10:.18)*lobe+.065*noise()));
   return {x:x*radius,y:y*radius*aspect};
  });
  const left=Math.min(...rays.map(r=>r.x)),right=Math.max(...rays.map(r=>r.x));
  for(let k=0;k<levels;k++)add(k,rays.map(r=>{
   const s=scale(k)/(right-left);
   return point(12+24*r.x*s,r.y*s*p.span);
  }));
 }else{
  const valley=form==='valley',canyon=form==='canyon',n=36;
  const width=valley?.208:canyon?.114:.061;
  const cycles=(valley?.92:canyon?1.48:2.15)+.28*noise();
  const stations=Array.from({length:n+1},(_,i)=>{
   const t=i/n,a=2*Math.PI*t*cycles+phase+rough*.64*Math.sin(9*t+tilt);
   const wave=canyon?Math.tanh(1.65*Math.sin(a)):Math.sin(a);
   const bend=(.056+.054*rough)*wave+.025*tilt*Math.cos(a*2)+rough*(canyon?.014:valley?.005:.009)*noise();
   const taper=Math.pow(4*t*(1-t),valley?.56:canyon?.27:.42);
   const half=width*taper*(1+.19*Math.sin(2*a-phase)+.14*rough*noise());
   return {t:t*24,y:bend*p.span,down:p.span*half*(1+.2*rough*noise()),up:p.span*half*(1+.2*rough*noise())};
  });
  for(let k=0;k<levels;k++){
   const low=[],high=[];
   for(let i=k;i<=n-k;i++){
    const {t,y,down,up}=stations[i];
    if(i===k||i===n-k){low.push(point(t,y));continue;}
    low.push(point(t,y-down*scale(k)));high.push(point(t,y+up*scale(k)));
   }
   add(k,low.concat(high.reverse()));
  }
 }
 return bands;
}

// RT-10 keeps the original recipe grammar as the base of a charter.
export const NW_LANDSCAPE_LAYERS=Object.freeze(['terrain','water','civilization']);
const nwLandscapeKeys={terrain:'seed',water:'waterSeed',civilization:'civilizationSeed'};
// The editor accepts only World recipes. Town still uses the underlying
// mountain contour functions to lay out its own relief.
export function nwWorldPreset(p){
 if(p?.formatVersion<15)throw Error('Terrain presets are retired. Use World, or open the editable map save.');
 return nwMountainRecipe(p);
}
// Wrap a validated World recipe only when the user has changed a preference.
// Keep its fields at the top level for seed inspection and pack size checks.
const nwTuningKeys=['peaks','height','steepness','cluster','length','winding','branching','lakeSize',
 'lakePosition','treeDensity','groveSize','joining','spacing','sizes','links','crossings'];
function nwTunedPreset(base,adjustments){
 if(!Object.keys(adjustments).length)return base;
 return Object.freeze({...base,formatVersion:30,tuningBase:base.formatVersion,adjustments:Object.freeze({...adjustments})});
}
function nwTuningBase({tuningBase,adjustments,...base}){
 return {...base,formatVersion:tuningBase};
}
// Only exact counts can lose a layer choice. A random subset is
// already resolved to exact targets before the preset is written.
function nwWaterAmbiguous(w){
 return w?.density==='exact'&&(
  w.mode==='mixed'&&(!w.count||!w.coasts)||
  w.mode==='coast'&&!w.count);
}
function nwLayerPreset(base,enabled){
 if(!nwWaterAmbiguous(base.water))return base;
 return Object.freeze({...base,formatVersion:31,waterBase:base.formatVersion,
  waterLayers:Object.freeze({coast:enabled.coast,lakes:enabled.lakes,rivers:enabled.rivers})});
}
function nwWaterBase({waterBase,waterLayers,...base}){
 return {...base,formatVersion:waterBase};
}
// Preset 32 wraps the existing World recipe, including water switches
// and tuning. The world archive continues to store ordinary entities.
function nwCharacterPreset(base,seed,locked){
 if(seed===undefined)return base;
 return Object.freeze({...base,formatVersion:32,characterBase:base.formatVersion,
  settlementCharacter:Object.freeze({seed,locked})});
}
function nwCharacterBase({characterBase,settlementCharacter,...base}){
 return {...base,formatVersion:characterBase};
}
export function nwMountainRecipe(p){
 if(p?.formatVersion===32){
  const {characterBase,settlementCharacter:c}=p;
  if(!Number.isInteger(characterBase)||characterBase<25||characterBase>31||
   !c||Object.getPrototypeOf(c)!==Object.prototype||Object.keys(c).sort().join()!=='locked,seed'||
   !Number.isInteger(c.seed)||Object.is(c.seed,-0)||c.seed<0||c.seed>4294967295||typeof c.locked!=='boolean')
   throw Error('Invalid Settlement Character seed, lock or World version.');
  const base=nwWorldPreset(nwCharacterBase(p));
  if(!base.regionPlan?.architecture)throw Error('Settlement Character requires a World with designed buildings.');
  return nwCharacterPreset(base,c.seed,c.locked);
 }
 if(p&&(Object.hasOwn(p,'characterBase')||Object.hasOwn(p,'settlementCharacter')))throw Error('Settlement Character requires World preset 32.');
 if(p?.formatVersion===31){
  const {waterBase,waterLayers:e}=p;
  if(!Number.isInteger(waterBase)||waterBase<17||waterBase>30||
     !e||Object.getPrototypeOf(e)!==Object.prototype||Object.keys(e).sort().join()!=='coast,lakes,rivers'||
     Object.values(e).some(v=>typeof v!=='boolean'))throw Error('Invalid World water switches or base version.');
  const base=nwWorldPreset(nwWaterBase(p)),w=base.water;
  if(!nwWaterAmbiguous(w)||(!e.coast&&w.coasts)||(!e.lakes&&w.lakes)||(!e.rivers&&w.count)||
     (w.mode==='mixed'?!(e.lakes&&(e.rivers||e.coast)):!e.coast||e.lakes))
   throw Error('Water switches disagree with the saved water amounts.');
  return nwLayerPreset(base,e);
 }
 if(p&&(Object.hasOwn(p,'waterBase')||Object.hasOwn(p,'waterLayers')))throw Error('Water switches require World preset 31.');
 if(p?.formatVersion===30){
  const {tuningBase,adjustments}=p;
  if(!Number.isInteger(tuningBase)||tuningBase<15||tuningBase>29||
     !adjustments||Object.getPrototypeOf(adjustments)!==Object.prototype||!Object.keys(adjustments).length||
     Object.entries(adjustments).some(([key,value])=>!nwTuningKeys.includes(key)||!Number.isInteger(value)||
      !value||Math.abs(value)>100||value%5))throw Error('Invalid World adjustments or base preset.');
  return nwTunedPreset(nwWorldPreset(nwTuningBase(p)),adjustments);
 }
 if(p&&(Object.hasOwn(p,'adjustments')||Object.hasOwn(p,'tuningBase')))throw Error('World adjustments require preset 30.');
 if([19,20,21,22,23,24,25,26,27,28,29].includes(p?.formatVersion))return nwRegionRecipe(p);
 if(p?.formatVersion===18)return nwFoundingRecipe(p);
 if([15,16,17].includes(p?.formatVersion))return nwReadWaterways(p);
 if(p?.formatVersion===14){
  const {estateBase,grounds,...raw}=p;
  if(![7,8,9,10,11,12,13].includes(estateBase)||grounds!==true)throw Error('Choose specialized estate grounds.');
  const base=nwMountainRecipe({...raw,formatVersion:estateBase});
  if(!base.estates)throw Error('Specialized grounds require estates.');
  return Object.freeze({...base,formatVersion:14,estateBase,grounds});
 }
 if(p?.formatVersion===13){
  const {architecture,architectureBase,...raw}=p;
  if(![6,7,8,9,10,11,12].includes(architectureBase))throw Error('Architecture requires property lots.');
  const base=nwMountainRecipe({...raw,formatVersion:architectureBase});
  return Object.freeze({...base,formatVersion:13,architectureBase,architecture:nwArchitectRecipe(architecture,base)});
 }
 if(p?.formatVersion===12){
  const {plots,plotBase,...raw}=p;
  if(![6,7,8,9,10,11].includes(plotBase))throw Error('Surveying requires property lots.');
  const base=nwMountainRecipe({...raw,formatVersion:plotBase});
  return Object.freeze({...base,formatVersion:12,plotBase,plots:nwPlotRecipe(plots,base)});
 }
 if(p?.formatVersion===11){
  const {growth,growthBase,...raw}=p;
  if(![6,7,8,9,10].includes(growthBase))throw Error('Growth requires home lots.');
  const base=nwMountainRecipe({...raw,formatVersion:growthBase});
  return Object.freeze({...base,formatVersion:11,growthBase,growth:nwGrowthRecipe(growth,base)});
 }
 if(p?.formatVersion===10){
  const {arteries,...raw}=p;
  const base=nwMountainRecipe({...raw,formatVersion:9});
  return Object.freeze({...base,formatVersion:10,arteries:nwRoadCharter(arteries,base)});
 }
 if(p?.formatVersion===9){
  const {hearts,heartBase,...recipe}=p;
  if(![6,7,8].includes(heartBase))throw Error('Hearts require a settlement with properties.');
  const base=nwMountainRecipe({...recipe,formatVersion:heartBase});
  return Object.freeze({...base,formatVersion:9,heartBase,hearts:nwKingdomRecipe(hearts,base)});
 }
 if(p?.formatVersion===8){
  const {baseVersion,waterSeed,civilizationSeed,locks,...base}=p;
  if(!Number.isInteger(baseVersion)||baseVersion<1||baseVersion>7||
   ![waterSeed,civilizationSeed].every(v=>Number.isInteger(v)&&v>=0&&v<=4294967295&&!Object.is(v,-0))||
   !locks||Object.keys(locks).length!==3||!NW_LANDSCAPE_LAYERS.every(k=>Object.hasOwn(locks,k)&&typeof locks[k]==='boolean'))
   throw Error('Check the base recipe, three seed locks and unsigned 32-bit seeds.');
  return Object.freeze({...nwMountainRecipe({...base,formatVersion:baseVersion}),formatVersion:8,baseVersion,
   waterSeed,civilizationSeed,locks:Object.freeze(Object.fromEntries(NW_LANDSCAPE_LAYERS.map(k=>[k,locks[k]])))});
 }
 if(p?.formatVersion===7){
  nwHillRecipe(p);
  const {estate,estates,...base}=p;
  return Object.freeze({...nwMountainRecipe({...base,formatVersion:6}),formatVersion:7,estate,estates});
 }
 if(p?.formatVersion===6){
  nwTerraceRecipe(p);
  const {homes,lots,...base}=p;
  return Object.freeze({...nwMountainRecipe({...base,formatVersion:5}),formatVersion:6,homes,lots});
 }
 if(p?.formatVersion===5){
  const {siting,target,...base}=p;
  if(!NW_SITING.includes(siting)||!Number.isInteger(target)||target<1||target>200)throw Error('Choose a settlement preference and 1–200 planning squares.');
  return Object.freeze({...nwMountainRecipe({...base,formatVersion:4}),formatVersion:5,siting,target});
 }
 if(p?.formatVersion===4){
  if(!['road','foot'].includes(p.travel)||!['climb','pass'].includes(p.journey))throw Error('Choose a route and travel mode for this terrain recipe.');
  const {travel,journey,grade,...base}=p;
  if(!Number.isInteger(grade)||grade<5||grade>(travel==='road'?25:50))throw Error('Choose a grade limit of 5–25% for roads or 5–50% for foot ramps.');
  base.formatVersion=Object.hasOwn(NW_NATURAL_FORMS,p.form)?3:Object.hasOwn(NW_SHATTERED_FORMS,p.form)?2:1;
  return Object.freeze({...nwMountainRecipe(base),formatVersion:4,travel,journey,grade});
 }
 const integer=(k,min,max)=>Number.isSafeInteger(p[k])&&p[k]>=min&&p[k]<=max&&!Object.is(p[k],-0);
 const keys=Object.keys(NW_MOUNTAIN_DEFAULTS),extended=p?.formatVersion===2,wet=p?.formatVersion===3;
 if(extended)keys.push('interior');
 if(wet){
  keys.push('flow','pool');
  if(typeof p.form!=='string'||!Object.hasOwn(NW_NATURAL_FORMS,p.form)||!integer('flow',6,24)||!integer('pool',40,80))
   throw Error('For this terrain recipe, choose a water landscape, a river width of 6–24 and a lake size of 40–80%.');
  if(['estuary','fjord'].includes(p.form)){
   keys.push('beach');
   if(!integer('beach',1,8))throw Error('Choose a shoreline setback of 1–8%.');
  }
 }
 if(!p||typeof p!=='object'||Object.keys(p).length!==keys.length||!keys.every(k=>Object.hasOwn(p,k))||
    p.format!==NW_MOUNTAIN_DEFAULTS.format||(!extended&&!wet&&p.formatVersion!==1)||typeof p.name!=='string'||!p.name.trim()||
    p.name.length>80||/[\u0000-\u001f\ud800-\udfff]/u.test(p.name)||
    !wet&&(extended?typeof p.form!=='string'||!Object.hasOwn(NW_SHATTERED_FORMS,p.form)||!integer('interior',15,80):!['ridge','range','plateau'].includes(p.form))||
    !integer('seed',0,4294967295)||!integer('levels',3,6)||!integer('rise',1,100)||!integer('span',240,2400)||
    !integer('peaks',2,4)||!integer('roughness',0,100)||!integer('bearing',0,359))
  throw Error('Check the mountain recipe and enter whole numbers within the displayed limits.');
 return Object.freeze(Object.fromEntries(keys.map(k=>[k,p[k]])));
}

export function nwLandscapeSeeds(p){
 if(p.formatVersion===32)return {...nwLandscapeSeeds(nwCharacterBase(p)),character:p.settlementCharacter.seed};
 if(p.formatVersion>=15)return {terrain:p.seed,water:p.water?.seed??null,civilization:p.regionPlan?.seed??p.founding?.seed??null};
 return {terrain:p.seed,water:p.waterSeed??p.seed,civilization:p.civilizationSeed??p.seed};
}
export function nwRollLandscape(recipe,layer='all'){
 const p=nwMountainRecipe(recipe);
 if(p.formatVersion===32){
  const {seed,locked}=p.settlementCharacter;
  if(layer==='character'&&locked)throw Error('Unlock the Settlement Character seed first.');
  const only=layer==='character'||layer==='all'&&p.regionPlan.locked&&!locked;
  const base=only?nwCharacterBase(p):nwRollLandscape(nwCharacterBase(p),layer);
  const roll=(layer==='all'||layer==='character')&&!locked;
  const next=roll?globalThis.crypto.getRandomValues(new Uint32Array(1))[0]:seed;
  return nwCharacterPreset(base,roll&&next===seed?(seed+1)>>>0:next,locked);
 }
 if(p.formatVersion===31)return nwLayerPreset(nwRollLandscape(nwWaterBase(p),layer),p.waterLayers);
 if(p.formatVersion===30)return nwTunedPreset(nwRollLandscape(nwTuningBase(p),layer),p.adjustments);
 if([19,20,21,22,23,24,25,26,27,28,29].includes(p.formatVersion)){
  if(!['civilization','all'].includes(layer)||p.regionPlan.locked)throw Error('Unlock the plan seed or return to terrain settings.');
  const seed=globalThis.crypto.getRandomValues(new Uint32Array(1))[0];
  return nwRegionRecipe({...p,regionPlan:{...p.regionPlan,seed:seed===p.regionPlan.seed?(seed+1)>>>0:seed}});
 }
 if(p.formatVersion===18){
  if(!['civilization','all'].includes(layer))throw Error('Return to the survey to change terrain or water and choose a site.');
  if(p.founding.locked)throw Error('Unlock the settlement seed to reroll.');
  const seed=globalThis.crypto.getRandomValues(new Uint32Array(1))[0];
  return nwFoundingRecipe({...p,founding:{...p.founding,seed:seed===p.founding.seed?(seed+1)>>>0:seed}});
 }
 if(p.formatVersion>=16){
  const land=layer==='terrain'||layer==='all'&&!p.locked,water=layer==='water'||layer==='all'&&!p.water.locked;
  if(!land&&!water||land&&p.locked||water&&p.water.locked)throw Error('Unlock the selected seed to reroll.');
  const next=old=>{
   const value=globalThis.crypto.getRandomValues(new Uint32Array(1))[0];
   return value===old?(value+1)>>>0:value;
  };
  return nwReadWaterways({...p,seed:land?next(p.seed):p.seed,water:{...p.water,seed:water?next(p.water.seed):p.water.seed}});
 }
 if(p.formatVersion===15){
  if(p.locked||!["all","terrain"].includes(layer))throw Error("Unlock the terrain seed to reroll land.");
  const seed=globalThis.crypto.getRandomValues(new Uint32Array(1))[0];
  return nwReadEarth({...p,seed:seed===p.seed?(seed+1)>>>0:seed});
 }
 if(!p.locks||layer!=='all'&&!NW_LANDSCAPE_LAYERS.includes(layer))throw Error('Choose a charter and seed layer.');
 const next={...p};
 let changed=false;
 for(const k of NW_LANDSCAPE_LAYERS){
  if(layer!=='all'&&layer!==k||p.locks[k]||k==='water'&&!p.flow||k==='civilization'&&!p.siting)continue;
  const key=nwLandscapeKeys[k],v=globalThis.crypto.getRandomValues(new Uint32Array(1))[0];
  next[key]=v===p[key]?(v+1)>>>0:v;changed=true;
 }
 if(!changed)throw Error('Unlock an active seed before rerolling.');
 return nwMountainRecipe(next);
}

export function nwMountainBands(recipe,tune={}){
 if(recipe?.formatVersion===32)return nwMountainBands(nwCharacterBase(nwWorldPreset(recipe)),tune);
 if(recipe?.formatVersion===31)return nwMountainBands(nwWaterBase(nwWorldPreset(recipe)),tune);
 if(recipe?.formatVersion===30){
  const p=nwWorldPreset(recipe);
  return nwMountainBands(nwTuningBase(p),p.adjustments);
 }
 if([19,20,21,22,23,24,25,26,27,28,29].includes(recipe?.formatVersion))return nwMountainBands(nwPlanTerrain(nwRegionRecipe(recipe)),tune);
 if(recipe?.formatVersion===18)return nwMountainBands(nwFoundingTerrain(nwFoundingRecipe(recipe)),tune);
 if([16,17].includes(recipe?.formatVersion))return nwIndependentBands(nwDryEarth(nwReadWaterways(recipe)),tune);
 if(recipe?.formatVersion===15)return nwIndependentBands(recipe,tune);
 const p=nwMountainRecipe(recipe),plateau=p.form==='plateau',range=p.form==='range';
 if(Object.hasOwn(NW_NATURAL_FORMS,p.form))return nwNaturalOrder(p,nwMountainBands).bands;
 let state=p.seed;
 const random=()=>{
  state=(state+0x6d2b79f5)>>>0;
  let a=Math.imul(state^(state>>>15),state|1);
  a^=a+Math.imul(a^(a>>>7),a|61);
  return ((a^(a>>>14))>>>0)/4294967296;
 };
 const noise=()=>2*random()-1,rough=p.roughness/100;
 const angle=p.bearing*Math.PI/180,cos=Math.cos(angle),sin=Math.sin(angle);
 const point=(t,v)=>{
  const u=(t/24-.5)*p.span;
  // Native world coordinates forbid negative zero after millimetre rounding.
  const mm=value=>Math.round(value*1000)/1000||0;
  return {x:mm(u*cos-v*sin),y:mm(u*sin+v*cos)};
 };
 if(Object.hasOwn(NW_SHATTERED_FORMS,p.form))return nwShatteredBands(p,noise,point);
 // A sampled spine with two independent flanks. Smooth bends and smaller
 // local changes both survive in the stepped contours above the foothills.
 const phase=random()*Math.PI*2,bend=.07*noise();
 const base=Array.from({length:25},(_,t)=>{
  const f=t/24;
  const center=p.span*(bend*Math.sin(Math.PI*f)+rough*(.045*Math.sin(phase+f*8)+.012*noise()));
  const radius=p.span*(plateau?.36:range?.215:.135)*Math.pow(4*f*(1-f),plateau?.32:.54);
  return {t,lo:center-radius*(1+rough*.24*noise()),hi:center+radius*(1+rough*.24*noise())};
 });
 // Keep the underside of each shoulder irregular without turning fine
 // ridges into a row of teeth.
 const spine=base.map((k,i)=>{
  if(!i||i===24)return k;
  const smooth=key=>.6*k[key]+.2*(base[i-1][key]+base[i+1][key]);
  return {t:i,lo:smooth('lo'),hi:smooth('hi')};
 });
 const bands=[];
 function emit(strip,parent,level,name){
  const upper=strip.slice(1,-1).reverse().map(k=>point(k.t,k.hi));
  const outer=strip.map(k=>point(k.t,k.lo)).concat(upper);
  const index=bands.length;
  bands.push({parent,level,name,deltaMm:p.rise*1000,outer});
  return index;
 }
 // Retain every parent knot within a child interval. Linear interpolation
 // then preserves strict separation along entire edges, even on tight bends.
 function inset(strip,left,right,ratio){
  for(const k of strip){
   if(Math.abs(k.t-left)<.01)left=k.t;
   if(Math.abs(k.t-right)<.01)right=k.t;
  }
  const knots=[left,...strip.map(k=>k.t).filter(t=>t>left&&t<right),right];
  for(let i=1;i<5;i++){
   const t=left+(right-left)*i/5;
   if(knots.every(k=>Math.abs(k-t)>.12))knots.push(t);
  }
  return knots.sort((a,b)=>a-b).map((t,i)=>{
   const j=strip.findIndex(k=>k.t>=t),a=strip[j-1],b=strip[j],f=(t-a.t)/(b.t-a.t);
   const lo=a.lo+(b.lo-a.lo)*f,hi=a.hi+(b.hi-a.hi)*f;
   const center=(hi+lo)/2+(hi-lo)*.035*noise();
   const edge=Math.min(t-left,right-t)/(right-left);
   const width=(hi-lo)/2*ratio*Math.min(1,Math.sqrt(edge*9));
   return {t,lo:center-width*(1+.07*rough*noise()),hi:center+width*(1+.07*rough*noise())};
  });
 }
 const root=emit(spine,null,1,'Foothills');
 function climb(strip,parent,level,peak){
  const start=strip[0].t,end=strip.at(-1).t,span=end-start;
  const split=range&&level===3,count=split?p.peaks:1;
  const cuts=[start];
  for(let k=1;k<count;k++)cuts.push(start+span*(k+.18*noise())/count);
  cuts.push(end);
  for(let k=0;k<count;k++){
   const id=split?k+1:peak,portion=cuts[k+1]-cuts[k];
   const margin=portion*(split?.065:plateau?.042:.09);
   const land=inset(strip,cuts[k]+margin*(1+.2*noise()),cuts[k+1]-margin*(1+.2*noise()),plateau?.84:range&&level>2?.68:.71);
   const name=level===p.levels?(plateau?'High plateau':range?'Summit':'Crest'):level===2?'Lower shelf':'Terrace '+level;
   const index=emit(land,parent,level,name+(id?' · '+id:''));
   if(level<p.levels)climb(land,index,level+1,id);
  }
 }
 climb(spine,root,2,0);
 return bands;
}

// Only publish complete settlements. Intermediate reserves stay available
// to the street and lot planners while they search alternative networks.
function nwRegionalDraft(base,p,cache,tune={}){
 return nwFinishStudioSteps(nwRegionalSteps(base,p,cache,tune));
}
function* nwRegionalSteps(base,p,cache,tune){
 // A new admitted terrain draft can share a recipe and even a world ID
 // with a previous shoreline. Invalidate every dependent snapshot together.
 if(cache&&cache.terrain!==base){
  const token=cache.token;
  for(const k of Object.keys(cache))delete cache[k];
  Object.assign(cache,{terrain:base,token});
 }
 const city=yield* nwTerrainDraftSteps(nwRegionalStages(base,p,cache,tune));
 yield [94,'Checking the finished world','Verifying settlement ownership'];
 const doc=JSON.parse(new TextDecoder().decode(city.bytes)),world=doc.project.world;
 nwCheckWorldBox(world,p);
 nwCheckPaint(doc,p);
 if(city.summary.buildings){
  const counts=nwSettlementHomes(world,nwCreateStructureMeter());
  const empty=world.entities.filter(e=>e.kind==='settlement').sort((a,b)=>Number(a.id.split(':').at(-1))-Number(b.id.split(':').at(-1)))
   .flatMap((e,i)=>counts.get(e.id)?[]:[i+1]);
  if(empty.length)throw Error('No legal building fit at settlement '+empty.join(', ')+'. Choose fewer sites, move a pin or reroll settlements. Every settlement needs at least one building.');
  const result={...city,ownership:nwStudioOwners(world),summary:nwStudioSummary(city.summary,world,counts)};
  return result.characterProfiles?nwApplyCharacter(result,null,null,null).city:nwTaggedDraft(result);
 }
 // With buildings deliberately switched off, retain the exact planning
 // boundaries and ownership hierarchy as regions, including on reset.
 for(const e of world.entities)if(e.kind==='settlement'){
  e.kind='region';e.payload={role:'conceptual'};
 }
 const {bytes,view,planning}=nwStartGeneration('landscape',p).admit(doc);
 return {...city,bytes,plan:view.plan,planning,...(city.wilderness?{wilderness:{...city.wilderness,project:doc.project}}:{})};
}
// Locks belong to the portable recipe, not the geometry. Normalize only
// these specific seed flags so nested settlement profiles retain their locks.
function nwRegionalCacheKey(p,tune){
 const water=p.water&&{...p.water,locked:false};
 const regionPlan={...p.regionPlan,locked:false};
 return JSON.stringify([{...p,water,regionPlan,locked:false},tune]);
}
function nwPhysicalTuning({treeDensity,groveSize,joining,...physical}){
 return physical;
}
function* nwRegionalNetwork(base,p,tune,upstream,stage){
 let city,distributed;
 yield [12,'Surveying settlement sites'];
 city=nwPlanSettlements(base,p,true,tune);
 if(stage>=20)yield [19,'Connecting regional roads',city.summary.regionPlan.centers.length+' settlement sites'];
 if(stage>=20)city=nwRegionalHighways(base,city,p,false,tune);
 // A high reserve is a preference. Compare connected alternatives
 // before committing to lots, keeping a user's pin and geography fixed.
 if(upstream.town&&!upstream.pin&&city.summary.highways.disconnected.length&&
    city.summary.regionPlan.centers.some(c=>c.height>0)){
  yield [23,'Checking alternative sites'];
  const balanced=nwPlanSettlements(base,p,false,tune);
  const alternative=nwRegionalHighways(base,balanced,p,false,tune);
  if(alternative.summary.highways.connected>city.summary.highways.connected)city=alternative;
 }
 if(stage>=20&&nwAutomaticTown(upstream.town)&&!upstream.pin&&city.summary.highways.disconnected.length){
  yield [26,'Checking alternate connections'];
  const close=nwPlanSettlements(base,p,'connected',tune);
  const current=city.summary.regionPlan.centers;
  if(close.summary.regionPlan.centers.some((c,i)=>c.i!==current[i]?.i)){
   const trial=nwRegionalHighways(base,close,p,false,tune);
   if(trial.summary.highways.connected>city.summary.highways.connected&&
      trial.summary.regionPlan.centers.length===current.length){
    distributed=city;
    city=trial;
   }
  }
 }
 return {city,distributed};
}
function* nwRegionalStages(base,p,cache,tune){
 if(p.formatVersion===29){
  const {sculpt,sculptBase,...raw}=p,prior={...raw,formatVersion:sculptBase};
  // The pre-sculpt snapshot already contains vegetation.
  const key=nwRegionalCacheKey(prior,tune);
  const original=cache?.originalKey===key?cache.original:yield* nwRegionalStages(base,prior,cache,tune);
  if(cache)Object.assign(cache,{originalKey:key,original});
  yield [91,'Finishing terrain adjustments'];
  return nwSculptDraft(original,p);
 }
 if(p.formatVersion===28){
  const {wild,wildBase,...raw}=p,prior={...raw,formatVersion:wildBase};
  const key=nwRegionalCacheKey(prior,nwPhysicalTuning(tune));
  // Bound comparisons to two physical layouts on this terrain. Only
  // generated snapshots enter here. Always replant and admit the result.
  let city;
  if(cache?.physicalKey===key){
   if(nwLedgerMeasure.generation)nwLedgerMeasure.generation.physicalReuse=1;
   city=cache.physical;
  }
  else if(cache?.previousPhysical?.key===key){
   yield [79,'Restoring the previous settlement layout'];
   city=cache.previousPhysical.city;
  }else city=yield* nwRegionalStages(base,prior,cache,tune);
  yield [85,'Planting wild vegetation'];
  const result=nwWildCountry(city,p,tune,cache);
  if(cache&&cache.physicalKey!==key){
   if(cache.physical)cache.previousPhysical={key:cache.physicalKey,city:cache.physical};
   cache.physicalKey=key;cache.physical=city;
  }
  return result;
 }
 const levels=p.regionPlan.density;
 // Pre-Town architecture widens properties into vacant frontage during parcel planning.
 // Plan at the requested density so those opportunities remain visible.
 if((p.stage??p.formatVersion)>=24&&levels&&(p.regionPlan.town||!p.regionPlan.architecture||tune.characterSeed!==undefined)){
  const full={...p,regionPlan:{...p.regionPlan,density:{0:100}}};
  const key=cache&&nwRegionalCacheKey(full,nwPhysicalTuning(tune));
  const city=cache&&cache.capacityKey===key?cache.capacity:yield* nwCompleteRegion(base,full,cache,tune);
  if(cache)Object.assign(cache,{capacityKey:key,capacity:city});
  if(city.summary.buildings&&tune.characterSeed!==undefined){
   yield [81,'Settling households and businesses'];
   const profiles=city.characterProfiles,settlementSettings=new Map(),density={};
   const ids=city.plan.areas.filter(a=>a.kind==='settlement').map(a=>a.id)
    .sort((a,b)=>Number(a.split(':').at(-1))-Number(b.split(':').at(-1)));
   for(const [i,id] of ids.entries()){
    const setting=profiles.get(i+1);
    settlementSettings.set(id,setting);density[i+1]=setting.density;
   }
   const summary={...city.summary,seeds:{...city.summary.seeds,character:tune.characterSeed}};
   return nwOccupiedDraft({...city,settlementSettings,summary},p,density);
  }
  if(city.summary.buildings&&city.summary.regionPlan.centers.some(c=>(levels[c.id]??levels[0])<100)){
   yield [81,'Spreading homes across the settlement'];
   return nwOccupiedDraft(city,p,levels);
  }
  return {...city,recipe:p};
 }
 return yield* nwCompleteRegion(base,p,cache,tune);
}
function* nwCompleteRegion(base,p,cache,tune){
 const city=yield* nwPopulatedRegion(base,p,cache,tune);
 if(!city.summary.buildings)return city;
 const doc=JSON.parse(new TextDecoder().decode(city.bytes));
 if(!nwFitWorldOutlines(doc.project.world,p,city,null,true))return city;
 const {bytes,view,planning}=nwStartGeneration('landscape',p).admit(doc);
 return {...city,bytes,plan:view.plan,planning};
}
function* nwPopulatedRegion(base,p,cache,tune){
 const {parcelSeed,density,buildingSeed,architecture,locked,...upstream}=p.regionPlan;
 const stage=p.stage??p.formatVersion,key=JSON.stringify([p.formatVersion,nwPhysicalTuning(tune),upstream,upstream.town?[density,buildingSeed,parcelSeed,architecture]:null]);
 let city,distributed;
 if(cache&&stage>=21&&cache.key===key)city={...cache.city,recipe:p};
 else{
  // Town cores consume the local seeds and architecture. The regional
  // network stops immediately before those choices. Occupancy is chosen
  // only after the full network and settlement footprints are fitted.
  const {streetSeed,...sites}=upstream;
  const {characterSeed,...networkTuning}=nwPhysicalTuning(tune);
  const roadsKey=stage>=21&&cache?JSON.stringify([p.formatVersion,networkTuning,sites,density]):null;
  const prior=cache?.network;
  if(roadsKey&&prior?.base===base&&prior.key===roadsKey){
   yield [26,'Reusing settlement sites and regional roads'];
   city={...prior.city,recipe:p};
   if(prior.distributed)distributed={...prior.distributed,recipe:p};
  }else{
   ({city,distributed}=yield* nwRegionalNetwork(base,p,tune,upstream,stage));
   if(roadsKey)cache.network={key:roadsKey,base,city,distributed};
  }
  if(stage>=21){
   // Keep a single candidate per center across density adjustments.
   // Only the terrain identity is shared without a local comparison.
   const local=cache&&upstream.town?(cache.local??={cores:new Map(),streets:new Map(),lots:new Map(),support:new Map()}):null;
   if(upstream.town)city=yield* nwWorldTowns(city,p,true,local);
   yield [47,'Laying out local streets'];
   city=nwLocalStreets(nwSettlementProfiles(city,characterSeed),p,local?.streets);
   // A connected patch can force too many wards onto one island.
   // Compare actual occupations, including Town cores and upper sites,
   // before caching a network, including at minimum density.
   if(nwAutomaticTown(upstream.town)&&!upstream.pin&&(distributed||city.summary.regionPlan.centers.some(c=>c.compact))){
    function* populate(network,lots){
     yield [52,'Fitting parcels and buildings'];
     const populated=nwStreetParcels(network,p,null,1,lots);
     yield [60,'Fitting roadside properties'];
     return yield* nwWorldUplands(populated,p,true);
    }
    const vacant=plan=>plan.summary.buildings.counts.filter(n=>!n).length;
    let best=yield* populate(city,local?.lots);
    function* compare(highways){
     if(highways.summary.regionPlan.centers.length!==best.summary.regionPlan.centers.length)return;
     yield [80,'Comparing alternate layouts'];
     const network=nwLocalStreets(nwSettlementProfiles(yield* nwWorldTowns(highways,p,true),characterSeed),p),trial=yield* populate(network);
     const {buildings:b,parcels:a}=trial.summary;
     if(b.count-b.rural!==a.count||b.count!==b.available||a.count!==a.available)return;
     if(vacant(trial)>vacant(best)||vacant(trial)===vacant(best)&&
        trial.summary.highways.connected<=best.summary.highways.connected)return;
     city=network;best=trial;
    }
    if(vacant(best)||best.summary.highways.disconnected.length){
     try{
      const region=nwPlanSettlements(base,p,nwReachableSites(base,p),tune);
      yield* compare(nwRegionalHighways(base,region,p,true,tune));
     }catch(error){
      if(!nwIsCandidateRefusal(error)&&!nwDiagnosticCodeIs(error,'RESOURCE_EXHAUSTED'))throw error;
     }
    }
    if(distributed&&vacant(best))yield* compare(distributed);
    if(cache)Object.assign(cache,{key,city,frontage:null});
    return best;
   }
   if(cache)Object.assign(cache,{key,city,frontage:null});
  }
 }
 if(stage<22)return city;
 if(cache&&cache.frontage?.seed!==parcelSeed)cache.frontage={seed:parcelSeed};
 yield [52,stage>=24?'Fitting parcels and buildings':'Fitting parcels'];
 const populated=nwStreetParcels(city,p,cache?.frontage,1,upstream.town?cache?.local?.lots:null);
 if(!upstream.town)return populated;
 yield [60,'Fitting roadside properties'];
 return yield* nwWorldUplands(populated,p,true);
}
function nwCharacterWorld(recipe){
 const p=nwWorldPreset(recipe),raw=nwCharacterBase(p);
 const base=raw.formatVersion===31?nwWaterBase(raw):raw;
 const tune={...base.adjustments,characterSeed:p.settlementCharacter.seed};
 return {...nwTunedWorld(base.formatVersion===30?nwTuningBase(base):base,tune),recipe:p};
}
export function nwMountainWorld(recipe){
 if(recipe?.formatVersion===32)return nwCharacterWorld(recipe);
 if(recipe?.formatVersion===31){
  const p=nwWorldPreset(recipe);
  return {...nwMountainWorld(nwWaterBase(p)),recipe:p};
 }
 if(recipe?.formatVersion!==30)return nwTunedWorld(recipe,{});
 const p=nwWorldPreset(recipe);
 return {...nwTunedWorld(nwTuningBase(p),p.adjustments),recipe:p};
}
function nwTunedWorld(recipe,tune){
 if([19,20,21,22,23,24,25,26,27,28,29].includes(recipe?.formatVersion)){
  const region=nwRegionRecipe(recipe);
  return nwRegionalDraft(nwTunedWorld(nwPlanTerrain(region),tune),region,null,tune);
 }
 if(recipe?.formatVersion===18){
  const settled=nwFoundingRecipe(recipe);
  return nwFirstSettlement(nwTunedWorld(nwFoundingTerrain(settled),tune),settled);
 }
 return nwFinishStudioSteps(nwTerrainSteps(recipe,tune));
}
function* nwTerrainSteps(recipe,tune,terrainOnly=false,cache=null){
 yield [1,'Shaping the terrain'];
 const p=nwWorldPreset(recipe);
 // One detached pair per Studio session. Never retain a generated archive,
 // identity or admission result here. Older terrain formats take the cold path.
 const reuse=cache&&[15,16,17].includes(p.formatVersion);
 const landKey=reuse&&JSON.stringify([{...nwDryEarth(p),locked:false},
  tune.peaks,tune.height,tune.steepness,tune.cluster]);
 const prior=reuse&&cache.geography?.landKey===landKey?cache.geography:null;
 const bands=prior?structuredClone(prior.bands):nwMountainBands(p,tune);
 let hydrology=null,waterKey=null;
 if(p.formatVersion===17){
  yield [terrainOnly?35:4,'Tracing waterways',bands.length+' elevation bands'];
  waterKey=reuse&&JSON.stringify([{...p.water,locked:false},
   tune.length,tune.winding,tune.branching,tune.lakeSize,tune.lakePosition]);
  hydrology=prior?.waterKey===waterKey?structuredClone(prior.hydrology):nwWaterways(p,bands,tune);
 }
 if(reuse&&(!prior||prior.waterKey!==waterKey))
  cache.geography={landKey,waterKey,bands:prior?.bands??structuredClone(bands),hydrology:structuredClone(hydrology)};
 yield [terrainOnly?65:7,'Checking terrain and water'];
 if(!hydrology)return nwBuildLandscape(p,bands,null);
 // Archive validation and the editor survey have independent work
 // meters. Keep the longest admissible prefix, including any parent
 // channel before its tributaries. Never change the terrain.
 const {waters,report}=hydrology;
 let lo=0,hi=waters.length,fit=null;
 while(lo<=hi){
  const n=hi===waters.length?hi:Math.floor((lo+hi)/2);
  const rows=waters.slice(0,n),counts={river:0,lake:0,ocean:0};
  for(const row of rows)counts[row.waterKind]++;
  try{
   fit=nwBuildLandscape(p,bands,{waters:rows,report:{...report,counts,
    reason:n===waters.length?report.reason:'Native validation work budget reached.'}});
   lo=n+1;
  }catch(e){
   if(!n||!nwDiagnosticCodeIs(e,'RESOURCE_EXHAUSTED'))throw e;
   hi=n-1;
  }
 }
 return fit;
}
function nwBuildLandscape(p,bands,hydrology){
 const pipeline=nwStartGeneration('landscape',p);
 const ns=nwSecureNamespace(),project=nwEmptyProject(nwSecureNamespace(),ns,p.name);
 const id=i=>'e:'+ns+':'+(i+1);
 project.world.entities=bands.map(({name,outer,parent,deltaMm},i)=>({
  id:id(i),kind:'terrainBand',origin:'generated',geometry:{kind:'area',z:0,polygons:[{outer,holes:[]}]},
  payload:{name,deltaMm,parentId:parent===null?null:id(parent)}
 }));
 const waters=hydrology?hydrology.waters:p.formatVersion===16?nwDeluge(p,bands):[];
 const channels=new Map();
 for(const {name,waterKind,geometry,channel} of waters){
  const key=id(project.world.entities.length);
  if(channel)channels.set(key,{...channel,base:geometry.polygons});
  project.world.entities.push({id:key,kind:'waterBody',origin:'generated',geometry,payload:{name,waterKind}});
 }
 nwCheckWorldBox(project.world,p);
 const ground=pipeline.ground(project);
 project.world.allocation.namespaces[0].highWater=project.world.entities.length;
 const {settlement,terraces}=pipeline.settle(project,p,ground);
 const time=new Date().toISOString();
 const doc=nwAppearanceDocumentCapabilities({format:'mappo-project',formatVersion:1,appVersion:NW_APP_VERSION,
  createdAt:time,savedAt:time,documentId:'d:'+nwSecureNamespace(),project},nwCreateStructureMeter());
 const {bytes,view,planning}=pipeline.admit(doc);
 const {plan,document}=view,b=plan.bounds;
 const size=Math.ceil(Math.max(b.maxX-b.minX,b.maxY-b.minY)/20);
 const survey=nwSurveyTerrain(document.project,{x:Math.floor((b.maxX+b.minX)/2)-10*size,
  y:Math.floor((b.maxY+b.minY)/2)-10*size,size,cols:20,rows:20});
 const summary={...(hydrology?{water:hydrology.report}:{}),seeds:nwLandscapeSeeds(p),bands:bands.length,flow:null,clearSquares:survey.counts.clear,
  routeMetres:0,ramps:0,districts:0,squares:0,requestedSquares:0,properties:0,requestedProperties:0,estates:0,requestedEstates:0};
 return {bytes,planning,plan,survey,bands,channels,recipe:p,flow:null,route:null,settlement,terraces,summary,worldId:document.project.world.id};
}

// Resolve district chains without treating an outlying building as unowned.
function nwStudioOwners(world){
 const links=new Map(),towns=new Map(),members=new Map(),m=nwCreateStructureMeter();
 for(const r of world.relations)if(r.kind==='admin-owner')links.set(r.sourceId,r);
 const settlements=world.entities.filter(e=>e.kind==='settlement').sort((a,b)=>Number(a.id.split(':').at(-1))-Number(b.id.split(':').at(-1)));
 settlements.forEach((e,i)=>towns.set(e.id,i+1));
 for(const e of world.entities)if(e.kind==='building'){
  let parent=e.id;
  while(links.has(parent)&&!towns.has(parent)){m.spend();parent=links.get(parent).targetId;}
  if(towns.has(parent))members.set(e.id,parent);
 }
 return {links,towns,members};
}

// Match the center used to place a building's sign. Only a crossing can
// change ownership. Contact with the line alone keeps the previous owner.
function nwStudioTransfers(plan,ownership,id,polygons,original){
 const before=plan.areas.find(a=>a.id===id).polygons,changes=[],m=nwCreateStructureMeter();
 for(const a of plan.areas){
  if(a.kind!=='building')continue;
  let l=Infinity,r=-Infinity,b=Infinity,t=-Infinity;
  for(const polygon of a.polygons)for(const v of polygon.outer){
   l=Math.min(l,v.x);r=Math.max(r,v.x);b=Math.min(b,v.y);t=Math.max(t,v.y);
  }
  const center={x:(l+r)/2,y:(b+t)/2},owner=ownership.members.get(a.id);
  const next=nwGeometryPointLocation(center,polygons,m);
  if(next==='boundary'||(next==='inside')===(owner===id))continue;
  const old=nwGeometryPointLocation(center,before,m);
  if(old===next)continue;
  const link=ownership.links.get(a.id);
  if(next==='outside'){
   changes.push({operation:'admin-detach',relationId:link.id});
  }else{
   // A home returning to its original town can recover its original district.
   const targetId=original.members.get(a.id)===id?original.links.get(a.id).targetId:id;
   changes.push(link?{operation:'admin-reassign',relationId:link.id,targetId}:
    {operation:'admin-attach',sourceId:a.id,relationKind:'admin-owner',targetId});
  }
 }
 return changes;
}

// Apply the shape and administrative changes to a private candidate. Publish
// only after all policy, ownership, geometry and archive checks have passed.
export function nwStudioReshapeSettlement(source,id,polygons){
 return nwFinishStudioSteps(nwSettlementEditSteps(source,id,polygons));
}
function* nwSettlementEditSteps(source,id,polygons){
 const city=yield* nwSettlementBoundarySteps(source,id,polygons);
 const before=source.plan.areas.find(a=>a.id===id).polygons;
 const simple=r=>r.length===1&&!r[0].holes.length;
 if(!simple(before)||!simple(polygons))return {...city,expansion:null};
 const delta=nwSettlementDelta(before,polygons);
 const {gained,lost}=delta;
 const report={gained,lost,streets:0,homes:0};
 // An outward-only edit can retain hidden density sites. Protect their
 // plots during the survey and restore them alongside new vacant sites.
 const reserve=lost<.000001&&source.reserves?.get(id);
 function finish(next,expansion){
  if(reserve){
   const extra=next.reserves.get(id),all={...reserve};
   if(extra){
    for(const key of ['entities','relations','areas','objects','landmarks'])all[key]=reserve[key].concat(extra[key]);
    all.canvas??=extra.canvas;
   }
   next.reserves.set(id,all);
   next.summary.distributed=true;
  }
  return {...next,expansion};
 }
 const skip=reason=>finish(city,{...report,reason});
 if(gained<.000001)return skip('');
 const settings=city.settlementSettings?.get(id),number=city.ownership.towns.get(id);
 const {streetSeed:seed,density}=city.recipe.regionPlan;
 const level=settings?.density??density[number]??density[0];
 const count=city.summary.buildings.counts[number-1];
 if(!level)return skip('Building density is zero.');
 if(settings?.limit&&settings.limit<=count)return skip('Building limit reached.');
 if(gained<18)return skip('Too little new land for a lot.');
 yield [72,'Finding connected streets on new land'];
 const vacant=reserve?reserve.areas:[];
 let chosen=[],capacity=false;
 try{
  chosen=nwStreetSurvey(city,id,seed,{...delta,vacant,corridors:reserve?.corridors,roads:settings?.roads??50}).chosen;
 }catch(error){
  capacity=nwDiagnosticCodeIs(error,'RESOURCE_EXHAUSTED');
  if(!capacity&&!nwIsCandidateRefusal(error))throw error;
 }
 // Keep the validated boundary if the growth trial cannot be admitted.
 // Retry existing frontage alone without publishing intermediate streets.
 for(const add of chosen.length?[chosen,[]]:[[]]){
  const edit={before,vacant,add,partial:true,remove:new Set()};
  try{
   const steps=nwRegenerateSettlement(city,id,seed,true,settings,false,edit);
   let step=steps.next();
   while(!step.done){
    const [percent,...rest]=step.value;
    yield [73+Math.round(percent/4),...rest];
    step=steps.next();
   }
   const result=step.value;
   if(!result||result.homes<=count)continue;
   return finish({...result.city,initialOwners:source.initialOwners??source.ownership,ownership:nwStudioOwners(result.world)},
    {...report,streets:result.streets,homes:result.homes-count});
  }catch(error){
   if(nwDiagnosticCodeIs(error,'RESOURCE_EXHAUSTED'))capacity=true;
   else if(!nwIsCandidateRefusal(error))throw error;
  }
 }
 if(capacity)return skip('Expansion reached the map generation budget.');
 return skip(level<100?'No new homes fit at this density.':'No clear, connected lots fit the added land.');
}

function* nwSettlementBoundarySteps(source,id,polygons){
 if(polygons.some(p=>p.outer.some(v=>!nwOnMap(source.recipe,v))))throw Error('This settlement would extend beyond the map. Move its boundary inside the map.');
 const host=nwOpenStudioDraft(source.bytes),view=host.view();
 yield [30,'Checking settlement boundaries'];
 nwValidateAreaShape({geometry:{kind:'area',polygons}},nwCreateStructureMeter());
 function reshape(draft){
  const review=draft.previewLand({operation:'container-reshape',targetId:id,polygons});
  if(review.effects.length!==1||review.effects[0].kind!=='settlement'||review.effects[0].id!==id)
   throw Error('Only the selected settlement outline can change.');
  const current=draft.view();
  nwCheckSettlementBoundary(current.document.project.world,current.plan,review.plan,id);
  draft.applyMove(review,[id]);
 }
 yield [49,'Checking building assignments'];
 const ownership=source.ownership??nwStudioOwners(view.document.project.world);
 const original=source.initialOwners??ownership;
 const changes=nwStudioTransfers(view.plan,ownership,id,polygons,original);
 const joined=changes.filter(c=>c.targetId).length,left=changes.length-joined;
 function acceptedOutline(view){
  const world=view.document.project.world,area=world.entities.find(e=>e.id===id);
  const summary=nwStudioSummary(source.summary,world);
  const centers=summary.regionPlan.centers.slice(),i=ownership.towns.get(id)-1;
  centers[i]=nwStudioCenter(centers[i],area.geometry.polygons,world);
  return {summary:{...summary,regionPlan:{...summary.regionPlan,centers}},transfers:{joined,left}};
 }
 const changedOutlines=new Set(source.changedOutlines).add(id);
 const reserves=new Map(source.reserves);
 reserves.delete(id);
 source={...source,changedOutlines,reserves};
 if(!changes.length){
  reshape(host);
  return {...source,bytes:host.save(),plan:host.view().plan,...acceptedOutline(host.view())};
 }
 const doc=host.view().document,world=doc.project.world;
 const updates=new Map(),additions=new Map(),effects=[{kind:'settlement',id,action:'reshape'}];
 // Each building has at most one change. Check authority and ancestry
 // against the same immutable draft. No district or town links change.
 for(const request of changes){
  const m=nwCreateStructureMeter();
  nwReserveLand(doc.project,nwNormalizeLandIntent(request,m),m);
  if(request.relationId)updates.set(request.relationId,request.targetId);
  else additions.set(request.sourceId,request.targetId);
 }
 const relations=[];
 for(const r of world.relations){
  if(!updates.has(r.id)){relations.push(r);continue;}
  const targetId=updates.get(r.id);
  effects.push({id:r.id,kind:'admin-owner',action:targetId?'rebind':'retire',actor:'manual'});
  if(targetId)relations.push({...r,targetId});
 }
 const {addresses,allocation}=nwPlanAddresses(world.allocation,world.allocation.namespaces[0].namespace,[...additions.keys()]);
 for(const {key,id} of addresses){
  effects.push({id,kind:'admin-owner',action:'create',actor:'manual'});
  relations.push({id,kind:'admin-owner',sourceId:key,targetId:additions.get(key),payload:{}});
 }
 const project={...doc.project,world:{...world,relations,allocation}};
 // The private host must see incoming homes when it reviews the outline.
 // Compare every donor and recipient to the untouched original before saving.
 yield [70,'Applying settlement boundary'];
 let bytes;
 const next=nwStartGeneration('landscape',source.recipe).admit({...doc,project},draft=>{
  reshape(draft);
  nwKeepSettlementHomes(world,draft.view().document.project.world,effects,nwCreateStructureMeter());
  bytes=draft.save();
 });
 return {...source,bytes,plan:next.view.plan,planning:next.planning,
  initialOwners:original,ownership:nwStudioOwners(project.world),...acceptedOutline(next.view)};
}

// Use the same automatic crossing transaction as the map editor. Nothing
// touches the current draft until bridge, water and scatter checks succeed.
export function nwStudioReshapeLake(source,id,polygons,settings){
 return nwFinishStudioSteps(nwLakeEditSteps(source,id,polygons,settings));
}
const NW_LAKE_DEFAULTS={size:100,roughness:50};
function nwLakeShape(base,{size,roughness}){
 if(!Number.isInteger(size)||size<50||size>150||!Number.isInteger(roughness)||roughness<0||roughness>100)
  throw Error('Invalid lake settings.');
 if(size===100&&roughness===50)return base;
 const points=base.flatMap(p=>p.outer);
 const center=axis=>points.reduce((n,v)=>n+v[axis],0)/points.length;
 const x=center('x'),y=center('y'),amount=(roughness-50)/50;
 // Vary the radius smoothly with angle so adjacent handles move together.
 function transform(ring,shore){
  return ring.map((p,i)=>{
   const a=ring[(i+ring.length-1)%ring.length],b=ring[(i+1)%ring.length];
   const angle=Math.atan2(p.y-y,p.x-x);
   const waves=.11*Math.sin(5*angle)+.07*Math.cos(8*angle+.5);
   const scale=size/100*(1+(shore?Math.max(0,amount)*waves:0));
   const blend=shore?Math.max(0,-amount)*.8:0;
   const coord=(k,c)=>c+scale*(p[k]-c+blend*((a[k]+b[k])/2-p[k]));
   return {x:coord('x',x),y:coord('y',y)};
  });
 }
 return base.map(p=>({outer:transform(p.outer,true),holes:p.holes.map(h=>transform(h,false))}));
}
function* nwLakeEditSteps(source,id,polygons,settings){
 const lake=source.plan.areas.find(a=>a.id===id&&a.kind==='waterBody'&&a.waterKind==='lake');
 if(!lake)throw Error('Choose a lake.');
 const lakeSettings=new Map(source.lakeSettings),base=lakeSettings.get(id)?.base??lake.polygons;
 if(settings)polygons=nwLakeShape(base,settings);
 if(polygons.some(p=>p.outer.some(v=>!nwOnMap(source.recipe,v))))throw Error('This lake would extend beyond the map. Move the shore inward or reduce its size.');
 if(settings){
  const meter=nwCreateStructureMeter();
  for(const other of source.plan.areas){
   if(other.kind!=='waterBody'||other.id===id)continue;
   const touches=shape=>nwGeometryPolygonsContact(shape,other.polygons,meter);
   if(touches(lake.polygons)!==touches(polygons))throw Error('This shoreline would change a water connection. Try a smaller adjustment.');
  }
  lakeSettings.set(id,{base,values:settings});
 }else lakeSettings.delete(id);
 return yield* nwWaterEditSteps(source,id,polygons,{lakeSettings});
}

// Keep the untrimmed route in the Studio draft. Opposing points in a
// clipped bank polygon no longer reliably describe the channel center.
const NW_RIVER_DEFAULTS={width:100,meander:50,banks:0};
export function nwStudioReshapeRiver(source,id,settings){
 return nwFinishStudioSteps(nwRiverEditSteps(source,id,settings));
}
function* nwRiverEditSteps(source,id,settings){
 const river=source.plan.areas.find(a=>a.id===id&&a.waterKind==='river');
 const channel=source.channels?.get(id);
 if(!river||!channel)throw Error('Choose a generated river.');
 const {width,meander,banks}=settings;
 if(![width,meander,banks].every(Number.isInteger)||width<50||width>150||meander<0||meander>100||banks<0||banks>100)
  throw Error('Invalid river settings.');
 const {path,base}=channel,m=nwCreateStructureMeter();
 let polygons=base;
 if(width!==100||meander!==50||banks){
  // Split at tributary mouths. Straightening and widening must never
  // move the spring, outlet, or the point at which another stream joins.
  const mouths=[...source.channels.values()].map(c=>c.path.at(-1));
  const route=path.slice();
  let start=0;
  for(let end=1;end<path.length;end++){
   const b=path[end],a=path[start];
   if(end<path.length-1&&!mouths.some(p=>Math.hypot(p.x-b.x,p.y-b.y)<1e-6))continue;
   for(let i=start+1;i<end&&meander!==50;i++){
    const t=(i-start)/(end-start),dx=b.x-a.x,dy=b.y-a.y;
    const bend=Math.max(0,meander-50)/50*.035*Math.sin(Math.PI*t)*Math.sin(3*Math.PI*t+.4);
    const offset=(k,line)=>path[i][k]+(path[i][k]-line)*(meander-50)/50;
    route[i]={x:offset('x',a.x+t*dx)-dy*bend,y:offset('y',a.y+t*dy)+dx*bend};
   }
   start=end;
  }
  const geometry=nwConstructRiverBanks(route,channel.width*width/100,m);
  const ring=geometry.polygons[0].outer;
  // Vary the two banks independently without adding vertices or moving caps.
  if(banks)for(let i=1;i<route.length-1;i++){
   const p=route[i];
   for(const j of [i,ring.length-1-i]){
    const q=ring[j],factor=banks/100*(.16*Math.sin(j*2.4)+.1*Math.cos(j*1.3));
    ring[j]={x:q.x+(q.x-p.x)*factor,y:q.y+(q.y-p.y)*factor};
   }
  }
  polygons=nwBoundRiver(geometry,source.recipe,m).polygons;
 }
 // Clipping may otherwise create another outlet on a nearby map edge.
 for(const [axis,extent] of [['x',source.recipe.width],['y',source.recipe.height]]){
  for(const sign of [-1,1]){
   const meets=ps=>ps[0].outer.some(v=>sign*v[axis]===extent/2);
   if(meets(base)!==meets(polygons))throw Error('This would change a river outlet. Try a smaller adjustment.');
  }
 }
 for(const a of source.plan.areas){
  if(a.kind!=='waterBody'||a.id===id)continue;
  const touches=ps=>nwGeometryPolygonsContact(ps,a.polygons,m);
  if(touches(river.polygons)!==touches(polygons))throw Error('This would change a water connection. Try a smaller adjustment.');
 }
 const riverSettings=new Map(source.riverSettings);
 riverSettings.set(id,{width,meander,banks});
 return yield* nwWaterEditSteps(source,id,polygons,{riverSettings});
}
function* nwWaterEditSteps(source,id,polygons,updates){
 const host=nwOpenStudioDraft(source.bytes);
 yield [30,'Checking shoreline and crossings'];
 const edit={operation:'container-reshape',targetId:id,polygons};
 const review=host.previewLand({operation:'automatic-crossing',edit});
 if(review.effects.some(e=>e.id!==id&&e.kind!=='bridgeSpan'))throw Error('Only the selected water body and its crossings can change.');
 // River settings retain the number of bridge intervals on each road.
 const crossings=doc=>doc.project.world.entities.filter(e=>e.kind==='bridgeSpan')
  .flatMap(e=>e.geometry.intervals.map(i=>i.carrierId)).sort().join('|');
 const before=updates.riverSettings&&crossings(host.view().document);
 yield [48,'Updating the shoreline and bridges'];
 host.applyMove(review,review.effects.map(e=>e.id));
 yield [72,'Verifying the edited world'];
 const doc=host.view().document;
 if(updates.riverSettings&&before!==crossings(doc))throw Error('This would add or remove a crossing. Try a smaller adjustment.');
 const {bytes,view,planning}=nwStartGeneration('landscape',source.recipe).admit(doc);
 const next={...source,bytes,plan:view.plan,planning,...updates};
 if(source.wilderness){
  const instances=doc.scatter?nwEvaluateScatter(doc.scatter,doc.project,nwCreateStructureMeter(),doc.palette).instances:[];
  next.wilderness={...source.wilderness,project:doc.project,palette:doc.palette,sources:doc.scatter?.sources??[],instances};
  next.summary={...source.summary,wild:{...source.summary.wild,instances:instances.length}};
 }
 return next;
}

// Road settings live on the draft. The archive keeps native centerlines,
// road classes and per-object palette bindings.
const NW_ROAD_TONES={auto:['Default','#f8f4e9'],sand:['Sand','#d9bd84'],earth:['Earth','#aa7856'],stone:['Stone','#94948b'],slate:['Slate','#565f68']};
function nwRoadDefaults(r){
 return {width:r.width,curve:r.points.length>2?50:0,type:r.incline??'ordinary',surface:'auto'};
}
function nwRoadBends(base,curve){
 const points=base.points,a=points[0],b=points.at(-1);
 if(!curve)return [];
 if(points.length>2)return points.slice(1,-1).map((p,i)=>{
  const t=(i+1)/(points.length-1);
  const at=k=>curve===50?p[k]:p[k]+(p[k]-a[k]-(b[k]-a[k])*t)*(curve-50)/50;
  return {x:at('x'),y:at('y')};
 });
 return [.25,.5,.75].map(t=>{
  const offset=Math.sin(Math.PI*t)*curve*.0015;
  return {x:a.x+(b.x-a.x)*t-(b.y-a.y)*offset,y:a.y+(b.y-a.y)*t+(b.x-a.x)*offset};
 });
}
function nwRoadTone(doc,id,surface){
 const slot='road.surface',libraryKey='studio-roads';
 const palette=doc.palette??{format:'mappo-palette-state',formatVersion:1,requiredDomains:['mappo.palette/1'],
  libraries:[],city:[],regions:[],objects:[],paintLayers:[]};
 const row=palette.objects.find(o=>o.targetId===id);
 if(row)row.bindings=row.bindings.filter(b=>b.libraryKey!==libraryKey);
 if(surface!=='auto'){
  if(!palette.libraries.some(l=>l.key===libraryKey)){
   const recipes=Object.entries(NW_ROAD_TONES).slice(1).map(([key,[name,color]])=>({
    key,name,slot,opacity:1,edge:null,material:{kind:'solid',color:color+'ff'}
   }));
   palette.libraries.push({key:libraryKey,pack:{format:'mappo-style-pack',formatVersion:1,requiredDomains:['mappo.palette/1'],
    lineage:'b51fbe35a18549efbbcfcbeb8b498f27',revision:1,name:'Road surfaces',
    metadata:{author:'MappoStudio',description:'Solid road colors',license:''},recipes,resources:[]}});
  }
  const binding={slot,libraryKey,recipeKey:surface};
  if(row)row.bindings.push(binding);
  else palette.objects.push({targetId:id,bindings:[binding]});
 }
 palette.objects=palette.objects.filter(o=>o.bindings.length);
 if(!palette.objects.some(o=>o.bindings.some(b=>b.libraryKey===libraryKey)))
  palette.libraries=palette.libraries.filter(l=>l.key!==libraryKey);
 if(palette.libraries.length)doc.palette=palette;
 else delete doc.palette;
}
export function nwStudioEditRoad(source,id,settings){
 return nwFinishStudioSteps(nwStudioRoadSteps(source,id,settings));
}
function* nwStudioRoadSteps(source,id,settings){
 const road=source.plan.roads.find(r=>r.id===id);
 if(!road)throw Error('Choose a road.');
 const roadSettings=new Map(source.roadSettings),base=roadSettings.get(id)?.base??road;
 const previous=roadSettings.get(id)?.values??nwRoadDefaults(base);
 const {width,curve,type,surface}=settings;
 if(!Number.isFinite(width)||width<Math.min(.5,base.width)||width>Math.max(24,base.width)||
    !Number.isInteger(curve)||curve<0||curve>100||!Object.hasOwn(NW_ROAD_TONES,surface)||(type==='footRamp'&&surface!=='auto')||
    !(base.incline?['ramp','footRamp']:['ordinary']).includes(type))throw Error('Invalid road settings.');
 yield [12,'Checking road access'];
 const host=nwOpenStudioDraft(source.bytes);
 const bridges=world=>world.entities.filter(e=>e.kind==='bridgeSpan'&&e.geometry.intervals.some(i=>i.carrierId===id))
  .map(e=>e.id).sort().join('|');
 const originalBridges=bridges(host.view().document.project.world);
 function apply(intent){
  const review=host.previewRoad({...intent,targetId:id});
  if(review.effects.some(e=>e.id!==id&&!['accessPath','connection','bridgeSpan'].includes(e.kind)))
   throw Error('This edit would change another road or junction. Try a smaller adjustment.');
  host.applyMove(review,review.effects.map(e=>e.id));
 }
 if(width<road.width)apply({operation:'road-width',width});
 if(curve!==previous.curve)apply({operation:'road-reshape',interior:nwRoadBends(base,curve)});
 if(width>road.width)apply({operation:'road-width',width});
 yield [60,'Checking crossings and road surface'];
 const doc=structuredClone(host.view().document);
 if(bridges(doc.project.world)!==originalBridges)throw Error('This would add or remove a bridge. Try a smaller bend.');
 if(type!==previous.type)doc.project.world.entities.find(e=>e.id===id).payload.class=type;
 if(surface!==previous.surface)nwRoadTone(doc,id,surface);
 if(width!==road.width||curve!==previous.curve)nwCheckWorldBox(doc.project.world,source.recipe);
 const next=nwAppearanceDocumentCapabilities(doc,nwCreateStructureMeter());
 const {bytes,view,planning}=nwStartGeneration('landscape',source.recipe).admit(next);
 const defaults=nwRoadDefaults(base);
 if(width===defaults.width&&curve===defaults.curve&&type===defaults.type&&surface==='auto')roadSettings.delete(id);
 else roadSettings.set(id,{base,values:{width,curve,type,surface}});
 const result={...source,roadSettings,bytes,plan:view.plan,planning};
 if(source.wilderness){
  const instances=doc.scatter?nwEvaluateScatter(doc.scatter,doc.project,nwCreateStructureMeter(),doc.palette).instances:[];
  result.wilderness={...source.wilderness,project:doc.project,palette:doc.palette,instances};
  result.summary={...source.summary,wild:{...source.summary.wild,instances:instances.length}};
 }else result.roadPalette=doc.palette;
 return result;
}

function nwDrawStudioScene(scene,ctx,camera,w,h,mode){
 const styled=scene.propertyCanvas;
 const roofs=styled?nwTerrainRoofs(styled,{camera,width:w,height:h,architecture:nwRoofOptions()},scene.worldId):null;
 const wild=nwForestPreview(scene);
 const scenery=wild?target=>nwDrawScatterInstances(target,wild.instances,wild.project,{camera,width:w,height:h}):null;
 nwDrawNative(ctx,scene.plan,camera,w,h,null,null,null,null,wild?.palette??scene.roadPalette??null,[],nwEstateSurface(styled),null,roofs,scenery,null,false,mode);
 return {wild,styled};
}

function* nwLocalStudioSteps({kind,source,entity,seed,polygons,settings,preserve}){
 if(kind==='road')return {city:yield* nwStudioRoadSteps(source,entity,settings)};
 if(kind==='river')return {city:yield* nwRiverEditSteps(source,entity,settings)};
 if(kind==='lake-outline')return {city:yield* nwLakeEditSteps(source,entity,polygons,settings)};
 if(kind==='town-outline')return {city:yield* nwSettlementEditSteps(source,entity,polygons)};
 if(kind==='forest-outline')return {city:nwForestOutline(source,entity,polygons)};
 if(kind==='forest')return {city:yield* nwCommitForests(source,entity,seed,true,settings)};
 if(kind==='settlement'){
  const {world,city,homes,streets,densityOnly}=yield* nwRegenerateSettlement(source,entity,seed,true,settings,preserve);
  const ownership=nwStudioOwners(world);
  return {city:{...city,ownership,initialOwners:ownership},homes,streets,densityOnly};
 }
 throw Error('Unknown Studio operation.');
}

function nwStudioOverview(scene,{w,h,mode,camera}){
 const image=new OffscreenCanvas(w,h),x=scene.recipe.width/2,y=scene.recipe.height/2;
 camera??=nwFitCamera({minX:-x,maxX:x,minY:-y,maxY:y},w,h);
 nwDrawStudioScene(scene,image.getContext('2d'),camera,w,h,mode);
 return image.transferToImageBitmap();
}

// Only draft generation and preview rendering run in this worker. Opening the resulting archive,
// the authoritative map and its edit history remain owned by the editor.
function nwStudioStreetSurvey(source,id,seed){
 const plan=nwStreetSurvey(source,id,seed);
 const doc=JSON.parse(new TextDecoder().decode(source.bytes));
 const uses=new Map();
 for(const e of doc.project.world.entities)if(e.kind==='building'&&source.ownership.members.get(e.id)===id&&e.payload.functionalClass==='access-required'){
  const use=e.payload.tags?.[0];
  if(use)uses.set(use,(uses.get(use)??0)+1);
 }
 plan.propertyMix=[...uses].sort((a,b)=>b[1]-a[1]).map(([use,n])=>use+' × '+n).join(' · ');
 if(source.recipe.regionPlan.architecture)plan.character=nwCharacterSurvey(source,id,doc);
 // Rank current and reserved home sites once in the worker. Each frame
 // then selects the same prefix as the occupancy pass on the applied map.
 const reserve=source.reserves?.get(id);
 const areas=new Map(source.plan.areas.map(a=>[a.id,a]));
 for(const a of reserve?.areas??[])areas.set(a.id,a);
 const sites=[];
 function add(e,active){
  if(e.kind!=='building'||e.payload.functionalClass!=='access-required')return;
  const polygons=areas.get(e.id)?.polygons;
  if(!polygons)return;
  let l=Infinity,r=-Infinity,b=Infinity,t=-Infinity;
  for(const poly of polygons)for(const q of poly.outer){
   l=Math.min(l,q.x);r=Math.max(r,q.x);b=Math.min(b,q.y);t=Math.max(t,q.y);
  }
  sites.push({x:(l+r)/2,y:(b+t)/2,serial:Number(e.id.split(':').at(-1)),active,polygons});
 }
 for(const e of doc.project.world.entities)if(source.ownership.members.get(e.id)===id)add(e,true);
 for(const e of reserve?.entities??[])add(e,false);
 sites.sort((a,b)=>a.serial-b.serial);
 plan.homes=nwSpreadSites(sites,sites.length,source.recipe.regionPlan.parcelSeed,true);
 return plan;
}
export function nwStudioWorkerEntry(){
 nwEnableStudioReuse();
 nwServeStudio(function* (request,cache){
  const {kind,recipe,tune,terrainOnly,source,token}=request;
  if(kind==='terrain'){
   cache.streets=null;cache.finished=null;
   cache.base=yield* nwTerrainSteps(recipe,tune,terrainOnly,cache);
   return cache.base;
  }
  if(kind==='found')return nwFirstSettlement(nwRestoreStudioSurvey(source),recipe);
  if(kind!=='regional')return yield* nwLocalStudioSteps(request);
  // Regional requests can arrive independently of the terrain pass.
  nwRegionRecipe(recipe);
  if(!cache.streets||cache.token!==token||cache.base?.bytes.length!==source.bytes.length||
     source!==cache.base&&!cache.base.bytes.every((v,i)=>v===source.bytes[i])){
   cache.streets={};cache.token=token;
   // A cancelled worker has no terrain cache. A shoreline edit can also
   // change a terrain draft without changing the world's identity.
   const old=cache.base?.bytes,bytes=source.bytes;
   if(!old||old.length!==bytes.length||!old.every((v,i)=>v===bytes[i]))
    cache.base=nwRestoreStudioSurvey(source);
  }
  // The port owns the result. The caller receives a structured clone,
  // never a writable reference. Keep just the latest generated recipe.
  const key=JSON.stringify([recipe,tune]),prior=cache.finished;
  if(prior?.base===cache.base&&prior.key===key&&prior.streets===cache.streets){
   if(nwLedgerMeasure.generation)nwLedgerMeasure.generation.hits++;
   yield [94,'Restoring the finished preview'];
   return prior.city;
  }
  cache.finished=null;
  const city=yield* nwRegionalSteps(cache.base,recipe,cache.streets,tune);
  cache.finished={base:cache.base,key,streets:cache.streets,city};
  return city;
 },nwStudioOverview,nwStudioStreetSurvey);
}

export function nwMountEarth({root,make,button,select,row,check,frame,actions,savePreset,accept}){
 function newSeed(previous){
  const [value]=crypto.getRandomValues(new Uint32Array(1));
  return value===previous?(value+1)>>>0:value;
 }
 const generate=button(actions,'earth-generate','Reroll world',()=>{
  if(!syncRolls()||!allowReplacement())return;
  for(const field of worldSeeds)if(!field.disabled)field.value=newSeed(field.valueAsNumber);
  update();
 },'primary');
 const body=row(frame,'main'),side=row(body,'side'),view=row(body,'view');
 const tools=row(view,'tools'),stage=row(view,'stage'),canvas=make(stage,'canvas','earth-map');
 canvas.style.cursor='default';canvas.setAttribute('aria-label','Uninhabited terrain preview');
 // A screen-resolution transient layer avoids repainting four pixels per
 // CSS pixel on every move. The interaction canvas keeps its exact scale.
 const motionSurface=make(stage,'canvas','earth-motion');
 motionSurface.hidden=true;motionSurface.setAttribute('aria-hidden','true');
 motionSurface.style.cssText='position:absolute;inset:0;pointer-events:none';
 const footer=make(view,'div');
 const stats=make(stage,'div','earth-stats','','stats'),legend=make(footer,'div','earth-legend','','legend');
 const bottom=row(frame,'bottom'),message=make(bottom,'div','earth-message','','summary');
 message.setAttribute('role','status');
 const display='relief';
 let draft=nwEarthPreset(),candidate=null,epoch=0,timer,completed=null;
 let overviewFrame=null,detailFrame=null,returnFrame=null,requestVersion=0,backdropTimer;
 function cancelDetail(keepBackdrop=false){
  clearTimeout(backdropTimer);
  ++requestVersion;runner.cancelFrame(keepBackdrop);canvas.removeAttribute('aria-busy');
 }
 function observeOverview(timing){nwLedgerMeasure.watch?.studio('overview',timing);}
 function exactView(f,scene,camera,w,h){
  if(!validFrame(f,scene,w,h)||!f.camera||f.camera.zoom!==camera.zoom)return false;
  const dx=(camera.x-f.camera.x)*camera.zoom,dy=(camera.y-f.camera.y)*camera.zoom;
  // Only integral crops have the same pixel grid as a direct render.
  return Math.abs(dx)<=((f.padX??0)+1e-7)&&Math.abs(dy)<=((f.padY??0)+1e-7)&&
   Math.abs(dx-Math.round(dx))<1e-7&&Math.abs(dy-Math.round(dy))<1e-7;
 }
 // A local regeneration delivers a close-up. The original fitted image
 // belongs to a different draft. Refill its single slot after input rests.
 // Compact frames are projection sources only, never a sharp Fit result.
 function backdropSize(scene,limit){
  const {width,height}=scene.recipe;
  const scale=Math.min((1536-64)/Math.max(width,height),Math.sqrt(limit/(width*height)));
  return {w:64+Math.ceil(width*scale),h:64+Math.ceil(height*scale)};
 }
 function warmBackdrop(scene,view){
  if(overviewFrame?.scene===scene&&!overviewFrame.stale&&!overviewFrame.sketch)return;
  const revision=epoch;
  const current=()=>epoch===revision&&!frame.hidden&&
    !rebuilding&&!proposal&&scene===candidate&&!dragPoint;
  backdropTimer=setTimeout(()=>{
   if(!current())return;
   const {w,h}=backdropSize(scene,800000);
   const request={...view,w,h,camera:fitted(scene,w,h),backdrop:true};
   // Resident drafts only. Never clone an archive for speculative work.
   runner.refine(scene,request,image=>{
    if(!image)return;
    const active=current()&&viewport();
    if(!active||image.width!==w||image.height!==h||
       ['density','detail','coverage','mode'].some(k=>request[k]!==active[k])){
     image.close();return;
    }
    overviewFrame?.image.close?.();
    overviewFrame={...request,scene,image};
   });
  },650);
 }
 // The first wheel event can precede the worker, or workers may be
 // unavailable. Rasterize the current plan once, without the expensive
 // vegetation, decoration or texture passes. No pixels cross draft IDs.
 function motionOverview(scene){
  if(overviewFrame?.scene===scene)return overviewFrame.image;
  const {w,h}=backdropSize(scene,300000),from=fitted(scene,w,h);
  const image=canvas.ownerDocument.createElement('canvas');
  image.width=w;image.height=h;
  const ctx=image.getContext('2d'),z=from.zoom;
  ctx.fillStyle='#e6e5d8';ctx.fillRect(0,0,w,h);
  ctx.setTransform(z,0,0,-z,w/2,h/2);
  const {width,height}=scene.recipe;
  ctx.fillStyle='#c6cd98';ctx.fillRect(-width/2,-height/2,width,height);
  function ring(points){
   for(const q of points)ctx.lineTo(q.x,q.y);
   ctx.closePath();
  }
  function fill(polygons,color){
   ctx.beginPath();
   for(const poly of polygons){ring(poly.outer);for(const hole of poly.holes)ring(hole);}
   ctx.fillStyle=color;ctx.fill('evenodd');
  }
  const areas=scene.plan.areas;
  for(const a of areas.filter(a=>a.kind==='terrainBand').sort((a,b)=>a.depth-b.depth)){
   fill(a.polygons,['#c7b77f','#c6aa70','#c39c63','#bb925b'][Math.min(3,a.depth||0)]);
   ctx.strokeStyle='#97683e';ctx.lineWidth=1/z;ctx.stroke();
  }
  for(const a of areas)if(a.kind==='waterBody')fill(a.polygons,'#4f93a4');
  for(const source of scene.wilderness?.sources??[])if(scene.wilderness.forestLayers?.has(source.key)){
   const shape=scene.forestDrafts?.get(source.key)??source.operations[0].shape;
   fill(shape.polygons,'#577e53a8');
  }
  ctx.strokeStyle='#998566';ctx.lineCap='round';ctx.lineJoin='round';
  for(const r of scene.plan.roads){
   ctx.beginPath();for(const q of r.points)ctx.lineTo(q.x,q.y);
   ctx.lineWidth=Math.max(1/z,r.width);ctx.stroke();
  }
  for(const a of areas)if(a.kind==='building')fill(a.polygons,'#916141');
  overviewFrame?.image.close?.();
  overviewFrame={scene,image,mode:display,backdrop:true,sketch:true};
  return image;
 }
 function refineView(scene,camera,w,h,view,fit){
  const version=requestVersion,revision=epoch,start=performance.now();
  // Reserve a small pan margin without raising the existing pixel budget.
  const budget=w*h<=pixelLimit/2?pixelLimit/2:pixelLimit;
  const padX=fit?0:Math.max(0,Math.min(192,Math.floor((budget/h-w)/2)));
  const padY=fit?0:Math.max(0,Math.min(96,Math.floor((budget/(w+2*padX)-h)/2)));
  const request={...view,w:w+2*padX,h:h+2*padY,camera:{...camera},padX,padY};
  canvas.setAttribute('aria-busy','true');
  const queued=runner.refine(scene,request,(image,timing)=>{
   if(version!==requestVersion){image?.close();return;}
   canvas.removeAttribute('aria-busy');
   const current=viewport();
   if(revision!==epoch||frame.hidden||!current||!candidate||dragPoint||rebuilding||
      (proposal?.visible&&proposal.target.source===candidate?proposal.city:candidate)!==scene||
      canvas.clientWidth*2!==w||canvas.clientHeight*2!==h||
      ['density','detail','coverage','mode'].some(k=>request[k]!==current[k])){
    image?.close();return;
   }
   if(!image||image.width!==request.w||image.height!==request.h){
    image?.close();paint('fallback');return;
   }
   nwLedgerMeasure.watch?.studio('worker',{...timing,wait:performance.now()-start});
   if(fit&&w*h<=pixelLimit){
    overviewFrame?.image.close?.();
    overviewFrame={scene,image,...request};
    paint('ready');return;
   }
   returnFrame?.image.close?.();returnFrame=null;
   if(detailFrame&&validFrame(detailFrame,scene,w,h)&&detailFrame.image.width*detailFrame.image.height+image.width*image.height<=pixelLimit)returnFrame=detailFrame;
   else detailFrame?.image.close?.();
   detailFrame={scene,image,...request};
   paint('ready');
   if(w*h>pixelLimit&&detailFrame?.image===image){image.close();detailFrame=null;}
  },true);
  if(!queued)canvas.removeAttribute('aria-busy');
  return queued;
 }
 function releaseFrames(dispose=false){
  cancelDetail();motionSurface.hidden=true;returnFrame?.image.close?.();returnFrame=null;
  // Sliders invalidate the sharp image. Keep the same draft's pixels for
  // temporary projection until the replacement arrives. Never reuse them as exact.
  if(!dispose){
   if(overviewFrame)overviewFrame.stale=true;
   if(detailFrame)detailFrame.stale=true;
   return;
  }
  detailFrame?.image.close?.();
  overviewFrame?.image.close?.();
  overviewFrame=detailFrame=null;
 }
 // Limit each cached RGBA image to about 48 MB. On ultrawide displays
 // only the moving preview uses reduced resolution.
 const pixelLimit=12000000;
 function viewport(){
  const w=canvas.clientWidth*2,h=canvas.clientHeight*2;
  if(!w||!h)return null;
  const scale=Math.min(1,Math.sqrt(pixelLimit/(w*h)));
  return {w:Math.max(1,Math.floor(w*scale)),h:Math.max(1,Math.floor(h*scale)),mode:display};
 }
 const terrainCache={};
 const runner=nwStudioRunner((scene,image,{mode,camera})=>{
  if((rebuilding==='preview'||rebuilding==='live')&&camera){
   // Retain the original close-up for comparison without rendering it again.
   comparisonFrame=detailFrame;
   detailFrame=null;
  }
  releaseFrames();
  if(camera)detailFrame={scene,image,mode,camera};
  else overviewFrame={scene,image,mode};
 });
 const progress=nwStudioProgress(stage,make,button,cancelGeneration,runner.abort);
 let pendingImage=null,drawing=null;
 function supersedeLocal(){
  stopLive();
  if(rebuilding)localLock(false);
 }
 let streetVersion=0;
 function localLock(on){
  rebuilding=on;
  bottom.inert=!!on;
  card.inert=!!on&&on!=='live';
 }
 function cancelGeneration(){
  replacementApproved=false;pendingOpening=null;
  if(rebuilding==='live'){discardLocal();return;}
  ++epoch;clearTimeout(timer);
  if(rebuilding){
   const editing=rebuilding==='outline',previewing=rebuilding==='preview',installing=rebuilding==='install';
   localLock(false);if(pendingImage)paint();else highlight();
   message.textContent=installing?'Opening cancelled. Your preview is still here.':previewing?'Preview cancelled. Map unchanged.':editing?'Edit cancelled. Outline unchanged.':'Regeneration cancelled. Layout unchanged.';
   canvas.focus({preventScroll:true});return;
  }
  if(completed){load(completed.recipe,completed);return;}
  stats.textContent='Generation cancelled';
  message.textContent='Reset draft to retry, or change the terrain settings.';
  syncRolls();
 }
 // An in-flight form never owns the last accepted world's Undo chain.
 // Only commit a new chain when its preview succeeds. Re-entering the
 // accepted inputs after rejection reuses the exact locally edited scene.
 let rejected=false;
 function recover(recipe){
  if(!rejected||!completed)return null;
  const identity=p=>JSON.stringify(withLocks(p));
  return identity(portable(recipe))===identity(completed.recipe)?completed:null;
 }
 function finish(job,restore){
  const corrected=rejected;
  replacementApproved=false;
  if(!restore){
   historyTrimmed=false;
   if(pendingOpening)({opened,openingNature}=pendingOpening);
  }
  pendingOpening=null;
  rememberControls();
  boundaryHistory.splice(0,boundaryHistory.length,...(restore?.history??[]));
  updateUndo();undoBoundary.disabled=false;
  paint();save.disabled=use.disabled=false;syncRolls();rejected=false;
  if(restore){
   if(candidate.rebuiltStreets||restore.history.some(entry=>entry.town))refreshTotals();
   message.textContent=corrected?'Previous preview restored.':'Generation cancelled. Previous preview restored.';
  }
  job?.finish('World ready');
 }

 const propertyDefaults={...NW_ARCHITECT_DEFAULTS,labels:true,share:35};
 // One fresh recipe per opening. Reset and preset loads replay their exact seeds.
 function freshWorld(){
  return nwCharacterPreset({...nwEarthPreset(),seed:newSeed(),formatVersion:28,wildBase:27,
   wild:{seed:newSeed(),cover:75,farms:0},stage:25,baseVersion:17,
   water:{mode:'mixed',seed:newSeed(),width:12,count:0,lakes:0,coasts:0,shore:'natural',density:'moderate',locked:false},
   regionPlan:{town:'auto',count:0,pin:null,seed:newSeed(),locked:false,streetSeed:newSeed(),
    parcelSeed:newSeed(),buildingSeed:newSeed(),density:{0:100},architecture:propertyDefaults}},newSeed(),false);
 }
 const survey=nwMountGreatSurvey({tools,footer,canvas,make,row,select,button,paint,found});
 const panel=row(body,'side');body.insertBefore(panel,view);panel.hidden=true;
 let base=null,site=null,original=null,pending=null;
 const ranges={Small:[720,560],Medium:[1200,960],Large:[2000,1600]};
 let outlineView=null;
 const cameraTools=nwStudioCamera({canvas,stage,row,button,paint,pan:()=>nwLedgerMeasure.watch?.note('pan')});
 const quick=make(side,'div','earth-setup');
 make(quick,'strong',null,'Quick setup');
 const build=select(quick,'earth-build','Build through',[
  ['0','Terrain and water'],['1','Planned regions'],['2','Regional roads'],
  ['3','Districts and streets'],['4','Parcels'],['5','Buildings and rural homes']
 ]);
 const level=()=>Number(build.value);
 const sections=nwStudioSections({side,make,button});
 const world=sections.section('world','World','Map dimensions');
 const terrain=sections.section('terrain','Terrain','Elevation and ruggedness');
 const water=sections.section('water','Water','Shorelines and channels');
 const nature=sections.section('nature','Nature','Wild vegetation');
 make(nature.panel,'p',null,'World presets omit ground detail, ground coverage and decoration density. Reset draft restores their values from when you opened Studio or loaded the preset.','hint');
 const civilization=sections.section('civilization','Civilization','Roads, towns and architecture');
 const seeds=sections.section('seeds','Seeds','Layout and layer seeds');
 sections.reset();
 const landPanel=terrain.panel,waterPanel=water.panel;
 const noNature=make(nature.panel,'p',null,'Wilderness is available from Planned regions onward.','hint');
 const noTowns=make(civilization.panel,'p',null,'Choose Planned regions or a later stage, or find a site on the map.','hint');
 const vegetation=make(nature.panel,'div');
 const shape=select(quick,'earth-form','Geography',Object.entries(nwEarthTypes));
 const reliefHint=make(landPanel,'span','earth-relief-hint','');
 const size=select(world.panel,'earth-size','World size',[...Object.keys(ranges).map(k=>[k,k]),['Custom','Custom']]);
 const dimensions=row(world.panel,'grid');
 function number(parent,key,title,min,max){
  const input=make(make(parent,'label',null,title),'input','earth-'+key);
  input.type='number';input.min=min;input.max=max;input.step=1;input.oninput=()=>update(180);
  return input;
 }
 const width=number(dimensions,'width','Width (m)',240,6000),height=number(dimensions,'height','Height (m)',240,6000);
 const intensity=select(landPanel,'earth-intensity','Elevation intensity',[['low','Low'],['medium','Medium'],['high','High']]);
 const roughLabel=make(landPanel,'label',null,'Ruggedness'),percent=make(roughLabel,'output');
 const rough=make(roughLabel,'input','earth-roughness');rough.type='range';rough.min=0;rough.max=100;
 // The survey's first settlement and the World use different recipe fields.
 // Keep the same menu and a single numeric source of truth for each seed.
 const worldFields=make(seeds.panel,'div'),siteFields=make(seeds.panel,'div');
 function seedRow(parent,key,title,refresh,lockable=false){
  const box=row(parent,'seed-row'),prefix=key?key+'-':'';
  const field=number(box,prefix+'seed',title+' seed',0,4294967295);
  field.oninput=()=>refresh(210);
  const hold=lockable?check(box,'earth-'+prefix+'lock','Lock'):null;
  hold?.setAttribute('aria-label','Lock '+title.toLowerCase()+' seed');
  const roll=button(box,'earth-'+prefix+'roll','Reroll',()=>{
   if(!syncRolls()||roll.disabled||!allowReplacement())return;
   field.value=newSeed(field.valueAsNumber);refresh(0);
  });
  roll.setAttribute('aria-label','Reroll '+title.toLowerCase()+' seed');
  return {box,field,hold,roll};
 }
 const {field:seed,hold:lock,roll}=seedRow(worldFields,'','Land',update,true);
 const {box:waterFields,field:waterSeed,hold:waterLock,roll:waterRoll}=seedRow(worldFields,'water','Water',update,true);
 const planTools=make(worldFields,'div');
 const {field:regionSeed,hold:fixed,roll:shuffle}=seedRow(planTools,'region','Plan',previewPlan,true);
 const {box:streetTools,field:streetSeed,roll:streetRoll}=seedRow(planTools,'street','Local street',previewPlan);
 const {box:parcelTools,field:parcelSeed,roll:parcelRoll}=seedRow(planTools,'parcel','Parcel',previewPlan);
 const {box:buildingTools,field:buildingSeed,roll:buildingRoll}=seedRow(planTools,'building','Building',previewPlan);
 const {box:characterTools,field:characterSeed,hold:characterLock,roll:characterRoll}=
  seedRow(planTools,'character','Settlement Character',previewPlan,true);
 characterSeed.placeholder='Default';
 characterSeed.dataset.hint='Varies building density, streets, shops and wealth by settlement. Clear for the original defaults.';
 make(characterTools,'span',null,'Varies homes, roads, commerce and wealth. Clear to use defaults.','hint').style.gridColumn='1 / -1';
 const {box:wildFields,field:wildSeed,roll:wildRoll}=seedRow(planTools,'wild','Countryside',previewVegetation);
 const {field:seedTown,hold:lockTown,roll:reroll}=seedRow(siteFields,'town','Settlement',previewTown,true);
 const worldSeeds=[seed,waterSeed,regionSeed,streetSeed,parcelSeed,buildingSeed,characterSeed,wildSeed];
 make(worldFields,'p',null,'Only active layers are shown. Lock a seed to keep its number when rerolling the world.','hint');
 const dry=make(waterPanel,'p',null,'Choose waterways in Quick setup to adjust water details.','hint');
 // The fieldset tracks the underlying recipe mode. Individual checkboxes
 // control which of the supported water targets are active.
 const waters=make(quick,'fieldset','earth-water');
 make(waters,'legend',null,'Waterways');
 const elements={};
 const waterNotice=make(waters,'p','earth-water-ambiguity','This older preset records zero amounts without all layer choices. Check the switches before increasing water.','hint');
 waterNotice.hidden=true;
 for(const [key,name] of Object.entries({coast:'Coast',lakes:'Lakes',rivers:'Rivers'})){
  const item=elements[key]=check(waters,'earth-enable-'+key,name);
  item.onchange=()=>{
   waterNotice.hidden=true;
   const {coast,lakes:lakeOn,rivers}=enabledWater();
   waters.value=coast?(lakeOn?'mixed':'coast'):lakeOn?(rivers?'mixed':'lakes'):rivers?'rivers':'none';
   // Random recipes store zeros. Give newly enabled exact layers a target.
   if(item.checked&&density.value==='exact'){
    const field={coast:coasts,lakes,rivers:count}[key];
    if(!field.valueAsNumber)field.value=1;
   }
   if(!rivers&&!channelWidth.checkValidity())channelWidth.value=12;
   replay=false;update();
  };
 }
 function enabledWater(){
  return {coast:elements.coast.checked,lakes:elements.lakes.checked,rivers:elements.rivers.checked};
 }
 function reflectWater(w,layers){
  waterNotice.hidden=!!layers||!nwWaterAmbiguous(w);
  if(layers){
   for(const key of Object.keys(elements))elements[key].checked=layers[key];
   return;
  }
  // In Studio, mixed always includes Lakes. If both other amounts
  // are zero an earlier file cannot tell which was enabled. Present
  // both switches, with the warning above, without changing any amount.
  if(w?.density==='exact'&&['mixed','coast'].includes(w.mode)){
   const mixed=w.mode==='mixed',unknown=!w.count&&!w.coasts;
   elements.coast.checked=!mixed||w.coasts>0||unknown;
   elements.lakes.checked=mixed;
   elements.rivers.checked=w.count>0||unknown;
   return;
  }
  const positive=w?.density==='exact'&&(w.count||w.lakes||w.coasts);
  elements.coast.checked=['coast','mixed'].includes(waters.value)&&(!positive||w.coasts>0);
  elements.lakes.checked=['lakes','mixed'].includes(waters.value)&&(!positive||w.lakes>0);
  elements.rivers.checked=['rivers','mixed','coast'].includes(waters.value)&&(w?.density===undefined||positive?w?.count>0:true);
 }
 const wet=make(waterPanel,'div');
 const density=select(wet,'earth-density','Water amounts',[['exact','Exact counts'],['arid','Random · Arid'],['sparse','Random · Sparse'],['moderate','Random · Moderate'],['wet','Random · Wet'],['flooded','Random · Flooded']]);
 const shore=select(wet,'earth-shore','Coast shape',[['natural','Natural bays'],['peninsulas','Peninsulas'],['islands','Offshore islands'],['archipelago','Archipelago']]);
 const rivers=row(wet,'grid');
 const count=number(rivers,'count','River channels',0,Number.MAX_SAFE_INTEGER),channelWidth=number(rivers,'channel','Width (m)',.01,NW_LIMITS.coordinate);
 channelWidth.step='any';
 const lakes=number(rivers,'lakes','Lakes',0,Number.MAX_SAFE_INTEGER),coasts=number(rivers,'coasts','Coasts',0,Number.MAX_SAFE_INTEGER);
 const subsetNote=make(wet,'p',null,'This combination saves the generated water amounts as exact counts so the same features return on reload.','hint');
 const legacy=make(wet,'p',null,'Replaying an earlier water preset. Changing amounts or coast shape upgrades its water layout.','hint');
 let replay=false;
 const upgrade=()=>{
  if(density.value==='exact'&&draft?.water?.density!=='exact'){
   for(const [key,input] of Object.entries({coast:coasts,lakes,rivers:count})){
    if(elements[key].checked&&!input.valueAsNumber)input.value=1;
   }
  }
  replay=false;update();
 };
 density.onchange=shore.onchange=upgrade;
 for(const input of [count,lakes,coasts,channelWidth])input.oninput=()=>{replay=false;update(180);};
 make(panel,'h2',null,'First settlement');
 const location=make(panel,'p','earth-location','','hint');
 const target=number(panel,'homes','Buildings',1,Number.MAX_SAFE_INTEGER);
 target.value=20;
 const outcome=make(panel,'p','earth-outcome');
 outcome.setAttribute('role','status');
 make(panel,'p',null,'The settlement grows from your selected site. Streets stay on its level and avoid water. Changing the settlement seed keeps this terrain and water.','hint');
 const overview=check(panel,'earth-overview','Show whole map');overview.onchange=()=>{cameraTools.reset();paint();};
 button(panel,'earth-return','Back to survey',returnToSurvey);
 target.oninput=()=>previewTown(240);

 const region=make(civilization.panel,'div');
 let regional=false,pin=null,streetDraft=null;
 build.onchange=()=>{
  if(!level())returnToSurvey();
  else if(!regional)beginPlan(pin);
  else previewPlan();
 };
 const anchor=button(tools,'earth-pin','Plan around selection',()=>{
  const s=survey.selected();
  if(s)beginPlan([s.x,s.y]);
  else message.textContent='Select a clear square in the settlement survey first.';
 });
 anchor.hidden=true;

 const kingdom=check(region,'earth-kingdom','Regional hubs and connecting routes',true);
 kingdom.onchange=()=>previewPlan();
 const places=number(quick,'places','Settlement count',1,Number.MAX_SAFE_INTEGER);
 places.placeholder='Automatic';
 const release=button(region,'earth-release','Unpin center',()=>{if(allowReplacement()){pin=null;previewPlan();}});

 // Keep preset density overrides independent of the current map selection.
 let levels={0:100},focusedTown=0,canFocusTown=false;
 const civicReport=make(region,'p','earth-civic');
 const service=make(tools,'span','earth-service');
 function showService(){
  const civ=candidate?.summary.buildings?.civilization;
  const town=civ?.[focusedTown-1];
  civicReport.textContent=town?[...Object.keys(town.uses),...town.landmarks].join(' · '):
   civ?civ.reduce((n,t)=>n+t.landmarks.length,0)+' civic landmarks · Select a settlement on the map for districts and landmarks.':'';
  if(candidate?.summary.distributed&&civ){
   const selected=focusedTown;
   const active=[...candidate.landmarks??[]].filter(id=>!selected||candidate.ownership.towns.get(candidate.ownership.members.get(id))===selected);
   civicReport.textContent=active.length+' civic landmarks';
  }
  civicReport.hidden=!civicReport.textContent;
  const c=candidate?.summary.regionPlan?.centers[focusedTown-1];
  service.textContent=c?.purpose&&!c.hub?'Served by '+c.servedBy+' · '+c.distance+' m by road':'';
 }
 // Selection is presentation state only. Keep paths in the same backing
 // coordinates as the painted preview, including pan and manual zoom.
 const overlay=make(stage,'canvas','earth-highlight');
 overlay.style.cssText='position:absolute;inset:0;pointer-events:none';
 overlay.setAttribute('aria-hidden','true');
 const badge=make(stage,'div','earth-selection');
 badge.style.cssText='position:absolute;top:10px;left:12px;max-width:calc(100% - 24px);pointer-events:none;background:#173e34f5;color:white;padding:7px 12px;border-radius:7px;font-size:13px;overflow-wrap:anywhere';
 badge.hidden=true;
 let inspection=null,chosen=null,hovered=null,dragPoint=null,suppressClick=false;
 let selectedVertex=null,insertHint=null;
 canvas.tabIndex=0;
 const removeVertex=button(stage,'earth-remove-vertex','Remove vertex',removeControl);
 removeVertex.style.cssText='position:absolute;right:12px;bottom:60px;background:#fffaf1;color:#852d21;border:1px solid #ae633f;font-weight:600';
 removeVertex.hidden=true;
 // Reuse the same local actions from the map menu and settings card.
 // Draft inputs stay outside the generator until a deliberate rebuild.
 const card=make(stage,'section','earth-local-card');
 card.hidden=true;
 card.setAttribute('aria-labelledby','earth-local-title');
 card.style.cssText='position:absolute;z-index:5;right:12px;top:12px;width:min(264px,calc(100% - 24px));max-height:calc(100% - 72px);overflow:auto;scrollbar-width:thin;background:#fffdf5;border:1px solid #98a995;border-radius:12px;box-shadow:0 6px 22px #14291f33;padding:14px';
 const cardHead=row(card);
 const cardTitle=make(cardHead,'strong','earth-local-title');
 cardTitle.style.cssText='flex:1;font:600 19px Georgia,serif';
 const closeCard=button(cardHead,'earth-local-close','×',()=>{dismissCard();canvas.focus({preventScroll:true});});
 closeCard.setAttribute('aria-label','Close settlement settings');
 closeCard.dataset.hint='Closes the settings without rebuilding.';
 closeCard.style.cssText='padding:1px 8px;font-size:18px';
 const localSummary=make(card,'p','earth-local-summary','','hint');
 const localFields=make(card,'div');
 const localName=make(make(localFields,'label',null,'Name · Studio only'),'input','earth-local-name');
 localName.maxLength=48;
 localName.dataset.hint='Identifies this settlement in this preview. Names are not included in saves or presets.';
 const localType=select(localFields,'earth-local-type','Settlement type',[['auto','Automatic'],['hamlet','Hamlet'],['village','Village'],['town','Town'],['city','City']]);
 const localRanges=new Map(),forestRanges=new Map();
 const forestFields=make(card,'div','earth-forest-fields');
 forestFields.hidden=true;
 const lakeRanges=new Map(),lakeFields=make(card,'div','earth-lake-fields');
 lakeFields.hidden=true;
 const riverRanges=new Map(),riverFields=make(card,'div','earth-river-fields');
 riverFields.hidden=true;
 const roadRanges=new Map(),roadFields=make(card,'div','earth-road-fields');
 roadFields.hidden=true;
 const roadType=select(roadFields,'earth-road-type','Road type',[]);
 const roadSizes={lane:3,street:6,avenue:10};
 function localRange(key,label,hint,max=100,group='local'){
  const [fields,ranges]={local:[localFields,localRanges],forest:[forestFields,forestRanges],lake:[lakeFields,lakeRanges],river:[riverFields,riverRanges],road:[roadFields,roadRanges]}[group];
  const wrap=make(fields,'label',null,label);
  const out=make(wrap,'output');
  const input=make(wrap,'input','earth-'+group+'-'+key);
  input.type='range';input.min=key==='limit'?1:key==='size'||key==='width'?50:0;input.max=max;
  input.dataset.hint=hint;
  input.style.cssText='margin:2px 0 5px;height:16px;width:100%';
  out.htmlFor=input.id;
  const display=()=>{
   out.textContent=key==='limit'?(input.valueAsNumber===max?'Auto':input.value):input.value+(group!=='local'||key==='density'?'%':' / 100');
   if(group==='road'&&key==='width')out.textContent=Number(input.valueAsNumber.toFixed(3))+' m';
   if(group==='river'&&key==='width'&&cardTarget?.river){
    const metres=cardTarget.source.channels.get(cardTarget.river).width*input.valueAsNumber/100;
    out.textContent=input.value+'% · '+Number(metres.toFixed(3))+' m';
   }
   if(group==='forest'&&key==='pine')out.textContent=input.value+'% pine · '+(100-input.valueAsNumber)+'% oak';
   input.setAttribute('aria-valuetext',out.textContent);
  };
  input.oninput=display;
  ranges.set(key,{input,display,wrap});
 }
 localRange('limit','Size · new lot cap','Limits new principal buildings inside the current outline. Auto uses all available space. Outbuildings are counted separately.',301);
 localRange('density','Building density','Fewer homes also reduce unused local streets at road densities up to 50. At 0%, one home remains. The lot cap still applies.');
 localRange('roads','Road density','Zero keeps required access, protected streets and regional links. Above 50, extra streets stay even with fewer homes.');
 localRange('commerce','Commercial activity','Shops cluster along main streets near markets and junctions. At 50 the original businesses remain.');
 localRange('wealth','Wealth','Changes roof materials, height, footprint, architectural detail and yard finish within existing lots.');
 localRange('density','Plant density','Controls how often a planting location is used. Zero clears the plants but keeps the forest outline.',100,'forest');
 localRange('size','Tree size','Scales oaks and pines relative to their original size. Larger trees require more clearance.',150,'forest');
 localRange('pine','Tree mix','Sets the relative share of pine and oak trees. Shrubs and rocks keep their original weights.',100,'forest');
 localRange('size','Lake size','Scales the width and height relative to the starting shoreline. Islands scale with the lake.',150,'lake');
 localRange('roughness','Shoreline irregularity','Lower values smooth the shoreline. At 50% it keeps its original shape. Higher values add bays and headlands.',100,'lake');
 localRange('width','Width','Scales the original channel width. Irregular banks can make individual stretches wider or narrower.',150,'river');
 localRange('meander','Meandering','Straightens bends below 50% and exaggerates them above 50%. Springs, tributary joins and outlets stay fixed.',100,'river');
 localRange('banks','Bank irregularity','Adds uneven edges to the two banks. Zero restores even banks along the chosen route.',100,'river');
 localRange('width','Width','Sets the full width in meters. Wider roads need more room between buildings and a wide enough bridge deck.',24,'road');
 localRange('curve','Curvature','Zero straightens the segment. Higher values increase the bend between the same junctions.',100,'road');
 const roadWidth=roadRanges.get('width');
 roadWidth.input.step='any';
 function syncRoadSize(){
  if(roadType.value==='ramp'||roadType.value==='footRamp')return;
  roadType.value=Object.keys(roadSizes).find(k=>roadSizes[k]===roadWidth.input.valueAsNumber)??'custom';
 }
 roadWidth.input.oninput=()=>{
  roadWidth.input.value=Number(roadWidth.input.value).toFixed(1);
  roadWidth.display();syncRoadSize();
 };
 roadType.onchange=()=>{
  tones.hidden=roadType.value==='footRamp';
  if(tones.hidden)chooseTone('auto');
  if(roadSizes[roadType.value]){
   roadWidth.input.value=roadSizes[roadType.value];roadWidth.display();
  }
 };
 const tones=make(roadFields,'fieldset','earth-road-tones');
 tones.style.cssText='border:0;padding:0;margin:4px 0 10px;min-width:0';
 const toneLabel=make(tones,'legend',null,'Surface');
 const samples=row(tones);
 samples.style.cssText='display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:7px;margin:7px 2px';
 const swatches=new Map();
 function chooseTone(key){
  toneLabel.textContent='Surface · '+NW_ROAD_TONES[key][0];
  for(const [value,b] of swatches){
   b.setAttribute('aria-pressed',String(key===value));
   b.style.outline=key===value?'2px solid #204f41':'none';
  }
 }
 for(const [key,[name,color]] of Object.entries(NW_ROAD_TONES)){
  const sample=button(samples,'earth-road-tone-'+key,'',()=>chooseTone(key));
  sample.setAttribute('aria-label',name);
  sample.dataset.hint=key==='auto'?'Inherits the map’s default road appearance.':name+' applies a solid surface color to this segment. Bridge decks retain their own material.';
  sample.style.cssText='background:'+color+';width:100%;min-width:0;height:31px;padding:0;border:1px solid #26392b44;border-radius:6px;outline-offset:1px';
  swatches.set(key,sample);
 }
 const cardHint=make(card,'p','earth-local-status','Only new streets, lots and buildings inside this outline change.','hint');
 cardHint.setAttribute('role','status');
 // A proposal owns one validated result. Only Apply can publish it to the draft.
 let proposal=null,comparisonFrame=null;
 const previewLocal=button(card,'earth-local-preview','Preview changes',()=>submitLocal(true));
 previewLocal.style.cssText='width:100%;margin-bottom:6px';
 previewLocal.dataset.hint='Checks the settings and shows a temporary map. Apply keeps that exact result.';
 const comparison=row(card);
 comparison.hidden=true;
 comparison.style.cssText='gap:5px;margin-bottom:6px';
 const compare=button(comparison,'earth-local-compare','Show current',()=>{
  proposal.visible=!proposal.visible;
  showComparison();
 });
 compare.dataset.hint='Switches between the current layout and the proposed layout at the same zoom.';
 function discardLocal(){
  stopLive();dropProposal();openLocal(chosen);
 }
 const discard=button(comparison,'earth-local-discard','Discard',discardLocal);
 discard.dataset.hint='Restores the current layout and settings without adding an undo step.';
 const applyLocal=button(card,'earth-local-apply','Regenerate settlement',()=>submitLocal(false),'primary');
 function submitLocal(preview){
  if(!cardTarget||cardTarget.source!==candidate||rebuilding||dragPoint)return;
  const settings=readLocal();
  const feature=cardTarget.road?'road':cardTarget.river?'river':cardTarget.lake?'lake':null;
  if(feature){
   if(chosen?.[feature]!==cardTarget[feature])return;
   // The painted road may already have the proposed width. Compare with
   // the applied panel values, never the record under the preview cursor.
   if(JSON.stringify(settings)===cardTarget.original){
    cardHint.textContent='The '+feature+' already uses these settings.';return;
   }
  }
  if(preview)return stageLocal(cardTarget,settings);
  if(proposal){
   if(proposal.target!==cardTarget||proposal.key!==JSON.stringify(settings)){dropProposal();return;}
   const {town,forest,lake,river,road}=cardTarget;
   let next=proposal.city;
   if(town&&proposal.streetKey&&JSON.stringify(next.settlementSettings?.get(cardTarget.entity))!==proposal.key){
    // Two slider positions can select the same geometry. Preserve the
    // actual value without mutating the source or a cached proposal.
    const settingsMap=new Map(next.settlementSettings).set(cardTarget.entity,{...settings});
    const copy={...next,settlementSettings:settingsMap};
    if(detailFrame?.scene===next)detailFrame.scene=copy;
    if(comparisonFrame?.scene===next)comparisonFrame.scene=copy;
    next=copy;
   }
   dropProposal(false,next);
   remember(town??null,!!(town||forest),forest,lake,river,road);
   candidate=next;inspection.source=next;
   if(road||river||lake)survey.reset();
   if(town){refreshTotals();showService();}
   if(!town&&next.wilderness)showForestStats();
   // Lay out the final footer before reading the viewport. Otherwise
   // showing Undo alongside the old report can resize the canvas twice.
   message.textContent='Preview applied. Undo restores the previous layout.';
   paint();if(chosen)openLocal(chosen);
   return;
  }
  if(cardTarget.road||cardTarget.river||cardTarget.lake)
   changeOutline(null,cardTarget.road?'Road updated':cardTarget.river?'River updated':'Shoreline updated',settings);
  else regenerateHere({...cardTarget,settings});
 }
 async function stageLocal(target,settings,automatic=false){
  const {source,entity,road,river,lake,forest}=target;
  const kind=road?'road':river?'river':lake?'lake-outline':forest?'forest':'settlement';
  const job=progress.start('Checking preview',true);
  localLock(automatic?'live':'preview');
  try{
   // The live timer has already yielded to input. Manual previews still
   // give the progress panel a frame before starting the work.
   if(automatic)job.report(5,'Checking proposed changes');
   else await job.step(5,'Checking proposed changes');
   const result=await localPreview(job,{kind,source,entity:forest??entity,settings,polygons:null,
    seed:automatic&&forest?null:target.previewSeed??crypto.getRandomValues(new Uint32Array(1))[0],preserve:true});
   if(!job.current())return;
   localLock(false);
   if(automatic)stopLive();
   applyLocal.disabled=false;
   if(cardTarget!==target||JSON.stringify(readLocal())!==JSON.stringify(settings)){progress.clear();dropProposal();return;}
   presentProposal({target,city:result.city,key:JSON.stringify(settings),automatic,
    summary:localSummary.textContent,label:applyLocal.textContent,hint:applyLocal.dataset.hint,note:cardHint.textContent,
    detail:road?Number(settings.width.toFixed(3))+' m · '+(settings.type==='footRamp'?'Foot ramp':settings.type==='ramp'?'Road ramp':NW_ROAD_TONES[settings.surface][0])+' · ':
     river?Number((source.channels.get(river).width*settings.width/100).toFixed(3))+' m channel · ':
     forest?result.city.wilderness.instances.filter(i=>i.sourceKey===forest).length+' plants and rocks · ':
     lake?settings.size+'% size · ':result.city.characterReport&&(settings.wealth!==50||settings.commerce!==50)?result.city.characterReport.shops+' shops · '+result.city.characterReport.altered+' resized · ':result.homes==null?'':result.homes+(result.homes===1?' home · ':' homes · ')});
   job.finish('Preview ready');
   if(!automatic)compare.focus({preventScroll:true});
  }catch(error){
   if(!job.current())return;
   progress.clear();localLock(false);dropProposal();
   if(automatic){
    // Keep Discard available while the user corrects an invalid shoreline.
    applyLocal.textContent='Preview unavailable';
   }else if(target.original&&target.original!==JSON.stringify(settings))applyLocal.disabled=true;
   let reason=error.message;
   if(road&&reason.includes('access route intersects road outside terminal'))
    reason='The road would cross a driveway away from its entrance. Try a smaller change to the bend or width.';
   if(road&&reason.includes('junction corridor contact'))
    reason='There is not enough room at a junction. Try a narrower road or a smaller bend.';
   cardHint.textContent='Preview unavailable. '+reason;
   if(pendingImage)paint();
  }
 }
 function presentProposal(next){
  if(next.target.town&&next.target.survey&&!next.streetKey){
   const data=JSON.parse(next.key);
   next.streetKey=streetKey(next.target,data);
   if(next.streetKey){
    const choice=nwStreetSelection(next.target.survey,data.roads);
    next.detail=streetNote(choice)+' · '+next.detail;
   }
  }
  proposal=next;proposal.visible=true;
  applyLocal.disabled=false;
  previewLocal.hidden=true;comparison.hidden=false;
  applyLocal.textContent='Apply preview';
  applyLocal.dataset.hint='Keeps this proposed layout as one undoable change.';
  showComparison(next.city!==candidate||next.target.restore);
  next.target.restore=false;
 }
 function showComparison(redraw=true){
  localSummary.textContent=(proposal.visible?'Current · ':'')+proposal.summary;
  compare.textContent=proposal.visible?'Show current':'Show proposed';
  cardHint.textContent=proposal.visible?proposal.detail+'Proposed · Not applied':'Current map · Preview paused';
  if(redraw)paint();
 }
 function dropProposal(redraw=true,keep=candidate){
  if(comparisonFrame){
   if(comparisonFrame.scene===keep){
    detailFrame?.image.close?.();
    detailFrame=comparisonFrame;
   }else comparisonFrame.image.close?.();
   comparisonFrame=null;
  }
  if(!proposal)return;
  const {label,hint,note}=proposal;
  localSummary.textContent=proposal.summary;
  proposal=null;comparison.hidden=true;previewLocal.hidden=false;
  applyLocal.textContent=label;applyLocal.dataset.hint=hint;cardHint.textContent=note;
  if(redraw&&inspection?.source===candidate)paint();
 }
 // Retain at most one previous automatic result in this open panel. The
 // target object binds the exact source draft, selected feature and seed.
 // A frame moves with its scene and still has to pass artwork's camera checks.
 let previousPreview=null;
 function clearPrevious(){
  previousPreview?.frame?.image.close?.();
  previousPreview=null;
 }
 function switchPreview(target,key,layout,active){
  const hit=previousPreview?.entry.target===target&&(previousPreview.entry.key===key||
    layout&&previousPreview.entry.streetKey===layout)?previousPreview:null;
  if(hit)previousPreview=null;
  if(proposal?.automatic&&proposal.target===target){
   clearPrevious();
   let saved=null;
   if(proposal.city!==candidate&&detailFrame?.scene===proposal.city){saved=detailFrame;detailFrame=null;}
   else if(comparisonFrame?.scene===proposal.city){saved=comparisonFrame;comparisonFrame=null;}
   previousPreview={entry:proposal,frame:saved};
  }
  // Keep the displayed image beneath the sketch. Repainting the applied
  // draft synchronously here can stall a slider for hundreds of ms.
  const defer=layout&&active==='roads';
  if(!hit&&defer&&proposal?.visible&&proposal.city!==candidate)target.restore=true;
  dropProposal(!hit&&!defer);
  if(!hit&&!defer&&target.restore){target.restore=false;paint();}
  if(!hit)return false;
  if(hit.entry.city!==candidate){
   comparisonFrame=detailFrame;
   detailFrame=hit.frame;
  }
  presentProposal({...hit.entry,key});
  return true;
 }
 // Each change starts from the applied map. Forest edits keep the existing
 // scatter seed. Settlement layout changes share one seed per panel session.
 let live=null;
 // One input owns the overlay, regardless of how many values are pending.
 const sketchInputs=new Map(['roads','commerce','wealth','density','limit'].map(k=>[localRanges.get(k).input,k]));
 const sketch=make(stage,'canvas','earth-street-sketch');
 sketch.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:2';
 sketch.setAttribute('aria-hidden','true');sketch.hidden=true;
 let sliderPointer=null;
 function streetKey(target,settings){
  if(!target.survey||settings.roads===target.survey.pivot)return null;
  return JSON.stringify({...settings,roads:nwStreetSelection(target.survey,settings.roads).key});
 }
 function streetNote(change){
  const n=change.add.length||change.remove.size;
  return !n?'No street change':n+(n===1?' street':' streets')+(change.add.length?' added':' removed');
 }
 function sketchSlider(target){
  if(!live?.active||target!==cardTarget||!target.survey||!inspection)return;
  const {active,settings}=live;
  const {pos,camera}=inspection;
  const ratio=canvas.clientWidth/canvas.width;
  if(sketch.width!==canvas.clientWidth)sketch.width=canvas.clientWidth;
  if(sketch.height!==canvas.clientHeight)sketch.height=canvas.clientHeight;
  const ctx=sketch.getContext('2d');
  ctx.clearRect(0,0,sketch.width,sketch.height);
  sketch.hidden=false;
  // Restore the unchanged street image as the base for every drag tick.
  // Do not re-render terrain or show streets from the previous proposal.
  if(target.restore&&exactView(detailFrame,target.source,camera,canvas.width,canvas.height)){
   const x=(detailFrame.padX??0)+Math.round((camera.x-detailFrame.camera.x)*camera.zoom);
   const y=(detailFrame.padY??0)-Math.round((camera.y-detailFrame.camera.y)*camera.zoom);
   ctx.drawImage(detailFrame.image,x,y,canvas.width,canvas.height,0,0,sketch.width,sketch.height);
  }
  ctx.lineCap='round';ctx.lineJoin='round';
  function stroke(points,width,cut){
   ctx.beginPath();
   for(const p of points){const q=pos(p.x,p.y);ctx.lineTo(q.x*ratio,q.y*ratio);}
   ctx.lineWidth=Math.max(2,width*camera.zoom*ratio);
   ctx.strokeStyle=cut?'#a84637':'#156252';
   ctx.setLineDash(cut?[5,4]:[]);ctx.stroke();
   if(!cut){ctx.strokeStyle='#ffe1a7';ctx.lineWidth*=.57;ctx.stroke();}
  }
  let note;
  if(active==='roads'){
   const edit=nwStreetSelection(target.survey,settings.roads);
   for(const r of target.source.plan.roads)if(edit.remove.has(r.id))stroke(r.points,r.width,true);
   for(const e of edit.add)stroke([e.a,e.b],e.width,false);
   note=streetNote(edit);
  }else if(active==='density'||active==='limit'){
   const applied=JSON.parse(target.original);
   const level=active==='density'?settings.density:applied.density;
   const cap=active==='limit'?settings.limit:applied.limit;
   const homes=target.survey.homes;
   const count=Math.min(cap||homes.length,homes.length,Math.max(1,Math.round(homes.length*level/100)));
   for(const [i,site] of homes.entries()){
    const keep=i<count;
    if(keep===site.active)continue;
    ctx.beginPath();
    for(const p of site.polygons)for(const ring of [p.outer,...p.holes]){
     for(const [j,v] of ring.entries()){
      const q=pos(v.x,v.y);
      if(j)ctx.lineTo(q.x*ratio,q.y*ratio);else ctx.moveTo(q.x*ratio,q.y*ratio);
     }
     ctx.closePath();
    }
    ctx.fillStyle=keep?'#288d725c':'#9b382e66';ctx.fill('evenodd');
    ctx.setLineDash(keep?[]:[4,3]);ctx.lineWidth=1.7;ctx.strokeStyle=keep?'#caf9d9':'#ffd0bd';ctx.stroke();
   }
   note=count+(count===1?' home':' homes')+' on current streets';
  }else if(target.survey.character){
   note=sketchBuildings(ctx,pos,ratio,camera.zoom,target.survey.character,live);
  }
  cardHint.textContent=(note??'Preview')+(sliderPointer!==null?' · Release to check':' · Checking…');
 }
 // Only the sketch is drawn during input. The same ranked street sites
 // and doorway-relative shapes feed the full collision check on release.
 function sketchBuildings(ctx,pos,ratio,zoom,survey,request){
  const {settings,active}=request,wealth=active==='wealth';
  const shops=wealth?0:nwShopTarget(survey,settings);
  const colors={thatch:'#c49a58',tile:'#b56146',slate:'#566c87',stone:'#878780'};
  let total=0;
  ctx.save();ctx.setLineDash([]);
  for(const site of survey.sites){
   const trade=!wealth&&site.rank<shops;
   if(!wealth&&!trade&&!site.shop)continue;
   const look=wealth?nwHouseLook(site.geometry,site.height,site.roll,settings.wealth-50,false):{geometry:site.applied};
   if(wealth)total+=look.height;
   const t=look.geometry.transform,c=Math.cos(t.rotation),s=Math.sin(t.rotation);
   const path=new Path2D();
   for(const poly of look.geometry.polygons)for(const ring of [poly.outer,...poly.holes]){
    for(const [i,v] of ring.entries()){
     const q=pos(t.x+c*v.x-s*v.y,t.y+s*v.x+c*v.y);
     if(i)path.lineTo(q.x*ratio,q.y*ratio);else path.moveTo(q.x*ratio,q.y*ratio);
    }
    path.closePath();
   }
   if(wealth){
    ctx.save();
    ctx.translate(look.height*zoom*ratio*.16,look.height*zoom*ratio*.19);
    ctx.fillStyle='#342b234d';ctx.fill(path,'evenodd');ctx.restore();
    ctx.fillStyle=(colors[look.material??site.material]??'#947768')+'cc';
    ctx.fill(path,'evenodd');
   }
   ctx.lineWidth=1.4;ctx.strokeStyle=wealth?'#f8f1db':'#8b3931';ctx.stroke(path);
   if(!trade)continue;
   ctx.strokeStyle='#593819';ctx.lineWidth=3;ctx.stroke(path);
   ctx.strokeStyle='#ffdf87';ctx.lineWidth=1.65;ctx.stroke(path);
   // Striped awning anchored over the door, legible even on compact plots.
   const q=pos(t.x,t.y),w=Math.min(19,Math.max(7,zoom*ratio*3));
   ctx.save();ctx.translate(q.x*ratio,q.y*ratio);ctx.rotate(-t.rotation);
   ctx.fillStyle='#573d29';ctx.fillRect(-w/2-1,-w*.3-1,w+2,w*.4+2);
   for(let i=0;i<5;i++){
    ctx.fillStyle=i%2?'#fff4d7':'#cc6331';
    ctx.fillRect(-w/2+i*w/5,-w*.3,w/5,w*.4);
   }
   ctx.restore();
  }
  ctx.restore();
  if(!wealth)return shops+(shops===1?' shop':' shops')+' · Striped awnings';
  return survey.sites.length?(total/survey.sites.length).toFixed(1)+' m average roof height':'No eligible buildings';
 }
 function prepareStreets(target){
  if(!target.town)return;
  function ready(plan){
   if(!plan||cardTarget!==target||candidate!==target.source)return;
   target.survey=plan;
   if(plan.propertyMix&&!live?.active&&!proposal)localSummary.textContent+=' · '+plan.propertyMix;
   if(live?.active)sketchSlider(target);
  }
  if(!runner.surveyStreets(target.source,target.entity,target.previewSeed,ready)){
   setTimeout(()=>{
    if(cardTarget!==target)return;
    try{ready(nwStudioStreetSurvey(target.source,target.entity,target.previewSeed));}catch{/* Full draft reports errors. */}
   },0);
  }
 }
 for(const input of sketchInputs.keys())input.addEventListener('pointerdown',e=>{
  if(e.button===0)sliderPointer=e.pointerId;
 });
 function releaseSlider(e){
  if(e.pointerId!==sliderPointer)return;
  sliderPointer=null;
  if(live?.active)live.schedule(0);
 }
 root.addEventListener('pointerup',releaseSlider,true);
 root.addEventListener('pointercancel',releaseSlider,true);

 function stopLive(){
  if(!live)return;
  clearTimeout(live.timer);
  if(live.frame)cancelAnimationFrame(live.frame);
  if(live.active){
   sketch.hidden=true;
   const target=cardTarget;
   if(target?.restore)requestAnimationFrame(()=>{
    if(!live&&!proposal&&target.restore&&candidate===target.source&&!rebuilding){
     target.restore=false;paint();
    }
   });
  }
  if(rebuilding==='live'){progress.clear();localLock(false);}
  const {label,note}=live;
  live=null;
  compare.hidden=false;comparison.hidden=true;previewLocal.hidden=false;
  applyLocal.disabled=false;applyLocal.textContent=label;
  cardHint.textContent=note;
 }
 const liveHint='Changes preview automatically. Regional roads and the outline stay fixed.';
 function enableLive(){
  cardTarget.original=JSON.stringify(readLocal());
  cardTarget.note=cardHint.textContent;
 }
 function queueLive(event){
  const target=cardTarget;
  if(!target?.original||target.source!==candidate||dragPoint)return;
  const settings=readLocal(),key=JSON.stringify(settings);
  const active=target.town?sketchInputs.get(event?.target):undefined;
  if(key===live?.key){
   if(event?.type==='change'&&live.active&&sliderPointer===null)live.schedule(0);
   return;
  }
  if(key===proposal?.key)return;
  if(active==='roads'&&live?.active==='roads'&&target.survey&&live.layout&&streetKey(target,settings)===live.layout){
   // A running job has a fixed settings snapshot. Let its result carry
   // the most recent equivalent value without cancelling its validation.
   live.key=key;live.settings.roads=settings.roads;
   if(event?.type==='change'&&sliderPointer===null)live.schedule(0);
   return;
  }
  const layout=streetKey(target,settings);
  if(layout&&layout===proposal?.streetKey){
   proposal.key=key;
   if(!proposal.visible){proposal.visible=true;showComparison();}
   return;
  }
  stopLive();
  if(switchPreview(target,key,layout,active))return;
  if(layout&&!candidate.changedOutlines?.has(target.entity)&&JSON.stringify({...settings,roads:target.survey.pivot})===target.original){
   const edit=nwStreetSelection(target.survey,settings.roads);
   if(!edit.remove.size&&!edit.add.length){
    presentProposal({target,city:candidate,key,automatic:true,summary:localSummary.textContent,
     label:applyLocal.textContent,hint:applyLocal.dataset.hint,note:target.note,detail:''});
    return;
   }
  }
  applyLocal.disabled=false;
  cardHint.textContent=target.note;
  if(key===target.original){if(target.restore){target.restore=false;paint();}return;}
  const request=live={key,settings,layout,active,label:applyLocal.textContent,note:target.note};
  comparison.hidden=false;compare.hidden=true;previewLocal.hidden=true;
  applyLocal.disabled=true;applyLocal.textContent='Updating preview…';
  cardHint.textContent='Checking changes to '+cardTitle.textContent+'…';
  if(request.active)request.frame=requestAnimationFrame(()=>sketchSlider(target));
  request.schedule=delay=>{
   if(request.sent)return;
   clearTimeout(request.timer);
   request.timer=setTimeout(()=>{
    if(live!==request)return;
    if(cardTarget!==target||target.source!==candidate||rebuilding||dragPoint){stopLive();return;}
    request.sent=true;
    stageLocal(target,settings,true);
   },delay);
  };
  if(!request.active||sliderPointer===null)request.schedule(request.active&&event?.type==='change'?0:120);
 }
 card.addEventListener('input',queueLive);
 card.addEventListener('change',queueLive);
 samples.addEventListener('click',queueLive);
 applyLocal.style.width='100%';
 applyLocal.dataset.hint='Rebuilds this settlement with the displayed settings. Undo restores the previous layout.';
 const resetLocal=button(card,'earth-local-reset','Reset to defaults',()=>{stopLive();dropProposal();fillLocal(cardTarget.town?cardTarget.source.characterProfiles?.get(cardTarget.town):null);queueLive();});
 resetLocal.style.cssText='margin-top:5px;width:100%;border:0;background:transparent';
 resetLocal.dataset.hint='Restores the world defaults in this panel. The map stays unchanged until regeneration.';
 let cardTarget=null;
 function dismissCard(redraw=true){
  sliderPointer=null;
  stopLive();clearPrevious();applyLocal.disabled=false;
  dropProposal(redraw);
  card.hidden=true;cardTarget=null;
 }
 function readLocal(){
  if(cardTarget.road)return {
   width:roadWidth.input.valueAsNumber,curve:roadRanges.get('curve').input.valueAsNumber,
   type:cardTarget.record.incline?roadType.value:'ordinary',
   surface:[...swatches].find(([,b])=>b.getAttribute('aria-pressed')==='true')[0]
  };
  if(cardTarget.river)return Object.fromEntries([...riverRanges].map(([key,{input}])=>[key,input.valueAsNumber]));
  if(cardTarget.lake||cardTarget.forest)return Object.fromEntries([...(cardTarget.lake?lakeRanges:forestRanges)].map(([key,{input}])=>[key,input.valueAsNumber]));
  const values={name:localName.value.trim(),type:localType.value};
  for(const [key,{input}] of localRanges)values[key]=input.valueAsNumber;
  if(values.limit===301)values.limit=0;
  return values;
 }
 function fillLocal(settings){
  const {source,town,forest,lake,river,road}=cardTarget;
  if(road){
   const base=source.roadSettings?.get(road)?.base??cardTarget.record;
   const values=settings??nwRoadDefaults(base);
   const choices=base.incline?[['ramp','Road ramp'],['footRamp','Foot ramp']]:
    [['custom','Custom width'],['lane','Lane · 3 m'],['street','Street · 6 m'],['avenue','Avenue · 10 m']];
   roadType.replaceChildren(...choices.map(([value,text])=>new Option(text,value)));
   roadWidth.input.min=Math.min(.5,base.width);roadWidth.input.max=Math.max(24,base.width);
   for(const [key,{input,display}] of roadRanges){input.value=values[key];display();}
   if(base.incline)roadType.value=values.type;
   else syncRoadSize();
   tones.hidden=values.type==='footRamp';
   chooseTone(values.surface);
   cardHint.textContent=base.incline?'Changes preview automatically. Ramps must meet grade limits. Foot ramps use the path surface.':'Changes preview automatically. Junctions, entrances and crossings stay connected.';
   return;
  }
  if(river){
   const values=settings??NW_RIVER_DEFAULTS;
   for(const [key,{input,display}] of riverRanges){input.value=values[key];display();}
   cardHint.textContent='Changes preview automatically. Outlets and tributaries stay connected. Bridges adjust to the banks.';
   return;
  }
  if(lake){
   const values=settings??NW_LAKE_DEFAULTS;
   for(const [key,{input,display}] of lakeRanges){input.value=values[key];display();}
   cardHint.textContent='Changes preview automatically. Water connections stay fixed. Bridges adjust to the new shore.';
   return;
  }
  if(forest){
   const base=source.forestSettings?.get(forest)?.base??source.wilderness.sources.find(s=>s.key===forest);
   const values=settings??nwForestDefaults(base);
   for(const [key,{input,display}] of forestRanges){input.value=values[key];display();}
   cardHint.textContent='Changes preview automatically. Tree mix affects only trees. Placement depends on available space.';
   return;
  }
  const {density,architecture}=source.recipe.regionPlan;
  localName.value=settings?.name??'';
  localName.placeholder='Settlement '+town;
  localType.value=settings?.type??'auto';
  localType.parentNode.hidden=!architecture;
  for(const [key,{input,display,wrap}] of localRanges){
   wrap.hidden=!architecture&&['commerce','wealth'].includes(key);
   input.value=key==='limit'?settings?.limit||301:settings?.[key]??(key==='density'?density[town]??density[0]:50);
   display();
  }
  cardHint.textContent=liveHint;
 }
 function openLocal(target){
  stopLive();clearPrevious();applyLocal.disabled=false;
  const {forest,lake,river,road}=target;
  const basin=lake&&inspection?.lakes.find(a=>a.lake===lake);
  if(road?!target.record:river?!candidate?.channels?.has(river):lake?!basin:forest?!candidate?.wilderness?.forestLayers.has(forest):
    !target.entity||!candidate?.ownership?.towns.has(target.entity)||!candidate.summary.buildings)return;
  hideMenu();
  const kind=road?'road':river?'river':lake?'lake':forest?'forest':'settlement';
  roadFields.hidden=!road;riverFields.hidden=!river;localFields.hidden=!!(forest||lake||river||road);forestFields.hidden=!forest;lakeFields.hidden=!lake;
  closeCard.setAttribute('aria-label','Close '+kind+' settings');
  if(road){
   const {record}=target;
   cardTarget={source:candidate,entity:road,road,record};
   cardTitle.textContent=target.label;
   const length=record.points.reduce((d,p,i,ps)=>i?d+Math.hypot(p.x-ps[i-1].x,p.y-ps[i-1].y):0,0);
   localSummary.textContent=Number(length.toFixed(1))+' m long · '+(record.incline?'Incline':'Level road');
   applyLocal.textContent='Apply road';
   applyLocal.dataset.hint='Checks this segment against its neighbors, crossings and entrances before applying the settings.';
   resetLocal.dataset.hint='Previews the original width, bends, road type and surface.';
   fillLocal(candidate.roadSettings?.get(road)?.values);
   enableLive();
   card.hidden=false;card.scrollTop=0;return;
  }
  if(river){
   cardTarget={source:candidate,entity:river,river};
   cardTitle.textContent=target.label;
   const {path}=candidate.channels.get(river);
   const end=path.at(-1);
   localSummary.textContent=Math.min(candidate.recipe.width/2-Math.abs(end.x),candidate.recipe.height/2-Math.abs(end.y))<1e-6?'Map edge outlet':'Tributary';
   applyLocal.textContent='Apply river';
   applyLocal.dataset.hint='Checks the new channel against water connections, road crossings and buildings before changing the map.';
   resetLocal.dataset.hint='Previews the original channel width, bends and banks.';
   fillLocal(candidate.riverSettings?.get(river));
   enableLive();
   card.hidden=false;card.scrollTop=0;return;
  }
  if(lake){
   cardTarget={source:candidate,entity:lake,lake};
   cardTitle.textContent=basin.label;
   localSummary.textContent=basin.polygons.reduce((n,p)=>n+p.outer.length,0)+' shoreline vertices';
   applyLocal.textContent='Apply shoreline';
   applyLocal.dataset.hint='Reshapes this lake after checking crossings, water connections and nearby buildings.';
   resetLocal.dataset.hint='Restores the settings from the last manual shoreline edit or the original lake.';
   fillLocal(candidate.lakeSettings?.get(lake)?.values);
   enableLive();
   card.hidden=false;card.scrollTop=0;return;
  }
  applyLocal.textContent='Regenerate '+kind;
  applyLocal.dataset.hint=forest?'Replants this forest inside its outline. Other forests retain their plants.':'Rebuilds this settlement with the displayed settings. Undo restores the previous layout.';
  resetLocal.dataset.hint=forest?'Previews the original forest settings inside the current outline.':'Restores the world defaults in this panel. The map stays unchanged until regeneration.';
  if(forest){
   cardTarget={source:candidate,forest};
   cardTitle.textContent='Forest '+([...candidate.wilderness.forestLayers.keys()].indexOf(forest)+1);
   const n=nwForestPreview(candidate).instances.filter(v=>v.sourceKey===forest).length;
   localSummary.textContent=n+' plants and rocks';
   fillLocal(candidate.forestSettings?.get(forest)?.values);
   enableLive();
   card.hidden=false;card.scrollTop=0;return;
  }
  const {entity,town}=target;
  cardTarget={source:candidate,entity,town,previewSeed:crypto.getRandomValues(new Uint32Array(1))[0]};
  cardTitle.textContent='Settlement '+town;
  const homes=candidate.summary.buildings.counts[town-1];
  const reserved=candidate.reserves?.get(entity)?.entities.filter(e=>e.kind==='building'&&e.payload.functionalClass==='access-required').length??0;
  const count=candidate.summary.buildings.totals[town-1];
  localSummary.textContent=homes+' of '+(homes+reserved)+' home sites occupied · '+count+' building'+(count===1?'':'s')+' including outbuildings';
  fillLocal(candidate.settlementSettings?.get(entity));
  enableLive();prepareStreets(cardTarget);
  card.hidden=false;card.scrollTop=0;
 }
 root.addEventListener('pointerdown',e=>{
  if((rebuilding&&rebuilding!=='live')||e.target.closest('#earth-progress')||card.hidden||card.contains(e.target)||e.target.closest('#studio-options'))return;
  if(e.target===canvas&&(closestControl(e)||edgeHit(e)))return;
  dismissCard();
 },true);
 root.addEventListener('keydown',e=>{
  if((!rebuilding||rebuilding==='live')&&!card.hidden&&e.key==='Escape'&&!dragPoint&&root.getElementById('studio-options')?.hidden!==false){
   e.preventDefault();e.stopImmediatePropagation();dismissCard();canvas.focus({preventScroll:true});
  }
 },true);
 const boundaryHistory=[];
 const menu=make(stage,'div','earth-settlement-menu');
 menu.style.cssText='position:absolute;z-index:6;max-width:min(280px,95%);background:#fffdf5;border:1px solid #9ea995;border-radius:10px;box-shadow:0 5px 18px #14291f38;padding:12px;display:grid;gap:8px';
 menu.hidden=true;
 const menuTitle=make(menu,'strong');
 const regenerate=button(menu,'earth-regenerate','Regenerate settlement',()=>regenerateHere(menuTarget),'primary');
 const menuHint=make(menu,'span');menuHint.style.fontSize='12px';
 let menuTarget=null,rebuilding=false;
 function hideMenu(){menu.hidden=true;menuTarget=null;}
 function remember(town,regenerated=false,forest=null,lake=null,river=null,road=null){
  boundaryHistory.push({source:candidate,town,regenerated,forest,lake,river,road});
  if(boundaryHistory.length>8){boundaryHistory.shift();historyTrimmed=true;}
  updateUndo();
 }
 function updateUndo(){
  undoBoundary.hidden=!boundaryHistory.length;
  const last=boundaryHistory.at(-1);
  undoBoundary.textContent=last?.road?'Undo road edit':last?.river?'Undo river edit':last?.regenerated?(last.forest?'Undo forest regeneration':'Undo regeneration'):'Undo outline';
 }
 function refreshTotals(){
  const {buildings:houses,parcels}=candidate.summary;
  if(!houses||!candidate.ownership)return;
  const buildings=houses.count+houses.wings;
  stats.textContent=candidate.ownership.towns.size+' settlements · '+parcels.count+' settlement parcels · '+parcels.rural+' rural · '+buildings+' buildings';
  for(const [id,n] of candidate.ownership.towns){
   const row=list.children[n-1],c=candidate.summary.regionPlan.centers[n-1];
   const pref=candidate.settlementSettings?.get(id);
   const custom=pref?.type&&pref.type!=='auto';
   const displayName=pref?.name||(custom?pref.type[0].toUpperCase()+pref.type.slice(1):c.role);
   if(row)row.textContent=n+' · '+displayName+' · '+(pref?.density??levels[n]??levels[0])+'% · '+
    houses.counts[n-1]+(houses.counts[n-1]===1?' home · ':' homes · ')+houses.totals[n-1]+' buildings including outbuildings';
  }
 }
 async function localPreview(job,request){
  const view=viewport();
  // Only reuse a close-up for its exact camera, mode and dimensions.
  if(view&&inspection?.source===request.source&&view.w===canvas.width&&view.h===canvas.height)
   request.view={...view,camera:{...inspection.camera}};
  const result=await runner.run(job,request,()=>job.run(nwLocalStudioSteps(request)));
  if(!job.current()||candidate!==request.source)throw Error('Superseded preview');
  nwRestoreStudioSurvey(result.city);
  return result;
 }
 async function regenerateHere(target){
  if(!target||rebuilding||dragPoint||target.source!==candidate)return;
  const {source,town,entity,forest,settings=source.settlementSettings?.get(entity)}=target;
  hideMenu();dismissCard();
  localLock(true);
  const job=progress.start(forest?'Regenerating forest':'Regenerating settlement',true);
  message.textContent=forest?'Regenerating forest…':'Rebuilding settlement '+town+'…';
  try{
   await job.step(5,forest?'Replanting forest':'Preparing the settlement');
   const seed=crypto.getRandomValues(new Uint32Array(1))[0];
   if(forest){
    const {city:next}=await localPreview(job,{kind:'forest',source,entity:forest,seed,settings});
    const count=next.wilderness.instances.filter(i=>i.sourceKey===forest).length;
    await job.step(92,'Drawing the forest',count+' trees and plants');
    localLock(false);remember(null,true,forest);
    candidate=next;inspection.source=next;
    paint();showForestStats();if(target.settings)openLocal(target);
    message.textContent='Forest regenerated · '+count+' plants and rocks. Use world keeps this layout.';
   }else{
    const result=await localPreview(job,{kind:'settlement',source,entity,seed,settings,preserve:!!target.settings});
    await job.step(96,'Drawing the settlement',result.homes+' homes');
    localLock(false);remember(town,true);
    candidate=result.city;
    if(focusedTown===town&&!outlineView){inspection.source=candidate;paint();}
    else{focusTown(town);}
    refreshTotals();
    if(target.settings)openLocal(target);
    showService();
    message.textContent=result.densityOnly?result.homes+' homes · Boundary unchanged.':(settings?.name||'Settlement '+town)+' · '+result.streets+' new street segment'+(result.streets===1?'':'s')+' · '+result.homes+' new lots and homes. Use world keeps this layout.';
   }
   job.finish(forest?'Forest ready':'Settlement ready');
  }catch(error){
   if(!job.current())return;
   progress.clear();
   if(target.settings&&source===candidate){openLocal(target);fillLocal(settings);cardHint.textContent=previewAdvice(error);}
   message.textContent=(forest?'Forest unchanged. ':'Settlement unchanged. ')+previewAdvice(error);
  }
  localLock(false);if(pendingImage)paint();canvas.focus({preventScroll:true});
 }
 canvas.addEventListener('contextmenu',e=>{
  if(!candidate||dragPoint||!inspection||rebuilding)return;
  const hit=previewHit(e),r=canvas.getBoundingClientRect();
  const x=(e.clientX-r.left)*canvas.width/r.width,y=(e.clientY-r.top)*canvas.height/r.height;
  const ctx=overlay.getContext('2d');
  if(hit?.road||hit?.lake||hit?.river){hideMenu();return;}
  const target=hit?.forest||hit?.town?hit:inspection.towns.find(t=>ctx.isPointInPath(t.path,x,y,'evenodd'));
  hideMenu();if(!target?.entity&&!target?.forest)return;
  e.preventDefault();e.stopPropagation();
  selectedVertex=insertHint=hovered=null;chosen=target;highlight();
  menuTarget={source:candidate,town:target.town,entity:target.entity,forest:target.forest};
  regenerate.textContent=target.forest?'Regenerate forest':'Regenerate settlement';
  menuHint.textContent=target.forest?'Replants this forest inside its outline. Other forests keep their trees.':
   'Rebuilds local streets, lots and buildings inside the outline. Regional connections stay in place.';
  menuTitle.textContent=target.label;menu.hidden=false;
  menu.style.left=Math.max(0,Math.min(e.clientX-r.left,r.width-menu.offsetWidth-5))+'px';
  menu.style.top=Math.max(0,Math.min(e.clientY-r.top,r.height-menu.offsetHeight-5))+'px';
  regenerate.focus({preventScroll:true});
 });
 root.addEventListener('pointerdown',e=>{if(!menu.hidden&&!menu.contains(e.target))hideMenu();},true);
 root.addEventListener('keydown',e=>{
  if(!menu.hidden&&e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();hideMenu();canvas.focus({preventScroll:true});}
 },true);
 const undoBoundary=button(bottom,'earth-undo-boundary','Undo outline',()=>{
  if(rebuilding||dragPoint||!candidate||candidate!==completed?.city||undoBoundary.disabled||!boundaryHistory.length)return;
  dismissCard(false);
  const last=boundaryHistory.pop();
  candidate=last.source;updateUndo();
  if(last.lake||last.river||last.road){
   if(inspection)inspection.source=candidate;
   chosen={lake:last.lake,river:last.river,road:last.road};survey.reset();paint();
   if(candidate.wilderness)showForestStats();
   message.textContent=last.road?'Previous road restored.':last.river?'Previous river restored.':'Previous shoreline restored.';return;
  }
  if(last.forest){
   if(inspection)inspection.source=candidate;
   chosen={forest:last.forest};paint();showForestStats();
   message.textContent='Previous forest restored.';return;
  }
  focusTown(last.town);
  refreshTotals();
  message.textContent='Previous settlement restored.';
 });
 undoBoundary.hidden=true;
 function showForestStats(){
  const w=candidate.summary.wild;
  wildResult.textContent=w.patches+' patches · '+w.instances+' trees, shrubs and rocks'+(w.merged?' · '+w.merged+' woodland joins':'');
 }
 function suspendBoundaries(){
  outlineView=null;undoBoundary.disabled=true;resume.hidden=true;clearInspection();
 }
 function resetBoundaries(){
  suspendBoundaries();boundaryHistory.length=0;historyTrimmed=false;updateUndo();
 }
 function editableOutline(){return !!(!live&&!proposal&&!rebuilding&&inspection&&chosen&&(chosen.lake||chosen.forest||chosen.entity&&chosen.town));}
 function controls(){
  if(!editableOutline())return [];
  const points=[];
  for(const polygon of chosen.polygons)for(const ring of [polygon.outer,...polygon.holes])
   for(const v of ring)points.push({...inspection.pos(v.x,v.y),v});
  return points;
 }
 function closestControl(e){
  const r=canvas.getBoundingClientRect();
  let best=e.pointerType==='touch'?16:11,hit=null;
  for(const p of controls()){
   const d=Math.hypot(e.clientX-r.left-p.x*r.width/canvas.width,e.clientY-r.top-p.y*r.height/canvas.height);
   if(d<=best){best=d;hit=p;}
  }
  return hit;
 }
 function edgeHit(e){
  if(!editableOutline()||dragPoint||closestControl(e))return null;
  const rect=canvas.getBoundingClientRect(),edges=[];
  for(const polygon of chosen.polygons)for(const ring of [polygon.outer,...polygon.holes])
   ring.forEach((a,i)=>edges.push({a,b:ring[(i+1)%ring.length],ring,index:i}));
  const point={x:(e.clientX-rect.left)*canvas.width/rect.width,y:(e.clientY-rect.top)*canvas.height/rect.height};
  const hit=nwVertexInsertionHit({edges},point,inspection.camera,canvas.width,canvas.height);
  if(!hit)return null;
  const {edge,fraction:t}=hit,{a,b}=edge;
  const vertex={x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t};
  return {...inspection.pos(vertex.x,vertex.y),edge,vertex};
 }
 function addControl(hit){
  const {ring,index}=hit.edge;
  const insert=r=>r===ring?[...r.slice(0,index+1),hit.vertex,...r.slice(index+1)]:r;
  canvas.focus({preventScroll:true});
  changeOutline(insert,'Vertex added');
 }
 function removeControl(){
  if(!selectedVertex||dragPoint||!editableOutline())return;
  const target=selectedVertex;
  const remove=ring=>{
   if(!ring.includes(target))return ring;
   if(ring.length<=3)throw Error('Keep at least three vertices on each outline.');
   return ring.filter(v=>v!==target);
  };
  canvas.focus({preventScroll:true});
  changeOutline(remove,'Vertex removed');
 }
 function dragShape(){
  const path=new Path2D();
  for(const polygon of chosen.polygons)for(const ring of [polygon.outer,...polygon.holes]){
   for(const v of ring){
    const p=v===dragPoint.v?dragPoint:inspection.pos(v.x,v.y);
    path.lineTo(p.x,p.y);
   }
   path.closePath();
  }
  return path;
 }
 let vertexFrame=null;
 function updatePoint(e){
  const r=canvas.getBoundingClientRect(),d=dragPoint;
  d.x=d.start.x+(e.clientX-d.clientX)*canvas.width/r.width;
  d.y=d.start.y+(e.clientY-d.clientY)*canvas.height/r.height;
 }
 function cancelPoint(){
  if(!dragPoint)return;
  const id=dragPoint.id;dragPoint=null;
  if(canvas.hasPointerCapture(id))canvas.releasePointerCapture(id);
  highlight();
 }
 canvas.addEventListener('pointerdown',e=>{
  suppressClick=false;
  if(e.button!==0||dragPoint||!e.isPrimary)return;
  const hit=closestControl(e);if(!hit)return;
  e.preventDefault();e.stopImmediatePropagation();
  canvas.focus({preventScroll:true});
  suppressClick=true;hovered=insertHint=null;selectedVertex=hit.v;
  dragPoint={...hit,start:hit,clientX:e.clientX,clientY:e.clientY,id:e.pointerId};
  canvas.setPointerCapture(e.pointerId);highlight();
 },true);
 canvas.addEventListener('pointermove',e=>{
  if(dragPoint?.id!==e.pointerId)return;
  e.stopImmediatePropagation();updatePoint(e);
  vertexFrame??=requestAnimationFrame(highlight);
 },true);
 canvas.addEventListener('pointerup',e=>{
  if(dragPoint?.id!==e.pointerId)return;
  e.stopImmediatePropagation();updatePoint(e);
  const d=dragPoint;dragPoint=null;
  if(Math.hypot(e.clientX-d.clientX,e.clientY-d.clientY)<2){highlight();return;}
  const move=ring=>ring.map(v=>v!==d.v?v:{x:v.x+(d.x-d.start.x)/inspection.zoom,y:v.y-(d.y-d.start.y)/inspection.zoom});
  changeOutline(move,'Vertex moved');
 },true);
 async function changeOutline(edit,description,settings){
  if((!editableOutline()&&!(settings&&(chosen?.river||chosen?.road)))||inspection?.source!==candidate)return;
  const {road,river,lake,forest,town,entity,polygons:rings}=chosen,source=candidate;
  const kind=road?'road':river?'river':lake?'lake-outline':forest?'forest-outline':'town-outline';
  const label=road?'road':river?'river':lake?'shoreline':forest?'forest outline':'settlement boundary';
  const job=progress.start('Checking '+label,true);
  localLock('outline');hideMenu();
  try{
   const polygons=settings?null:rings.map(p=>({outer:edit(p.outer),holes:p.holes.map(edit)}));
   await job.step(5,'Checking '+label);
   const {city:next}=await localPreview(job,{kind,source,entity:road||river||lake||forest||entity,polygons,settings});
   if(!job.current())return;
   // Publish the edit and its undo record together, only after validation.
   remember(town??null,false,forest,lake,river,road);
   candidate=next;inspection.source=next;selectedVertex=insertHint=hovered=null;
   localLock(false);
   if(road||lake||river){
    survey.reset();
    if(candidate.wilderness)showForestStats();
    message.textContent=description+' · Use world keeps this '+(road?'road':river?'channel':'shoreline')+'. Reroll world resets it.';
   }else if(forest){
    if(cardTarget?.source===source&&cardTarget.forest===forest){
     const pending=readLocal();
     openLocal(cardTarget);fillLocal(pending);
    }
    message.textContent=description+' · Right-click to regenerate the forest. Use world keeps this outline.';
   }else{
    if(cardTarget?.source===source&&cardTarget.entity===entity){
     const pending=readLocal();
     openLocal(cardTarget);fillLocal(pending);
    }
    refreshTotals();
    const {joined,left}=next.transfers;
    const growth=next.expansion;
    const note=growth?.gained>=.000001?' · '+(growth.reason||'New streets +'+growth.streets+' · New homes +'+growth.homes):'';
    message.textContent=description+' · Buildings · '+joined+' joined · '+left+' left'+note;
   }
   const pending=lake&&cardTarget?.lake===lake?settings??readLocal():null;
   const showRoad=road&&cardTarget?.road===road;
   const showRiver=river&&cardTarget?.river===river;
   paint();
   if(showRoad&&chosen?.road===road)openLocal(chosen);
   if(showRiver&&chosen?.river===river)openLocal(chosen);
   if(pending){
    const old=source.lakeSettings?.get(lake)?.values??NW_LAKE_DEFAULTS;
    openLocal({lake});
    if(!settings)fillLocal(Object.fromEntries(Object.keys(old).map(k=>[k,pending[k]===old[k]?NW_LAKE_DEFAULTS[k]:pending[k]])));
   }
   job.finish(description);
  }catch(error){
   if(!job.current())return;
   progress.clear();localLock(false);
   if(settings)cardHint.textContent=previewAdvice(error);
   message.textContent=(road?'Road unchanged. ':river?'River unchanged. ':'Outline unchanged. ')+previewAdvice(error);
   if(pendingImage)paint();else highlight();
  }
 }
 for(const type of ['lostpointercapture','pointercancel'])canvas.addEventListener(type,e=>{
  if(dragPoint?.id===e.pointerId)cancelPoint();
 });
 canvas.addEventListener('wheel',e=>{if(dragPoint){e.preventDefault();e.stopImmediatePropagation();}},{capture:true,passive:false});
 root.host.closest('dialog').addEventListener('keydown',e=>{
  if(dragPoint&&e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();selectedVertex=null;cancelPoint();return;}
  if(!selectedVertex||dragPoint||root.activeElement!==canvas||e.repeat)return;
  if(e.key==='Delete'||e.key==='Escape'){
   e.preventDefault();e.stopImmediatePropagation();
   if(e.key==='Delete')removeControl();
   else{selectedVertex=null;highlight();}
  }
 },true);
 canvas.addEventListener('click',e=>{if(suppressClick){suppressClick=false;e.stopImmediatePropagation();}},true);
 function highlight(){
  if(vertexFrame!==null){cancelAnimationFrame(vertexFrame);vertexFrame=null;}
  const ctx=overlay.getContext('2d');
  ctx.clearRect(0,0,overlay.width,overlay.height);
  removeVertex.hidden=!selectedVertex||!!dragPoint;
  const active=hovered||chosen;
  badge.hidden=!active;canvas.style.cursor=hovered?'pointer':'grab';
  if(!active){badge.textContent='';return;}
  const points=controls();
  let label=(proposal?(proposal.visible?'Proposed · ':'Current · '):active===chosen?'Selected · ':'')+active.label;
  if(!proposal&&active===chosen&&(active.entity||active.forest)){
   if(active.town||active.forest||active.lake)label+=' · '+points.length+' vertices'+
    (selectedVertex?' · Remove vertex or press Delete':' · Click edge to add · Drag vertex'+(active.lake?'':' · Right-click to regenerate'));
   else if(!active.river&&!active.road)label+=' · Use world to edit';
  }
  if(badge.textContent!==label)badge.textContent=label;
  for(const item of [chosen,hovered===chosen?null:hovered]){
   if(!item)continue;
   const path=dragPoint&&item===chosen?dragShape():item.path;
   if(item.road){
    ctx.save();ctx.lineCap=ctx.lineJoin='round';
    ctx.lineWidth=item.stroke+5;ctx.strokeStyle=item===chosen?'#006657':'#ae4707';ctx.stroke(path);
    ctx.globalCompositeOperation='destination-out';ctx.lineWidth=item.stroke;ctx.stroke(path);
    ctx.restore();continue;
   }
   ctx.lineJoin='round';ctx.lineWidth=8;ctx.strokeStyle='#fffdf1';ctx.stroke(path);
   ctx.lineWidth=4;ctx.strokeStyle=item===chosen?'#006657':'#ae4707';ctx.stroke(path);
   ctx.fillStyle=item===chosen?'#0d9f861c':'#ffbf401c';ctx.fill(path,'evenodd');
  }
  for(const control of points){
   const held=dragPoint?.v===control.v,p=held?dragPoint:control;
   ctx.beginPath();ctx.arc(p.x,p.y,held?14:10,0,2*Math.PI);
   ctx.fillStyle=held||control.v===selectedVertex?'#ffc34f':'#fffdf1';ctx.fill();
   ctx.lineWidth=4;ctx.strokeStyle='#00584a';ctx.stroke();
  }
  if(insertHint&&!dragPoint){
   const {x,y}=insertHint;
   ctx.beginPath();ctx.arc(x,y,17,0,2*Math.PI);ctx.fillStyle='#00584a';ctx.fill();
   ctx.strokeStyle='#fffdf1';ctx.lineWidth=3;ctx.stroke();
   ctx.beginPath();ctx.moveTo(x-8,y);ctx.lineTo(x+8,y);ctx.moveTo(x,y-8);ctx.lineTo(x,y+8);ctx.stroke();
   canvas.style.cursor='pointer';
  }
  if(dragPoint)canvas.style.cursor='grabbing';
 }
 function clearInspection(keepCard=false){
  if(!keepCard)dismissCard(false);
  hideMenu();cancelPoint();
  inspection=chosen=hovered=selectedVertex=insertHint=null;highlight();
 }
 function focusTown(town){
  focusedTown=Number(town)||0;
  outlineView=null;clearInspection();cameraTools.reset();showService();paint();
 }
 function previewHit(e){
  if(rebuilding||!candidate||inspection?.source!==candidate)return null;
  const r=canvas.getBoundingClientRect(),x=(e.clientX-r.left)*canvas.width/r.width,y=(e.clientY-r.top)*canvas.height/r.height;
  const ctx=overlay.getContext('2d'),{towns,buildings,signs}=inspection;
  for(const t of towns)if(t.radius&&Math.hypot(x-t.x,y-t.y)<=t.radius+4)return t;
  const sign=signs.find(s=>Math.abs(x-s.x)<=s.w/2&&Math.abs(y-s.y)<=13);
  if(sign)return buildings.find(b=>b.entity===sign.id);
  let near=null,best=Infinity;
  ctx.lineWidth=10;
  for(const b of buildings){
   if(x<b.left-5||x>b.right+5||y<b.top-5||y>b.bottom+5)continue;
   if(ctx.isPointInPath(b.path,x,y,'evenodd'))return b;
   const d=Math.hypot(x-b.x,y-b.y);
   if(d<best&&ctx.isPointInStroke(b.path,x,y)){near=b;best=d;}
  }
  for(const road of inspection.roads){
   const pad=road.stroke/2+4;
   if(x<road.left-pad||x>road.right+pad||y<road.top-pad||y>road.bottom+pad)continue;
   ctx.lineWidth=Math.max(10,road.stroke);
   if(ctx.isPointInStroke(road.path,x,y))return road;
  }
  ctx.lineWidth=14;
  const river=inspection.rivers.find(a=>ctx.isPointInPath(a.path,x,y,'evenodd'));
  if(river)return river;
  const lake=inspection.lakes.find(l=>ctx.isPointInPath(l.path,x,y,'evenodd'))||
   inspection.lakes.find(l=>ctx.isPointInStroke(l.path,x,y));
  if(lake)return lake;
  const bank=inspection.rivers.find(a=>ctx.isPointInStroke(a.path,x,y));
  if(bank)return bank;
  const forest=inspection.forests.find(f=>ctx.isPointInPath(f.path,x,y,'evenodd'))||
   inspection.forests.find(f=>ctx.isPointInStroke(f.path,x,y));
  if(forest)return forest;
  ctx.lineWidth=28;
  return towns.find(t=>ctx.isPointInStroke(t.path,x,y))||near||towns.find(t=>ctx.isPointInPath(t.path,x,y,'evenodd'))||null;
 }
 function hover(item){if(item!==hovered){hovered=item;highlight();}}
 canvas.addEventListener('pointermove',e=>{
  const edge=e.buttons?null:edgeHit(e);
  if(edge||insertHint){insertHint=edge;hovered=null;highlight();if(edge)return;}
  if(!e.buttons&&closestControl(e)){hover(null);canvas.style.cursor='grab';return;}
  hover(e.buttons?null:previewHit(e));
  canvas.style.cursor=hovered?'pointer':'grab';
 });
 canvas.addEventListener('pointerleave',()=>{if(insertHint||hovered){insertHint=hovered=null;highlight();}});
 canvas.addEventListener('click',e=>{
  if(rebuilding||e.button!==0||!inspection)return;
  const edge=edgeHit(e);
  if(edge){addControl(edge);return;}
  selectedVertex=insertHint=null;
  const hit=previewHit(e);
  const key=hit?.road||hit?.river||hit?.lake||hit?.forest;
  if(key&&(outlineView?.key!==key||inspection.wide)){
   const points=hit.road?hit.record.points:hit.polygons.flatMap(p=>p.outer),xs=points.map(p=>p.x),ys=points.map(p=>p.y);
   const minX=Math.min(...xs),minY=Math.min(...ys),maxX=Math.max(...xs),maxY=Math.max(...ys);
   const pad=Math.max(hit.road?Math.max(15,hit.record.width*3):6,.16*Math.max(maxX-minX,maxY-minY));
   outlineView={key,minX:minX-pad,minY:minY-pad,maxX:maxX+pad,maxY:maxY+pad};
   chosen=hit;cameraTools.reset();paint();openLocal(hit);return;
  }
  if(hit?.town&&canFocusTown&&(outlineView||inspection.wide||focusedTown!==hit.town)){
   focusTown(hit.town);openLocal(hit);return;
  }
  chosen=hit;hovered=null;highlight();if(hit?.town||hit?.forest||hit?.lake||hit?.river||hit?.road)openLocal(hit);
 });
 const homeTools=make(region,'div','earth-building-tools');
 const character=check(homeTools,'earth-character','Local architecture and civic landmarks',true);
 character.onchange=()=>previewPlan();
 let town='auto',savedProfile=null;
 const townMode=select(homeTools,'earth-town-mode','Settlement profile',[
  ['auto','Automatic'],['living','Living civilization']
 ]);
 const profile=make(homeTools,'p','earth-town-profile','','hint');
 function setTown(value){
  town=value;
  if(!value&&!townMode.querySelector('[value=original]'))townMode.add(new Option('Original World recipe','original'));
  townMode.value=!value?'original':value==='living'||value==='auto'?value:'copy';
  profile.textContent=value==='living'?'Living civilization · Historic centers and roadside growth':value==='auto'?'Automatic settlements':value?'Saved profile · '+value.name:'Original World recipe';
 }
 setTown(town);
 townMode.onchange=()=>{
  setTown(townMode.value==='copy'?savedProfile:townMode.value==='original'?null:townMode.value);
  if(town==='living')kingdom.checked=character.checked=true;
  previewPlan();
 };
 const signPreview=check(homeTools,'earth-signs','Preview trade signs when inspecting',false);
 signPreview.onchange=()=>paint();
 const properties=nwArchitecturePanel(homeTools,make,button,select,'earth',()=>previewPlan(220));
 properties.load(propertyDefaults);

 const result=make(region,'p','earth-region-result');
 result.setAttribute('role','status');
 const roadInfo=make(region,'p','earth-road-info','','hint');

 // A generated snapshot cannot represent manual geometry or local rerolls.
 // Never silently swap it in over an edited world. Declining the change
 // restores the controls without interrupting any in-progress local edit.
 function previewVegetation(delay=0){
  if(hasLocalWork()){
   if(!allowReplacement()){
    const prior=completed.recipe;
    wildOn.checked=!!prior.wild;
    wildSeed.value=prior.wild?.seed??42;
    cover(prior.wild?.cover??75);
    for(const c of woodsControls)c.set(prior.adjustments?.[c.key]??0);
    return;
   }
   streetDraft=null;
  }
  previewPlan(delay);
 }
 const wildOn=check(vegetation,'earth-wild','Wilderness',true);
 const wildBox=make(vegetation,'div','earth-wild-tools');
 function wildSlider(key,title){
  const label=make(wildBox,'label',null,title+' '),out=make(label,'output');
  const input=make(label,'input','earth-'+key);
  input.type='range';input.min=0;input.max=100;
  input.oninput=()=>{out.textContent=input.value+'%';previewVegetation(220);};
  return value=>{if(value!==undefined){input.value=value;out.textContent=value+'%';}return input.valueAsNumber;};
 }
 const cover=wildSlider('cover','Wild cover');
 wildOn.onchange=()=>previewVegetation();
 const wildResult=make(wildBox,'p','earth-wild-result');
 // Older presets may carry terrain grading and per-grove overrides.
 // Preserve their validated recipe data without exposing editing controls.
 let presetSculpt=null;
 // Signed preferences are relative to the original seed's layout.
 const tuning=[],woodsControls=[];
 function group(parent,id,title,rows,physical=false){
  const box=make(parent,'details','earth-tune-'+id);
  const summary=make(box,'summary',null,title);
  summary.style.cssText='cursor:pointer;font-weight:bold;padding:8px 0';
  const redraw=()=>{
   if(id==='woods')return previewVegetation(320);
   streetDraft=null;
   if(physical)update(320);else previewPlan(320);
  };
  const controls=rows.map(([key,name,low,high])=>{
   const label=make(box,'label',null,name+' ');
   const out=make(label,'output');
   const input=make(label,'input','earth-tune-'+key);
   input.type='range';input.min=-100;input.max=100;input.step=5;
   input.setAttribute('aria-label',name);
   const ends=make(label,'span',null,'','hint');
   ends.style.cssText='display:flex;justify-content:space-between';
   make(ends,'span',null,low);make(ends,'span',null,high);
   function set(value){
    input.value=value;
    out.textContent=value===0?'Default':(value>0?'+':'')+value;
    input.setAttribute('aria-valuetext',value===0?'Default':Math.abs(value)+' toward '+(value>0?high:low));
   }
   input.oninput=()=>{set(input.valueAsNumber);redraw();};
   set(0);
   return {key,input,set};
  });
  tuning.push(...controls);
  if(id==='woods')woodsControls.push(...controls);
  button(box,'earth-default-'+id,'Reset '+title.toLowerCase(),()=>{
   if(!allowReplacement())return;
   for(const c of controls)c.set(0);
   redraw();
  });
  return box;
 }
 function adjustments(){
  return Object.fromEntries(tuning.filter(c=>c.input.valueAsNumber).map(c=>[c.key,c.input.valueAsNumber]));
 }
 const ridges=group(landPanel,'relief','Mountain profile',[
  ['peaks','Peak frequency','Fewer','More'],['height','Elevation steps','Lower','Higher'],
  ['steepness','Slopes','Gentler','Steeper'],['cluster','Peak clustering','Spread out','Grouped']
 ],true);
 const streams=group(wet,'rivers','River paths',[
  ['length','Preferred reach','Short','Long'],['winding','Winding','Straighter','More bends'],
  ['branching','Branching','Separate outlets','Join streams']
 ],true);
 const basins=group(wet,'lakes','Lake placement',[
  ['lakeSize','Lake size','Small','Large'],['lakePosition','Location bias','Center','Edges']
 ],true);
 group(wildBox,'woods','Forest structure',[
  ['treeDensity','Tree density','Sparse','Dense'],['groveSize','Grove size','Small','Large'],
  ['joining','Grove clustering','Separate','Merge nearby']
 ]);
 const towns=group(region,'sites','Settlement pattern',[
  ['spacing','Preferred spacing','Closer','Farther apart'],['sizes','Reserve sizes','More large sites','More small sites']
 ]);
 region.insertBefore(towns,kingdom.parentNode);
 const network=group(region,'roads','Regional roads',[
  ['links','Extra routes','Essential only','More shortcuts'],['crossings','Bridges and ramps','Avoid','Favor direct routes']
 ]);
 region.insertBefore(network,kingdom.parentNode.nextSibling);
 const list=make(region,'div','earth-centers');
 list.style.cssText='font-size:13px;line-height:1.6;max-height:26vh;overflow:auto';
 places.oninput=()=>previewPlan(210);
 // Locks control future rolls. Keep them separate from draft identity,
 // including when history or an in-flight worker returns an older recipe.
 function withLocks(recipe){
  const next={...recipe,locked:lock.checked};
  for(const [key,input] of [['water',waterLock],['regionPlan',fixed],['founding',lockTown]]){
   if(recipe[key])next[key]=Object.freeze({...recipe[key],locked:input.checked});
  }
  return Object.freeze(next);
 }
 function syncLocks({target:changed}){
  if(changed===characterLock){
   characterSeed.disabled=characterLock.checked;
   if(completed?.recipe.settlementCharacter){
    const c=completed.recipe.settlementCharacter;
    completed.recipe={...completed.recipe,settlementCharacter:{...c,locked:characterLock.checked}};
   }
   syncRolls();return;
  }
  if(changed===lock){
   seed.disabled=lock.checked;
  }else if(changed===waterLock){
   waterSeed.disabled=waterLock.checked;
  }else if(changed===fixed)regionSeed.disabled=fixed.checked;
  else seedTown.disabled=lockTown.checked;
  syncRolls();
  world.description.textContent=size.value;
  water.description.textContent=waters.value==='none'?'Off':density.selectedOptions[0].textContent+(waterLock.checked?' 🔒':'');
  if(completed){
   // During replacement, unrelated fields still belong to the last
   // completed world. Cancel must restore its other lock settings.
   const prior=completed.recipe;
   const key=changed===waterLock?'water':changed===fixed?'regionPlan':'founding';
   if(changed===lock)completed.recipe={...prior,locked:lock.checked};
   else if(prior[key])completed.recipe={...prior,[key]:{...prior[key],locked:changed.checked}};
  }
 }
 lock.onchange=waterLock.onchange=fixed.onchange=lockTown.onchange=characterLock.onchange=syncLocks;
 // The same check guards clicks and lock changes, including the debounce
 // interval before the next preview. Never roll through a rejected field.
 function syncRolls(){
  let valid=true;
  try{
   const terrain=read();
   if(site)settledRecipe();
   else if(regional||pending?.regionPlan)regionRecipe(terrain);
  }catch{
   // Invalid input can be corrected before the debounce timer fires.
   valid=false;rejected=true;
  }
  generate.disabled=!valid;
  roll.disabled=!valid||lock.checked||shape.value==='flat';
  waterRoll.disabled=!valid||waterLock.checked||waters.value==='none';
  reroll.disabled=!valid||!site||lockTown.checked;
  shuffle.disabled=!valid||!regional||!base||fixed.checked;
  streetRoll.disabled=parcelRoll.disabled=buildingRoll.disabled=wildRoll.disabled=!valid||!regional||!base;
  characterLock.disabled=!characterSeed.value&&!characterLock.checked;
  characterRoll.disabled=buildingRoll.disabled||characterLock.checked;
  return valid;
 }
 function characterValue(plan){
  if(!plan?.architecture||!characterSeed.value&&!characterSeed.validity.badInput)return;
  return readSeed(characterSeed,'Settlement Character');
 }
 function portable(recipe){
  const base=nwLayerPreset(withLocks(nwTunedPreset(recipe,adjustments())),enabledWater());
  return nwCharacterPreset(base,characterValue(recipe.regionPlan),characterLock.checked);
 }
 function regionRecipe(terrain=draft){
  const streets=level()>=3;
  const populate=level()===5;
  const designs=populate?properties.read():{};
  characterValue(designs);
  const custom=level()>=4&&(levels[0]!==100||Object.keys(levels).length>1);
  const stage=designs.architecture?25:populate?24:custom?23:streets?(level()>=4?22:21):level()>=2?20:19;
  const physical=nwRegionRecipe({...terrain,...(kingdom.checked&&level()>=2?{formatVersion:stage===25&&character.checked?27:26,stage}:{formatVersion:stage}),baseVersion:terrain.formatVersion,regionPlan:{
   ...designs,...(town&&stage===25?{town}:{}),...(populate?{buildingSeed:buildingSeed.valueAsNumber}:{}),
   ...(custom||populate?{density:levels}:{}),
   ...(level()>=4?{parcelSeed:parcelSeed.valueAsNumber}:{}),
   ...(streets?{streetSeed:streetSeed.valueAsNumber}:{}),
   count:places.value===''&&!places.validity.badInput?0:places.checkValidity()?places.valueAsNumber:NaN,
   seed:regionSeed.valueAsNumber,locked:fixed.checked,pin}});
  // Preset v28 requires this retired numeric field. Older values have no effect.
  const prior=wildOn.checked?nwRegionRecipe({...physical,formatVersion:28,wildBase:physical.formatVersion,
   wild:{seed:readSeed(wildSeed,'Countryside'),cover:cover(),farms:0}}):physical;
  if(!presetSculpt)return prior;
  const groves=wildOn.checked?presetSculpt.groves:{};
  if(!wildOn.checked&&!presetSculpt.area&&!presetSculpt.height)return prior;
  return nwRegionRecipe({...prior,formatVersion:29,sculptBase:prior.formatVersion,sculpt:{...presetSculpt,groves}});
 }
 function beginPlan(point,job,restore){
  if(!candidate||regional||site)return;
  if(!level())build.value='1';
  focusedTown=0;pin=point;base=candidate;regional=true;
  original=[stats.textContent,legend.textContent,message.textContent];
  panelMode(true);previewPlan(0,job,restore);
 }
 function previewPlan(delay=0,parent=null,restore=null){
  if(!base||!canRebuild(restore))return;
  supersedeLocal();
  const job=restore?null:parent??progress.start('Updating the world');
  clearTimeout(timer);const ticket=++epoch;
  suspendBoundaries();candidate=null;save.disabled=use.disabled=true;regionSeed.disabled=fixed.checked;release.hidden=!pin;
  syncRolls();
  const building=level()>=2,streets=level()>=3;
  syncSections();
  townMode.disabled=!properties.read().architecture;
  wildFields.hidden=wildBox.hidden=!wildOn.checked;wildResult.textContent='';
  character.disabled=!kingdom.checked||!properties.read().architecture;
  network.hidden=!building;
  tuning.find(c=>c.key==='links').input.disabled=!kingdom.checked;
  kingdom.disabled=!building;streetTools.hidden=!streets;
  buildingTools.hidden=homeTools.hidden=level()<5;
  characterTools.hidden=level()<5||!properties.read().architecture;
  parcelTools.hidden=level()<4;
  civicReport.hidden=true;service.textContent='';canFocusTown=streets;

  canvas.setAttribute('aria-label',streets?'Districts and local streets':building?'Regional road network':'Proposed settlement reserves and links');
  roadInfo.textContent=building?'Tracing roads and checking crossings…':'Solid lines follow clear ground. Dashed links need investigation. Applying creates editable settlement reserves only.';
  message.textContent=completed?'Showing the previous preview until the new world is ready.':'Generating the world…';
  stats.textContent=legend.textContent=result.textContent='';
  list.replaceChildren();
  timer=setTimeout(async()=>{
   if(ticket!==epoch)return;
   try{
    const p=regionRecipe();
    // Discard the cached street draft whenever terrain or water changes.
    restore??=recover(p);
    if(restore){base=restore.base;candidate=restore.city;}
    else{
     const tune={...adjustments()},streets=streetDraft??={token:++streetVersion},source=base;
     if(!completed&&overviewFrame?.scene===source)paintPending(source);
     const value=characterValue(p.regionPlan);
     if(value!==undefined)tune.characterSeed=value;
     const next=await runner.run(job,{kind:'regional',source,token:streets.token,recipe:p,tune},
      ()=>job.run(nwRegionalSteps(source,p,streets,tune)));
     await job.step(97,'Drawing the world',next.summary.regionPlan.centers.length+' sites');
     if(ticket!==epoch||!job.current())return;
     candidate=next;
    }
    const wild=candidate.summary.wild;
    if(wild)wildResult.textContent=wild.patches+' patches · '+wild.instances+' trees, shrubs and rocks'+
     (wild.merged?' · '+wild.merged+' woodland joins':'')+
     (wild.patches<wild.available?' · Reduced to fit map capacity':'');
    const {centers,links,reason,requested,spacing}=candidate.summary.regionPlan;
    const gaps=links.filter(l=>l.kind==='unresolved').length;
    const siteLabel=candidate.summary.buildings?' settlements':' planned regions';
    stats.textContent=centers.length+' of '+requested+siteLabel+' · '+spacing+' m survey';
    result.textContent=centers.length+siteLabel+' · '+(links.length-gaps)+' level links · '+gaps+' unresolved';
    legend.textContent='Land '+p.seed+(p.water?' · Water '+p.water.seed:'')+' · Plan '+p.regionPlan.seed;
    for(const c of centers)make(list,'div',null,c.id+' · '+c.role+(c.pinned?' (pinned)':'')+' · '+Math.round(Math.max(...c.outer.map(q=>q.x))-Math.min(...c.outer.map(q=>q.x)))+' m wide · '+c.height+' m elevation');
    message.textContent=reason||'Reserved on clear ground. Save the preset to retain the proposed connections.';
    if(building){
     const h=candidate.summary.highways;
     result.textContent=h.connected+' of '+centers.length+' linked to center 1 · '+h.roads+' roads · '+(h.length/1000).toFixed(2)+' km';
     roadInfo.textContent=h.bridges+' bridges · '+h.ramps+' ramps · '+h.switchbacks+' switchbacks · '+h.maxGrade.toFixed(1)+'% steepest grade. Gold marks bridges, purple marks ramps.';
     message.textContent=[reason,h.reason,h.disconnected.length?'Outside the main network — '+h.disconnected.join(', '):
      centers.length===1?'One settlement. No regional connection needed.':'All centers connected. Roads and reserves are editable.'].filter(Boolean).join(' ');
    }
    if(building&&(p.wildBase??p.sculptBase??p.formatVersion)>=26){
     const h=candidate.summary.highways;
     result.textContent+=' · '+h.components+(h.components===1?' network':' networks')+' · '+h.additional+(h.additional===1?' extra link':' extra links');
     if(h.approaches)result.textContent+=' · '+h.approaches+' narrow hamlet approaches';
     for(const c of centers){
      list.children[c.id-1].textContent+=' · '+(c.identity??c.purpose)+(c.hub?'':' · served by '+c.servedBy+' ('+c.distance+' m by road)');
     }
    }
    if(streets){
     const d=candidate.summary.local;
     if(focusedTown>centers.length)focusedTown=0;
     showService();
     roadInfo.textContent='Brown streets · Teal highways · Gold bridges · Purple ramps. Select a settlement on the map.';
     if((p.wildBase??p.sculptBase??p.formatVersion)>=26){
      roadInfo.textContent+=' Gold ring marks the capital. Brown markers are hubs. Red markers lie outside the network of center 1.';
     }
     if(d.scale>1)message.textContent+=' Street spacing increased to fit this map.';
     if(d.missing.length)message.textContent+=' No local street fit at '+d.missing.join(', ')+'.';
     if(centers.length===1&&d.streets&&!reason)message.textContent='Local streets only. No regional connection needed.';
     if(candidate.summary.parcels){
      const {count,available,counts,eligible=counts}=candidate.summary.parcels;
      const capacity=eligible.reduce((n,v)=>n+v,0);
      stats.textContent+=' · '+count+(candidate.summary.buildings?' settlement parcels · '+candidate.summary.parcels.rural+' rural':' parcels');
      for(const [i,item] of [...list.children].entries())item.textContent+=' · '+counts[i]+' lots · '+(candidate.characterProfiles?.get(i+1)?.density??levels[i+1]??levels[0])+'%';
      const houses=candidate.summary.buildings;
      if(houses){
       stats.textContent+=' · '+(houses.count+(houses.wings??0))+' buildings';
       if(houses.families&&!candidate.summary.distributed){
        if(houses.simplified)message.textContent+=' Some designs were simplified to preserve occupancy.';
       }
       for(const [i,item] of [...list.children].entries())item.textContent+=' · '+houses.counts[i]+(houses.counts[i]===1?' home · ':' homes · ')+houses.totals[i]+' buildings including outbuildings';
       if(houses.count<houses.available)message.textContent+=' Editor capacity allows '+houses.count+' of '+houses.available+' buildings.';
      }
      const report=candidate.summary.towns;
      if(report&&!candidate.summary.distributed){
       const high=report.upper,placed=high.counts?.reduce((a,b)=>a+b,0)??0;
       if(report.infill.reason)message.textContent+=' Regional property fit retained. '+report.infill.reason;
       for(const r of report.fallback)list.children[r.center-1].textContent+=' · Regional layout used. '+r.reason;
       for(const r of report.cores)if(r.requested!==r.target)list.children[r.center-1].textContent+=' · Initial core fit '+r.target+' of '+r.requested;
       if(high.request)message.textContent+=' Upper homes '+placed+' of '+(high.request.terrace+high.request.summit)+'. '+(high.reason??'');
      }
      if(!available)message.textContent+=' No clear frontage fits this layout.';
      else if(capacity<available)message.textContent+=' Editor capacity allows '+capacity+' of '+available+' lots.';
      if(houses&&candidate.summary.distributed){
       const occupied=houses.counts.reduce((sum,n)=>sum+n,0);
       message.textContent+=' Density selects '+occupied+' of '+capacity+' home sites.';
      }else if(!houses&&count<capacity)message.textContent+=' Density selects '+count+' of '+capacity+' eligible lots.';
     }
    }
    if(!candidate.summary.buildings)message.textContent+=' Unbuilt sites are saved as regions. Enable buildings to create settlements.';
    if(!restore){
     drawing=job;
     try{await runner.overview(job,candidate,viewport());}
     finally{if(drawing===job)drawing=null;}
     if(ticket!==epoch||!job.current())return;
    }
    finish(job,restore);
   }catch(e){if(ticket!==epoch)return;candidate=null;roadInfo.textContent='';fail(e);}
  },delay);
 }
 // Display controls are session state. Snapshot the controls together
 // when starting a draft or loading a preset, before any preview work.
 let openingNature=[];
 function natureInputs(){
  return ['verge','coverage','decoration-density'].map(k=>root.getElementById('earth-'+k)).filter(Boolean);
 }
 let opened,initialRecipe=null,pendingOpening=null;
 // One decision covers an entire debounced replacement, including any
 // downstream planning job. Keep the last preview intact until success.
 let historyTrimmed=false,replacementApproved=false;
 function hasLocalWork(){
  return !!(historyTrimmed||boundaryHistory.length||proposal||dragPoint||rebuilding);
 }
 function allowReplacement(){
  if(replacementApproved||!hasLocalWork())return true;
  replacementApproved=globalThis.confirm('Replace this draft? This discards local edits and their Undo history. Save preset keeps only generation settings and seeds. To keep your edits, cancel and choose Use world, then Save map.');
  return replacementApproved;
 }
 // Intercept global controls before linked fields, labels or a preview
 // change. A declined drag must not ask again for each input event.
 const controlValues=new Map();
 function rememberControls(){
  controlValues.clear();
  for(const container of [side,panel])for(const field of container.querySelectorAll('input,select')){
   if(field.type!=='file')controlValues.set(field,field.type==='checkbox'?field.checked:field.value);
  }
 }
 let declinedRange=null;
 function protectControl(event){
  const field=event.target;
  if(!field['on'+event.type]||!controlValues.has(field)||field.onchange===syncLocks||
   field===signPreview||field===overview||field.id==='earth-arch-district'||natureInputs().includes(field))return;
  if(field!==declinedRange&&allowReplacement())return;
  event.stopImmediatePropagation();
  if(field.type==='range')declinedRange=field;
  if(field.type==='checkbox')field.checked=controlValues.get(field);
  else field.value=controlValues.get(field);
 }
 for(const container of [side,panel]){
  container.addEventListener('input',protectControl,true);
  container.addEventListener('change',protectControl,true);
  container.addEventListener('change',e=>{if(e.target.id==='earth-arch-district')rememberControls();});
  container.addEventListener('pointerdown',()=>{declinedRange=null;},true);
  container.addEventListener('keydown',e=>{if(!e.repeat)declinedRange=null;},true);
  container.addEventListener('change',()=>{declinedRange=null;},true);
 }
 // Also cover programmatic changes, including architecture imports.
 function canRebuild(restore){
  if(restore||allowReplacement())return true;
  if(completed)load(completed.recipe,completed);
  return false;
 }
 const resume=button(bottom,'earth-resume','Restore last preview',()=>{
  if(rejected&&completed)load(completed.recipe,completed);
 });
 resume.hidden=true;
 resume.title='Return to the last valid preview with its local edits and Undo history.';
 button(bottom,'earth-reset','Reset draft',()=>{
  if(!opened||!allowReplacement())return;
  for(const [input,value] of openingNature)if(input.value!==value){
   input.value=value;input.oninput();
  }
  load(opened);
 });
 function currentRecipe(){
  return candidate?portable(candidate.recipe):opened;
 }
 const save=savePreset(bottom,'earth-save',currentRecipe);
 const use=button(bottom,'earth-use','Use world',()=>{
  if(!candidate)return;
  try{
   const ready=nwCommitForests(candidate);
   if(!accept(ready.bytes,JSON.stringify(currentRecipe()),inspection?.source===candidate?chosen?.entity:null))
    message.textContent='The open map changed. Reopen Generation Studio.';
  }catch(error){message.textContent='Forest changes could not be applied. '+error.message;}
 },'primary');
 function syncSections(){
  noNature.hidden=noTowns.hidden=regional;
  planTools.hidden=vegetation.hidden=places.parentNode.hidden=region.hidden=!regional;
  nature.description.textContent=regional?(wildOn.checked?'Cover '+cover()+'%':'Off'):'Needs planned regions';
  civilization.description.textContent=level()===5?townMode.selectedOptions[0].textContent:'Regions and roads';
 }
 function panelMode(on){
  panel.hidden=!site;side.hidden=!!site;survey.preview(on);
  worldFields.hidden=!!site;siteFields.hidden=!site;
  if(site){
   panel.insertBefore(seeds.panel,outcome);seeds.panel.hidden=false;
  }else if(seeds.panel.parentNode!==side){
   side.append(seeds.panel);seeds.panel.hidden=sections.current()!=='seeds';
  }
  if(!regional)build.value='0';
  syncSections();
  generate.hidden=!!site;canFocusTown=false;anchor.hidden=on||!survey.selected();
  canvas.setAttribute('aria-label',site?'Settlement preview':regional?'Regional preview':'Uninhabited terrain preview');
 }
 function settledRecipe(){
  if(!target.value||!target.checkValidity())throw Error('Building count must be a positive whole number.');
  return nwFoundingRecipe({...draft,baseVersion:draft.formatVersion,formatVersion:18,
   founding:{x:site.x,y:site.y,target:target.valueAsNumber,seed:readSeed(seedTown,'Settlement'),locked:lockTown.checked}});
 }
 function found(s,job,restore){
  if(!candidate||!s)return;
  cameraTools.reset();base=candidate;site=s;
  original=[stats.textContent,legend.textContent,message.textContent];
  location.textContent='Site ('+s.x+', '+s.y+') m · '+s.height+' m elevation';
  overview.checked=false;panelMode(true);previewTown(0,job,restore);
 }
 function previewTown(delay=0,parent=null,restore=null){
  if(!canRebuild(restore))return;
  supersedeLocal();
  const job=restore?null:parent??progress.start('Planning a settlement');
  clearTimeout(timer);const ticket=++epoch;
  suspendBoundaries();candidate=null;save.disabled=use.disabled=true;seedTown.disabled=lockTown.checked;
  syncRolls();
  message.textContent='Planning streets and homes…';stats.textContent=legend.textContent=outcome.textContent='';
  timer=setTimeout(async()=>{
   if(ticket!==epoch)return;
   try{
    const recipe=settledRecipe();
    restore??=recover(recipe);
    if(restore)candidate=restore.city;
    else{
     await job.step(15,'Planning streets and homes');
     const source=base;
     const next=await runner.run(job,{kind:'found',source,recipe},()=>nwFirstSettlement(source,recipe));
     await job.step(95,'Drawing the settlement');
     if(ticket!==epoch||!job.current())return;
     candidate=next;
    }
    const f=candidate.summary.founding;
    outcome.textContent=f.placed+' of '+f.requested+' buildings · '+f.streets+' street segments';
    stats.textContent=f.placed+' buildings · '+f.height+' m elevation';
    legend.textContent='Land '+draft.seed+(draft.water?' · Water '+draft.water.seed:'')+' · Settlement '+recipe.founding.seed;
    message.textContent=f.reason||'All homes have pedestrian access to the connected street network.';
    finish(job,restore);
   }catch(e){if(ticket!==epoch)return;candidate=null;use.disabled=save.disabled=true;fail(e);}
  },delay);
 }
 function returnToSurvey(){
  if(!canRebuild(null))return;
  supersedeLocal();progress.clear();cameraTools.reset();++epoch;clearTimeout(timer);candidate=base;base=site=null;regional=false;
  resetBoundaries();panelMode(false);
  [stats.textContent,legend.textContent,message.textContent]=original;
  finish(null,null);
 }
 function readSeed(input,label){
  const value=input.valueAsNumber;
  if(!Number.isInteger(value)||Object.is(value,-0)||value<0||value>4294967295)
   throw Error(label+' seed must be a whole number from 0 to 4294967295.');
  return value;
 }
 function read(){
  const land=nwReadEarth({...nwDryEarth(draft),form:shape.value,width:width.valueAsNumber,height:height.valueAsNumber,intensity:intensity.value,
   roughness:rough.valueAsNumber,seed:readSeed(seed,'Land'),locked:lock.checked});
  if(waters.value==='none')return land;
  const water={mode:waters.value,count:waters.value==='lakes'?0:count.valueAsNumber,width:elements.rivers.checked?channelWidth.valueAsNumber:channelWidth.valueAsNumber||12,
   seed:readSeed(waterSeed,'Water'),locked:waterLock.checked};
  if(replay)return nwReadWaterways({...land,formatVersion:16,water});
  const exact=density.value==='exact',coastal=['mixed','coast'].includes(waters.value);
  const enabled=enabledWater();
  const selected=nwReadWaterways({...land,formatVersion:17,water:{...water,count:exact&&enabled.rivers?water.count:0,
   lakes:exact&&enabled.lakes?lakes.valueAsNumber:0,coasts:exact&&enabled.coast?coasts.valueAsNumber:0,
   density:density.value,shore:shore.value}});
  const subset=coastal&&!enabled.coast||waters.value!=='lakes'&&!enabled.rivers;
  return subset&&!exact?nwWaterSelection(selected,enabled):selected;
 }
 function load(p,restore=null){
  if(!restore)rejected=false;
  characterSeed.value=p.settlementCharacter?.seed??'';
  characterSeed.disabled=characterLock.checked=p.settlementCharacter?.locked??false;
  if(p.formatVersion===32)p=nwCharacterBase(p);
  const layers=p.waterLayers;
  if(p.formatVersion===31)p=nwWaterBase(p);
  const values=p.adjustments??{};
  if(p.formatVersion===30)p=nwTuningBase(p);
  for(const c of tuning)c.set(values[c.key]??0);
  sections.reset();if(!restore)cameraTools.reset();focusedTown=0;regional=false;pin=null;levels={0:100};
  pending=[19,20,21,22,23,24,25,26,27,28,29].includes(p.formatVersion)?nwRegionRecipe(p):p.formatVersion===18?nwFoundingRecipe(p):null;
  presetSculpt=pending?.sculpt??null;
  if(!pending?.founding){seedTown.value=newSeed();lockTown.checked=false;}
  wildOn.checked=!!pending?.wild;wildSeed.value=pending?.wild?.seed??42;
  cover(pending?.wild?.cover??75);
  if(pending?.regionPlan)p=nwPlanTerrain(pending);
  else if(pending)p=nwFoundingTerrain(pending);
  base=site=null;panelMode(false);
  draft=nwReadWaterways(p);replay=p.formatVersion===16;
  waters.value=p.water?.mode??'none';reflectWater(p.water,layers);count.value=p.water?.count??2;channelWidth.value=p.water?.width??12;
  lakes.value=p.water?.lakes??1;coasts.value=p.water?.coasts??1;shore.value=p.water?.shore??'natural';density.value=p.water?.density??'exact';
  waterSeed.value=p.water?.seed??42;waterLock.checked=p.water?.locked??false;
  shape.value=p.form;intensity.value=p.intensity;seed.value=p.seed;lock.checked=p.locked;rough.value=p.roughness;
  width.value=p.width;height.value=p.height;
  size.value=Object.keys(ranges).find(k=>ranges[k][0]===p.width&&ranges[k][1]===p.height)??'Custom';
  // Hydrate all seed controls before the first interaction. A delayed terrain
  // result must never write an older preset over fresh rolls or lock changes.
  if(!pending?.regionPlan){
   for(const field of [regionSeed,streetSeed,parcelSeed,buildingSeed])field.value=newSeed();
   fixed.checked=false;regionSeed.disabled=false;
  }else{
   const a=pending.regionPlan,version=pending.wildBase??pending.sculptBase??pending.formatVersion,stage=pending.stage??version;
   savedProfile=a.town&&typeof a.town==='object'?a.town:null;
   townMode.querySelector('[value=copy]')?.remove();
   if(savedProfile)townMode.add(new Option('Saved profile','copy'));
   setTown(a.town);character.checked=version===27;kingdom.checked=version>=26;build.value=String(stage>=24?5:stage>=22?4:stage-18);
   properties.load(a.architecture);buildingSeed.value=a.buildingSeed??42;
   levels={...(a.density??{0:100})};parcelSeed.value=a.parcelSeed??a.streetSeed??a.seed;
   streetSeed.value=a.streetSeed??a.seed;
   places.value=a.count||'';regionSeed.value=a.seed;regionSeed.disabled=fixed.checked=a.locked;pin=a.pin;
  }
  // Let the dialog paint and navigation or edits cancel an unopened
  // preview before starting a full regional build on the UI thread.
  update(restore||completed?0:pending?.regionPlan?.town?800:0,restore);
 }
 size.onchange=()=>{
  const dims=ranges[size.value];
  if(dims)[width.value,height.value]=dims;
  update();
 };
 shape.onchange=intensity.onchange=()=>update();
 rough.oninput=()=>update(160);
 function invalidate(){
  cancelDetail();motionSurface.hidden=true;nwLedgerMeasure.studioFrame=null;
  supersedeLocal();progress.clear();
  suspendBoundaries();
  streetDraft=null;survey.reset();++epoch;clearTimeout(timer);candidate=null;save.disabled=use.disabled=roll.disabled=true;
  stats.textContent='Updating terrain…';legend.textContent='';message.textContent='';
 }
 function previewAdvice(error){
  const reason=String(error?.message||'');
  if(/capacity|budget|exhausted|byte limit|too many|too large/i.test(reason))
   return 'This layout is too large. Reduce the number of settlements, buildings or trees.';
  if(/cross|overlap|intersect|outside|clearance|boundar/i.test(reason))
   return 'The shapes conflict. Leave more space or move the edge a shorter distance.';
  if(/road|route|junction|access/i.test(reason))
   return 'A route could not be connected. Try a shorter route or a gentler bend.';
  if(/^(Choose |Enter |Keep |Select |Try |Move |Reduce |Leave |Add |Use )/.test(reason)&&reason.length<160)return reason;
  return 'Try a smaller change or reroll the world.';
 }
 function fail(e){
  replacementApproved=false;pendingOpening=null;
  nwLedgerMeasure.watch?.failure?.('studio',e?.code);
  progress.clear();rejected=true;resume.hidden=!completed;syncRolls();
  stats.textContent='Preview unavailable';
  message.textContent=previewAdvice(e)+(completed?' Choose Restore last preview to go back.':' Your open map is unchanged.');
  paintPending(completed?.city??base);
 }
 function update(delay=0,restore=null){
  if(!canRebuild(restore))return;
  // Changing land invalidates its survey and every downstream layer.
  // Never combine new controls with a stale terrain candidate.
  invalidate();
  const ticket=epoch,job=restore?null:progress.start('Preparing terrain');
  base=null;build.disabled=true;region.inert=vegetation.inert=planTools.inert=places.disabled=true;canFocusTown=false;
  if(regional){list.replaceChildren();result.textContent=roadInfo.textContent='';}
  dimensions.hidden=size.value!=='Custom';percent.textContent=rough.value+'%';
  ridges.hidden=shape.value==='flat';
  const enabled=enabledWater();
  streams.hidden=replay||!enabled.rivers;
  basins.hidden=replay||!enabled.lakes;
  rough.disabled=intensity.disabled=shape.value==='flat';
  seed.disabled=lock.checked;
  reliefHint.hidden=!nwNaturalRelief(shape.value);
  reliefHint.textContent=({divide:'A high spine with linked ridges and lower foothills.',watershed:'Low wooded spurs divide the headwaters.',fjords:'Long ridges descend toward narrow inlets. Try Archipelago under Coast shape.'})[shape.value]??'';
  world.description.textContent=size.value;
  terrain.description.textContent=shape.value==='flat'?'Flat':intensity.selectedOptions[0].textContent+' · '+rough.value+'% rugged';
  water.description.textContent=waters.value==='none'?'Off':density.selectedOptions[0].textContent+(waterLock.checked?' 🔒':'');
  dry.hidden=waters.value!=='none';
  waterFields.hidden=wet.hidden=waters.value==='none';legacy.hidden=!replay;
  const exact=density.value==='exact';
  subsetNote.hidden=exact||replay||!((waters.value==='mixed'&&!enabled.coast)||(['mixed','coast'].includes(waters.value)&&!enabled.rivers));
  count.parentNode.hidden=!exact||!enabled.rivers;channelWidth.parentNode.hidden=!enabled.rivers;
  lakes.parentNode.hidden=!exact||!enabled.lakes;
  coasts.parentNode.hidden=!exact||!enabled.coast;shore.parentNode.hidden=!enabled.coast;
  waterSeed.disabled=waterLock.checked;syncRolls();
  timer=setTimeout(async()=>{
   if(ticket!==epoch)return;
   try{
    draft=read();
    if(!regional&&!pending)restore??=recover(draft);
    if(restore)candidate=restore.base??restore.city;
    else{
     const recipe=draft,tune=adjustments(),terrainOnly=!regional&&!pending;
     // During a reroll the previous world stays visible until the new
     // one is complete. Rendering intermediate terrain would evict its
     // cached image and force a foreground redraw when the legend resizes.
     // Full-world jobs go straight to the regional pass. Keep the
     // progress view until the usable map arrives. A terrain-only
     // request still gets its standalone preview.
     const view=terrainOnly||pending&&!pending.regionPlan&&!regional?viewport():null;
     const next=nwRestoreStudioSurvey(await runner.run(job,{kind:'terrain',recipe,tune,terrainOnly,view},
      ()=>job.run(nwTerrainSteps(recipe,tune,terrainOnly,terrainCache))));
     if(!regional&&!pending)await job.step(96,'Drawing the landscape');
     if(ticket!==epoch||!job.current())return;
     candidate=next;
    }
    const heights=[0,...candidate.plan.areas.filter(a=>!a.waterKind).map(a=>a.heightMm/1000)];
    stats.textContent=nwEarthTypes[nwEarthKind(draft)]+' · '+candidate.bands.length+' bands · '+Math.min(...heights)+' to '+Math.max(...heights)+' m';
    legend.textContent=draft.width+' × '+draft.height+' m · Land seed '+draft.seed+' · 0 buildings';
    message.textContent=candidate.bands.length?'Every elevation band can be edited after placement.':'Flat ground. This will open an empty map.';
    if(draft.water){
     const water=candidate.plan.areas.filter(a=>a.waterKind),n=k=>water.filter(a=>a.waterKind===k).length;
     const falls=water.reduce((sum,a)=>sum+(a.falls?.length??0),0);
     legend.textContent+=' · Water seed '+draft.water.seed;
     const total=(value,label)=>value+' '+label+(value===1?'':'s');
     message.textContent=n('river')+'/'+total(draft.water.count,'channel')+' · '+total(falls,'fall')+' · '+total(n('lake'),'lake')+' · '+total(n('ocean'),'coast');
     const report=candidate.summary.water;
     if(report){
      const {river,lake,ocean}=report.requested;
      message.textContent=n('river')+'/'+total(river,'channel')+' · '+total(falls,'fall')+' · '+n('lake')+'/'+total(lake,'lake')+' · '+n('ocean')+'/'+total(ocean,'coast')+' '+report.reason;
     }else if(n('river')<draft.water.count)message.textContent+=' · Try narrower rivers or reroll water.';
    }
    build.disabled=false;region.inert=vegetation.inert=planTools.inert=places.disabled=false;
    if(regional){
     base=candidate;original=[stats.textContent,legend.textContent,message.textContent];
     previewPlan(0,job,restore);return;
    }
    if(pending?.regionPlan){
     pending=null;beginPlan(pin,job,restore);
    }else if(pending){
     const f=pending.founding;pending=null;
     target.value=f.target;seedTown.value=f.seed;lockTown.checked=f.locked;
     found(survey.restore(candidate,f),job,restore);
    }else finish(job,restore);
   }catch(e){if(ticket!==epoch)return;candidate=null;use.disabled=save.disabled=true;fail(e);}
  },delay);
 }
 // The overview and last close-up contain map artwork only. Project
 // selection, labels and hit targets from live coordinates on every frame.
 function validFrame(f,scene,w,h){
  return f?.scene===scene&&!f.backdrop&&f.mode===display&&
   f.image.width===w+2*(f.padX??0)&&f.image.height===h+2*(f.padY??0);
 }
 function fitted(scene,w,h){
  const x=scene.recipe.width/2,y=scene.recipe.height/2;
  return nwFitCamera({minX:-x,maxX:x,minY:-y,maxY:y},w,h);
 }
 function overviewFor(scene){
  const {w,h}=viewport();
  if(!validFrame(overviewFrame,scene,w,h)){
   const image=canvas.ownerDocument.createElement('canvas');
   image.width=w;image.height=h;
   nwDrawStudioScene(scene,image.getContext('2d'),fitted(scene,w,h),w,h,display);
   overviewFrame?.image.close?.();
   overviewFrame={scene,image,mode:display};
  }
  return overviewFrame.image;
 }
 function projectFrame(ctx,image,from,camera,w,h){
  const ratio=camera.zoom/from.zoom;
  const x=(w-image.width*ratio)/2+(from.x-camera.x)*camera.zoom;
  const y=(h-image.height*ratio)/2+(camera.y-from.y)*camera.zoom;
  const left=Math.max(0,Math.floor(-x/ratio)-1),top=Math.max(0,Math.floor(-y/ratio)-1);
  const width=Math.min(image.width,Math.ceil((w-x)/ratio)+1)-left;
  const height=Math.min(image.height,Math.ceil((h-y)/ratio)+1)-top;
  if(width>0&&height>0)ctx.drawImage(image,left,top,width,height,
   x+left*ratio,y+top*ratio,width*ratio,height*ratio);
 }
 function paintPending(scene){
  if(!scene||frame.hidden||!canvas.clientWidth||!canvas.clientHeight)return;
  const w=canvas.clientWidth*2,h=canvas.clientHeight*2;
  // A changing status line can resize the preview during generation.
  // Reproject the old overview until the replacement arrives.
  const camera=fitted(scene,w,h);
  const image=overviewFrame?.scene===scene&&overviewFrame.mode===display?
   overviewFrame.image:overviewFor(scene);
  const from=fitted(scene,image.width,image.height);
  pendingImage=true;motionSurface.hidden=true;
  canvas.width=w;canvas.height=h;
  overlay.width=w;overlay.height=h;
  cameraTools.apply(camera);
  projectFrame(canvas.getContext('2d'),image,from,camera,w,h);
 }
 function artwork(scene,ctx,camera,w,h,moving){
  const from=fitted(scene,w,h);
  const fit=camera.x===from.x&&camera.y===from.y&&camera.zoom===from.zoom;
  if(proposal&&detailFrame?.scene!==scene&&comparisonFrame?.scene===scene){
   [detailFrame,comparisonFrame]=[comparisonFrame,detailFrame];
  }
  if(!validFrame(detailFrame,scene,w,h)){detailFrame?.image.close?.();detailFrame=null;}
  // A refined image includes a pan margin. Crop it at the requested
  // pixel origin so the native preview and packaged editor agree.
  if(exactView(detailFrame,scene,camera,w,h)){
   const x=(detailFrame.padX??0)+Math.round((camera.x-detailFrame.camera.x)*camera.zoom);
   const y=(detailFrame.padY??0)-Math.round((camera.y-detailFrame.camera.y)*camera.zoom);
   ctx.drawImage(detailFrame.image,x,y,w,h,0,0,w,h);
  }
  else if(fit&&w*h<=pixelLimit)ctx.drawImage(overviewFor(scene),0,0);
  else if(moving){
   ctx.fillStyle='#e6e5d8';ctx.fillRect(0,0,w,h);
   const image=motionOverview(scene);
   projectFrame(ctx,image,fitted(scene,image.width,image.height),camera,w,h);
   if(detailFrame&&camera.zoom>=detailFrame.camera.zoom*.75)
    projectFrame(ctx,detailFrame.image,detailFrame.camera,camera,w,h);
  }else{
   const data=nwDrawStudioScene(scene,ctx,camera,w,h,display);
   if(w*h<=pixelLimit){
    detailFrame?.image.close?.();
    const image=detailFrame?.image.getContext?detailFrame.image:canvas.ownerDocument.createElement('canvas');
    image.width=w;image.height=h;image.getContext('2d').drawImage(canvas,0,0);
    detailFrame={scene,image,camera,mode:display};
   }
   return data;
  }
  return {wild:scene.wilderness,styled:scene.propertyCanvas};
 }
 function paint(moving=false){
  const watch=nwLedgerMeasure.watch,span=watch?.begin('studio-view'),start=watch&&performance.now();
  try{return paintStudio(moving);}
  finally{
   if(span){
    watch.end(span);
    watch.studio(moving===true?'motion':moving==='ready'?'present':'paint',{total:performance.now()-start});
   }
  }
 }
 function paintStudio(moving){
  if(drawing?.current()||dragPoint||frame.hidden||!canvas.clientWidth||!canvas.clientHeight)return;
  const refining=moving==='settled'||moving==='ready'||moving==='fallback';
  cancelDetail(true);
  if(refining&&(!candidate||rebuilding))return;
  if(!candidate||rebuilding&&candidate===completed?.city){
   if(!completed&&regional&&base&&overviewFrame?.scene!==base)return;
   return paintPending(completed?.city??base);
  }
  pendingImage=null;
  if(completed?.city!==candidate){
   completed={city:candidate,base,recipe:currentRecipe(),history:boundaryHistory.slice()};
   nwLedgerMeasure.watch?.remember?.(completed.recipe,'preview');
   initialRecipe??=JSON.stringify(completed.recipe);
  }
  const w=canvas.clientWidth*2,h=canvas.clientHeight*2;
  if(canvas.width!==w||canvas.height!==h){
   nwLedgerMeasure.watch?.count('studioResize');
   canvas.width=w;canvas.height=h;
  }
  const x=draft.width/2,y=draft.height/2,camera=nwFitCamera({minX:-x,maxX:x,minY:-y,maxY:y},w,h);
  const prior=inspection?.source===candidate?chosen:null;
  if(overlay.width!==w)overlay.width=w;
  if(overlay.height!==h)overlay.height=h;
  if(!refining)clearInspection(cardTarget?.source===candidate&&(cardTarget?.forest??cardTarget?.entity)===(prior?.forest??prior?.road??prior?.lake??prior?.river??prior?.entity));
  // Keep the committed source, recipe and cancellation snapshot independent of the view.
  const scene=proposal?.visible&&proposal.target.source===candidate?proposal.city:candidate;
  const worldZoom=camera.zoom;
  let target;
  const detail=scene.summary.local&&scene.summary.regionPlan.centers[focusedTown-1];
  if(detail){
   const pad=detail.reach*1.12;
   target=nwFitCamera({minX:detail.x-pad,minY:detail.y-pad,maxX:detail.x+pad,maxY:detail.y+pad},w,h);
  }
  if(outlineView)target=nwFitCamera(outlineView,w,h);
  const local=site&&!overview.checked;
  if(local){
   const b=scene.summary.founding.bounds,pad=Math.max(8,.1*Math.max(b.maxX-b.minX,b.maxY-b.minY));
   target=nwFitCamera({minX:b.minX-pad,minY:b.minY-pad,maxX:b.maxX+pad,maxY:b.maxY+pad},w,h);
  }
  cameraTools.apply(camera,target);
  const wide=camera.zoom<=worldZoom*1.5;
  nwLedgerMeasure.studioFrame={scene,camera,w,h};
  const current=viewport(),watch=nwLedgerMeasure.watch;
  let project=moving===true;
  if(exactView(returnFrame,scene,camera,w,h)){
   [detailFrame,returnFrame]=[returnFrame,detailFrame];
   watch?.count('studioReturn');
  }
  const exact=exactView(detailFrame,scene,camera,w,h);
  const fit=camera.x===0&&camera.y===0&&camera.zoom===worldZoom;
  const fittedReady=fit&&w*h<=pixelLimit&&validFrame(overviewFrame,scene,w,h);
  // A size change or local edit can invalidate the overview without
  // invalidating the worker's draft. Project a same-scene image while it draws.
  const canProject=regional||overviewFrame?.scene===scene||validFrame(detailFrame,scene,w,h);
  if(!project&&!exact&&!fittedReady&&moving!=='fallback'&&!rebuilding&&canProject){
   project=refineView(scene,camera,w,h,current,fit);
   if(project&&!validFrame(overviewFrame,scene,current.w,current.h))watch?.count('studioReproject');
  }
  // The final move already drew this projection and rebuilt its hit paths.
  if(project&&moving==='settled'&&!motionSurface.hidden&&inspection?.source===candidate&&
     completed.camera?.x===camera.x&&completed.camera.y===camera.y&&completed.camera.zoom===camera.zoom)return;
  const transient=project&&!fittedReady&&!site&&regional&&!rebuilding&&!proposal;
  motionSurface.hidden=!transient;
  const targetCanvas=transient?motionSurface:canvas,ctx=targetCanvas.getContext('2d');
  if(transient){
   // Bound the moving composite on large screens. Use its actual rounded
   // dimensions to keep world coordinates aligned with the hit overlay.
   const scale=Math.min(.5,Math.sqrt(1250000/(w*h)));
   const mw=Math.max(1,Math.floor(w*scale)),mh=Math.max(1,Math.floor(h*scale));
   if(targetCanvas.width!==mw)targetCanvas.width=mw;
   if(targetCanvas.height!==mh)targetCanvas.height=mh;
   ctx.setTransform(mw/w,0,0,mh/h,0,0);ctx.imageSmoothingQuality='low';
  }else{
   if(ctx.reset)ctx.reset();else canvas.width=w;
  }
  if(project)watch?.count('studioProject');
  else if(!exact&&!fittedReady)watch?.count('studioFallback');
  if(exact)watch?.count('studioDetail');
  ctx.save();
  const {wild,styled}=artwork(scene,ctx,camera,w,h,project);
  ctx.restore();
  if(!project&&!fit&&regional&&!rebuilding&&!proposal)warmBackdrop(scene,current);
  completed.camera=camera;completed.mode=display;
  if(local)return;
  if(site){
   const b=scene.summary.founding.bounds,z=camera.zoom;
   ctx.save();ctx.strokeStyle='#9e471d';ctx.lineWidth=3;
   ctx.strokeRect(w/2+(b.minX-camera.x)*z-8,h/2-(b.maxY-camera.y)*z-8,(b.maxX-b.minX)*z+16,(b.maxY-b.minY)*z+16);
   ctx.restore();
  }
  const pos=(x,y)=>nwWorldToScreen({x,y},camera,w,h);
  inspection={source:candidate,pos,camera,wide,zoom:camera.zoom,towns:[],roads:[],lakes:[],rivers:[],forests:[],buildings:[],signs:[]};
  function footprint(polygons){
   const path=new Path2D();
   let left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity;
   for(const polygon of polygons)for(const ring of [polygon.outer,...polygon.holes]){
    for(const q of ring){
     const v=pos(q.x,q.y);path.lineTo(v.x,v.y);
     left=Math.min(left,v.x);right=Math.max(right,v.x);top=Math.min(top,v.y);bottom=Math.max(bottom,v.y);
    }
    path.closePath();
   }
   return {path,left,right,top,bottom,x:(left+right)/2,y:(top+bottom)/2};
  }
  for(const record of scene.plan.roads){
   const path=new Path2D();
   let left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity;
   for(const q of record.points){
    const p=pos(q.x,q.y);path.lineTo(p.x,p.y);
    left=Math.min(left,p.x);right=Math.max(right,p.x);top=Math.min(top,p.y);bottom=Math.max(bottom,p.y);
   }
   inspection.roads.push({record,path,left,right,top,bottom,road:record.id,entity:record.id,
    stroke:Math.max(3,record.width*camera.zoom),label:'Road '+(inspection.roads.length+1)});
  }
  for(const a of scene.plan.areas)if(a.waterKind==='river'&&scene.channels?.has(a.id)){
   inspection.rivers.push({...footprint(a.polygons),river:a.id,entity:a.id,polygons:a.polygons,label:'River '+(inspection.rivers.length+1)});
  }
  for(const a of scene.plan.areas)if(a.kind==='waterBody'&&a.waterKind==='lake'){
   inspection.lakes.push({...footprint(a.polygons),lake:a.id,entity:a.id,polygons:a.polygons,label:'Lake '+(inspection.lakes.length+1)});
  }
  if(regional){
   const {centers,links}=scene.summary.regionPlan;
   ctx.save();ctx.lineWidth=4;
   const network=scene.summary.highways;
   if(!styled&&scene.summary.local){
    const colors=['#c478423f','#4f998342','#dbb44b45','#9673b240','#5d86bc45'];
    let i=0;
    for(const a of scene.plan.areas)if(a.kind==='region'){
     ctx.beginPath();
     for(const q of a.polygons[0].outer){const p=pos(q.x,q.y);ctx.lineTo(p.x,p.y);}
     ctx.closePath();ctx.fillStyle=colors[i++%colors.length];ctx.fill();
     ctx.strokeStyle='#725a3c99';ctx.lineWidth=2;ctx.stroke();
    }
   }
   if(!styled&&scene.summary.parcels){
    for(const a of scene.plan.areas)if(a.kind==='parcel'){
     ctx.beginPath();
     for(const q of a.polygons[0].outer){const p=pos(q.x,q.y);ctx.lineTo(p.x,p.y);}
     ctx.closePath();ctx.fillStyle='#fff4c8cc';ctx.fill();
     ctx.strokeStyle='#725426';ctx.lineWidth=detail?2:1;ctx.stroke();
    }
   }
   if(!styled&&network){
    for(const road of [...scene.plan.roads,...scene.plan.paths.filter(e=>e.kind==='bridgeSpan')]){
     const tone=scene.roadSettings?.get(road.id)?.values.surface;
     if(tone&&tone!=='auto')continue;
     ctx.strokeStyle=road.incline?'#834d96':road.kind==='bridgeSpan'?'#cf7912':road.width<5?'#865431':'#244d50';
     ctx.lineWidth=Math.max(road.width<5?2:4,road.width*camera.zoom);
     ctx.beginPath();
     for(const q of road.points){const p=pos(q.x,q.y);ctx.lineTo(p.x,p.y);}
     ctx.stroke();
    }
   }
   if(!styled&&scene.summary.buildings){
    ctx.strokeStyle='#634327';ctx.lineWidth=Math.max(1,camera.zoom);
    for(const path of scene.plan.paths)if(path.kind==='accessPath'){
     ctx.beginPath();
     for(const q of path.points){const p=pos(q.x,q.y);ctx.lineTo(p.x,p.y);}
     ctx.stroke();
    }
    ctx.fillStyle='#aa6542';ctx.lineWidth=1;
    for(const a of scene.plan.areas)if(a.kind==='building'){
     ctx.beginPath();
     for(const q of a.polygons[0].outer){const p=pos(q.x,q.y);ctx.lineTo(p.x,p.y);}
     ctx.closePath();ctx.fill();ctx.stroke();
    }
   }
   for(const link of network?[]:links){
    const gap=link.kind==='unresolved';
    ctx.strokeStyle=gap?'#a7452e':'#185e60';ctx.setLineDash(gap?[12,10]:[]);ctx.beginPath();
    for(const [x,y] of link.points){const p=pos(x,y);ctx.lineTo(p.x,p.y);}
    ctx.stroke();
   }
   for(const source of wild?.sources??[]){
    if(!wild.forestLayers?.has(source.key))continue;
    const polygons=(scene.forestDrafts?.get(source.key)??source.operations[0].shape).polygons;
    inspection.forests.push({...footprint(polygons),forest:source.key,polygons,label:'Forest '+(inspection.forests.length+1)});
   }
   let number=0;
   for(const a of scene.plan.areas)if(a.kind==='building'){
    number++;
    const shape=footprint(a.polygons);
    if(shape.right<0||shape.bottom<0||shape.left>w||shape.top>h)continue;
    const name=scene.propertyLabels?.get(a.id);
    const owner=scene.ownership?.towns.get(scene.ownership.members.get(a.id));
    inspection.buildings.push({...shape,entity:a.id,label:'Building '+number+(name?' · '+name:'')+
     (owner?' · Settlement '+owner:' · Independent')});
   }
   if(detail&&!wide&&(signPreview.checked||scene.landmarks?.size)&&scene.propertyLabels){
    const rows=[];
    for(const a of scene.plan.areas){
     const selected=scene.landmarks?.has(a.id);
     if(!selected&&!signPreview.checked)continue;
     const text=scene.propertyLabels.get(a.id);
     if(!text)continue;
     const points=a.polygons[0].outer.map(q=>pos(q.x,q.y)),xs=points.map(p=>p.x),ys=points.map(p=>p.y);
     const x=(Math.min(...xs)+Math.max(...xs))/2,y=(Math.min(...ys)+Math.max(...ys))/2;
     if(x>=0&&x<=w&&y>=0&&y<=h)rows.push({id:a.id,text,selected,point:{x,y},rise:Math.min(90,(Math.max(...ys)-Math.min(...ys))/2+22)});
    }
    if(scene.landmarks)rows.sort((a,b)=>Number(b.selected)-Number(a.selected));
    inspection.signs=nwDrawTradeSigns(ctx,rows,w,h);
   }
   ctx.setLineDash([]);ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold 22px sans-serif';
   // A saved profile can replace the original reserve with a different
   // footprint. Draw and pick the same boundary that Use world will open.
   const settlements=scene.plan.areas.filter(a=>a.kind==='settlement')
    .sort((a,b)=>Number(a.id.split(':').at(-1))-Number(b.id.split(':').at(-1)));
   for(const c of centers){
    const {x,y}=pos(c.x,c.y),area=settlements[c.id-1];
    const {path}=footprint(area?.polygons??[{outer:c.outer,holes:[]}]);
    const pref=scene.settlementSettings?.get(area?.id);
    const role=pref?.type&&pref.type!=='auto'?pref.type[0].toUpperCase()+pref.type.slice(1):c.role;
    const item={town:c.id,x,y,path,polygons:area?.polygons,entity:area?.id,label:(pref?.name||'Settlement '+c.id)+' · '+role};
    inspection.towns.push(item);
    if(detail&&!wide)continue;
    ctx.fillStyle=scene.summary.local?'#e4aa3911':'#e4aa3955';ctx.strokeStyle='#845615';ctx.lineWidth=2;
    ctx.fill(path,'evenodd');ctx.stroke(path);
    const capital=c.role==='Capital',main=c.hub??(c.id===1);
    ctx.fillStyle=network?.disconnected.includes(c.id)?'#b73327':main?'#9c4428':'#173e38';
    const radius=capital?27:main?23:17;
    item.radius=radius;
    ctx.beginPath();ctx.arc(x,y,radius,0,2*Math.PI);ctx.fill();
    if(capital){ctx.strokeStyle='#ffc656';ctx.lineWidth=5;ctx.stroke();}
    ctx.fillStyle='#fff';ctx.fillText(String(c.id),x,y);
   }
   ctx.restore();
   chosen=prior?.road?inspection.roads.find(a=>a.road===prior.road):prior?.river?inspection.rivers.find(a=>a.river===prior.river):prior?.lake?inspection.lakes.find(l=>l.lake===prior.lake):prior?.forest?inspection.forests.find(f=>f.forest===prior.forest):prior?(prior.town?inspection.towns.find(t=>t.town===prior.town):
    inspection.buildings.find(b=>b.entity===prior.entity)):inspection.towns.find(t=>t.town===detail?.id);
   highlight();
   if(live?.active)sketchSlider(cardTarget);
  }else{
   survey.draw(ctx,scene,camera);
   chosen=prior?.road?inspection.roads.find(a=>a.road===prior.road):prior?.river?inspection.rivers.find(a=>a.river===prior.river):inspection.lakes.find(l=>l.lake===prior?.lake);
   highlight();
   anchor.hidden=!!site||!survey.selected();
  }
  ctx.save();ctx.strokeStyle='#28463c88';ctx.lineWidth=2;ctx.setLineDash([10,8]);
  ctx.strokeRect(w/2-(x+camera.x)*camera.zoom,h/2-(y-camera.y)*camera.zoom,2*x*camera.zoom,2*y*camera.zoom);ctx.restore();
 }
 const observer=new ResizeObserver(paint);
 function stop(){
  replacementApproved=false;pendingOpening=null;
  nwLedgerMeasure.studioFrame=null;
  stopLive();clearPrevious();dropProposal(false);
  terrainCache.geography=null;streetDraft=null;
  if(rebuilding)localLock(false);
  observer.disconnect();cameraTools.reset();invalidate();resetBoundaries();runner.close();releaseFrames(true);pendingImage=null;frame.hidden=true;
  motionSurface.width=motionSurface.height=1;
 }

 return {
  stop,snapshot:()=>candidate?currentRecipe():null,
  // Local changes live in the preview until Use world. Consult them on
  // exit without marking the underlying editor busy or retaining a city.
  hasDraft(){
   return !!(hasLocalWork()||rejected||
    (completed&&(!candidate||JSON.stringify(completed.recipe)!==initialRecipe)));
  },
  beginSession(){initialRecipe=opened=completed=null;canvas.getContext('2d').clearRect(0,0,canvas.width,canvas.height);},
  open(next){
   if(next&&!allowReplacement())return;
   const p=next??freshWorld();
   const opening={opened:structuredClone(p),openingNature:natureInputs().map(input=>[input,input.value])};
   if(!opened)({opened,openingNature}=opening);
   else if(next)pendingOpening=opening;
   observer.observe(canvas);load(p);generate.focus();side.scrollTop=0;
  }
 };
}
