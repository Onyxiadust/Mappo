import {nwStudioSections,nwStudioSlider} from './studio-controls.js';
import {nwDiagnosticCodeIs} from './engine/world-diagnostic.js';
import {nwStudioShell} from './studio-shell.js';
import {nwPlanningGround} from './planning-ground.js';
import {nwWaterfront,nwBankCensus,nwMetropolis} from './waterfront.js';
import {nwEmptyCanvas} from './engine/world-canvas.js';
import {nwUpperArchitecture} from './upper-architecture.js';
import {nwCivicCenter} from './civic-centers.js';
import {NW_LANDSCAPE_BYTES,nwReadGenerationPack,nwDefaultCharter,nwValidateCharter} from './architecture-rules.js';
import {nwHeartTypes} from './kingdom.js';
import {nwReserveClimbs} from './royal-reservations.js';
import {nwMountainRoads} from './mountain-roads.js';
import {nwSettleShelves} from './terraces.js';
import {nwRoyalSurvey,nwMicroSurvey,NW_MICRO_LOTS} from './land-survey.js';
import {nwAutomaticTown,nwStartGeneration,nwPlanningPanel,nwCurrentPlan} from './generation-foundation.js';
import {nwMountDomain} from './preview-domain.js';
import {nwWorldPreset,nwMountEarth} from './mountains.js';
// The editor only receives the exact archive admitted for the displayed preview.
import {nwGeometryPointLocation,nwRoadTerminalDegrees,nwRoadCentreline,nwValidateRoadCorridorContact,nwGeometrySegmentsNear,nwGeometryPathHitsPolygons,nwWithTownTrialScan,nwGeometryWorldPolygons,nwValidateAreaShape} from './engine/world-geometry.js';
import {NW_ESTATE_GUILDS,NW_ESTATE_WINGS,NW_MASON_NAMES,nwBaseTownEngine} from './engine/town-generator.js';
import {nwCreateEditorHost,nwSecureNamespace,nwAppearanceDocumentCapabilities} from './engine/preview-host.js';
import {nwSerpentineRoads,nwArchitectShelves,nwReformTown,nwRebuildTown,nwLivingWatershed,nwFitShore,nwRiverTownPlan,nwValleyAxis,nwLivingDefaults,NW_EARTH_FORMS,nwSummitSurvey} from './river-town.js';
import {nwCreateStructureMeter} from './engine/world-structure.js';
import {nwDecodeNativeDocument,nwDecodeAssetPackText,nwExportAssetPack,NW_ARCHIVE_LIMITS} from './engine/world-archive.js';
import {nwFitCamera,nwWorldToScreen,nwScreenToWorld} from './engine/preview-renderer.js';
import {nwPngScene} from './preview-export.js';
import {nwComposePresentation,nwRenderPresentation} from './preview-scene.js';
import {NW_APP_VERSION} from './version.js';

export function nwGuildStudio(pack){
 const {engine,recipes}=nwReadGenerationPack(pack);
 const studio=nwCreateStudio(engine,pack,recipes);
 for(const key of Object.keys(recipes))studio.check(studio.start(key));
 return studio;
}
const nwOriginalStudio=nwCreateStudio(nwBaseTownEngine);
const nwStudioShapes={natural:'Natural',circle:'Circular',long:'Elongated',crescent:'Crescent',clusters:'Connected clusters',sprawl:'Irregular sprawl',drawn:'Draw a boundary'};
const nwStreetMixDefaults={main:8,local:5,alley:3,intersections:55,deadEnds:40};
function nwNewTownOptions(){
 return {shape:'natural',outline:[],compactness:50,scale:100,districts:{},forms:{},streets:null};
}
function nwSetStudioVersion(p,a){
 nwStudioBaseVersion(p,a);
 if(p.landscape){p.townVersion=p.formatVersion;p.formatVersion=Object.hasOwn(p.landscape,'metropolis')?58:Object.hasOwn(p.landscape,'riverlands')?57:Object.hasOwn(p.landscape,'serpentine')?56:Object.hasOwn(p.landscape,'kingdoms')?55:Object.hasOwn(p.landscape,'infillLand')?54:Object.hasOwn(p.landscape,'reform')?53:Object.hasOwn(p.landscape,'confluence')?52:Object.hasOwn(p.landscape,'riverKingdom')?51:Object.hasOwn(p.landscape,'watersheds')?50:Object.hasOwn(p.landscape,'consolidate')?49:Object.hasOwn(p.landscape,'reclaimYards')?48:Object.hasOwn(p.landscape,'architectShelves')?47:Object.hasOwn(p.landscape,'reconstruct')?46:Object.hasOwn(p.landscape,'livingStreets')?45:Object.hasOwn(p.landscape,'inhabitedValley')?44:Object.hasOwn(p.landscape,'mountainLinks')?43:Object.hasOwn(p.landscape,'decorativeAccessories')?42:Object.hasOwn(p.landscape,'organicCity')?41:Object.hasOwn(p.landscape,'neighborhood')?40:Object.hasOwn(p.landscape,'universal')?39:Object.hasOwn(p.landscape,'estateStage')?38:Object.hasOwn(p.landscape,'upperHouseholds')?37:Object.hasOwn(p.landscape,'upperMasons')?36:Object.hasOwn(p.landscape,'upperArchitecture')?35:Object.hasOwn(p.landscape,'civicCenter')?34:Object.hasOwn(p.landscape,'waterfront')?33:Object.hasOwn(p.landscape,'repairGaps')?32:Object.hasOwn(p.landscape,'fittedFrontage')?31:Object.hasOwn(p.landscape,'sharedClimbs')?30:Object.hasOwn(p.landscape,'reserveClimbs')?29:Object.hasOwn(p.landscape,'roadGrade')?28:Object.hasOwn(p.landscape,'hillside')?27:Object.hasOwn(p.landscape,'valleyInset')?26:Object.hasOwn(p.landscape,'winding')?25:Object.hasOwn(p.landscape,'density')?24:Object.hasOwn(p.landscape,'streams')?23:Object.hasOwn(p.landscape,'formation')?22:Object.hasOwn(p.landscape,'peaks')?21:Object.hasOwn(p.landscape,'spanX')?20:19;}
 else delete p.townVersion;
 return p;
}
function nwStudioBaseVersion(p,a){
 if(p.hearts){p.formatVersion=p.expansion?18:p.charter?17:p.household?(p.household.growth?16:p.household.guild?15:p.household.layout?14:p.household.driveway===false?13:12):p.masons?11:p.quarters?10:p.builders?9:p.landholders?8:p.frontier?7:p.forgotten?6:p.highways?5:4;p.generator=3;p.advanced=a;return p;}
 p.generator=2;
 const advanced=p.settings.target>192||a.shape!=='natural'||a.compactness!==50||a.scale!==100||
  Object.keys(a.districts).length||Object.keys(a.forms).length||a.streets;
 if(advanced){p.formatVersion=3;p.advanced=a;}
 else{p.formatVersion=p.pack?2:1;delete p.advanced;}
 return p;
}
function nwCheckTownOptions(p,registry,record,fail){
 const a=p.advanced;
 record(a,Object.keys(nwNewTownOptions()));
 const range=(x,min,max)=>Number.isSafeInteger(x)&&!Object.is(x,-0)&&x>=min&&x<=max;
 if(typeof a.shape!=='string'||!Object.hasOwn(nwStudioShapes,a.shape)||!range(a.compactness,0,100)||!range(a.scale,60,120))fail('Check the silhouette and building size.');
 const strategy=registry.roads[p.settings.pattern].strategy;
 if(a.shape!=='natural'&&['radial','concentric','linear'].includes(strategy))fail('Choose organic, grid, hybrid or branching streets for a shaped boundary.');
 if(!Array.isArray(a.outline)||a.outline.length>32||a.outline.some(pt=>!Array.isArray(pt)||pt.length!==2||!pt.every(n=>range(n,0,100))))fail('Use up to 32 points inside the drawing area.');
 if(a.shape==='drawn'){
  if(a.outline.length<3)fail('Click at least three corners to close the boundary.');
  const outer=a.outline.map(([x,y])=>({x,y}));
  if(outer.reduce((t,p,i)=>{const q=outer[(i+1)%outer.length];return t+p.x*q.y-q.x*p.y;},0)<0)outer.reverse();
  try{nwValidateAreaShape({geometry:{kind:'area',polygons:[{outer,holes:[]}]}},nwCreateStructureMeter());}
  catch{fail('Draw a simple outline without crossings or duplicate corners.');}
 }else if(a.outline.length)fail('Clear the unused outline.');
 for(const key of ['districts','forms']){
  const weights=a[key];
  record(weights,Object.keys(registry[key]),true);
  if(!Object.values(weights).every(v=>range(v,1,100)))fail('Use whole weights from 1 to 100.');
  if(Object.keys(weights).length&&p.settings[key==='districts'?'mode':'form']!=='mixed')fail('Choose Mixed to use custom proportions.');
 }
 if(a.streets!==null){
  const h=a.streets;
  record(h,Object.keys(nwStreetMixDefaults));
  if(!range(h.main,6,8)||!range(h.local,4,6)||!range(h.alley,2,3)||!range(h.intersections,0,100)||!range(h.deadEnds,0,100))fail('Check road widths and junction choices.');
 }
}

function nwStudioFor(p){
 return p?.formatVersion===2||[3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34,35,36,37,38,39,40,41,42,43,44,45,46,47,48,49,50,51,52,53,54,55,56,57,58].includes(p?.formatVersion)&&Object.hasOwn(p,'pack')?nwGuildStudio(p.pack):nwOriginalStudio;
}
export const nwStudioLayers=nwOriginalStudio.layers;
export const nwStudioDefaults=nwOriginalStudio.defaults;
export const nwStudioContract=nwOriginalStudio.contract;
export function nwCurrentTownContract(){
 const contract=nwStudioContract();
 for(const p of Object.values(contract.presets)){
  p.townVersion=p.formatVersion;p.formatVersion=58;p.landscape=nwMetropolisDefaults();
 }
 return {...contract,formatVersion:58};
}
export function nwCurrentTownPreset(p){
 if(p?.formatVersion!==58)throw Error('Choose a current Town v58 preset. Older town presets are retired. Editable maps still open normally.');
 return nwCheckStudioPreset(p);
}
export function nwCheckStudioPreset(p){return nwStudioFor(p).check(p);}
export const nwSettlerDefaults=()=>({...nwLivingDefaults(),hillside:20,summit:10});
export const nwMountainRoadDefaults=()=>({...nwSettlerDefaults(),roadGrade:24});
export const nwReservationDefaults=()=>({...nwMountainRoadDefaults(),reserveClimbs:true});
export const nwClimbingDefaults=()=>({...nwReservationDefaults(),sharedClimbs:true});
export const nwFrontageDefaults=()=>({...nwClimbingDefaults(),fittedFrontage:true});
export const nwRepairDefaults=()=>({...nwFrontageDefaults(),repairGaps:true});
export const nwWaterfrontDefaults=()=>({...nwRepairDefaults(),waterfront:true});
export const nwCivicDefaults=()=>({...nwWaterfrontDefaults(),civicCenter:'auto'});
export const nwLivingHouseDefaults=()=>({...nwHeightMasonDefaults(),upperHouseholds:60});
export const nwGreatHeightDefaults=()=>({...nwLivingHouseDefaults(),estateStage:3});
export const nwUniversalDefaults=()=>({...nwGreatHeightDefaults(),universal:true});
export const nwNeighborhoodDefaults=()=>({...nwUniversalDefaults(),neighborhood:true});
export const nwOrganicCityDefaults=()=>({...nwNeighborhoodDefaults(),organicCity:true});
export const nwDecorativeCityDefaults=()=>({...nwOrganicCityDefaults(),decorativeAccessories:true});
export const nwLinkedCityDefaults=()=>({...nwDecorativeCityDefaults(),mountainLinks:true});
export const nwInhabitedDefaults=()=>({...nwLinkedCityDefaults(),inhabitedValley:true});
export const nwLivingStreetDefaults=()=>({...nwInhabitedDefaults(),livingStreets:true});
export const nwReconstructionDefaults=()=>({...nwLivingStreetDefaults(),reconstruct:true});
export const nwMountainArchitectDefaults=()=>({...nwReconstructionDefaults(),architectShelves:true});
export const nwReclamationDefaults=()=>({...nwMountainArchitectDefaults(),reclaimYards:true});
export const nwConsolidationDefaults=()=>({...nwReclamationDefaults(),consolidate:true});
export const nwWatershedCityDefaults=()=>({...nwConsolidationDefaults(),watersheds:true});
export const nwRiverKingdomDefaults=()=>({...nwWatershedCityDefaults(),riverKingdom:true});
export const nwReclaimDefaults=()=>({...nwReformDefaults(),infillLand:true});
export const nwKingdomDefaults=()=>({...nwReclaimDefaults(),kingdoms:true});
export const nwSerpentineDefaults=()=>({...nwKingdomDefaults(),serpentine:true});
export const nwMetropolisDefaults=()=>({...nwRiverlandsDefaults(),metropolis:true});
export const nwRiverlandsDefaults=()=>({...nwSerpentineDefaults(),riverlands:true});
export const nwReformDefaults=()=>({...nwConfluenceDefaults(),reform:true});
export const nwConfluenceDefaults=()=>({...nwRiverKingdomDefaults(),confluence:true});
export const nwHeightMasonDefaults=()=>({...nwUpperDefaults(),upperMasons:true});
export const nwUpperDefaults=()=>({...nwCivicDefaults(),upperArchitecture:true});
const nwSurveyWorlds=new WeakMap();
// Component stages are also exercised independently by the engine suite.
// Studio and the public API admit complete current presets only.
export function nwTownStage(p){return nwStudioFor(p).town(p);}
export function nwStudioTown(p){return nwTownStage(nwCurrentTownPreset(p));}

// Explicit resizing only. Measure a detached valley trial with the same
// street seeds. The final plan still reserves and validates relief first.
export function nwFitWildValley(p){
 nwCheckStudioPreset(p);
 if(![24,25,26,27,28,29,30,31,32,33,34,35,36,37,38,39,40,41,42,43,44,45,46,47,48,49,50,51,52,53,54,55,56,57,58].includes(p.formatVersion))throw Error('Choose a seeded landscape to size a valley.');
 const {form,axis,width,levels,rise,seed}=p.landscape;
 const direction=p.formatVersion>=26?nwValleyAxis(p.landscape):axis;
 const bounds={spanX:6000,spanY:6000};
 const trial=p.formatVersion>=25?nwStudioFor(p).town({...p,landscape:{...p.landscape,axis:direction,...bounds}},true):
  nwTownStage({...p,formatVersion:20,landscape:{form,axis,width,levels,rise,seed,...bounds}});
 const {project}=JSON.parse(new TextDecoder().decode(trial.bytes));
 let x=0,y=0;
 function measure(t){x=Math.max(x,Math.abs(t.x));y=Math.max(y,Math.abs(t.y));}
 for(const e of project.world.entities){
  if(e.kind==='terrainBand'||e.kind==='waterBody')continue;
  if(['area','localArea'].includes(e.geometry.kind))
   for(const r of nwGeometryWorldPolygons(e,nwCreateStructureMeter()))r.outer.forEach(measure);
  if(e.geometry.points)e.geometry.points.forEach(measure);
  if(e.geometry.position)measure(e.geometry.position);
 }
 const reserve=1-(p.landscape.valleyInset??0)*.0033;
 const span=v=>Math.min(6000,Math.max(240,Math.ceil((v+14)/reserve)*2));
 const fit={spanX:span(x),spanY:span(y)};
 if(p.formatVersion>=26&&axis==='auto'){
  if(direction==='x')fit.spanY=Math.max(fit.spanY,fit.spanX+2);
  else fit.spanX=Math.max(fit.spanX,fit.spanY+2);
  if(Math.max(fit.spanX,fit.spanY)>6000)throw Error('Cannot fit this valley. Reduce the town size.');
 }
 return fit;
}

export function nwRandomizeStudio(p,action,layer){return nwStudioFor(p).randomize(p,action,layer);}

// The three resolved seeds already belong to portable recipes. Session
// locks govern rerolls only. A town's individual layer locks still win.
export function nwRollWorld(p,held={},chooseForm=true,draw=()=>crypto.getRandomValues(new Uint32Array(1))[0]){
 if(!held.land){
  if(chooseForm){
   p.landscape??=nwMetropolisDefaults();
   p.landscape.form=['valley','coast','alpine'][draw()%3];
  }
  if(p.landscape)p.landscape.seed=draw();
 }
 if(!held.water&&Object.hasOwn(p.landscape??{},'waterSeed'))p.landscape.waterSeed=draw();
 if(!held.town&&nwStudioLayers.some(k=>!Object.hasOwn(p.locks,k)))p.seed=draw();
 return nwSetStudioVersion(p,p.advanced??nwNewTownOptions());
}

export function nwMountGenerationStudio(doc,{classic,view,busy,blocked,install}){
 const launch=doc.createElement('button');
 launch.id='nw-generation-studio';launch.textContent='Generation Studio';launch.type='button';
 launch.style.cssText='background:#234c40;color:#fff8df;border:1px solid #173f33;font-weight:600';
 launch.setAttribute('aria-haspopup','dialog');classic.after(launch);
 let panel,previous;
 function change(studio,draft,recipe,restore){
  const next=studio.dialog(doc,view,busy,install,switchDraft,draft,recipe,panel?.landscape(),panel?.advancedOpen());
  if(restore)previous=restore;
  panel?.dispose();panel=next;panel.open();
 }
 function switchDraft(studio,draft,recipe,restore){
  if(!studio)change(nwOriginalStudio,previous??nwCurrentTownContract().presets.hearth,'custom');
  else change(studio,draft,recipe,restore);
 }
 launch.onclick=()=>{
  if(busy()){blocked();return;}
  if(panel)panel.open();else change(nwOriginalStudio,nwCurrentTownContract().presets.hearth,'hearth');
 };
}

