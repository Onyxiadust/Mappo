import {nwCheckWorldBox,nwFitWorldOutlines,nwCheckPaint,nwTrimLocalStreets} from './world-bounds.js';
import {nwFinishStudioSteps} from './studio-progress.js';
import {nwDiagnosticCodeIs} from './engine/world-diagnostic.js';
import {nwStudioShell} from './studio-shell.js';
import {nwRenderPlan} from './engine/preview-renderer.js';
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
import {nwRoyalSurvey} from './land-survey.js';
import {nwAutomaticTown,nwStartGeneration,nwCheckRegionalDraft,nwReadGenerationDocument} from './generation-foundation.js';
import {nwWorldPreset,nwMountEarth} from './mountains.js';
// The editor only receives the exact archive admitted for the displayed preview.
import {nwGeometryPointLocation,nwRoadTerminalDegrees,nwRoadCentreline,nwValidateRoadCorridorContact,nwGeometrySegmentsNear,nwGeometryPathHitsPolygons,nwWithTownTrialScan,nwGeometryWorldPolygons,nwValidateAreaShape} from './engine/world-geometry.js';
import {NW_ESTATE_GUILDS,NW_ESTATE_WINGS,NW_MASON_NAMES,nwBaseTownEngine} from './engine/town-generator.js';
import {nwCreateEditorHost,nwSecureNamespace,nwAppearanceDocumentCapabilities} from './engine/preview-host.js';
import {nwSerpentineRoads,nwArchitectShelves,nwReformTown,nwRebuildTown,nwLivingWatershed,nwFitShore,nwRiverTownPlan,nwValleyAxis,nwLivingDefaults,NW_EARTH_FORMS,nwSummitSurvey} from './river-town.js';
import {nwCreateStructureMeter} from './engine/world-structure.js';
import {nwDecodeAssetPackText,NW_ARCHIVE_LIMITS} from './engine/world-archive.js';
import {nwPngScene} from './preview-export.js';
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
 let panel;
 launch.onclick=()=>{
  if(busy()){blocked();return;}
  panel??=nwStudioDialog(doc,view,busy,install);
  panel.open();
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
 return {layers:nwStudioLayers,defaults:nwStudioDefaults,contract:nwStudioContract,start:nwStudioStart,
  check:nwCheckStudioPreset,town:nwStudioTown,randomize:nwRandomizeStudio};
}

