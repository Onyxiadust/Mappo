from pathlib import Path
src=Path('MappoStudio-RV4-08.html').read_text()
def sub(a,b):
 global src
 assert src.count(a)==1,a
 src=src.replace(a,b)
sub('detailSpan=0,insetX=0,insetY=0,overlay=null){','detailSpan=0,insetX=0,insetY=0,overlay=null,baseOnly=false){')
sub(' const waterBodies=plan.areas.filter(area=>area.kind===\'waterBody\');',' if(!terrainFrame?.includesWater){\n const waterBodies=plan.areas.filter(area=>area.kind===\'waterBody\');')
sub(" if(architecture){ctx.save();try{architecture(ctx,buildings,'shadows');", " }\n if(baseOnly)return cliffDepths;\n if(architecture){ctx.save();try{architecture(ctx,buildings,'shadows');")
sub('    contourOverlay:separate?image:null,','    baseOwner:viewportLabels?null:ctx,contourOverlay:separate?image:null,')
sub('function nwRenderPresentation(ctx,{scene,view},{motionSpan=0,',Path('rv408b/base.js').read_text()+'function nwRenderPresentation(ctx,{scene,view},{baseOwner=null,baseOnly=false,motionSpan=0,')
sub('keepRoofs,contrastOutlines}):null;','keepRoofs,contrastOutlines}):\n   baseOwner?nwStillBase(baseOwner,scene,view,detailSpan,contrastOutlines):null;')
sub('insetY,contourOverlay);\n if(terrainOnly)return depths;', 'insetY,contourOverlay,baseOnly);\n if(terrainOnly||baseOnly)return depths;')
Path('MappoStudio-RV4-08B.html').write_text(src)
