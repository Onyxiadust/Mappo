from pathlib import Path
import hashlib
src=Path('MappoStudio-RV4-04.html').read_text()
assert hashlib.sha256(src.encode()).hexdigest()==Path('rv404b/base.sha256').read_text().split()[0]
def edit(a,b):
 global src
 assert src.count(a)==1,a
 src=src.replace(a,b)
edit('terrainOnly=false,measureTerrain=false){','terrainOnly=false,measureTerrain=false,motionSpan=0){')
edit('height,coverAmount,terrainOnly);','height,coverAmount,terrainOnly||motionSpan);')
edit('function nwRenderPresentation(ctx,{scene,view},{terrainOnly=false,',Path('rv404b/camera.js').read_text()+'function nwRenderPresentation(ctx,{scene,view},{motionSpan=0,terrainOnly=false,')
edit('terrainOnly,motion&&!terrainFrame);','terrainOnly,motion&&!terrainFrame,motionSpan);')
edit('   finish(){\n    if(!visible){close();return;}', '   busy:()=>!!(selected||draft||drag),\n   finish(){\n    if(!visible){close();return;}')
edit('const roofStats=nwRenderPresentation(ctx,nwComposePresentation(scene,','const roofStats=nwCameraPresentation(ctx,nwComposePresentation(scene,')
edit('return overview||adaptive&&navigating&&(nwMotionSurfaces.has(ctx)', 'return overview||adaptive&&navigating&&(nwCameraImages.has(ctx)||nwMotionSurfaces.has(ctx)')
edit('),{motion:adaptive&&navigating&&!restoring,yardUI,',"),{allowPreview:el('nw-adaptive-navigation').checked&&!review,motion:adaptive&&navigating&&!restoring,yardUI,")
Path('MappoStudio-RV4-04B.html').write_text(src)
