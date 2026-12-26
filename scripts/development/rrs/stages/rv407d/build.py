from pathlib import Path
import hashlib
root=Path('rv407d')
src=Path('MappoStudio-RV4-07C.html').read_text()
assert hashlib.sha256(src.encode()).hexdigest()==(root/'base.sha256').read_text().split()[0]
def edit(a,b):
 global src
 assert src.count(a)==1,a
 src=src.replace(a,b)
edit(' return renderMap(moving,true,restore);',''' const pending=renderMap(moving,true,restore);
  // The captured drag already owns its final frame. Release queues one
  // restoration, while cancellation and loss of capture paint directly.
  return pending&&!(moving&&gesture?.cameraPan);''')
edit('else {camera=nwPanCamera(gesture.camera,dx,dy);mapFrames.queue(true);return;}','else {gesture.cameraPan=true;camera=nwPanCamera(gesture.camera,dx,dy);mapFrames.queue(true);return;}')
edit(' const px=Math.ceil(bw/8),py=Math.ceil(bh/8),w=bw+2*px,h=bh+2*py;\n if(w*h>3000000||w>8192||h>8192)return null;',''' // Share the six-million-pixel budget between a detailed still and
 // a motion preview. Trim margins first on wider or high-DPI surfaces.
 const room=Math.sqrt(5000000/(bw*bh));
 const px=Math.min(Math.ceil(bw/8),Math.floor((8192-bw)/2),Math.floor((room*bw-bw)/2));
 const py=Math.min(Math.ceil(bh/8),Math.floor((8192-bh)/2),Math.floor((room*bh-bh)/2));
 if(px<1||py<1)return null;
 const w=bw+2*px,h=bh+2*py;''')
edit('if(!bw||!bh||bw*bh>3000000||','if(!bw||!bh||bw*bh>5000000||bw>8192||bh>8192||')
edit('  const still={camera:{...camera},w:width,h:height,ratio:dpr,key,original:true};','''  // Don't allocate a large unpadded snapshot just to finish a zoom.
  if(bw*bh>3000000){
   const result=nwRenderPresentation(ctx,frame,options);
   nwCameraCosts.set(ctx,performance.now()-start);
   return result;
  }
  const still={camera:{...camera},w:width,h:height,ratio:dpr,key,original:true};''')
edit(' const ratio=Math.min(dpr,cache.slow?.8:1.5,8188/w,8188/h,Math.sqrt(2980000/(w*h)));',''' const keep=cache.images[0]?.surface;
 const pixels=Math.min(3000000,6000000-(keep?keep.width*keep.height:0));
 const ratio=Math.min(dpr,cache.slow?.8:1.5,8188/w,8188/h,Math.sqrt((pixels-18000)/(w*h)));''')
edit(' const surface=cache.images.length===2?cache.images.pop().surface:nwRenderBuffer(ctx.canvas.ownerDocument);',''' const surface=cache.images.length===2?cache.images.pop().surface:nwRenderBuffer(ctx.canvas.ownerDocument);
 if(surface.height>bh)surface.height=bh;''')
edit(' if(cache ? !cache.slow : !still||!(nwCameraCosts.get(ctx)>50))return false;', ''' // An oversized backing may have no still at all. Short wheel gestures
 // can skip a throwaway preview here too. Continued input still refills.
 if(!cache&&!still)return nwCameraCosts.get(ctx)>50&&ctx.canvas?.width*ctx.canvas?.height>3000000;
 if(cache ? !cache.slow : !(nwCameraCosts.get(ctx)>50))return false;''')
edit('    mapFrames.queue(true,false,adaptive?settleAt:null);','''    // Wheel easing already waited for quiet. On expensive maps avoid
    // presenting a final moving frame after the wheel has stopped.
    if(adaptive&&settleAt!==null&&nwCameraCosts.get(ctx)>50)
     settleAt=Math.min(settleAt,Math.max(settleAt-30,win.performance.now()));
    mapFrames.queue(true,false,adaptive?settleAt:null);''')
edit(' if(options.restoring&&(!previous||previous.camera.zoom!==camera.zoom))return null;', ''' if(options.restoring&&!previous)return null;
 if(options.restoring&&Math.abs(previous.camera.zoom/camera.zoom-1)>1e-12){
  // A short inward wheel move still fits inside the prior artwork.
  // Render the new scale natively, retaining the wider image for a
  // possible reversal instead of copying and shrinking the buffer.
  if(previous.padded&&previous.ratio===dpr&&camera.zoom>previous.camera.zoom&&
     camera.zoom<=previous.camera.zoom*1.45&&key.every((v,i)=>v===previous.key[i])&&
     nwPreviewCrop(previous,camera,width,height)&&!previous.surface.getContext('2d')?.isContextLost?.()){
   const start=performance.now();
   const stats=nwRenderPresentation(ctx,frame,options);
   nwCameraCosts.set(ctx,performance.now()-start);
   return {...previous,displayStats:stats};
  }
  return null;
 }''')
edit('    return copy(previous,x,y);','''    delete previous.displayStats;
    return copy(previous,x,y);''')
edit('   return pan.stats;', '   return pan.displayStats??pan.stats;')
Path('MappoStudio-RV4-07D.html').write_text(src)
