import {nwSculptDraft} from './sculpt.js';
import {nwWildCountry} from './wild-country.js';
import {nwDrawScatterInstances} from './preview-scatter.js';
import {nwStreetParcels} from './street-parcels.js';
import {nwLocalStreets} from './local-streets.js';
import {nwRegionalHighways} from './regional-highways.js';
import {nwPlanSettlements,nwPlanTerrain,nwRegionRecipe} from './settlement-plan.js';
import {nwFirstSettlement,nwFoundingRecipe,nwFoundingTerrain} from './first-settlements.js';
import {nwMountGreatSurvey} from './great-survey.js';
import {nwDiagnosticCodeIs} from './engine/world-diagnostic.js';
import {nwReadWaterways,nwWaterways} from './waterways.js';
import {nwDeluge,nwDryEarth} from './deluge.js';
import {nwEarthPreset,nwEarthTypes,nwEarthKind,nwReadEarth,nwIndependentBands} from './earth.js';
import {nwEstateDescription} from './great-estates.js';
import {nwDrawTradeSigns,nwEstateSurface,nwArchitecturePanel,nwArchitectureReport,nwArchitectureLabel,nwTerrainRoofs} from './preview-architects.js';
import {nwArchitectRecipe,NW_ARCHITECT_DEFAULTS,NW_LANDSCAPE_BYTES} from './architecture-rules.js';
import {nwArchitectCanvas} from './grand-architects.js';
import {nwPlotLabel,nwPlotPanel,nwDrawPlots,nwPlotRecipe,nwPlotReport} from './surveyors.js';
import {nwGrowthPanel,nwDrawGrowth,nwGrowthRecipe,nwGrowthReport} from './living-kingdom.js';
import {nwRoadCharter,nwKingsPanel,nwKingsReport,nwKingsTrace,nwKingsSpan} from './kings-roads.js';
import {nwHeartPanel,nwHeartReport,nwDrawHearts,nwKingdomRecipe} from './kingdom.js';
import {nwStartGeneration,nwPlanningPanel} from './generation-foundation.js';
import {nwHillRecipe,NW_HILL_LORDS} from './hill-lords.js';
import {nwRoofOptions} from './preview-architecture.js';
import {nwTerraceRecipe} from './terraces.js';
import {NW_SITING,nwDrawDistricts} from './high-ground.js';
import {nwMountainPass} from './mountain-pass.js';
import {NW_NATURAL_FORMS,nwNaturalOrder} from './natural-order.js';
// Royal Topography RT-02. Geometry depends only on the portable recipe.
// Fresh editor identities and timestamps are deliberately outside the seed.
import {nwDrawNative,nwFitCamera,nwWorldToScreen} from './engine/preview-renderer.js';
import {nwEmptyProject,nwCreateStructureMeter,NW_LIMITS} from './engine/world-structure.js';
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
export function nwMountainRecipe(p){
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
 if(p.formatVersion>=15)return {terrain:p.seed,water:p.water?.seed??null,civilization:p.regionPlan?.seed??p.founding?.seed??null};
 return {terrain:p.seed,water:p.waterSeed??p.seed,civilization:p.civilizationSeed??p.seed};
}
export function nwRollLandscape(recipe,layer='all'){
 const p=nwMountainRecipe(recipe);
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

export function nwMountainBands(recipe){
 if([19,20,21,22,23,24,25,26,27,28,29].includes(recipe?.formatVersion))return nwMountainBands(nwPlanTerrain(nwRegionRecipe(recipe)));
 if(recipe?.formatVersion===18)return nwMountainBands(nwFoundingTerrain(nwFoundingRecipe(recipe)));
 if([16,17].includes(recipe?.formatVersion))return nwIndependentBands(nwDryEarth(nwReadWaterways(recipe)));
 if(recipe?.formatVersion===15)return nwIndependentBands(recipe);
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

function nwRegionalDraft(base,p,cache){
 if(p.formatVersion===29){
  const {sculpt,sculptBase,...raw}=p,prior={...raw,formatVersion:sculptBase};
  const key=JSON.stringify(prior);
  const original=cache?.originalKey===key?cache.original:nwRegionalDraft(base,prior,cache);
  if(cache)Object.assign(cache,{originalKey:key,original});
  return nwSculptDraft(original,p);
 }
 if(p.formatVersion===28){
  const {wild,wildBase,...raw}=p,prior={...raw,formatVersion:wildBase};
  const key=JSON.stringify(prior);
  const city=cache?.physicalKey===key?cache.physical:nwRegionalDraft(base,prior,cache);
  if(cache)Object.assign(cache,{physicalKey:key,physical:city});
  return nwWildCountry(city,p);
 }
 const {parcelSeed,density,buildingSeed,architecture,...upstream}=p.regionPlan;
 const stage=p.stage??p.formatVersion,key=JSON.stringify([p.formatVersion>=26,upstream]);
 let city;
 if(cache&&stage>=21&&cache.key===key)city={...cache.city,recipe:p};
 else{
  city=nwPlanSettlements(base,p);
  if(stage>=20)city=nwRegionalHighways(base,city,p);
  if(stage>=21){
   city=nwLocalStreets(city,p);
   if(cache)Object.assign(cache,{key,city,frontage:null});
  }
 }
 if(stage<22)return city;
 if(cache&&cache.frontage?.seed!==parcelSeed)cache.frontage={seed:parcelSeed};
 return nwStreetParcels(city,p,cache?.frontage);
}
export function nwMountainWorld(recipe){
 if([19,20,21,22,23,24,25,26,27,28,29].includes(recipe?.formatVersion)){
  const region=nwRegionRecipe(recipe);
  return nwRegionalDraft(nwMountainWorld(nwPlanTerrain(region)),region);
 }
 if(recipe?.formatVersion===18){
  const settled=nwFoundingRecipe(recipe);
  return nwFirstSettlement(nwMountainWorld(nwFoundingTerrain(settled)),settled);
 }
 const p=nwMountainRecipe(recipe),land=p.formatVersion<15&&Object.hasOwn(NW_NATURAL_FORMS,p.form)?nwNaturalOrder(p,nwMountainBands):null;
 const bands=land?.bands??nwMountainBands(p);
 const hydrology=p.formatVersion===17?nwWaterways(p,bands):null;
 if(!hydrology)return nwBuildLandscape(p,bands,land,null);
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
   fit=nwBuildLandscape(p,bands,land,{waters:rows,report:{...report,counts,
    reason:n===waters.length?report.reason:'Native validation work budget reached.'}});
   lo=n+1;
  }catch(e){
   if(!n||!nwDiagnosticCodeIs(e,'RESOURCE_EXHAUSTED'))throw e;
   hi=n-1;
  }
 }
 return fit;
}
function nwBuildLandscape(p,bands,land,hydrology){
 const pipeline=nwStartGeneration('landscape',p);
 const ns=nwSecureNamespace(),project=nwEmptyProject(nwSecureNamespace(),ns,p.name);
 const id=i=>'e:'+ns+':'+(i+1);
 project.world.entities=bands.map(({name,outer,parent,deltaMm},i)=>({
  id:id(i),kind:'terrainBand',origin:'generated',geometry:{kind:'area',z:0,polygons:[{outer,holes:[]}]},
  payload:{name,deltaMm,parentId:parent===null?null:id(parent)}
 }));
 let flow=null;
 const waters=hydrology?hydrology.waters:p.formatVersion===16?nwDeluge(p,bands):land?.waters??[];
 for(const {name,waterKind,geometry} of waters)
  project.world.entities.push({id:id(project.world.entities.length),kind:'waterBody',origin:'generated',geometry,payload:{name,waterKind}});
 const ground=pipeline.ground(project);
 if(land){
  const heights=land.path.map(v=>ground.terrain.surface(v).heightMm);
  if(!heights.every((h,i)=>Number.isFinite(h)&&(!i||h<=heights[i-1]))||heights[0]-heights.at(-1)!==p.rise*p.levels*1000)
   throw Error('River endpoints do not form a downhill path.');
  flow={width:land.width,source:heights[0]/1000,outlet:heights.at(-1)/1000};
 }
 project.world.allocation.namespaces[0].highWater=project.world.entities.length;
 if(p.travel)nwMountainPass(project,p,ground);
 const {settlement,terraces,roads}=pipeline.settle(project,p,ground);
 const time=new Date().toISOString();
 const doc=nwAppearanceDocumentCapabilities({format:'mappo-project',formatVersion:1,appVersion:NW_APP_VERSION,
  createdAt:time,savedAt:time,documentId:'d:'+nwSecureNamespace(),project,...(p.architecture||p.grounds&&terraces.estates.length?{canvas:nwArchitectCanvas(project,terraces.architecture,null,terraces.estates)}:{})},nwCreateStructureMeter());
 const {bytes,view,planning}=pipeline.admit(doc);
 const {plan,document}=view,b=plan.bounds;
 const size=Math.ceil(Math.max(b.maxX-b.minX,b.maxY-b.minY)/20);
 const survey=nwSurveyTerrain(document.project,{x:Math.floor((b.maxX+b.minX)/2)-10*size,
  y:Math.floor((b.maxY+b.minY)/2)-10*size,size,cols:20,rows:20});
 if(flow){
  const falls=plan.areas.find(a=>a.waterKind==='river')?.falls??[];
  if(falls.length!==p.levels||falls.reduce((n,f)=>n+Math.abs(f.riseMm),0)!==(flow.source-flow.outlet)*1000)
   throw Error('Incomplete river descent. Change the seed or width.');
  flow.falls=falls.length;
 }
 let route=null;
 if(p.travel){
  const ramps=plan.roads.filter(r=>r.incline);
  route={ramps:ramps.length,grade:Math.max(...ramps.map(r=>r.grade)),length:0,bends:0};
  if(roads){
   route.branches=roads.branches;
   route.bridges=roads.branches.filter(b=>b.deck).length;
  }
  if(route.grade>p.grade)throw Error('Route exceeds the selected grade limit.');
  for(const r of plan.roads){
   route.bends+=r.points.length-2;
   for(let i=1;i<r.points.length;i++)route.length+=Math.hypot(r.points[i].x-r.points[i-1].x,r.points[i].y-r.points[i-1].y);
  }
 }
 const summary={...(hydrology?{water:hydrology.report}:{}),seeds:nwLandscapeSeeds(p),bands:bands.length,flow,clearSquares:survey.counts.clear,
  routeMetres:route?.length??0,ramps:route?.ramps??0,districts:settlement?.districts.length??0,
  squares:settlement?.sites??0,requestedSquares:p.target??0,properties:terraces?.placed??0,
  ...(p.architecture?{compounds:terraces.architecture.compounds,requestedCompounds:terraces.architecture.requested,
   auxiliaryBuildings:terraces.architecture.wings,simplified:terraces.architecture.simplified,roofCount:terraces.architecture.wings+terraces.placed}:{}),
  ...(p.plots?{surveyed:terraces.lots.length,corners:terraces.lots.filter(l=>l.corner).length,yardGain:terraces.lots.reduce((n,l)=>n+l.gain,0)}:{}),
  ...(p.growth?{satellites:terraces.satellites,plannedSatellites:terraces.plannedSatellites,requestedSatellites:p.growth.satellites,openLots:terraces.gaps.length}:{}),
  ...(roads?{bridges:route.bridges,approaches:p.hearts.length,exits:p.arteries.exits.length}:{}),requestedProperties:p.homes??0,estates:terraces?.estates?.length??0,requestedEstates:p.estates??0,...(p.hearts?{hearts:terraces.hearts.length}:{})};
 return {bytes,planning,plan,survey,bands,...(document.canvas?{canvas:document.canvas}:{}),recipe:p,flow,route,settlement,terraces,summary,worldId:document.project.world.id};
}