function nwCreateStudio(engine,pack=null,recipes=null){
 const {nwGenerateCrownTown,NW_TOWN_REGISTRY,NW_TOWN_CONTROLS,nwTownFieldValid,NW_DISTRICTS,NW_CROWN_BUILDINGS}=engine;
const nwStudioLayers=Object.freeze(Object.keys(NW_TOWN_CONTROLS));
const nwStudioFields=Object.freeze(Object.fromEntries(nwStudioLayers.map(layer=>[
 layer,Object.freeze(Object.fromEntries(Object.entries(NW_TOWN_CONTROLS[layer]).map(([k,d])=>[k,k==='target'?Object.freeze([1,192,72]):d.values])))
])));
const nwStudioTitles=Object.freeze(Object.fromEntries(Object.entries(NW_TOWN_REGISTRY.places).map(([k,d])=>[k,d.title])));
const nwStudioSites=Object.keys(nwStudioTitles);
const nwStudioRecipes=recipes??{
 hearth:{name:'Hearthvale',settings:{}},
 village:{name:'Orchard village',settings:{target:18,centers:1,pattern:'branching',density:32,openPercent:29},places:['church','green','market']},
 trade:{name:'Market crossroads',settings:{target:96,pattern:'radial',density:86,loops:71,mode:'merchant'},places:['hall','plaza','market','park']},
 court:{name:'Royal capital',settings:{target:160,centers:3,pattern:'concentric',density:90,loops:82}}
};
function nwStudioDefaults(){return nwStudioStart(pack?'guild0':'hearth');}
function nwStudioStart(key){
 const {name,seed=42,labels=false,settings:overrides,places=nwStudioSites}=nwStudioRecipes[key],settings={};
 for(const group of Object.values(NW_TOWN_CONTROLS))for(const [k,d] of Object.entries(group))
  settings[k]=d.values[d.type==='select'?0:2];
 Object.assign(settings,overrides);
 return nwSetStudioVersion({format:'mappo-generation-preset',formatVersion:pack?2:1,...(pack?{pack}:{}),generator:2,name,seed,settings,places:[...places],labels,locks:{},stamps:{}},nwNewTownOptions());
}
function nwStudioContract(){
 return {format:'mappo-generation-preset',formatVersion:1,generator:2,byteLimit:NW_ARCHIVE_LIMITS.bytes,
  layers:nwStudioLayers,fields:nwStudioFields,places:nwStudioTitles,stampTargets:NW_TOWN_REGISTRY.stampTargets,
  presets:Object.fromEntries(Object.keys(nwStudioRecipes).map(key=>[key,nwStudioStart(key)]))};
}
function nwRandomizeStudio(p,action,layer){
 const random=()=>crypto.getRandomValues(new Uint32Array(1))[0];
 function vary(layer){
  for(const [key,d] of Object.entries(NW_TOWN_CONTROLS[layer])){
   const v=d.values;
   if(p.hearts&&key==='centers')continue;
   if(p.advanced&&((key==='form'&&Object.keys(p.advanced.forms).length)||(key==='mode'&&Object.keys(p.advanced.districts).length)))continue;
   if(d.type==='select'){
    const choices=key==='pattern'&&p.advanced&&p.advanced.shape!=='natural'?v.filter(id=>!['linear','radial','concentric'].includes(NW_TOWN_REGISTRY.roads[id].strategy)):v;
    p.settings[key]=choices[random()%choices.length];
   }
   else{
    const min=d.shuffleMin??v[0],max=key==='target'?Math.max(192,p.settings.target):d.limitedBy?Math.min(v[1],Math.max(min,p.settings[d.limitedBy])):v[1];
    p.settings[key]=min+random()%(max-min+1);
   }
  }
  if(layer==='landmarks'){
   let remaining=p.settings.target;
   p.places=nwStudioSites.filter(k=>{
    if(random()%2===0)return false;
    if(!NW_CROWN_BUILDINGS.includes(k))return true;
    if(remaining<1)return false;
    remaining--;return true;
   });
  }
 }
 const keys=nwStudioLayers.filter(k=>(layer==='all'||k===layer)&&!Object.hasOwn(p.locks,k));
 if(action==='reroll'){if(keys.length)p.seed=random();}
 else for(const k of keys)vary(k);
 return nwSetStudioVersion(p,p.advanced??nwNewTownOptions());
}
const newCharter=()=>nwDefaultCharter(NW_DISTRICTS);
const checkCharter=rules=>nwValidateCharter(rules,NW_DISTRICTS);
function nwCheckStudioPreset(p){
 const fail=msg=>{throw Error(msg||'Invalid generation preset.');};
 const record=(v,keys,optional=false)=>{
  if(!v||Object.getPrototypeOf(v)!==Object.prototype||Object.keys(v).some(k=>!keys.includes(k))||(!optional&&Object.keys(v).length!==keys.length))fail();
 };
 const uint=n=>Number.isInteger(n)&&n>=0&&n<=4294967295&&!Object.is(n,-0);
 if([19,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34,35,36,37,38,39,40,41,42,43,44,45,46,47,48,49,50,51,52,53,54,55,56,57,58].includes(p?.formatVersion)){
  const fixed=p.formatVersion>=20,wild=p.formatVersion>=24,ranges=p.formatVersion>=21&&!wild,earth=p.formatVersion>=22&&!wild,drain=p.formatVersion===23;
  const {townVersion,landscape,...base}=p;
  if(!Number.isInteger(townVersion)||townVersion<1||townVersion>18)fail('Choose a supported town recipe.');
  record(landscape,['form','axis','width','levels','rise','seed',...(p.formatVersion===58?['metropolis']:[]),...(p.formatVersion>=57?['riverlands']:[]),...(p.formatVersion>=56?['serpentine']:[]),...(p.formatVersion>=55?['kingdoms']:[]),...(p.formatVersion>=54?['infillLand']:[]),...(p.formatVersion>=53?['reform']:[]),...(p.formatVersion>=52?['confluence']:[]),...(p.formatVersion>=51?['riverKingdom']:[]),...(p.formatVersion>=50?['watersheds']:[]),...(p.formatVersion>=49?['consolidate']:[]),...(p.formatVersion>=48?['reclaimYards']:[]),...(p.formatVersion>=47?['architectShelves']:[]),...(p.formatVersion>=46?['reconstruct']:[]),...(p.formatVersion>=45?['livingStreets']:[]),...(p.formatVersion>=44?['inhabitedValley']:[]),...(p.formatVersion>=43?['mountainLinks']:[]),...(p.formatVersion>=42?['decorativeAccessories']:[]),...(p.formatVersion>=41?['organicCity']:[]),...(p.formatVersion>=40?['neighborhood']:[]),...(p.formatVersion>=39?['universal']:[]),...(p.formatVersion>=38?['estateStage']:[]),...(p.formatVersion>=37?['upperHouseholds']:[]),...(p.formatVersion>=36?['upperMasons']:[]),...(p.formatVersion>=35?['upperArchitecture']:[]),...(p.formatVersion>=34?['civicCenter']:[]),...(p.formatVersion>=33?['waterfront']:[]),...(p.formatVersion>=32?['repairGaps']:[]),...(p.formatVersion>=31?['fittedFrontage']:[]),...(p.formatVersion>=30?['sharedClimbs']:[]),...(p.formatVersion>=29?['reserveClimbs']:[]),...(p.formatVersion>=28?['roadGrade']:[]),...(p.formatVersion>=27?['hillside','summit']:[]),...(p.formatVersion>=26?['valleyInset']:[]),...(p.formatVersion>=25?['winding','sources','lakeSize']:[]),...(wild?['density','branching','breadth','ruggedness','waterSeed']:[]),...(fixed?['spanX','spanY']:[]),...(ranges?['peaks','ruggedness','rangeWidth']:[]),...(earth?['formation','breadth']:[]),...(drain?['waterSeed','streams','fill']:[])]);
  if(p.formatVersion===58&&landscape.metropolis!==true)fail('Choose The Royal Metropolis.');
  if(p.formatVersion>=57&&landscape.riverlands!==true)fail('Choose The Riverlands.');
  if(p.formatVersion>=56&&landscape.serpentine!==true)fail('Choose The Serpentine Roads.');
  if(p.formatVersion>=55&&landscape.kingdoms!==true)fail('Choose The Mountain Kingdoms.');
  if(p.formatVersion>=54&&landscape.infillLand!==true)fail('Choose The War on Empty Land.');
  if(p.formatVersion>=53&&landscape.reform!==true)fail('Choose The Great Reformation.');
  if(p.formatVersion>=52&&landscape.confluence!==true)fail('Choose The Great Confluence.');
  if(p.formatVersion>=51&&landscape.riverKingdom!==true)fail('Choose River Kingdom.');
  if(p.formatVersion>=50&&landscape.watersheds!==true)fail('Choose Living Watersheds.');
  if(p.formatVersion>=49&&landscape.consolidate!==true)fail('Choose The Great Consolidation.');
  if(p.formatVersion>=48&&landscape.reclaimYards!==true)fail('Choose Architectural Reclamation.');
  if(p.formatVersion>=47&&landscape.architectShelves!==true)fail('Choose Mountain Architects.');
  if(p.formatVersion>=46&&landscape.reconstruct!==true)fail('Choose Living Mountains.');
  if(p.formatVersion>=45&&landscape.livingStreets!==true)fail('Choose Living Streets.');
  if(p.formatVersion>=44&&landscape.inhabitedValley!==true)fail('Choose the inhabited valley.');
  if(p.formatVersion>=43&&landscape.mountainLinks!==true)fail('Choose mountain connections.');
  if(p.formatVersion>=42&&landscape.decorativeAccessories!==true)fail('Choose decorative outbuildings.');
  if(p.formatVersion>=41&&landscape.organicCity!==true)fail("Choose organic city streets.");
  if(p.formatVersion>=40&&landscape.neighborhood!==true)fail("Choose a living neighborhood.");
  if(p.formatVersion>=39&&landscape.universal!==true)fail("Choose universal property fitting.");
  if(p.formatVersion>=38&&(!uint(landscape.estateStage)||landscape.estateStage>3))fail("Choose an estate stage from 0 to 3.");
  if(p.formatVersion>=37&&(!uint(landscape.upperHouseholds)||landscape.upperHouseholds>100))fail("Choose a household share from 0 to 100%.");
  if(p.formatVersion>=36&&landscape.upperMasons!==true)fail();
  if(p.formatVersion>=35&&landscape.upperArchitecture!==true)fail();
  if(p.formatVersion>=34&&!['auto','summit','river','pass'].includes(landscape.civicCenter))fail();
  if(p.formatVersion>=33&&landscape.waterfront!==true)fail();
  if(p.formatVersion>=32&&landscape.repairGaps!==true)fail();
  if(p.formatVersion>=31&&landscape.fittedFrontage!==true)fail();
  if(p.formatVersion>=30&&landscape.sharedClimbs!==true)fail();
  if(p.formatVersion>=29&&landscape.reserveClimbs!==true)fail();
  if(p.formatVersion>=28&&(!uint(landscape.roadGrade)||landscape.roadGrade<5||landscape.roadGrade>25))fail('Choose a maximum road grade from 5 to 25%.');
  if(p.formatVersion>=27&&(!uint(landscape.hillside)||!uint(landscape.summit)||landscape.hillside+landscape.summit>100))
   fail('Hillside and summit shares must be whole percentages totaling at most 100%.');
  if(p.formatVersion>=26&&(!uint(landscape.valleyInset)||landscape.valleyInset>100))
   fail('Choose a valley enclosure between 0 and 100%.');
  if(p.formatVersion>=25&&(![1,2].includes(landscape.sources)||['winding','lakeSize'].some(k=>!uint(landscape[k])||landscape[k]>100)))
   fail('Choose one or two mountain sources and values between 0 and 100% for bends and lake size.');
  if(wild&&(!uint(landscape.waterSeed)||['density','branching','breadth','ruggedness'].some(k=>!uint(landscape[k])||landscape[k]>100)))
   fail('Choose a valid water seed and terrain settings between 0 and 100%.');
  if(drain&&(!uint(landscape.waterSeed)||!uint(landscape.streams)||landscape.streams>2||!uint(landscape.fill)||landscape.fill>90))
   fail('Choose 0–2 brooks per range, basin fill of 0–90% and a valid water seed.');
  if(earth&&(typeof landscape.formation!=='string'||!Object.hasOwn(NW_EARTH_FORMS,landscape.formation)||!uint(landscape.breadth)||landscape.breadth>100))
   fail('Choose a landform and a summit breadth from 0 to 100%.');
  if(ranges){
   const {peaks,ruggedness,rangeWidth}=landscape;
   if(!uint(peaks)||peaks<2||peaks>6||!uint(ruggedness)||ruggedness>100||!uint(rangeWidth)||rangeWidth<120||rangeWidth>900)
    fail('Use 2–6 peaks, 0–100 ruggedness and a range width of 120–900 metres.');
  }
  if(fixed&&![landscape.spanX,landscape.spanY].every(n=>uint(n)&&n>=240&&n<=6000))
   fail('Choose valley dimensions from 240 to 6000 metres.');
  const {form,axis,width,levels,rise,seed}=landscape;
  if(!['valley','coast','alpine'].includes(form)||!['auto','x','y'].includes(axis)||
     !uint(width)||width<6||width>32||!uint(levels)||levels<3||levels>6||!uint(rise)||rise<1||rise>60||!uint(seed))
   fail('Check landscape type, river width, terrain steps and land seed.');
  nwCheckStudioPreset({...base,formatVersion:townVersion});
  return p;
 }
 const base=nwStudioDefaults();
 delete base.advanced;
 const version=p?.formatVersion,realism=[4,5,6,7,8,9,10,11,12,13,14,15,16,17,18].includes(version);
 for(const [key,min] of [['highways',5],['forgotten',6],['frontier',7],['landholders',8],['builders',9],['quarters',10],['masons',11],['household',12]]){
  if(version===min||realism&&version>min&&Object.hasOwn(p,key))base[key]=null;
 }
 if(p?.formatVersion===3||realism)base.advanced=null;
 if(realism)base.hearts=null;
 if(version===18){base.expansion=null;if(p.expansion!==true)fail("Enable The Great Expansion.");}
 if(version===17||version===18){base.charter=null;checkCharter(p.charter);}
 if(version===13||version===14||version===15||version===16)base.household=null;
 record(p,Object.keys(base));
 if(p.format!==base.format||!realism&&p.formatVersion!==3&&p.formatVersion!==(pack?2:1)||p.generator!==(realism?3:2))fail('Choose a supported Mappo generation preset.');
 if(typeof p.name!=='string'||!p.name.trim()||p.name.length>80||/[\u0000-\u001f]/u.test(p.name))fail('Give your town a name of up to 80 characters.');
 if(!uint(p.seed))fail('Seed must be a whole number from 0 to 4294967295.');
 record(p.settings,Object.keys(base.settings));
 for(const layer of nwStudioLayers)for(const k of Object.keys(NW_TOWN_CONTROLS[layer])){
  if(!nwTownFieldValid(layer,k,p.settings[k]))fail('Check '+NW_TOWN_CONTROLS[layer][k].title+' in the generation settings.');
 }
 if(realism&&version>=12&&version<=16||realism&&version>=17&&Object.hasOwn(p,'household')){
  const hv=version>=17?(Object.hasOwn(p.household??{},'growth')?16:Object.hasOwn(p.household??{},'guild')?15:
   Object.hasOwn(p.household??{},'layout')?14:Object.hasOwn(p.household??{},'driveway')?13:12):version;
  const layout=hv===14||hv>=15&&Object.hasOwn(p.household??{},'layout');
  const keys=['share','kind','labels'];
  if(hv>=13)keys.push('driveway');
  const guild=hv===15||hv===16&&Object.hasOwn(p.household??{},'guild');
  if(guild)keys.push('guild');
  if(hv===16)keys.push('growth');
  if(layout)keys.push('layout');
  record(p.household,keys);
  if(hv===16&&![1,2,3].includes(p.household.growth))fail('Choose a growth stage from 1 to 3.');
  if(guild&&!(typeof p.household.guild==='string'&&(p.household.guild==='auto'||Object.hasOwn(NW_ESTATE_GUILDS,p.household.guild))))fail('Choose a guild or automatic district mix.');
  if(hv>=14&&typeof p.household.driveway!=='boolean'||layout&&!['auto','ell','yard','enclosed'].includes(p.household.layout))fail('Check Inner Court layout and entrances.');
  if(hv===13&&p.household.driveway!==false)fail('Choose whether to connect outbuildings.');
  if(typeof p.household.labels!=='boolean'||!uint(p.household.share)||p.household.share>100||!['auto','shed','workshop','stable','cottage'].includes(p.household.kind))
   fail('Check Household preference and percentage.');
 }
 if(Object.hasOwn(p,'masons')){
  record(p.masons,['complexity','variety','family']);
  const {complexity,variety,family}=p.masons;
  if(!uint(complexity)||complexity>100||!uint(variety)||variety>100||typeof family!=='string'||
   family!=='auto'&&!Object.hasOwn(NW_MASON_NAMES,family))fail('Check Master Masons family and percentages.');
 }
 if(Object.hasOwn(p,'quarters')){
  record(p.quarters,['identity','transition','lanes']);
  const {identity,transition,lanes}=p.quarters;
  if(!uint(identity)||identity>100||!uint(transition)||transition>100||typeof lanes!=='boolean')
   fail('Check district character, transitions and workshop lanes.');
 }
 if(Object.hasOwn(p,'builders')){
  record(p.builders,['setback','alignment','variety','fill']);
  if(!Object.values(p.builders).every(n=>uint(n)&&n<=100))fail('Use percentages from 0 to 100 for Master Builders.');
 }
 if(Object.hasOwn(p,'landholders')){
  record(p.landholders,['street','contrast','division','corners']);
  const {street,contrast,division,corners}=p.landholders;
  if(![street,contrast,division].every(v=>uint(v)&&v<=100)||typeof corners!=='boolean')
   fail('Check street influence, density contrast and parcel division.');
 }
 if(Object.hasOwn(p,'frontier')){
  record(p.frontier,['taper','clusters','gaps']);
  const {taper,clusters,gaps}=p.frontier;
  if(!uint(taper)||taper>100||!uint(clusters)||clusters>4||!uint(gaps)||gaps>100)
   fail('Check edge taper, outlying clusters and grouped open sites.');
 }
 if(Object.hasOwn(p,'forgotten')){
  record(p.forgotten,['circulation','alleys','footpaths','trim']);
  const f=p.forgotten;
  if(!uint(f.circulation)||f.circulation>100||[f.alleys,f.footpaths,f.trim].some(b=>typeof b!=='boolean'))
   fail('Check local circulation and street options.');
 }
 if(Object.hasOwn(p,'highways')){
  record(p.highways,['exits','alignment']);
  const {exits,alignment}=p.highways;
  if(!Array.isArray(exits)||exits.length>4||new Set(exits).size!==exits.length||
   exits.some(side=>!['north','east','south','west'].includes(side))||!uint(alignment)||alignment>100)
   fail('Choose distinct highway exits and an alignment from 0 to 100.');
 }
 if(realism){
  if(!Array.isArray(p.hearts)||p.hearts.length!==p.settings.centers)fail('Choose one anchor for each center.');
  for(const h of p.hearts){
   record(h,['kind','strength','position']);
   if(typeof h.kind!=='string'||!Object.hasOwn(nwHeartTypes,h.kind)||!uint(h.strength)||h.strength<25||h.strength>200)
    fail('Check the anchor type and strength.');
   if(h.position!==null&&(!Array.isArray(h.position)||h.position.length!==2||!h.position.every(n=>uint(n)&&n<=100)))
    fail('Anchor coordinates must be whole percentages.');
  }
 }
 if(p.formatVersion===3||realism)nwCheckTownOptions(p,NW_TOWN_REGISTRY,record,fail);
 else if(p.settings.target>192)fail('Choose an advanced preset for more than 192 buildings.');
 if(typeof p.labels!=='boolean'||!Array.isArray(p.places)||p.places.length>nwStudioSites.length||new Set(p.places).size!==p.places.length||p.places.some(k=>!nwStudioSites.includes(k)))fail();
 if(p.settings.centers>p.settings.target)fail('Choose at least one building per center.');
 if(p.places.filter(k=>NW_CROWN_BUILDINGS.includes(k)).length>p.settings.target)fail('Increase Buildings or select fewer civic buildings.');
 record(p.locks,nwStudioLayers,true);
 if(!Object.values(p.locks).every(uint))fail();
 record(p.stamps,NW_TOWN_REGISTRY.stampTargets,true);
 for(const a of Object.values(p.stamps)){
  record(a,['text','percent','choice']);
  if(typeof a.text!=='string'||!uint(a.percent)||a.percent>100)fail();
  const pack=nwDecodeAssetPackText(a.text);
  if(!uint(a.choice)||a.choice>pack.definitions.length)fail('Missing stamp design.');
 }
 return p;
}
function nwStudioStampText(item){
 if(!item.choice)return item.text;
 const pack=JSON.parse(item.text),d=pack.definitions[item.choice-1];
 const requiredDomains=['mappo.assets/1',...(d.ports?['mappo.functional-assets/1']:[])];
 const one={format:pack.format,formatVersion:1,definitions:[d],requiredDomains};
 if(d.imageKey){
  one.resources=pack.resources.filter(r=>r.key===d.imageKey);one.formatVersion=2;
  requiredDomains.push('mappo.imagery/1','mappo.image-placement/1','mappo.shared-imagery/1');
  if(d.imagePlacement.warp)requiredDomains.push('mappo.image-warp/1');
 }
 return JSON.stringify(one);
}
// Reshape the winner once. Failed drafts never change its world or
// route metrics. Narrow the proposal if a ramp or driveway is tight.
function nwFinishMetropolis(city,settings){
 const source=nwSurveyWorlds.get(city.survey),s=city.settlers,rejected=[];
 const landmarks=new Set(s.civic?.places.map(p=>p.id));
 for(const widen of [true,false]){
  const w=structuredClone(source.world);
  try{
   const plan=nwMetropolis(w,settings,widen,landmarks);
   const next=plan.widened.length||plan.districts.some(d=>d.growth.length)?source.admit(w):city;
   s.metropolis={...plan,rejected};
   return next;
  }catch(error){
   if(error instanceof TypeError||error instanceof ReferenceError||error instanceof SyntaxError)throw error;
   rejected.push(error.message.slice(0,150));
  }
 }
 s.metropolis={districts:[],trunk:[],feeders:[],widened:[],rejected};
 return city;
}
function nwFinishBends(city,q){
 const source=nwSurveyWorlds.get(city.survey),s=city.settlers;
 const rejected=[];
 for(const mode of [0,1,2]){
  const w=structuredClone(source.world);
  try{
   const changes=nwSerpentineRoads(w,s,q,mode);
   if(!changes.length)continue;
   const next=source.admit(w);
   const byId=new Map(changes.map(c=>[c.road,c]));
   const legs=s.routes.paths.flatMap(p=>p.legs);
   for(const leg of legs){
    const c=byId.get(leg.id);
    if(c){leg.grade*=c.before/c.after;leg.length=c.after;}
   }
   s.routes.grade=Math.max(0,...legs.map(l=>l.grade));
   s.bends={changes,mode,rejected};
   return next;
  }catch(error){
   if(error instanceof TypeError||error instanceof ReferenceError||error instanceof SyntaxError)throw error;
   rejected.push(error.message.slice(0,140));
  }
 }
 s.bends={changes:[],mode:null,rejected};
 return city;
}
function nwStudioTown(p,measureOnly=false,progressive=false,regional=null){
 // Only competing layouts for this one request can share climb proposals.
 const climbs=p.formatVersion>=50?new Map():null;
 if(regional)return placeTown(p,false,null,null,null);
 return compareTown(p,measureOnly,progressive);
function compareTown(p,measureOnly=false,progressive=false){
 nwCheckStudioPreset(p);
 if(!measureOnly&&p.formatVersion>=46){
  if(p.formatVersion>=47){
   const {architectShelves,reclaimYards,consolidate,watersheds,riverKingdom,confluence,reform,infillLand,kingdoms,serpentine,riverlands,metropolis,...prior}=p.landscape;
   const fixed=p.hearts||p.advanced?.outline?.length||Object.keys(p.locks).length||!prior.valleyInset||
    p.settings.target>192||p.pack||Object.keys(p.stamps).length;
   if(fixed)return compareTown({...p,formatVersion:46,landscape:prior});
   if(reform){
    const {reform:flag,infillLand:fill,kingdoms:stack,serpentine:wind,riverlands:bank,metropolis:metro,...landscape}=p.landscape;
    const base=compareTown({...p,landscape,formatVersion:52});
    const world=city=>nwSurveyWorlds.get(city.survey).world;
    return nwReformTown(base,world,guide=>{
     const drafts=new Map();
     return nwLivingWatershed(p,()=>draftTown(p,false,guide,drafts),world,drafts,guide);
    },progressive,fill?(city,search)=>{
     const {guide}=nwSurveyWorlds.get(city.survey),drafts=new Map();
     return nwLivingWatershed(p,()=>draftTown(p,false,guide,drafts,search),world,drafts,{name:search.name});
    }:null,stack,wind?city=>{const bent=nwFinishBends(city,p.landscape);return metro?nwFinishMetropolis(bent,p.settings):bent;}:null,bank?nwBankCensus:null);
   }
   if(watersheds){
    const drafts=new Map(),baseline={...p,formatVersion:49,landscape:{...prior,architectShelves,reclaimYards,consolidate}};
    try{
     const result=nwLivingWatershed(p,(guide,trial)=>draftTown(trial||riverKingdom?p:baseline,false,guide,drafts),
      city=>nwSurveyWorlds.get(city.survey).world,drafts);
     if(riverKingdom){
      const a=result.settlers,v=a.watersheds.before;
      const shortage=s=>s.routes.homes<s.placed.terrace+s.placed.summit||Object.values(s.missing).some(n=>n>0);
      // Compare expensive outliers only. Keep all placement and access
      // commitments ahead of proximity, including the reserved valley core.
      if(shortage(a)||v.gap>120||v.groups>6){
       const priorCity=compareTown(confluence?{...p,formatVersion:51,landscape:{...baseline.landscape,watersheds,riverKingdom}}:{...p,formatVersion:50,landscape:{...baseline.landscape,watersheds}});
       const b=priorCity.settlers,u=b.watersheds?.before;
       if(b.total>=a.total&&b.routes.homes>=a.routes.homes&&
        (shortage(a)&&!shortage(b)||u&&(v.gap>u.gap+20||v.groups>u.groups+2))){
        b.riverFallback='Retained the previous layout for access or spacing.';
        return priorCity;
       }
      }
     }
     return result;
    }catch(error){
     if(error instanceof TypeError||error instanceof ReferenceError||error instanceof SyntaxError)throw error;
     const old=compareTown(confluence?{...p,formatVersion:51,landscape:{...baseline.landscape,watersheds,riverKingdom}}:riverKingdom?{...p,formatVersion:50,landscape:{...baseline.landscape,watersheds}}:baseline);
     old.settlers.waterFallback=error.message.slice(0,160);
     return old;
    }
   }
   try{
    return nwRebuildTown(p,guide=>draftTown(p,false,guide),city=>nwSurveyWorlds.get(city.survey).world);
   }catch(error){
    if(error instanceof TypeError||error instanceof ReferenceError||error instanceof SyntaxError)throw error;
    if(consolidate){
     const old=compareTown({...p,formatVersion:48,landscape:{...prior,architectShelves,reclaimYards}});
     old.settlers.consolidationFallback=error.message.slice(0,160);
     return old;
    }
    const old=compareTown({...p,formatVersion:46,landscape:prior});
    old.settlers.shelves={edges:[],links:[],fallback:error.message.slice(0,160)};
    return old;
   }
  }
  return nwRebuildTown(p,guide=>draftTown(p,false,guide),city=>nwSurveyWorlds.get(city.survey).world);
 }
 return draftTown(p,measureOnly,null);
}
function draftTown(p,measureOnly,guide,drafts,search){
 const auto=!measureOnly&&!guide&&p.formatVersion>=45&&!p.hearts&&!p.advanced?.outline?.length&&!Object.keys(p.locks).length;
 if(!auto)return placeTown(p,measureOnly,guide,drafts,search);
 const fit={homes:0,places:p.places.length};
 let city;
 try{city=placeTown(p,false,null,drafts,search,fit);}
 catch(error){
  if(!nwDiagnosticCodeIs(error,'GEOMETRIC_CONFLICT')&&!nwDiagnosticCodeIs(error,'CANDIDATE_UNAVAILABLE'))throw error;
  city=placeTown(p,false,null,drafts,search,{...fit,rebuild:true});
 }
 const a=city.settlers;
 const tiers=s=>new Set(s.districts.filter(d=>d.homes).map(d=>d.height)).size;
 // Valley-led layouts retain their frontage priorities. A summit center
 // or an upper majority explicitly places the focus above the valley.
 const high=a.requested.summit+a.requested.terrace;
 const mountain=p.landscape.civicCenter==='summit'||high>a.requested.valley;
 if(mountain&&a.placed.terrace&&a.placed.summit&&tiers(a)===1){
  // A second survey starts on a high summit and follows its parents.
  // Keep the admitted original if any placement or access is lost.
  try{
   const other=placeTown(p,false,null,drafts,{...search,ascent:1,separate:true},{...fit,rebuild:fit.rebuilt});
   const b=other.settlers;
   if(tiers(b)>1&&b.routes.homes>=a.routes.homes&&Object.keys(a.placed).every(k=>b.placed[k]>=a.placed[k])){
    b.reclamation=[b.reclamation,'Linked upper levels'].filter(Boolean).join(' · ');
    return other;
   }
  }catch(error){
   if(error instanceof TypeError||error instanceof ReferenceError||error instanceof SyntaxError)throw error;
  }
 }
 return city;
}
function placeTown(p,measureOnly,guide,drafts,search,fit=null){
 const pipeline=nwStartGeneration(p.landscape?'world':'flat',p);
 const {form,mode}=p.settings;
 const section=layer=>Object.fromEntries(Object.keys(NW_TOWN_CONTROLS[layer]).map(k=>[k,p.settings[k]]));
 const input={seed:p.seed,name:p.name,preset:'large',worldNamespace:nwSecureNamespace(),allocationNamespace:nwSecureNamespace()};
 const packs={},custom={};
 for(const [k,v] of Object.entries(p.stamps)){
  if(NW_DISTRICTS.includes(k)&&(mode==='mixed'||mode===k))packs[k]={text:nwStudioStampText(v),percent:v.percent};
  if(p.places.includes(k))custom[k]=nwStudioStampText(v);
 }
 let advanced=p.hearts||regional?{...p.advanced}:p.advanced;
 for(const key of ['highways','forgotten','frontier','landholders','builders','quarters','masons','household','charter','expansion'])if(p[key])advanced[key]=p[key];
 const land=regional?regional.land:p.landscape?nwRiverTownPlan(p.landscape,guide,fit):null;
 if(p.formatVersion>=38){
  const household={...(p.household??{kind:'auto',labels:false,share:p.landscape.upperHouseholds,layout:'auto',guild:'auto',driveway:true})};
  // Feed both the valley and elevated fitters the native decorative mode.
  // Keep earlier recipe versions reproducible, including their path IDs.
  if(p.formatVersion>=42)household.driveway=false;
  const stage=household.growth??p.landscape.estateStage;
  if(stage)household.growth=stage;
  const charter=p.charter??newCharter();
  if(!p.charter)for(const rule of Object.values(charter)){
   rule.share=household.share;rule.trade='inherit';
   if(p.masons)Object.assign(rule,{family:p.masons.family,weight:100,complexity:p.masons.complexity});
  }
  advanced={...nwNewTownOptions(),...advanced,masons:p.masons??{family:'auto',complexity:85,variety:95},household,charter,expansion:true,estates:true,...(p.formatVersion>=39?{universal:true}:{})};
 }
 const request=section('settlement');
 const target=request.target;
 let quotas=null;
 if(p.formatVersion>=27){
  const {hillside,summit}=p.landscape;
  const high=Math.round(target*(hillside+summit)/100);
  const top=Math.round(target*summit/100);
  quotas={valley:target-high,terrace:high-top,summit:top};
  const core=Math.max(request.centers,p.places.filter(k=>NW_CROWN_BUILDINGS.includes(k)).length,Math.min(target,6));
  request.target=Math.max(core,quotas.valley);
 }
 if(fit)fit.homes=request.target;
 let occupy=null;
 if(p.formatVersion>=29&&!measureOnly&&!regional){
  const room=target-request.target,total=quotas.terrace+quotas.summit;
  const summit=total?Math.round(room*quotas.summit/total):0;
  occupy=nwReserveClimbs(land,input,{...p.landscape,search,...(guide?{rebuilding:true,gather:guide.gather===true}:{})},{summit,terrace:room-summit},pipeline.intent.seeds.sections.buildings,climbs);
 }
 if(regional==='options')return {engine,advanced,packs,nwEstateNames};
 const town=nwGenerateCrownTown(input,request,section('roads'),section('parcels'),form,mode,packs,p.places,custom,nwCreateStructureMeter(),pipeline.intent.seeds.sections,advanced,p.hearts,land);

 const {settlement,scatter}=town,points=settlement.landmarks??[];
 let canvas=town.canvas;
 if(p.formatVersion>=38)canvas??=nwEmptyCanvas();
 let project=town.project;
 let crossings=land&&!regional?land.finish(project):0;
 let settlers=null;
 if(regional){
  project.world.allocation=structuredClone(project.world.allocation);
  advanced.neighborhood={confluence:true,reclaim:true,living:true,centers:points,custom:!!(p.charter||p.household||p.builders)};
  nwUpperArchitecture(project.world,{districts:[],civic:{places:[]}},engine,form,advanced,pipeline.intent.seeds.sections.buildings,mode,p.landscape.upperHouseholds,{packs,canvas,settlement});
 }
 if(quotas&&!measureOnly&&!regional){
  project.world.allocation=structuredClone(project.world.allocation);
  const room=target-request.target,total=quotas.terrace+quotas.summit;
  const summit=total?Math.round(room*quotas.summit/total):0;
  const result=occupy?occupy(project):nwSettleShelves(project,p.landscape,land.survey.finish(project.world).after,
   {summit,terrace:room-summit},pipeline.intent.seeds.sections.buildings);
  if(fit?.changed)result.reclamation=fit.rebuilt?'Rebuilt bank streets':'Refitted valley streets';
  const placed={valley:request.target,terrace:room-summit-result.unmet.terrace,summit:summit-result.unmet.summit};
  const missing=Object.fromEntries(Object.keys(placed).map(k=>[k,Math.max(0,quotas[k]-placed[k])]));
  settlers={...result,requested:quotas,placed,missing,total:placed.valley+placed.terrace+placed.summit,coreExtra:placed.valley-quotas.valley};
  if(p.formatVersion>=34)settlers.civic=nwCivicCenter(town,settlers,p);
  if(p.formatVersion>=35){
   // The geography preset can use automatic upper plans without creating
   // realism anchors. Explicit Master Masons and charter controls override it.
   const fitting=p.formatVersion>=36&&!advanced?.masons&&!advanced?.charter?
    {...nwNewTownOptions(),...advanced,masons:{family:'auto',complexity:85,variety:95}}:advanced;
   if(p.formatVersion>=40)fitting.neighborhood={confluence:p.formatVersion>=52,reclaim:p.formatVersion>=48,living:p.formatVersion>=45,centers:settlers.civic.places,custom:!!(p.charter||p.household||p.builders)};
   settlers.architecture=nwUpperArchitecture(project.world,settlers,engine,form,fitting,pipeline.intent.seeds.sections.buildings,p.formatVersion>=36?mode:null,p.landscape.upperHouseholds??null,p.formatVersion>=38?{packs,canvas,settlement}:null);
   if(p.formatVersion>=38)settlers.valley={household:structuredClone(settlement.household),stamps:settlement.districts.reduce((n,d)=>n+d.placed,0)};
   const upper=settlers.architecture.household;
   if(upper){
    const all=settlement.household??={attempted:0,properties:[],capacityLimited:false};
    all.attempted+=upper.attempted;all.capacityLimited||=upper.capacityLimited;
    for(const k of ['properties','guilds','courts','growth'])if(upper[k]?.length)all[k]=[...upper[k],...(all[k]??[])];
   }
   if(settlers.architecture.masons?.length)settlement.masons=[...settlers.architecture.masons,...(settlement.masons??[])];
  }
  if(occupy)crossings+=result.routes.bridges;
  if(p.formatVersion===28){
   settlers.routes=nwMountainRoads(project,settlers,p.landscape.roadGrade);
   crossings+=settlers.routes.bridges;
  }
 }
 if(guide)settlers.shore=nwFitShore(project.world,p.landscape);
 if(p.labels||p.household?.labels){
  const names=new Map(p.labels?points.filter(l=>!l.space).map(l=>[l.id,nwStudioTitles[l.kind]]):[]);
  if(p.household?.labels){
   for(const b of settlement.household.properties)if(!['stable','coal','office'].includes(b.kind))names.set(b.id,nwEstateNames[b.kind]);
   for(const g of settlement.household.guilds??[])if(!['smithy','merchant'].includes(g.trade))names.set(g.principalId,NW_ESTATE_GUILDS[g.trade].main);
  }
  project={...project,world:{...project.world,entities:project.world.entities.map(e=>names.has(e.id)?{...e,payload:{...e.payload,label:names.get(e.id)}}:e)}};
 }
 if(regional)return {town:{...town,project,canvas}};
 if(p.formatVersion>=47&&!measureOnly){
  const candidate={...project,world:structuredClone(project.world)};
  try{
   const shelves=nwArchitectShelves(candidate.world,settlers,p.landscape);
   const city=shelves.edges.length||shelves.links.length?finishDraft(candidate,shelves):finishDraft(project,null);
   settlers.shelves=shelves;
   return city;
  }catch(error){
   if(error instanceof TypeError||error instanceof ReferenceError||error instanceof SyntaxError)throw error;
   settlers.shelves={edges:[],links:[],fallback:error.message.slice(0,160)};
  }
 }
 return finishDraft(project,null);
 function finishDraft(project,shelves){
  const city=admitDraft(project,shelves);
  if(drafts)drafts.set(city,{guide,admit:world=>admitDraft({...project,world},shelves??{edges:[],links:[]})});
  return city;
 }
 function admitDraft(project,shelves){
 const time=new Date().toISOString();
 const document=nwAppearanceDocumentCapabilities({format:'mappo-project',formatVersion:1,documentId:'d:'+nwSecureNamespace(),appVersion:NW_APP_VERSION,
  createdAt:time,savedAt:time,project,...(canvas?{canvas}:{}),...(scatter?{scatter}:{})},nwCreateStructureMeter());
 const {bytes,view,planning}=pipeline.admit(document);
 // A successful archive open alone does not guarantee enough edit
 // budget for a decorated hillside. Exercise a reversible edit on a
 // separate host. Never publish that host or its temporary geometry.
 if(guide||p.formatVersion>=47&&!measureOnly){
  const id=settlers.architecture.household?.properties[0]?.id;
  if(id){
   // A fresh namespace changes the rolling history chunk boundaries.
   // Use stable metadata only on the isolated v49 probe. The real draft
   // above has already passed admission with its own unique identifiers.
   const stable=p.formatVersion>=49,epoch='2000-01-01T00:00:00.000Z';
   const probe=nwCreateEditorHost(stable?{now:()=>epoch}:{});
   let targetId=id,trial=bytes;
   if(stable){
    const namespace='1'.repeat(32);
    const text=new TextDecoder().decode(bytes)
     .replaceAll(input.allocationNamespace,namespace)
     .replaceAll(input.worldNamespace,'2'.repeat(32))
     .replaceAll(document.documentId,'d:'+'3'.repeat(32))
     .replaceAll(time,epoch);
    trial=new TextEncoder().encode(text);
    targetId=id.replace(input.allocationNamespace,namespace);
   }
   nwWithTownTrialScan(()=>{
    probe.open(trial);
    const t=project.world.entities.find(e=>e.id===id).geometry.transform;
    const move=probe.previewMove({targetId,dx:-.1*Math.sin(t.rotation)||0,dy:.1*Math.cos(t.rotation)||0});
    probe.applyMove(move,move.effects.map(e=>e.id));
    // Leave room for variable chunk overhead when the saved map is edited.
    if(stable&&probe.attemptWork().apply.remaining<12000)throw Error('Insufficient edit headroom for this draft.');
    probe.undo();probe.redo();
   });
  }
 }
 const watershed=p.formatVersion>=23?nwWatershedReport(project.world,view.plan):null;
 const survey=shelves?land.surveyCurrent(project.world):land?.survey?.finish(project.world);
 if(survey)nwSurveyWorlds.set(survey,{world:project.world,guide,land:{...p.landscape},admit:world=>admitDraft({...project,world},shelves)});
 return {bytes,planning,...(settlers?{settlers}:{}),...(survey?{survey}:{}),...(watershed?{watershed}:{}),...(p.formatVersion>=22?{summits:nwSummitSurvey(project.world)}:{}),...(land?{crossings}:{}),plan:view.plan,scene:nwPngScene(view),settlement,points,
  lots:project.world.entities.filter(e=>e.kind==='parcel').map(e=>e.geometry.polygons[0].outer),
  locations:[...settlement.sites,...points.filter(l=>l.space)]};
}

}

}

function nwWatershedReport(world,plan){
 const rendered=new Map(plan.areas.map(a=>[a.id,a]));
 const rivers=[],lakes=[];
 for(const e of world.entities){
  if(e.kind!=='waterBody')continue;
  const ring=e.geometry.polygons[0].outer,name=e.payload.name;
  if(e.payload.waterKind==='river'){
   const mid=(v,w)=>({x:(v.x+w.x)/2,y:(v.y+w.y)/2});
   const n=ring.length/2;
   const falls=(rendered.get(e.id).falls??[]).slice().sort((a,b)=>b.heightMm-a.heightMm);
   rivers.push({id:e.id,name,source:mid(ring[0],ring.at(-1)),mouth:mid(ring[n-1],ring[n]),falls});
  }else if(e.payload.waterKind==='lake'){
   const center={x:ring.reduce((s,v)=>s+v.x,0)/ring.length,y:ring.reduce((s,v)=>s+v.y,0)/ring.length};
   lakes.push({id:e.id,name,center});
  }
 }
 return {rivers,lakes};
}

const nwHouseholdNames={shed:'Storage shed',workshop:'Workshop',stable:'Stable',cottage:'Secondary cottage'};
const nwEstateNames={...nwHouseholdNames,lodge:'Gate lodge',...Object.fromEntries(Object.entries(NW_ESTATE_WINGS).map(([k,[name]])=>[k,name]))};
function nwStudioDialog(doc,view,busy,install,switchDraft,draft,recipe,landscape,advancedOpen=false){
 const dialog=doc.createElement('dialog');dialog.id='nw-studio';dialog.setAttribute('aria-label','Generation Studio');
 dialog.style.cssText='width:min(1920px,98vw);max-width:none;height:97dvh;max-height:none;padding:0;border:0;border-radius:14px;overflow:hidden;box-shadow:0 20px 80px #10261b70;margin:auto';
 const shell=doc.createElement('div');shell.style.height='100%';dialog.append(shell);doc.body.append(dialog);
 const root=shell.attachShadow({mode:'open'}),$=id=>root.getElementById(id);
 const make=(parent,tag,id,text,cls)=>{
  const e=doc.createElement(tag);if(id)e.id=id;if(text)e.textContent=text;if(cls)e.className=cls;
  parent.append(e);return e;
 };
 const row=(parent,cls='row')=>make(parent,'div',null,null,cls);
 const button=(parent,id,title,fn,cls)=>{
  const b=make(parent,'button',id,title,cls);b.type='button';b.onclick=fn;return b;
 };
 const check=(parent,id,title,initial=false)=>{
  const l=make(parent,'label',null,null,'check'),input=make(l,'input',id);input.type='checkbox';input.checked=initial;l.append(title);return input;
 };
 const select=(parent,id,title,values)=>{
  const l=make(parent,'label',null,title),s=make(l,'select',id);
  for(const [value,text] of values)s.add(new Option(text,value));return s;
 };
 const pretty=s=>s[0].toUpperCase()+s.slice(1);
 make(root,'style',null,`
 :host{display:block;height:100%;font:14px/1.4 system-ui,sans-serif;color:#243d35;background:#faf8f0;--pine:#244b40;--rule:#d4d9c9}
 *{box-sizing:border-box} [hidden]{display:none!important} h2,p{margin:0} h2{font:600 25px Georgia,serif}
 .frame{position:relative;height:100%;display:grid;grid-template-rows:auto auto minmax(0,1fr)}
 #studio-tip,#studio-help{position:absolute;z-index:8;border-radius:8px;box-shadow:0 6px 24px #12342833;font-size:13px;line-height:1.5;overflow-wrap:anywhere}
 #studio-tip{background:#15392f;color:#fffdf1;padding:9px 12px;pointer-events:none;width:max-content;max-width:min(325px,95%)}
 #studio-help{right:14px;top:68px;max-height:calc(100% - 82px);width:min(356px,95%);background:#fffdf5;border:1px solid var(--rule);padding:17px;overflow:auto}
 #studio-help button{float:right;padding:4px 7px}
 #studio-help strong{font:600 18px Georgia,serif;display:block;margin:4px 0 12px}
 #studio-help p{margin:10px 0}
 #studio-help p:last-child{margin-bottom:0;border-top:1px solid var(--rule);padding-top:10px}
 #studio-help-toggle{border-color:#ffffff66;background:#ffffff10;color:#fffdf1}
 #studio-help-toggle:hover{background:#396452}
 .studio-page{grid-row:3;min-height:0;display:grid;grid-template-rows:minmax(0,1fr) auto}
 #studio-nav{display:flex;gap:2px;padding:4px;background:#14332b;border-radius:10px;flex-wrap:wrap}
 .top #studio-nav button{background:transparent;color:#e7eee7;border-color:transparent}
 .top #studio-nav button:hover{background:#355b50}
 .top #studio-nav button[aria-pressed=true]{background:#f6e9c9;color:#193c33}
 .top .row:empty{display:none}.top .row:last-child{margin-left:auto}
 #studio-feedback{grid-row:2;background:#ffefd5;color:#842f1a;padding:8px 18px}
 @media(max-width:740px){.top h2{display:none}.top #studio-nav{flex:1 0 100%}.top #studio-nav button{flex:1}}
 .row,.top,.bottom,.tools,.legend{display:flex;gap:9px;align-items:center;flex-wrap:wrap}
 .top,.bottom{padding:14px 18px;justify-content:space-between}.top{background:#1e4037;color:#fff6de}
 .top small{font-size:10px;letter-spacing:2px;color:#e8c785;font-weight:700}
 .bottom{border-top:1px solid var(--rule);background:#f5f2e8}
 .main{display:grid;grid-template-columns:clamp(330px,26%,375px) minmax(0,1fr);min-height:0}
 .side{overflow:auto;padding:16px;border-right:1px solid var(--rule);scrollbar-width:thin}
 button,input,select{font:inherit;color:inherit;accent-color:var(--pine)}
 button,input:not([type=checkbox],[type=range]),select{background:#fffef9;border:1px solid #becbbf;border-radius:7px;padding:7px 10px;min-width:0}
 button{cursor:pointer;font-weight:550;font-size:13px}button:hover:not(:disabled){border-color:var(--pine);background:#e2ecdf}button:disabled{opacity:.52;cursor:default}
 button.primary{color:#fffbe9;background:var(--pine);border-color:var(--pine);padding:10px 19px}
 button.primary:hover:not(:disabled){background:#386353} .top button{color:#244b40;background:#f7f4e8}
 button:focus-visible,input:focus-visible,select:focus-visible,summary:focus-visible{outline:3px solid #cf8926;outline-offset:2px}
 .row>label:not(.check){flex:1;min-width:95px}
 label{display:block;font-size:13px;font-weight:600}label>input:not([type=checkbox]),select{display:block;width:100%;margin:4px 0 8px}
 .check{display:flex;align-items:center;gap:4px;cursor:pointer;font-size:13px;font-weight:500}
 input[type=checkbox]{width:16px;height:16px;margin:2px}input[type=range]{margin-inline:0}
 .hint{color:#596c61;font-size:12px;margin:7px 0 10px}output{float:right;color:#955521;font-weight:bold}
 details{border-top:1px solid var(--rule);padding:10px 0}summary{font:600 18px Georgia,serif;cursor:pointer;padding:3px 0}
 summary span{float:right;color:#5a7165;font:12px system-ui}.locks{display:flex;gap:8px;align-items:center;justify-content:space-between;margin:8px 0;background:#e9eee3;padding:6px;border-radius:6px}
 .grid{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:8px 0 12px}
 .view{min-height:0;min-width:0;display:grid;grid-template-rows:auto minmax(0,1fr) auto;background:#eef0e5}
 .tools,.legend{padding:10px 14px;background:#f7f7ef}.legend{gap:6px}.legend button{font-size:12px;padding:4px 7px;border-left:4px solid var(--ink,#9a794a)}
 .tools button:first-of-type{margin-left:auto}.stage{position:relative;overflow:hidden}
 canvas{display:block;width:100%;height:100%;cursor:grab;touch-action:none}
 .stats{position:absolute;left:12px;bottom:12px;background:#173e34ed;color:#fff7db;padding:6px 10px;border-radius:7px;font-size:12px;pointer-events:none}
 .summary{font-size:13px;flex:1;min-width:120px}.error{color:#a53519;font-weight:600}
 #earth-generate,#roll{background:#f0cc82;color:#183b32;border-color:#f0cc82}#earth-generate:hover:not(:disabled),#roll:hover:not(:disabled){background:#ffe3a5}
 .seed-row{display:grid;grid-template-columns:minmax(0,1fr) auto auto;align-items:center;gap:10px;margin:7px 0}
 .seed-row>label:first-child{display:grid;grid-template-columns:46px minmax(0,1fr);align-items:center}
 .seed-row input[type=number]{width:100%;margin:0;padding:7px 4px;font-variant-numeric:tabular-nums}
 #basic-town{padding:0}
 #basic-town .grid,#commission .grid{margin:5px 0 0;row-gap:3px}
 #basic-town strong{margin:0 0 6px}
 #basic-town select,#basic-town input,#commission select{margin:3px 0}
 #commission{background:#e7eee3;padding:10px;border-radius:9px;margin-bottom:10px}
 #town-sections h3,#domain-sections h3{margin:10px 0 4px}
 .studio-wide .main{grid-template-columns:minmax(0,1fr);grid-template-rows:minmax(0,1fr)}
 .studio-wide .main>.side{display:none}
 #earth-growth-hint{flex-basis:100%;font-size:12px;color:#546958}
 #studio-earth .tools>.row{gap:3px 8px}
 #studio-earth .tools>.row>label:not(.check){min-width:165px}
 #studio-earth .tools>.row{min-width:min(100%,250px)}
 .side section>details>summary{font-size:16px}
 .side section>details>summary span{max-width:52%;overflow-wrap:anywhere}
 .side section>details>summary:after{display:block;clear:both;content:''}
 .side section>p,.side section>strong+div,.side section>.check{margin-block:9px}
 .side section>strong{display:block}
 .side section .grid>.tune{grid-column:1/-1}
 .side section label.tune{margin:4px 0}
 .side .section-back{box-shadow:0 -10px 0 #faf8f0}
 .side #domain-warning{padding:8px;background:#ffefd5;color:#842f1a}
 #domain-setup .row{margin-block:9px}
 #domain-setup>.check{margin-bottom:8px}
 #town-page-seeds .seed-row{gap:5px}
 #town-page-seeds .seed-row input[type=number]{width:100%}
 .studio-pair{display:grid;grid-template-columns:minmax(70px,1fr) 82px;gap:12px;align-items:center}
 .studio-pair input{width:100%;min-width:0}
 input[type=range]{accent-color:var(--pine);cursor:pointer}
 .map-zoom{position:absolute;right:12px;bottom:12px;gap:0;box-shadow:0 2px 8px #18372930}
 .map-zoom button{min-width:36px;border-radius:0;font-size:15px;padding:7px}
 .studio-sections h3{font-size:11px;text-transform:uppercase;letter-spacing:1.5px;color:#626f60;margin:16px 0 6px}
 .studio-sections .section-link{display:grid;grid-template-columns:auto 1fr auto;gap:8px;align-items:center;width:100%;padding:12px 2px;background:none;border:0;border-top:1px solid var(--rule);border-radius:0;text-align:left;font-size:14px}
 .studio-sections .section-link:hover{background:#e9eee3}
 .section-link:after{content:'›';font:20px Georgia;color:var(--pine)}
 .section-link span{font-size:12px;font-weight:400;text-align:right;color:#566d60}
 #studio-earth .side section{padding:8px 0}
 #studio-earth .side .check,#studio-earth .side .row,#studio-earth .side p{margin-block:9px}
 .side .section-back{position:sticky;top:-16px;width:100%;margin:6px 0;background:#e6eddf;z-index:1}
 #studio-earth .stats{max-width:calc(100% - 160px)}
 .side section strong{display:block;margin:10px 0}
 #studio-earth .side section .check+label:not(.check){margin-top:9px}
 @media(max-height:850px){
  .studio-sections .section-link{padding:7px 2px}
  #town-sections .section-link,#domain-sections .section-link{padding:5px 2px;font-size:13px}
  #town-sections .section-link span,#domain-sections .section-link span{font-size:11px}
  #studio-town .side,#studio-domain .side{padding-block:9px}
  #commission{padding:6px 9px;margin-bottom:6px}
  #basic-town strong{margin:0 0 2px}
  #basic-town select,#basic-town input,#commission select{margin:2px 0;padding-block:5px}
  #domain-setup .grid,#domain-setup .row{margin:4px 0}
  #domain-setup .hint{margin:4px 0}
  #town-sections h3,#domain-sections h3{margin:6px 0 4px}
  .top,.bottom,.tools{padding:8px 14px}
  #earth-setup select,#earth-setup input{margin:2px 0 5px}
 }
 .side strong{font:600 19px Georgia,serif}.side strong+label{margin-top:8px}
 .grid{grid-template-columns:repeat(2,minmax(0,1fr))}
 .stats{max-width:calc(100% - 24px)}
 @media(max-width:740px){.main{grid-template-columns:1fr;grid-template-rows:minmax(0,1fr) minmax(0,1.1fr)}.view{grid-row:1}.top,.bottom,.tools{padding:6px 9px;gap:5px}.side{padding:10px}.legend,.top small{display:none}h2{font-size:19px}.top button{padding:5px}.tools{font-size:12px}.stats{font-size:10px;bottom:5px;left:5px}.bottom .row{gap:4px}.bottom .summary{font-size:12px;flex-basis:100%}.bottom{justify-content:flex-end}.top button{font-size:12px}.tools .check{font-size:12px}.bottom button.primary{padding:7px}}
 `);
 const studio=nwStudioShell({root,make,row,button,close:()=>dialog.close(),choose,readPreset,
  canRead:()=>dialog.open&&!busy()&&view()===current,archiveLimit:NW_ARCHIVE_LIMITS.bytes,terrainLimit:NW_LANDSCAPE_BYTES});
 const worldPage=studio.page('earth','World','world');
 const {frame,actions}=studio.page('town','Town','studio-town-tab');
 const domainPage=studio.page('domain','Current map','domain');
 const body=row(frame,'main'),side=row(body,'side'),viewer=row(body,'view'),tools=row(viewer,'tools');
 const stage=row(viewer,'stage'),canvas=make(stage,'canvas','map');canvas.setAttribute('aria-label','Town preview. Drag to pan and scroll to zoom.');
 const brief=make(stage,'div','preview-count',null,'stats'),legend=row(viewer,'legend'),foot=row(frame,'bottom');
 const msg=make(foot,'div','message',null,'summary');msg.setAttribute('role','status');
 const right=row(foot);
 let city=null,camera=null,drag=null,highlight=null,timer,token=0,ready=false,reading=false,p=draft,current;
 const fields={},groups={},locks={},captions={},outputs={};
 const dismiss=()=>dialog.close();
 let townStart,startRecipe;
 function rememberTown(){
  townStart=structuredClone(p);startRecipe=recipes.value;
 }
 button(right,'town-reset','Reset draft',()=>{
  pages.reset();adopt(structuredClone(townStart),startRecipe);
 });
 const save=studio.savePreset(right,'save',()=>ready?p:null);
 const use=button(right,'use','Use this town',()=>{
  if(!ready||!city||reading)return;
  if(view()!==current||busy())return report('The open city changed. Close the studio and reopen it first.',true);
  const bytes=city.bytes;
  dismiss();install(bytes,JSON.stringify(p));
 },'primary');
 function report(text,error=false){msg.textContent=text;msg.classList.toggle('error',error);}
 const createInput=(parent,title,id,type,max)=>{
  const l=make(parent,'label',null,title),input=make(l,'input',id);input.type=type;
  if(type==='number'){input.min=0;input.max=max;input.step=1;}else input.maxLength=max;
  input.oninput=()=>{p[id]=type==='number'?input.valueAsNumber:input.value;schedule();};return input;
 };
 const start=make(side,'nav','commission');


 start.setAttribute('aria-label','Start a map');

 make(start,'strong',null,'Landscape');
 const quickLand=row(start,'grid');
 const settlement=make(side,'section','basic-town');
 make(settlement,'strong',null,'Settlement');
 const basics=row(settlement,'grid');
 const pages=nwStudioSections({side,make,button,prefix:'town'});
 const landSettings=pages.section('terrain','Terrain and water','Relief and rivers').panel;
 const surveyPage=pages.section('survey','Land survey','Capacity and sites').panel;
 const layoutPage=pages.section('layout','Town layout','Boundary and roads').panel;
 const propertyPage=pages.section('properties','Properties','Parcels, buildings and stamps').panel;
 const civicPage=pages.section('civic','Districts','Character and landmarks').panel;
 const seedPage=pages.section('seeds','Seeds and presets','Locks and packs');
 const seeds=seedPage.panel;
 const stats=make(surveyPage,'p','stats',null,'hint');
 make(seeds,'p',null,'Hold a seed for this session. Holding land also keeps the geography and size. Loading a preset clears these holds.','hint');
 const seedControls={};


 const biome=select(quickLand,'world-form','Geography',[
  ['valley','River valley'],['alpine','Alpine lake district'],['coast','Coastal estuary']
 ]);
 const scales=[
  ['size','World size',['spanX','spanY'],[['Small',380,700],['Medium',460,840],['Large',780,1320]]],
  ['relief','Terrain',['density','ruggedness'],[['Gentle',35,25],['Moderate',62,55],['Rugged',82,80]]],
  ['water','Water',['width','lakeSize','sources'],[['Light',8,35,1],['Moderate',14,75,2],['Abundant',22,92,2]]]
 ].map(([key,title,keys,choices])=>{
  const input=select(quickLand,'basic-'+key,title,[...choices.map(([label])=>[label,label]),['','Custom']]);
  input.lastElementChild.disabled=true;
  if(key==='water')input.title='River width, outlet lake size where present, and mountain sources';
  input.onchange=()=>{
   const choice=choices.find(([label])=>label===input.value);
   if(!choice)return;
   keys.forEach((k,i)=>{p.landscape[k]=choice[i+1];});
   syncLand();schedule();
  };
  return ()=>{
   input.parentNode.hidden=!keys.every(k=>Object.hasOwn(p.landscape??{},k));
   input.value=choices.find(c=>keys.every((k,i)=>c[i+1]===p.landscape?.[k]))?.[0]??'';
  };
 });
 const course=select(landSettings,'world-axis','River direction',[['auto','Automatic'],['x','North to south'],['y','East to west']]);
 const civicChoice=select(landSettings,'world-center','Town center',[['auto','Auto · follow terrain'],['summit','Summit'],['river','Riverside'],['pass','Mountain pass']]);
 civicChoice.onchange=()=>{p.landscape.civicCenter=civicChoice.value;schedule();};
 const formation=select(landSettings,'world-formation','Landform',Object.entries(NW_EARTH_FORMS));
 formation.onchange=()=>{p.landscape.formation=formation.value;schedule();};
 const dimensions=row(landSettings,'grid'),landInputs={},landSliders=[];
 for(const [key,title,min,max] of [['estateStage','Estate growth stage',0,3],['upperHouseholds','Household candidates (%)',0,100],['hillside','Hillside homes (%)',0,100],['summit','Summit homes (%)',0,100],['roadGrade','Maximum road grade (%)',5,25],['valleyInset','Valley enclosure (%)',0,100],['winding','River bends (%)',0,100],['sources','Mountain sources',1,2],['lakeSize','Outlet lake size (%)',0,100],['density','Mountain density (%)',0,100],['branching','Branching (%)',0,100],['streams','Brooks per range',0,2],['fill','Basin fill (%)',0,90],['waterSeed','Water seed',0,4294967295],['breadth','Summit breadth (%)',0,100],['peaks','Peaks per range',2,6],['rangeWidth','Range width (m)',120,900],['ruggedness','Ruggedness (%)',0,100],['spanX','Valley width (m)',240,6000],['spanY','Valley height (m)',240,6000],['width','River width (m)',6,32],['levels','Levels',3,6],['rise','Step (m)',1,60],['seed','Land seed',0,4294967295]]){
  const e=landInputs[key]=make(make(dimensions,'label',null,title),'input',key==='summit'?'world-summitShare':'world-'+key);
  e.type='number';e.min=min;e.max=max;e.step=1;
  if(title.includes('(%)')){
   e.parentNode.classList.add('tune');
   landSliders.push(nwStudioSlider(make,e,title));
  }
  e.oninput=()=>{p.landscape[key]=e.valueAsNumber;schedule();};
 }
 let quarterIndex=0;
 const elevated=row(landSettings);
 const allocationText=make(elevated,'p','world-allocation','','hint');
 const visitQuarter=button(elevated,'world-quarter','Visit elevated street',()=>{
  const rows=city?.settlers?.districts;
  if(!ready||!rows?.length)return;
  const a=rows[quarterIndex++%rows.length];
  focus(a.center,136);
  quarterText.textContent=pretty(a.kind)+' · '+a.height+' m · '+a.homes+' homes on this street'+(city.settlers.routes?(a.connected?' · Valley connected':' · Local only'):'');
 });
 const quarterText=make(elevated,'p','world-quarter-info','','hint');
 let upperIndex=0;
 const houseInfo=make(elevated,'p','world-house-info','','hint');
 const visitHouse=button(elevated,'world-house','Visit upper household',()=>{
  const homes=city?.settlers?.architecture?.household;
  if(!ready||!homes?.properties.length)return;
  const examples=[...new Map(homes.properties.map(b=>[b.principalId,b])).values()];
  const b=examples[upperIndex++%examples.length];
  focus(b,32);
  houseInfo.textContent=(nwEstateNames[b.kind]??b.kind)+' · '+(1+homes.properties.filter(v=>v.principalId===b.principalId).length)+' buildings on this parcel · '+(b.pathId?'shared approach':'decorative');
 });
 let valleyIndex=0;
 const visitValley=button(elevated,'world-valley-house','Visit valley household',()=>{
  const homes=city?.settlers?.valley?.household;
  if(!ready||!homes?.properties.length)return;
  const examples=[...new Map(homes.properties.map(b=>[b.principalId,b])).values()];
  const b=examples[valleyIndex++%examples.length];
  focus(b,32);
  houseInfo.textContent='Valley · '+(1+homes.properties.filter(v=>v.principalId===b.principalId).length)+' buildings on this parcel · '+(b.pathId?'shared approach':'decorative');
 });
 let neighborIndex=0;
 const visitNeighbors=button(elevated,'world-neighbors','Compare neighbors',()=>{
  if(!ready||!city?.settlers?.valley?.household.neighbors)return;
  const rows=[...city.settlers.valley.household.neighbors,...city.settlers.architecture.household.neighbors];
  const adjacent=rows.filter(b=>b.adjacent);
  if(!adjacent.length)return;
  const b=adjacent[neighborIndex++%adjacent.length],a=rows.find(v=>v.principalId===b.adjacent);
  const site=r=>city.settlement.charter.find(v=>v.principalId===r.principalId);
  const left=site(a),right=site(b);
  focus({x:(left.x+right.x)/2,y:(left.y+right.y)/2},Math.max(52,Math.hypot(left.x-right.x,left.y-right.y)*2.5));
  const label=r=>r.garden?'House with open yard':({pair:'One wing',single:'Single house',ell:'L-shaped yard',yard:'Open court',enclosed:'Enclosed court'})[r.layout];
  houseInfo.textContent='Neighbors '+((neighborIndex-1)%adjacent.length+1)+' / '+adjacent.length+' · '+label(a)+' and '+label(b);
 });
 let propertyIndex=0;
 const visitProperty=button(elevated,'world-property','Visit property',()=>{
  const lots=city?.settlers?.districts.flatMap(d=>d.frontage??[]);
  if(!ready||!lots?.length)return;
  const i=propertyIndex++%lots.length,lot=lots[i];
  showReserves.checked=false;
  focus(lot.entry,48);
  quarterText.textContent='Property '+(i+1)+' / '+lots.length+' · '+pretty(lot.form)+' plan · '+lot.width.toFixed(1)+' m frontage · '+lot.setback.toFixed(1)+' m from road edge to door';
 });
 const shapeInfo=make(elevated,'p','world-upper-info','','hint');
 const civicInfo=make(elevated,'p','world-civic-info','','hint');
 let civicIndex=0;
 const visitCivic=button(elevated,'world-civic','Visit civic sites',()=>{
  const list=city?.settlers?.civic?.places;
  if(!ready||!list?.length)return;
  const d=list[civicIndex++%list.length];
  focus(d,115);
  quarterText.textContent=pretty(d.kind)+' · '+(d.height?d.height+' m above valley · Public descent':'Valley floor');
 });
 const shoreInfo=make(elevated,'p','world-shore-info','','hint');
 let shoreIndex=0;
 let bendIndex=0;
 const bendInfo=make(elevated,'p','world-bend-info','','hint');
 const visitBend=button(elevated,'world-bend','Visit contour street',()=>{
  const rows=city?.settlers?.waterfront?.contours;
  if(!ready||!rows?.length)return;
  const i=bendIndex++%rows.length,b=rows[i];
  focus(b.line[1],124);
  bendInfo.textContent='Street '+(i+1)+' / '+rows.length+' · '+pretty(b.kind)+' · '+b.homes+' main buildings · '+b.turn+'° bend';
 });
 const visitShore=button(elevated,'world-shore','Visit waterfront',()=>{
  const list=city?.settlers?.waterfront?.doors;
  if(!ready||!list?.length)return;
  const d=list[shoreIndex++%list.length];
  focus(d,145);
  quarterText.textContent=pretty(d.kind)+' · '+d.distance.toFixed(1)+' m from door to bank';
 });
 const repairInfo=make(elevated,'p','world-repair-info','','hint');
 let repairIndex=0;
 const visitRepair=button(elevated,'world-repair','Visit repair',()=>{
  const list=city?.settlers?.districts.filter(d=>d.repaired);
  if(!ready||!list?.length)return;
  const d=list[repairIndex++%list.length];
  showReserves.checked=true;focus(d.center,180);
  quarterText.textContent='Repaired '+d.kind+' street · '+d.homes+' homes at '+d.height+' m · Valley connected';
 });
 let centerTour=0;
 const visitCenter=button(elevated,'world-metro','Next city center',()=>{
  const list=city?.settlers?.metropolis?.districts;
  if(!ready||!list?.length)return;
  const i=centerTour++%list.length,d=list[i];
  showReserves.checked=false;descent=new Set(d.route);
  focus(d.point,300,true);
  bankPoints=[d.point,...d.growth.map(g=>g.point)];paint();
  quarterText.textContent='Center '+(i+1)+' of '+list.length+' · '+d.homes+' main buildings within a 95 m walk · '+d.growth.length+' taller buildings · '+d.route.length+' roads to the core';
 });
 let bankTour=0,bankPoints=null;
 const visitBank=button(elevated,'world-bank','Next waterfront neighborhood',()=>{
  const list=city?.settlers?.riverlands?.after.districts;
  if(!ready||!list?.length)return;
  const i=bankTour++%list.length,d=list[i],xs=d.points.map(p=>p.x),ys=d.points.map(p=>p.y);
  const l=Math.min(...xs),r=Math.max(...xs),b=Math.min(...ys),t=Math.max(...ys);
  showReserves.checked=false;descent=null;bankPoints=d.points;
  focus({x:(l+r)/2,y:(b+t)/2},Math.max(r-l+72,(t-b+72)/.68),true);
  quarterText.textContent='Waterfront '+(i+1)+' of '+list.length+' · '+(d.name||pretty(d.kind))+' · '+d.homes+' main buildings · '+d.heads+' near bridge approaches';
 });
 let bendTour=0;
 const visitCurve=button(elevated,'world-curve','Next reshaped road',()=>{
  const changes=city?.settlers?.bends?.changes;
  if(!ready||!changes?.length)return;
  const i=bendTour++%changes.length,c=changes[i],xs=c.line.map(p=>p.x),ys=c.line.map(p=>p.y);
  const l=Math.min(...xs),r=Math.max(...xs),b=Math.min(...ys),t=Math.max(...ys);
  bankPoints=null;descent=new Set([c.road]);showReserves.checked=false;
  focus({x:(l+r)/2,y:(b+t)/2},Math.max(r-l+50,(t-b+50)/.68),true);
  quarterText.textContent='Road '+(i+1)+' of '+changes.length+' · '+c.kind+' · '+c.before.toFixed(1)+' → '+c.after.toFixed(1)+' m · '+c.stations+' fixed entrances';
 });
 let mountainIndex=0;
 const visitMountain=button(elevated,'world-mountain','Next mountain neighborhood',()=>{
  if(!ready||!city?.settlers?.kingdom)return;
  const w=nwSurveyWorlds.get(city.survey).world;
  const parent=new Map(w.entities.filter(e=>e.kind==='terrainBand').map(e=>[e.id,e.payload.parentId]));
  const rows=city.settlers.districts,used=new Set(rows.map(d=>d.support)),groups=new Map();
  for(const d of rows){
   let root=d.support;
   while(used.has(parent.get(root)))root=parent.get(root);
   if(!groups.has(root))groups.set(root,[]);
   groups.get(root).push(d);
  }
  const count=g=>new Set(g.map(d=>d.height)).size;
  const list=[...groups.values()].sort((a,b)=>count(b)-count(a)||b.length-a.length);
  if(!list.length)return;
  const i=mountainIndex++%list.length,group=list[i],totals=new Map();
  for(const d of group)totals.set(d.height,(totals.get(d.height)??0)+d.homes);
  descent=new Set(group.map(d=>d.road));
  const points=city.plan.roads.filter(r=>descent.has(r.id)).flatMap(r=>r.points);
  const xs=points.map(p=>p.x),ys=points.map(p=>p.y);
  const l=Math.min(...xs),r=Math.max(...xs),b=Math.min(...ys),t=Math.max(...ys);
  showReserves.checked=false;
  focus({x:(l+r)/2,y:(b+t)/2},Math.max(r-l+70,(t-b+70)/.68),true);
  quarterText.textContent='Mountain neighborhood '+(i+1)+' of '+list.length+' · '+[...totals].sort((a,b)=>a[0]-b[0]).map(([h,n])=>n+' at '+h+' m').join(' · ');
 });
 visitMountain.hidden=true;
 let descentIndex=0,descent=null;
 const visitDescent=button(elevated,'world-descent','Trace to valley',()=>{
  if(!ready||!city?.settlers)return;
  const rows=city.settlers.districts.filter(d=>d.descent).sort((a,b)=>Number(!!b.linked)-Number(!!a.linked)||b.height-a.height);
  if(!rows.length)return;
  const d=rows[descentIndex++%rows.length];
  descent=new Set(d.descent);
  const points=city.plan.roads.filter(r=>descent.has(r.id)).flatMap(r=>r.points);
  const xs=points.map(p=>p.x),ys=points.map(p=>p.y);
  const l=Math.min(...xs),r=Math.max(...xs),b=Math.min(...ys),t=Math.max(...ys);
  showReserves.checked=false;
  focus({x:(l+r)/2,y:(b+t)/2},Math.max(r-l+60,(t-b+60)/.68),true);
  quarterText.textContent=pretty(d.kind)+' · '+d.height+' m · '+d.homes+' homes · '+d.climbs.length+' ramps to the valley';
 });
 const routeInfo=make(elevated,'p','world-route-info','','hint');
 const reserveTools=make(elevated,'div','world-reservations');
 const reserveInfo=make(reserveTools,'p','world-reserve-info','','hint');
 const showReserves=check(reserveTools,'world-reserve-show','Show reservations and rejected approaches');
 showReserves.onchange=()=>{descent=null;paint()};
 const climbInfo=make(reserveTools,'p','world-climb-info','','hint');
 let sharedIndex=0;
 const visitShared=button(reserveTools,'world-shared','Visit shared climb',()=>{
  const climbs=city?.settlers?.climb?.shared;
  if(!ready||!climbs?.length)return;
  const item=climbs[sharedIndex++%climbs.length];
  showReserves.checked=true;focus(item.point,160);
  quarterText.textContent='Shared climb · '+item.streets+' streets · '+item.homes+' homes';
 });
 let skipIndex=0;
 const visitSkip=button(reserveTools,'world-skip','Visit rejected approach',()=>{
  const sites=city?.settlers?.reservations?.skipped;
  if(!ready||!sites?.length)return;
  const s=sites[skipIndex++%sites.length];
  showReserves.checked=true;focus(s.center,145);
  quarterText.textContent=pretty(s.kind)+' · '+s.height+' m · '+s.reason;
 });
 let rampIndex=0;
 const visitRamp=button(elevated,'world-ramp','Visit ramp',()=>{
  const ramps=city?.settlers?.routes?.paths.flatMap(p=>p.legs.filter(l=>l.grade));
  if(!ready||!ramps?.length)return;
  const leg=ramps[rampIndex++%ramps.length],road=city.plan.roads.find(e=>e.id===leg.id);
  const [a,b]=road.points.slice(1,3);
  focus({x:(a.x+b.x)/2,y:(a.y+b.y)/2},Math.max(105,leg.length*2));
  quarterText.textContent=(leg.switchback?'Switchback':'Ramp')+' · '+leg.grade.toFixed(2)+'% grade · '+leg.length.toFixed(1)+' m run';
 });
 const flowTools=make(landSettings,'div','world-flow');
 const flowActions=row(flowTools);
 const flowReadout=make(flowTools,'p','flow-readout','','hint');
 flowReadout.setAttribute('aria-live','polite');
 let flowStep=0;
 const inspectFlow=button(flowActions,'world-inspect','Next water feature',()=>{
  const water=city?.watershed;
  if(!water)return;
  const stops=[];
  const tour=p.formatVersion>=25?[...water.rivers.slice(1),water.rivers[0]]:water.rivers;
  for(const r of tour){
   stops.push([r.source,r.name+' · source']);
   for(const fall of r.falls)stops.push([fall.lip[0],r.name+' · '+fall.riseMm/1000+' m waterfall']);
   stops.push([r.mouth,r.name+(r===water.rivers[0]||r.name==='Mill Falls'?' · outlet':' · confluence')]);
  }
  for(const l of water.lakes)stops.push([l.center,l.name]);
  const [point,label]=stops[flowStep++%stops.length];
  focus(point,180);flowReadout.textContent=label;
 });
 const summitTools=row(landSettings);
 const showPads=check(summitTools,'world-pads','Show 20 m squares',false);
 showPads.onchange=paint;
 let summitIndex=0;
 const visitPad=button(summitTools,'world-summit','Next level site',()=>{
  const sites=city?.summits?.filter(s=>s.pad);
  if(!sites?.length)return;
  showPads.checked=true;focus(sites[summitIndex++%sites.length].pad,140);
 });
 const wildActions=row(landSettings);
 button(wildActions,'wild-fit','Fit valley to town',()=>schedule(0,true));
 const landHint=make(landSettings,'p',null,'','hint');
 course.onchange=()=>{p.landscape.axis=course.value;schedule();};
 biome.onchange=()=>{
  p.landscape.form=biome.value;
  syncLand();schedule();
 };
 function syncLand(){
  houseDriveway.parentElement.hidden=!!p.landscape?.decorativeAccessories;
  biome.value=p.landscape.form;
  if(p.landscape){
   civicChoice.parentNode.hidden=!p.landscape.civicCenter;
   civicChoice.value=p.landscape.civicCenter??'auto';
   course.value=p.landscape.axis;
   const fixed=Object.hasOwn(p.landscape,'spanX');
   const wild=Object.hasOwn(p.landscape,'density');
   elevated.hidden=!Object.hasOwn(p.landscape,'hillside');
   wildActions.hidden=!wild;formation.parentNode.hidden=!p.landscape.formation;summitTools.hidden=!wild&&!p.landscape.formation;
   formation.value=p.landscape.formation??'mixed';
   flowTools.hidden=!Object.hasOwn(p.landscape,'waterSeed');
   landHint.textContent='The land seed shapes the slopes. Water follows those slopes. Streets and buildings adapt to the available ground.';
   for(const [k,e] of Object.entries(landInputs)){
    e.closest('label').hidden=!Object.hasOwn(p.landscape,k)||k==='lakeSize'&&p.landscape.form==='coast';e.value=p.landscape[k]??'';
   }
  }
  for(const sync of landSliders)sync();
  use.textContent=p.landscape?'Use this world':'Use this town';
 }
 const paths=row(seeds);
 const impact=make(seeds,'p','town-impact','','hint');
 const capacity=nwPlanningPanel(surveyPage,make,'town-capacity');
 const surveyBox=make(surveyPage,'details','royal-survey');
 make(surveyBox,'summary',null,'Find a building site');
 const stages=row(surveyBox);
 const phase=select(stages,'survey-phase','Survey',[['after','Open now'],['before','Before streets']]);
 const terrain=select(stages,'survey-type','Ground',[['all','All ground'],['summit','Summits'],['terrace','Terraces'],['depression','Depressions'],['valley','Valley']]);
 const minimum=select(stages,'survey-min','Contiguous squares',[1,4,12,24,48,96].map(n=>[String(n),n+'+']));
 const totals=make(surveyBox,'p','survey-count');
 const reportSite=make(surveyBox,'p','survey-site');
 const browse=row(surveyBox);
 let selectedSite=null,siteNumber=0;
 const overlay=check(browse,'survey-show','Show gold 20 m squares');
 const previous=button(browse,'survey-prev','Previous',()=>browseSite(-1));
 const nextSite=button(browse,'survey-next','Next',()=>browseSite(1));
 const inspectSite=button(browse,'survey-visit','Inspect site',()=>browseSite(0));
 make(surveyBox,'p',null,'One square per clear tile. Ranked by size, compactness and estimated approach cost. The blue ring marks a possible entry. Streets, turns and lots need space. Access and building counts are unverified.','hint');
 make(surveyBox,'h3',null,'The Royal Microscope');
 make(surveyBox,'p',null,'Pan to a shelf or inspect a site above. Scan 160 m around the camera center. The Survey phase applies here. Ground and square filters apply only to the large grid.','hint');
 const lens=row(surveyBox);
 const lot=select(lens,'micro-kind','Test footprint',Object.entries(NW_MICRO_LOTS).map(([k,[a,b]])=>[k,pretty(k)+' · '+a+' × '+b+' m']));
 button(lens,'micro-scan','Scan here',()=>scanHere(camera));
 button(lens,'micro-rim','Nearest cliff',()=>{
  const source=nwSurveyWorlds.get(city?.survey);
  if(!source||!camera)return;
  let nearest=null,best=Infinity;
  for(const e of source.world.entities)if(e.kind==='terrainBand'){
   const ring=e.geometry.polygons[0].outer;
   for(const [i,a] of ring.entries()){
    const b=ring[(i+1)%ring.length],u=b.x-a.x,v=b.y-a.y;
    const t=Math.max(0,Math.min(1,((camera.x-a.x)*u+(camera.y-a.y)*v)/(u*u+v*v)));
    const x=a.x+t*u,y=a.y+t*v,d=(x-camera.x)**2+(y-camera.y)**2;
    if(d<best){best=d;nearest={x,y};}
   }
  }
  if(nearest)scanHere(nearest);
  else{clearMicro();microReport.textContent='No cliffs in this world.';paint();}
 });
 const lensOptions=row(surveyBox);
 const resolution=check(lensOptions,'micro-grid','Show cell sizes',true);
 const footprints=check(lensOptions,'micro-boxes','Show footprints',true);
 const microReport=make(surveyBox,'p','micro-count','','hint');
 microReport.setAttribute('aria-live','polite');
 const details=make(surveyBox,'p','micro-site');
 const lensTools=row(surveyBox);
 const backPatch=button(lensTools,'micro-prev','Previous patch',()=>jumpPatch(-1));
 const nextPatch=button(lensTools,'micro-next','Next patch',()=>jumpPatch(1));
 const clearPatch=button(lensTools,'micro-clear','Clear scan',()=>{clearMicro();paint();});
 make(surveyBox,'p',null,'Green · 20 m, blue · 10 m, violet · 5 m, amber · 2 m. White outlines are sample fits. Up to eight per patch. Road-facing estimates do not prove access.','hint');
 let micro=null,patch=0;
 function clearMicro(){
  micro=null;patch=0;details.textContent=microReport.textContent='';
  backPatch.disabled=nextPatch.disabled=clearPatch.disabled=true;
 }
 clearMicro();
 function jumpPatch(step){
  if(!micro?.sites.length)return;
  patch=(patch+step+micro.sites.length)%micro.sites.length;
  const a=micro.sites[patch],f=a.fits[0];
  const dist=d=>d<=80?Math.round(d)+' m':'>80 m';
  details.textContent='Patch '+(patch+1)+' / '+micro.sites.length+' · '+a.name+' at '+a.height+' m · '+a.area+' m² sampled · '+a.fits.length+' fits · '+
   (a.coarse?'includes a coarse sample':'no coarse center in this patch')+'. Top fit · '+Math.round((f.angle*180/Math.PI+360)%180)+'° · clear diameter ≥ '+(Math.floor(f.radius*20)/10)+' m · water '+dist(f.water)+' · cliff '+dist(f.cliff)+
   (micro.phase==='after'?' · road '+dist(f.road)+(f.frontage===null?'':' · '+f.frontage.toFixed(1)+' m projected along road'):'')+'.';
  if(step)focus(f,155);else paint();
 }
 function scanHere(point){
  const source=nwSurveyWorlds.get(city?.survey);
  if(!source||!point)return;
  clearMicro();overlay.checked=false;
  try{
   micro=nwMicroSurvey(source.world,source.land,point,phase.value,lot.value,city.survey[phase.value]);
   const n=micro.sites.length;
   backPatch.disabled=nextPatch.disabled=n<2;clearPatch.disabled=false;
   microReport.textContent=n+' patches with fits · '+micro.samples+' samples'+(micro.limited?' · search limit reached':'')+
    (n?'':' · Try another location or smaller footprint.');
   focus(micro,Math.max(200,200*canvas.width/canvas.height));jumpPatch(0);
  }catch(error){clearMicro();microReport.textContent='Scan stopped. '+error.message;paint();}
 }
 lot.onchange=()=>{if(micro)scanHere(micro);};
 resolution.onchange=footprints.onchange=paint;
 function showSurvey(s){
  clearMicro();surveyBox.hidden=!s;selectedSite=null;
  if(!s)return;
  const a=s[phase.value],list=a.sites.filter(l=>(terrain.value==='all'||l.type===terrain.value)&&l.cells.length>=Number(minimum.value));
  siteNumber=(siteNumber+list.length)%list.length||0;
  selectedSite=list[siteNumber];
  const l=selectedSite,b=l?.approach;
  previous.disabled=nextSite.disabled=list.length<2;
  inspectSite.disabled=overlay.disabled=!l;
  totals.textContent='Whole world · '+s.before.slots+' clear before streets · '+s.after.slots+' open now. '+s.pitch+' m grid · '+a.wet+' wet · '+a.cliff+' rim · '+a.occupied+' occupied.';
  reportSite.textContent=l?(siteNumber+1)+' of '+list.length+' · '+l.name+' ('+l.height+' m) · '+l.cells.length+' squares · '+l.cells.length*400+' m². '+
   (b?'Dry grid distance '+(phase.value==='after'?'from roads':'from valley')+' ≈ '+b.distance+' m. Minimum run at 12% grade for net rise · '+b.run+' m.':'No dry approach found.'):'No matching sites. Try fewer squares or different ground.';
 }
 function browseSite(step){
  siteNumber+=step;showSurvey(city.survey);
  if(selectedSite){overlay.checked=true;focus(selectedSite.center,selectedSite.span*1.8);}
 }
 overlay.onchange=()=>{clearMicro();paint();};
 surveyBox.ontoggle=()=>{if(!surveyBox.open){clearMicro();overlay.checked=false;paint();}};
 for(const field of [phase,terrain,minimum])field.onchange=()=>{
  siteNumber=0;showSurvey(city?.survey);
  if(overlay.checked&&selectedSite)browseSite(0);else paint();
 };
 const identity=row(seeds);
 createInput(identity,'Town / preset name','name','text',80);createInput(identity,'Seed','seed','number',4294967295);
 const recipes=select(settlement,'recipe','Starting point',[['custom','Custom town'],...Object.keys(nwStudioRecipes).map(k=>{
  const r=nwStudioStart(k);return [k,r.name+' · '+r.settings.target+' buildings'];
 })]);
 recipes.value=recipe;
 recipes.onchange=()=>{
  if(recipes.value==='custom')return;
  const base=nwStudioStart(recipes.value);
  if(p.landscape)base.landscape={...p.landscape};
  adopt(base,recipes.value);
 };
 let active=null,defaultPage=recipe==='hearth'?'earth':'town';
 function installLandscape(bytes,text){
  if(view()!==current||busy())return false;
  dismiss();install(bytes,text,true);return true;
 }
 const shared={root,make,button,select,row,check,savePreset:studio.savePreset,accept:installLandscape};
 const earth=nwMountEarth({...shared,...worldPage,townDraft:()=>structuredClone(nwCurrentTownPreset(p))});
 const domain=nwMountDomain({...shared,...domainPage,source:()=>current,
  accept(bytes,planning){
   if(!nwCurrentPlan(planning,view())||busy())return false;
   dismiss();install(bytes,null);return true;
  }
 });
 if(landscape?.earth)earth.restore(landscape.earth);
 // Retain a finished Town preview while inspecting World. In-progress
 // drafts still cancel, and a change to any recipe input forces a rebuild.
 let parkedTown=null;
 function choose(key,next){
  if(active==='earth')earth.stop();
  if(active==='domain')domain.pause();
  if(active==='town'){
   ++token;
   if(ready&&!reading&&city){
    parkedTown=JSON.stringify(p);
    ready=false;use.disabled=save.disabled=true;drag=null;
   }else invalidate();
   reading=false;
  }
  active=key;studio.activate(key);
  if(key==='earth'||key==='town')defaultPage=key;
  if(key==='earth')earth.open(next);
  else if(key==='domain')domain.open();
  else if(next){adopt(next);rememberTown();}
  else if(city&&parkedTown!==null&&parkedTown===JSON.stringify(p)){
   parkedTown=null;
   ready=true;use.disabled=save.disabled=false;paint();
  }
  else{
   if(p.hearts)$('guide').checked=true;if(p.landholders)$('lots').checked=true;
   sync();schedule(p.landscape?.watersheds&&p.settings.target<=192?100:0,false,true);
  }
 }
 button(actions,'world-generate','Refresh preview',()=>schedule(0));
 const roll=button(actions,'roll','Randomize town',()=>{
  const held=Object.fromEntries(Object.entries(seedControls).map(([k,v])=>[k,v.lock.checked]));
  randomPreview(held,0);
 },'primary');
 function randomPreview(held,attempt){
  nwRollWorld(p,held);
  sync();recipes.value='custom';
  schedule(0,false,false,{held,attempt});
 }
 const shuffle=button(paths,'shuffle','Shuffle town settings',()=>{
  nwRandomizeStudio(p,'shuffle','all');
  sync();schedule();
 });

 make(seeds,'p',null,'Locks keep a section’s settings and seed when you reroll or shuffle. Placement still follows available land.','hint');
 const hint={settlement:'Civic buildings count toward the total. Open sites leave room for later edits.',parcels:'Adjust the usable space along the street and behind each building.',buildings:'Mixed lets neighborhoods favor different shapes. Stamps take priority where they fit.',districts:'Mixed distributes neighborhoods across the town. Choose one to give the entire town that character.',landmarks:'Public spaces reserve extra land. Only buildings can keep a saved map label.'};
 for(const layer of nwStudioLayers){
  const page=['settlement','roads'].includes(layer)?layoutPage:['parcels','buildings'].includes(layer)?propertyPage:civicPage;
  const g=groups[layer]=make(page,'details','section-'+layer),summary=make(g,'summary',null,pretty(layer));
  captions[layer]=make(summary,'span');
  g.open=['settlement','parcels','districts'].includes(layer);
  const line=row(g,'locks');
  const lock=locks[layer]=check(line,'lock-'+layer,'Lock');
  make(line,'small','seed-'+layer);
  lock.onchange=()=>{
   if(lock.checked&&Number.isInteger(p.seed)&&p.seed>=0&&p.seed<=4294967295)p.locks[layer]=p.seed;
   else{delete p.locks[layer];lock.checked=false;}
   schedule();
  };
  button(line,'vary-'+layer,'Shuffle',()=>{nwRandomizeStudio(p,'shuffle',layer);sync();schedule();});
  const pair=layer==='settlement'?row(g):null;
  for(const [key,d] of Object.entries(NW_TOWN_CONTROLS[layer])){
   const v=d.values;
   let input;
   if(d.type!=='select'){
    const l=make(d.type==='number'&&pair?pair:g,'label',null,d.title);
    if(d.type==='range')outputs[key]=make(l,'output');
    input=make(l,'input',key);input.type=d.type;input.min=v[0];input.max=v[1];input.step=1;
   }else input=select(g,key,d.title,v.map(x=>[x,d.options?.[x]?.title??pretty(x)]));
   fields[key]=input;
   input.oninput=()=>{p.settings[key]=d.type==='select'?input.value:input.valueAsNumber;schedule();};
  }
  if(layer==='landmarks'){
   const places=row(g,'grid');
   for(const key of nwStudioSites){
    const toggle=check(places,'place-'+key,nwStudioTitles[key]);
    toggle.parentNode.title=NW_TOWN_REGISTRY.places[key].hint;
    toggle.onchange=()=>{
     p.places=nwStudioSites.filter(k=>$('place-'+k).checked);schedule();
    };
   }
   check(g,'labels','Keep civic names as map labels').onchange=()=>{p.labels=$('labels').checked;schedule();};
  }
  make(g,'p','hint-'+layer,hint[layer],'hint');
 }
 let advanced=p.advanced??nwNewTownOptions();
 const heartBox=make(groups.settlement,'div','heart-box');
 heartBox.style.cssText='padding:10px;background:#e5ede1;border-radius:9px;display:grid;gap:8px';
 const realism=check(heartBox,'realism','Realism · Settlement anchors');
 const heartPanel=make(heartBox,'div','heart-controls');
 make(heartPanel,'p',null,'Choose Centers above. Anchors guide development. Select actual buildings and spaces under Landmarks.','hint');
 const heartRows=[];
 let placing=-1;
 for(let i=0;i<3;i++){
  const box=make(heartPanel,'div','anchor-'+i);
  box.style.cssText='border-top:1px solid #b1c5b3;margin-top:8px;padding-top:6px';
  const kind=select(box,'heart-kind-'+i,'Center '+(i+1),Object.entries(nwHeartTypes).map(([k,v])=>[k,v[0]]));
  const hint=make(box,'p',null,null,'hint');
  const label=make(box,'label',null,'Influence'),out=make(label,'output');
  const power=make(label,'input','heart-strength-'+i);
  power.type='range';power.min=25;power.max=200;power.step=1;
  const buttons=row(box);
  const pin=button(buttons,'heart-pin-'+i,'Place on map',()=>{
   if(!ready)return;
   placing=placing===i?-1:i;
   if(placing>=0){$('guide').checked=true;paint();}
   syncHearts();
   report(placing<0?'Placement canceled.':'Click the preview to place center '+(i+1)+'. It snaps to available frontage.');
  });
  const auto=button(buttons,'heart-auto-'+i,'Auto',()=>{p.hearts[i].position=null;schedule();});
  pin.setAttribute('aria-label','Place center '+(i+1)+' on map');
  auto.setAttribute('aria-label','Use automatic position for center '+(i+1));
  const info=make(box,'p','heart-info-'+i,null,'hint');
  kind.onchange=()=>{p.hearts[i].kind=kind.value;schedule();};
  power.oninput=()=>{p.hearts[i].strength=power.valueAsNumber;schedule();};
  heartRows.push({box,kind,hint,power,out,pin,auto,info});
 }
 realism.onchange=()=>{
  if(realism.checked){p.hearts=[];$('guide').checked=true;}
  else{delete p.hearts;delete p.highways;delete p.forgotten;delete p.frontier;delete p.landholders;delete p.builders;delete p.quarters;delete p.masons;delete p.household;delete p.charter;delete p.expansion;}
  schedule();
 };
 function syncHearts(){
  const active=!!p.hearts;

  realism.checked=active;heartPanel.hidden=!active;
  syncCharter();
  household.checked=!!p.household;housePanel.hidden=!p.household;
  if(p.household){
   growthMode.checked=!!p.household.growth;
   growthPanel.hidden=!growthMode.checked;
   growthStage.value=String(p.household.growth??3);
   tradeMode.checked=!!p.household.guild;
   tradePanel.hidden=!tradeMode.checked;
   houseKind.parentElement.hidden=tradeMode.checked;
   tradeKind.value=p.household.guild??'auto';
   courtMode.checked=!!p.household.layout;
   courtPanel.hidden=!courtMode.checked;
   courtLayout.value=p.household.layout??'auto';
   houseKind.value=p.household.kind;
   houseShare.value=p.household.share;houseValue.textContent=p.household.share+'%';
   houseLabels.checked=p.household.labels;
   houseDriveway.checked=p.household.driveway!==false;
  }
  houseShare.disabled=!!p.charter;
  masonFamily.disabled=!!p.charter;
  masons.checked=!!p.masons;masonPanel.hidden=!p.masons;
  if(p.masons){
   masonFamily.value=p.masons.family;
   for(const [key,input,value] of masonControls){
    input.value=p.masons[key];value.textContent=input.value+'%';
    input.disabled=key==='complexity'&&(!!p.charter||p.masons.family!=='auto');
   }
  }
  living.checked=!!p.quarters;quarterPanel.hidden=!p.quarters;
  if(p.quarters){
   lanes.checked=p.quarters.lanes;
   for(const [key,input,value] of quarterControls){
    input.value=p.quarters[key];value.textContent=input.value+'%';
   }
  }
  master.checked=!!p.builders;buildPanel.hidden=!p.builders;
  if(p.builders)for(const [key,input,value] of buildControls){
   input.value=p.builders[key];value.textContent=input.value+'%';
  }
  owners.checked=!!p.landholders;parcelPanel.hidden=!p.landholders;
  if(p.landholders){
   corners.checked=p.landholders.corners;
   for(const [key,input,value] of parcelControls){
    input.value=p.landholders[key];value.textContent=input.value+'%';
   }
  }
  frontier.checked=!!p.frontier;edgePanel.hidden=!p.frontier;
  if(p.frontier)for(const [key,input,value] of edgeControls){
   input.value=p.frontier[key];value.textContent=input.value+(key==='clusters'?'':'%');
  }
  local.checked=!!p.forgotten;localPanel.hidden=!p.forgotten;
  if(p.forgotten){
   circulation.value=p.forgotten.circulation;percent.textContent=circulation.value+'%';
   for(const [id,box] of localChecks)box.checked=p.forgotten[id];
  }
  highway.checked=!!p.highways;roadPanel.hidden=!p.highways;
  if(p.highways){
   alignment.value=p.highways.alignment;level.textContent=alignment.value+'%';
   for(const [side,box] of gates)box.checked=p.highways.exits.includes(side);
  }
  canvas.style.cursor=placing<0?'grab':'crosshair';
  if(!active)return;
  const n=p.settings.centers;
  if(Number.isInteger(n)&&n>=1&&n<=3){
   p.hearts.length=Math.min(n,p.hearts.length);
   while(p.hearts.length<n)p.hearts.push({kind:['market','green','hall'][p.hearts.length],strength:100,position:null});
  }
  for(const [i,r] of heartRows.entries()){
   const h=p.hearts[i];r.box.hidden=!h;if(!h)continue;
   r.kind.value=h.kind;r.hint.textContent=nwHeartTypes[h.kind][1];
   r.power.value=h.strength;r.out.textContent=h.strength+'%';
   r.pin.textContent=placing===i?'Cancel placement':'Place on map';r.pin.disabled=!ready;
   r.pin.setAttribute('aria-pressed',String(placing===i));
   r.auto.disabled=h.position===null;
   const c=ready&&city?.settlement.centers[i];
   r.info.textContent=(h.position?'Requested '+h.position.join('%, ')+'%':'Automatic')+(c?' · '+c.population+' buildings':'');
  }
 }
 const lattice=()=>!['linear','radial','concentric'].includes(NW_TOWN_REGISTRY.roads[p.settings.pattern].strategy);
 make(root,'style',null,`
 .mix{display:grid;grid-template-columns:1fr 1fr;gap:6px}
 .mix label{display:flex;align-items:center;justify-content:space-between;gap:4px;font-weight:500;overflow-wrap:anywhere}
 .mix input[type=number]{width:63px;flex-shrink:0;padding:5px;margin:0}
 .draft{height:auto;aspect-ratio:1;max-width:270px;background:#f2f1e4;border:1px solid #b4c5b9;border-radius:8px;cursor:crosshair;touch-action:none;margin:6px auto}
 .control{padding:8px 0}.control output{float:right}.control input{width:100%;display:block}
 `);
 const sizes=select(groups.settlement,'size','Quick size',[['','Custom'],[6,'Homestead · 6'],[18,'Hamlet · 18'],[72,'Village · 72'],[180,'Town · 180'],[500,'City · 500'],[1000,'Large city · 1,000'],[2048,'Metropolis · 2,048']]);
 sizes.onchange=()=>{if(sizes.value){fields.target.value=sizes.value;fields.target.oninput();}};
 make(groups.settlement,'p',null,'Up to 2,048 buildings. Above 500, choose Refresh after editing.','hint');
 const living=check(groups.districts,'quarters','The Living Quarters · Realism');
 const quarterPanel=make(groups.districts,'div','quarter-settings');
 quarterPanel.style.cssText='padding:12px;margin:8px 0;background:#e5ede1;border-radius:9px';
 const quarterControls=[['identity','District character'],['transition','Neighbor influence']].map(([key,title])=>{
  const label=make(quarterPanel,'label',null,title),value=make(label,'output');
  const input=make(label,'input','quarter-'+key);
  input.type='range';input.min=0;input.max=100;
  input.oninput=()=>{p.quarters[key]=input.valueAsNumber;schedule();};
  return [key,input,value];
 });
 make(quarterPanel,'p',null,'Character changes lot proportions, height, setback and mixed footprints. Neighbor influence softens borders within 56 m. District counts stay fixed.','hint');
 const lanes=check(quarterPanel,'quarter-lanes','Narrow eligible workshop streets');
 lanes.onchange=()=>{p.quarters.lanes=lanes.checked;schedule();};
 const quarterView=check(quarterPanel,'quarter-view','Mark influenced sites in purple and workshop lanes in orange',true);
 quarterView.onchange=()=>paint();
 const quarterCount=make(quarterPanel,'p','quarter-results',null,'hint');
 living.onchange=()=>{
  if(living.checked){p.hearts??=[];p.quarters={identity:85,transition:60,lanes:true};}
  else delete p.quarters;
  schedule();
 };
 const charterMode=check(groups.buildings,'charter','The Architectural Charter');
 const charterPanel=make(groups.buildings,'div','charter-panel');
 charterPanel.style.cssText='padding:12px;margin:8px 0;background:#e5ede1;border-radius:9px';
 const expansion=check(charterPanel,'expansion','The Great Expansion');
 make(charterPanel,'p',null,'Style every eligible roof and allow up to seven buildings on wide enclosed courts. Reserves space for new records. Disable to reproduce earlier charters.','hint');
 expansion.onchange=()=>{if(expansion.checked)p.expansion=true;else delete p.expansion;schedule();};
 const charterDistrict=select(charterPanel,'charter-district','District',NW_DISTRICTS.map(k=>[k,NW_TOWN_REGISTRY.districts[k].title]));
 const charterRule=()=>p.charter[charterDistrict.value];
 const charterFields=[];
 function charterChoice(key,title,options){
  const input=select(charterPanel,'charter-'+key,title,options);
  input.onchange=()=>{charterRule()[key]=input.value;schedule();};
  charterFields.push({input,key});
 }
 function charterRange(key,title){
  const label=make(charterPanel,'label',null,title),value=make(label,'output');
  const input=make(label,'input','charter-'+key);
  input.type='range';input.min=0;input.max=100;
  input.oninput=()=>{charterRule()[key]=input.valueAsNumber;schedule();};
  charterFields.push({input,key,value});
 }
 charterChoice('family','Preferred footprint',Object.entries(NW_MASON_NAMES));
 charterRange('weight','Try preferred footprint');
 charterRange('complexity','Complexity of other designs');
 charterRange('wealth','Wealth · size and height');
 charterChoice('profile','Roof profile',['auto','gabled','hipped'].map(k=>[k,pretty(k)]));
 charterChoice('material','Roof material',['auto','tile','slate','stone','thatch'].map(k=>[k,pretty(k)]));
 charterRange('share','Lots to try with The Household');
 charterChoice('trade','Property type with The Guilds',[['inherit','Use Guilds setting'],['auto','District mix'],...Object.entries(NW_ESTATE_GUILDS).map(([k,g])=>[k,g.title])]);
 make(charterPanel,'p',null,'Use Mixed footprints without fixed weights. District rules replace global family, complexity and household share. Small lots can simplify. Enable The Household for outbuildings and The Guilds for trades.','hint');
 const charterActions=row(charterPanel);
 button(charterActions,'charter-copy','Copy to all districts',()=>{
  const rule=charterRule();
  for(const key of NW_DISTRICTS)p.charter[key]={...rule};
  schedule();
 });
 button(charterActions,'charter-reset','Reset district',()=>{
  const key=charterDistrict.value;p.charter[key]=newCharter()[key];schedule();
 });
 button(charterActions,'save-charter','Save charter',()=>{
  const blob=new Blob([JSON.stringify({format:'mappo-architecture-charter',formatVersion:1,districts:p.charter})],{type:'application/json'});
  const a=make(root,'a');a.download='Architecture.charter.json';
  const url=a.href=URL.createObjectURL(blob);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
 });
 const charterCount=make(charterPanel,'p','charter-results',null,'hint'),charterList=row(charterPanel);
 charterMode.onchange=()=>{
  if(charterMode.checked){p.hearts??=[];p.charter=newCharter();p.expansion=true;}
  else{delete p.charter;delete p.expansion;}
  schedule();
 };
 function syncCharter(){
  charterMode.checked=!!p.charter;charterPanel.hidden=!p.charter;
  if(!p.charter)return;
  expansion.checked=!!p.expansion;
  if(!p.charter[charterDistrict.value])charterDistrict.value=NW_DISTRICTS[0];
  for(const {input,key,value} of charterFields){
   input.value=charterRule()[key];
   if(value)value.textContent=input.value+'%';
  }
 }
 charterDistrict.onchange=syncCharter;
 function showCharter(rows){
  const missed=rows.filter(b=>!b.styled).length;
  charterCount.textContent=rows.length+' properties · '+rows.reduce((n,b)=>n+b.memberIds.length,0)+' outbuildings. '+
   (missed?missed+' properties use default roofs at map capacity.':'Select a district to visit its properties.');
  if(p.expansion&&rows.length>1536)charterCount.textContent+=' For large towns, move one building at a time. Complex edits may reach work limits.'
  for(const key of NW_DISTRICTS){
   const sites=rows.filter(b=>b.district===key);
   if(!sites.length)continue;
   let i=0;
   button(charterList,'visit-charter-'+key,NW_TOWN_REGISTRY.districts[key].title+' · '+sites.length,()=>{
    charterDistrict.value=key;syncCharter();focus(sites[i++%sites.length],46);
   });
  }
 }
 const household=check(groups.buildings,'household','The Household · Royal Estates');
 const housePanel=make(groups.buildings,'div','household-settings');
 housePanel.style.cssText='padding:12px;margin:8px 0;background:#e5ede1;border-radius:9px';
 const houseKind=select(housePanel,'household-kind','Detached building',[['auto','Automatic · district mix'],...Object.entries(nwHouseholdNames)]);
 const houseLabel=make(housePanel,'label',null,'Share of lots to try'),houseValue=make(houseLabel,'output');
 const houseShare=make(houseLabel,'input','household-share');
 houseShare.type='range';houseShare.min=0;houseShare.max=100;
 const tradeMode=check(housePanel,'estate-guilds','The Guilds · specialized properties');
 const tradePanel=make(housePanel,'div','estate-settings');
 const trades=Object.entries(NW_ESTATE_GUILDS).map(([key,g])=>[key,g.title]);
 const tradeKind=select(tradePanel,'estate-trade','Property type',[['auto','Automatic · district mix'],...trades]);
 make(tradePanel,'p',null,'Each property pairs a main building with its trade building. Enable The Inner Court for a second wing on larger lots. Choose a type below to visit examples.','hint');
 const tradeList=make(tradePanel,'div','estate-list',null,'row');
 tradeMode.onchange=()=>{
  if(tradeMode.checked){p.household.guild='auto';p.household.driveway=houseDriveway.checked;}
  else{delete p.household.guild;if(!p.household.layout&&!p.household.growth&&p.household.driveway)delete p.household.driveway;}
  schedule();
 };
 tradeKind.onchange=()=>{p.household.guild=tradeKind.value;schedule();};
 const growthMode=check(housePanel,'estate-growth','The Growing Estate');
 const growthPanel=make(housePanel,'div','growth-settings');
 const phases=['House addition','Workshop or outbuilding','Later wing'];
 const growthStage=select(growthPanel,'growth-stage','Build through',phases.map((name,i)=>[String(i+1),(i+1)+' · '+name]));
 const growthView=check(growthPanel,'growth-view','Highlight additions',true);
 make(growthPanel,'p',null,'Space permitting, extend a rear wall, expand a detached building and add a later wing. Click a stage below to tour the additions.','hint');
 const growthList=make(growthPanel,'div','growth-list',null,'row');
 growthMode.onchange=()=>{
  if(growthMode.checked){p.household.growth=3;p.household.driveway=houseDriveway.checked;}
  else{delete p.household.growth;if(!p.household.layout&&!p.household.guild&&p.household.driveway)delete p.household.driveway;}
  schedule();
 };
 growthStage.onchange=()=>{p.household.growth=Number(growthStage.value);schedule();};
 growthView.onchange=()=>paint();
 const courtMode=check(housePanel,'inner-court','The Inner Court · 3–7 buildings');
 const courtPanel=make(housePanel,'div','court-settings');
 const layoutNames={ell:'L-shaped',yard:'U-shaped',enclosed:'Enclosed'};
 const courtLayout=select(courtPanel,'court-layout','Courtyard layout',[['auto','Automatic · mixed courts'],...Object.entries(layoutNames)]);
 const courtView=check(courtPanel,'court-view','Highlight open court space',true);
 make(courtPanel,'p',null,'The house faces the street across an open yard. Extra wings face inward. Deep lots suit an L, wide lots suit a U. Enclosed courts add a lodge and shed on either side of the entrance. Smaller lots try one outbuilding.','hint');
 const courtCount=make(courtPanel,'p','court-results',null,'hint');
 const courtList=make(courtPanel,'div','court-list',null,'row');
 courtMode.onchange=()=>{
  if(courtMode.checked){p.household.layout='auto';p.household.driveway=houseDriveway.checked;}
  else{delete p.household.layout;if(!p.household.guild&&!p.household.growth&&p.household.driveway)delete p.household.driveway;}
  schedule();
 };
 courtLayout.onchange=()=>{p.household.layout=courtLayout.value;schedule();};
 courtView.onchange=()=>paint();
 const houseDriveway=check(housePanel,'household-driveway','Add entrances and driveways to outbuildings');
 const houseLabels=check(housePanel,'household-labels','Keep outbuilding and guild names as map labels');
 make(housePanel,'p',null,'The target counts main buildings. The first outbuilding follows your preference. The main building may narrow or move back to make room. Only the main building needs street access. Wide lots fit more often.','hint');
 const houseCount=make(housePanel,'p','household-results',null,'hint');
 const houseList=make(housePanel,'div','household-list',null,'row');
 household.onchange=()=>{
  if(household.checked){p.hearts??=[];p.household={kind:'auto',share:60,labels:true,driveway:false};}
  else delete p.household;
  schedule();
 };
 houseKind.onchange=()=>{p.household.kind=houseKind.value;schedule();};
 houseShare.oninput=()=>{p.household.share=houseShare.valueAsNumber;schedule();};
 houseDriveway.onchange=()=>{
  if(p.household.layout||p.household.guild||p.household.growth)p.household.driveway=houseDriveway.checked;
  else if(houseDriveway.checked)delete p.household.driveway;
  else p.household.driveway=false;
  schedule();
 };
 houseLabels.onchange=()=>{p.household.labels=houseLabels.checked;schedule();};
 function showHouseholds({properties,attempted,capacityLimited,courts,guilds,growth}){
  if(growth){
   if(!growth.length)growthList.textContent='No room for additions. Try deeper lots.';
   for(const [i,name] of phases.entries()){
    const parts=growth.filter(b=>b.phase===i+1);
    if(!parts.length)continue;
    let n=0;
    button(growthList,'visit-growth-'+(i+1),name+' · '+parts.length,()=>focus(parts[n++%parts.length].corners[0],44));
   }
  }
  if(guilds)for(const [key,name] of trades){
   const examples=guilds.filter(g=>g.trade===key);
   if(!examples.length)continue;
   let i=0;
   button(tradeList,'visit-estate-'+key,name+' · '+examples.length,()=>focus(examples[i++%examples.length],44));
  }
  if(courts){
   const pairs=properties.length-courts.reduce((n,c)=>n+c.memberIds.length,0);
   const large=courts.filter(c=>c.memberIds.length>4).length;
   courtCount.textContent=courts.length+' courts · '+(large?large+' with 6–7 buildings · ':'')+pairs+' paired properties. '+(courts.length?'Select a layout to visit its courts.':'Try wider, deeper lots or a smaller outbuilding.');
   for(const [layout,name] of Object.entries(layoutNames)){
    const examples=courts.filter(c=>c.layout===layout);
    if(!examples.length)continue;
    let i=0;
    button(courtList,'visit-court-'+layout,name+' · '+examples.length,()=>{
     const c=examples[i++%examples.length];
     focus(c,42);
     courtCount.textContent=name+' · '+(c.memberIds.length+1)+' buildings · '+c.width.toFixed(1)+' × '+c.depth.toFixed(1)+' m clear';
    });
   }
  }
  houseCount.textContent=properties.length+' outbuildings · '+attempted+' candidate lots. '+
   (capacityLimited?'Map capacity reached. Reduce the main count to leave editing space.':
    !properties.length?'Try larger frontages, greater depth or storage sheds.':'Select a type to visit each property.');
  for(const [kind,name] of Object.entries(nwEstateNames)){
   const examples=properties.filter(b=>b.kind===kind);
   if(!examples.length)continue;
   let i=0;
   button(houseList,'visit-household-'+kind,name+' · '+examples.length,()=>focus(examples[i++%examples.length],44));
  }
 }
 const masons=check(groups.buildings,'masons','The Master Masons · Royal Estates');
 const masonPanel=make(groups.buildings,'div','mason-settings');
 masonPanel.style.cssText='padding:12px;margin:8px 0;background:#e5ede1;border-radius:9px';
 const masonFamily=select(masonPanel,'mason-family','Design preference',[['auto','Automatic · district mix'],...Object.entries(NW_MASON_NAMES)]);
 masonFamily.onchange=()=>{p.masons.family=masonFamily.value;schedule();};
 const masonControls=[['complexity','Architectural complexity'],['variety','Footprint variety']].map(([key,title])=>{
  const label=make(masonPanel,'label',null,title),value=make(label,'output');
  const input=make(label,'input','mason-'+key);
  input.type='range';input.min=0;input.max=100;
  input.oninput=()=>{p.masons[key]=input.valueAsNumber;schedule();};
  return [key,input,value];
 });
 make(masonPanel,'p',null,'Use Mixed footprints with no fixed weights. Complexity unlocks larger designs in Automatic. Variety changes proportions and the mix of families. Small lots simplify. Select a family below to visit each example.','hint');
 const masonCount=make(masonPanel,'p','mason-results',null,'hint');
 const masonList=make(masonPanel,'div','mason-list',null,'row');
 masons.onchange=()=>{
  if(masons.checked){p.hearts??=[];p.masons={family:'auto',complexity:70,variety:75};}
  else delete p.masons;
  schedule();
 };
 function showMasons(rows){
  const examples=new Map();
  for(const b of rows){
   if(!examples.has(b.family))examples.set(b.family,[]);
   examples.get(b.family).push(b);
  }
  masonCount.textContent=rows.length?rows.length+' buildings · '+examples.size+' families · '+rows.filter(b=>b.simplified).length+' simplified':
   'No eligible buildings. Check Mixed footprints, weights, stamps and landmarks.';
  for(const [key,places] of examples){
   let i=0;
   button(masonList,'visit-mason-'+key,NW_MASON_NAMES[key]+' · '+places.length,()=>{
    focus(places[i++%places.length],54);
   });
  }
 }
 const master=check(groups.buildings,'builders','The Master Builders · Realism');
 const buildPanel=make(groups.buildings,'div','builder-settings');
 buildPanel.style.cssText='padding:12px;margin:8px 0;background:#e5ede1;border-radius:9px';
 const buildControls=[['setback','Front setback'],['alignment','Street alignment'],['variety','Architectural variety'],['fill','Lot coverage preference']].map(([key,title])=>{
  const label=make(buildPanel,'label',null,title),value=make(label,'output');
  const input=make(label,'input','builder-'+key);
  input.type='range';input.min=0;input.max=100;
  input.oninput=()=>{p.builders[key]=input.valueAsNumber;schedule();};
  return [key,input,value];
 });
 make(buildPanel,'p',null,'Higher alignment follows the street and neighboring doors. Lower alignment follows the lot. Variety changes mixed forms. Coverage adjusts size within the usable lot. Landmarks and stamp requests keep their original placement.','hint');
 const doors=check(buildPanel,'builder-doors','Show entrances and paths',true);
 doors.onchange=()=>paint();
 const buildCount=make(buildPanel,'p','builder-results',null,'hint');
 master.onchange=()=>{
  if(master.checked){p.hearts??=[];p.builders={setback:50,alignment:65,variety:75,fill:75};}
  else delete p.builders;
  schedule();
 };
 const owners=check(groups.parcels,'landholders','The Landholders · Realism');
 const parcelPanel=make(groups.parcels,'div','land-settings');
 parcelPanel.style.cssText='padding:12px;margin:8px 0;background:#e5ede1;border-radius:9px';
 const parcelControls=[['street','Street influence'],['contrast','Density contrast'],['division','Division variation']].map(([key,title])=>{
  const label=make(parcelPanel,'label',null,title),value=make(label,'output');
  const input=make(label,'input','land-'+key);
  input.type='range';input.min=0;input.max=100;
  input.oninput=()=>{p.landholders[key]=input.valueAsNumber;schedule();};
  return [key,input,value];
 });
 const corners=check(parcelPanel,'land-corners','Set back intersection corners');
 corners.onchange=()=>{p.landholders.corners=corners.checked;schedule();};
 make(parcelPanel,'p',null,'Wider streets favor narrow frontages. Less crowded areas gain deeper yards. Division variation shifts boundaries between neighbors. With Lots on, hover for measurements. Gold marks corner lots.','hint');
 const landCount=make(parcelPanel,'p','land-results',null,'hint');
 const measure=make(stage,'div','land-measure',null,'stats');
 measure.style.cssText='top:12px;bottom:auto';measure.hidden=true;
 owners.onchange=()=>{
  if(owners.checked){p.hearts??=[];p.landholders={street:75,contrast:75,division:65,corners:true};$('lots').checked=true;}
  else delete p.landholders;
  schedule();
 };
 const frontier=check(groups.settlement,'frontier','Organic Frontier · Realism');
 const edgePanel=make(groups.settlement,'div','frontier-settings');
 edgePanel.style.cssText='padding:12px;margin:8px 0;background:#e5ede1;border-radius:9px';
 const edgeControls=[['taper','Edge taper',100],['clusters','Outlying clusters',4],['gaps','Group open sites',100]].map(([key,title,max])=>{
  const label=make(edgePanel,'label',null,title),value=make(label,'output');
  const input=make(label,'input','frontier-'+key);
  input.type='range';input.min=0;input.max=max;
  input.oninput=()=>{p.frontier[key]=input.valueAsNumber;schedule();};
  return [key,input,value];
 });
 make(edgePanel,'p',null,'Natural borders follow streets. Drawn borders keep their shape. Taper varies outer density. Clusters need room for at least three buildings. Grouping uses your existing open sites.','hint');
 const edgeCount=make(edgePanel,'p','frontier-results',null,'hint');
 const edgeView=check(edgePanel,'frontier-view','Mark clusters in blue and commons in green',true);
 edgeView.onchange=()=>paint();
 frontier.onchange=()=>{
  if(frontier.checked){p.hearts??=[];p.frontier={taper:65,clusters:2,gaps:75};$('guide').checked=true;}
  else delete p.frontier;
  schedule();
 };
 const shape=select(groups.settlement,'shape','Settlement silhouette',Object.entries(nwStudioShapes));
 const shapeHint=make(groups.settlement,'p',null,'Use organic, grid, branching or hybrid streets for a shaped town.','hint');
 const outlineBox=make(groups.settlement,'div','outline-box');
 make(outlineBox,'p',null,'Click 3–32 corners in order. The last corner connects to the first. Leave broad connections between neighborhoods.','hint');
 const sketch=make(outlineBox,'canvas','outline',null,'draft');sketch.width=sketch.height=400;
 sketch.setAttribute('aria-label','Draw the settlement boundary by clicking corners');
 const undoLine=row(outlineBox);
 button(undoLine,'undo-corner','Undo corner',()=>{advanced.outline.pop();schedule();});
 button(undoLine,'clear-outline','Clear',()=>{advanced.outline=[];schedule();});
 function ink(){
  const g=sketch.getContext('2d');g.clearRect(0,0,400,400);
  g.strokeStyle='#d8ddcf';g.lineWidth=1;g.beginPath();
  for(let j=40;j<400;j+=40){g.moveTo(j,0);g.lineTo(j,400);g.moveTo(0,j);g.lineTo(400,j);}
  g.stroke();g.beginPath();
  for(const [x,y] of advanced.outline)g.lineTo(4*x,4*y);
  g.closePath();g.fillStyle='#528e7840';g.fill();g.strokeStyle='#245748';g.lineWidth=3;g.stroke();
  for(const [x,y] of advanced.outline){g.fillStyle='#a65024';g.beginPath();g.arc(4*x,4*y,5,0,2*Math.PI);g.fill();}
 }
 sketch.onclick=e=>{
  if(advanced.outline.length>=32)return;
  const pt=[Math.round(100*e.offsetX/sketch.clientWidth),Math.round(100*e.offsetY/sketch.clientHeight)];
  advanced.outline.push(pt);schedule();
 };
 shape.onchange=()=>{advanced.shape=shape.value;advanced.outline=[];schedule();};
 const sliders=[];
 function dial(parent,key,title,min,max,unit,street=false){
  const label=make(parent,'label',null,title,'control'),value=make(label,'output'),input=make(label,'input',key);
  input.type='range';input.min=min;input.max=max;
  input.oninput=()=>{(street?advanced.streets:advanced)[key]=input.valueAsNumber;schedule();};
  sliders.push(()=>{const source=street?advanced.streets??nwStreetMixDefaults:advanced;input.value=source[key];value.textContent=source[key]+unit;});
  return label;
 }
 dial(groups.settlement,'compactness','Compactness',0,100,'%');
 dial(groups.buildings,'scale','Building size',60,120,'%');
 const highway=check(groups.roads,'highways','King’s Highways · Realism');
 highway.parentNode.title='Enable settlement anchors and connect them by primary roads';
 const roadPanel=make(groups.roads,'div','highway-settings');
 roadPanel.style.cssText='padding:12px;margin:8px 0;background:#e5ede1;border-radius:9px';
 make(roadPanel,'strong',null,'Regional approaches');
 const directions=row(roadPanel,'grid');
 const gates=['north','east','south','west'].map(side=>{
  const box=check(directions,'gate-'+side,pretty(side));
  box.onchange=()=>{p.highways.exits=gates.filter(([,b])=>b.checked).map(([id])=>id);schedule();};
  return [side,box];
 });
 const routing=make(roadPanel,'label',null,'Prefer smoother turns'),level=make(routing,'output');
 const alignment=make(routing,'input','highway-alignment');
 alignment.type='range';alignment.min=0;alignment.max=100;
 alignment.oninput=()=>{p.highways.alignment=alignment.valueAsNumber;schedule();};
 make(roadPanel,'p',null,'Center 1 connects to every other center and selected exit. At 0% routes favor distance. Higher values favor straighter streets. Use the road hierarchy below to set widths.','hint');
 const route=select(roadPanel,'highway-view','Show on preview',[['all','All primary roads'],['none','Hide routes']]);
 route.onchange=()=>paint();
 highway.onchange=()=>{
  if(highway.checked){
   p.hearts??=[];p.highways={exits:['east','west'],alignment:60};
   $('guide').checked=true;route.value='all';
  }else delete p.highways;
  schedule();
 };
 const local=check(groups.roads,'forgotten','Forgotten Streets · Realism');
 const localPanel=make(groups.roads,'div','local-settings');
 localPanel.style.cssText=roadPanel.style.cssText;
 const loopsLabel=make(localPanel,'label',null,'Keep extra local links'),percent=make(loopsLabel,'output');
 const circulation=make(loopsLabel,'input','circulation');
 circulation.type='range';circulation.min=0;circulation.max=100;
 circulation.oninput=()=>{p.forgotten.circulation=circulation.valueAsNumber;schedule();};
 const localChecks=[['alleys','Narrow quiet streets into alleys'],['footpaths','Use 1.5 m walking shortcuts for extra links'],['trim','Shorten unused street ends']].map(([id,title])=>{
  const box=check(localPanel,'local-'+id,title);
  box.onchange=()=>{p.forgotten[id]=box.checked;schedule();};
  return [id,box];
 });
 const trace=check(localPanel,'local-view','Highlight alleys and extra links',true);
 trace.onchange=()=>paint();
 make(localPanel,'p',null,'Teal marks alleys. Violet marks extra links between connected streets. Walking shortcuts remain public roads. With no spare loops, the slider has no effect.','hint');
 const tally=make(localPanel,'p','local-results',null,'hint');
 local.onchange=()=>{
  if(local.checked){
   p.hearts??=[];p.forgotten={circulation:50,alleys:true,footpaths:true,trim:true};
  }else delete p.forgotten;
  schedule();
 };
 const hierarchy=check(groups.roads,'hierarchy','Customize road hierarchy');
 hierarchy.onchange=()=>{advanced.streets=hierarchy.checked?{...nwStreetMixDefaults}:null;schedule();};
 const widths=make(groups.roads,'div','widths');
 dial(widths,'main','Main road',6,8,' m',true);
 dial(widths,'local','Secondary street',4,6,' m',true);
 dial(widths,'alley','Alley',2,3,' m',true);
 const junctions=make(widths,'div','junctions');
 dial(junctions,'intersections','Extra intersections',0,100,'%',true);
 dial(junctions,'deadEnds','Keep dead ends',0,100,'%',true);
 make(widths,'p',null,'Widths apply where each street type occurs. Civic approaches may need more room. Junction sliders set chances for eligible links.','hint');
 const mixes=[];
 for(const [group,field,title] of [['districts','mode','District weights'],['forms','form','Footprint weights']]){
  const box=group==='forms'?groups.buildings:groups.districts;
  const label=check(box,'weight-'+group,title);
  const block=make(box,'div'),summary=make(block,'p',null,null,'hint'),list=row(block,'mix');
  const keys=Object.keys(NW_TOWN_REGISTRY[group]),sliders=[];
  label.onchange=()=>{
   advanced[group]=label.checked?Object.fromEntries(keys.map(k=>[k,1])):{};
   if(label.checked)p.settings[field]=fields[field].value='mixed';
   schedule();
  };
  for(const key of keys){
   const l=make(list,'label',null,NW_TOWN_REGISTRY[group][key].title),input=make(l,'input',group+'-'+key);
   input.type='number';input.min=0;input.max=100;
   l.classList.add('tune');sliders.push(nwStudioSlider(make,input,l.firstChild.textContent));
   input.oninput=()=>{
    const weights=advanced[group];
    if(input.valueAsNumber===0)delete weights[key];else weights[key]=input.valueAsNumber;
    schedule();
   };
  }
  make(block,'p',null,'Use 0 to exclude a choice. Weights are relative.'+(group==='forms'?' Civic designs and assigned stamps take priority.':''),'hint');
  mixes.push(()=>{
   const weights=advanced[group],sum=Object.values(weights).reduce((a,b)=>a+b,0);
   label.checked=Object.keys(weights).length>0;block.hidden=!label.checked;fields[field].disabled=label.checked;
   for(const key of keys)$(group+'-'+key).value=weights[key]??0;
   for(const sync of sliders)sync();
   summary.textContent=keys.filter(k=>weights[k]).map(k=>NW_TOWN_REGISTRY[group][k].title+' '+Math.round(weights[k]*100/sum)+'%').join(' · ');
  });
 }
 function syncAdvanced(){
  sizes.value=[6,18,72,180,500,1000,2048].includes(p.settings.target)?String(p.settings.target):'';
  shapeHint.hidden=lattice()&&advanced.shape==='natural';
  shape.value=advanced.shape;outlineBox.hidden=advanced.shape!=='drawn';
  if(!outlineBox.hidden)ink();
  hierarchy.checked=!!advanced.streets;widths.hidden=!hierarchy.checked;junctions.hidden=!lattice();
  for(const f of [...sliders,...mixes])f();
 }

 const stamps=make(propertyPage,'details','stamps');make(stamps,'summary',null,'Custom stamps');
 const which=select(stamps,'which','Assign to',NW_TOWN_REGISTRY.stampTargets.map(k=>[k,nwStudioTitles[k]||NW_TOWN_REGISTRY.districts[k].title+' district']));
 const stampInfo=make(stamps,'p','stamp-info',null,'hint'),stampActions=row(stamps);
 const file=(parent,id,title,callback)=>{
  const input=make(parent,'input',id);input.type='file';input.accept='.json,application/json';input.hidden=true;
  button(parent,id+'-browse',title,()=>input.click());
  input.onchange=async()=>{
   const f=input.files[0];input.value='';if(!f)return;
   const request=++token;reading=true;invalidate();report('Reading '+f.name+'…');
   try{
    if(id==='guild'&&f.size>131072)throw Error('Generation packs must fit in 128 KiB.');
    if(f.size>NW_ARCHIVE_LIMITS.bytes)throw Error('File exceeds the archive limit.');
    const data=new Uint8Array(await f.arrayBuffer());
    if(request!==token)return;
    reading=false;callback(new TextDecoder('utf-8',{fatal:true}).decode(data),data);
   }catch(e){if(request===token){reading=false;report(e.message,true);}}
  };
 };
 file(charterActions,'load-charter','Load charter',text=>{
  const doc=JSON.parse(text);
  if(doc?.format!=='mappo-architecture-charter'||doc.formatVersion!==1||Object.keys(doc).length!==3)
   throw Error('Choose a Mappo architectural charter.');
  const rules=checkCharter(doc.districts);
  p.charter=rules;schedule();
 });
 function setPack(text){
  const pack=nwDecodeAssetPackText(text);
  if(!pack.definitions.length)throw Error('This pack has no buildings.');
  p.stamps[which.value]={text,percent:65,choice:0};stampSync();schedule();
 }
 function fromMap(project){
  const ids=project.world.entities.filter(e=>e.kind==='assetDefinition').map(e=>e.id);
  if(!ids.length)throw Error('No stamps found. Save a building as a stamp first.');
  setPack(nwExportAssetPack(project,ids));
 }
 file(stampActions,'pack','Load pack or map',(text,bytes)=>{
  if(JSON.parse(text).format==='mappo-project')fromMap(nwDecodeNativeDocument(bytes).document.project);
  else setPack(text);
 });
 button(stampActions,'current','From open map',()=>{try{fromMap(current.document.project);}catch(e){report(e.message,true);}});
 button(stampActions,'clear','Remove',()=>{delete p.stamps[which.value];stampSync();schedule();});
 const designs=select(stamps,'design','Design',[]);
 designs.onchange=()=>{p.stamps[which.value].choice=Number(designs.value);schedule();};
 const chance=make(stamps,'label',null,'Stamp chance'),chanceValue=make(chance,'output'),share=make(chance,'input','share');share.type='range';
 share.oninput=()=>{p.stamps[which.value].percent=share.valueAsNumber;chanceValue.textContent=share.value+'%';schedule();};
 const assignments=make(stamps,'p',null,null,'hint');
 function stampSync(){
  const item=p.stamps[which.value];
  const designsInPack=item?JSON.parse(item.text).definitions:[];
  designs.parentNode.hidden=!item;
  designs.replaceChildren(new Option('All designs','0'),...designsInPack.map((d,i)=>new Option(d.name,String(i+1))));
  designs.value=String(item?.choice??0);
  stampInfo.textContent=item?designsInPack.length+' designs loaded. Unusable designs fall back to a fitted building.':'No pack assigned. Use an asset pack or a map with stored stamps.';
  $('clear').disabled=!item;
  chance.hidden=!item||NW_CROWN_BUILDINGS.includes(which.value);
  share.value=item?.percent??65;chanceValue.textContent=share.value+'%';
  assignments.textContent=Object.keys(p.stamps).map(k=>nwStudioTitles[k]||NW_TOWN_REGISTRY.districts[k].title).join(' · ');
 }
 which.onchange=()=>{stampSync();if(reading)schedule();};

 function loadDraft(studio,next,key){
  if(busy()||view()!==current)throw Error('Reopen Generation Studio before loading.');
  studio.check(next);
  studio.town(next); // Fully admit the new town before discarding the existing draft.
  switchDraft(studio,next,key,pack?null:p);
 }
 function readPreset(next){
  if(next?.format==='mappo-mountain-preset'){
   choose('earth',nwWorldPreset(next));
   return;
  }
  if(next?.format!=='mappo-generation-preset')throw Error('Choose a town or landscape preset. Open map saves with Open native.');
  nwCurrentTownPreset(next);
  const selected=nwStudioFor(next);
  if(selected===nwOriginalStudio&&!pack){
   choose('town',next);
  }else loadDraft(selected,next,'custom');
 }
 const guild=make(seeds,'div','guild-panel');

 guild.style.cssText='background:#ede8d8;border:1px solid #d3ccb7;padding:9px;border-radius:8px;overflow-wrap:anywhere';
 make(guild,'strong',null,pack?pack.name:'Community packs');
 make(guild,'p',null,pack?'Pack active · Saved presets include this pack.':'Try community designs in the preview. Your open city stays unchanged.','hint');
 const buttons=row(guild);
 file(buttons,'guild',pack?'Switch pack':'Import pack',text=>{
  const studio=nwGuildStudio(JSON.parse(text)),next=studio.defaults();
  if(p.landscape){next.landscape={...p.landscape};nwSetStudioVersion(next,next.advanced??nwNewTownOptions());}
  loadDraft(studio,next,'guild0');
 });
 if(pack)button(buttons,'unload','Remove pack',()=>switchDraft(null));


 basics.append(fields.target.parentNode,fields.pattern.parentNode);
 settlement.insertBefore(recipes.parentNode,basics);
 for(const [key,title,input,id] of [['land','Land',landInputs.seed,'wild-land'],['water','Water',landInputs.waterSeed,'world-water-roll'],['town','Town',$('seed'),'world-town-roll']]){
  const line=row(seeds,'seed-row'),label=input.parentNode;
  label.firstChild.textContent=title;
  line.append(label);
  const lock=check(line,'hold-'+key,'Hold');
  lock.setAttribute('aria-label','Hold '+key+' seed for this session');
  const b=button(line,id,'Reroll',()=>{
   nwRollWorld(p,{land:key!=='land',water:key!=='water',town:key!=='town'},false);
   sync();schedule();
  });
  b.setAttribute('aria-label','Reroll '+key+' only');
  seeds.insertBefore(line,paths);seedControls[key]={line,lock,button:b};
  lock.onchange=()=>syncRolls();
 }
 seeds.insertBefore(identity,guild);
 make(seeds,'p',null,'Saved presets include seeds, section locks and assigned stamps.','hint');
 pages.reset(advancedOpen);
 function syncRolls(){
  const townFree=nwStudioLayers.some(k=>!Object.hasOwn(p.locks,k));
  for(const [key,{line,lock,button}] of Object.entries(seedControls)){
   line.hidden=key!=='town'&&!Object.hasOwn(p.landscape??{},key==='land'?'seed':'waterSeed');
   if(line.hidden)lock.checked=false;
   button.disabled=lock.checked||key==='town'&&!townFree;
  }
  const held=Object.values(seedControls).filter(v=>v.lock.checked).length;
  const locked=Object.keys(p.locks).length;
  seedPage.description.textContent=held||locked?held+' held · '+locked+' locked':'Holds, locks and packs';
  roll.disabled=seedControls.land.lock.checked&&(seedControls.water.line.hidden||seedControls.water.lock.checked)&&seedControls.town.button.disabled;
 }
 function sync(){
  syncLand();
  advanced=p.advanced??nwNewTownOptions();syncAdvanced();
  $('name').value=p.name;$('seed').value=p.seed;
  for(const [k,input] of Object.entries(fields))input.value=p.settings[k];
  for(const k of nwStudioSites)$('place-'+k).checked=p.places.includes(k);
  $('labels').checked=p.labels;stampSync();
 }
 function adopt(next,recipe='custom'){
  for(const {lock} of Object.values(seedControls))lock.checked=false;
  p=next;if(p.hearts)$('guide').checked=true;if(p.landholders)$('lots').checked=true;sync();schedule(0);recipes.value=recipe;
 }
 function invalidate(){
  parkedTown=null;
  sharedIndex=0;visitShared.disabled=true;climbInfo.textContent='';
  skipIndex=0;visitSkip.disabled=true;reserveInfo.textContent='';showReserves.checked=false;
  rampIndex=0;visitRamp.disabled=true;routeInfo.textContent='';
  civicIndex=0;civicInfo.textContent='';visitCivic.disabled=true;
  centerTour=0;visitCenter.hidden=true;visitCenter.disabled=true;
  bankPoints=null;bankTour=0;visitBank.hidden=true;visitBank.disabled=true;
  shoreIndex=0;shoreInfo.textContent='';visitShore.disabled=true;
  descent=null;descentIndex=0;visitDescent.disabled=true;mountainIndex=0;visitMountain.hidden=true;bendTour=0;visitCurve.hidden=true;
  repairIndex=0;repairInfo.textContent='';visitRepair.disabled=true;
  propertyIndex=0;visitProperty.disabled=true;
  visitQuarter.disabled=true;quarterIndex=0;allocationText.textContent=quarterText.textContent='';
  inspectFlow.disabled=true;flowStep=0;flowReadout.textContent='';
  visitPad.disabled=true;summitIndex=0;
  clearTimeout(timer);delete use.dataset.contender;capacity(null);overlay.checked=false;siteNumber=0;showSurvey(null);ready=false;use.disabled=save.disabled=true;
 }
 function schedule(delay=240,fitWild=false,opening=false,random=null){
  brief.textContent='Preparing preview…';
  ++token;reading=false;invalidate();measure.hidden=true;tally.textContent=edgeCount.textContent=landCount.textContent=buildCount.textContent=quarterCount.textContent=masonCount.textContent='';
  houseCount.textContent=courtCount.textContent='';growthList.replaceChildren();tradeList.replaceChildren();houseList.replaceChildren();courtList.replaceChildren();
  charterList.replaceChildren();charterCount.textContent='';
  masonList.replaceChildren();
  if(delay&&!opening)recipes.value='custom';
  placing=-1;syncHearts();
  nwSetStudioVersion(p,advanced);syncAdvanced();
  const s=p.settings;
  const summaries={settlement:s.target+(p.household?' main buildings':' buildings'),roads:NW_TOWN_REGISTRY.roads[s.pattern].title,parcels:s.variation+'% variation',buildings:NW_TOWN_REGISTRY.forms[s.form]?.title??'Mixed',districts:NW_TOWN_REGISTRY.districts[s.mode]?.title??'Mixed',landmarks:p.places.length+' selected'};
  for(const key of nwStudioLayers){
   const locked=locks[key].checked=Object.hasOwn(p.locks,key);
   $('seed-'+key).textContent='Seed '+(p.locks[key]??p.seed);
   $('vary-'+key).disabled=locked;captions[key].textContent=(locked?'Locked · ':'')+summaries[key];
  }
  const fixed=nwStudioLayers.filter(k=>Object.hasOwn(p.locks,k));
  const loose=nwStudioLayers.filter(k=>!Object.hasOwn(p.locks,k));
  impact.textContent='Locked sections · '+(fixed.join(', ')||'none')+'. '+(loose.length?'Reroll or shuffle · '+loose.join(', ')+'.':'All six sections held.')+' Street changes can move lots, buildings and landmarks even with locked seeds.';

  for(const update of scales)update();
  syncRolls();
  shuffle.disabled=!loose.length;
  impact.textContent+=' Seed locks affect random rolls in this window. They do not freeze geometry.';
  for(const [k,out] of Object.entries(outputs))out.textContent=s[k]+'%';
  const road=NW_TOWN_REGISTRY.roads[s.pattern];
  for(const [layer,group] of Object.entries(NW_TOWN_CONTROLS))for(const [key,d] of Object.entries(group)){
   if(d.options)$('hint-'+layer).textContent=d.options[s[key]]?.hint??hint[layer];
   if(d.requires)fields[key].parentNode.hidden=!road[d.requires]||key==='loops'&&!!advanced.streets&&lattice();
  }
  if(s.target>500&&delay){report('Large town · Choose Refresh preview to build the town.');brief.textContent=stats.textContent='Preview out of date';return;}
  report('Updating preview…');
  const generation=token;
  let steps;
  timer=setTimeout(function advance(){
   if(!dialog.open||generation!==token)return;
   try{
    if(!steps&&fitWild){Object.assign(p.landscape,nwFitWildValley(p));syncLand();}
    if(random&&!random.sized&&!random.held.land&&p.formatVersion>=24){
     const fit=nwFitWildValley(p),q=p.landscape;
     q.spanX=Math.max(q.spanX,fit.spanX);q.spanY=Math.max(q.spanY,fit.spanY);
     syncLand();for(const update of scales)update();
     random.sized=true;
     brief.textContent='Building a '+q.spanX+' × '+q.spanY+' m valley…';
     report('World size checked. Placing streets and buildings…');
     timer=setTimeout(advance,80);
     return;
    }
    let next=steps??nwStudioTown(p,false,true);
    if(typeof next.next==='function'){
     steps=next;
     const part=steps.next();
     if(!part.done){
      const preview=part.value;
      city=preview.city;camera=null;highlight=null;drag=null;directory();paint();
      brief.textContent='Comparing layouts…';
      stats.textContent=preview.leader+' · '+preview.groups+' groups · Comparing '+preview.next.toLowerCase()+'…';
      report('Comparing finished layouts. You can still change the settings.');
      use.dataset.contender=String(preview.stage);
      timer=setTimeout(advance,160);
      return;
     }
     next=part.value;
    }
    delete use.dataset.contender;
    city=next;capacity(next.planning);showSurvey(next.survey);camera=null;highlight=null;drag=null;directory();paint();
    const t=city.settlement;
    landInputs.estateStage.disabled=!!p.household?.growth;
    if(p.household?.growth)landInputs.estateStage.value=p.household.growth;
    landInputs.upperHouseholds.disabled=!!p.household;
    if(p.household)landInputs.upperHouseholds.value=p.household.share;
    else if(p.landscape?.upperHouseholds!==undefined)landInputs.upperHouseholds.value=p.landscape.upperHouseholds;
    for(const sync of landSliders)sync();
    const main=city.settlers?.total??s.target;
    stats.textContent=(t.household?(main+t.household.properties.length)+' buildings ('+main+' main + '+t.household.properties.length+' detached)':main+' buildings')+'  ·  '+city.planning.counts.roads+' streets  ·  '+t.open.length+' open sites'+(t.junctionMix?'  ·  '+t.junctionMix.intersections+' intersections  ·  '+t.junctionMix.deadEnds+' dead ends':'');
    if(city.settlers){
     const a=city.settlers;
     const net=a.routes,book=a.reservations;
     reserveTools.hidden=!book;visitSkip.disabled=!book?.skipped.length;
     visitShared.hidden=climbInfo.hidden=!a.climb;
     visitShared.disabled=!a.climb?.shared.length;
     if(a.climb)climbInfo.textContent='Shared ramps · '+a.climb.shared.length+' serving '+a.climb.homes+' homes · '+a.climb.forks.length+' forks · '+(a.districts.length-net.connected)+' local-only streets';
     if(book)reserveInfo.textContent='Reserved '+Math.round(book.metres)+' m of links · '+book.probes+' sites tried · '+book.skipped.length+' rejected approaches · '+book.blocked+' valley lot candidates excluded · '+book.records+' planning records';

     visitRamp.hidden=!net;visitRamp.disabled=!net?.ramps;
     if(net)routeInfo.textContent=(a.reclamation?a.reclamation+' · ':'')+'Valley links · '+net.connected+'/'+a.districts.length+' streets · '+net.homes+'/'+(a.placed.terrace+a.placed.summit)+' raised homes · '+net.ramps+' ramps · '+net.switchbacks+' switchbacks · '+net.passes+' passes · '+net.bridges+' new bridges · '+net.grade.toFixed(2)+'% steepest';
     shapeInfo.hidden=!a.architecture;
     if(a.architecture){
      const {count,landmarks,forms}=a.architecture;
      shapeInfo.textContent=count+' upper properties · '+landmarks+' civic landmarks reserved · '+(a.architecture.masons?.length?a.architecture.masons.filter(b=>b.simplified).length+' simplified · ':'')+Object.entries(forms).map(([k,v])=>pretty(k)+' × '+v).join(', ');
     }
     const homes=a.architecture?.household;
     visitNeighbors.hidden=!a.valley?.household.neighbors;
     visitNeighbors.disabled=![a.valley?.household,homes].some(h=>h?.neighbors?.some(n=>n.adjacent));
     neighborIndex=0;
     visitValley.hidden=!a.valley;
     visitValley.disabled=!a.valley?.household.properties.length;
     visitHouse.hidden=houseInfo.hidden=!homes;
     visitHouse.disabled=!homes?.properties.length;
     if(a.valley?.household.fitted!==undefined){
      const summary=h=>h.fitted+'/'+h.attempted+' fitted · '+(h.courts?.length??0)+' courts · '+h.properties.length+' wings · '+(h.growth?.length??0)+' additions';
      const mix=h=>h.neighbors?' · '+h.neighbors.filter(b=>b.layout==='pair').length+' pairs · '+h.neighbors.filter(b=>b.garden).length+' open yards':'';
      houseInfo.textContent='Valley households · '+summary(a.valley.household)+mix(a.valley.household)+'. Upper households · '+summary(homes)+mix(homes)+(homes.routed?'.':'. Decorative wings · no driveway required.');
     }else if(homes)houseInfo.textContent=(a.valley?'Valley · '+a.valley.household.properties.length+' wings, '+(a.valley.household.growth?.length??0)+' additions. Heights · '+(homes.growth?.length??0)+' additions. ':'')+homes.fitted+' of '+homes.attempted+' upper households fitted · '+homes.properties.length+' outbuildings · '+homes.courts.length+' courts · '+(homes.routed?'shared driveways':'decorative wings')+(homes.capacityLimited?' · capacity reached':'');
     visitCivic.hidden=civicInfo.hidden=!a.civic;
     visitCivic.disabled=!a.civic?.places.length;
     if(a.civic){
      const c=a.civic;
      civicInfo.textContent=c.pinned?'Custom civic assignments preserved':!c.places.length?'No civic sites selected':
       (c.mode!==c.preference?'No connected '+c.preference+' site. ':'')+pretty(c.mode)+' center · '+c.places.filter(v=>v.height).length+' elevated landmarks · '+c.places.filter(v=>v.moved).length+' reassigned buildings';
     }
     const curves=a.waterfront?.contours;
     bendIndex=0;
     visitBend.hidden=bendInfo.hidden=!curves;
     visitBend.disabled=!curves?.length;
     if(curves)bendInfo.textContent=curves.length?curves.length+' contour streets · '+curves.reduce((n,b)=>n+b.homes,0)+' main buildings':'No additional dry contour frontage fitted.';
     visitShore.hidden=shoreInfo.hidden=!a.waterfront;
     visitShore.disabled=!a.waterfront?.doors.length;
     if(a.waterfront){
      const f=a.waterfront;
      shoreInfo.textContent=f.doors.length+' valley doors within 35 m of water · '+f.streets+' streets · '+f.squares+' bridgehead plazas';
     }
     visitCenter.hidden=!a.metropolis;visitCenter.disabled=!a.metropolis?.districts.length;
     visitBank.hidden=!a.riverlands;visitBank.disabled=!a.riverlands?.after.districts.length;
     visitCurve.hidden=!a.bends;visitCurve.disabled=!a.bends?.changes.length;
     visitMountain.hidden=!a.kingdom;
     visitDescent.hidden=!p.landscape?.mountainLinks;
     visitDescent.disabled=!a.districts.some(d=>d.descent);
     visitRepair.hidden=repairInfo.hidden=!a.repair;
     visitRepair.disabled=!a.districts.some(d=>d.repaired);
     if(a.repair){
      const {before,after,isolated,search}=a.repair;
      repairInfo.textContent='Valley access · '+before+' → '+after+' upper homes · '+isolated+' local only · '+
       (a.missing.terrace+a.missing.summit)+' missing from requested levels'+
       (search?' · '+search.tries+' route trials · '+search.rotations+' rotated trials · '+search.unsupported+' of '+search.windows+
        ' survey windows without a matching footprint'+(search.links?' · '+search.links+' homes linked by extended search':'')+(search.limited?' · Search limit reached':''):' · No retry needed');
     }
     visitProperty.hidden=visitProperty.disabled=!a.districts.some(d=>d.frontage?.length);
     visitQuarter.disabled=!a.districts.length;
     allocationText.textContent='Placed / requested · '+['valley','terrace','summit'].map(k=>(k==='terrace'?'Hillside':pretty(k))+' '+a.placed[k]+'/'+a.requested[k]).join(' · ')+
      '. Missing · '+a.missing.terrace+' hillside, '+a.missing.summit+' summit.'+(a.coreExtra?' Valley core retained '+a.coreExtra+' extra homes.':'');
     stats.textContent+=' · '+(a.placed.terrace+a.placed.summit)+' elevated on '+a.districts.length+' local streets';
    }
    if(p.formatVersion>=20)stats.textContent+=' · Fixed valley '+p.landscape.spanX+' × '+p.landscape.spanY+' m';
    if(p.formatVersion>=21&&p.formatVersion<=23)stats.textContent+=' · '+(p.landscape.peaks*(p.landscape.form==='coast'?1:2))+' peaks up to '+(p.landscape.rise*p.landscape.levels)+' m';
    if(city.watershed){
     inspectFlow.disabled=false;
     const {rivers,lakes}=city.watershed;
     const local=rivers.filter(r=>r.name==='Mill Falls').length,branch=rivers.some(r=>r.name==='Crown Brook'),forks=rivers.length-1-local-Number(branch);
     flowReadout.textContent=forks+(forks===1?' tributary · ':' tributaries · ')+(branch?'1 lake feeder · ':'')+(local?'1 local stream · ':'')+rivers.reduce((n,r)=>n+r.falls.length,0)+' waterfalls · '+lakes.length+' lakes';
    }
    visitPad.disabled=!city.summits?.some(s=>s.pad);
    if(city.summits)stats.textContent+=' · '+city.summits.filter(s=>s.pad).length+'/'+city.summits.length+' summits fit a 20 m square';
    if(p.landscape)stats.textContent+=' · '+city.planning.counts.bands+' terrain bands · '+city.planning.counts.waters+' water bodies · '+city.crossings+(city.crossings===1?' bridge':' bridges');
    if(p.formatVersion>=26){
     const shelves=city.survey.after.sites.filter(site=>site.height>0&&site.cells.length>=4&&site.approach?.distance<=120);
     stats.textContent+=' · '+shelves.length+' dry high-ground groups (4+ squares, within 120 m by survey, access unverified)';
    }
    if(t.household)showHouseholds(t.household);
    if(t.charter)showCharter(t.charter);
    if(t.masons)showMasons(t.masons);
    if(t.quarters)quarterCount.textContent=t.quarters.transitions.length+' influenced sites · '+t.quarters.lanes.length+' workshop lanes';
    if(t.builders){
     const mean=t.builders.reduce((n,b)=>n+b.setback,0)/t.builders.length;
     buildCount.textContent=t.builders.length+' entrances · '+mean.toFixed(2)+' m average setback · '+t.builders.filter(b=>b.angle).length+' angled fronts';
    }
    if(t.landholders){
     const {parcels,corners}=t.landholders;
     const mean=parcels.reduce((total,row)=>total+row.area,0)/parcels.length;
     landCount.textContent=parcels.length+' lots · '+corners+' corners · '+Math.round(mean)+' m² average';
    }
    if(t.frontier){
     const {outposts,commons}=t.frontier;
     edgeCount.textContent=outposts.length+' of '+p.frontier.clusters+' clusters · '+outposts.reduce((n,g)=>n+g.buildings,0)+' outlying buildings · '+commons.reduce((n,g)=>n+g.sites,0)+' open sites grouped';
    }
    if(t.forgotten){
     const f=t.forgotten;
     tally.textContent=f.removed+' roads removed · '+f.shortened+' shortened ('+f.meters+' m) · '+f.alleys+' alleys · '+f.shortcuts+' extra links';
    }
    if(t.highways)stats.textContent+='  ·  '+t.highways.lines.length+' primary  ·  '+t.highways.exits.length+' exits';
    const misses=city.points.filter(x=>x.requested&&!x.custom).map(x=>nwStudioTitles[x.kind]);
    const placed=t.districts.reduce((n,d)=>n+d.placed,0);
    const districtPacks=NW_DISTRICTS.some(k=>p.stamps[k]);
    const custom=city.points.filter(x=>x.custom).length;
    report((p.labels&&city.points.some(a=>!a.space)?'Saved civic labels use format 11. ':'')+(districtPacks?placed+' district stamps placed. ':'')+(custom?custom+' custom landmarks. ':'')+(misses.length?'Default designs used for '+misses.join(', '):'Drag to pan. Scroll to zoom. Your city stays open until you accept.'));
    if(city.settlers){
     const a=city.settlers;
     if(a.reconstruction)allocationText.textContent+=' · '+a.reconstruction.choice;
     if(a.shelves)allocationText.textContent+=' · '+a.shelves.edges.length+' shaped rims · '+a.shelves.links.length+' extra climbs';
     if(a.missing.terrace||a.missing.summit)report('Partial distribution · '+main+'/'+s.target+' main buildings. '+allocationText.textContent+(a.unmet.terrace||a.unmet.summit?' No more clear street sites within the search or map limits.':''),true);
     else if(a.routes){
      const missing=a.districts.length-a.routes.connected;
      report(missing?missing+' elevated streets still have local access only. Try a higher grade limit or another land seed.':a.districts.length?'All elevated streets reach the valley.':'No elevated streets requested or placed.',!!missing);
     }else if(a.districts.length)report('Local access verified. Elevated streets are separate from the valley network.');
    }
    const decision=city.settlers?.reformation;
    if(decision)stats.textContent+=' · '+decision.winner+' · '+decision.start.groups+' → '+decision.final.groups+' groups';
    const metro=city.settlers?.metropolis;
    if(metro)stats.textContent+=' · City centers: '+metro.districts.length+' · '+metro.districts.reduce((n,d)=>n+d.growth.length,0)+' taller buildings · '+metro.widened.length+' wider streets';
    const bank=city.settlers?.riverlands;
    if(bank)stats.textContent+=' · Waterfront groups: '+bank.after.districts.length+' · '+bank.before.joined+' → '+bank.after.joined+' main buildings';
    const bends=city.settlers?.bends;
    if(bends)stats.textContent+=' · '+bends.changes.length+' roads reshaped';
    const realm=city.settlers?.kingdom;
    if(realm)stats.textContent+=' · '+realm.final.depth+' consecutive inhabited levels · '+realm.final.linked+' homes on adjoining levels';
    const landUse=city.settlers?.landUse;
    if(landUse)stats.textContent+=' · '+landUse.filled+' gaps covered, '+landUse.opened+' opened (10 m grid)';
    brief.textContent=main+' main buildings · '+city.planning.counts.roads+' roads'+(p.landscape?.spanX?' · '+p.landscape.spanX+' × '+p.landscape.spanY+' m':'');
    ready=true;use.disabled=save.disabled=false;syncHearts();
   }catch(e){
    if(random&&random.attempt<2&&(!steps||!use.dataset.contender)&&!(e instanceof TypeError||e instanceof ReferenceError||e instanceof SyntaxError)){
     randomPreview(random.held,random.attempt+1);
     report('Trying another seed combination ('+(random.attempt+2)+' of 3)…');
     return;
    }
    brief.textContent=stats.textContent='Preview out of date';report(e.message,true);
   }
  },delay);
 }
 const titles=nwStudioTitles;
 for(const [id,text] of [['pins','Landmarks'],['lots','Lots'],['tints','Districts'],['guide','Centers & sites']])check(tools,id,text,id==='pins').onchange=()=>paint();
 const focus=(point,scale,trace=false)=>{if(!city)return;if(!trace)descent=null;if(!trace||descent)bankPoints=null;camera={x:point.x,y:point.y,zoom:Math.min(canvas.width/scale,canvas.height/(scale*.68))};paint();};
 button(tools,'detail','Center',()=>{if(city)focus(city.settlement.centers[0],108);});
 button(tools,'fit','Fit map',()=>{highlight=null;descent=null;bankPoints=null;camera=null;paint();});
 function directory(){
  legend.replaceChildren();
  const h=city.settlement.highways;
  if(h){
   const current=route.value;
   route.replaceChildren(new Option('All primary roads','all'),new Option('Hide routes','none'));
   for(let i=1;i<h.centers.length;i++)route.add(new Option('Center 1 → Center '+(i+1),'center-'+i));
   for(const e of h.exits)route.add(new Option('Center 1 → '+pretty(e.direction)+' exit',e.direction));
   route.value=current;
   if(!route.value)route.value='all';
  }
  for(const d of city.settlement.districts){
   const profile=NW_TOWN_REGISTRY.districts[d.name];
   const b=button(legend,'visit-'+d.name,profile.title+' · '+d.count,()=>{highlight=null;focus(d,122);});
   b.style.setProperty('--ink',profile.tone);
  }
  const visit=select(legend,'visit','',[['','Find landmark'],...city.points.map(a=>[a.kind,titles[a.kind]])]);
  visit.parentNode.style.flex='0 1 155px';visit.setAttribute('aria-label','Find landmark');visit.hidden=!city.points.length;
  visit.onchange=()=>{highlight=visit.value;if(highlight){$('pins').checked=true;focus(city.points.find(a=>a.kind===highlight),86);}else $('fit').click();};
 }
 function paint(){
  measure.hidden=true;
  if(!dialog.open||!city||!canvas.clientWidth||!canvas.clientHeight)return;
  const w=canvas.width=canvas.clientWidth*2,h=canvas.height=canvas.clientHeight*2;
  const {plan,settlement:s}=city,c=camera??nwFitCamera(plan.bounds,w,h),g=canvas.getContext('2d');
  nwRenderPresentation(g,nwComposePresentation(city.scene,{camera:c,width:w,height:h,quality:'maximum',architecture:{roofDetail:true,roofShadows:true}}));
  camera=c;
  const xy=p=>nwWorldToScreen(p,c,w,h);
  if(bankPoints){
   g.save();
   for(const point of bankPoints){
    const p=xy(point);
    g.beginPath();g.arc(p.x,p.y,12,0,Math.PI*2);
    g.strokeStyle='#fff6da';g.lineWidth=8;g.stroke();
    g.strokeStyle='#006b71';g.lineWidth=4;g.stroke();
   }
   g.restore();
  }
  if(descent){
   g.save();g.lineJoin=g.lineCap='round';
   for(const road of plan.roads)if(descent.has(road.id)){
    g.beginPath();
    for(const point of road.points){const p=xy(point);g.lineTo(p.x,p.y)}
    g.strokeStyle='#fff6da';g.lineWidth=10;g.stroke();
    g.strokeStyle='#006b71';g.lineWidth=6;g.stroke();
   }
   g.restore();
  }
  if(showReserves.checked&&city.settlers?.reservations){
   const roads=new Map(plan.roads.map(e=>[e.id,e]));
   g.save();g.lineJoin=g.lineCap='round';
   for(const path of city.settlers.routes.paths){
    const repaired=city.settlers.districts.some(d=>d.road===path.street&&d.repaired);
    for(const part of [{id:path.street},...path.legs]){
     const e=roads.get(part.id);g.beginPath();
     for(const v of e.points){const p=xy(v);g.lineTo(p.x,p.y)}
     g.strokeStyle=repaired&&part.id===path.street?'#007bbfff':city.settlers.climb?.shared.some(r=>r.id===part.id)?'#7033c4ee':part.grade?'#bd5222cf':part.bridge?'#305acada':'#007567ca';
     g.lineWidth=Math.max(5,e.width*c.zoom);g.stroke();
    }
   }
   for(const v of city.settlers.climb?.forks??[]){
    const p=xy(v);g.beginPath();g.arc(p.x,p.y,8,0,2*Math.PI);
    g.fillStyle='#fff';g.fill();g.lineWidth=4;g.strokeStyle='#542487';g.stroke();
   }
   for(const s of city.settlers.reservations.skipped){
    const p=xy(s.center);g.beginPath();
    for(const i of [-1,1]){g.moveTo(p.x-9,p.y-9*i);g.lineTo(p.x+9,p.y+9*i)}
    g.lineWidth=7;g.strokeStyle='#fff';g.stroke();g.lineWidth=4;g.strokeStyle='#962347';g.stroke();
   }
   g.restore();
  }
  if(micro&&surveyBox.open){
   g.save();
   const origin=xy({x:micro.x-80,y:micro.y+80});
   g.strokeStyle='#163947';g.lineWidth=2;g.strokeRect(origin.x,origin.y,160*c.zoom,160*c.zoom);
   const colors={20:'#239a75',10:'#1583cd',5:'#8c58db',2:'#ffae26'};
   for(const [i,site] of micro.sites.entries()){
    if(resolution.checked)for(const v of site.cells){
     const p=xy(v),r=v.n*c.zoom/2;
     g.globalAlpha=i===patch?.62:.27;g.fillStyle=colors[v.n];g.fillRect(p.x-r,p.y-r,2*r,2*r);
     g.strokeStyle='#1d3944';g.lineWidth=1;g.strokeRect(p.x-r,p.y-r,2*r,2*r);
    }
    if(footprints.checked)for(const f of site.fits){
     g.globalAlpha=i===patch?1:.55;g.beginPath();
     for(const v of f.ring){const p=xy(v);g.lineTo(p.x,p.y);}
     g.closePath();if(i===patch&&f===site.fits[0]){g.fillStyle='#153d4d';g.fill();}g.lineWidth=5;g.strokeStyle='#163947';g.stroke();g.lineWidth=2;g.strokeStyle='#fff';g.stroke();
    }
   }
   g.restore();
  }
  if(overlay.checked&&selectedSite){
   g.save();g.fillStyle='#ffc43788';g.strokeStyle='#77470b';g.lineWidth=1.5;
   for(const cell of selectedSite.cells){
    const p=xy(cell),r=10*c.zoom;
    g.fillRect(p.x-r,p.y-r,2*r,2*r);g.strokeRect(p.x-r,p.y-r,2*r,2*r);
   }
   if(selectedSite.approach){
    const v=xy(selectedSite.approach.to);
    g.strokeStyle='#0051b4';g.lineWidth=4;g.beginPath();g.arc(v.x,v.y,Math.max(8,8*c.zoom),0,2*Math.PI);g.stroke();
   }
   g.restore();
  }
  if(showPads.checked&&city.summits){
   g.save();g.fillStyle='#78f1cf80';g.strokeStyle='#004c46';g.lineWidth=3;
   for(const {pad} of city.summits)if(pad){
    const v=xy(pad),r=10*c.zoom;
    g.fillRect(v.x-r,v.y-r,2*r,2*r);g.strokeRect(v.x-r,v.y-r,2*r,2*r);
   }
   g.restore();
  }
  if($('lots').checked||$('tints').checked)for(const [i,r] of city.lots.entries()){
   g.beginPath();for(const p of r){const v=xy(p);g.lineTo(v.x,v.y)}g.closePath();
   const tone=NW_TOWN_REGISTRY.districts[city.locations[i].district].tone;
   g.fillStyle=tone+'63';if($('tints').checked)g.fill();
   if($('lots').checked){
    const corner=s.landholders?.parcels[i].corner;
    if(corner){g.fillStyle='#efaa314a';g.fill();}
    g.strokeStyle=corner?'#ab5a06':$('tints').checked?tone:'#674d31';
    g.lineWidth=Math.min(3,c.zoom*.55);g.stroke();
   }
  }
  if(s.forgotten&&trace.checked){
   g.save();g.lineJoin='round';g.lineCap='round';g.lineWidth=4;
   for(const line of s.forgotten.lines){
    g.beginPath();g.strokeStyle=line.kind==='alley'?'#006f70dc':'#773baced';
    for(const [i,p] of line.points.entries()){
     const v=xy(p);if(i)g.lineTo(v.x,v.y);else g.moveTo(v.x,v.y);
    }
    g.stroke();
   }
   g.restore();
  }
  if(s.highways&&route.value!=='none'){
   const plan=s.highways,key=route.value;
   const path=key.startsWith('center-')?plan.centers[Number(key.slice(7))]:plan.exits.find(e=>e.direction===key)?.path;
   const lines=path?path.map(i=>plan.lines[i]):plan.lines;
   g.save();g.lineJoin='round';g.lineCap='round';
   g.beginPath();
   for(const line of lines)for(const [i,p] of line.points.entries()){
    const v=xy(p);if(i)g.lineTo(v.x,v.y);else g.moveTo(v.x,v.y);
   }
   g.lineWidth=9;g.strokeStyle='#fff4cba8';g.stroke();
   g.lineWidth=5;g.strokeStyle='#b04b19dc';g.stroke();
   for(const line of lines)if(line.exit){
    const v=xy(line.points.at(-1));
    g.beginPath();g.arc(v.x,v.y,17,0,Math.PI*2);g.fillStyle='#81320f';g.fill();
    g.fillStyle='#fff8de';g.textAlign='center';g.textBaseline='middle';g.font='bold 19px system-ui';
    g.fillText(line.exit[0].toUpperCase(),v.x,v.y);
   }
   g.restore();
  }
  if($('pins').checked){
   const used=[];
   for(const p of [...city.points].sort((a,b)=>Number(b.kind===highlight)-Number(a.kind===highlight))){
    const v=xy(p);if(v.x<0||v.y<0||v.x>w||v.y>h)continue;
    const title=titles[p.kind];g.font='bold 25px Georgia';g.textBaseline='middle';g.textAlign='center';
    const width=g.measureText(title).width+32,x=Math.max(width/2+6,Math.min(w-width/2-6,v.x));
    const lift=Math.min(145,c.zoom*7+40);
    const y=[-lift,lift,-lift-52,lift+52,-lift-104,lift+104].map(n=>v.y+n)
     .find(y=>y>=24&&y<=h-24&&!used.some(r=>Math.abs(r.x-x)<(width+r.width)/2+6&&Math.abs(r.y-y)<49));
    if(y===undefined)continue;
    used.push({x,y,width});
    g.strokeStyle='#4c3b23';g.lineWidth=2;g.beginPath();g.moveTo(v.x,v.y);g.lineTo(x,y);g.stroke();
    g.fillStyle='#ffedbb';g.beginPath();g.arc(v.x,v.y,6,0,2*Math.PI);g.fill();g.stroke();
    g.fillStyle=highlight===p.kind?'#8b4b20':'#263f35';g.strokeStyle='#f5d596';g.lineWidth=2;
    g.beginPath();g.roundRect(x-width/2,y-21,width,42,10);g.fill();g.stroke();
    g.fillStyle='#fff5da';g.fillText(title,x,y+1);
   }
  }
  if(s.household?.growth&&growthView.checked){
   g.save();g.lineWidth=2;
   for(const {phase,corners} of s.household.growth){
    const color=['#b74c16','#245aa0','#723b87'][phase-1];
    g.strokeStyle=color;g.fillStyle=color+'85';g.beginPath();
    for(const pt of corners){const p=xy(pt);g.lineTo(p.x,p.y);}
    g.closePath();g.fill();g.stroke();
   }
   g.restore();
  }
  if(s.household?.courts&&courtView.checked){
   g.save();g.strokeStyle='#096a5a';g.fillStyle='#67c6a048';g.lineWidth=2;
   for(const {x,y,rotation,width,depth} of s.household.courts){
    const u=Math.cos(rotation),v=Math.sin(rotation);
    g.beginPath();
    for(const [dx,dy] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
     const p=xy({x:x+(dx*u*width-dy*v*depth)/2,y:y+(dx*v*width+dy*u*depth)/2});
     g.lineTo(p.x,p.y);
    }
    g.closePath();g.fill();g.stroke();
   }
   g.restore();
  }
  if(s.builders&&doors.checked){
   g.save();g.lineWidth=3;g.lineCap='round';
   for(const b of s.builders){
    const a=xy(b.door),end=xy(b.street);
    g.strokeStyle=b.angle?'#a64012':'#005f62';
    g.beginPath();g.moveTo(a.x,a.y);
    if(b.bend){const v=xy(b.bend);g.lineTo(v.x,v.y);}
    g.lineTo(end.x,end.y);g.stroke();
    g.fillStyle='#fff7cf';g.beginPath();g.arc(a.x,a.y,Math.min(5,1+c.zoom),0,Math.PI*2);g.fill();g.stroke();
   }
   g.restore();
  }
  if(s.quarters&&quarterView.checked){
   g.save();g.lineWidth=4;g.strokeStyle='#dc580a';g.lineCap='round';
   for(const lane of s.quarters.lanes){
    g.beginPath();
    for(const point of lane.points){const v=xy(point);g.lineTo(v.x,v.y);}
    g.stroke();
   }
   g.lineWidth=2;g.strokeStyle='#6c3198';g.fillStyle='#faf1ff';
   for(const site of s.quarters.transitions){
    const v=xy(site);g.beginPath();g.arc(v.x,v.y,2+site.influence/25,0,Math.PI*2);g.fill();g.stroke();
   }
   g.restore();
  }
  if(s.frontier&&edgeView.checked){
   g.save();
   for(const group of [...s.frontier.outposts,...s.frontier.commons]){
    const {x,y}=xy(group),tone=group.buildings?'#175c99':'#267345';
    g.beginPath();g.arc(x,y,14,0,Math.PI*2);
    g.lineWidth=6;g.strokeStyle='#fffefa';g.stroke();
    g.lineWidth=4;g.strokeStyle=tone;g.stroke();
   }
   g.restore();
  }
  if(!$('guide').checked)return;
  g.beginPath();
  for(const p of s.outer){const v=xy(p);g.lineTo(v.x,v.y);}
  g.closePath();g.strokeStyle='#315845';g.lineWidth=2;g.stroke();
  for(const p of s.open){
   const {x,y}=xy(p),a=c.zoom*7;
   g.fillStyle='#54896699';g.fillRect(x-a,y-a,2*a,2*a);
   g.strokeStyle='#356249';g.lineWidth=1;g.strokeRect(x-a,y-a,2*a,2*a);
   g.beginPath();g.moveTo(x-a,y+a);g.lineTo(x+a,y-a);g.stroke();
  }
  for(const p of s.centers){
   const {x,y}=xy(p);
   g.fillStyle='#9a4a21';g.strokeStyle='#fff9e3';g.lineWidth=3;g.beginPath();g.arc(x,y,17,0,2*Math.PI);g.fill();g.stroke();
   g.font='bold 20px system-ui';g.textAlign='center';g.fillStyle='#fff';g.fillText(String(p.center+1),x,y+7);
  }
 }
 const point=e=>nwScreenToWorld({x:2*e.offsetX,y:2*e.offsetY},camera,canvas.width,canvas.height);
 canvas.onwheel=e=>{
  if(!camera)return;e.preventDefault();
  const a=point(e);camera.zoom=Math.min(150,Math.max(.25,camera.zoom*(e.deltaY>0?.8:1.25)));
  const b=point(e);camera.x+=a.x-b.x;camera.y+=a.y-b.y;paint();
 };
 canvas.onpointerdown=e=>{
  if(!camera)return;
  if(placing>=0&&ready&&p.hearts){
   if(e.button!==0)return;
   const v=point(e),b=city.settlement.heartBounds;
   const percent=(a,b)=>b?Math.min(100,Math.max(0,Math.round(100*a/b))):50;
   p.hearts[placing].position=[percent(v.x-b.west,b.east-b.west),percent(b.north-v.y,b.north-b.south)];
   schedule();return;
  }
  canvas.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,c:{...camera}};
 };
 canvas.onpointermove=e=>{
  if(!drag){
   if(!ready||!camera||!city?.settlement.landholders||!$('lots').checked||placing>=0)return;
   const {x,y}=point(e);
   const index=city.lots.findIndex(r=>{
    let inside=false;
    for(let j=0,k=r.length-1;j<r.length;k=j++){
     const a=r[j],b=r[k];
     if((a.y>y)!==(b.y>y)&&x<a.x+(y-a.y)*(b.x-a.x)/(b.y-a.y))inside=!inside;
    }
    return inside;
   });
   measure.hidden=index<0;
   if(index>=0){
    const lot=city.settlement.landholders.parcels[index];
    measure.textContent=(lot.corner?'Corner · ':'')+lot.frontage+' m frontage · '+lot.depth+' m deep · '+lot.area+' m²';
   }
   return;
  }
  camera.x=drag.c.x-2*(e.clientX-drag.x)/camera.zoom;camera.y=drag.c.y+2*(e.clientY-drag.y)/camera.zoom;paint();
 };
 canvas.onpointerleave=()=>{measure.hidden=true;};
 canvas.onpointercancel=canvas.onpointerup=canvas.onlostpointercapture=()=>{drag=null;};
 const observer=new ResizeObserver(()=>{if(dialog.open){camera=null;paint();}});observer.observe(canvas);
 dialog.addEventListener('keydown',e=>e.stopPropagation());
 dialog.addEventListener('keyup',e=>e.stopPropagation());
 dialog.addEventListener('close',()=>{if(dialog.open)return;active=null;studio.reset();domain.stop();earth.stop();++token;reading=false;invalidate();city=null;drag=null;legend.replaceChildren();});
 return {
  open(){current=view();rememberTown();earth.beginSession();dialog.showModal();side.scrollTop=0;choose(defaultPage);},
  advancedOpen:()=>pages.current(),
  landscape:()=>({earth:earth.snapshot()}),
  dispose(){domain.stop();earth.stop();++token;invalidate();observer.disconnect();dialog.close();dialog.remove();}
 };
}

 return {layers:nwStudioLayers,defaults:nwStudioDefaults,contract:nwStudioContract,start:nwStudioStart,
  check:nwCheckStudioPreset,town:nwStudioTown,randomize:nwRandomizeStudio,dialog:nwStudioDialog};
}

