"""Apply RV5-07 to the original single-file editor."""
import hashlib
from pathlib import Path
import card
here=Path(__file__).resolve().parent
root=here.parent
src=(root/'MappoStudio-RV5-06.html').read_text()
assert hashlib.sha256(src.encode()).hexdigest()=='78bde32d9faceaefd92cdeb98b9bb5d76e08c2d253f64601ccea53331f64f74f'
def swap(old,new):
 global src
 if src.count(old)!=1:raise ValueError((old[:115],src.count(old)))
 src=src.replace(old,new)
def section(a,b):
 n=src.index(a)
 return src[n:src.index(b,n+len(a))]
src=card.apply(src)
# The UI never writes into the authoritative model. Only its immutable
# accepted view can own a shared lookup. Keep the validator path separate.
swap('function nwCreateAuthority(w,m=nwCreateStructureMeter()){\n const index=nwAuthIndex(w,m);',"""function nwCreateAuthority(w,m=nwCreateStructureMeter()){
 return nwAuthorityFromIndex(nwAuthIndex(w,m),m);
}
function nwAuthorityFromIndex(index,m){""")
swap(' function adminExisting(view=host.view()){return new Set(view.document.project.world.entities.map(e=>e.id));}',""" // RV5-07. Build a single lookup per accepted editor view. A draft,
 // undo, load or edit always has a distinct view. Decisions and command
 // eligibility are resolved anew against the current actor and selection.
 const selectionLookups=new WeakMap();
 function lookupForView(view){
  let row=selectionLookups.get(view);
  if(!row){
   const world=view.document.project.world,byId=new Map(),links=new Map();
   for(const e of world.entities)byId.set(e.id,e);
   function link(id,r){
    let list=links.get(id);if(!list)links.set(id,list=[]);
    list.push(r);
   }
   for(const r of world.relations){
    link(r.sourceId,r);
    if(r.targetId!==r.sourceId)link(r.targetId,r);
   }
   row={world,byId,links};selectionLookups.set(view,row);
  }
  return row;
 }
 function editorAuthority(view,m=nwCreateStructureMeter()){
  const lookup=lookupForView(view),w=lookup.world;
  if(!lookup.authority)lookup.authority=nwAuthIndex(w,m);
  else{
   // Charge the same lookup cost, and never retain a prior query's meter.
   const n=w.entities.length+w.relations.length+w.policies.rules.length+w.policies.locks.length;
   if(n)m.spend(n);
  }
  return nwAuthorityFromIndex(lookup.authority,m);
 }
 function editorInspection(view,id){
  const {world,byId,links}=lookupForView(view),entity=byId.get(id);
  if(!entity)return null;
  return nwInspectEntity({world:{entities:[entity],relations:links.get(id)||[],policies:world.policies}},id);
 }
 function adminExisting(view=host.view()){return lookupForView(view).byId;}""")
swap('commandAuthority=nwCreateAuthority(view.document.project.world);','commandAuthority=editorAuthority(view);')
swap("try{const d=host.eligibility({targetId,actor:el('nw-policy-actor').value,action:el('nw-policy-action').value});","try{const d=editorAuthority(host.view(),nwCreateStructureMeter(2000000)).resolve({targetId,actor:el('nw-policy-actor').value,action:el('nw-policy-action').value});")
swap('const view=host.view(),entities=view?.document.project.world.entities||[],byId=new Map(entities.map(e=>[e.id,e]));','const view=host.view(),byId=view?lookupForView(view).byId:new Map();')
swap('info=id?nwInspectEntity(view.document.project,id):null;', 'info=id?editorInspection(view,id):null;')
swap('  adminReveal(selectedIds,view);','  if(hiddenLayers.size&&selectedIds.length)adminReveal(selectedIds,view);')
swap('pickView=view;pickIds=new Set(view.document.project.world.entities.map(e=>e.id));','pickView=view;pickIds=lookupForView(view).byId;')
swap('  const guide=selectedIds.length===1?nwVertexGuide(plan,selectedIds[0]):null;',"""  const guide=selectedIds.length!==1?null:
   plan===view.plan&&vertexBase===view&&vertexGuide?.id===selectedIds[0]?vertexGuide:nwVertexGuide(plan,selectedIds[0]);""")
