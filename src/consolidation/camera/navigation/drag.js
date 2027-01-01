// navigation · drag · nwMountPreview
import {
  NW_LIMITS, NW_TRANSLATION_MAX, nwAngularSnap, nwBoundaryDisplacement, nwBuildingAlignment, nwBuildingAngle,
  nwLiveDisplacement, nwLiveSnapDisplacement, nwPanCamera, nwSampleAreaHandle, nwSampleAxisScale,
  nwSamplePivotDrag, nwWeldSnap,
} from "mappo:native";
import {
  camera, cancelGesture, clearDiagnostic, el, gesture, host, insertionDraft, insertionPoint, local,
  mapFrames, nudge, positionStamp, queuePaint, review, sampleGroundBrush, sampleInsertionRectangle,
  sampleSnap, selectedIds, stampDraft, syncPivot, vertexMoveReview,
} from "mappo:context";

export function sampleGesture(e){
  if(!gesture||gesture.id!==e.pointerId)return;
  if(gesture.base!==host.view()||(gesture.edit||gesture.pivotDrag||gesture.vertex)&&gesture.target!==selectedIds){cancelGesture();return;}
  if(gesture.paintBrush){sampleGroundBrush(e);return;}
  const p=local(e),dx=p.x-gesture.start.x,dy=p.y-gesture.start.y;
  gesture.pointer=p;
  if(gesture.targets){
   gesture.lastPointer={pointerId:e.pointerId,clientX:e.clientX,clientY:e.clientY};
   gesture.alignment=null;
  }
  if(!gesture.moved&&Math.hypot(dx,dy)<4)return;
  if(gesture.stampDraw){gesture.moved=true;if(stampDraft)positionStamp(p,e.altKey);queuePaint();return;}
  if(gesture.insertDraw){gesture.moved=true;if(insertionDraft){if(gesture.rectangleAnchor)sampleInsertionRectangle(gesture.rectangleAnchor,insertionPoint(p));else insertionDraft.point=insertionPoint(p);}queuePaint();return;}
  if(gesture.roadDraw){gesture.moved=true;return;}
  if(gesture.landDraw&&!gesture.panOnly){gesture.moved=true;return;}
  if(gesture.pivotDrag){
   gesture.moved=true;gesture.sample=nwSamplePivotDrag(gesture.pivot,gesture.start,p,gesture.camera.zoom,NW_LIMITS.coordinate);
   if(gesture.sample)syncPivot(gesture.sample);
   else syncPivot(gesture.priorPivot?.pivot);
   queuePaint();return;
  }
  if(gesture.vertex){
   if(!gesture.moved){clearDiagnostic();host.cancelMove();review=null;vertexMoveReview=null;nudge=null;el('nw-apply').disabled=true;el('nw-effects').textContent='';}
   gesture.moved=true;const raw=nwLiveDisplacement(gesture.start,p,gesture.camera.zoom),delta=gesture.boundary?(gesture.boundary.corner?raw:nwBoundaryDisplacement(gesture.boundary.side,raw.dx,raw.dy)):sampleSnap(gesture,raw,raw);gesture.dx=delta.dx;gesture.dy=delta.dy;
   el('nw-preview-label').textContent='LIVE — unvalidated · release to review';queuePaint();return;
  }
  if(gesture.edit&&!gesture.moved){
   clearDiagnostic();host.cancelMove();review=null;nudge=null;el('nw-apply').disabled=true;el('nw-effects').textContent='';
  }
  gesture.moved=true;
  if(gesture.transform){
    const samplePoint={x:p.x+gesture.sampleOffset.x,y:p.y+gesture.sampleOffset.y};
    gesture.sample=gesture.grip?nwSampleAxisScale(gesture.grip,gesture.sampleStart,samplePoint):nwSampleAreaHandle(gesture.transform,gesture.center,gesture.sampleStart,samplePoint);
    if(gesture.transform==='rotate'&&gesture.sample){
     if(gesture.targets&&!e.altKey&&gesture.angularMode==='off')gesture.alignment=nwBuildingAngle(gesture.targets,gesture.sample.angleDegrees);
     gesture.angularHit=gesture.alignment||nwAngularSnap(gesture.sample.angleDegrees,gesture.angularMode,gesture.angularStep,gesture.angularTolerance,gesture.angularReference,gesture.angularInventory);
     if(gesture.angularHit)gesture.sample={angleDegrees:gesture.angularHit.angleDegrees};
    }
    if(gesture.sample&&!gesture.grip)el(gesture.field).value=String(gesture.transform==='rotate'?gesture.sample.angleDegrees:gesture.sample.factor);
    el('nw-preview-label').textContent='LIVE — unvalidated · release to review';
   }else if(gesture.edit){
    const raw=nwLiveSnapDisplacement(nwLiveDisplacement(gesture.start,p,gesture.camera.zoom),false,gesture.step,gesture.axis),grid=nwLiveSnapDisplacement(raw,gesture.snap,gesture.step,gesture.axis);
   gesture.weldHit=nwWeldSnap(gesture.weldInventory,gesture.weldAnchor,raw,gesture.axis);
   if(gesture.weldHit&&(Math.abs(gesture.weldHit.dx)>NW_TRANSLATION_MAX||Math.abs(gesture.weldHit.dy)>NW_TRANSLATION_MAX))gesture.weldHit=null;
   if(gesture.targets&&!e.altKey&&!gesture.snap&&!gesture.geometryMode){
    const hit=nwBuildingAlignment(gesture.targets,raw,gesture.axis);
    if(hit&&Math.abs(gesture.offset.dx+hit.dx)<=NW_TRANSLATION_MAX&&Math.abs(gesture.offset.dy+hit.dy)<=NW_TRANSLATION_MAX)gesture.alignment=hit;
   }
   const delta=gesture.weldHit||gesture.alignment||sampleSnap(gesture,raw,grid);
   if(gesture.weldHit)gesture.geometryHit=gesture.weldHit;
   gesture.dx=gesture.weldHit?delta.dx:Math.round((gesture.offset.dx+delta.dx)*1000)/1000;
   gesture.dy=gesture.weldHit?delta.dy:Math.round((gesture.offset.dy+delta.dy)*1000)/1000;
   el('nw-dx').value=String(gesture.dx);el('nw-dy').value=String(gesture.dy);
   el('nw-preview-label').textContent='LIVE — unvalidated · release to review';
  }else if(gesture.box)gesture.end=p;
  else {gesture.cameraPan=true;camera=nwPanCamera(gesture.camera,dx,dy);mapFrames.queue(true);return;}
  queuePaint();
 }
