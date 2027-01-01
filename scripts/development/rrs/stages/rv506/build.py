import hashlib
from pathlib import Path
here=Path(__file__).resolve().parent
root=here.parent
src=(root/'MappoStudio-RV5-05.html').read_text()
assert hashlib.sha256(src.encode()).hexdigest()=='8e2b2432ef92cfd32584a8f60cdb213978fe8fde50ebb2fe3c8154e0360bec5d'
def swap(old,new):
 global src
 if src.count(old)!=1:raise ValueError((old[:123],src.count(old)))
 src=src.replace(old,new)
def section(a,b):
 i=src.index(a)
 return src[i:src.index(b,i+len(a))]
anchor='function nwPickNativeCandidates(plan,p,camera,kind='
swap(anchor,(here/'picking.js').read_text()+anchor)
swap('  const plan=layerPlan(review?.plan||view.plan);\n  const hits=nwPickNativeCandidates(plan,p,camera,',"""  const shown=layerPlan(review?.plan||view.plan);
  const plan=review?shown:nwPickWindow(shown,p,camera.zoom);
  const hits=nwPickNativeCandidates(plan,p,camera,""")
swap('    if(grabVertex(e,start))return true;\n    const eligible=',"""    if(grabVertex(e,start))return true;
    // A visible, selectable roof or nameplate is drawn above its yard.
    // Keep gate/vertex tools first and leave the final choice to release.
    if(data.items.length&&workbench.active()==='select'&&!moveKey){
     try{
      if(selectionHits(start)[0]?.kind==='building'){close();return false;}
     }catch(error){
      if(!(error instanceof NwDiagnosticError))throw error;
      close();return false;
     }
    }
    const eligible=""")
# Use the same independent indexed validation as the generator on Studio handoff.
swap(' return nwEncodeNativeDocument(nwAppearanceDocumentCapabilities(doc,nwCreateStructureMeter()));',""" // Handoff can involve the same large network the planner just verified.
 // Use its indexed validation with a fresh meter, retaining the save schema.
 const candidate=nwAppearanceDocumentCapabilities(doc,nwCreateStructureMeter());
 const meter=nwAdmissionMeter(nwPlanCapacity(doc.project.world));
 return nwTownAdmission(meter,()=>nwEncodeNativeDocument(candidate,meter));""")
# Keep the original rasterizer. Reuse only the fitted coordinates, the
# selected label's priority and the real hit rectangles at an exact pose.
swap('function nwDrawTradeSigns(ctx,rows,width,height,roofs=[],metrics=null,warm=false){','function nwDrawTradeSigns(ctx,rows,width,height,roofs=[],metrics=null,warm=false,memo=null){')
leaders=section("   ctx.strokeStyle='#4c3b23';ctx.beginPath();ctx.moveTo(row.point.x,row.point.y);","\n  }\n  // Reuse small sign faces")
swap(leaders,"""   leader(row.point,x,y);
   if(memo)anchors.push(row.point);""")
swap('  const placed=[],faces=[],limit=Math.min(320,width-32);\n  for(const row of rows){',"""  const placed=memo?.placed??[],faces=[],limit=Math.min(320,width-32);
  const anchors=[],reuse=!!memo?.placed;
  function leader(point,x,y){
"""+leaders.replace('row.point.','point.')+"""
  }
  if(reuse){
   for(let i=0;i<placed.length;i++)leader(memo.anchors[i],placed[i].x,placed[i].y);
  }else for(const row of rows){""")
swap("""  // Reuse small sign faces during a pan. Recompute the anchors, leader
  // lines, collisions, edge clamping and click rectangles every frame.
  const doc=metrics&&placed.length&&ctx.canvas?.ownerDocument;""","""  if(memo&&!reuse){memo.placed=placed;memo.anchors=anchors;}
  // Motion never uses a settled layout. Keep the moving sign faces warm.
  const doc=!reuse&&metrics&&placed.length&&ctx.canvas?.ownerDocument;""")
swap(' const movingSignMetrics=new Map();',' const movingSignMetrics=new Map();\n let stillSigns=null;')
warm=section('  // Prepare the visible set while settled, including its first font','  visibleSigns=nwDrawTradeSigns(ctx,rows')
swap(warm,'')
swap('  if(!buildingLabels.size&&!change)return;\n  const rows=[],roofs=[];',"""  if(!buildingLabels.size&&!change)return;
"""+warm+"""  // Labels move only when their view or selected priority changes.
  // Keep at most the ordinary layout and the latest priority layout.
  let memo=null;
  if(warm&&ctx.canvas.ownerDocument.fonts?.status!=='loading'){
   const key=[plan,entities,width,height,ctx.canvas.width,ctx.canvas.height,camera.x,camera.y,camera.zoom];
   if(!stillSigns||!key.every((v,i)=>v===stillSigns.key[i]))stillSigns={key,normal:{}};
   if(buildingLabels.has(selectedId)){
    if(stillSigns.active?.id!==selectedId)stillSigns.active={id:selectedId};
    memo=stillSigns.active;
   }else memo=stillSigns.normal;
   if(memo.placed){
    visibleSigns=nwDrawTradeSigns(ctx,[],width,height,[],movingSignMetrics,true,memo);
    return;
   }
  }else stillSigns=null;
  const rows=[],roofs=[];""")
swap('visibleSigns=nwDrawTradeSigns(ctx,rows,width,height,roofs,moving||warm?movingSignMetrics:null,warm);','visibleSigns=nwDrawTradeSigns(ctx,rows,width,height,roofs,moving||warm?movingSignMetrics:null,warm,memo);')
# Retain the current target's outline on an ordinary press. The release
# selects and paints, a drag repaints the camera and cancellation repaints.
# If a tool intercepts the press, restore normal feedback before the frame.
swap("""  if(clearHover())paintFeedback();
  const start=local(e),{width,height}=dimensions();""","""  const start=local(e),{width,height}=dimensions();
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
  }else if(needsFeedback)paintFeedback();""")
swap("gesture={id:e.pointerId,start,end:start,box,kind:","gesture={id:e.pointerId,start,end:start,pressedTarget:press&&!descriptor,box,kind:")
swap("prior=edit?reviewedTranslation():null,scene=nwMatchingPlan(prior?review.plan:base.plan,review?.artworkProject??base.document.project,base.document.artwork,base.document.matching);","prior=edit?reviewedTranslation():null,scene=edit?nwMatchingPlan(prior?review.plan:base.plan,review?.artworkProject??base.document.project,base.document.artwork,base.document.matching):null;")
(root/'MappoStudio-RV5-06.html').write_text(src)
