// cards · actions · nwMountPreview
import {decorPurpose} from "../../decorations/placement/context.js";
import {
  appearanceEditor, blocked, camera, canDuplicate, cardDraft, commitReview, displayLighting, displayUI,
  editorCommands, el, exitVertexMode, gesture, host, inspectorInfo, lookupForView, preparingPick, previewEditorRequest,
  paint, queuePaint, reportError, review, roadSections, selectedId, selectedIds, smartSnap, startDuplicate,
  toggleVertexMode, vertexMode, withCharacterSetting, withRoofSetting,
} from "mappo:context";
import {
  mountainCanvas, mountainFor,
} from "../../elevation/render/terrace-style.js";
import {
  nwAppearanceRoof, nwCanvasContext, nwCharacterCapture, nwCharacterCount, nwEmptyCanvas, nwGetDiagnostic,
  nwMatchingPlan, nwRoofMaterialHex, nwSurveySelection,
} from "mappo:native";
import {
  nwPlacementReason,
} from "../../elevation/editing/placement.js";
import {
  nwValidateCanvas,
} from "../../landscape/persistence/canvas.js";
import {
  r17Default, r17Names, r17Overrides, r17WithFinish,
} from "../../landscape/roads/finishes.js";
import {
  r17Survey,
} from "../../landscape/roads/survey.js";

