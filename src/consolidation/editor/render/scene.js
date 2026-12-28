// render · scene · nwMountPreview
import {
  NW_TERRAIN_ADMISSION, nwComposePresentation, nwCornerVisual, nwCreatePresentation, nwDrawAreaHandles, nwDrawDiagnosticOverlay,
  nwDrawFrontageGuide, nwDrawSnap, nwDrawSurvey, nwDrawVertexGuide, nwLiveFeedback, nwLiveVisual,
  nwMapBacking, nwScreenToWorld, nwStubFollowersForSelection, nwVertexGuide, nwVertexVisual, nwWorldToScreen,
} from "mappo:native";
import {
  adminAllowed, alignCamera, appearanceEditor, artworkEditor, artworkImporter, artworkPacks, artworkUpdatesEditor,
  bridgePick, budget, buildingGesture, camera, cameraPresenter, canvas, cardDraft, collection,
  compactPlan, ctx, decorations, diagnosticError, diagnosticOverlay, disconnectedIds, displayUI,
  doc, drawBuildingGesture, drawBuildingLabels, el, frontageGuide, gesture, guidesVisible, host,
  hoverFrame, hoverId, hoverPoint, imagery, insertionDraft, inspectorInfo, inspectorRoots, landDraft,
  keyboardMotion, lastInk, lastSize, stillArt, layerPlan, layers, matchingEditor, movePanInk, moveSelection, navigatorUI,
  paintBridgePick, paintInsertionDraft, paintLandDraft, paintRoadDraft, paintRoadProfile, paintStampDraft,
  panBorders, placement, presentEditor, presentation, presetEditor, presetUpdatesEditor, quality,
  royalWatch, review, roadDraft, roadSizing, ruler, scatterEditor, selectedFrontageEdge, selectedId, selectedIds,
  settlementPicking, showFacts, shownStubFollowers, stampDraft, stubCache, stubFocus, stubPanel,
  stubSummary, surveyCursor, surveyDone, surveyHit, surveyMode, surveyPoints, surveyView, syncHistory,
  themeEditor, updateHover, vertexBase, vertexControls, vertexGuide, vertexIntent, vertexKeys,
  vertexMode, visibleAreaHandles, weldPick, win, workbench, yardUI,
} from "mappo:context";
import {
  nwCameraImages, nwCameraStill,
} from "../../camera/camera/stills.js";
import {
  nwDrawSettlementBorders,
} from "../../camera/labels/settlements.js";
import {
  nwMotionSurfaces, nwTerrainSamples,
} from "../../camera/terrain/motion.js";
import {
  nwMovingYards,
} from "../../camera/yards/motion.js";
import {
  nwTravelSheets,
} from "../../camera/travel/pose.js";
import {
  terrainDragIssue,
} from "../../elevation/editor/terrain-gestures.js";

