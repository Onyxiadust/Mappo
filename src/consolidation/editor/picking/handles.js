// picking · handles · nwMountPreview
import {
  camera, inspectorRoots, moveSelection, permissionReason, pivotFields, selectedIds, vertexBase,
  vertexGuide,
} from "mappo:context";
import {
  nwBoundaryHandleLayout, nwExteriorGripLayout, nwVertexGuide,
} from "mappo:native";

export const gripLookups=new WeakMap();

export function handlePlan(plan,id){
  let index=gripLookups.get(plan);
  if(!index){
   index=new Map();
   for(const key of ['areas','roads','junctions','paths'])for(const row of plan[key]){
    const item=index.get(row.id)??{areas:[],roads:[],junctions:[],paths:[]};
    item[key].push(row);index.set(row.id,item);
   }
   gripLookups.set(plan,index);
  }
  return index.get(id)??plan;
 }

export function areaHandles(view,width,height,plan=view.plan,pivotOverride,visibleAngleDelta=0){
  const fields=pivotFields(),pivot=pivotOverride??fields?.pivot??null,pose=selectedIds.length===1&&inspectorRoots[0]?.kind==='building'?inspectorRoots[0].geometry.transform.rotation+visibleAngleDelta:0;
  if(!selectedIds.length||fields===null)return null;
  const ids=moveSelection();
  const handles=plan===view.plan&&ids.length===1?handlePlan(plan,ids[0]):plan;
  const layout=nwBoundaryHandleLayout(handles,ids,camera,width,height,pivot,pose);
  if(!layout)return null;
  // Respect root permissions in the affordances; the transaction still
  // independently checks all dependent records and exact effects.
  const denied={move:!!permissionReason('translate'),rotate:!!permissionReason('rotate'),scale:!!permissionReason('reshape')};
  const guide=selectedIds.length!==1?null:
   plan===view.plan&&vertexBase===view&&vertexGuide?.id===selectedIds[0]?vertexGuide:nwVertexGuide(plan,selectedIds[0]);
  const courtyard=selectedIds.length===1&&inspectorRoots[0]?.kind==='building'&&inspectorRoots[0].geometry.polygons.some(p=>p.holes.length>0);
  return nwExteriorGripLayout(layout,guide,camera,width,height,courtyard||guide?.kind==='terrainBand',denied);
 }
