// selection · select · nwMountPreview
import {
  adminAllowed, dimensions, editorPreferences, el, host, inspect, inspectSelection, inspectorInfo,
  layerPlan, overlapChoice, paint, queueHover, review, selectedId, selectedIds, selectionHits,
  status, vertexMode, workbench,
} from "mappo:context";
import {
  automaticJunction,
} from "../../elevation/roads/automatic-landings.js";
import {
  nwBoxNativeCandidates, nwNextOverlap, nwPreferenceLabel, nwScreenToWorld, nwSelectionIds,
} from "mappo:native";
import {
  roadRun,
} from "../../elevation/roads/width.js";

export let preparingPick=false;

export function preparePick(select){
  const was=preparingPick;preparingPick=true;
  try{select();}finally{preparingPick=was;}
 }

export function selectAt(point,cycle=false,toggle=false){
  if(vertexMode()!=='off')return;
  const hits=selectionHits(point);
  if((cycle||toggle)&&!hits.length)return;

  let id=cycle?nwNextOverlap(hits,selectedIds):hits[0]?.id||null;
  if(!cycle&&!toggle&&hits[0]?.kind==='junction'&&el('nw-kind').value==='auto'){
   const project=host.view().document.project,landing=project.world.entities.find(e=>e.id===id);
   if(automaticJunction(landing)){
    const pair=project.world.entities.filter(e=>e.kind==='road'&&[e.payload.startId,e.payload.endId].includes(id));
    if(pair.length===2&&roadRun(project,pair[0].id).includes(pair[1].id))
     id=hits.find(h=>pair.some(r=>r.id===h.id))?.id??id;
   }
  }
  preparePick(()=>{
   if(toggle)inspectSelection(nwSelectionIds(selectedIds,[id],'toggle'));
   else if(id!==selectedId||selectedIds.length>1||!review&&!cycle)inspect(id);
  });
  if(cycle&&!toggle)overlapChoice=point;
  if(!review&&!toggle&&inspectorInfo?.kind==='settlement')status('Settlement boundary · '+nwPreferenceLabel(editorPreferences.keys.vertices)+' edits vertices · Ownership stays unchanged');
  workbench.pick(point);queueHover(point);
 }

export function selectBox(g){
  if(vertexMode()!=='off')return;
  const {width,height}=dimensions(),a=nwScreenToWorld(g.start,g.camera,width,height),b=nwScreenToWorld(g.end,g.camera,width,height);
  const ids=new Set(g.base.document.project.world.entities.map(e=>e.id));
  const allowed=adminAllowed(g.base,g.kind),hits=nwBoxNativeCandidates(layerPlan(review?.plan||g.base.plan),a,b,g.kind).filter(h=>ids.has(h.id)&&allowed.has(h.id));
  if(hits.length){preparePick(()=>inspectSelection(nwSelectionIds(selectedIds,hits.map(h=>h.id),'add')));workbench.pick(g.end);}
  else paint();
 }
