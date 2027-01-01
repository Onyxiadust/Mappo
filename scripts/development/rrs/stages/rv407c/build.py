from pathlib import Path
import hashlib
src=Path('MappoStudio-RV4-07B.html').read_text()
assert hashlib.sha256(src.encode()).hexdigest()==Path('rv407c/base.sha256').read_text().split()[0]
def edit(a,b):
 global src
 assert src.count(a)==1,a
 src=src.replace(a,b)
# Keep ground resolution tied to the real window, even on padded artwork.
edit('amount,viewportSpan=0){','amount,viewportSpan=0,detailSpan=0){')
edit('while(size*z<(viewportSpan||Math.max(w,h))/10)','while(size*z<(detailSpan||viewportSpan||Math.max(w,h))/10)')
edit('measureTerrain=false,motionSpan=0){','measureTerrain=false,motionSpan=0,detailSpan=0){')
edit('coverAmount,terrainOnly||motionSpan);','coverAmount,terrainOnly||motionSpan,detailSpan);')
edit('{motionSpan=0,terrainOnly=false,motion=false,yardUI=null','{motionSpan=0,detailSpan=0,terrainOnly=false,motion=false,yardUI=null')
edit('terrainOnly,motion&&!terrainFrame,motionSpan);','terrainOnly,motion&&!terrainFrame,motionSpan,detailSpan);')
edit(' store.refill=options.restoring?',""" // Obsolete surfaces must not crowd out shadows on a fresh map or
 // at a different scale. Keep the existing reversal policy for gestures.
 if(!options.restoring&&(store.zoom!==frame.view.camera.zoom||store.world!==frame.scene.worldId)){
  store.items.clear();store.pixels=0;
 }
 store.world=frame.scene.worldId;
 store.refill=options.restoring?""")
edit('function nwDrawCameraFrame(ctx,frame,options){',Path('rv407c/pan.js').read_text()+'\nfunction nwDrawCameraFrame(ctx,frame,options){')
edit('  const previous=nwCameraStill.get(ctx);', '''  const previous=nwCameraStill.get(ctx)??nwCameraImages.get(ctx)?.images.find(i=>i.original);''')
edit('  if(!eligible)return nwRenderPresentation(ctx,frame,options);',"""  if(!eligible){
   // A transient hover paints on the visible canvas only. Preserve the
   // separate clean map so starting a drag over an object can use it.
   if(hover&&previous?.padded&&options.allowPreview!==false&&!scene.draft&&
      !live&&!marquee&&!roofDraft&&!mountainDraft&&!yardUI?.busy?.()&&
      !(Array.isArray(selected)?selected.length:selected)&&
      previous.ratio===dpr&&key.every((v,i)=>v===previous.key[i]))
    nwCameraStill.set(ctx,previous);
   return nwRenderPresentation(ctx,frame,options);
  }""")
edit('  const still={camera:{...camera},w:width,h:height,ratio:dpr,key,original:true};','''  const pan=nwPanArtwork(ctx,frame,options,key,previous);
  if(pan){
   nwCameraStill.set(ctx,pan);
   if(pan!==previous)nwCameraCosts.set(ctx,performance.now()-start);
   return pan.stats;
  }
  const still={camera:{...camera},w:width,h:height,ratio:dpr,key,original:true};''')
Path('MappoStudio-RV4-07C.html').write_text(src)
