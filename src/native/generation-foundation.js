import {nwSurveyExtent} from './topography.js';
import {nwSurveySuitability,nwSurveyWindow,nwShowSurvey} from './land-survey.js';
// RU-02. One planning boundary for the existing solvers. Never persist
// planning metadata in an archive or change a legacy recipe on admission.
import {nwRouteHearts} from './kings-roads.js';
import {nwPlanningGround,nwPlanCapacity,nwPlanningBlocks} from './planning-ground.js';
import {nwCreateStructureMeter,nwPhysicalEditMeter,NW_LIMITS} from './engine/world-structure.js';
import {nwEncodeNativeDocument} from './engine/world-archive.js';
import {nwCreateEditorHost} from './engine/preview-host.js';
import {nwTownAdmission,NW_TOWN_CONTROLS} from './engine/town-generator.js';
import {nwHighGround} from './high-ground.js';
import {nwTerraces} from './terraces.js';

export function nwStartGeneration(mode,p,source=null){
 const town=mode==='flat'||mode==='world',existing=mode==='existing';
 if(!['flat','world','landscape','existing'].includes(mode)||existing!==!!source)throw Error('Choose a valid map source.');
 const world=source?.document.project.world??{entities:[],relations:[]};
 const before=nwPlanCapacity(world);
 const sections=Object.freeze(Object.fromEntries(Object.keys(NW_TOWN_CONTROLS).map(k=>[k,town?(p.locks[k]??p.seed):(p.civilizationSeed??p.seed)])));
 const seeds=Object.freeze({terrain:mode==='world'?p.landscape.seed:town||existing?null:p.seed,water:mode==='world'?p.landscape.waterSeed??p.landscape.seed:p.flow?p.waterSeed??p.seed:null,
  civilization:town||existing||p.siting?p.civilizationSeed??p.seed:null,sections});
 const locked=Object.freeze(Object.keys(p.locks??{}).filter(k=>town||p.locks[k]===true));
 const requested=Object.freeze({mainBuildings:town?p.settings.target:0,squares:town?0:p.target??0,
  properties:p.homes??0,estates:p.estates??0});
 const blocked=existing?nwPlanningBlocks(world):new Set();
 const protectedIds=Object.freeze([...blocked]);
 const reservedRegions=Object.freeze(world.entities.filter(e=>e.kind==='region'&&(e.id!==p.regionId||blocked.has(e.id))).map(e=>e.id));
 const bounds=mode==='world'&&p.formatVersion>=20?Object.freeze({width:p.landscape.spanX,height:p.landscape.spanY}):null;
 const intent=Object.freeze({...(bounds?{bounds}:{}),mode,revision:source?.revision??null,seeds,locked,requested,before,protectedIds,reservedRegions});
 if(town)nwPlanCapacity(world,requested.mainBuildings*3,requested.mainBuildings*2,'Town');
 const indexed=mode==='landscape'&&[18,19,20,21,22,23,24,25,26,27,28,29].includes(p.formatVersion)||town&&(p.formatVersion>=3||requested.mainBuildings>40);
 const initial=existing||town?nwPlanningGround(world):null;
 function ground(project){return initial??nwPlanningGround(project.world);}
 function settle(project,recipe,land,scope=null){
  if(recipe.arteries)return nwRouteHearts(project,recipe,land,scope,place);
  return place(project,recipe,land,scope);
 }
 function place(project,recipe,land,scope){
  const settlement=recipe.siting?nwHighGround(project,recipe,scope,land):null;
  const terraces=recipe.homes?nwTerraces(project,settlement,{...recipe,seed:seeds.civilization},scope,land):null;
  return {settlement,terraces};
 }
 function admit(doc,checkEditor){
  const after=nwPlanCapacity(doc.project.world);
  if(existing){
   const retained=new Map([...doc.project.world.entities,...doc.project.world.relations].map(e=>[e.id,e]));
   const keep=new Set([...protectedIds,...reservedRegions]);
   for(const e of world.entities)if(e.kind==='terrainBand'||e.kind==='waterBody'||e.origin==='authored')keep.add(e.id);
   for(const e of [...world.entities,...world.relations]){
    if(!keep.has(e.id)&&!keep.has(e.sourceId)&&!keep.has(e.targetId))continue;
    if(JSON.stringify(retained.get(e.id))!==JSON.stringify(e))throw Error('Plan would change a protected record.');
   }
  }
  const m=after.entities>NW_LIMITS.entities?nwPhysicalEditMeter(12000000):nwCreateStructureMeter(),encode=()=>nwEncodeNativeDocument(doc,m);
  const bytes=indexed?nwTownAdmission(m,encode):encode(),host=nwCreateEditorHost();
  host.open(bytes);
  if(checkEditor)checkEditor(host);
  const view=host.view(),counts={bands:0,waters:0,buildings:0,auxiliary:0,roads:0,parcels:0};
  for(const e of view.document.project.world.entities){
   if(e.kind==='terrainBand')counts.bands++;
   if(e.kind==='waterBody')counts.waters++;
   if(e.kind==='road')counts.roads++;
   if(e.kind==='parcel')counts.parcels++;
   if(e.kind==='building'){counts.buildings++;if(e.payload.functionalClass==='decorative')counts.auxiliary++;}
  }
  const planning=Object.freeze({...intent,after,counts:Object.freeze(counts)});
  nwSurveyViews.set(planning,view);
  if(existing)nwPlanSources.set(planning,source);
  return {bytes,view,planning};
 }
 return Object.freeze({intent,ground,settle,admit});
}