export function nwTracePass(ctx,roads,camera,w,h){
 ctx.save();ctx.lineCap='round';ctx.lineJoin='round';
 for(const outline of [true,false])for(const road of roads){
  ctx.beginPath();
  for(const v of road.points)ctx.lineTo(w/2+(v.x-camera.x)*camera.zoom,h/2-(v.y-camera.y)*camera.zoom);
  ctx.lineWidth=(outline?10:5);ctx.strokeStyle=outline?'#fff9dc':road.incline?'#aa351c':'#104849';ctx.stroke();
 }
 ctx.restore();
}

export function nwMountMountainMakers({root,make,button,select,row,enter,leave,accept,close,openEarth}){
 const frame=row(root,'frame'),top=row(frame,'top'),title=row(top,'title');
 frame.hidden=true;
 make(title,'small',null,'GENERATION STUDIO   /   NEW WORLD');
 make(title,'h2',null,'Landscapes');
 const actions=row(top);
 button(actions,'mountain-back','Town generator',()=>{stop();leave();});
 button(actions,'mountain-close','Close',close);
 const body=row(frame,'main'),side=row(body,'side'),view=row(body,'view');
 const tools=row(view,'tools'),stage=row(view,'stage'),canvas=make(stage,'canvas','mountain-map');
 canvas.style.cursor='default';canvas.setAttribute('aria-label','Preview of the new mountain landscape');
 const stats=make(stage,'div','mountain-stats','','stats');
 const legend=make(view,'div','mountain-survey','','legend');
 const bottom=row(frame,'bottom'),message=make(bottom,'div','mountain-message','','summary');
 message.setAttribute('role','status');
 button(bottom,'mountain-cancel','Cancel',close);
 const use=button(bottom,'mountain-use','Use this terrain',()=>{
  if(candidate&&!accept(candidate.bytes,JSON.stringify(candidate.recipe)))report('The open map changed. Reopen Generation Studio.',true);
 },'primary');
 make(side,'p',null,'Preview a new editable map. Blue shows water and teal marks lower terrain. Your town draft stays available.','hint');
 const jump=select(side,'mountain-jump','Go to',[
  ['','Choose settings…'],['seed','Seeds and locks'],['form','Terrain and water'],['span','Dimensions and water size'],
  ['route','Roads and settlement'],['lots','Properties'],['estate','Estates'],['arch-mode','Architecture and districts']
 ]);
 jump.onchange=()=>{
  const e=root.getElementById('mountain-'+jump.value);
  if(!e)return;
  const target=e.disabled?split:e;
  target.focus();target.scrollIntoView({block:'center'});jump.value='';
 };
 const impact=make(side,'p','mountain-impact','','hint');
 const capacity=nwPlanningPanel(side,make,'mountain-capacity');
 const fields={};
 function input(parent,k,label,min,max){
  const item=make(make(parent,'label',null,label),'input','mountain-'+k);
  if(k==='name'){item.type='text';item.maxLength=80;}
  else{item.type='number';item.min=min;item.max=max;item.step=1;}
  fields[k]=item;
 }
 input(side,'name','Map name');
 const seedRow=row(side);
 input(seedRow,'seed','Terrain seed',0,4294967295);
 let priorSeeds;
 const undoRoll=button(side,'mountain-undo-roll','Restore previous seeds',()=>{
  for(const k of NW_LANDSCAPE_LAYERS)inputs[k].value=priorSeeds[k];
  priorSeeds=null;schedule(0);
 });
 const remember=()=>{priorSeeds=Object.fromEntries(NW_LANDSCAPE_LAYERS.map(k=>[k,inputs[k].value]));};
 const roll=button(seedRow,'mountain-roll','Reroll seed',()=>{
  if(split.checked)return reroll('all');
  remember();fields.seed.value=globalThis.crypto.getRandomValues(new Uint32Array(1))[0];schedule(0);
 });
 function checkbox(parent,id,title){
  const l=make(parent,'label',null,null,'check'),e=make(l,'input','mountain-'+id);e.type='checkbox';l.append(title);return e;
 }
 const split=checkbox(side,'split','Independent seeds and locks');
 const seeds=make(side,'div','mountain-seeds'),locks={},inputs={terrain:fields.seed},buttons={};
 for(const k of NW_LANDSCAPE_LAYERS){
  const line=row(seeds),name=k[0].toUpperCase()+k.slice(1);
  if(k!=='terrain'){
   const e=make(make(line,'label',null,name+' seed'),'input','mountain-'+k+'-seed');
   e.type='number';e.min=0;e.max=4294967295;e.step=1;e.value=42;e.oninput=()=>schedule();inputs[k]=e;
  }
  locks[k]=checkbox(line,'lock-'+k,'Lock '+k);
  locks[k].onchange=()=>schedule(0);
  buttons[k]=button(line,'reroll-'+k,'Roll '+k,()=>reroll(k));
 }
 const hold=button(seeds,'mountain-hold','Keep land and water',()=>{
  locks.terrain.checked=locks.water.checked=true;
  schedule(0);
 });
 const seedReport=make(seeds,'p','mountain-seed-report','','hint');
 make(seeds,'p',null,'Locks hold seed values. Rivers follow the ground. Roads and properties adapt to changes upstream. Choose a water formation or settlement to activate its seed.','hint');
 split.onchange=()=>{
  priorSeeds=null;
  if(split.checked)for(const k of ['water','civilization'])if(!locks[k].checked)inputs[k].value=fields.seed.value;
  schedule(0);
 };
 function reroll(layer){
  try{
   const next=nwRollLandscape(readRecipe(),layer);remember();
   for(const k of NW_LANDSCAPE_LAYERS)inputs[k].value=next[nwLandscapeKeys[k]];
   schedule(0);
  }catch(error){report(error.message,true);}
 }
 fields.form=select(side,'mountain-form','Formation',[['range','Mountain range'],['ridge','Continuous ridge'],['plateau','Broad plateau'],...Object.entries({...NW_SHATTERED_FORMS,...NW_NATURAL_FORMS}).map(([key,[title]])=>[key,title])]);
 const route=select(side,'mountain-route','Mountain route',[
  ['none','Terrain only'],['road-climb','Road · reach the top or floor'],['road-pass','Road · cross the pass'],
  ['foot-climb','Foot · reach the top or floor'],['foot-pass','Foot · cross the pass']
 ]);
 const grade=make(make(side,'label',null,'Maximum grade (%)'),'input','mountain-grade');
 grade.type='number';grade.step=1;grade.min=5;
 const routeInfo=make(side,'p',null,'','hint');
 const siting=select(side,'mountain-siting','Settlement plan',[
  ['none','No settlement'],...NW_SITING.map(k=>[k,k[0].toUpperCase()+k.slice(1)])
 ]);
 const target=make(make(side,'label',null,'Planning squares · 1–200'),'input','mountain-target');
 target.type='number';target.min=1;target.max=200;target.step=1;target.value=72;
 const lots=select(side,'mountain-lots','Terrace homes',[
  ['none','Districts only'],['compact','Compact lots'],['village','Village lots'],['spacious','Spacious lots']
 ]);
 const homes=make(make(side,'label',null,'Requested homes · 1–60'),'input','mountain-homes');
 homes.type='number';homes.min=1;homes.max=60;homes.step=1;homes.value=12;
 const estate=select(side,'mountain-estate','Estates and landmarks',[
  ['none','No estates'],...Object.entries(NW_HILL_LORDS)
 ]);
 const grounds=select(side,'mountain-grounds','Estate grounds',[['classic','Classic'],['great','The Great Estates']]);
 const estateHint=make(side,'p',null,'Farmsteads favor level land, hill keeps favor drops and cloisters seek quiet approaches. Smithies and trading halls favor access to roads and water. Only the main door needs a path.','hint');
 const estates=make(make(side,'label',null,'Estates within total · 1–6'),'input','mountain-estates');
 estates.type='number';estates.min=1;estates.max=6;estates.step=1;estates.value=1;
 const hearts=nwHeartPanel(side,make,select,'mountain',n=>{
  if(n===0)roads.load();
  if(n&&lots.value==='none'){lots.value='village';lots.onchange();}
  else schedule();
 });
 const roads=nwKingsPanel(side,make,select,'mountain',enabled=>{
  if(enabled&&!hearts.read().length)hearts.load([{kind:'market',strength:100,position:null}]);
  if(enabled&&lots.value==='none'){lots.value='village';lots.onchange();}
  else schedule();
 });
 const growth=nwGrowthPanel(side,make,select,'mountain',enabled=>{
  if(enabled&&lots.value==='none'){lots.value='village';lots.onchange();}
  else schedule();
 });
 const plots=nwPlotPanel(side,make,select,'mountain',enabled=>{
  if(enabled&&lots.value==='none'){lots.value='village';lots.onchange();}
  else schedule();
 });
 const architects=nwArchitecturePanel(side,make,button,select,'mountain',enabled=>{
  if(enabled&&lots.value==='none'){lots.value='village';lots.onchange();}
  else schedule();
 });
 const guide=make(side,'p',null,'','hint');
 const details=make(side,'p','mountain-districts','','hint');
 const dimensions=row(side,'grid');
 input(dimensions,'span','Length · 240–2400 m',240,2400);
 input(dimensions,'bearing','Angle · 0–359°',0,359);
 input(dimensions,'levels','Levels · 3–6',3,6);
 input(dimensions,'rise','Rise · 1–100 m',1,100);
 input(dimensions,'roughness','Roughness · 0–100',0,100);
 input(dimensions,'peaks','Summits · 2–4',2,4);
 input(dimensions,'interior','Interior · 15–80%',15,80);
 input(dimensions,'flow','River · 6–24 m/km',6,24);
 input(dimensions,'pool','Lake · 40–80%',40,80);
 input(dimensions,'beach','Shore · 1–8%',1,8);
 const waterDefaults={flow:16,pool:60,beach:4};
 const description=make(side,'p',null,'','hint');
 const recipes=row(side),picker=make(side,'input','mountain-file');
 picker.type='file';picker.hidden=true;picker.accept='.json,application/json';
 const save=button(recipes,'mountain-save','Save terrain preset',()=>{
  if(!candidate)return;
  const a=make(root,'a'),url=URL.createObjectURL(new Blob([JSON.stringify(candidate.recipe)],{type:'application/json'}));
  a.download=candidate.recipe.name.replace(/[^a-z0-9_-]+/gi,'-')+'.mountain.json';
  a.href=url;a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
 });
 button(recipes,'mountain-load','Load terrain preset',()=>picker.click());
 const mode=select(tools,'mountain-view','Preview',[['relief','Relief'],['elevation','Elevation'],['cartographic','Cartographic']]);
 mode.onchange=paint;
 const trace=button(tools,'mountain-trace','Hide route highlight',()=>{
  marked=!marked;trace.textContent=marked?'Hide route highlight':'Highlight route';paint();
 });
 let marked=true,focus=-1,visit=-1,span=-1,lotIndex=-1,property=-1;
 const tour=button(tools,'mountain-property','Inspect property',()=>{
  const a=candidate?.terraces?.architecture;
  if(!a)return;
  lotIndex=span=visit=focus=-1;property=(property+1)%a.properties.length;paint();
 });
 tour.hidden=true;
 const inspectPlot=button(tools,'mountain-plot','Inspect lot',()=>{
  const list=candidate?.terraces?.lots;
  if(!list?.length)return;
  property=span=visit=focus=-1;lotIndex=(lotIndex+1)%list.length;paint();
 });
 inspectPlot.hidden=true;
 const crossing=button(tools,'mountain-bridge','Inspect bridge',()=>{
  const spans=candidate?.route?.branches?.filter(b=>b.deck);
  if(!spans?.length)return;
  property=lotIndex=visit=focus=-1;span=(span+1)%spans.length;paint();
 });
 crossing.hidden=true;
 const inspect=button(tools,'mountain-visit','Inspect estate',()=>{
  if(!candidate?.terraces?.estates?.length)return;
  property=lotIndex=span=focus=-1;visit=(visit+1)%candidate.terraces.estates.length;paint();
 });
 const district=button(tools,'mountain-focus','Inspect district',()=>{
  if(!candidate?.terraces)return;
  property=lotIndex=span=visit=-1;focus=(focus+1)%candidate.settlement.districts.length;paint();
 });
 const fit=button(tools,'mountain-fit','Full map',()=>{property=lotIndex=span=visit=focus=-1;paint();});
 button(tools,'mountain-reset','Restore defaults',()=>load(NW_MOUNTAIN_DEFAULTS));
 let timer,candidate=null,epoch=0;
 function report(text,error=false){message.textContent=text;message.classList.toggle('error',error);}
 function paint(){
  if(!candidate||frame.hidden||!canvas.clientWidth||!canvas.clientHeight)return;
  const w=canvas.width=canvas.clientWidth*2,h=canvas.height=canvas.clientHeight*2;
  const {plan}=candidate;
  const ctx=canvas.getContext('2d'),camera=nwFitCamera(plan.bounds,w,h);
  const properties=candidate.terraces?.estates,unit=properties||candidate.terraces?.hearts?' properties':' homes';
  inspect.textContent=visit<0?'Inspect estate':'Next estate';
  inspectPlot.textContent=lotIndex<0?'Inspect lot':'Next lot';
  tour.textContent=property<0?'Inspect property':'Next property';
  if(property>=0){
   const a=candidate.terraces.architecture,ps=a.properties[property].plot;
   const xs=ps.map(v=>v.x),ys=ps.map(v=>v.y);
   const x=Math.min(...xs),y=Math.min(...ys),dx=Math.max(...xs)-x,dy=Math.max(...ys)-y;
   camera.x=x+dx/2;camera.y=y+dy/2;camera.zoom=Math.min(w/(dx+10),h/(dy+10));
   stats.textContent=nwArchitectureLabel(a,property);
  }else if(lotIndex>=0){
   const list=candidate.terraces.lots,lot=list[lotIndex],ps=[...lot.plot,...lot.path];
   const xs=ps.map(v=>v.x),ys=ps.map(v=>v.y);
   const x=Math.min(...xs),y=Math.min(...ys),dx=Math.max(...xs)-x,dy=Math.max(...ys)-y;
   camera.x=x+dx/2;camera.y=y+dy/2;camera.zoom=Math.min(w/(dx+14),h/(dy+14));
   stats.textContent=nwPlotLabel(lot,lotIndex,list.length);
  }else if(span>=0){
   const b=candidate.route.branches.filter(x=>x.deck)[span],[a,z]=nwKingsSpan(b);
   const length=b.deck.toDistance-b.deck.fromDistance;
   camera.x=(a.x+z.x)/2;camera.y=(a.y+z.y)/2;
   camera.zoom=Math.min(w/(Math.abs(z.x-a.x)+40),h/(Math.abs(z.y-a.y)+40));
   stats.textContent='Bridge '+(span+1)+' of '+candidate.route.bridges+' · '+length.toFixed(1)+' m deck · '+b.width+' m wide';
  }else if(properties&&visit>=0){
   const e=properties[visit],xs=e.plot.map(v=>v.x),ys=e.plot.map(v=>v.y);
   const x=Math.min(...xs),y=Math.min(...ys),dx=Math.max(...xs)-x,dy=Math.max(...ys)-y;
   camera.x=x+dx/2;camera.y=y+dy/2;camera.zoom=Math.min(w/(dx+15),h/(dy+15));
   stats.textContent=NW_HILL_LORDS[e.kind]+' · '+e.height+' m · '+e.auxiliaries.length+' outbuildings'+nwEstateDescription(e);
  }else if(candidate.terraces&&focus>=0){
   const d=candidate.settlement.districts[focus],xs=d.polygon.outer.map(v=>v.x),ys=d.polygon.outer.map(v=>v.y);
   const x=Math.min(...xs),y=Math.min(...ys),dx=Math.max(...xs)-x,dy=Math.max(...ys)-y;
   camera.x=x+dx/2;camera.y=y+dy/2;camera.zoom=Math.min(w/(dx+50),h/(dy+50));
   stats.textContent=(d.heart?d.role+' · ':'')+'District '+(focus+1)+' · '+d.height+' m · '+candidate.terraces.counts[focus]+unit;
  }else if(candidate.terraces)stats.textContent=candidate.terraces.placed+' of '+candidate.recipe.homes+unit+' · '+candidate.recipe.lots+' lots';
  district.textContent=focus<0?'Inspect district':'Next district';
  const view={camera,width:w,height:h,architecture:nwRoofOptions()};
  const roofs=candidate.terraces?nwTerrainRoofs(candidate.canvas,view,candidate.worldId):null;
  nwDrawNative(ctx,plan,camera,w,h,null,null,null,null,null,[],nwEstateSurface(candidate.canvas),null,roofs,null,null,false,mode.value);
  if(marked&&span<0&&lotIndex<0&&property<0&&plan.roads.length){
   nwTracePass(ctx,plan.roads,camera,w,h);
   nwKingsTrace(ctx,candidate.route?.branches,camera,w,h);
  }
  nwDrawHearts(ctx,candidate.settlement,candidate.terraces,camera,w,h);
  nwDrawGrowth(ctx,candidate.settlement,candidate.terraces,camera,w,h);
  nwDrawPlots(ctx,lotIndex<0?candidate.terraces?.lots:[candidate.terraces.lots[lotIndex]],camera,w,h);
  if(candidate.settlement&&!candidate.terraces)nwDrawDistricts(ctx,candidate.settlement,camera,w,h);
 }
 function invalidate(){
  clearTimeout(timer);capacity(null);epoch++;candidate=null;property=lotIndex=span=visit=focus=-1;tour.hidden=true;inspectPlot.hidden=true;crossing.hidden=true;inspect.hidden=district.hidden=fit.hidden=true;use.disabled=save.disabled=true;
  stats.textContent=legend.textContent=details.textContent='';canvas.width=1;
 }
 function readRecipe(){
    const form=fields.form.value,profile=NW_SHATTERED_FORMS[form],wet=NW_NATURAL_FORMS[form],coast=['fjord','estuary'].includes(form);
    const p={...NW_MOUNTAIN_DEFAULTS};
    for(const [key,f] of Object.entries(fields))p[key]=f.type==='number'?f.valueAsNumber:f.value;
    if(profile)p.formatVersion=2;else delete p.interior;
    if(wet){p.formatVersion=3;if(!coast)delete p.beach;}
    else{delete p.flow;delete p.pool;delete p.beach;}
    if(p.form!=='range')p.peaks=NW_MOUNTAIN_DEFAULTS.peaks;
    if(route.value!=='none'){
     p.formatVersion=4;p.grade=grade.valueAsNumber;[p.travel,p.journey]=route.value.split('-');
    }
    if(siting.value!=='none'){
     if(!p.travel)throw Error('Choose a road or foot route for the settlement.');
     p.formatVersion=5;p.siting=siting.value;p.target=target.valueAsNumber;
    }
    if(lots.value!=='none'){p.formatVersion=6;p.lots=lots.value;p.homes=homes.valueAsNumber;}
    if(estate.value!=='none'){p.formatVersion=7;p.estate=estate.value;p.estates=estates.valueAsNumber;}
    if(split.checked)Object.assign(p,{baseVersion:p.formatVersion,formatVersion:8,waterSeed:inputs.water.valueAsNumber,
     civilizationSeed:inputs.civilization.valueAsNumber,locks:Object.fromEntries(NW_LANDSCAPE_LAYERS.map(k=>[k,locks[k].checked]))});
    const anchors=hearts.read();
    if(anchors.length)Object.assign(p,{heartBase:p.formatVersion,formatVersion:9,hearts:anchors});
    const network=roads.read();
    if(network.arteries)Object.assign(p,network,{formatVersion:10});
    const living=growth.read();
    if(living.growth)Object.assign(p,living,{growthBase:p.formatVersion,formatVersion:11});
    const surveyed=plots.read();
    if(surveyed.plots)Object.assign(p,surveyed,{plotBase:p.formatVersion,formatVersion:12});
    const designs=architects.read();
    if(designs.architecture)Object.assign(p,designs,{architectureBase:p.formatVersion,formatVersion:13});
    if(p.estates&&grounds.value==='great')Object.assign(p,{estateBase:p.formatVersion,formatVersion:14,grounds:true});
    return p;
 }
 function schedule(delay=160){
  if(lots.value==='none'){growth.load();plots.load();architects.load();}
  if(lots.value==='none'&&hearts.read().length){hearts.load();roads.load();}
  undoRoll.hidden=!priorSeeds;
  seeds.hidden=!split.checked;seedReport.textContent='';
  let unlocked=false;
  for(const k of NW_LANDSCAPE_LAYERS){
   const inactive=k==='water'&&!NW_NATURAL_FORMS[fields.form.value]||k==='civilization'&&siting.value==='none';
   locks[k].disabled=inactive;
   buttons[k].disabled=inputs[k].disabled=split.checked&&(inactive||locks[k].checked);
   if(!buttons[k].disabled)unlocked=true;
  }
  const active=NW_LANDSCAPE_LAYERS.filter(k=>!locks[k].disabled);
  const changing=active.filter(k=>!split.checked||!locks[k].checked);
  const states=NW_LANDSCAPE_LAYERS.map(k=>k+' · '+(!active.includes(k)?'off':!split.checked?'shared':locks[k].checked?'locked':'open'));
  hold.hidden=!active.includes('civilization')||!active.includes('water');
  hold.disabled=locks.terrain.checked&&locks.water.checked;
  impact.textContent=states.join('  /  ')+'. '+(!split.checked?'Switching to independent streams can change water and settlement. Preview first.':
   changing.includes('terrain')?'Reroll rebuilds land. Water, routes and lots adapt even with locked seeds.':
   changing.includes('water')?'Reroll preserves terrain. Routes and lots adapt to new water.':
   changing.length?'Reroll changes civilization only. Terrain and water stay in place.':'All active seeds locked. Direct edits still rebuild dependent layers.');
  roll.disabled=!unlocked;roll.textContent=split.checked?'Reroll unlocked':'Reroll seed';
  trace.hidden=route.value==='none';
  target.parentNode.hidden=siting.value==='none';
  homes.parentNode.hidden=lots.value==='none';
  grounds.parentNode.hidden=estates.parentNode.hidden=estate.value==='none';
  estateHint.hidden=grounds.parentNode.hidden||grounds.value!=='great';
  homes.parentNode.firstChild.textContent=estate.value==='none'&&!hearts.read().length?'Requested homes · 1–60':'Requested properties · 1–60';
  guide.textContent=hearts.read().length?'Civic plots take first choice, followed by estates and homes. District outlines show each heart’s influence.':estate.value!=='none'?'Estates get first choice of dry frontage. Each uses one property, including its outbuildings. Ordinary homes fill remaining space. Only the main building needs an entrance.':lots.value!=='none'?'Each home needs its own dry lot and a clear path to a level road or trail. Inspect districts to see roofs and entrances.':siting.value==='none'?'Choose a settlement to plan districts beside a route.':'Up to six districts of 40 squares each. One square reserves 10 × 10 m. Gold marks the center. Districts favor your preference where level approaches allow. Choose a lot size to add homes.';
  grade.parentNode.hidden=routeInfo.hidden=trace.hidden;grade.max=route.value.startsWith('road')?25:50;
  routeInfo.textContent=(route.value.startsWith('road')?'3.6 m road · 25% maximum grade. ':'1.6 m foot route · 50% maximum grade. ')+(route.value.endsWith('pass')?'Cross to the opposite side. Ranges use the saddle below the summits.':'Reach one summit, terrace or basin floor.')+' Routes avoid water.';
  invalidate();fields.peaks.parentNode.hidden=fields.form.value!=='range';
  const form=fields.form.value,profile=NW_SHATTERED_FORMS[form],cut=profile&&form!=='mesa';
  const wet=NW_NATURAL_FORMS[form],coast=form==='estuary'||form==='fjord';
  fields.flow.parentNode.hidden=fields.pool.parentNode.hidden=!wet;
  fields.beach.parentNode.hidden=!coast;
  fields.interior.parentNode.hidden=!profile;
  fields.rise.parentNode.firstChild.textContent=(wet?'Step':cut?'Drop':'Rise')+' · 1–100 m';
  description.textContent=wet?wet[1]+' River width scales with map length. Lake size is a share of the supporting shelf.'+(coast?' Shore reserves a strip of low ground as a share of map length.':''):(profile?profile[2]+'. Interior sets the '+(cut?'floor':'crown')+' width as a percentage of the outer contour. ':'')+'Angle runs counterclockwise from east.';
  report('Surveying terrain…');
  timer=setTimeout(()=>{
   try{
    const p=readRecipe();
    const next=nwMountainWorld(p),{survey,bands,flow}=next;
    candidate=next;capacity(next.planning);
    seedReport.textContent=next.summary.bands+' bands · '+next.summary.clearSquares+' clear squares · '+Math.round(next.summary.routeMetres)+' m route · '+next.summary.districts+' districts · '+next.summary.properties+' properties';
    stats.textContent=flow?flow.source+' m → '+flow.outlet+' m · '+flow.falls+' waterfalls · '+Number(flow.width.toFixed(2))+' m wide':bands.length+' bands · '+p.levels+' levels · '+p.rise*p.levels+(cut?' m deep':' m high');
    const sites=survey.cells.filter(c=>c.kind==='clear'&&(cut?c.heightMm<0:c.heightMm>0)).length;
    legend.textContent=flow?'Survey · '+survey.counts.clear+' clear squares of '+survey.size+' m across all levels. Check access and ledges in Terrain.':'Survey · '+sites+' whole '+survey.size+' m squares '+(cut?'below':'above')+' ground on a 20 × 20 grid. Use Terrain after opening for a finer survey.';
    if(next.route){
     const r=next.route;
     legend.textContent=Math.round(r.length)+' m route · '+r.ramps+' ramps · '+r.bends+' bends · steepest grade '+r.grade.toFixed(1)+'%. Red marks ramps and dark teal marks level roads.';
     report('Using this terrain replaces the open map with the previewed landscape and route.');
    }else report('Using this terrain replaces the open map. No roads or buildings are added.');
    if(next.settlement){
     const {districts,levels,sites,shortfall}=next.settlement,center=districts[0];
     const warning=p.siting==='waterfront'&&(center.waterSteps===null||center.waterSteps>2)?' No near-shore center found.':'';
     legend.textContent=sites+' of '+p.target+' squares · '+districts.length+' districts · '+levels+' elevations · center at '+center.height+' m · '+next.route.ramps+' ramps.'+warning;
     details.textContent=districts.map((d,i)=>(i+1)+' '+d.role+' · '+d.height+' m · '+d.sites+' squares').join(' / ');
     report((shortfall?'Short by '+shortfall+' squares. ':'')+'Using this plan replaces the open map with the landscape, route and editable districts.');
    }
    if(next.terraces){
     const {counts,shortfall,placed}=next.terraces;
     district.hidden=fit.hidden=false;
     details.textContent=next.settlement.districts.map((d,i)=>(i+1)+' · '+d.height+' m · '+counts[i]+' homes').join(' / ');
     legend.textContent=placed+' of '+p.homes+(p.estates?' properties · ':' homes · ')+placed+' lots · '+placed+' connected entrances. '+legend.textContent;
     report((shortfall?'Short by '+shortfall+' homes. Try smaller lots or a longer route. ':'')+'Using this terrain replaces the open map.');
    }
    if(next.terraces?.estates){
     const {estates:placed,estateShortfall,shortfall,counts}=next.terraces;
     inspect.hidden=!placed.length;
     const wings=placed.reduce((sum,e)=>sum+e.auxiliaries.length,0);
     details.textContent=counts.map((n,i)=>'District '+(i+1)+' · '+n+' properties').join(' / ');
     legend.textContent=placed.length+' of '+p.estates+' estates · '+wings+' outbuildings · '+legend.textContent;
     report((!placed.length?'No estate fits. Only ordinary homes are shown. ':estateShortfall?'Short by '+estateShortfall+' estates. ':'')+(shortfall?'Short by '+shortfall+' properties overall. ':'')+'Using this plan replaces the open map.');
    }
    if(next.terraces?.hearts){
     details.textContent=nwHeartReport(next.settlement,next.terraces);
     legend.textContent=p.hearts.length+(p.hearts.length===1?' heart':' hearts')+' · '+legend.textContent.replace(' homes',' properties');
     const t=next.terraces;
     const greens=t.hearts.filter(h=>h.kind==='green').length;
     if(greens)legend.textContent=legend.textContent.replace(t.placed+' lots',(t.placed+greens)+' lots including '+greens+' green plots');
     report('Placed '+t.placed+' of '+p.homes+' properties'+(p.estates?' and '+t.estates.length+' of '+p.estates+' requested estates within them':'')+'. Using this plan replaces the open map.');
    }
    if(next.route?.branches){
     crossing.hidden=!next.route.bridges;
     legend.textContent=nwKingsReport(next.route.branches)+' · '+next.terraces.placed+' of '+p.homes+' properties · '+Math.round(next.route.length)+' m network · '+next.route.ramps+' ramps'+(p.estates?' · '+next.terraces.estates.length+' of '+p.estates+' estates':'');
     details.textContent+=' · Orange approaches, teal streets, violet exits and gold bridge decks.';
    }
    if(p.growth)details.textContent+=' · '+nwGrowthReport(next.settlement,next.terraces);
    tour.hidden=!next.terraces?.architecture;
    if(p.architecture)details.textContent+=' · '+nwArchitectureReport(next.terraces.architecture);
    inspectPlot.hidden=!next.terraces?.lots?.length;
    if(p.plots)details.textContent+=' · '+nwPlotReport(next.terraces.lots);
    paint();use.disabled=save.disabled=false;
   }catch(error){invalidate();report(error.message,true);}
  },delay);
 }
 estate.onchange=()=>{
  if(estate.value!=='none'&&lots.value==='none')lots.value='village';
  lots.onchange();
 };
 grounds.onchange=()=>schedule();
 estates.oninput=()=>schedule();
 lots.onchange=()=>{
  if(lots.value==='none')estate.value='none';
  if(lots.value!=='none'&&siting.value==='none')siting.value='distributed';
  siting.onchange();
 };
 homes.oninput=()=>schedule();
 siting.onchange=()=>{
  if(siting.value==='none')estate.value=lots.value='none';
  if(siting.value!=='none'&&route.value==='none'){route.value='road-climb';grade.value=18;}
  schedule(0);
 };
 target.oninput=()=>schedule();
 route.onchange=()=>{if(route.value==='none')siting.value=lots.value=estate.value='none';grade.value=route.value.startsWith('road')?18:30;schedule(0);};
 grade.oninput=()=>schedule();
 function load(p){
  priorSeeds=null;
  hearts.load(p.hearts);roads.load(p.arteries);growth.load(p.growth);plots.load(p.plots);architects.load(p.architecture);
  split.checked=!!p.locks;
  for(const k of NW_LANDSCAPE_LAYERS){
   locks[k].checked=p.locks?.[k]??false;inputs[k].value=p[nwLandscapeKeys[k]]??p.seed;
  }
  grounds.value=p.grounds?'great':'classic';estate.value=p.estate??'none';estates.value=p.estates??1;
  lots.value=p.lots??'none';homes.value=p.homes??12;
  siting.value=p.siting??'none';target.value=p.target??72;
  grade.value=p.grade??18;
  route.value=p.travel?p.travel+'-'+p.journey:'none';
  for(const [key,f] of Object.entries(fields))f.value=p[key]??waterDefaults[key]??'';
  schedule(0);
 }
 for(const f of Object.values(fields))f.oninput=()=>schedule();
 fields.form.oninput=()=>{
  fields.interior.value=NW_SHATTERED_FORMS[fields.form.value]?.[1]??'';
  schedule();
 };
 picker.onchange=async()=>{
  const file=picker.files[0];picker.value='';if(!file)return;
  invalidate();const ticket=epoch;
  try{
   if(file.size>NW_LANDSCAPE_BYTES)throw Error('Terrain preset exceeds 144 KiB.');
   const text=await file.text();
   if(ticket===epoch){
    const recipe=nwMountainRecipe(JSON.parse(text));
    if(recipe.formatVersion>=15)openEarth(recipe);else load(recipe);
   }
  }catch(error){if(ticket===epoch)report('Cannot load preset. '+error.message,true);}
 };
 const observer=new ResizeObserver(paint);
 function stop(){observer.disconnect();invalidate();frame.hidden=true;}
 for(const [key,f] of Object.entries(fields))f.value=NW_MOUNTAIN_DEFAULTS[key]??waterDefaults[key]??'';
 return {stop,
  snapshot(){try{return nwMountainRecipe(readRecipe());}catch{return null;}},
  restore(p){load(p);invalidate();},
  open(p){
  enter();frame.hidden=false;observer.observe(canvas);if(p)load(p);else schedule(0);fields.form.focus();side.scrollTop=0;
 }};
}