# Use just the records in this selection for screen-space handles. Geometry
# and hit tests are unchanged. Do not truncate a multi-section road.
swap('  const layout=fields===null?null:nwBoundaryHandleLayout(plan,moveSelection(),camera,width,height,pivot,pose);',"""  if(!selectedIds.length||fields===null)return null;
  const ids=moveSelection();
  const handles=plan===view.plan&&ids.length===1?handlePlan(plan,ids[0]):plan;
  const layout=nwBoundaryHandleLayout(handles,ids,camera,width,height,pivot,pose);""")
swap(' function areaHandles(view,width,height,plan=view.plan,pivotOverride,visibleAngleDelta=0){',""" const gripLookups=new WeakMap();
 function handlePlan(plan,id){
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
 function areaHandles(view,width,height,plan=view.plan,pivotOverride,visibleAngleDelta=0){""")
# Leave the details getter and all edit actions intact. The access buttons
# need the same live disabled state when revealed between paint calls.
swap(' function showDetails(info){',""" const factsDisclosure=el('nw-details').closest('details');
 let pendingFacts=null;
 function revealDetails(){
  if(!factsDisclosure.open||!pendingFacts)return;
  const row=pendingFacts;pendingFacts=null;
  if(row.info!==inspectorInfo||row.view!==host.view())return;
  showDetails(row.info);
  const busy=!!review||!!gesture||!!roadDraft||!!landDraft||!!insertionDraft||!!stampDraft;
  for(const b of el('nw-details').querySelectorAll('[data-nw-access-service]'))b.disabled=busy;
 }
 factsDisclosure.addEventListener('toggle',revealDetails);
 function detailsForSelection(info,view){
  pendingFacts=null;
  if(!info||workbench.fullControls||factsDisclosure.open||doc.body.classList.contains('nw-show-all')){
   showDetails(info);return;
  }
  el('nw-details').replaceChildren();
  pendingFacts={info,view};
 }
 function showDetails(info){""")
swap('  showDetails(info);syncCompactBridge(info);','  detailsForSelection(info,view);syncCompactBridge(info);')
swap("function clearReview(){placement.clear();roadSizing=null;cardDraft=null;imagery?.cancelDrawing();collection?.cancelPlacement();", "function clearReview(){placement.clear();roadSizing=null;cardDraft=null;if(imagery?.drawing)imagery.cancelDrawing();if(collection?.placing)collection.cancelPlacement();")
swap("  for(const id of ['nw-entity','nw-kind','nw-clear','nw-select-all','nw-select-invert'])el(id).disabled=mode!=='off';","""  for(const id of ['nw-entity','nw-kind','nw-clear','nw-select-all','nw-select-invert']){
   const field=el(id);if(field.disabled!==(mode!=='off'))field.disabled=mode!=='off';
  }""")
swap(" let positioned=null,ghostPointer=null;let armed=null,", " let previousAssets=null,assetUses=null;\n let positioned=null,ghostPointer=null;let armed=null,")
swap("  const usage=new Map();for(const e of entities)if(e.payload.assetDefinitionId)usage.set(e.payload.assetDefinitionId,(usage.get(e.payload.assetDefinitionId)??0)+1);","""  if(entities!==previousAssets){
   previousAssets=entities;assetUses=new Map();
   for(const e of entities)if(e.payload.assetDefinitionId)assetUses.set(e.payload.assetDefinitionId,(assetUses.get(e.payload.assetDefinitionId)??0)+1);
  }
  const usage=assetUses;""")
# Populate the selection mask from the matching accepted record only.
start=src.index(' function selectionMask(mask){')
end=src.index('\n }',start)
mask=src[start:end]
swap(mask,mask.replace('const plan=view.plan,xy=', 'const plan=ids.size===1?handlePlan(view.plan,selectedIds[0]):view.plan,xy=').replace('const entities=view.document.project.world.entities;','const entities=inspectorRoots;').replace('lookup??=new Map(entities.map(item=>[item.id,item]));','lookup??=lookupForView(view).byId;'))
(root/'MappoStudio-RV5-07.html').write_text(src)