// Keep editor identity outside all serializable data. A reopened document
// may share the same numeric revision with a different editor.
const nwSurveyViews=new WeakMap();
export function nwSurveyDraft(plan,width,height,size,m){
 const view=nwSurveyViews.get(plan);
 if(!view||plan.mode!=='landscape')throw Error('Generate terrain before surveying.');
 return nwSurveyExtent(view.document.project,width,height,size,m);
}
const nwPlanSources=new WeakMap();
export function nwCurrentPlan(plan,view){
 return !!view&&nwPlanSources.get(plan)===view;
}

export function nwPlanningPanel(side,make,id){
 const box=make(side,'details',id),label=make(box,'summary'),body=make(box,'div',null,null,'hint');
 box.hidden=true;
 const survey=make(side,'details',id+'-survey');
 make(survey,'summary',null,'Survey land');
 const report=make(survey,'div',null,null,'hint');
 survey.hidden=true;
 return plan=>{
  survey.hidden=!plan;survey.open=false;report.replaceChildren();
  survey.ontoggle=()=>{
   if(!survey.open||!plan||report.childElementCount)return;
   const view=nwSurveyViews.get(plan);
   const load=point=>nwSurveySuitability(view.document.project,nwSurveyWindow(view.plan.bounds,point,point?10:null));
   load.detail=true;
   try{nwShowSurvey(report,make,id,load);}
   catch{report.replaceChildren();make(report,'p',null,'Survey unavailable for this preview.');}
  };
  box.hidden=!plan;body.replaceChildren();
  if(!plan)return;
  const {mode,before,after,seeds,locked,counts:c,requested:q}=plan;
  const tight=after.freeEntities<NW_LIMITS.entities*.05||after.freeRelations<NW_LIMITS.relations*.05;
  label.textContent=(tight?'Low capacity':'Map capacity')+' · '+after.freeEntities+' entities left';
  const line=s=>make(body,'p',null,s);
  line(({flat:'Flat town',world:'Town and landscape',landscape:'New landscape',existing:'Open map · revision '+plan.revision})[mode]+' · '+c.bands+' terrain bands · '+c.waters+' water bodies');
  if(c.parcels)line('Base capacity · '+NW_LIMITS.entities+' entities · '+NW_LIMITS.relations+' relationships, plus survey space for '+c.parcels+' lots.');
  line(after.entities+' / '+(after.entities+after.freeEntities)+' entities · '+after.relations+' / '+(after.relations+after.freeRelations)+' relationships');
  line(after.freeEntities+' entities and '+after.freeRelations+' relationships remain. These counts do not guarantee usable land or editing capacity.');
  const slots=Math.min(Math.floor(after.freeEntities/3),Math.floor(after.freeRelations/4));
  line('At most '+slots+' more simple terrace properties by record count alone, before new roads, districts or wings.');
  if(mode==='existing'){
   line('Before planning · '+before.entities+' entities · '+before.relations+' relationships');
   line(plan.reservedRegions.length+' reserved regions on the original map · '+plan.protectedIds.length+' records covered by locks or denials');
  }
  if(q.mainBuildings)line('Requested · '+q.mainBuildings+' main buildings');
  if(q.squares)line('Requested · '+q.squares+' planning squares · '+q.properties+' properties including '+q.estates+' estates');
  line('Whole map · '+c.buildings+' buildings including '+c.auxiliary+' decorative · '+c.parcels+' parcels · '+c.roads+' roads');
  const entries=mode==='world'?{land:seeds.terrain,...seeds.sections}:mode==='flat'?seeds.sections:{terrain:seeds.terrain,water:seeds.water,civilization:seeds.civilization};
  const active=Object.entries(entries).filter(([,seed])=>seed!==null);
  if(active.length)line('Seeds · '+active.map(([k,v])=>k+' '+v+(locked.includes(k)?' (locked)':'')).join(' · '));
 };
}

export const nwAutomaticTown=town=>town==='auto'||town==='living';