// This draft has a separate lifetime from the town. Only the portable
// terrain recipe crosses the generation boundary, even after a town edit.
export function nwMountEarth({root,make,button,select,row,check,enter,leave,accept,close}){
 const frame=row(root,'frame'),top=row(frame,'top'),title=row(top,'title'),actions=row(top);
 frame.hidden=true;
 make(title,'small',null,'GENERATION STUDIO');
 make(title,'h2',null,'World generator');
 const generate=button(actions,'earth-generate','Generate world',()=>{
  const [land,water,plan,streets,parcels,houses]=crypto.getRandomValues(new Uint32Array(6));
  if(!lock.checked)seed.value=land;
  if(!waterLock.checked)waterSeed.value=water;
  if(!fixed.checked)regionSeed.value=plan;
  streetSeed.value=streets;parcelSeed.value=parcels;buildingSeed.value=houses;
  update();
 },'primary');
 button(actions,'earth-back','Standalone town',()=>{stop();leave();});
 button(actions,'earth-close','Close',close);
 const body=row(frame,'main'),side=row(body,'side'),view=row(body,'view');
 const tools=row(view,'tools'),stage=row(view,'stage'),canvas=make(stage,'canvas','earth-map');
 canvas.style.cursor='default';canvas.setAttribute('aria-label','Uninhabited terrain preview');
 const footer=make(view,'div');
 const stats=make(stage,'div','earth-stats','','stats'),legend=make(footer,'div','earth-legend','','legend');
 const bottom=row(frame,'bottom'),message=make(bottom,'div','earth-message','','summary');
 message.setAttribute('role','status');
 const display=select(tools,'earth-display','Preview',[['relief','Relief'],['elevation','Elevation'],['cartographic','Cartographic']]);
 display.onchange=paint;
 let draft=nwEarthPreset(),candidate=null,epoch=0,timer;
 const propertyDefaults={...NW_ARCHITECT_DEFAULTS,labels:true,share:35};
 let last={...draft,formatVersion:28,wildBase:27,wild:{seed:42,cover:75,farms:48},stage:25,baseVersion:17,width:2000,height:1600,
  water:{mode:'mixed',seed:42,width:12,count:0,lakes:0,coasts:0,shore:'natural',density:'moderate',locked:false},
  regionPlan:{count:0,pin:null,seed:42,locked:false,streetSeed:42,parcelSeed:42,buildingSeed:42,density:{0:100},architecture:propertyDefaults}};
 const survey=nwMountGreatSurvey({tools,footer,canvas,make,row,select,button,paint,found});
 const panel=row(body,'side');body.insertBefore(panel,view);panel.hidden=true;
 let base=null,site=null,original=null,pending=null;
 const ranges={Small:[720,560],Medium:[1200,960],Large:[2000,1600]};
 const layers=make(side,'div',null,null,'locks');
 layers.style.cssText='display:grid;gap:6px;padding:10px;margin:0 0 12px';
 const auto=check(layers,'earth-auto','Settlements',true);
 const roads=check(layers,'earth-highways','Regional roads',true);
 const localStreets=check(layers,'earth-local','Districts and local streets',true);
 const parcels=check(layers,'earth-parcels','Street-front parcels',true);
 const homes=check(layers,'earth-buildings','Buildings and rural homes',true);
 const landPanel=make(side,'section'),waterPanel=make(side,'section');
 make(landPanel,'strong',null,'Terrain');
 const shape=select(landPanel,'earth-form','Geography',Object.entries(nwEarthTypes));
 const size=select(landPanel,'earth-size','World size',[...Object.keys(ranges).map(k=>[k,k]),['Custom','Custom']]);
 const dimensions=row(landPanel,'grid');
 function number(parent,key,title,min,max){
  const input=make(make(parent,'label',null,title),'input','earth-'+key);
  input.type='number';input.min=min;input.max=max;input.step=1;input.oninput=()=>update(180);
  return input;
 }
 const width=number(dimensions,'width','Width (m)',240,6000),height=number(dimensions,'height','Height (m)',240,6000);
 const intensity=select(landPanel,'earth-intensity','Elevation intensity',[['low','Low'],['medium','Medium'],['high','High']]);
 const roughLabel=make(landPanel,'label',null,'Ruggedness'),percent=make(roughLabel,'output');
 const rough=make(roughLabel,'input','earth-roughness');rough.type='range';rough.min=0;rough.max=100;
 const seed=number(landPanel,'seed','Land seed',0,4294967295),line=row(landPanel);
 const lock=check(line,'earth-lock','Lock seed');
 const roll=button(line,'earth-roll','Reroll land',()=>{
  seed.value=nwRollLandscape(read(),'terrain').seed;update();
 });
 make(waterPanel,'strong',null,'Water');
 const mode=select(waterPanel,'earth-water','Waterways',[['none','None'],['mixed','Coast, lakes and rivers'],['rivers','Rivers'],['lakes','Lakes'],['coast','Coast']]);
 const wet=make(waterPanel,'div');
 const density=select(wet,'earth-density','Water amounts',[['exact','Exact counts'],['arid','Random · Arid'],['sparse','Random · Sparse'],['moderate','Random · Moderate'],['wet','Random · Wet'],['flooded','Random · Flooded']]);
 const shore=select(wet,'earth-shore','Coast shape',[['natural','Natural bays'],['peninsulas','Peninsulas'],['islands','Offshore islands']]);
 const rivers=row(wet,'grid');
 const count=number(rivers,'count','River channels',0,Number.MAX_SAFE_INTEGER),channelWidth=number(rivers,'channel','Width (m)',.01,NW_LIMITS.coordinate);
 channelWidth.step='any';
 const lakes=number(rivers,'lakes','Lakes',0,Number.MAX_SAFE_INTEGER),coasts=number(rivers,'coasts','Coasts',0,Number.MAX_SAFE_INTEGER);
 const legacy=make(wet,'p',null,'Replaying an earlier water preset. Changing amounts or coast shape upgrades its water layout.','hint');
 let replay=false;
 const upgrade=()=>{replay=false;update();};
 density.onchange=shore.onchange=upgrade;
 for(const input of [count,lakes,coasts,channelWidth])input.oninput=()=>{replay=false;update(180);};
 const waterSeed=number(wet,'water-seed','Water seed',0,4294967295),waterRow=row(wet);
 const waterLock=check(waterRow,'earth-water-lock','Lock water');
 const waterRoll=button(waterRow,'earth-water-roll','Reroll water',()=>{
  waterSeed.value=nwRollLandscape(read(),'water').water.seed;update();
 },'primary');
 mode.onchange=()=>{
  replay=false;
  if(mode.value==='lakes'&&(!channelWidth.value||!channelWidth.checkValidity()))channelWidth.value=12;
  update();
 };
 waterLock.onchange=()=>update();

 make(panel,'h2',null,'First settlement');
 const location=make(panel,'p','earth-location','','hint');
 const target=number(panel,'homes','Buildings',1,Number.MAX_SAFE_INTEGER);
 const seedTown=number(panel,'town-seed','Settlement seed',0,4294967295);
 target.value=20;seedTown.value=42;
 const lockTown=check(panel,'earth-town-lock','Lock settlement seed');
 const reroll=button(panel,'earth-town-roll','Reroll settlement',()=>{
  seedTown.value=nwRollLandscape(settledRecipe(),'civilization').founding.seed;previewTown();
 });
 const outcome=make(panel,'p','earth-outcome');
 outcome.setAttribute('role','status');
 make(panel,'p',null,'The settlement grows from your selected site. Streets stay on its level and avoid water. Changing the settlement seed keeps this terrain and water.','hint');
 const overview=check(panel,'earth-overview','Show whole map');overview.onchange=paint;
 button(panel,'earth-return','Back to survey',returnToSurvey);
 target.oninput=seedTown.oninput=()=>previewTown(240);
 lockTown.onchange=()=>previewTown();
 const region=make(side,'section');region.hidden=true;
 for(const group of [waterPanel,region])group.style.cssText='border-top:1px solid var(--rule);padding-top:12px;margin-top:14px';
 let regional=false,pin=null,streetDraft=null;
 auto.onchange=()=>{
  if(auto.checked)beginPlan(pin);
  else returnToSurvey();
 };
 const anchor=button(tools,'earth-pin','Plan around selection',()=>{
  const s=survey.selected();
  if(s)beginPlan([s.x,s.y]);
  else message.textContent='Select a clear square in the settlement survey first.';
 });
 anchor.hidden=true;
 make(region,'strong',null,'Settlements');
 const kingdom=check(region,'earth-kingdom','Regional hubs and connecting routes',true);
 kingdom.onchange=()=>previewPlan();
 const places=number(region,'places','Settlements',1,Number.MAX_SAFE_INTEGER);
 places.placeholder='Automatic';
 const regionSeed=number(region,'region-seed','Plan seed',0,4294967295);
 regionSeed.value=42;
 const fixed=check(region,'earth-region-lock','Lock plan seed');
 const shuffle=button(region,'earth-region-roll','Reroll plan',()=>{
  regionSeed.value=nwRollLandscape(regionRecipe(),'civilization').regionPlan.seed;previewPlan();
 });
 const release=button(region,'earth-release','Unpin center',()=>{pin=null;previewPlan();});

 const streetTools=make(region,'div','earth-street-tools');
 make(streetTools,'strong',null,'Local streets');
 const streetSeed=number(streetTools,'street-seed','Local street seed',0,4294967295);
 streetSeed.value=42;streetSeed.oninput=()=>previewPlan(210);
 button(streetTools,'earth-street-roll','Reroll local streets',()=>{
  const value=globalThis.crypto.getRandomValues(new Uint32Array(1))[0];
  streetSeed.value=value===streetSeed.valueAsNumber?(value+1)>>>0:value;previewPlan();
 });
 const focus=select(tools,'earth-focus','Inspect',[['0','Whole region']]);
 focus.parentNode.hidden=true;
 let levels={0:100};
 const densityPanel=row(tools);densityPanel.style.flex="1 0 195px";
 densityPanel.hidden=true;
 const caption=make(densityPanel,'label',null,'Settlement density');
 const percentLabel=make(caption,'output','earth-population-value');
 const population=make(caption,'input','earth-population');
 population.type='range';population.min=0;population.max=100;population.step=1;
 population.style.cssText='min-width:150px;margin:4px 0 0';
 const resetLevel=button(densityPanel,'earth-population-reset','Use default',()=>{
  delete levels[focus.value];syncDensity();previewPlan();
 });
 function syncDensity(){
  const id=Number(focus.value),custom=id&&Object.hasOwn(levels,id);
  const value=levels[id]??levels[0];
  caption.firstChild.textContent=id?'Settlement density ':'Default density ';
  percentLabel.textContent=value+'%';
  population.value=value;population.setAttribute('aria-valuetext',value+'% of eligible parcels');
  resetLevel.hidden=!custom;
 }
 const civicReport=make(region,'p','earth-civic');
 const service=make(tools,'span','earth-service');
 function showService(){
  const civ=candidate?.summary.buildings?.civilization;
  const town=civ?.[Number(focus.value)-1];
  civicReport.textContent=town?[...Object.keys(town.uses),...town.landmarks].join(' · '):
   civ?civ.reduce((n,t)=>n+t.landmarks.length,0)+' civic landmarks · Inspect a settlement for districts and landmarks.':'';
  civicReport.hidden=!civicReport.textContent;
  const c=candidate?.summary.regionPlan?.centers[Number(focus.value)-1];
  service.textContent=c?.purpose&&!c.hub?'Served by '+c.servedBy+' · '+c.distance+' m by road':'';
 }
 focus.onchange=()=>{syncDensity();showService();paint();};
 population.oninput=()=>{
  levels[focus.value]=population.valueAsNumber;
  syncDensity();previewPlan(180,true);
 };
 const localResult=make(streetTools,'p','earth-streets');
 localResult.setAttribute('role','status');
 const parcelTools=make(streetTools,'div','earth-parcel-tools');
 make(parcelTools,'strong',null,'Parcels');
 const parcelSeed=number(parcelTools,'parcel-seed','Parcel seed',0,4294967295);
 parcelSeed.value=42;parcelSeed.oninput=()=>previewPlan(210);
 button(parcelTools,'earth-parcel-roll','Reroll parcels',()=>{
  const value=globalThis.crypto.getRandomValues(new Uint32Array(1))[0];
  parcelSeed.value=value===parcelSeed.valueAsNumber?(value+1)>>>0:value;previewPlan();
 });
 const parcelResult=make(parcelTools,'p','earth-parcel-result');
 parcelResult.setAttribute('role','status');
 const homeTools=make(parcelTools,'div','earth-building-tools');
 const buildingSeed=number(homeTools,'building-seed','Building seed',0,4294967295);
 buildingSeed.value=42;buildingSeed.oninput=()=>previewPlan(210);
 button(homeTools,'earth-building-roll','Reroll buildings',()=>{
  const [value]=crypto.getRandomValues(new Uint32Array(1));
  buildingSeed.value=value===buildingSeed.valueAsNumber?(value+1)>>>0:value;previewPlan();
 });
 const character=check(homeTools,'earth-character','Local architecture and civic landmarks',true);
 character.onchange=()=>previewPlan();
 const signPreview=check(homeTools,'earth-signs','Preview trade signs when inspecting',false);
 signPreview.onchange=()=>paint();
 const properties=nwArchitecturePanel(homeTools,make,button,select,'earth',()=>previewPlan(220));
 properties.load(propertyDefaults);
 roads.onchange=localStreets.onchange=parcels.onchange=homes.onchange=()=>previewPlan();
 const result=make(region,'p','earth-region-result');
 result.setAttribute('role','status');
 const roadInfo=make(region,'p','earth-road-info','','hint');

 const wildOn=check(region,'earth-wild','Wilderness and farmland',true);
 const wildBox=make(region,'div','earth-wild-tools');
 const wildSeed=number(wildBox,'wild-seed','Countryside seed',0,4294967295);
 function wildSlider(key,title){
  const label=make(wildBox,'label',null,title+' '),out=make(label,'output');
  const input=make(label,'input','earth-'+key);
  input.type='range';input.min=0;input.max=100;
  input.oninput=()=>{out.textContent=input.value+'%';previewPlan(220);};
  return value=>{if(value!==undefined){input.value=value;out.textContent=value+'%';}return input.valueAsNumber;};
 }
 const cover=wildSlider('cover','Wild cover'),farms=wildSlider('farms','Farmland');
 wildOn.onchange=()=>previewPlan();wildSeed.oninput=()=>previewPlan(220);
 button(wildBox,'earth-wild-roll','Reroll countryside',()=>{
  wildSeed.value=crypto.getRandomValues(new Uint32Array(1))[0];previewPlan();
 });
 const wildResult=make(wildBox,'p','earth-wild-result');
 const grove=select(wildBox,'earth-grove','Local scenery',[]);
 let groveSeeds={},protectedBands=new Set();
 const changeGrove=button(wildBox,'earth-grove-roll','Reroll selected grove',()=>{
  if(!grove.value)return;
  groveSeeds[grove.value]=crypto.getRandomValues(new Uint32Array(1))[0];previewPlan();
 });
 const restoreGroves=button(wildBox,'earth-grove-reset','Clear local rerolls',()=>{groveSeeds={};previewPlan();});
 grove.onchange=()=>{changeGrove.disabled=!grove.value;paint();};
 const sculptOn=check(region,'earth-sculpt','Ease steep ramps by reshaping terrain');
 const sculptBox=make(region,'div','earth-sculpt-tools');
 make(sculptBox,'p',null,'Only generated contours can change. Roads and buildings stay in place. Protect a contour to keep its elevation.');
 const gradeGoal=number(sculptBox,'grade-goal','Target grade (%)',1,100);
 const cutHeight=number(sculptBox,'cut-height','Max height change (m)',0,100000);
 const cutArea=number(sculptBox,'cut-area','Max total area (m²)',0,Number.MAX_SAFE_INTEGER);
 const wetCuts=check(sculptBox,'earth-wet-cuts','Allow changes under water and recalculate falls');
 wetCuts.onchange=()=>previewPlan();
 const contour=select(sculptBox,'earth-contour','Inspect contour',[]);
 const guardBand=check(sculptBox,'earth-protect','Protect this contour');
 const sculptResult=make(sculptBox,'p','earth-sculpt-result');
 function syncGuard(){
  guardBand.checked=protectedBands.has(contour.value);guardBand.disabled=!contour.value;
 }
 guardBand.onchange=()=>{
  if(guardBand.checked)protectedBands.add(contour.value);else protectedBands.delete(contour.value);
  previewPlan();
 };
 contour.onchange=()=>{syncGuard();paint();};
 sculptOn.onchange=()=>previewPlan();
 gradeGoal.oninput=cutHeight.oninput=cutArea.oninput=()=>previewPlan(240);
 function showSculpt(){
  const choice=grove.value,band=contour.value,s=candidate.summary.sculpt;
  grove.replaceChildren(new Option('Choose a grove',''));
  for(const g of candidate.wilderness?.sources??[])grove.add(new Option(g.name+(Object.hasOwn(groveSeeds,g.key)?' · rerolled':''),g.key));
  grove.value=choice;changeGrove.disabled=!grove.value;
  restoreGroves.disabled=!Object.keys(groveSeeds).length;
  contour.replaceChildren(new Option('Show changed contours',''));
  for(const b of candidate.bands)contour.add(new Option(b.name+(protectedBands.has(b.name)?' · protected':''),b.name));
  contour.value=band;syncGuard();
  if(s){
   sculptResult.textContent=s.changes.length+' contours changed · '+s.area+' m² · '+s.remaining+' ramps above target. '+
    s.changes.map(c=>c.name+' from '+c.from+' to '+c.to+' m rise').join(' · ');
   const skipped=Object.entries(s.skipped).filter(([,n])=>n).map(([k,n])=>n+' '+({protected:'protected',water:'touching water',area:'over area limit',nested:'overlapping another change'})[k]);
   if(skipped.length)sculptResult.textContent+=' Skipped '+skipped.join(', ')+'.';
   if(s.missing)wildResult.textContent+=' · '+s.missing+' local rerolls unavailable';
  }
 }
 const list=make(region,'div','earth-centers');
 list.style.cssText='font-size:13px;line-height:1.6;max-height:26vh;overflow:auto';
 places.oninput=regionSeed.oninput=()=>previewPlan(210);
 fixed.onchange=()=>previewPlan();
 function regionRecipe(){
  const streets=roads.checked&&localStreets.checked;
  const populate=streets&&parcels.checked&&homes.checked;
  const designs=populate?properties.read():{};
  const custom=streets&&parcels.checked&&(levels[0]!==100||Object.keys(levels).length>1);
  const stage=designs.architecture?25:populate?24:custom?23:streets?(parcels.checked?22:21):roads.checked?20:19;
  const physical=nwRegionRecipe({...draft,...(kingdom.checked&&roads.checked?{formatVersion:stage===25&&character.checked?27:26,stage}:{formatVersion:stage}),baseVersion:draft.formatVersion,regionPlan:{
   ...designs,...(populate?{buildingSeed:buildingSeed.valueAsNumber}:{}),
   ...(custom||populate?{density:levels}:{}),
   ...(streets&&parcels.checked?{parcelSeed:parcelSeed.valueAsNumber}:{}),
   ...(streets?{streetSeed:streetSeed.valueAsNumber}:{}),
   count:places.value===''&&!places.validity.badInput?0:places.checkValidity()?places.valueAsNumber:NaN,
   seed:regionSeed.valueAsNumber,locked:fixed.checked,pin}});
  const prior=wildOn.checked?nwRegionRecipe({...physical,formatVersion:28,wildBase:physical.formatVersion,
   wild:{seed:wildSeed.valueAsNumber,cover:cover(),farms:farms()}}):physical;
  const groves=wildOn.checked?{...groveSeeds}:{};
  if(!sculptOn.checked&&!Object.keys(groves).length)return prior;
  return nwRegionRecipe({...prior,formatVersion:29,sculptBase:prior.formatVersion,sculpt:{
   grade:gradeGoal.valueAsNumber,water:wetCuts.checked,area:sculptOn.checked?cutArea.valueAsNumber:0,
   height:sculptOn.checked?cutHeight.valueAsNumber:0,protect:[...protectedBands],groves}});

 }
 function beginPlan(point){
  if(!candidate||regional||site)return;
  focus.value=0;pin=point;base=candidate;regional=true;
  original=[stats.textContent,legend.textContent,message.textContent];
  panelMode(true);previewPlan();
 }
 function previewPlan(delay=0,adjusting=false){
  if(!base)return;
  clearTimeout(timer);const ticket=++epoch;
  candidate=null;save.disabled=use.disabled=shuffle.disabled=true;regionSeed.disabled=fixed.checked;release.hidden=!pin;
  const building=roads.checked,streets=building&&localStreets.checked;
  sculptBox.hidden=!sculptOn.checked;sculptResult.textContent='';
  wildBox.hidden=!wildOn.checked;wildResult.textContent='';
  character.disabled=!kingdom.checked||!properties.read().architecture;
  kingdom.disabled=!building;localStreets.disabled=!building;streetTools.hidden=!streets;localResult.textContent='';
  homes.disabled=!streets||!parcels.checked;homeTools.hidden=!homes.checked;
  parcels.disabled=!streets;parcelTools.hidden=!parcels.checked;parcelResult.textContent='';
  civicReport.hidden=true;service.textContent='';focus.parentNode.hidden=!streets;
  densityPanel.hidden=!streets||!parcels.checked;

  canvas.setAttribute('aria-label',streets?'Districts and local streets':building?'Regional road network':'Proposed settlement reserves and links');
  roadInfo.textContent=building?'Tracing roads and checking crossings…':'Solid lines follow clear ground. Dashed links need investigation. Applying creates editable settlement reserves only.';
  message.textContent='Surveying land…';stats.textContent=legend.textContent=result.textContent='';
  list.replaceChildren();if(!adjusting)canvas.getContext('2d').clearRect(0,0,canvas.width,canvas.height);
  timer=setTimeout(()=>{
   if(ticket!==epoch)return;
   try{
    const p=regionRecipe();shuffle.disabled=fixed.checked;
    // Discard the cached street draft whenever terrain or water changes.
    candidate=nwRegionalDraft(base,p,streetDraft??={});
    const wild=candidate.summary.wild;
    if(wild)wildResult.textContent=wild.patches+' patches · '+wild.instances+' trees, shrubs and rocks'+
     (wild.patches<wild.available?' · Reduced to fit map capacity':'');
    showSculpt();
    const {centers,links,reason,requested,spacing}=candidate.summary.regionPlan;
    const gaps=links.filter(l=>l.kind==='unresolved').length;
    stats.textContent=centers.length+' of '+requested+' settlements · '+spacing+' m survey';
    result.textContent=centers.length+' settlements · '+(links.length-gaps)+' level links · '+gaps+' unresolved';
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
     for(const c of centers){
      list.children[c.id-1].textContent+=' · '+c.purpose+(c.hub?'':' · served by '+c.servedBy+' ('+c.distance+' m by road)');
     }
    }
    if(streets){
     const d=candidate.summary.local,selected=focus.value;
     focus.replaceChildren(new Option('Whole region','0'));
     for(const c of centers)focus.add(new Option(c.id+' · '+c.role+(c.purpose?' · '+c.purpose:''),String(c.id)));
     if(Number(selected)<=centers.length)focus.value=selected;
     syncDensity();showService();
     localResult.textContent=d.districts+' districts · '+d.streets+' local streets · '+(d.length/1000).toFixed(2)+' km';
     roadInfo.textContent='Brown streets · Teal highways · Gold bridges · Purple ramps. Choose a settlement under Inspect.';
     if((p.wildBase??p.sculptBase??p.formatVersion)>=26){
      roadInfo.textContent+=' Gold ring marks the capital. Brown markers are hubs. Red markers lie outside the network of center 1.';
     }
     if(d.scale>1)message.textContent+=' Street spacing increased to fit this map.';
     if(d.missing.length)message.textContent+=' No local street fit at '+d.missing.join(', ')+'.';
     if(centers.length===1&&d.streets&&!reason)message.textContent='Local streets only. No regional connection needed.';
     if(candidate.summary.parcels){
      const {count,available,counts,eligible=counts}=candidate.summary.parcels;
      const capacity=eligible.reduce((n,v)=>n+v,0);
      parcelResult.textContent=count+' street-front parcels · '+counts.filter(Boolean).length+' of '+centers.length+' settlements served';
      stats.textContent+=' · '+count+' parcels';
      for(const [i,item] of [...list.children].entries())item.textContent+=' · '+counts[i]+'/'+eligible[i]+' lots · '+(levels[i+1]??levels[0])+'%';
      const houses=candidate.summary.buildings;
      if(houses){
       stats.textContent+=' · '+(houses.count+(houses.wings??0))+' buildings';
       parcelResult.textContent+=' · '+(houses.count-houses.rural)+' on lots · '+houses.rural+' rural';
       if(houses.families){
        parcelResult.textContent+=' · '+houses.compounds+' compounds including '+houses.estates+' great estates · '+houses.wings+' outbuildings · '+houses.signs+' trade signs';
        if(houses.expanded)parcelResult.textContent+=' · '+houses.expanded+' widened properties';
        if(houses.simplified)message.textContent+=' Some designs were simplified to preserve occupancy.';
       }
       for(const [i,item] of [...list.children].entries())item.textContent+=' · '+houses.counts[i]+' homes';
       if(houses.count<houses.available)message.textContent+=' Editor capacity allows '+houses.count+' of '+houses.available+' buildings.';
      }
      if(!available)message.textContent+=' No clear frontage fits this layout.';
      else if(capacity<available)message.textContent+=' Editor capacity allows '+capacity+' of '+available+' lots.';
      if(count<capacity)message.textContent+=' Density selects '+count+' of '+capacity+' eligible lots.';
     }
    }
    paint();save.disabled=use.disabled=false;
   }catch(e){candidate=null;roadInfo.textContent='';fail(e);}
  },delay);
 }
 const files=row(bottom);
 const save=button(files,'earth-save','Save preset',()=>{
  if(!candidate)return;
  const link=make(root,'a');link.download=(regional?'Region-'+candidate.recipe.regionPlan.seed:site?'Settlement-'+candidate.recipe.founding.seed:'Terrain-'+candidate.recipe.seed)+'.mountain.json';
  const url=link.href=URL.createObjectURL(new Blob([JSON.stringify(candidate.recipe)],{type:'application/json'}));
  link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
 });
 const picker=make(files,'input','earth-file');picker.type='file';picker.accept='.json,application/json';picker.hidden=true;
 button(files,'earth-load','Load preset',()=>picker.click());
 button(bottom,'earth-cancel','Cancel',close);
 const use=button(bottom,'earth-use','Use world',()=>{
  if(candidate&&!accept(candidate.bytes,JSON.stringify(candidate.recipe)))message.textContent='The open map changed. Reopen Generation Studio.';
 },'primary');
 function panelMode(on){
  panel.hidden=!site;side.hidden=!!site;region.hidden=!regional;survey.preview(on);
  auto.checked=regional;roads.disabled=!regional;localStreets.disabled=!regional||!roads.checked;
  parcels.disabled=localStreets.disabled||!localStreets.checked;
  homes.disabled=parcels.disabled||!parcels.checked;homeTools.hidden=!homes.checked;
  generate.hidden=!!site;focus.parentNode.hidden=densityPanel.hidden=true;anchor.hidden=on||!survey.selected();
  canvas.setAttribute('aria-label',site?'Settlement preview':regional?'Regional preview':'Uninhabited terrain preview');
 }
 function settledRecipe(){
  return nwFoundingRecipe({...draft,baseVersion:draft.formatVersion,formatVersion:18,
   founding:{x:site.x,y:site.y,target:target.valueAsNumber,seed:seedTown.valueAsNumber,locked:lockTown.checked}});
 }
 function found(s){
  if(!candidate||!s)return;
  base=candidate;site=s;
  original=[stats.textContent,legend.textContent,message.textContent];
  location.textContent='Site ('+s.x+', '+s.y+') m · '+s.height+' m elevation';
  overview.checked=false;panelMode(true);previewTown();
 }
 function previewTown(delay=0){
  clearTimeout(timer);const ticket=++epoch;
  candidate=null;save.disabled=use.disabled=reroll.disabled=true;seedTown.disabled=lockTown.checked;
  message.textContent='Planning streets and homes…';stats.textContent=legend.textContent=outcome.textContent='';
  canvas.getContext('2d').clearRect(0,0,canvas.width,canvas.height);
  timer=setTimeout(()=>{
   if(ticket!==epoch)return;
   try{
    const recipe=settledRecipe();reroll.disabled=recipe.founding.locked;
    candidate=nwFirstSettlement(base,recipe);
    const f=candidate.summary.founding;
    outcome.textContent=f.placed+' of '+f.requested+' buildings · '+f.streets+' street segments';
    stats.textContent=f.placed+' buildings · '+f.height+' m elevation';
    legend.textContent='Land '+draft.seed+(draft.water?' · Water '+draft.water.seed:'')+' · Settlement '+recipe.founding.seed;
    message.textContent=f.reason||'All homes have pedestrian access to the connected street network.';
    paint();save.disabled=use.disabled=false;
   }catch(e){candidate=null;use.disabled=save.disabled=true;fail(e);}
  },delay);
 }
 function returnToSurvey(){
  ++epoch;clearTimeout(timer);candidate=base;base=site=null;regional=false;
  panelMode(false);
  [stats.textContent,legend.textContent,message.textContent]=original;
  save.disabled=use.disabled=false;paint();
 }
 function read(){
  const land=nwReadEarth({...nwDryEarth(draft),form:shape.value,width:width.valueAsNumber,height:height.valueAsNumber,intensity:intensity.value,
   roughness:rough.valueAsNumber,seed:seed.valueAsNumber,locked:lock.checked});
  if(mode.value==='none')return land;
  const water={mode:mode.value,count:mode.value==='lakes'?0:count.valueAsNumber,width:channelWidth.valueAsNumber,
   seed:waterSeed.valueAsNumber,locked:waterLock.checked};
  if(replay)return nwReadWaterways({...land,formatVersion:16,water});
  const exact=density.value==='exact',coastal=['mixed','coast'].includes(mode.value);
  return nwReadWaterways({...land,formatVersion:17,water:{...water,count:exact?water.count:0,
   lakes:exact&&['mixed','lakes'].includes(mode.value)?lakes.valueAsNumber:0,coasts:exact&&coastal?coasts.valueAsNumber:0,
   density:density.value,shore:shore.value}});
 }
 function load(p){
  regional=false;pin=null;levels={0:100};
  pending=[19,20,21,22,23,24,25,26,27,28,29].includes(p.formatVersion)?nwRegionRecipe(p):p.formatVersion===18?nwFoundingRecipe(p):null;
  const sculpt=pending?.sculpt;
  sculptOn.checked=!!(sculpt?.height||sculpt?.area);
  wetCuts.checked=sculpt?.water??false;gradeGoal.value=sculpt?.grade??6;cutHeight.value=sculptOn.checked?sculpt.height:5;
  cutArea.value=sculptOn.checked?sculpt.area:100000;
  protectedBands=new Set(sculpt?.protect);groveSeeds={...sculpt?.groves};
  contour.value=grove.value='';
  wildOn.checked=!!pending?.wild;wildSeed.value=pending?.wild?.seed??42;
  cover(pending?.wild?.cover??75);farms(pending?.wild?.farms??48);
  if(pending?.regionPlan)p=nwPlanTerrain(pending);
  else if(pending)p=nwFoundingTerrain(pending);
  base=site=null;panelMode(false);
  draft=nwReadWaterways(p);replay=p.formatVersion===16;
  mode.value=p.water?.mode??'none';count.value=p.water?.count??2;channelWidth.value=p.water?.width??12;
  lakes.value=p.water?.lakes??1;coasts.value=p.water?.coasts??1;shore.value=p.water?.shore??'natural';density.value=p.water?.density??'exact';
  waterSeed.value=p.water?.seed??42;waterLock.checked=p.water?.locked??false;
  shape.value=p.form;intensity.value=p.intensity;seed.value=p.seed;lock.checked=p.locked;rough.value=p.roughness;
  width.value=p.width;height.value=p.height;
  size.value=Object.keys(ranges).find(k=>ranges[k][0]===p.width&&ranges[k][1]===p.height)??'Custom';
  update();
 }
 size.onchange=()=>{
  const dims=ranges[size.value];
  if(dims)[width.value,height.value]=dims;
  update();
 };
 shape.onchange=intensity.onchange=lock.onchange=()=>update();
 rough.oninput=()=>update(160);
 function invalidate(){
  streetDraft=null;survey.reset();++epoch;clearTimeout(timer);candidate=null;save.disabled=use.disabled=roll.disabled=true;
  stats.textContent='Updating terrain…';legend.textContent='';message.textContent='';
 }
 function fail(e){stats.textContent='Preview out of date';message.textContent=e.message;}
 function update(delay=0){
  // Changing land invalidates its survey and every downstream layer.
  // Never combine new controls with a stale terrain candidate.
  invalidate();base=null;auto.disabled=true;region.inert=true;focus.parentNode.hidden=true;
  if(regional){list.replaceChildren();result.textContent=localResult.textContent=roadInfo.textContent='';}
  dimensions.hidden=size.value!=='Custom';percent.textContent=rough.value+'%';
  rough.disabled=intensity.disabled=shape.value==='flat';
  seed.disabled=lock.checked;
  wet.hidden=mode.value==='none';legacy.hidden=!replay;
  const exact=density.value==='exact',coastal=['mixed','coast'].includes(mode.value);
  count.parentNode.hidden=!exact||mode.value==='lakes';channelWidth.parentNode.hidden=mode.value==='lakes';
  lakes.parentNode.hidden=!exact||!['mixed','lakes'].includes(mode.value);
  coasts.parentNode.hidden=!exact||!coastal;shore.parentNode.hidden=!coastal;
  waterSeed.disabled=waterLock.checked;waterRoll.disabled=true;
  timer=setTimeout(()=>{
   try{
    draft=read();waterRoll.disabled=!draft.water||draft.water.locked;roll.disabled=draft.locked||draft.form==='flat';
    candidate=nwMountainWorld(draft);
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
    auto.disabled=false;region.inert=false;
    if(regional){
     base=candidate;original=[stats.textContent,legend.textContent,message.textContent];
     previewPlan();return;
    }
    use.disabled=save.disabled=false;
    if(pending?.regionPlan){
     const a=pending.regionPlan,version=pending.wildBase??pending.sculptBase??pending.formatVersion,stage=pending.stage??version;
     character.checked=version===27;kingdom.checked=version>=26;roads.checked=stage>=20;
     properties.load(a.architecture);homes.checked=stage>=24;buildingSeed.value=a.buildingSeed??42;
     levels={...(a.density??{0:100})};parcels.checked=stage>=22;parcelSeed.value=a.parcelSeed??a.streetSeed??a.seed;
     localStreets.checked=stage>=21;streetSeed.value=a.streetSeed??a.seed;pending=null;
     places.value=a.count||'';regionSeed.value=a.seed;fixed.checked=a.locked;beginPlan(a.pin);
    }else if(pending){
     const f=pending.founding;pending=null;
     target.value=f.target;seedTown.value=f.seed;lockTown.checked=f.locked;
     found(survey.restore(candidate,f));
    }else paint();
   }catch(e){candidate=null;use.disabled=save.disabled=true;fail(e);}
  },delay);
 }
 function paint(){
  if(!candidate||frame.hidden||!canvas.clientWidth||!canvas.clientHeight)return;
  const w=canvas.width=canvas.clientWidth*2,h=canvas.height=canvas.clientHeight*2,ctx=canvas.getContext('2d');
  const x=draft.width/2,y=draft.height/2,camera=nwFitCamera({minX:-x,maxX:x,minY:-y,maxY:y},w,h);
  const detail=candidate.summary.local&&candidate.summary.regionPlan.centers[Number(focus.value)-1];
  if(detail){
   const pad=detail.reach*1.12;
   Object.assign(camera,nwFitCamera({minX:detail.x-pad,minY:detail.y-pad,maxX:detail.x+pad,maxY:detail.y+pad},w,h));
  }
  const local=site&&!overview.checked;
  if(local){
   const b=candidate.summary.founding.bounds,pad=Math.max(8,.1*Math.max(b.maxX-b.minX,b.maxY-b.minY));
   Object.assign(camera,nwFitCamera({minX:b.minX-pad,minY:b.minY-pad,maxX:b.maxX+pad,maxY:b.maxY+pad},w,h));
  }
  const styled=candidate.propertyCanvas;
  const roofs=styled?nwTerrainRoofs(styled,{camera,width:w,height:h,architecture:nwRoofOptions()},candidate.worldId):null;
  const wild=candidate.wilderness;
  const scenery=wild?target=>nwDrawScatterInstances(target,wild.instances,wild.project,{camera,width:w,height:h}):null;
  nwDrawNative(ctx,candidate.plan,camera,w,h,null,null,null,null,wild?.palette??null,[],nwEstateSurface(styled),null,roofs,scenery,null,false,display.value);
  if(local)return;
  if(site){
   const b=candidate.summary.founding.bounds,z=camera.zoom;
   ctx.save();ctx.strokeStyle='#9e471d';ctx.lineWidth=3;
   ctx.strokeRect(w/2+b.minX*z-8,h/2-b.maxY*z-8,(b.maxX-b.minX)*z+16,(b.maxY-b.minY)*z+16);
   ctx.restore();
  }
  if(regional){
   const {centers,links}=candidate.summary.regionPlan;
   const pos=(x,y)=>nwWorldToScreen({x,y},camera,w,h);
   ctx.save();ctx.lineWidth=4;
   const network=candidate.summary.highways;
   const outline=(points,color)=>{
    ctx.beginPath();for(const q of points){const v=pos(q.x,q.y);ctx.lineTo(v.x,v.y);}
    ctx.closePath();ctx.strokeStyle=color;ctx.stroke();
   };
   if(sculptOn.checked)for(const b of candidate.bands){
    if(contour.value===b.name)outline(b.outer,protectedBands.has(b.name)?'#163ba3':'#bb2854');
    else if(!contour.value&&candidate.summary.sculpt?.changes.some(c=>c.name===b.name))outline(b.outer,'#bb2854');
   }
   const patch=wild?.sources.find(g=>g.key===grove.value);
   if(patch)outline(patch.operations[0].shape.polygons[0].outer,'#bb2854');
   if(!styled&&candidate.summary.local){
    const colors=['#c478423f','#4f998342','#dbb44b45','#9673b240','#5d86bc45'];
    let i=0;
    for(const a of candidate.plan.areas)if(a.kind==='region'){
     ctx.beginPath();
     for(const q of a.polygons[0].outer){const p=pos(q.x,q.y);ctx.lineTo(p.x,p.y);}
     ctx.closePath();ctx.fillStyle=colors[i++%colors.length];ctx.fill();
     ctx.strokeStyle='#725a3c99';ctx.lineWidth=2;ctx.stroke();
    }
   }
   if(!styled&&candidate.summary.parcels){
    for(const a of candidate.plan.areas)if(a.kind==='parcel'){
     ctx.beginPath();
     for(const q of a.polygons[0].outer){const p=pos(q.x,q.y);ctx.lineTo(p.x,p.y);}
     ctx.closePath();ctx.fillStyle='#fff4c8cc';ctx.fill();
     ctx.strokeStyle='#725426';ctx.lineWidth=detail?2:1;ctx.stroke();
    }
   }
   if(!styled&&network){
    for(const road of [...candidate.plan.roads,...candidate.plan.paths.filter(e=>e.kind==='bridgeSpan')]){
     ctx.strokeStyle=road.incline?'#834d96':road.kind==='bridgeSpan'?'#cf7912':road.width<5?'#865431':'#244d50';
     ctx.lineWidth=Math.max(road.width<5?2:4,road.width*camera.zoom);
     ctx.beginPath();
     for(const q of road.points){const p=pos(q.x,q.y);ctx.lineTo(p.x,p.y);}
     ctx.stroke();
    }
   }
   if(!styled&&candidate.summary.buildings){
    ctx.strokeStyle='#634327';ctx.lineWidth=Math.max(1,camera.zoom);
    for(const path of candidate.plan.paths)if(path.kind==='accessPath'){
     ctx.beginPath();
     for(const q of path.points){const p=pos(q.x,q.y);ctx.lineTo(p.x,p.y);}
     ctx.stroke();
    }
    ctx.fillStyle='#aa6542';ctx.lineWidth=1;
    for(const a of candidate.plan.areas)if(a.kind==='building'){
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
   if(detail&&(signPreview.checked||candidate.landmarks?.size)&&candidate.propertyLabels){
    const rows=[];
    for(const a of candidate.plan.areas){
     const selected=candidate.landmarks?.has(a.id);
     if(!selected&&!signPreview.checked)continue;
     const text=candidate.propertyLabels.get(a.id);
     if(!text)continue;
     const points=a.polygons[0].outer.map(q=>pos(q.x,q.y)),xs=points.map(p=>p.x),ys=points.map(p=>p.y);
     const x=(Math.min(...xs)+Math.max(...xs))/2,y=(Math.min(...ys)+Math.max(...ys))/2;
     if(x>=0&&x<=w&&y>=0&&y<=h)rows.push({text,selected,point:{x,y},rise:Math.min(90,(Math.max(...ys)-Math.min(...ys))/2+22)});
    }
    if(candidate.landmarks)rows.sort((a,b)=>Number(b.selected)-Number(a.selected));
    nwDrawTradeSigns(ctx,rows,w,h);
   }
   ctx.setLineDash([]);ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold 22px sans-serif';
   for(const c of centers){
    const {x,y}=pos(c.x,c.y);
    if(detail)continue;
    ctx.fillStyle=candidate.summary.local?'#e4aa3911':'#e4aa3955';ctx.strokeStyle='#845615';ctx.lineWidth=2;
    ctx.beginPath();
    for(const q of c.outer){const p=pos(q.x,q.y);ctx.lineTo(p.x,p.y);}
    ctx.closePath();ctx.fill();ctx.stroke();
    const capital=c.role==='Capital',main=c.hub??(c.id===1);
    ctx.fillStyle=network?.disconnected.includes(c.id)?'#b73327':main?'#9c4428':'#173e38';
    ctx.beginPath();ctx.arc(x,y,capital?27:main?23:17,0,2*Math.PI);ctx.fill();
    if(capital){ctx.strokeStyle='#ffc656';ctx.lineWidth=5;ctx.stroke();}
    ctx.fillStyle='#fff';ctx.fillText(String(c.id),x,y);
   }
   ctx.restore();
  }else{
   survey.draw(ctx,candidate,camera);
   anchor.hidden=!!site||!survey.selected();
  }
  ctx.save();ctx.strokeStyle='#28463c88';ctx.lineWidth=2;ctx.setLineDash([10,8]);
  ctx.strokeRect(w/2-x*camera.zoom,h/2-y*camera.zoom,2*x*camera.zoom,2*y*camera.zoom);ctx.restore();
 }
 picker.onchange=async()=>{
  const file=picker.files[0];picker.value='';if(!file)return;
  const ticket=++epoch;clearTimeout(timer);save.disabled=use.disabled=true;
  try{
   if(file.size>NW_LANDSCAPE_BYTES)throw Error('Terrain preset exceeds 144 KiB.');
   const text=await file.text();
   if(ticket===epoch){
    const input=JSON.parse(text);
    if(![15,16,17,18,19,20,21,22,23,24,25,26,27,28,29].includes(input?.formatVersion))throw Error('Choose a terrain or settlement preset.');
    load(nwMountainRecipe(input));
   }
  }catch(e){if(ticket===epoch){save.disabled=use.disabled=!candidate;message.textContent=e.message;}}
 };
 const observer=new ResizeObserver(paint);
 function stop(){if(candidate)last=candidate.recipe;observer.disconnect();invalidate();frame.hidden=true;}
 return {stop,open(p=last){enter();frame.hidden=false;observer.observe(canvas);load(p);generate.focus();side.scrollTop=0;}};
}