function nwStudioDialog(doc,view,busy,install){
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
 make(root,'style',null,`
 :host{display:block;height:100%;font:14px/1.4 system-ui,sans-serif;color:#243d35;background:#faf8f0;--pine:#244b40;--rule:#d4d9c9}
 *{box-sizing:border-box} [hidden]{display:none!important} h2,p{margin:0} h2{font:600 25px Georgia,serif}
 .frame{position:relative;height:100%;display:grid;grid-template-rows:auto auto minmax(0,1fr)}
 #studio-tip,#studio-help{position:absolute;z-index:8;border-radius:8px;box-shadow:0 6px 24px #12342833;font-size:13px;line-height:1.5;overflow-wrap:anywhere}
 #studio-tip{background:#15392f;color:#fffdf1;padding:9px 12px;pointer-events:none;width:max-content;max-width:min(325px,95%)}
 #earth-water{border:0;padding:0;margin:0 0 8px;display:flex;justify-content:space-between;gap:4px;flex-wrap:wrap}
 #earth-water legend{font-size:13px;font-weight:600;padding:0;margin-bottom:4px}
 #earth-water label{border:1px solid var(--rule);border-radius:6px;flex:1;justify-content:center;min-height:33px;background:#fffef9}
 #earth-water label:has(:checked){background:#e6eee1;border-color:#a5b99f}
 #earth-water label:hover{border-color:var(--pine)}
 #studio-options,#studio-meaning{position:absolute;z-index:12;font:13px/1.45 system-ui;border-radius:9px;box-shadow:0 6px 24px #12342836}
 #studio-options{overflow:auto;overscroll-behavior:contain;background:#fffef9;color:#203d33;border:1px solid #9eaf9c;padding:4px;scrollbar-width:thin}
 #studio-options [role=option]{padding:7px 23px 7px 10px;border-radius:5px;cursor:pointer;position:relative;overflow-wrap:anywhere}
 #studio-options [aria-selected=true]{font-weight:650;background:#edf1e6}
 #studio-options [aria-selected=true]::after{content:'✓';position:absolute;right:9px}
 #studio-options [aria-disabled=true]{color:#72776f;cursor:default}
 #studio-options .active[role=option]{background:var(--pine);color:white}
 #studio-meaning{pointer-events:none;z-index:13;color:#fffef9;background:#15392f;padding:10px 13px;width:min(276px,94%);overflow-wrap:anywhere}
 #studio-help{right:14px;top:68px;max-height:calc(100% - 82px);width:min(356px,95%);background:#fffdf5;border:1px solid var(--rule);padding:17px;overflow:auto}
 #studio-help button{float:right;padding:4px 7px}
 #studio-help strong{font:600 18px Georgia,serif;display:block;margin:4px 0 12px}
 #studio-help p{margin:10px 0}
 #studio-help p:last-child{margin-bottom:0;border-top:1px solid var(--rule);padding-top:10px}
 #studio-help-toggle{border-color:#ffffff66;background:#ffffff10;color:#fffdf1}
 #studio-help-toggle:hover{background:#396452}
 .studio-page{grid-row:3;min-height:0;display:grid;grid-template-rows:minmax(0,1fr) auto}
 .top .row:empty{display:none}.top .row:last-child{margin-left:auto}
 #studio-feedback{grid-row:2;background:#ffefd5;color:#842f1a;padding:8px 18px}
 @media(max-width:740px){.top h2{display:none}}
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
 #earth-progress{position:absolute;z-index:6;bottom:54px;left:50%;transform:translateX(-50%);width:min(510px,calc(100% - 24px));display:grid;grid-template-columns:minmax(0,1fr) auto auto;gap:15px;align-items:center;background:#173e34;color:#fffdf1;padding:15px 18px;border:1px solid #ffffff40;border-radius:12px;box-shadow:0 5px 20px #163a3238}
 #earth-progress.local{max-width:430px;padding:12px 14px}
 #earth-progress-stage,#earth-progress-detail,#earth-elapsed{display:block}
 #earth-progress-detail,#earth-elapsed{color:#d4e3d9;font-size:12px}
 #earth-progress-metrics{text-align:right;font-variant-numeric:tabular-nums;min-width:44px}
 #earth-progress-metrics strong{font-size:17px;color:#f5d490}
 #earth-progress-track{height:7px;background:#ffffff30;overflow:hidden;border-radius:5px;margin-top:9px}
 #earth-progress-track div{height:100%;background:#f2cd80;border-radius:5px}
 #earth-cancel{align-self:end;margin-bottom:4px;background:transparent;color:white;border:1px solid #ffffff70}
 #earth-cancel:hover{background:#386357}
 @media(prefers-reduced-motion:no-preference){#earth-progress-track div{transition:width .16s ease-out}}
 @media(max-width:600px){#earth-progress{bottom:44px;padding:10px;gap:7px;font-size:12px}}
 .stats{position:absolute;left:12px;bottom:12px;background:#173e34ed;color:#fff7db;padding:6px 10px;border-radius:7px;font-size:12px;pointer-events:none}
 .summary{font-size:13px;flex:1;min-width:120px}.error{color:#a53519;font-weight:600}
 #earth-generate{background:#f0cc82;color:#183b32;border-color:#f0cc82}#earth-generate:hover:not(:disabled){background:#ffe3a5}
 .seed-row{display:grid;grid-template-columns:minmax(0,1fr) auto auto;align-items:center;gap:10px;margin:7px 0}
 .seed-row>label:first-child{display:grid;grid-template-columns:46px minmax(0,1fr);align-items:center}
 .seed-row input[type=number]{width:100%;margin:0;padding:7px 4px;font-variant-numeric:tabular-nums}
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
 #studio-earth .stats:empty{display:none}
 #studio-earth .stats{max-width:calc(100% - 160px)}
 .side section strong{display:block;margin:10px 0}
 #studio-earth .side section .check+label:not(.check){margin-top:9px}
 @media(max-height:850px){
  .studio-sections .section-link{padding:7px 2px}
  #studio-earth .side{padding-block:9px}
  .top,.bottom,.tools{padding:8px 14px}
  #earth-setup select,#earth-setup input{margin:2px 0 5px}
 }
 @media(max-height:750px){#earth-sections .section-link{padding-block:5px}}
 .side strong{font:600 19px Georgia,serif}.side strong+label{margin-top:8px}
 .grid{grid-template-columns:repeat(2,minmax(0,1fr))}
 .stats{max-width:calc(100% - 24px)}
 @media(max-width:740px){.main{grid-template-columns:1fr;grid-template-rows:minmax(0,1fr) minmax(0,1.1fr)}.view{grid-row:1}.top,.bottom,.tools{padding:6px 9px;gap:5px}.side{padding:10px}.legend,.top small{display:none}h2{font-size:19px}.top button{padding:5px}.tools{font-size:12px}.stats{font-size:10px;bottom:5px;left:5px}.bottom .row{gap:4px}.bottom .summary{font-size:12px;flex-basis:100%}.bottom{justify-content:flex-end}.top button{font-size:12px}.tools .check{font-size:12px}.bottom button.primary{padding:7px}}
 `);
 const studio=nwStudioShell({root,make,row,button,close:()=>dialog.close(),readPreset,
  canRead:()=>dialog.open&&!busy()&&view()===current,archiveLimit:NW_ARCHIVE_LIMITS.bytes,terrainLimit:NW_LANDSCAPE_BYTES});
 let current;
 function installLandscape(bytes,text,selection){
  if(view()!==current||busy())return false;
  dialog.close();install(bytes,text,true,selection);return true;
 }
 const earth=nwMountEarth({root,make,button,select,row,check,frame:studio.frame,actions:studio.actions,
  savePreset:studio.savePreset,accept:installLandscape});
 function readPreset(next){
  if(next?.format==='mappo-mountain-preset'){
   loadWorld(nwWorldPreset(next));
   return;
  }
  if(next?.format!=='mappo-generation-preset')throw Error('Choose a World preset or a settlement profile. Open map saves with Open native.');
  // Validate the complete regional recipe before replacing the displayed draft.
  const town=nwCurrentTownPreset(next);
  const world=earth.snapshot();
  if(!world?.regionPlan?.architecture||world.regionPlan.buildingSeed===undefined)
   throw Error('Settlement profiles require a finished World preview with Buildings and rural homes and Design properties enabled.');
  loadWorld(nwWorldPreset({...world,regionPlan:{...world.regionPlan,town}}));
 }
 function loadWorld(next){
  // Loading a preset replaces the draft inside this session. The normal
  // invalidation path cancels unfinished work. Keep the last world image
  // and the idle worker until close so the preview can remain interactive.
  studio.activate();earth.open(next);
 }
 dialog.addEventListener('keydown',e=>e.stopPropagation());
 dialog.addEventListener('keyup',e=>e.stopPropagation());
 dialog.addEventListener('close',()=>{
  if(dialog.open)return;
  studio.reset();earth.stop();
 });
 return {
  open(){current=view();earth.beginSession();dialog.showModal();studio.activate();earth.open();}
 };
}

