from pathlib import Path
import hashlib
root=Path('rv407h')
s=Path('MappoStudio-RV4-07G.html').read_text()
assert hashlib.sha256(s.encode()).hexdigest()==(root/'base.sha256').read_text().split()[0]
def edit(old,new):
 global s
 assert s.count(old)==1,old
 s=s.replace(old,new)
edit(" const eligible=options.allowPreview!==false&&mode==='artistic'", """ // Manual heights and demonstration contours place labels against
 // viewport edges. They may travel with a transient preview, but their
 // settled positions must always be recomputed in the real viewport.
 const viewportLabels=scene.plan.areas.some(a=>a.kind==='terrainBand'&&
  (!a.generatedTerrain||a.id.startsWith(rel10dPrefix)));
 const eligible=options.allowPreview!==false&&mode==='artistic'""")
edit("""  !scene.plan.areas.some(a=>a.kind==='terrainBand'&&(!a.generatedTerrain||a.id.startsWith(rel10dPrefix)));""","""  (!viewportLabels||options.motion);""")
edit('  JSON.stringify(architecture),JSON.stringify(lighting)];','  JSON.stringify(architecture),JSON.stringify(lighting),viewportLabels&&rel10dContours];')
edit(' const ratio=Math.min(dpr,cache.slow?.8:1.5,8188/w,8188/h,',' const ratio=Math.min(dpr,(cache.slow&&!viewportLabels) ? .8 : 1.5,8188/w,8188/h,')
edit('...options,motion:false,overview:cache.slow,keepRoofs:camera.zoom>=.5,','...options,motion:false,overview:cache.slow&&!viewportLabels,keepRoofs:camera.zoom>=.5,')
edit('function nwDrawTradeSigns(ctx,rows,width,height,roofs=[]){','function nwDrawTradeSigns(ctx,rows,width,height,roofs=[],metrics=null){')
edit('''   let title=row.text;
   if(ctx.measureText(title).width>limit){
    const chars=Array.from(title);
    while(chars.length&&ctx.measureText(chars.join('')+'…').width>limit)chars.pop();
    title=chars.join('')+'…';
   }
   const w=ctx.measureText(title).width+20,x=''','''   // Text fitting is independent of camera position. Always repeat
   // collision tests and placement in current screen coordinates.
   let fitted=metrics?.get(row.text);
   if(!fitted||fitted.limit!==limit){
    let title=row.text,measured=ctx.measureText(title).width;
    if(measured>limit){
     const chars=Array.from(title);
     while(chars.length&&ctx.measureText(chars.join('')+'…').width>limit)chars.pop();
     title=chars.join('')+'…';measured=ctx.measureText(title).width;
    }
    fitted={title,w:measured+20,limit};
    metrics?.set(row.text,fitted);
   }
   const {title,w}=fitted,x=''')
edit(' function drawBuildingLabels(ctx,view,plan,live,width,height){',''' const movingSignMetrics=new Map();
 function drawBuildingLabels(ctx,view,plan,live,width,height,moving=false){
  if(!moving||labelSource!==view.document.project.world.entities)movingSignMetrics.clear();''')
edit('visibleSigns=nwDrawTradeSigns(ctx,rows,width,height,roofs);','visibleSigns=nwDrawTradeSigns(ctx,rows,width,height,roofs,moving?movingSignMetrics:null);')
edit('layerPlan(live?gesture.background:vertexLive||review?.plan||view.plan),live,width,height);','layerPlan(live?gesture.background:vertexLive||review?.plan||view.plan),live,width,height,adaptive&&navigating&&!restoring);')
Path('MappoStudio-RV4-07H.html').write_text(s)