export function paintScene(navigating,queued,restoring,repeat){
  const drawTime=royalWatch.begin('scene');
  try{
  const ink={previous:lastInk};
  lastInk=null;
  const view=host.view();if(!view)return;
  const weldButton=el('nw-junction-weld');
  if(!repeat){
  weldButton.disabled=!!review||!!gesture||!selectedId||!view.plan.junctions.some(j=>j.id===selectedId);
  workbench.render({review,gesture,buildingEdit:buildingGesture(gesture),placement:insertionDraft?.live||stampDraft?.quick,roadDraft:(!!roadDraft||!!landDraft||!!insertionDraft||!!stampDraft),error:diagnosticError,inspection:inspectorInfo,roots:inspectorRoots,world:view.document.project.world});
  }
  const rect=canvas.getBoundingClientRect(),{width,height}=rect;
  if(!width||!height){lastSize=null;return;}
  const ratio=win.devicePixelRatio||1;
  const backing=nwMapBacking(width,height,ratio);
  lastSize={width,height,ratio};
  alignCamera(view,rect);
  // Pointer input can follow a wheel, tab return or idle restore before
  // the queued callback runs. Resolve it under the aligned camera once,
  // so a second callback cannot redraw the same frame just for hover.
  if(restoring&&!gesture&&hoverPoint&&hoverFrame===null)updateHover(false);
  if(queued&&hoverFrame!==null){
   win.cancelAnimationFrame(hoverFrame);
   if(!navigating)updateHover(false);else hoverFrame=null;
  }
  if(stubCache?.view!==view||stubCache.review!==review){
   const roots=review?.intent?.targetIds??(review?.intent?.targetId?[review.intent.targetId]:[]),ids=new Set((review?.effects??[]).filter(e=>e.kind==='road'&&e.action==='translate'&&!roots.includes(e.id)).map(e=>e.id));
   stubCache={view,review,followers:ids.size?nwStubFollowersForSelection(view.document.project,roots).filter(f=>ids.has(f.roadId)):[]};
  }
  shownStubFollowers=review?stubCache.followers:gesture?.descriptor?.stubFollowers??[];
  if(!repeat){stubPanel.hidden=!shownStubFollowers.length;stubFocus.disabled=!review;stubSummary.textContent=shownStubFollowers.length+' short connected road'+(shownStubFollowers.length===1?' will':'s will')+' move with this junction.'+(!review&&shownStubFollowers.length?' Drag preview · not validated.':'');}
  const transform=gesture?.transform;
  const vertexLive=gesture?.vertex&&gesture.moved&&gesture.base===view?(gesture.boundary?.corner?nwCornerVisual(view.plan,gesture.boundary.guide,gesture.boundary.corner,gesture.dx,gesture.dy):nwVertexVisual(view.plan,gesture.boundary?.guide??vertexGuide,gesture.keys,gesture.dx,gesture.dy)):null;
  const keyboard=keyboardMotion.current();
  const live=keyboard?nwLiveVisual(keyboard.descriptor,keyboard):gesture?.edit&&gesture.moved&&gesture.base===view?nwLiveVisual(gesture.descriptor,transform?(gesture.sample?transform==='rotate'?{angle:gesture.sample.angleDegrees*Math.PI/180}:{scaleX:gesture.sample.factorX??gesture.sample.factor,scaleY:gesture.sample.factorY??gesture.sample.factor}:null):{dx:gesture.dx-gesture.offset.dx,dy:gesture.dy-gesture.offset.dy}):null;
  if(keyboard){
   keyboard.dirty=false;keyboard.frames++;
   el('nw-live-feedback').textContent=keyboard.dx+' m, '+keyboard.dy+' m · awaiting validation';
  }else if(live&&transform){
   el('nw-live-feedback').textContent=(transform==='rotate'?gesture.sample.angleDegrees+'°':gesture.grip?gesture.sample.factorX+'× X · '+gesture.sample.factorY+'× Y'+(gesture.grip.localFrame?' · local axes':''):gesture.sample.factor+'×')+' · unvalidated'+(gesture.angularHit?' · '+(gesture.alignment?.label||'angle snap: '+gesture.angularHit.kind):'');
  }else if(live){
   live.feedback=nwLiveFeedback(gesture.inventory,live,gesture,gesture.snap,gesture.step,gesture.axis);
   live.motionGuide={start:gesture.start,dx:(gesture.dx-gesture.offset.dx)*gesture.camera.zoom,dy:-(gesture.dy-gesture.offset.dy)*gesture.camera.zoom,axis:gesture.axis};
   if(buildingGesture(gesture)){
    el('nw-live-feedback').textContent=live.feedback.measurement;
    // The old bounding-box warning is superseded by the isolated host check.
    live.feedback=null;
   }else el('nw-live-feedback').textContent=live.feedback.measurement+' · '+live.feedback.hint;
  }else if(vertexLive)el('nw-live-feedback').textContent=gesture.dx+' m, '+gesture.dy+' m · unvalidated';
  else if(!repeat)el('nw-live-feedback').textContent='';
  // A moving object is drawn exactly once, on the frozen visual scene
  // captured at pointerdown. Neither the accepted pose nor the previous
  // reviewed pose is drawn underneath its live replacement.
  if(!repeat){themeEditor?.sync();scatterEditor?.sync();appearanceEditor?.sync();artworkEditor?.sync();matchingEditor?.sync();artworkImporter?.sync();artworkPacks?.sync();presetEditor?.sync();presetUpdatesEditor?.sync();artworkUpdatesEditor?.sync();}
  // Only the presentation plan changes during a width drag. Validate once on release.
  const sizing=roadSizing?.base===view&&roadSizing.id===selectedId&&!review?roadSizing:null;
  const widthPlan=sizing?.valid?{...view.plan,roads:view.plan.roads.map(row=>sizing.ids.has(row.id)?{...row,width:sizing.width}:row)}:null;
  const quickPlan=compactPlan(view);
  const roadFinishDraft=cardDraft?.view===view&&cardDraft.id===selectedId&&!review?cardDraft.finish:null;
  const characterDraft=cardDraft?.view===view&&cardDraft.id===selectedId&&!review?cardDraft.character:null;
  const roofDraft=cardDraft?.view===view&&cardDraft.id===selectedId&&!review&&cardDraft.request.operation==='roof-setting'?cardDraft.request:null;
 const grove=review?.grove;
 // A transient plan must not evict the accepted scene. On return the
 // normal presentation factory still checks every source identity.
 // A compact camera has narrower gutters than the next full render.
 // Discard it if the preview will replace that raster. A plain text
 // overlay keeps the camera untouched, including its sampling origin.
 const textOnly=review?.intent.operation==='building-label'&&!review.scatterProject&&!review.artworkProject;
 const temporary=!!(review||widthPlan||vertexLive||quickPlan)&&!stillArt?.rebased&&!stillArt?.restored&&
  (textOnly||!nwCameraStill.get(ctx)?.compact);
 // Retain one independent factory for this immutable review or gesture.
 // Changes to any presentation input still invalidate all scene-bound data.
 const owner=keyboard||review||live&&gesture;
 if(paintScene.owner!==owner){
  paintScene.owner=owner;
  paintScene.factory=keyboard?(keyboard.factory??=nwCreatePresentation()):owner?nwCreatePresentation():null;
 }
 const scene=(paintScene.factory??(temporary?nwCreatePresentation():presentation)).scene({plan:layerPlan(live?(keyboard??gesture).background:vertexLive||review?.plan||widthPlan||quickPlan||view.plan),palette:themeEditor?.draftActive?themeEditor.draft.palette:review?.themeState?review.themeState.palette:review?.intent.operation==='city-palette'?review.palette:view.document.palette,entities:view.document.project.world.entities,revision:view.revision,worldId:view.document.project.world.id,scatter:grove?grove.scatter??null:review?.scatterState??view.document.scatter??null,project:review?.artworkProject??review?.scatterProject??view.document.project,matching:themeEditor?.draftActive?themeEditor.draft.matching:review?.themeState?review.themeState.matching:matchingEditor?.draftActive?matchingEditor.draft:Object.hasOwn(review??{},'matchingState')?review.matchingState:view.document.matching??null,artwork:themeEditor?.draftActive?themeEditor.draft.artwork:review?.themeState?review.themeState.artwork:artworkUpdatesEditor?.draftActive?artworkUpdatesEditor.draft:artworkEditor?.draftActive?artworkEditor.draft:Object.hasOwn(review??{},'artworkState')?review.artworkState:view.document.artwork??null,appearance:grove?grove.canvas??null:characterDraft??(themeEditor?.draftActive?themeEditor.draft.canvas:review?.themeState?review.themeState.canvas:presetUpdatesEditor?.draftActive?presetUpdatesEditor.draft:presetEditor?.draftActive?presetEditor.draft:appearanceEditor?.draftActive?appearanceEditor.draft:Object.hasOwn(review??{},'canvasState')?review.canvasState:view.document.canvas??null),draft:!!(widthPlan||roadFinishDraft||characterDraft||live||vertexLive||review||quickPlan||themeEditor?.draftActive)});
  const displayMode=el('nw-display-mode').value;
  budget.configure([scene.worldId,scene.revision,width,height,ratio,backing.width,backing.height,displayMode,el('nw-render-quality').value].join('|'));
  const movingCamera=(navigating||restoring)&&!doc.hidden&&displayMode!=='physical'&&!scene.draft&&!review&&
   !roadDraft&&!landDraft&&!insertionDraft&&!stampDraft&&!imagery?.drawing&&
   !collection?.placing&&!bridgePick?.dragging&&(!gesture||!gesture.edit&&!gesture.box&&!gesture.vertex&&!gesture.transform&&!gesture.pivotDrag);
  // Keep the original distant overview. Only a live camera can opt into
  // further temporary reductions. Full draws and exports ignore the budget.
  const adaptive=movingCamera&&el('nw-adaptive-navigation').checked;
  const baseline=navigating&&camera.zoom<.5&&displayMode!=='physical';
  const pressure=adaptive&&navigating?budget.detail(performance.now()):0;
  const detail=baseline?0:pressure;
  const overview=baseline||detail>0;
  // Keep the native backing in the budget key. A temporary surface must
  // never reset the sample window or change the CSS camera coordinates.
  const {width:cw,height:ch,dpr,limited}=pressure&&backing.dpr>1
   ?nwMapBacking(width,height,1):backing;
  // Shrink first, including a switch between portrait and landscape.
  if(canvas.height>ch)canvas.height=ch;
  if(canvas.width!==cw)canvas.width=cw;
  if(canvas.height!==ch)canvas.height=ch;
  ctx.setTransform(limited?cw/width:dpr,0,0,limited?ch/height:dpr,0,0);
  if(quality.hidden!==!limited)quality.hidden=!limited;
  if(limited)quality.textContent='Map resolution reduced to '+cw+' × '+ch+' to limit memory use.';
  // Each frame starts with Canvas's default stroke shape. Carrier painters
  // preserve state; previous-frame roads must not change territory strokes
  // beneath translucent imported materials on the next repaint.
  ctx.lineJoin='miter';ctx.lineCap='butt';
  const diagnostics=el('nw-render-diagnostics').checked,started=diagnostics||movingCamera?performance.now():0;
  if(!adaptive||!navigating||restoring){nwMotionSurfaces.delete(ctx);nwTerrainSamples.delete(ctx);nwMovingYards.delete(ctx);}
  yardUI.begin(view);
  // Draft geometry stays live. Placement uses the immutable accepted obstacles
  // until review, even when the moving feature was removed from its background.
  const yardPlan=(vertexLive||live||widthPlan)&&!review?view.plan:null;
  const bankEdit=review?.intent.operation==='automatic-crossing'&&review.intent.edit?.operation==='container-reshape';
  const vertexKind=vertexLive||review?.vertexPlan||bankEdit?view.plan.areas.find(a=>a.id===(bankEdit?review.intent.edit.targetId:selectedId)):null;
  const vertexAction=vertexLive||review?.vertexPlan||bankEdit?vertexKind?.waterKind==='river'?'river-vertex':
   vertexKind?.kind==='waterBody'?'water-vertex':'vertex':null;
  if(yardPlan)royalWatch.count('yardFrozen');
  royalWatch.describe(displayMode,keyboard?'keyboard':live?'live':review?'review':scene.draft?'draft':'accepted',
   restoring?'restore':navigating?'navigate':'stationary',keyboard||keyboardMotion.settling?'nudge':vertexAction??review?.intent?.operation??(review||live?'move':null));
  royalWatch.step(drawTime,'presentation');
  const roofStats=presentEditor(ctx,nwComposePresentation(scene,{camera,width,height,dpr,quality:el('nw-render-quality').value,mode:el('nw-display-mode').value,groundDetail:el('nw-ground-detail').checked,waterDetail:el('nw-water-detail').checked,roadDetail:el('nw-road-detail').checked,previewArchitecture:el('nw-preview-architecture')?.checked??false,scatterDetail:layers.solo==='decor'||!layers.solo&&el('nw-scatter-detail').checked,architecture:{roofDetail:el('nw-roof-detail').checked,roofProfile:el('nw-roof-profile').value,roofMaterial:el('nw-roof-material').value,roofHeight:Number(el('nw-roof-height').value),lightAngle:Number(el('nw-light-angle').value),lightIntensity:Number(el('nw-light-intensity').value),lightColor:el('nw-light-color').value,roofShadows:el('nw-roof-shadows').checked}}),{temporary,yardPlan,bank:vertexLive&&vertexKind?.kind==='waterBody'?vertexKind:null,allowPreview:el('nw-adaptive-navigation').checked&&!review,restoring,motion:adaptive&&navigating&&!restoring,zoomWatch:royalWatch,presentLayer:cameraPresenter?(...args)=>{
   const span=royalWatch.begin('camera-layer');
   try{return cameraPresenter(...args)}finally{royalWatch.end(span)}
  }:null,yardUI,overview,contrastOutlines:!workbench.fullControls,roofDraft,roadFinishDraft,mountainDraft:cardDraft?.view===view&&cardDraft.id===selectedId&&!review?cardDraft.mountain:null,lighting:displayUI?.lighting,terrainMode:displayUI?.terrainMode,keepRoofs:detail===1,selected:live?null:moveSelection(),live,hover:gesture?null:hoverId,marquee:gesture?.box&&gesture.moved?{start:gesture.start,end:gesture.end}:null},navigating,ink);
  royalWatch.step(drawTime,'decorations');
  yardUI.finish();decorations.paintGhost();
  if(adaptive&&restoring)budget.rememberFull(performance.now()-started);
  else if(adaptive)budget.sample(performance.now()-started,!overview);
  const statsOutput=el('nw-render-stats');
  if(statsOutput.hidden!==!diagnostics)statsOutput.hidden=!diagnostics;
  if(diagnostics)statsOutput.dataset.motion=baseline?'overview':detail===1?'textures':detail===2?'simple':'full';
  if(diagnostics){
   const ms=(performance.now()-started).toFixed(1),r=roofStats;
   statsOutput.textContent='Scene draw '+ms+' ms · '+(r?'Procedural roofs '+r.detailed+' detailed, '+r.simple+' simplified, '+r.culled+' culled · Cache '+r.entries+' entries, '+r.hits+' hits, '+r.misses+' misses, '+r.bypassed+' uncached':'Procedural roofs inactive');
  }
  scatterEditor?.draw(ctx,{camera,width,height});
  royalWatch.step(drawTime,'labels');
  if(NW_TERRAIN_ADMISSION)drawBuildingLabels(ctx,view,layerPlan(live?(keyboard??gesture).background:vertexLive||review?.plan||view.plan),live,width,height,adaptive&&navigating&&!restoring,ink.current?.signs,ink.intersects);
  royalWatch.step(drawTime,'overlays');
  const followerIds=new Set(shownStubFollowers.map(f=>f.roadId));
  if(followerIds.size){ctx.save();ctx.strokeStyle='#a76612';ctx.lineWidth=3;ctx.setLineDash([5,3]);for(const row of (live?.roads??review?.plan.roads??[])){if(!followerIds.has(row.id))continue;ctx.beginPath();const a=nwWorldToScreen(row.points[0],camera,width,height);ctx.moveTo(a.x,a.y);for(const p of row.points.slice(1)){const q=nwWorldToScreen(p,camera,width,height);ctx.lineTo(q.x,q.y);}ctx.stroke();for(const p of [row.points[0],row.points.at(-1)]){const q=nwWorldToScreen(p,camera,width,height);ctx.beginPath();ctx.arc(q.x,q.y,8,0,2*Math.PI);ctx.stroke();}}ctx.restore();}
  const overlay=diagnosticOverlay(view);if(!live)nwDrawDiagnosticOverlay(ctx,overlay,camera,width,height);paintBridgePick(width,height);paintRoadDraft(width,height);if(!repeat){paintLandDraft(width,height);paintInsertionDraft(width,height);}paintStampDraft(width,height);imagery?.paintDraft(ctx,camera,width,height);const stampHint=collection?.paintGhost(ctx,camera,width,height);if(stampHint)el('nw-live-feedback').textContent=stampHint;
  if(surveyMode!=='off'&&surveyView===view&&!review&&!live){
   const preview=surveyMode==='distance'&&surveyPoints.length===1&&surveyCursor&&!gesture;
   const points=preview?[surveyPoints[0],nwScreenToWorld(surveyCursor,camera,width,height)]:surveyPoints;
   nwDrawSurvey(ctx,points,surveyDone&&surveyMode==='area',camera,width,height);
   if(surveyHit)nwDrawSnap(ctx,surveyHit,camera,width,height);
   if(surveyMode==='distance'){
    const distance=points.length===2?Math.hypot(points[1].x-points[0].x,points[1].y-points[0].y).toFixed(3)+' m':'';
    const prompt=surveyDone?'Click to restart':surveyPoints.length?'Click end point':'Click start point';
    const text=[distance,prompt,'Esc to exit'].filter(Boolean).join('  ·  ');
    if(ruler.textContent!==text)ruler.textContent=text;
   }
  }
  if(gesture?.geometryHit){nwDrawSnap(ctx,gesture.geometryHit,camera,width,height);el('nw-live-feedback').textContent+=gesture.weldHit?' · release to review junction weld':' · geometry snap: '+gesture.geometryHit.kind;}
  else if(gesture?.geometryInventory?.overflow)el('nw-live-feedback').textContent+=' · geometry snap unavailable (dense viewport)';
  else if(gesture?.geometryMode&&!gesture.geometryInventory)el('nw-live-feedback').textContent+=' · invalid geometry snapping settings';
  if(!repeat||!gesture?.cameraPan||panBorders?.zoom!==camera.zoom||
     panBorders.width!==width||panBorders.height!==height)panBorders=null;
  const retained=adaptive&&navigating&&!restoring&&!live&&!vertexLive&&!limited&&
   !shownStubFollowers.length&&movePanInk(view,layerPlan(view.plan),width,height,dpr);
  if(!ink.local&&!retained&&!live&&surveyMode==='off'&&vertexMode()==='off'&&settlementPicking()){
   if(adaptive&&navigating&&!restoring&&gesture?.cameraPan&&!review&&!panBorders)
    panBorders={zoom:camera.zoom,width,height,paths:new WeakMap()};
   nwDrawSettlementBorders(ctx,layerPlan(review?.plan||view.plan).areas,adminAllowed(view),selectedId,hoverId,camera,width,height,panBorders?.paths);
  }
  if(surveyMode==='off'&&vertexMode()!=='off'&&vertexGuide){nwDrawVertexGuide(ctx,vertexLive||review?nwVertexGuide(vertexLive||review.plan,selectedId):vertexGuide,vertexMode(),review?[]:vertexKeys,camera,width,height,!!review);}
  if(vertexLive&&vertexGuide?.kind==='terrainBand'&&!gesture.boundary&&!gesture.dx&&!gesture.dy){
   if(gesture.feedback)placement.clear();
   gesture.feedback=false;el('nw-preview-label').textContent='Terrain unchanged';
   el('nw-live-feedback').textContent='';
  }else if(vertexLive&&vertexGuide?.kind==='terrainBand'&&!gesture.boundary&&vertexBase===view&&vertexKeys.length){
   const g=gesture,q=vertexIntent('move',g.dx,g.dy);
   const error=terrainDragIssue(g,q);
   const options={pointer:g.pointer,auto:el('nw-auto-commit-gesture').checked,error};
   const request=error?null:{gesture:q,targetId:q.targetId};
   el('nw-preview-label').textContent=placement.drawGesture(ctx,g.base,request,options,q.polygons,
    p=>nwWorldToScreen(p,camera,width,height),width,height);
   el('nw-live-feedback').textContent=g.dx+' m, '+g.dy+' m';
   g.feedback=true;
  }
  if(buildingGesture(gesture))drawBuildingGesture(gesture,live||vertexLive,width,height);
  if(guidesVisible())
   nwDrawAreaHandles(ctx,ink.current?ink.current.grips:visibleAreaHandles(view,width,height,live||vertexLive),!!keyboard||!!review||!!gesture?.edit||!!gesture?.vertex,workbench.handleMode());
  if(surveyMode==='off'&&vertexMode()==='off'&&!gesture&&frontageGuide&&(!review||review.intent.operation==='frontage'))nwDrawFrontageGuide(ctx,frontageGuide,review?.intent.operation==='frontage'||el('nw-frontage-pick').checked?selectedFrontageEdge():null,camera,width,height,el('nw-frontage-pick').checked);
  if(repeat&&inspectorInfo?.kind==="road")paintRoadProfile(view,live,vertexLive,width,height);
  if(!repeat){
  vertexControls();const appearanceAcknowledged=appearanceEditor?.reviewAcknowledged(review)??true;el('nw-apply').disabled=!review||!!gesture||!appearanceAcknowledged;collection?.sync();imagery?.sync();
  weldButton.textContent=weldPick?'Cancel weld':'Weld to junction';weldButton.setAttribute('aria-pressed',String(!!weldPick));
  el('nw-weld-hint').textContent=weldPick?'Source junction '+weldPick.sourceId.split(':').at(-1)+' · choose a distinct destination on map · Esc cancels':review?.intent.operation==='junction-weld'?'Review weld · E applies · Esc cancels':'';
  const busy=!!review||!!gesture||(!!roadDraft||!!landDraft||!!insertionDraft||!!stampDraft),groupChosen=!!el('nw-saved-groups').value;
  el('nw-next-disconnected').disabled=busy||vertexMode()!=='off'||!disconnectedIds.length;
  for(const button of el('nw-details').querySelectorAll('[data-nw-access-service]'))button.disabled=busy;
  el('nw-group-save').disabled=busy||!selectedIds.length;el('nw-group-recall').disabled=busy||vertexMode()!=='off'||!groupChosen;el('nw-group-delete').disabled=busy||!groupChosen;el('nw-select-related').disabled=busy||vertexMode()!=='off'||!selectedIds.length;el('nw-focus-selection').disabled=!!gesture||!selectedIds.length;
  paintRoadProfile(view,live,vertexLive,width,height);
  if(!live)showFacts();
  syncHistory();el('nw-generate').disabled=busy;el('nw-open').disabled=busy;
  }
  if(ink.current&&canvas.hasAttribute('data-road-profile')){
   // The chart is painted last over the scene. Remember both possible
   // positions so the next render can remove it even after deselection.
   for(const x of [0,width-344])ink.current.boxes.push({x0:x,x1:x+344,y0:height-184,y1:height});
  }
  lastInk=ink.current??null;
  navigatorUI?.update();
  const zoomReadout=el('nw-zoom'),zoomText=camera.zoom.toFixed(2)+' px/m';
  if(zoomReadout.textContent!==zoomText){
   const text=zoomReadout.firstChild;
   if(text?.nodeType===3&&!text.nextSibling)text.data=zoomText;
   else zoomReadout.textContent=zoomText;
  }
  if(keyboard)keyboardMotion.painted(keyboard);
  return !!ink.draftMotion||overview||adaptive&&navigating&&(nwTravelSheets.get(ctx)?.active||nwCameraImages.has(ctx)||nwMotionSurfaces.has(ctx)||nwMovingYards.has(ctx));
   }finally{royalWatch.end(drawTime)}
}
