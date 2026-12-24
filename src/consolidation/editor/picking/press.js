// picking · press · nwMountPreview
import {
  NwDiagnosticError, nwAngularReference, nwAxisScaleGrip, nwBoundaryCorner, nwBoundarySide, nwBuildingTargets,
  nwLiveBackground, nwLiveFeedbackInventory, nwLiveGridStepValid, nwLiveGroupTranslation, nwLiveTranslation,
  nwMatchingPlan, nwPhysicalBoundarySide, nwPickAreaHandle, nwPickNative, nwScreenToWorld, nwSnapInventory,
  nwSnapMovingAnchor, nwVertexGuide, nwVertexInsertionHit, nwVertexPick, nwWeldSnapInventory,
} from "mappo:native";
import {
  adminAllowed, adminCloseMenu, areaHandles, bridgePick, camera, canDuplicate, canvas, cardDraft,
  chooseVertex, clearHover, configureGeometrySnap, decorations, diagnosticError, dimensions, edgePlus,
  el, frontageGuide, gesture, groupMovable, guidesVisible, host, hoverFrame, hoverId, hoverPoint,
  insertionDraft, insertionPoint, inspectorRoots, landDraft, lastPick, layerPlan, layoutFitPending,
  local, moveKey, moveSelection, navigatorUI, paint, paintFeedback, pivotFields, plusHit, reportError,
  review, reviewedTranslation, roadDraft, roadSizing, sampleGroundBrush, selectedId, selectedIds,
  selectionHits, smartBuilding, stampDraft, startDuplicate, status, surveyMode, vertexBase, vertexGuide,
  vertexKeys, vertexMode, vertexMoveReview, visibleAreaHandles, warn, weldPick, win, workbench,
  yardUI,
} from "mappo:context";