// Town works in local metres. Project the existing shoreline and regional
// roads into that frame before the planner chooses frontage and civic sites.
function nwRegionalTownDraft(t,city,c,p){
 const world=nwTownDocument(city).project.world,ground=nwPlanningGround(world);
 const support=ground.at({x:c.x,y:c.y}).bandId;
 const q={...t.landscape,spanX:p.width,spanY:p.height};
 const stock=world.entities.filter(e=>['junction','road','terrainBand','waterBody','bridgeSpan'].includes(e.kind));
 let dx,dy,net,nodes,edges,boundary;
 function survey(){
  net.nodes.length=nodes;net.edges.length=edges;
  const origin=net.nodes.reduce((a,b)=>Math.hypot(a.x,a.y)<=Math.hypot(b.x,b.y)?a:b);
  dx=c.x-origin.x;dy=c.y-origin.y;
  const shift=v=>{v.x=v.x-dx||0;v.y=v.y-dy||0;};
  const entities=structuredClone(stock);
  for(const {kind,geometry:g} of entities){
   if(kind==='junction')shift(g.position);
   if(kind==='road')g.interior.forEach(shift);
   if(kind==='waterBody'||kind==='terrainBand')for(const poly of g.polygons)for(const ring of [poly.outer,...poly.holes])ring.forEach(shift);
  }
  const corridors=city.plan.roads.map(r=>r.points.map(v=>({x:v.x-dx,y:v.y-dy})));
  land.quay=nwWaterfront({w:{entities},plan:{base:entities.length,corridors}},net,q,!boundary);
 }
 const land={
  route(network,b){
   net=network;nodes=net.nodes.length;edges=net.edges.length;boundary=b;survey();
  },
  expand:survey,
  dry(s){
   const x=s.x+dx,y=s.y+dy;
   if(Math.abs(x)>p.width/2||Math.abs(y)>p.height/2)return false;
   const site=ground.at({x,y});
   return !site.wet&&site.bandId===support;
  }
 };
 return nwStudioFor(t).town(t,false,false,{land});
}