// Town works in local metres. Project the existing shoreline and regional
// roads into that frame before the planner chooses frontage and civic sites.
function nwRegionalTownDraft(t,city,c,p,stock,ground,local){
 const support=ground.at({x:c.x,y:c.y}).bandId;
 const q={...t.landscape,spanX:p.width,spanY:p.height};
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
   // Site support depends on the network's fixed terrain and water only.
   const key=x+','+y;
   let site=local?.support.get(key);
   if(!site){
    site=ground.at({x,y});
    if(local&&local.support.size<32768)local.support.set(key,site);
   }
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
// A screen needs only the proposed streets and junctions. Keep the other
// entries in the degree scan so its work limit and fallback stay identical.
function nwScreenTownStreets(base,lookup,proposed){
 const roads=[],rims=[],water=[];
 for(const e of base.entities){
  if(e.kind==='road')roads.push(e);
  if(e.kind==='terrainBand')rims.push(e.geometry.polygons[0].outer);
  if(e.kind==='waterBody')water.push(e.geometry.polygons);
 }
 const meter=nwCreateStructureMeter(),degrees=nwRoadTerminalDegrees(lookup,meter);
 for(const road of proposed){
  for(const other of roads)nwValidateRoadCorridorContact(road,other,lookup,meter,degrees);
  const points=nwRoadCentreline(road,lookup),radius=road.payload.width/2;
  for(const rim of rims)for(let j=1;j<points.length;j++){
   if(rim.some((v,k)=>nwGeometrySegmentsNear(points[j-1],points[j],v,rim[(k+1)%rim.length],radius,meter)))
    throw Error('Town street crosses a cliff.');
  }
  if(water.some(poly=>nwGeometryPathHitsPolygons(points,radius,poly,meter)))throw Error('Town street crosses water.');
 }
}
// Later stages need canonical road order and geometry. Sort only private
// draft arrays, never records belonging to a published editor view.
function nwOrderRegionalDraft(doc,p){
 const {project}=doc,{world}=project;
 nwCheckRegionalDraft(project,p);
 const byId=(a,b)=>a.id<b.id?-1:a.id>b.id?1:0;
 world.entities.sort(byId);world.relations.sort(byId);
}
function nwRegionalDraftPlan(doc,p){
 nwOrderRegionalDraft(doc,p);
 return nwRenderPlan(doc.project);
}
// Carry the architect's uses through the same ID mapping as its geometry.
function nwHouseholdDesigns(city,household,remap=id=>id){
 const designs=new Map(city.propertyDesigns);
 function put(id,use){
  const key=remap(id);
  if(key&&use)designs.set(key,{...designs.get(key),use});
 }
 for(const b of household?.properties??[])put(b.id,b.kind);
 for(const g of household?.guilds??[])put(g.principalId,g.trade);
 return designs;
}
function nwAttachTown(city,p,c,draft,node,source,group){
 const base=source.project.world,{town}=draft,src=town.project.world;
 const serial=e=>Number(e.id.split(':').at(-1)),automatic=nwAutomaticTown(p.regionPlan.town);
 const original=base.entities.filter(e=>e.kind==='settlement').sort((a,b)=>serial(a)-serial(b))[c.id-1];
 const owner={...original};
 const move=v=>{v.x=v.x-node.geometry.position.x+c.x||0;v.y=v.y-node.geometry.position.y+c.y||0;return v;};
 function doorstep(entities,translate){
  const meter=nwCreateStructureMeter();
  if(!entities.some(e=>e.kind==='building'&&e.payload.functionalClass==='access-required'&&
     nwGeometryPointLocation(translate?move({...e.geometry.transform}):e.geometry.transform,owner.geometry.polygons,meter)==='inside'))
   throw Error('No founding doorstep inside the settlement boundary.');
 }
 // Automatic cores keep the surveyed reserve. A manual outline travels
 // with its buildings and must be tested only after that transformation.
 if(automatic)doorstep(src.entities,true);
 const ns={...base.allocation.namespaces[0]};
 const hub=base.entities.find(e=>e.kind==='junction'&&e.geometry.position.x===c.x&&e.geometry.position.y===c.y);
 const ids=new Map(),rows=[...src.entities,...src.relations].sort((a,b)=>serial(a)-serial(b));
 for(const e of rows)ids.set(e.id,e.kind==='settlement'?owner.id:e===node&&hub?hub.id:'e:'+ns.namespace+':'+(++ns.highWater));
 const copy=value=>JSON.parse(JSON.stringify(value,(k,v)=>ids.get(v)??v));
 function area(g){for(const poly of g.polygons)for(const ring of [poly.outer,...poly.holes])ring.forEach(move);}
 const streets=new Map(),proposed=[];
 const lookup=automatic?new Map(base.entities.map(e=>[e.id,e])):null;
 for(const e of src.entities){
  if(e.kind==='settlement'||e===node&&hub)continue;
  if(e.kind==='junction'||e.kind==='road'){
   const row=copy(e);
   if(e.kind==='junction')move(row.geometry.position);
   else{row.geometry.interior.forEach(move);proposed.push(row);}
   streets.set(e,row);
  }
  lookup?.set(ids.get(e.id),streets.get(e)??e);
 }
 const links=copy(src.relations),removed=nwTrimLocalStreets(streets,hub,links,p);
 for(const id of removed)lookup?.delete(id);
 if(automatic)try{nwScreenTownStreets(base,lookup,proposed.filter(e=>!removed.has(e.id)));}
 catch(error){if(!nwDiagnosticCodeIs(error,'RESOURCE_EXHAUSTED'))throw error;}
 // Only a surviving proposal needs private world lists and full records.
 const world={...base,entities:base.entities.slice(),relations:base.relations.slice(),
  allocation:{...base.allocation,namespaces:[ns,...base.allocation.namespaces.slice(1)]}};
 const doc={...source,project:{...source.project,world}};
 world.entities[world.entities.indexOf(original)]=owner;
 const landmarks=copy(town.settlement.landmarks??[]).filter(v=>!v.space);
 for(const v of landmarks)move(v);
 const detail={center:c.id,landmarks,compounds:new Set(town.settlement.household.properties.map(b=>b.principalId)).size,homes:0,wings:0,roads:[],wards:[],lots:0};
 for(const e of src.entities){
  if(e===node&&hub)continue;
  if(removed.has(ids.get(e.id)))continue;
  const row=streets.get(e)??copy(e),g=row.geometry;
  if(g.kind==='area')area(g);
  if(e.kind==='settlement'){if(!nwAutomaticTown(p.regionPlan.town))owner.geometry=g;continue;}
  if(e.kind==='building'){
   move(g.transform);
   if(row.payload.functionalClass==='decorative')detail.wings++;else detail.homes++;

  }
  if(e.kind==='region')detail.wards.push(row.id);
  if(e.kind==='parcel')detail.lots++;
  if(e.kind==='road')detail.roads.push(row.id);
  if(e.kind==='accessPath')g.points.forEach(move);
  world.entities.push(row);
 }
 if(!automatic)doorstep(world.entities.slice(base.entities.length),false);
 world.relations.push(...links);
 if(town.canvas){
  const canvas=source.canvas??nwEmptyCanvas();
  doc.canvas={...canvas};
  for(const key of ['objects','regions'])doc.canvas[key]=canvas[key].concat(copy(town.canvas[key]));
 }
 if(town.scatter){
  const scatter=copy(town.scatter);
  for(const s of scatter.sources){
   s.key='t'+c.id+'-'+s.key;
   for(const op of s.operations){
    if(op.shape.kind==='stroke')op.shape.points.forEach(move);else area(op.shape);
   }
  }
  doc.scatter=source.scatter?{...source.scatter,sources:source.scatter.sources.concat(scatter.sources)}:scatter;
 }
 nwCheckWorldBox(world,p,base.entities.length);
 nwCheckPaint(doc,p);
 nwFitWorldOutlines(world,p,{streetGroups:new Map([[c.id,detail.roads]]),summary:{}},owner.id);
 const propertyDesigns=nwHouseholdDesigns(city,town.settlement.household,id=>ids.get(id));
 for(const v of landmarks)propertyDesigns.set(v.id,{use:v.kind});
 city={...city,propertyDesigns};
 if(group)return {city:{...city,plan:nwRegionalDraftPlan(doc,p)},doc,detail};
 return {city:nwAdmitTown(city,p,doc),detail};
}
function nwRegionalRefusal(error){
 if(error instanceof TypeError||error instanceof ReferenceError||error instanceof SyntaxError)throw error;
 return error.message.slice(0,160);
}
export function nwWorldTowns(city,p,stepped=false,local=null){
 const steps=nwWorldTownsSteps(city,p,local);
 return stepped?steps:nwFinishStudioSteps(steps);
}
function* nwWorldTownsSteps(city,p,local){
 if(city.summary.regionPlan.centers.length<2)return yield* nwBuildTownCores(city,p,local,false);
 // Do not publish speculative cache entries on cancellation or refusal.
 const trial=local&&{...local,cores:new Map(local.cores),support:new Map(local.support)};
 const result=yield* nwBuildTownCores(city,p,trial,true);
 if(!result)return yield* nwBuildTownCores(city,p,local,false);
 if(local)Object.assign(local,{cores:trial.cores,support:trial.support,ground:trial.ground});
 return result;
}
function* nwBuildTownCores(city,p,local,group){
 const towns={cores:[],fallback:[],wards:[],roads:[]};
 const total=city.summary.regionPlan.centers.length;
 let index=0,source;
 for(const c of city.summary.regionPlan.centers){
  yield [30+Math.floor(17*index/total),'Building settlements','Settlement '+(++index)+' of '+total];
  const t=nwRegionalProfile(p,c);
  if(!t.settings.target)continue;
  let reason='No street junction';
  const requested=t.settings.target;
  if(!city.plan.areas.some(e=>e.kind==='terrainBand'))t.landscape.hillside=t.landscape.summit=0;
  // The regional map stays fixed across retries for this center.
  let ground,stock,approaches;
  // Only automatic sizing can relax. Preserve explicit profiles verbatim.
  while(t.settings.target>0){
  try{
   source??=nwTownDocument(city);
   ground??=local?(local.ground??=nwPlanningGround(source.project.world)):nwPlanningGround(source.project.world);
   stock??=source.project.world.entities.filter(e=>['junction','road','terrainBand','waterBody','bridgeSpan'].includes(e.kind));
   // A previous core can change the approaches to this one. Compare the
   // ordered road geometry too. Weld and validate every placement anew.
   if(local)approaches??=JSON.stringify([c.x,c.y,stock.filter(e=>e.kind!=='terrainBand'&&e.kind!=='waterBody'),city.plan.roads.map(r=>r.points)]);
   const key=local&&JSON.stringify(t),prior=local?.cores.get(c.id);
   const draft=prior&&prior.approaches===approaches&&prior.key===key?prior.draft:
    nwRegionalTownDraft(t,city,c,p,stock,ground,local);
   const nodes=draft.town.project.world.entities.filter(e=>e.kind==='junction');
   const near=e=>Math.hypot(e.geometry.position.x,e.geometry.position.y);
   const choices=new Set([nodes.slice().sort((a,b)=>near(a)-near(b))[0]]);
   for(const k of ['x','y'])for(const sign of [-1,1])choices.add(nodes.slice().sort((a,b)=>sign*(a.geometry.position[k]-b.geometry.position[k]))[0]);
   for(const node of choices)try{
    const result=nwAttachTown(city,p,c,draft,node,source,group);
    if(local&&approaches.length+key.length<=131072)local.cores.set(c.id,{approaches,key,draft});
    city=result.city;source=result.doc;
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
 // The original full admission is mandatory before handing off to streets.
 // If a combined archive fails, replay with individual editor admissions.
 if(group&&towns.cores.length)try{city=nwAdmitTown(city,p,source);}
 catch(error){nwRegionalRefusal(error);return null;}
 return {...city,summary:{...city.summary,towns}};
}
function nwWorldClimb(city,p,t,request,centers,pass){
 // A larger proposal can conflict with a neighboring settlement or
 // exceed archive capacity. Retry the original layout from clean input.
 const surveyOptions={ascent:1,rims:true};
 try{return nwClimbDraft(city,p,t,request,centers,pass,surveyOptions);}
 catch(error){
  if(!surveyOptions.usedRim||nwDiagnosticCodeIs(error,'INTERNAL_VERIFICATION_DEFECT'))throw error;
  nwRegionalRefusal(error);
  return nwClimbDraft(city,p,t,request,centers,pass,{ascent:1});
 }
}
function nwClimbDraft(city,p,t,request,centers,pass,search){
 const doc=pass.read(city),{world}=doc.project,base=world.entities.length;
 const q={...t.landscape,spanX:p.width,spanY:p.height,repairPass:true,search};
 const serial=e=>Number(e.id.split(':').at(-1));
 const rows=world.entities.filter(e=>['terrainBand','waterBody'].includes(e.kind)).sort((a,b)=>serial(a)-serial(b));
 const indices=new Map(rows.map((e,i)=>[e.id,i]));
 const survey=nwRoyalSurvey(q,rows.map(e=>({...e,parent:indices.get(e.payload.parentId)??null}))).finish(world).after;
 const owners=world.entities.filter(e=>e.kind==='settlement').sort((a,b)=>serial(a)-serial(b));
 const nearest=f=>centers.reduce((a,b)=>Math.hypot(f.x-b.x,f.y-b.y)<Math.hypot(f.x-a.x,f.y-a.y)?b:a);
 const reserve={base,connectedOnly:true,bounds:p,withinReach:(f,outer)=>{
  const c=nearest(f);
  return outer.every(v=>Math.hypot(v.x-c.x,v.y-c.y)<=Math.max(c.reach,c.width)+30);
 },ownerAt:f=>owners[nearest(f).id-1].id};
 const s=nwSettleShelves(doc.project,q,survey,request,p.regionPlan.buildingSeed,reserve);
 if(reserve.usedRim)search.usedRim=true;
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
  // Shelf proposals splice terrain rims, append roads and replace the
  // allocation. Keep the fallback intact without cloning every property.
  const trial={...world,entities:world.entities.map(e=>e.kind==='terrainBand'?structuredClone(e):e)};
  const candidate={...doc,project:{...doc.project,world:trial}};
  s.shelves=nwArchitectShelves(trial,s,q);
  nwCheckWorldBox(trial,p);
  nwFitWorldOutlines(trial,p,city);
  result=pass.accept(city,p,candidate);
 }catch(error){
  reason=nwRegionalRefusal(error);
  nwCheckWorldBox(world,p);
  nwFitWorldOutlines(world,p,city);
  result=pass.accept(city,p,doc);
 }
 return {city:result,settlers:s,counts,wings,attempts:s.routes.attempts,ramps:s.routes.ramps,unmet:s.unmet,reason};
}
// When the street graph must follow a regional approach, send its actual
// parcel and access relation through Town's fitter. Existing multi-building
// estates, signed properties, landmarks and rural sites stay intact.
function nwFitRegionalFrontage(city,p,t,pass){
 const {frontage}=city;
 if(!frontage?.size)return {city,count:0};
 const {engine,advanced,packs,nwEstateNames}=nwStudioFor(t).town(t,false,false,'options');
 const regions=new Set([...frontage.values()].map(s=>s.region));
 const doc=pass.read(city,'frontage'),world=doc.project.world,canvas=doc.canvas??=nwEmptyCanvas();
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
 const propertyDesigns=nwHouseholdDesigns(city,result.household);
 return {city:pass.accept({...city,propertyDesigns},p,doc),count:frontage.size,stamps:stamped.size,wings:properties.length,compounds:new Set(properties.map(b=>b.principalId)).size};
}
export function nwWorldUplands(city,p,stepped=false){
 const steps=nwWorldUplandsSteps(city,p);
 return stepped?steps:nwFinishStudioSteps(steps);
}
// Only the original terrain flag is needed between these passes. Each
// proposal gets a private copy so a rejected bend or shelf cannot leak.
const nwSerialUplands={read:nwTownDocument,accept:nwAdmitTown,finish:city=>city};
function* nwWorldUplandsSteps(city,p){
 if(!city.frontage?.size)return yield* nwFinishUplands(city,p,nwSerialUplands);
 let pending;
 const pass={
  read(base,phase){
   // Shelf trials append to their own rosters and can swap civic
   // buildings. Keep terrain, parcel, and road inputs by reference.
   if(!phase){
    const input=pending??nwReadGenerationDocument(base),src=input.project.world;
    const entities=src.entities.map(e=>{
     if(e.kind==='building')return {...e,geometry:{...e.geometry},payload:{...e.payload}};
     if(e.kind==='accessPath')return {...e,geometry:{...e.geometry,points:e.geometry.points.map(p=>({...p}))}};
     return e;
    });
    const relations=src.relations.map(r=>r.kind==='access-binding'?
     {...r,payload:{...r.payload,entrance:{...r.payload.entrance}}}:r);
    const world={...src,entities,relations,allocation:structuredClone(src.allocation)};
    const copy={...input,project:{...input.project,world}};
    if(input.canvas)copy.canvas=structuredClone(input.canvas);
    if(input.scatter)copy.scatter=structuredClone(input.scatter);
    return copy;
   }
   // Bends write road interiors and target station distances. Growth
   // writes heights, road widths and access path points. Detach those
   // branches and both sortable arrays before trying a candidate.
   const input=pending??nwReadGenerationDocument(base),src=input.project.world;
   if(phase==='frontage'){
    // Upper architecture can replace a building, adjust its access path
    // or re-key the entrance on a stamped home. Detach all three plus
    // the writable canvas. Lots, roads and unrelated bindings stay frozen.
    const targets=base.frontage,paths=new Set();
    const relations=src.relations.map(r=>{
     if(r.kind!=='access-binding'||!targets.has(r.sourceId))return r;
     paths.add(r.targetId);
     return {...r,payload:{...r.payload,entrance:{...r.payload.entrance}}};
    });
    const entities=src.entities.map(e=>{
     if(e.kind==='building'&&targets.has(e.id))return {...e,geometry:{...e.geometry},payload:{...e.payload}};
     if(e.kind==='accessPath'&&paths.has(e.id))return {...e,geometry:{...e.geometry,points:e.geometry.points.map(p=>({...p}))}};
     return e;
    });
    const copy={...input,project:{...input.project,world:{...src,entities,relations}}};
    if(input.canvas)copy.canvas=structuredClone(input.canvas);
    return copy;
   }
   const bends=phase==='bends';
   const entities=src.entities.map(e=>{
    if(bends)return e.kind==='road'?{...e,geometry:{...e.geometry}}:e;
    if(e.kind==='road'||e.kind==='building')return {...e,payload:{...e.payload}};
    if(e.kind==='accessPath')return {...e,geometry:{...e.geometry,points:e.geometry.points.map(p=>({...p}))}};
    return e;
   });
   const relations=bends?src.relations.map(r=>r.kind==='connection'&&r.payload.targetPort.kind==='roadStation'?
    {...r,payload:{...r.payload,targetPort:{...r.payload.targetPort}}}:r):src.relations.slice();
   return {...input,project:{...input.project,world:{...src,entities,relations}}};
  },
  accept(base,recipe,doc){
   nwOrderRegionalDraft(doc,recipe);
   pending=doc;
   return base;
  },
  finish:base=>pending?nwAdmitTown(base,p,pending):base
 };
 const result=yield* nwFinishUplands(city,p,pass);
 if(result)return result;
 // A combined archive can exceed a domain or editor budget. Retry each
 // step separately from the original bytes with the original fallback rules.
 return yield* nwFinishUplands(city,p,nwSerialUplands);
}
function* nwFinishUplands(city,p,pass){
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
  const fit=nwFitRegionalFrontage(city,p,t,pass);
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
   yield [65,'Finding hillside sites','Checking slopes and street access'];
   const result=nwWorldClimb(city,p,t,request,centers,pass);
   ({city,settlers=settlers,...upper}=result);
   for(const [i,n] of upper.counts.entries()){counts[i]+=n;available[i]+=n;}
   wings+=upper.wings??0;
  }catch(error){upper.reason=nwRegionalRefusal(error);}
  upper.request=request;
 }
 const extra=counts.reduce((a,b)=>a+b,0)-buildings.count+buildings.rural;
 const lotCounts=parcels.counts.map((n,i)=>n+counts[i]-buildings.counts[i]);
 yield [79,'Finishing streets and districts'];
 const finish={bends:0,widened:0,growth:0,rejected:[]};
 if(t){
  const landmarks=new Set(towns.cores.flatMap(c=>c.landmarks.map(v=>v.id)));
  for(const mode of [0,1,2])try{
   const doc=pass.read(city,'bends');
   const changes=nwSerpentineRoads(doc.project.world,settlers,t.landscape,mode);
   if(changes.length){nwCheckWorldBox(doc.project.world,p);city=pass.accept(city,p,doc);}
   finish.bends=changes.length;break;
  }catch(error){finish.rejected.push(nwRegionalRefusal(error));}
  for(const widen of [true,false])try{
   const doc=pass.read(city,'growth');
   const plan=nwMetropolis(doc.project.world,t.settings,widen,landmarks);
   const growth=plan.districts.reduce((n,d)=>n+d.growth.length,0);
   if(growth||plan.widened.length){nwCheckWorldBox(doc.project.world,p);city=pass.accept(city,p,doc);}
   finish.widened=plan.widened.length;finish.growth=growth;break;
  }catch(error){finish.rejected.push(nwRegionalRefusal(error));}
 }
 try{city=pass.finish(city);}
 catch(error){
  if(nwDiagnosticCodeIs(error,'INTERNAL_VERIFICATION_DEFECT'))throw error;
  nwRegionalRefusal(error);
  return null;
 }
 const {project,canvas}=nwReadGenerationDocument(city);
 const propertyLabels=new Map(project.world.entities.filter(e=>e.kind==='building'&&e.payload.label).map(e=>[e.id,e.payload.label]));
 const landmarks=new Set([...(city.landmarks??[]),...towns.cores.flatMap(c=>c.landmarks.map(l=>l.id))]);
 const compounds=buildings.compounds+(infill.compounds??0)+towns.cores.reduce((n,c)=>n+c.compounds,0)+(new Set(settlers.architecture?.household?.properties.map(b=>b.principalId))).size;
 const summary={...city.summary,towns:{...towns,upper,finish,infill},
  local:{...local,streets:local.streets+towns.roads.length,districts:local.districts+towns.wards.length},
  parcels:{...parcels,count:parcels.count+extra,available:parcels.available+extra,counts:lotCounts,eligible:available},
  buildings:{...buildings,signs:propertyLabels.size,compounds,count:buildings.count+extra,available:buildings.available+extra,counts,wings:buildings.wings+wings}};
 // Only the frontage determines the outline. The third field records
 // the generated branch for density edits in this draft.
 const shelfStreets=(settlers.districts??[]).map(d=>[d.road,d.region,d.branch]);
 const propertyDesigns=nwHouseholdDesigns(city,settlers.architecture?.household);
 return {...city,summary,propertyDesigns,propertyLabels,landmarks,propertyCanvas:canvas,worldId:project.world.id,shelfStreets};
}