canvas.addEventListener('pointerdown',e=>{
  adminCloseMenu();
  if(layoutFitPending&&!gesture)paint();
  if(!camera||gesture||e.button!==0&&e.button!==1)return;
  e.preventDefault();canvas.focus({preventScroll:true});
  const pan=navigatorUI&&(e.button===1||navigatorUI.space);
  navigatorUI?.stop(pan);
  if(pan){
   clearHover();canvas.classList.add('nav-drag');
   gesture={id:e.pointerId,start:local(e),base:host.view(),camera:{...camera},panOnly:true,moved:true};
   canvas.setPointerCapture(e.pointerId);return;
  }
  if(e.button===0&&decorations.place(e,local(e)))return;
  // A second click on a newly selected edge belongs to double-click focus.
  const repeat=lastPick&&e.timeStamp-lastPick.time<500&&Math.hypot(e.clientX-lastPick.x,e.clientY-lastPick.y)<5;
  const shown=repeat?null:plusHit;
  lastPick=null;
  const start=local(e),{width,height}=dimensions();
  const sameTarget=hoverId&&hoverPoint&&hoverFrame===null&&
   hoverPoint.x===start.x&&hoverPoint.y===start.y;
  const needsFeedback=clearHover(),press=needsFeedback&&sameTarget&&e.button===0&&!moveKey&&
   !e.altKey&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&!review&&
   !cardDraft&&!roadSizing&&!diagnosticError&&!roadDraft&&!landDraft&&
   !insertionDraft&&!stampDraft&&!bridgePick&&!weldPick&&!yardUI.busy()&&
   !el('nw-frontage-pick').checked&&surveyMode==='off'&&vertexMode()==='off'&&
   workbench.active()==='select'&&!workbench.fullControls;
  if(press){
   // Keep the pressed outline until selection, drag, or cancellation.
   // A tool that intercepts the click must still clear the old outline.
   win.queueMicrotask(()=>{if(!gesture?.pressedTarget)paintFeedback();});
  }else if(needsFeedback)paintFeedback();
  if(shown&&e.button===0&&!e.altKey&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&Math.hypot(shown.x-start.x,shown.y-start.y)<=18){
   const hit=edgePlus(start);
   if(hit&&hit.edge===shown.edge){
    gesture={id:e.pointerId,start,base:vertexBase,target:selectedIds,vertexPan:true,plus:true,mode:vertexMode(),hitKey:hit.edge.key,camera:{...camera},moved:false};
    canvas.setPointerCapture(e.pointerId);return;
   }
  }
  if(e.button===0&&e.ctrlKey&&!e.shiftKey&&!e.metaKey&&canDuplicate()){
   const hit=selectionHits(start)[0];
   if(['building','terrainBand'].includes(hit?.kind)&&startDuplicate(hit.id,start)){
    gesture={id:e.pointerId,start,base:host.view(),stampDraw:true,moved:false};
    canvas.setPointerCapture(e.pointerId);return;
   }
  }
  if(stampDraft){if(e.button===0){gesture={id:e.pointerId,start,base:host.view(),stampDraw:true,moved:false};canvas.setPointerCapture(e.pointerId);}return;}
  if(insertionDraft&&e.button===0){gesture={id:e.pointerId,start,base:host.view(),camera:{...camera},insertDraw:true,rectangleAnchor:e.shiftKey?insertionPoint(start):null,moved:false};canvas.setPointerCapture(e.pointerId);return;}
  if(landDraft?.brush){
   if(e.button!==0)return;
   gesture={id:e.pointerId,base:host.view(),paintBrush:true};
   canvas.setPointerCapture(e.pointerId);sampleGroundBrush(e);return;
  }
  if(landDraft){gesture={id:e.pointerId,start,base:host.view(),camera:{...camera},moved:e.button===1,panOnly:e.button===1,landDraw:true};canvas.setPointerCapture(e.pointerId);return;}
  if(roadDraft&&e.button===0){gesture={id:e.pointerId,start,base:host.view(),camera:{...camera},moved:false,roadDraw:true};canvas.setPointerCapture(e.pointerId);return;}
  if(weldPick){
   gesture={id:e.pointerId,start,base:host.view(),camera:{...camera},moved:e.button===1,panOnly:e.button===1,weld:true};canvas.setPointerCapture(e.pointerId);return;
  }
  if(surveyMode!=='off'){
   gesture={id:e.pointerId,start,base:host.view(),camera:{...camera},moved:e.button===1,panOnly:e.button===1,survey:true};canvas.setPointerCapture(e.pointerId);return;
  }
  if(yardUI.down(e,start))return;
  if(e.button===0&&vertexMode()!=='off'&&vertexGuide){
   if(vertexBase!==host.view()||e.ctrlKey||e.metaKey||e.altKey)return;
   const mode=vertexMode(),visible=review===vertexMoveReview&&review?nwVertexGuide(review.plan,selectedId):null;
   // Only a known same-topology vertex move can be superseded through
   // its visible point addresses. Other pending edits remain guarded.
   const matching=visible&&visible.points.length===vertexGuide.points.length&&visible.edges.length===vertexGuide.edges.length&&visible.points.every((p,i)=>p.key===vertexGuide.points[i].key)&&visible.edges.every((p,i)=>p.key===vertexGuide.edges[i].key);
   const picked=!review||matching?(mode==='insert'?nwVertexInsertionHit(vertexGuide,start,camera,width,height)?.edge:nwVertexPick(matching?visible:vertexGuide,mode,start,camera,width,height,mode==='edges'?14:9)):null;
   const hit=picked&&(mode==='points'?vertexGuide.points:vertexGuide.edges).find(p=>p.key===picked.key);
   // Resolve insertion on pointer-up only; dragging an edge or empty map
   // pans instead. Preserve existing reviews and vertex selection.
   if(review&&!matching||review&&mode==='insert'||mode==='insert'||!hit||mode==='edges'&&!vertexGuide.area){
    gesture={id:e.pointerId,start,base:host.view(),target:selectedIds,vertexPan:true,mode,hitKey:hit?.key??null,allowObjectSwitch:!e.shiftKey,camera:{...camera},moved:false};
    canvas.setPointerCapture(e.pointerId);paint();return;
   }
   if((mode==='points'||mode==='edges'&&vertexGuide.area)&&e.shiftKey){chooseVertex(hit.key,true);paint();return;}
   if(!vertexKeys.includes(hit.key))chooseVertex(hit.key);
   gesture={id:e.pointerId,start,base:host.view(),target:selectedIds,vertex:true,keys:[...vertexKeys],camera:{...camera},moved:false,dx:0,dy:0,axis:'free'};
   const anchor=mode==='points'?hit.point:{x:(hit.a.x+hit.b.x)/2,y:(hit.a.y+hit.b.y)/2};
   // Exclude the selected geometry itself and its directly related companions.
   const excluded=new Set(selectedIds),project=gesture.base.document.project;
   for(const rel of project.world.relations)if(rel.kind==='access-binding'&&excluded.has(rel.sourceId))excluded.add(rel.targetId);
   if(vertexGuide.kind==='road'){const road=project.world.entities.find(e=>e.id===selectedId);excluded.add(road.payload.startId);excluded.add(road.payload.endId);}
   configureGeometrySnap(gesture,gesture.base.plan,anchor,excluded);
   canvas.setPointerCapture(e.pointerId);paint();return;
  }
  // Hit the currently visible handle, then derive the new transform from
  // the accepted geometry. Translate the pointer coordinates to the
  // corresponding accepted handle so the discarded proposal cannot alter
  // the new scale factor or rotation angle.
  let axisHandle=null;
  if(e.button===0&&!moveKey&&!e.shiftKey&&!e.ctrlKey&&!e.metaKey&&guidesVisible()){
    const base=host.view(),layout=areaHandles(base,width,height),visible=review?visibleAreaHandles(base,width,height):layout;
    const picked=nwPickAreaHandle(visible,start,9,workbench.handleMode());
    const hit=picked&&layout?.handles.find(h=>h.kind===picked.kind&&h.corner===picked.corner&&h.edge===picked.edge&&h.axis===picked.axis&&h.boundaryKey===picked.boundaryKey);
    if(picked&&!hit){warn('Handle unavailable on accepted geometry','Choose another handle or finish the current edit');return;}
    if(review&&hit?.kind==='pivot'){status('Finish or discard the current edit before changing its pivot',false,'warning');return;}
    if(e.altKey&&!(smartBuilding()&&['move','rotate'].includes(hit?.kind))&&!(hit?.kind==='scale'&&(hit.corner||hit.edge||hit.boundaryKey)))return;
    if(hit?.kind==='pivot'&&workbench.active()==='select'&&layout.handles.some(h=>h.kind==='rotate'||h.kind==='scale')){
     gesture={id:e.pointerId,start,base,target:selectedIds,pivotDrag:true,pivot:layout.pivot,priorPivot:pivotFields(),camera:{...camera},moved:false,sample:null};
     canvas.setPointerCapture(e.pointerId);return;
    }
    // Holed buildings resize as one footprint, including all rings and
    // entrances. A boundary-only corner move cannot preserve that intent.
    const courtyardResize=selectedIds.length===1&&(inspectorRoots[0]?.kind==='terrainBand'||inspectorRoots[0]?.kind==='building'&&inspectorRoots[0].geometry.polygons.some(p=>p.holes.length>0));
    if(hit?.kind==='scale'&&(hit.edge||hit.corner||hit.boundaryKey)&&!courtyardResize){
     const guide=nwVertexGuide(base.plan,selectedId),angle=layout.localFrame?.angle??0,side=hit.boundaryKey?nwPhysicalBoundarySide(guide,hit.boundaryKey):hit.edge?nwBoundarySide(guide,hit.edge,angle):null,corner=hit.corner?nwBoundaryCorner(guide,hit.corner,angle):null;
     if(!side&&!corner){warn('Boundary is ambiguous; use vertex mode or numeric scaling','Select a single edge or switch to vertex mode');return;}
     gesture={id:e.pointerId,start,base,target:selectedIds,vertex:true,boundary:{guide,side,corner,entity:inspectorRoots[0],frontage:frontageGuide?.current},keys:side?(side.edges??[side.edge]).map(e=>e.key):corner.sides.map(s=>s.edge.key),camera:{...camera},moved:false,dx:0,dy:0};
     el('nw-apply').disabled=true;canvas.setPointerCapture(e.pointerId);return;
    }
    if(hit?.kind==='move')axisHandle=hit;
    else if(hit&&hit.kind!=='pivot'){
     const source=moveSelection().length===1?nwLiveTranslation(nwMatchingPlan(base.plan,base.document.project,base.document.artwork,base.document.matching),base.document.project,selectedId,false):nwLiveGroupTranslation(nwMatchingPlan(base.plan,base.document.project,base.document.artwork,base.document.matching),base.document.project,moveSelection(),[],false);
     if(!source)return;
     const transform=hit.kind,independent=transform==='scale'&&(hit.edge||(courtyardResize||e.altKey)&&hit.corner);
     const priorPivot=pivotFields(),grip=independent?nwAxisScaleGrip(layout,hit,camera,width,height,!courtyardResize&&!!priorPivot?.pivot):null;
     if(independent&&!grip){warn('Axis resize requires a pivot separated from the grip','Move the pivot away from the resize handle first');return;}
     const descriptor={...source,operation:transform==='rotate'?'rotate':'resize',pivot:grip?.pivot??layout.pivot,...(grip?.localFrame?{axisAngle:grip.localFrame.angle}:{})},field=transform==='rotate'?'nw-angle':'nw-scale-factor';
     const sampleOffset={x:hit.x-picked.x,y:hit.y-picked.y};
     gesture={id:e.pointerId,start,base,target:selectedIds,edit:true,moved:false,transform,descriptor,background:nwLiveBackground(nwMatchingPlan(base.plan,base.document.project,base.document.artwork,base.document.matching),descriptor),center:layout.handles[0],sampleOffset,sampleStart:{x:start.x+sampleOffset.x,y:start.y+sampleOffset.y},pivotFields:grip?{pivot:grip.pivot}:priorPivot,priorPivot,grip,sample:null,field,previousValue:el(field).value,allowClearance:el('nw-rotation-clearance').checked};
     if(transform==='rotate'){
      if(smartBuilding())gesture.targets=nwBuildingTargets(layerPlan(base.plan),source.areas[0],camera.zoom,true);
      gesture.angularMode=el('nw-angle-snap').value;gesture.angularStep=Number(el('nw-angle-step').value);gesture.angularTolerance=Number(el('nw-angle-tolerance').value);
      if(['geometry','both'].includes(gesture.angularMode)){
       gesture.angularReference=nwAngularReference(source.areas);
       const excluded=[...selectedIds,...source.areas.map(a=>a.id),...source.roads.map(a=>a.record.id),...source.paths.map(a=>a.record.id),...source.junctions.map(a=>a.id)];
       gesture.angularInventory=nwSnapInventory(layerPlan(base.plan),excluded,camera,width,height,1);
      }
     }
     el('nw-apply').disabled=true;canvas.setPointerCapture(e.pointerId);return;
    }
   }
   const box=e.button===0&&e.shiftKey&&!e.ctrlKey&&!e.metaKey&&!e.altKey;
  if(e.button===0&&moveKey&&!box&&selectedIds.length>1&&!groupMovable){reportError(new NwDiagnosticError('UNSUPPORTED_CAPABILITY','Group contains an unsupported movement root',{},'editor'));return;}
  let edit=!!axisHandle,offset={dx:0,dy:0};
  if(axisHandle&&reviewedTranslation())offset=reviewedTranslation();
  if(!axisHandle&&e.button===0&&moveKey&&!e.shiftKey&&!e.ctrlKey&&!e.metaKey&&(!e.altKey||smartBuilding())&&(selectedId||groupMovable)&&!el('nw-preview').disabled){
   const kind=groupMovable?'auto':el('nw-selected-kind').textContent,p=nwScreenToWorld(start,camera,width,height),prior=reviewedTranslation(),ids=new Set(moveSelection());
   // Hit-test the visible selected geometry, not the accepted location
   // behind it. Restrict picking to this ID, including overlapping parcels.
   const plan=review?.plan||host.view().plan,only={...plan,areas:plan.areas.filter(a=>ids.has(a.id)),roads:plan.roads.filter(a=>ids.has(a.id)),junctions:plan.junctions.filter(a=>ids.has(a.id)),paths:[]};
   try{edit=ids.has(nwPickNative(only,p,camera,kind));}catch(err){reportError(err);return;}
   if(edit&&prior)offset=prior;
  }
  const base=host.view(),prior=edit?reviewedTranslation():null,scene=edit?nwMatchingPlan(prior?review.plan:base.plan,review?.artworkProject??base.document.project,base.document.artwork,base.document.matching):null;
  const snap=el('nw-live-snap').checked,step=Number(el('nw-grid-step').value),axis=axisHandle?.axis||el('nw-drag-axis').value;
  if(edit&&snap&&!nwLiveGridStepValid(step)){reportError(new NwDiagnosticError('INVALID_INPUT','Drag snap increment must be 0.001–100 m in millimetre steps',{},'editor'));return;}
  let descriptor;try{descriptor=edit?(moveSelection().length>1?nwLiveGroupTranslation(scene,base.document.project,moveSelection(),prior?review.groupReassignments:[]):nwLiveTranslation(scene,base.document.project,selectedId)):null;}catch(error){reportError(error);return;}
  gesture={id:e.pointerId,start,end:start,pressedTarget:press&&!descriptor,box,kind:el('nw-kind').value,camera:{...camera},moved:e.button===1,panOnly:e.button===1,edit:!!descriptor,target:selectedIds,base,descriptor,background:descriptor?nwLiveBackground(scene,descriptor):null,inventory:descriptor?nwLiveFeedbackInventory(scene,descriptor):null,prior,snap,step,axis,offset,dx:offset.dx,dy:offset.dy,previous:{dx:el('nw-dx').value,dy:el('nw-dy').value}};
  if(descriptor){
   const excluded=[...selectedIds,...descriptor.areas.map(a=>a.id),...descriptor.roads.map(a=>a.record.id),...descriptor.paths.map(a=>a.record.id),...descriptor.junctions.map(a=>a.id)];
   if(smartBuilding())gesture.targets=nwBuildingTargets(layerPlan(scene),descriptor.areas[0],camera.zoom,false);
   configureGeometrySnap(gesture,scene,nwSnapMovingAnchor(descriptor,nwScreenToWorld(start,camera,width,height)),excluded);
   // A fresh, single selected junction can snap to another visible node.
   // Do not silently reinterpret group, road, or prior draft refinement.
   if(!prior&&selectedIds.length===1&&descriptor.junctions.length===1&&descriptor.junctions[0].id===selectedId&&el('nw-unified').checked){
    gesture.weldAnchor=descriptor.junctions[0].position;
    gesture.weldInventory=nwWeldSnapInventory(layerPlan(scene),selectedId,adminAllowed(base,'junction'),camera,width,height);
   }
  }
  if(edit)el('nw-apply').disabled=true;
  canvas.setPointerCapture(e.pointerId);
 });
