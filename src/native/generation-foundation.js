import {nwLedgerMeasure} from './engine/world-ledger.js';
import {nwSurveyExtent} from './topography.js';
// RU-02. One planning boundary for the existing solvers. Never persist
// planning metadata in an archive or change a legacy recipe on admission.
import {nwRouteHearts} from './kings-roads.js';
import {nwPlanningGround,nwPlanCapacity,nwPlanningBlocks} from './planning-ground.js';
import {nwCreateStructureMeter,nwPhysicalEditMeter,NW_LIMITS} from './engine/world-structure.js';
import {nwValidateRelationships} from './engine/world-relationships.js';
import {nwEncodeNativeDocument,nwTakeDraftInput} from './engine/world-archive.js';
import {nwCreateEditorHost} from './engine/preview-host.js';
import {nwTownAdmission,NW_TOWN_CONTROLS} from './engine/town-generator.js';
import {nwHighGround} from './high-ground.js';
import {nwTerraces} from './terraces.js';

// Only the dedicated Studio worker opts in. Keep one already-open draft
// for its first edit. A host has mutable review state, so consume it once,
// even on refusal. Undo and replaced drafts must match every archive byte.
let nwStudioAdmission=null;
export function nwEnableStudioReuse(){
 nwStudioAdmission={};
 return ()=>{nwStudioAdmission=null;};
}
export function nwOpenStudioDraft(bytes){
 const saved=nwStudioAdmission?.latest;
 if(saved){
  nwStudioAdmission.latest=null;
  if(bytes instanceof Uint8Array&&bytes.length===saved.bytes.length&&saved.bytes.every((v,i)=>v===bytes[i]))
   return saved.host;
 }
 const host=nwCreateEditorHost();
 host.open(bytes,{studioDraft:true});
 return host;
}

// The snapshot belongs to this exact array. A copied, edited, or
// transferred buffer falls back to the ordinary reader. Consumers treat
// every returned document as read-only, including fallback results.
const nwGenerationInputs=new WeakMap();
export function nwReadGenerationDocument(city){
 const bytes=city.bytes,entry=nwGenerationInputs.get(bytes);
 if(entry&&entry.copy.length===bytes.length){
  let i=0;
  while(i<bytes.length&&bytes[i]===entry.copy[i])i++;
  if(i===bytes.length){
   const trace=nwLedgerMeasure.generation;
   if(trace)trace.reads=(trace.reads??0)+1;
   return entry.doc;
  }
 }
 return JSON.parse(new TextDecoder().decode(bytes));
}

const nwIndexedLandscape=p=>[18,19,20,21,22,23,24,25,26,27,28,29].includes(p.formatVersion);
const nwAdmissionMeter=after=>after.entities>NW_LIMITS.entities?nwPhysicalEditMeter(12000000):nwCreateStructureMeter();
// Private draft checks never create a survey view or publish a reusable host.
export function nwCheckRegionalDraft(project,p){
 const m=nwAdmissionMeter(nwPlanCapacity(project.world));
 const validate=()=>nwValidateRelationships(project,m);
 return nwIndexedLandscape(p)?nwTownAdmission(m,validate):validate();
}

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
 const indexed=mode==='landscape'&&nwIndexedLandscape(p)||town&&(p.formatVersion>=3||requested.mainBuildings>40);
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
  const m=nwAdmissionMeter(after),encode=()=>nwEncodeNativeDocument(doc,m);
  const trace=nwLedgerMeasure.generation,start=trace&&performance.now();
  const row=trace&&(trace.candidates??=[]).length<32?{phase:trace.phase??0,entities:after.entities,relations:after.relations,probe:0,open:0,encode:0,accepted:0}:null;
  if(row){
   trace.candidates.push(row);
   // Count exact identities in the same slots. Never use these counts for admission.
   const prev=nwStudioAdmission?.roster,w=doc.project.world;
   if(prev){
    row.sameGeometry=w.entities.reduce((n,e,i)=>n+(e.geometry!=null&&e.geometry===prev.entities[i]?.geometry?1:0),0);
    row.sameRelations=w.relations.reduce((n,r,i)=>n+(r===prev.relations[i]?1:0),0);
   }
  }
  try{
   const bytes=indexed?nwTownAdmission(m,encode):encode();
   const opened=trace&&performance.now();
   if(trace){trace.admissions++;trace.encode+=opened-start;trace.encoded+=bytes.length;}
   if(row){row.encode=opened-start;row.bytes=bytes.length;}
   // Reuse only an untouched private view of precisely the same archive.
   // Probes always get a fresh mutable host. No editor open enters here.
   const prior=mode==='landscape'&&!checkEditor&&nwStudioAdmission?.latest;
   const reuse=prior&&prior.bytes.length===bytes.length&&bytes.every((v,i)=>v===prior.bytes[i]);
   const host=reuse?prior.host:nwCreateEditorHost();
   if(!reuse)host.open(bytes,{studioDraft:mode==='landscape'});
   const probed=trace&&performance.now();
   if(trace){trace.open+=probed-opened;trace[reuse?'hits':'misses']++;}
   if(row){row.open=probed-opened;row.reuse=reuse?1:0;}
   // Remember the original input before an edit probe can move a house.
   const input=nwStudioAdmission&&mode==='landscape'&&!reuse?nwTakeDraftInput(host.view()):null;
   const probeStart=trace&&performance.now();
   if(checkEditor)checkEditor(host);
   if(trace&&checkEditor){
    const elapsed=performance.now()-probeStart;
    trace.probe+=elapsed;if(row)row.probe=elapsed;
   }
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
   const save=nwStudioAdmission&&mode==='landscape'&&!checkEditor&&!reuse;
   const copy=input||save?bytes.slice():null;
   if(row&&input)nwStudioAdmission.roster=input.project.world;
   if(input)nwGenerationInputs.set(bytes,{doc:input,copy});
   if(save)nwStudioAdmission.latest={host,bytes:copy};
   if(existing)nwPlanSources.set(planning,source);
   if(row)row.accepted=1;
   return {bytes,view,planning};
  }catch(error){
   if(row)row.failure=error?.diagnostic?.code==='RESOURCE_EXHAUSTED'?1:error?.diagnostic?.code==='GEOMETRIC_CONFLICT'?2:3;
   throw error;
  }finally{
   if(row){row.work=m.snapshot().spent;row.total=performance.now()-start;}
  }
 }
 return Object.freeze({intent,ground,settle,admit});
}

// Keep editor identity outside all serializable data. A reopened document
// may share the same numeric revision with a different editor.
const nwSurveyViews=new WeakMap();
// Structured cloning does not carry the private survey view across realms.
// Reopen the archive only if this realm actually needs to survey it.
export function nwRestoreStudioSurvey(terrain){
 if(!nwSurveyViews.has(terrain.planning))nwSurveyViews.set(terrain.planning,()=>{
  const host=nwCreateEditorHost();
  host.open(terrain.bytes,{studioDraft:true});
  return host.view();
 });
 return terrain;
}
export function nwSurveyDraft(plan,width,height,size,m){
 let view=nwSurveyViews.get(plan);
 if(typeof view==='function'){view=view();nwSurveyViews.set(plan,view);}
 if(!view||plan.mode!=='landscape')throw Error('Generate terrain before surveying.');
 return nwSurveyExtent(view.document.project,width,height,size,m);
}
const nwPlanSources=new WeakMap();
export function nwCurrentPlan(plan,view){
 return !!view&&nwPlanSources.get(plan)===view;
}

export const nwAutomaticTown=town=>town==='auto'||town==='living';
