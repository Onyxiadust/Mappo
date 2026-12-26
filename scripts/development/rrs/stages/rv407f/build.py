from pathlib import Path
import hashlib
root=Path('rv407f')
s=Path('MappoStudio-RV4-07E.html').read_text()
assert hashlib.sha256(s.encode()).hexdigest()==(root/'base.sha256').read_text().split()[0]
def edit(a,b):
 global s
 assert s.count(a)==1,a
 s=s.replace(a,b)
edit(''' function renderMap(navigating,queued=false,restoring=false){
  syncWaterControls();terrainInfo?.sync(review);''',''' // Camera motion can queue dozens of frames with identical controls.
 // Sync the first one, every state transition and the final restoration.
 let navigationUI=null;
 function renderMap(navigating,queued=false,restoring=false){
  const cameraOnly=navigating&&!restoring&&!doc.hidden&&
   (!gesture||gesture.cameraPan)&&!review&&!diagnosticError&&!selectedId&&!selectedIds.length&&
   !inspectorRoots.length&&!roadDraft&&!landDraft&&!insertionDraft&&!stampDraft&&
   !cardDraft&&!roadSizing&&!bridgePick&&!weldPick&&!imagery?.drawing&&!collection?.placing&&
   surveyMode==='off'&&vertexMode()==='off'&&!layoutFitPending&&
   el('nw-adaptive-navigation').checked&&el('nw-display-mode').value==='artistic';
  const prior=navigationUI;
  navigationUI=null;
  const state=cameraOnly?{view:host.view(),gesture,tool:workbench.active(),expanded:doc.body.classList.contains('nw-show-all')}:null;
  const repeat=!!(state&&prior&&state.view===prior.view&&state.gesture===prior.gesture&&
   state.tool===prior.tool&&state.expanded===prior.expanded);
  if(!repeat){syncWaterControls();terrainInfo?.sync(review);}''')
edit('return paintScene(navigating,queued,restoring);','''const pending=paintScene(navigating,queued,restoring,repeat);
   if(pending)navigationUI=state;
   return pending;''')
# Held pans suppress the scheduler's idle timer after paintScene returns.
edit('function paintScene(navigating,queued,restoring){','function paintScene(navigating,queued,restoring,repeat){')
edit("  const weldButton=el('nw-junction-weld');weldButton.disabled=", "  const weldButton=el('nw-junction-weld');\n  if(!repeat){\n  weldButton.disabled=")
edit('roots:inspectorRoots,world:view.document.project.world});','roots:inspectorRoots,world:view.document.project.world});\n  }')
edit('??[];stubPanel.hidden=', '??[];\n  if(!repeat){stubPanel.hidden=')
edit("?' Drag preview · not validated.':'');","?' Drag preview · not validated.':'');}")
edit("  else el('nw-live-feedback').textContent='';\n  // A moving object","  else if(!repeat)el('nw-live-feedback').textContent='';\n  // A moving object")
edit('  themeEditor?.sync();scatterEditor?.sync();','  if(!repeat){themeEditor?.sync();scatterEditor?.sync();')
edit('artworkUpdatesEditor?.sync();\n  // Only','artworkUpdatesEditor?.sync();}\n  // Only')
edit('  vertexControls();const appearanceAcknowledged=', '  if(!repeat){\n  vertexControls();const appearanceAcknowledged=')
edit("el('nw-open').disabled=busy;\n  navigatorUI?.update();","el('nw-open').disabled=busy;\n  }\n  navigatorUI?.update();")
edit("  el('nw-zoom').textContent=camera.zoom.toFixed(2)+' px/m';","  const zoomReadout=el('nw-zoom'),zoomText=camera.zoom.toFixed(2)+' px/m';\n  if(zoomReadout.textContent!==zoomText)zoomReadout.textContent=zoomText;")
edit('  quality.hidden=!limited;', '  if(quality.hidden!==!limited)quality.hidden=!limited;')
edit('  statsOutput.hidden=!diagnostics;', '  if(statsOutput.hidden!==!diagnostics)statsOutput.hidden=!diagnostics;')
edit("  back.disabled=!history.back;forward.disabled=!history.forward;focus.disabled=!api.selected();","""  if(back.disabled!==!history.back)back.disabled=!history.back;
  if(forward.disabled!==!history.forward)forward.disabled=!history.forward;
  const selected=api.selected();
  if(focus.disabled!==!selected)focus.disabled=!selected;""")
# Keep screen-dependent labels live, but calculate stable world bounds once.
edit(' let labelSource=null,buildingLabels=new Map(),visibleSigns=[];', ''' let labelSource=null,buildingLabels=new Map(),visibleSigns=[];
 let labelPlan=null,labelBounds=[];
 function signBounds(areas){
  const bounds=[];
  for(const a of areas){
   if(a.kind!=='building')continue;
   let left=Infinity,right=-Infinity,top=-Infinity,bottom=Infinity;
   for(const p of a.polygons)for(const v of p.outer){
    left=Math.min(left,v.x);right=Math.max(right,v.x);
    bottom=Math.min(bottom,v.y);top=Math.max(top,v.y);
   }
   bounds.push({id:a.id,left,right,top,bottom});
  }
  return bounds;
 }''')
a=s.index('  function collect(areas){',s.index(' function drawBuildingLabels('))
b=s.index('    const point=nwWorldToScreen',a)
s=s[:a]+'''  function collect(bounds){
   for(const a of bounds){
    const {left,right,top,bottom}=a;
    const text=a.id===change?.targetId?change.label:buildingLabels.get(a.id);
'''+s[b:]
edit('  collect(plan.areas);\n  if(live)collect(live.areas);','''  if(!live&&!review&&plan===view.plan){
   if(labelPlan!==plan){labelBounds=signBounds(plan.areas);labelPlan=plan;}
   collect(labelBounds);
  }else collect(signBounds(plan.areas));
  if(live)collect(signBounds(live.areas));''')
Path('MappoStudio-RV4-07F.html').write_text(s)