export const selectionCard={preparingPick:()=>preparingPick,
  sameLabelScenery(before,after,id){
   const old=lookupForView(before).byId.get(id),next=lookupForView(after).byId.get(id);
   if(old?.kind!=='building'||next?.kind!=='building')return false;
   if(old.payload.tags&&JSON.stringify(old.payload.tags)===JSON.stringify(next.payload.tags))return true;
   const a=old.payload.label??'',b=next.payload.label??'';
   // Numbering never changes a word boundary or a keyword. Farms,
   // estates, temples, forts and workshops also inspect the specific name.
   if(a.replace(/[0-9]+/g,'0')===b.replace(/[0-9]+/g,'0'))return true;
   const role=decorPurpose(a);
   if(role!==decorPurpose(b)||['workshop','castle','temple','farm','manor','palace'].includes(role)||
      decorPurpose(a,'landmark')!==decorPurpose(b,'landmark'))return false;
   const left=decorPurpose(a,'household'),right=decorPurpose(b,'household');
   return left.trade===right.trade&&left.civic===right.civic;
  },
  placementPose:()=>[host.view(),selectedIds,camera?.x,camera?.y,camera?.zoom],
  duplicateTerrain:id=>{
  if(vertexMode()!=='off')exitVertexMode();
  if(canDuplicate())startDuplicate(id);else blocked();
 },mountain:id=>mountainFor(host.view(),id),
  checkedPreset(id,settings){
   const view=host.view(),candidate=nwEmptyCanvas();
   candidate.objects.push({targetId:id,settings:{character:nwCharacterCapture(settings)}});
   return nwValidateCanvas(candidate,view.document.project).state.objects[0].settings.character;
  },
  character(id){return host.view().document.canvas?.objects.find(r=>r.targetId===id)?.settings.character??{};},
  roofHint(){
   const view=host.view();
   const plan=nwMatchingPlan(view.plan,view.document.project,view.document.artwork,view.document.matching);
   if(plan.areas.find(a=>a.id===selectedId)?.imagery)return 'Custom artwork covers this roof. Roof settings are saved underneath it.';
   if(el('nw-display-mode').value==='physical'||!el('nw-roof-detail').checked)return 'Use a detailed map view to see roof changes.';
   if(el('nw-preview-architecture').checked)return 'Turn off the temporary roof preview to see saved roof settings.';
   const light={...displayLighting(),...displayUI?.lighting};
   if(!light.roofShadows||light.lightIntensity===0)return 'Enable building shadows and lighting to see visual height.';
   return '';
  },
  smartSnap:()=>smartSnap,setSmartSnap:value=>{smartSnap=value;},
  roadFinish(id){
   const view=host.view(),{canvas,project,palette}=view.document;
   const r=view.plan.roads.find(r=>r.id===id);
   if(!r||r.incline==='footRamp'||r.footpath)return null;
   const value=r17Overrides(canvas)?.get(id)??r17Default;
   const q=r17Survey(view.plan,project).survey(r);
   const custom=!!(canvas?.objects.find(o=>o.targetId===id)?.settings.surfaces?.road||canvas?.defaults?.surfaces?.road||
    palette?.objects?.find(o=>o.targetId===id)?.bindings?.some(b=>b.slot==='road.surface')||palette?.city?.some(b=>b.slot==='road.surface'));
   const display=custom?'Custom material':q.all?r17Names[q.urban]:q.spans.length&&q.rural!==q.urban?r17Names[q.rural]+' → '+r17Names[q.urban]:r17Names[q.rural];
   return {...value,display,custom};
  },
  roofSettings(){
   const {canvas,project,palette}=host.view().document;
   const context=nwCanvasContext(canvas,project,palette);
   const roof=context?nwAppearanceRoof(context,selectedId):{};
   const material=roof.material??'auto';
   return {material,profile:roof.profile??'auto',color:roof.color?.slice(0,7)??nwRoofMaterialHex(project.world.id,selectedId,material),
    custom:!!context?.objects.get(selectedId)?.roof?.color,
    height:roof.visualHeightMetres??(canvas?3:Number(el('nw-roof-height').value))};
  },
  describe:id=>editorCommands.describe(id),run:id=>editorCommands.run(id),vertices:toggleVertexMode,
  summary(){
   const plan=host.view().plan,stats=nwSurveySelection(plan,selectedIds);
   if(selectedIds.length!==1)return stats;
   const a=plan.areas.find(row=>row.id===selectedId);
   if(a)stats.level=a.heightMm/1000;
   if(['settlement','region'].includes(inspectorInfo?.kind))stats.buildings=nwCharacterCount(host.view().document.project,selectedId);
   if(inspectorInfo?.kind==='junction')stats.roads=host.view().document.project.world.entities.filter(
    e=>e.kind==='road'&&(e.payload.startId===selectedId||e.payload.endId===selectedId)).length;
   return stats;
  },
  preview(request){
   if(review||gesture||!selectedId)return;
   if(request.operation==='building-height')return;
   const view=host.view();
   if(request.targetId&&request.targetId!==selectedId)return;
   const character=request.operation==='character-setting'?withCharacterSetting(view,selectedId,request.key,request.value):null;
   const mountain=request.operation==='mountain-setting'?{root:mountainFor(view,selectedId).root,value:request.value}:null;
   const finish=request.operation==='road-finish'?{ids:new Set(roadSections()),value:request.value}:null;
   cardDraft={view,id:selectedId,request,character,mountain,finish};queuePaint();
  },
  cancel(){if(cardDraft){cardDraft=null;queuePaint();}},
  apply(request){
   const target=request.targetId??request.targetIds?.[0],view=host.view();
   this.cancel();
   if(review||gesture||!target||selectedId!==target)return 'Finish the current edit first.';
   try{
    if(request.operation==='road-finish'){
     if(appearanceEditor?.draftActive)return 'Finish editing the saved appearance first.';
     const ids=new Set(roadSections()),prior=r17Overrides(view.document.canvas),value=request.value;
     if([...ids].every(id=>{
      const old=prior?.get(id)??r17Default;
      return old.surface===value.surface&&old.weathering===value.weathering;
     }))return;
     const canvas=r17WithFinish(view.document.canvas,ids,value);
     previewEditorRequest({operation:'canvas-appearance-edit',expectedRevision:view.revision,text:JSON.stringify(canvas)});
     if(!review)return el('nw-feedback')?.textContent||'Try another surface.';
     const scopes=review.appearance?.changedScopes;
     if(!scopes?.length||!scopes.every(k=>k.startsWith('object:')&&ids.has(k.slice(7)))||review.effects.length||
       review.intent.operation!=='canvas-appearance-edit'||!host.isReviewCurrent(review))return 'Check the changes below.';
     commitReview([]);
     return host.view()===view?'The road could not be updated.':undefined;
    }
    if(request.operation==='mountain-setting'||request.operation==='roof-setting'||request.operation==='character-setting'){
     const mountain=request.operation==='mountain-setting',owner=mountain?mountainFor(view,target)?.root:target;
     if(appearanceEditor?.draftActive)return 'Finish editing the saved appearance first.';
     const canvas=mountain?mountainCanvas(view,target,request.value):request.operation==='character-setting'?withCharacterSetting(view,target,request.key,request.value):withRoofSetting(view,target,request.key,request.value);
     const text=JSON.stringify(canvas),roof=request.operation==='roof-setting';
     // A card action owns just this synchronous preview, never a public
     // review or an appearance change affecting additional scopes.
     if(roof)this.pendingRoof={view,target,text};
     try{previewEditorRequest({operation:'canvas-appearance-edit',expectedRevision:view.revision,text});}
     finally{if(roof)this.pendingRoof=null;}
     const scopes=review?.appearance?.changedScopes;
     if(!review)return el('nw-feedback')?.textContent||'Try a different setting.';
     if(review.intent.operation!=='canvas-appearance-edit'||scopes?.length!==1||scopes[0]!=='object:'+owner||
        review.effects.length||!host.isReviewCurrent(review))return 'Check the changes below, then apply or cancel.';
     if(roof)commitReview.roof=review;
     try{commitReview([]);}finally{if(roof)commitReview.roof=null;}
     if(host.view()===view)return el('nw-feedback')?.textContent||'Try a different setting.';
     return;
    }
    // A card rename reviews and applies synchronously. Defer only its
    // transient paint. Leave standalone API previews visible immediately.
    const rename=request.operation==='building-label';
    const safe=r=>!r.rerouted&&r.intent.operation===request.operation&&r.effects.length===1&&r.effects[0].id===target&&
     !r.connectivity?.authorizedLossIds?.length&&!r.policyTransfers?.length&&!r.allowClearance&&
     !r.intent.allowAccessLoss&&!r.intent.allowReconstruction&&!r.intent.allowClearance;
    // An elevation step with a single safe effect is committed by this
    // same call. Multi-effect reviews still draw before returning.
    const direct=request.operation==='terrain-height'||request.operation==='terrain-slope'||request.operation==='bridge-customize';
    if(rename)this.pendingLabel=target;
    try{previewEditorRequest(request,undefined,direct?safe:null);}
    finally{if(rename)this.pendingLabel=null;}
    if(!review)return el('nw-feedback')?.textContent||'Try a different setting.';
    if(!safe(review)||!host.isReviewCurrent(review)){
     if(rename)paint();
     return 'Check the changes below, then apply or cancel.';
    }
    commitReview([target],false,rename);
    if(host.view()===view)return el('nw-feedback')?.textContent||'Try a different setting.';
   }catch(error){reportError(error);return nwPlacementReason(error.message,nwGetDiagnostic(error)?.code);}
  }
 };
