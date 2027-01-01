from pathlib import Path
src=Path('MappoStudio-RV4-11B.html').read_text()
def sub(a,b):
 global src
 assert src.count(a)==1,(a,src.count(a))
 src=src.replace(a,b)
sub('const NW_SCATTER_SCENES=new WeakMap();',Path('rda15/wood.js').read_text()+'\nconst NW_SCATTER_SCENES=new WeakMap();')
sub('if(cache?.has(project))return cache.get(project);const value=nwEvaluateScatter', '''const previous=cache?.get(project);
 if(previous&&previous.palette===palette)return previous.data;
 const value=nwEvaluateScatter''')
sub('cache.set(project,value);}return value;', '''cache.set(project,{palette,data:value});}
 nwWoodland(value.instances,state.sources,palette);
 return value;''')
sub('function nwDrawPaintLayers(ctx,layers,xy,origin,zoom,width,height){','function nwDrawPaintLayers(ctx,layers,xy,origin,zoom,width,height,woods=null,coverage=0){')
sub('  for(const {shape,erase,style} of layer.operations){','''  for(const {shape,erase,style} of layer.operations){
   const plot=woods?.plots.get(shape);
   if(plot){
    nwWoodFloor(target,plot,xy,zoom,width,height,coverage);
    continue;
   }''')
sub('insetY=0,overlay=null,captureBase=null){','insetY=0,overlay=null,captureBase=null,woods=null){')
sub('nwDrawPaintLayers(ctx,groundStyles.paint,xy,worldOrigin,camera.zoom,width,height);','nwDrawPaintLayers(ctx,groundStyles.paint,xy,worldOrigin,camera.zoom,width,height,woods,coverAmount);')
sub(' const depths=nwDrawNative(ctx,plan,camera,width,height,selected,preview,hover,marquee,physical?', ''' const scatterData=!physical&&view.scatterDetail&&scene.project?
  nwScatterPresentation(scene.scatter,scene.project,scene.palette):null;
 const woods=scatterData&&terrainMode==='relief'?nwWoodSets.get(scatterData.instances):null;
 const depths=nwDrawNative(ctx,plan,camera,width,height,selected,preview,hover,marquee,physical?''')
sub('  const data=nwScatterPresentation(scene.scatter,scene.project,scene.palette);\n  if(data.instances.length)nwDrawScatterInstances', '  const data=scatterData;\n  if(data.instances.length)nwDrawScatterInstances')
sub('insetX,insetY,contourOverlay,base?.capture);','insetX,insetY,contourOverlay,base?.capture,woods);')
sub('  width,height,ratio,mode,quality,groundDetail,countryCoverage];','  width,height,ratio,mode,quality,groundDetail,view.scatterDetail,scene.scatter,countryCoverage];')
sub('  countryCoverage,detailSpan,contrastOutlines];','  countryCoverage,view.scatterDetail,detailSpan,contrastOutlines];')
sub(' const wild=nwForestPreview(scene);\n const scenery=target=>{',''' const wild=nwForestPreview(scene);
 const woods=wild?nwWoodland(wild.instances,wild.sources,wild.palette,wild.forestLayers):null;
 const scenery=target=>{''')
sub('roofs,scenery,null,false,mode,false,null,null,countryCoverage);','roofs,scenery,null,false,mode,false,null,null,countryCoverage,null,false,false,0,0,0,0,null,null,mode===\'relief\'?woods:null);')
sub('  JSON.stringify(existing),visualFree];','  JSON.stringify(existing),nwWoodSets.get(existing)?.key,visualFree];')
sub('   }\n\n }\n\n if(rate){\n  for(const [id,lot] of owners)', '   }\n'+Path('rda15/undergrowth.js').read_text()+'\n }\n\n if(rate){\n  for(const [id,lot] of owners)')
sub('Changes meadow, soil and roadside texture across the map. Off restores the original ground. Objects stay in place.', 'Changes meadow, forest floor, soil and roadside texture across the map. Off restores the original ground. Objects stay in place.')
sub('  function safe(p,r){\n   const {x,y}=p,b=plan.bounds;', '  function safe(p,r,forest=null){\n   const {x,y}=p,b=plan.bounds;')
sub('   const box={left:x-r,right:x+r,top:y+r,bottom:y-r};\n   const nearby=new Set(large);',"""   const padding=forest?Math.max(forest.roadClearanceMetres,forest.pathClearanceMetres,
    forest.buildingClearanceMetres,forest.waterClearanceMetres):0;
   const reach=r+padding;
   const box={left:x-reach,right:x+reach,top:y+reach,bottom:y-reach};
   const nearby=new Set(large);""")
sub('    else if(o.line){if(!clear(p,o.line,r+o.pad,false))return false}\n    else for(const poly of o.ps){\n     if(!clear(p,poly.outer,r+(o.rim?.8:.22),true,o.rim?null:false)||poly.holes.some(h=>!clear(p,h,r+.22,true,null)))return false;',"""    else if(o.line){
     const extra=forest&&(o.street||o.access)?Math.max(0,(o.street?forest.roadClearanceMetres:forest.pathClearanceMetres)-.45):0;
     if(!clear(p,o.line,r+o.pad+extra,false))return false;
    }else for(const poly of o.ps){
     const gap=forest&&o.house?forest.buildingClearanceMetres:forest&&o.water?forest.waterClearanceMetres:.22;
     if(!clear(p,poly.outer,r+(o.rim?.8:gap),true,o.rim?null:false)||poly.holes.some(h=>!clear(p,h,r+gap,true,null)))return false;""")
sub('const openGround=(p,r)=>safe(p,r)&&towns.every','const openGround=(p,r,forest=null)=>safe(p,r,forest)&&towns.every')
sub(' if(data&&data.source===source&&data.project===project&&data.appearance===appearance)return data;', ' const woodKey=nwWoodSets.get(existing)?.key;\n if(data&&data.woodKey===woodKey&&data.source===source&&data.project===project&&data.appearance===appearance)return data;')
sub(' data={lots,items,project,source,appearance};',' data={lots,items,project,source,appearance,woodKey};')
Path('MappoStudio-RDA-15.html').write_text(src)
