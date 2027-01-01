// navigation · release · nwMountPreview
import {
  beginVertexMode, boundaryRequest, camera, canvas, chooseVertex, clearReview, commitRoutineGesture,
  ctx, dimensions, dropGesture, edgePlus, el, exitVertexMode, finishGroundBrush, finishInsertion,
  finishStamp, frontageGuide, gesture, host, insertionDraft, insertionPoint, inspect, inspectorInfo,
  landDrawClick, lastPick, local, mapFrames, moveKey, navigatorUI, paint, pickWeldDestination,
  positionStamp, preview, previewEditorRequest, previewRotation, previewScale, previewVertexControl,
  reportError, restoreRejectedBuilding, review, reviewSelectedFrontage, roadDrawClick, roadSections,
  sampleGesture, sampleInsertionRectangle, selectAt, selectBox, selectedId, selectedIds, selectionHits,
  stampDraft, status, surveyClick, syncPivot, transformRequest, vertexGuide, vertexMode, warn,
  win, workbench,
} from "mappo:context";
import {
  nwCameraCosts,
} from "../camera/stills.js";
import {
  nwEditorRoutineVertexGesture,
} from "../../elevation/editor/terrain-gestures.js";
import {
  nwPickFrontageEdge, nwVertexInsertionHit,
} from "mappo:native";