// A World supplies the surveyed ground, water and intercity road network.
// Keep the complete Town graph together, welding one real junction to its
// regional counterpart. Local footprints, ports and asset geometry stay local.
function nwTownDocument(city){return JSON.parse(new TextDecoder().decode(city.bytes));}
function nwAdmitTown(city,p,doc){
 const {bytes,planning,view}=nwStartGeneration('landscape',p).admit(nwAppearanceDocumentCapabilities(doc,nwCreateStructureMeter()));
 return {...city,bytes,planning,plan:view.plan,propertyCanvas:doc.canvas};
}
function nwRegionalProfile(p,c){
 const a=p.regionPlan,automatic=nwAutomaticTown(a.town);
 const t=structuredClone(automatic?nwCurrentTownContract().presets.village:a.town);
 const density=a.density[c.id]??a.density[0];
 t.locks.parcels??=(a.parcelSeed^c.id)>>>0;
 t.locks.buildings??=(a.buildingSeed^c.id)>>>0;
 if(automatic){
  t.settings.target=Math.max(1,Math.round(c.width*c.width/850));
  if(a.architecture.pack){
   t.pack=structuredClone(a.architecture.pack);
   if(a.architecture.family.startsWith('pack:'))t.settings.form=a.architecture.family.slice(5);
   if(a.architecture.family.startsWith('district:'))t.settings.mode=a.architecture.family.slice(9);
  }
  if(a.architecture.charter)t.charter=structuredClone(a.architecture.charter);
  t.masons={family:a.architecture.family.includes(':')?'auto':a.architecture.family,complexity:a.architecture.complexity,variety:a.architecture.variety};
  t.household={kind:'auto',share:a.architecture.share,guild:'auto',layout:a.architecture.layout,labels:a.architecture.labels,growth:a.architecture.stage};
  if(a.architecture.trade in NW_ESTATE_GUILDS)t.household.guild=a.architecture.trade;
  if(a.architecture.profile!=='auto'||a.architecture.material!=='auto'){
   t.charter??=nwDefaultCharter(t.pack?nwReadGenerationPack(t.pack).engine.NW_DISTRICTS:nwBaseTownEngine.NW_DISTRICTS);
   for(const rule of Object.values(t.charter)){
    if(a.architecture.profile!=='auto')rule.profile=a.architecture.profile;
    if(a.architecture.material!=='auto')rule.material=a.architecture.material;
   }
  }
  t.settings.density=72;
  t.settings.openPercent=18;
  t.settings.pattern=c.role==='Capital'?'radial':'organic';
  if(c.identity){
   // Keep the first generation tight around the founding junction.
   // Reserve road frontage for later households and workshops.
   const [pattern,density,open,area]={
    'Trading city':['radial',86,10,740],
    'Fishing village':['linear',72,16,940],
    'Mountain fortress':['concentric',80,14,860],
    'Farming village':['branching',58,27,1150]
   }[c.identity];
   t.settings.pattern=c.satellite?'organic':pattern;
   t.settings.density=density;t.settings.openPercent=open;
   t.settings.target=Math.max(1,Math.round(c.width*c.width/area*(c.satellite?.72:1)));
  }
  t.labels=a.architecture.labels;
  t.landscape.upperHouseholds=a.architecture.share;
  if(t.settings.target<5)t.places=[];
 }
 t.settings.target=Math.max(1,Math.round(t.settings.target*density/100));
 if(automatic&&t.settings.target<5)t.places=[];
 t.seed=(t.seed^a.streetSeed^Math.imul(c.id,2654435761))>>>0;
 return t;
}
// Reject impossible junction choices before encoding and reopening the
// whole region. Successful candidates still undergo full native admission.
function nwScreenTownStreets(world,start){
 const lookup=new Map(world.entities.map(e=>[e.id,e]));
 const roads=[],rims=[],water=[];
 for(let i=0;i<start;i++){
  const e=world.entities[i];
  if(e.kind==='road')roads.push(e);
  if(e.kind==='terrainBand')rims.push(e.geometry.polygons[0].outer);
  if(e.kind==='waterBody')water.push(e.geometry.polygons);
 }
 const meter=nwCreateStructureMeter(),degrees=nwRoadTerminalDegrees(lookup,meter);
 for(let i=start;i<world.entities.length;i++){
  const road=world.entities[i];
  if(road.kind!=='road')continue;
  for(const other of roads)nwValidateRoadCorridorContact(road,other,lookup,meter,degrees);
  const points=nwRoadCentreline(road,lookup),radius=road.payload.width/2;
  for(const rim of rims)for(let j=1;j<points.length;j++){
   if(rim.some((v,k)=>nwGeometrySegmentsNear(points[j-1],points[j],v,rim[(k+1)%rim.length],radius,meter)))
    throw Error('Town street crosses a cliff.');
  }
  if(water.some(poly=>nwGeometryPathHitsPolygons(points,radius,poly,meter)))throw Error('Town street crosses water.');
 }
}
function nwAttachTown(city,p,c,draft,node){
 const doc=nwTownDocument(city),world=doc.project.world,ns=world.allocation.namespaces[0];
 const {town}=draft,src=town.project.world,serial=e=>Number(e.id.split(':').at(-1));
 const start=world.entities.length;
 const owner=world.entities.filter(e=>e.kind==='settlement').sort((a,b)=>serial(a)-serial(b))[c.id-1];
 const hub=world.entities.find(e=>e.kind==='junction'&&e.geometry.position.x===c.x&&e.geometry.position.y===c.y);
 const ids=new Map(),rows=[...src.entities,...src.relations].sort((a,b)=>serial(a)-serial(b));
 for(const e of rows)ids.set(e.id,e.kind==='settlement'?owner.id:e===node&&hub?hub.id:'e:'+ns.namespace+':'+(++ns.highWater));
 const copy=value=>JSON.parse(JSON.stringify(value,(k,v)=>ids.get(v)??v));
 const move=v=>{v.x=v.x-node.geometry.position.x+c.x||0;v.y=v.y-node.geometry.position.y+c.y||0;};
 function area(g){for(const poly of g.polygons)for(const ring of [poly.outer,...poly.holes])ring.forEach(move);}
 const landmarks=copy(town.settlement.landmarks??[]).filter(v=>!v.space);
 for(const v of landmarks)move(v);
 const detail={center:c.id,landmarks,compounds:new Set(town.settlement.household.properties.map(b=>b.principalId)).size,homes:0,wings:0,roads:[],wards:[],lots:0};
 for(const e of src.entities){
  if(e===node&&hub)continue;
  const row=copy(e),g=row.geometry;
  if(g.kind==='area')area(g);
  if(e.kind==='settlement'){if(!nwAutomaticTown(p.regionPlan.town))owner.geometry=g;continue;}
  if(e.kind==='building'){
   move(g.transform);
   if(row.payload.functionalClass==='decorative')detail.wings++;else detail.homes++;

  }
  if(e.kind==='region')detail.wards.push(row.id);
  if(e.kind==='parcel')detail.lots++;
  if(e.kind==='junction')move(g.position);
  if(e.kind==='road'){g.interior.forEach(move);detail.roads.push(row.id);}
  if(e.kind==='accessPath')g.points.forEach(move);
  world.entities.push(row);
 }
 // A welded Town can extend past its surveyed reserve. Require a
 // founding doorstep inside the boundary before accepting this junction.
 const meter=nwCreateStructureMeter();
 if(!world.entities.slice(start).some(e=>e.kind==='building'&&e.payload.functionalClass==='access-required'&&
    nwGeometryPointLocation(e.geometry.transform,owner.geometry.polygons,meter)==='inside'))
  throw Error('No founding doorstep inside the settlement boundary.');
 if(nwAutomaticTown(p.regionPlan.town))try{nwScreenTownStreets(world,start);}
 catch(error){if(!nwDiagnosticCodeIs(error,'RESOURCE_EXHAUSTED'))throw error;}
 world.relations.push(...copy(src.relations));
 if(town.canvas){
  doc.canvas??=nwEmptyCanvas();
  for(const key of ['objects','regions'])doc.canvas[key].push(...copy(town.canvas[key]));
 }
 if(town.scatter){
  const scatter=copy(town.scatter);
  for(const s of scatter.sources){
   s.key='t'+c.id+'-'+s.key;
   for(const op of s.operations){
    if(op.shape.kind==='stroke')op.shape.points.forEach(move);else area(op.shape);
   }
  }
  if(doc.scatter)doc.scatter.sources.push(...scatter.sources);else doc.scatter=scatter;
 }
 return {city:nwAdmitTown(city,p,doc),detail};
}
function nwRegionalRefusal(error){
 if(error instanceof TypeError||error instanceof ReferenceError||error instanceof SyntaxError)throw error;
 return error.message.slice(0,160);
}
export function nwWorldTowns(city,p){
 const towns={cores:[],fallback:[],wards:[],roads:[]};
 for(const c of city.summary.regionPlan.centers){
  const t=nwRegionalProfile(p,c);
  if(!t.settings.target)continue;
  let reason='No street junction';
  const requested=t.settings.target;
  if(!city.plan.areas.some(e=>e.kind==='terrainBand'))t.landscape.hillside=t.landscape.summit=0;
  // Only automatic sizing can relax. Preserve explicit profiles verbatim.
  while(t.settings.target>0){
  try{
   const draft=nwRegionalTownDraft(t,city,c,p);
   const nodes=draft.town.project.world.entities.filter(e=>e.kind==='junction');
   const near=e=>Math.hypot(e.geometry.position.x,e.geometry.position.y);
   const choices=new Set([nodes.slice().sort((a,b)=>near(a)-near(b))[0]]);
   for(const k of ['x','y'])for(const sign of [-1,1])choices.add(nodes.slice().sort((a,b)=>sign*(a.geometry.position[k]-b.geometry.position[k]))[0]);
   for(const node of choices)try{
    const result=nwAttachTown(city,p,c,draft,node);
    city=result.city;
    const {roads,wards,...detail}=result.detail;
    towns.cores.push({...detail,requested,target:t.settings.target,streets:roads.length,districts:wards.length});
    towns.roads.push(...roads);towns.wards.push(...wards);
    reason=null;break;
   }catch(e){reason=nwRegionalRefusal(e);}
  }catch(e){reason=nwRegionalRefusal(e);}
  if(!reason||!nwAutomaticTown(p.regionPlan.town))break;
  t.settings.target=Math.floor(t.settings.target/2);
  if(t.settings.target<5)t.places=[];
  }
  if(reason)towns.fallback.push({center:c.id,reason});
 }
 return {...city,summary:{...city.summary,towns}};
}
function nwWorldClimb(city,p,t,request,centers){
 const doc=nwTownDocument(city),{world}=doc.project,base=world.entities.length;
 const q={...t.landscape,spanX:p.width,spanY:p.height,repairPass:true,search:{ascent:1}};
 const serial=e=>Number(e.id.split(':').at(-1));
 const rows=world.entities.filter(e=>['terrainBand','waterBody'].includes(e.kind)).sort((a,b)=>serial(a)-serial(b));
 const indices=new Map(rows.map((e,i)=>[e.id,i]));
 const survey=nwRoyalSurvey(q,rows.map(e=>({...e,parent:indices.get(e.payload.parentId)??null}))).finish(world).after;
 const owners=world.entities.filter(e=>e.kind==='settlement').sort((a,b)=>serial(a)-serial(b));
 const nearest=f=>centers.reduce((a,b)=>Math.hypot(f.x-b.x,f.y-b.y)<Math.hypot(f.x-a.x,f.y-a.y)?b:a);
 const reserve={base,connectedOnly:true,ownerAt:f=>owners[nearest(f).id-1].id};
 const s=nwSettleShelves(doc.project,q,survey,request,p.regionPlan.buildingSeed,reserve);
 const counts=city.summary.regionPlan.centers.map(()=>0);
 if(!s.districts.length)return {city,counts,reason:'No connected shelf fit',attempts:s.routes.attempts};
 reserve.populate();
 for(const d of s.districts)counts[nearest(d.center).id-1]+=d.homes;
 const {engine,advanced,packs,nwEstateNames}=nwStudioFor(t).town(t,false,false,'options');
 const banks=nwBankCensus(world);
 s.waterfront={doors:banks.districts.flatMap(d=>d.points),squares:0};
 const landmarks=structuredClone(city.summary.towns.cores.flatMap(r=>r.landmarks));
 // Valley properties are already built and decorated. They cannot
 // serve as empty swap destinations for a civic building.
 const occupied=world.entities.slice(0,base).filter(e=>e.kind==='building').map(e=>({id:e.id,principalId:e.id}));
 const settlement={landmarks,charter:[],masons:[],household:{properties:occupied,attempted:0}};
 const canvas=doc.canvas??=nwEmptyCanvas();
 s.civic=nwCivicCenter({project:doc.project,canvas,settlement},s,t);
 advanced.neighborhood={confluence:true,reclaim:true,living:true,centers:s.civic.places,custom:!!(t.charter||t.household||t.builders)};
 s.architecture=nwUpperArchitecture(world,s,engine,t.settings.form,advanced,p.regionPlan.buildingSeed,t.settings.mode,q.upperHouseholds,{packs,canvas,settlement});
 if(t.household?.labels){
  const names=new Map(s.architecture.household.properties.map(b=>[b.id,nwEstateNames[b.kind]]));
  for(const g of s.architecture.household.guilds??[])names.set(g.principalId,NW_ESTATE_GUILDS[g.trade].main);
  for(const e of world.entities.slice(base))if(names.get(e.id))e.payload.label=names.get(e.id);
 }
 const wings=world.entities.slice(base).filter(e=>e.kind==='building'&&e.payload.functionalClass==='decorative').length;
 let result,reason;
 try{
  const candidate=structuredClone(doc);
  s.shelves=nwArchitectShelves(candidate.project.world,s,q);
  result=nwAdmitTown(city,p,candidate);
 }catch(error){
  reason=nwRegionalRefusal(error);
  result=nwAdmitTown(city,p,doc);
 }
 return {city:result,settlers:s,counts,wings,attempts:s.routes.attempts,ramps:s.routes.ramps,unmet:s.unmet,reason};
}
// When the street graph must follow a regional approach, send its actual
// parcel and access relation through Town's fitter. Existing multi-building
// estates, signed properties, landmarks and rural sites stay intact.
function nwFitRegionalFrontage(city,p,t){
 const {frontage}=city;
 if(!frontage?.size)return {city,count:0};
 const {engine,advanced,packs,nwEstateNames}=nwStudioFor(t).town(t,false,false,'options');
 const regions=new Set([...frontage.values()].map(s=>s.region));
 const doc=nwTownDocument(city),world=doc.project.world,canvas=doc.canvas??=nwEmptyCanvas();
 const s={districts:[...regions].map(region=>({region})),civic:{places:[]}};
 const settlement={charter:[],masons:[],household:{properties:[],attempted:0}};
 advanced.neighborhood={confluence:true,reclaim:true,living:true,centers:city.summary.regionPlan.centers,custom:!!(t.charter||t.household||t.builders)};
 const before=canvas.objects;
 canvas.objects=before.filter(o=>!frontage.has(o.targetId));
 const result=nwUpperArchitecture(world,s,engine,t.settings.form,advanced,p.regionPlan.buildingSeed,t.settings.mode,t.landscape.upperHouseholds,{packs,canvas,settlement,frontage});
 const stamped=new Set(result.stamps.map(b=>b.id));
 for(const o of before)if(stamped.has(o.targetId))canvas.objects.push(o);
 const {properties,guilds}=result.household;
 if(t.household?.labels){
  const names=new Map(properties.map(b=>[b.id,nwEstateNames[b.kind]]));
  for(const g of guilds)names.set(g.principalId,NW_ESTATE_GUILDS[g.trade].main);
  for(const e of world.entities)if(names.get(e.id))e.payload.label=names.get(e.id);
 }
 return {city:nwAdmitTown(city,p,doc),count:frontage.size,stamps:stamped.size,wings:properties.length,compounds:new Set(properties.map(b=>b.principalId)).size};
}
export function nwWorldUplands(city,p){
 const {towns,regionPlan,buildings,parcels,local}=city.summary;
 const counts=buildings.counts.slice(),available=(parcels.eligible??parcels.counts).slice();
 let wings=0;
 for(const core of towns.cores){
  counts[core.center-1]+=core.homes;wings+=core.wings;
  available[core.center-1]+=core.homes;
 }
 const centers=regionPlan.centers.filter(c=>counts[c.id-1]);
 const t=centers.length?nwRegionalProfile(p,centers[0]):null;
 let infill={count:0};
 if(t&&city.frontage)try{
  const fit=nwFitRegionalFrontage(city,p,t);
  ({city,...infill}=fit);wings+=infill.wings??0;
 }catch(error){infill.reason=nwRegionalRefusal(error);}
 let upper={},settlers={routes:{paths:[]}};
 if(t&&city.plan.areas.some(e=>e.kind==='terrainBand')){
  const request={terrace:0,summit:0};
  for(const c of centers){
   const core=towns.cores.find(r=>r.center===c.id);
   const target=core?.requested??nwRegionalProfile(p,c).settings.target;
   const high=core&&core.target===target?target-core.homes:Math.round(target*(t.landscape.hillside+t.landscape.summit)/100);
   const top=Math.min(high,Math.round(target*t.landscape.summit/100));
   request.terrace+=high-top;request.summit+=top;
  }
  if(request.terrace||request.summit)try{
   const result=nwWorldClimb(city,p,t,request,centers);
   ({city,settlers=settlers,...upper}=result);
   for(const [i,n] of upper.counts.entries()){counts[i]+=n;available[i]+=n;}
   wings+=upper.wings??0;
  }catch(error){upper.reason=nwRegionalRefusal(error);}
  upper.request=request;
 }
 const extra=counts.reduce((a,b)=>a+b,0)-buildings.count+buildings.rural;
 const lotCounts=parcels.counts.map((n,i)=>n+counts[i]-buildings.counts[i]);
 const finish={bends:0,widened:0,growth:0,rejected:[]};
 if(t){
  const landmarks=new Set(towns.cores.flatMap(c=>c.landmarks.map(v=>v.id)));
  for(const mode of [0,1,2])try{
   const doc=nwTownDocument(city);
   const changes=nwSerpentineRoads(doc.project.world,settlers,t.landscape,mode);
   if(changes.length)city=nwAdmitTown(city,p,doc);
   finish.bends=changes.length;break;
  }catch(error){finish.rejected.push(nwRegionalRefusal(error));}
  for(const widen of [true,false])try{
   const doc=nwTownDocument(city);
   const plan=nwMetropolis(doc.project.world,t.settings,widen,landmarks);
   const growth=plan.districts.reduce((n,d)=>n+d.growth.length,0);
   if(growth||plan.widened.length)city=nwAdmitTown(city,p,doc);
   finish.widened=plan.widened.length;finish.growth=growth;break;
  }catch(error){finish.rejected.push(nwRegionalRefusal(error));}
 }
 const {project,canvas}=nwTownDocument(city);
 const propertyLabels=new Map(project.world.entities.filter(e=>e.kind==='building'&&e.payload.label).map(e=>[e.id,e.payload.label]));
 const landmarks=new Set([...(city.landmarks??[]),...towns.cores.flatMap(c=>c.landmarks.map(l=>l.id))]);
 const compounds=buildings.compounds+(infill.compounds??0)+towns.cores.reduce((n,c)=>n+c.compounds,0)+(new Set(settlers.architecture?.household?.properties.map(b=>b.principalId))).size;
 const summary={...city.summary,towns:{...towns,upper,finish,infill},
  local:{...local,streets:local.streets+towns.roads.length,districts:local.districts+towns.wards.length},
  parcels:{...parcels,count:parcels.count+extra,available:parcels.available+extra,counts:lotCounts,eligible:available},
  buildings:{...buildings,signs:propertyLabels.size,compounds,count:buildings.count+extra,available:buildings.available+extra,counts,wings:buildings.wings+wings}};
 return {...city,summary,propertyLabels,landmarks,propertyCanvas:canvas,worldId:project.world.id};
}
