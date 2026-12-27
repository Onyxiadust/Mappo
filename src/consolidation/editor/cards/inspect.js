// cards · inspect · nwMountPreview
import {
  NW_LIMITS, nwSelectionIds,
} from "mappo:native";
import {
  adminReveal, adminSync, clearReview, commitReview, detailsForSelection, doc, editorInspection, el, groupClearance,
  groupMode, groupMovable, hiddenLayers, host, inspectorInfo, inspectorRoots, layers, lookupForView,
  overlapChoice, paint, permissionReason, previousUnified, refreshAuthority, selectedId, selectedIds, syncClearanceOption,
  syncClipboard, syncCompactBridge, syncFrontage, syncPivot, syncVertex, workbench,
} from "mappo:context";

export function inspectSelection(ids,priorSelection=selectedIds){
  overlapChoice=null;
  clearReview();
  const view=host.view(),byId=view?lookupForView(view).byId:new Map();
  selectedIds=nwSelectionIds([],ids).filter(id=>byId.has(id)&&!layers.locked.has(byId.get(id).kind)&&(!layers.solo||byId.get(id).kind===layers.solo));if(selectedIds.length!==priorSelection.length||selectedIds.some(id=>!priorSelection.includes(id))){el('nw-vertex-mode').value='off';syncPivot(null);}el('nw-survey-selection-result').textContent='';
  // Explicit selection (dropdown, recalled group or API) can reveal its
  // layers. Picking and bulk operations never select hidden geometry.
  if(hiddenLayers.size&&selectedIds.length)adminReveal(selectedIds,view);
  const group=selectedIds.length>1,id=selectedIds.length===1?selectedIds[0]:null,info=id?editorInspection(view,id):null;
  const roots=selectedIds.map(id=>byId.get(id));inspectorInfo=info;inspectorRoots=roots;
  // The card is transferring focus within the same building. Only its
  // details changed. Keep the remaining controls and their focus intact.
  if(commitReview.rename?.cardRename&&commitReview.rename.after===view&&
     info?.kind==='building'&&priorSelection.length===1&&priorSelection[0]===id){
   detailsForSelection(info,view);paint();return;
  }
  groupMovable=group&&roots.every(e=>['parcel','building','road','junction','region','settlement'].includes(e.kind));
  groupClearance=groupMovable&&roots.some(e=>['building','road','junction'].includes(e.kind));
  if(group&&!groupMode)previousUnified=el('nw-unified').checked;
  if(groupMode&&!group)el('nw-unified').checked=previousUnified;
  if(group||groupMode){el('nw-adaptive').checked=false;el('nw-reconstruct').checked=false;}
  groupMode=group;el('nw-unified').disabled=group&&!groupMovable;if(group)el('nw-unified').checked=true;
  selectedId=info?.id||null;
  const picker=el('nw-entity'),selection=selectedId||'';
  if(picker.selectedIndex<0||picker.value!==selection)picker.value=selection;
  el('nw-selection-count').textContent=String(selectedIds.length)+' selected';
  const counts=new Map();for(const id of selectedIds){const kind=byId.get(id).kind;counts.set(kind,(counts.get(kind)||0)+1);}
  el('nw-selection-summary').textContent=group?[...counts].map(([k,n])=>n+' '+k).join(' · ')+(groupMovable?' — group translation':' — unsupported group translation'):'';
  for(const field of ['nw-land-load','nw-land-preview','nw-road-create','nw-junction-create'])el(field).disabled=group;
  el('nw-selected-kind').textContent=group?'Multiple selection':info?info.kind:'No selection';
  el('nw-selected-id').textContent=info?.id||'';
  detailsForSelection(info,view);syncCompactBridge(info);if(group)el('nw-details').textContent='Multiple selection · select one object to inspect its individual properties.';
  el('nw-preview').disabled=group?!groupMovable:!info||!['parcel','building','road','junction','region','settlement','waterBody','terrainBand'].includes(info.kind);
  el('nw-rotate').disabled=!roots.length||roots.some(e=>!['parcel','building','road','junction','region','settlement','waterBody','bridgeSpan'].includes(e.kind))||roots.length===1&&roots[0].kind==='junction'||!!permissionReason('rotate');
  el('nw-rotation-clearance').checked=false;
   const areaOnly=roots.length>0&&roots.every(e=>['parcel','building'].includes(e.kind)),scalable=roots.length>0&&roots.every(e=>['parcel','building','region','settlement'].includes(e.kind));
   el('nw-formation-preview').disabled=!areaOnly||roots.length<2||roots.length>12;
   for(const id of ['nw-copy','nw-duplicate'])el(id).disabled=!scalable||roots.length>NW_LIMITS.entities;
   for(const id of ['nw-mirror-x','nw-mirror-y'])el(id).disabled=!areaOnly||roots.length>NW_LIMITS.entities;
   syncClipboard(view);
  el('nw-resize').disabled=!scalable||group;
   el('nw-group-scale').disabled=!scalable||!group;
   el('nw-spacing-scale').disabled=!areaOnly||!group;
   el('nw-scale-factor').disabled=!scalable;
   for(const id of ['nw-scale-space','nw-scale-x','nw-scale-y','nw-axis-scale'])el(id).disabled=!scalable;
   const localOption=el('nw-scale-space').querySelector('option[value=local]');localOption.disabled=info?.kind!=='building';if(localOption.disabled)el('nw-scale-space').value='world';
  el('nw-retire').disabled=group?!roots.every(e=>['parcel','building','road','junction'].includes(e.kind)):!info||!['parcel','building','region','settlement'].includes(info.kind);
  el('nw-road-retire').disabled=info?.kind!=='road';
  el('nw-road-split').disabled=info?.kind!=='road';el('nw-road-crossroads').disabled=info?.kind!=='road';
  el('nw-road-edit-width').disabled=info?.kind!=='road';el('nw-road-width-preview').disabled=info?.kind!=='road';
  el('nw-road-edit-width').value=info?.kind==='road'?String(info.payload.width):'';
  el('nw-road-interior').disabled=info?.kind!=='road';el('nw-road-reshape').disabled=info?.kind!=='road';
  el('nw-road-interior').value=info?.kind==='road'?info.geometry.interior.map(p=>p.x+', '+p.y).join('\n'):'';
  el('nw-junction-retire').disabled=info?.kind!=='junction';el('nw-road-merge').disabled=info?.kind!=='junction';
  syncClearanceOption(info?.kind);
  el('nw-access-repair').disabled=info?.kind!=='building'||info?.payload?.functionalClass!=='access-required';if(el('nw-access-repair').disabled)el('nw-access-repair').checked=false;
  const policyTarget=el('nw-policy-target'),options=[];
  if(info){for(const [id,label] of [[info.id,info.kind],...info.relations.map(r=>[r.id,r.kind])]){const o=doc.createElement('option');o.value=id;o.textContent=label+' · '+id.slice(id.lastIndexOf(':')+1);options.push(o);}}
  // A single-select can choose a new first option after each removal in
  // Firefox. Clear the outgoing selection once, then let the new entity
  // become the default before any permission checks read the control.
  policyTarget.selectedIndex=-1;
  policyTarget.replaceChildren(...options);el('nw-policy-rule').disabled=!info;el('nw-policy-lock').disabled=!info;refreshAuthority();
  if(workbench.active()==='road-shape'&&info?.kind!=='road'||workbench.active()==='vertices'&&!['parcel','building','accessPath','region','settlement'].includes(info?.kind))el('nw-vertex-mode').value='off';
  // paintScene synchronizes history, collections and imagery on this same call.
  syncFrontage(view);syncVertex(view);adminSync(view);paint();
 }