canvas.addEventListener('pointerup',e=>{
  if(!gesture||gesture.id!==e.pointerId)return;
  sampleGesture(e);
  if(!gesture)return;
  const g=dropGesture(false);
  if(g.paintBrush){finishGroundBrush();return;}
  if(g.stampDraw){
   if(g.base===host.view()&&stampDraft){
    if(stampDraft.grab&&!g.moved){clearReview();selectAt(local(e));paint();return;}
    positionStamp(local(e),e.altKey);finishStamp();
   }else paint();
   return;
  }
  if(g.insertDraw){
   if(g.base===host.view()&&insertionDraft){
    if(g.rectangleAnchor){if(g.moved){sampleInsertionRectangle(g.rectangleAnchor,insertionPoint(local(e)));finishInsertion();}else paint();}
    else finishInsertion(local(e));
   }else paint();return;
  }
  if(g.landDraw){if(!g.moved&&!g.panOnly&&g.base===host.view())landDrawClick(local(e));else paint();return;}
  if(g.roadDraw){if(!g.moved&&g.base===host.view())roadDrawClick(local(e));else paint();return;}
  // A plain click may land on a previous selection's oversized handles.
  // Keep actual drags, active reviews and vertex editing on their own paths.
  if(!g.moved&&!review&&!moveKey&&(g.edit||g.boundary||g.pivotDrag)&&g.base===host.view()&&
     workbench.active()==='select'&&vertexMode()==='off'&&!e.altKey&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey){
   try{
    const hit=selectionHits(local(e))[0];
    if(hit&&selectedIds.includes(hit.id))workbench.pick(local(e));
    if(hit&&!selectedIds.includes(hit.id)&&['building','settlement'].includes(hit.kind)){selectAt(local(e));return;}
   }catch(error){reportError(error);paint();return;}
  }
  if(g.pivotDrag){
   if(g.moved&&g.sample&&g.base===host.view()&&g.target===selectedIds){syncPivot(g.sample);status('Custom pivot set · double-click pivot to reset');}
   else syncPivot(g.priorPivot?.pivot);
   paint();return;
  }
  if(g.weld){if(!g.moved&&!g.panOnly&&g.base===host.view())pickWeldDestination(local(e));paint();return;}
  if(g.survey){if(!g.moved&&!g.panOnly&&g.base===host.view())surveyClick(local(e));paint();return;}
  if(g.vertexPan){
   if(!g.moved&&!review&&g.base===host.view()&&g.target===selectedIds&&g.mode===vertexMode()){
    if((g.plus||g.mode==='insert')&&g.hitKey){
     const {width,height}=dimensions(),hit=nwVertexInsertionHit(vertexGuide,local(e),g.camera,width,height);
     if(!hit||hit.edge.key!==g.hitKey||g.plus&&!edgePlus(local(e))){warn('Click inside an unambiguous edge, away from its endpoints');paint();return;}
     chooseVertex(g.hitKey);el('nw-vertex-fraction').value=String(hit.fraction);previewVertexControl('insert',0,0,g.plus);return;
    }
    if(g.hitKey&&g.mode==='edges'&&!vertexGuide.area){chooseVertex(g.hitKey);status('Use point mode to reshape paths');}
    else if(!g.hitKey){
     // A plain click on a different accepted object exits vertex mode.
     // Resolve only after release so panning and control hits take priority.
     // Empty space, modifier gestures and pending reviews never switch.
     if(g.allowObjectSwitch&&!e.shiftKey&&!e.ctrlKey&&!e.metaKey&&!e.altKey){
      try{
       const id=selectionHits(local(e))[0]?.id;
       if(id&&id!==selectedId){
        const section=inspectorInfo?.kind==='road'&&roadSections().includes(id);
        exitVertexMode();inspect(id);workbench.pick(local(e));
        if(section)beginVertexMode();else status('Vertex mode exited · selected another object');
        return;
       }
       if(!id&&!workbench.fullControls&&workbench.active()==='select'){exitVertexMode();inspect(null);return;}
      }catch(error){reportError(error);paint();return;}
     }
     chooseVertex(null);
    }
   }
   paint();return;
  }
  if(g.vertex){
   if(g.moved&&g.base===host.view()&&g.target===selectedIds&&(g.dx||g.dy)){
    if(g.boundary){
     try{
      const b=g.boundary,q=boundaryRequest(g);
      previewEditorRequest(q,{session:g.base.session,revision:g.base.revision});
      if(review){
       el('nw-preview-label').textContent='REVIEW — '+(b.corner?'corner boundary expansion':'boundary expansion')+' · '+Math.hypot(g.dx,g.dy).toFixed(3)+' m';
       // Physical release grants consent only for the existing strict
       // root-only vertex family. Frontage, collateral edits, permissive
       // recovery and public API requests still require explicit Apply.
       if(b.entity.kind!=='settlement'&&el('nw-auto-commit-gesture').checked&&nwEditorRoutineVertexGesture(review,g.target,q)&&host.isReviewCurrent(review))el('nw-apply').click();
      }
     }catch(error){reportError(error);restoreRejectedBuilding(g);}
    }
    else previewVertexControl('move',g.dx,g.dy,true);
   }else{if(g.moved&&!review){el('nw-preview-label').textContent='Accepted city';}paint();}
   return;
  }
  if(g.transform){
    if(!g.moved){paint();return;}
    if(!g.sample||g.base!==host.view()||g.target!==selectedIds||
      (g.transform==='rotate'?g.sample.angleDegrees===0:g.grip?g.sample.factorX===1&&g.sample.factorY===1:g.sample.factor===1)){
     el(g.field).value=g.previousValue;clearReview();paint();return;
    }
    if(inspectorInfo?.kind==='terrainBand'){
     const {x:pivotX,y:pivotY}=g.descriptor.pivot;
     const {angleDegrees=0,factor=1,factorX=factor,factorY=factor}=g.sample;
     el(g.field).value=g.previousValue;
     try{
      previewEditorRequest({operation:'terrain-transform',targetId:selectedId,dx:0,dy:0,pivotX,pivotY,
       angleDegrees:angleDegrees||0,scaleX:factorX,scaleY:factorY});
      if(review)el('nw-preview-label').textContent='Check the new terrain outline · Apply or cancel';
     }catch(error){reportError(error);paint()}
     return;
    }
    if(g.transform==='rotate')previewRotation(transformRequest(g),g.allowClearance);
    else{
     previewScale(transformRequest(g));
     if(g.grip){syncPivot(g.priorPivot?.pivot);paint();}
    }
    commitRoutineGesture(g.target);restoreRejectedBuilding(g);
    return;
   }
   if(g.box){try{if(g.moved)selectBox(g);else selectAt(local(e),false,true);}catch(err){reportError(err);}paint();return;}
  if(g.edit){
   if(!g.moved){paint();return;}
   if(g.base===host.view()&&g.target===selectedIds&&g.weldHit){
    try{
     previewEditorRequest({operation:'junction-weld',sourceId:g.target[0],targetId:g.weldHit.targetId});
     el('nw-preview-label').textContent='REVIEW — junction weld · apply to connect';
    }catch(err){reportError(err);}
    return;
   }
   if(g.base===host.view()&&g.target===selectedIds&&(g.dx||g.dy)){
    let ok;
    preview.release=el('nw-auto-commit-gesture').checked?g.target:null;
    try{ok=preview()}finally{preview.release=null}
    if(ok)commitRoutineGesture(g.target);
    else if(g.prior){
     // A failed refinement must not visually reset a valid earlier review.
     // Re-review the old intent from the accepted world; never reuse stale
     // approval or promote the visual starting scene into accepted state.
     const reason=el('nw-status').textContent;
     el('nw-dx').value=String(g.prior.dx);el('nw-dy').value=String(g.prior.dy);
     if(preview())status(reason+' · Previous valid preview restored',true,'error','That change didn’t fit. Your previous preview is back.');
     else status(reason+' · Previous preview could not be restored',true,'error','The preview couldn’t be restored. Try the edit again.');
    }else restoreRejectedBuilding(g);
   }else{clearReview();paint();}
   return;
  }
  // The release can include a final pan delta. Let a following wheel
  // supersede its restore instead of blocking input with a full draw.
  if(g.moved)workbench.clearObject();
  if(g.moved)mapFrames.queue(el('nw-adaptive-navigation').checked&&el('nw-display-mode').value!=='physical',false,win.performance.now()+(nwCameraCosts.get(ctx)>50?140:40));
  if(!g.moved&&!g.panOnly){
   if(el('nw-frontage-pick').checked&&frontageGuide){
    const {width,height}=dimensions(),edge=nwPickFrontageEdge(frontageGuide,local(e),camera,width,height);
    if(edge)reviewSelectedFrontage(edge);else status('Choose an unambiguous exterior edge or use the indexed selector');
    return;
   }
   if(navigatorUI)lastPick={x:e.clientX,y:e.clientY,time:e.timeStamp};
   try{selectAt(local(e));}catch(err){reportError(err);}
  }
 });
