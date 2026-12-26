from pathlib import Path
import sys,hashlib
here=Path(__file__).resolve().parent
root=here.parent
sys.path.insert(0,str(root/'rv5card'))
import card
src=(root/'MappoStudio-RDA-15A.html').read_text()
assert hashlib.sha256(src.encode()).hexdigest()=='71603d95c86d83d4d76187dc4e8677b5e265c1db2f279d07752f30da6c276284'
def sub(a,b):
 global src
 if src.count(a)!=1:raise Exception((a[:95],src.count(a)))
 src=src.replace(a,b)
def part(a,b):
 start=src.index(a)
 return src[start:src.index(b,start+len(a))]
sub('captureBase=null,woods=null){','captureBase=null,woods=null,feedbackOnly=false){')
sub('mountainDraft=null,contrastOutlines=false}={}){','mountainDraft=null,contrastOutlines=false,feedbackOnly=false}={}){')
sub('const architecture=roofs&&view.architecture.roofDetail?', 'const architecture=!feedbackOnly&&roofs&&view.architecture.roofDetail?')
sub('const scatterData=!physical&&view.scatterDetail&&scene.project?', 'const scatterData=!feedbackOnly&&!physical&&view.scatterDetail&&scene.project?')
sub('contourOverlay,base?.capture,woods);','contourOverlay,base?.capture,woods,feedbackOnly);')
# Share the original outline, ramp and carrier painters with the feedback pass.
sub(' const climbs=new Map();\n function rampWalls(r){',' function rampWalls(r){')
sub(' cullOrdinary=false;\n function outline(ids,color,inner,weight){',' function feedback(){\n cullOrdinary=false;\n function outline(ids,color,inner,weight){')
sub(" // Use a screen-space warning glyph as well as color;", """ }
 feedback();
 // Use a screen-space warning glyph as well as color;""")
drape=part('  const surface=groundRoads(rel10dField,roads,plan.junctions,wallShare);','\n }\n const occupiedLabels=')
sub(drape,'  prepareDrape();')
tags=part(' const occupiedLabels=new Set();\n for(const {anchor,stroke,label} of terraceLabels)','\n for(const a of plan.areas)if(a.kind===\'parcel\')')
sub(tags,' paintTags(terraceLabels);')
sub(' let rel10dField=null;',""" let rel10dField=null;
 const climbs=new Map();
 function prepareDrape(){
"""+drape+"""
 }
 function paintTags(terraceLabels){
"""+tags+"""
 }
 if(feedbackOnly){
  // A generated terrace normally has no height tag until selected.
  const tags=[];
  for(const a of terraces)if(a.generatedTerrain&&selected.has(a.id)&&!a.id.startsWith(rel10dPrefix)){
   const down=a.riseMm<0,stroke=down?'#365e65':a.riseMm>0?'#92512b':'#765237';
   tags.push({anchor:xy(a.polygons[0].outer[0]),stroke,label:(a.heightMm/1000)+' m · '+(down?'↓':'↑')+Math.abs(a.riseMm)/1000+' m'});
  }
  if(tags.length)paintTags(tags);
  // Only a highlighted road needs the corresponding grade and shading.
  if(roads.some(r=>r.id===hoverId||selected.has(r.id))){
   rel10dField=rel10dSurface(terraces);
   if(rel10dField)prepareDrape();
   for(const r of roads)if(r.incline&&(r.id===hoverId||selected.has(r.id)))rampWalls(r);
  }
  feedback();
  return;
 }""")
sub('   busy:()=>!!(selected||draft||drag),',"""   busy:()=>!!(selected||draft||drag),
   hasDraft:()=>!!draft,
   model:()=>visible?data:null,""")
sub("   if(draft)save('edit');else paint();\n   changePoint=null;", """   // A plain click already opened the item and drew its outline on press.
   if(draft)save('edit');else if(type!=='pointerup')paint();
   changePoint=null;""")
decl=' function paintScene(navigating,queued,restoring,repeat){'
sub(decl,(here/'present.js').read_text()+decl)
call=part('  const roofStats=nwTravelPresentation(ctx,nwComposePresentation','\n  yardUI.finish()')
assert call.endswith(');')
sub(call,call[:-2].replace('nwTravelPresentation','presentEditor')+',navigating);')
sub(' function renderMap(navigating,queued=false,restoring=false){', ''' function renderMap(navigating,queued=false,restoring=false,feedback=false){''')
sub('  const repeat=!!(state&&prior&&state.view===prior.view','  const repeat=feedback||!!(state&&prior&&state.view===prior.view')
sub('  if(!repeat){\n  vertexControls();','  if(repeat&&inspectorInfo?.kind==="road")paintRoadProfile(view,live,vertexLive,width,height);\n  if(!repeat){\n  vertexControls();')
hov=part(' function updateHover(repaint){',' let overlapChoice=null;')
sub(hov,(here/'hover.js').read_text()+hov.replace(')paint();',')paintFeedback();'))
sub('  if(clearHover())paint();\n  const start=local(e),','  if(clearHover())paintFeedback();\n  const start=local(e),')
sub('else if(!gesture&&clearHover())paint();','else if(!gesture&&clearHover())paintFeedback();')
# In a feedback pass, retain the warning above the highlight. No extra
# building, junction or incident index is needed to draw the outline.
badge=part(' // Use a screen-space warning glyph as well as color;', '\n if(marquee){')
sub(badge," function drawWarnings(){\n"+badge+"\n }\n drawWarnings();")
sub('  feedback();\n  return;\n }\n const cliffDepths=', '  feedback();\n  if(buildings.some(a=>a.disconnected))drawWarnings();\n  return;\n }\n const cliffDepths=')
sub('  const roadRecords=new Map(plan.roads.map(row=>[row.id,row]));\n  for(const entity of entities){', '''  if(!feedbackOnly){
  const roadRecords=new Map(plan.roads.map(row=>[row.id,row]));
  for(const entity of entities){''')
sub('  for(const records of incident.values())records.sort(byId);\n }\n function traceArea', '  for(const records of incident.values())records.sort(byId);\n  }\n }\n function traceArea')
# Use the original label layout. In a mixed map an authored tag may be
# displaced by a selected generated tag, which requires the full compositor.
sub("  let image=stillArt;\n  if(!image||", """  if(selected.length&&scene.plan.areas.some(a=>a.kind==='terrainBand'&&a.generatedTerrain&&selected.includes(a.id))&&
     scene.plan.areas.some(a=>a.kind==='terrainBand'&&!a.generatedTerrain))
   return nwTravelPresentation(ctx,frame,options);
  let image=stillArt;
  if(!image||""")
# Keep the inspector usable immediately, without rewriting all of its
# unchanged DOM attributes on each press and release.
sub("""    const a=commands.describe(button.dataset.command);button.hidden=!a.visible;button.disabled=!a.enabled;button.textContent=a.label;button.title=a.reason||a.label;
    button.setAttribute('aria-describedby',reasons.id);""","""    const a=commands.describe(button.dataset.command),title=a.reason||a.label;
    if(button.hidden===a.visible)button.hidden=!a.visible;
    if(button.disabled===a.enabled)button.disabled=!a.enabled;
    if(button.textContent!==a.label)button.textContent=a.label;
    if(button.title!==title)button.title=title;
    if(button.getAttribute('aria-describedby')!==reasons.id)button.setAttribute('aria-describedby',reasons.id);""")
sub('  syncFrontage(view);syncVertex(view);syncHistory();adminSync(view);collection?.sync();imagery?.sync();paint();',"""  // paintScene synchronizes history, collections and imagery on this same call.
  syncFrontage(view);syncVertex(view);adminSync(view);paint();""")
sub("  for(const id of toolIds)get('nw-tool-'+id).setAttribute('aria-pressed',String(tools.current()===id));","""  for(const id of toolIds){
   const b=get('nw-tool-'+id),pressed=String(tools.current()===id);
   if(b.getAttribute('aria-pressed')!==pressed)b.setAttribute('aria-pressed',pressed);
  }""")
sub("  const fmt=n=>Number(n.toFixed(2)).toLocaleString('en-US');","  const fmt=n=>numberFormat.format(Number(n.toFixed(2)));")
sub(" let last=null,blocked=false,heading='',details=false;"," let last=null,blocked=false,heading='',details=false;\n const numberFormat=new Intl.NumberFormat('en-US');")
sub("   changePoint=drag.pts&&draft?{from:drag.from,index:drag.point}:null;", "   const pointDrag=!!drag.pts;\n   changePoint=drag.pts&&draft?{from:drag.from,index:drag.point}:null;")
sub("else if(type!=='pointerup')paint();\n   changePoint=null;", "else if(pointDrag||type!=='pointerup')paint();\n   changePoint=null;")
# The old bridge callback used two names scoped inside the water paint block.
# A cached water layer also needs to be able to cut out the bridge shadow.
trace=part(' function traceWater(target,bodies){',' function waterShore(body,style){')
sub(trace,'')
sub(" if(!terrainFrame?.includesWater){\n const waterBodies=plan.areas.filter(area=>area.kind==='waterBody');",trace+''' // The shadow clip is needed even when the water pixels were reused.
 let waterBodies;
 if(!terrainFrame?.includesWater){
 waterBodies=plan.areas.filter(area=>area.kind==='waterBody');''')
sub('xy,camera.zoom,()=>traceWater(ctx,waterBodies)):null;', "xy,camera.zoom,()=>traceWater(ctx,waterBodies??plan.areas.filter(a=>a.kind==='waterBody'))):null;")
src=card.apply(src)
(root/'MappoStudio-RV5-05.html').write_text(src)
