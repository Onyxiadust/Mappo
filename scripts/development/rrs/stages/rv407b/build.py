from pathlib import Path
import hashlib
src=Path('MappoStudio-RV4-07.html').read_text()
assert hashlib.sha256(src.encode()).hexdigest()==Path('rv407b/base.sha256').read_text().split()[0]
def edit(a,b):
 global src
 assert src.count(a)==1,a
 src=src.replace(a,b)
i=src.index('  const scale=camera.zoom/image.camera.zoom;',src.index('function nwDrawCameraFrame('))
j=src.index('   return show(image,x,y,scale);',i)
crop=src[i:j]
src=src[:i]+'''  const crop=nwPreviewCrop(image,camera,width,height);
  if(crop)return show(image,crop.x,crop.y,crop.scale);'''+src[j+len('   return show(image,x,y,scale);'):]
edit('function nwDrawCameraFrame(ctx,frame,options){','''// Use the exact compositor coverage test, including its backing-pixel gutter.
function nwPreviewCrop(image,camera,width,height){
'''+crop+'''   return {x,y,scale};
  return null;
}
function nwSlowPreviewMiss(ctx,camera,width,height){
 const cache=nwCameraImages.get(ctx);
 const still=cache?null:nwCameraStill.get(ctx);
 if(cache ? !cache.slow : !still||!(nwCameraCosts.get(ctx)>50))return false;
 const images=cache?cache.images:[still];
 return images.length>0&&images.every(image=>!nwPreviewCrop(image,camera,width,height));
}
function nwDrawCameraFrame(ctx,frame,options){''')
edit('   const finish=Math.abs(zoom.left)<.002||(now-zoomTime>=90&&Math.abs(remaining)<.002);','''   // If a small last step would rebuild a slow preview, finish the
   // remaining travel at its existing pointer anchor after a short quiet gap.
   const direct=zoom.waiting&&now-zoomTime>=50;
   const finish=direct||Math.abs(zoom.left)<.002||(now-zoomTime>=90&&Math.abs(remaining)<.002);''')
edit('zoomGroup,finish?zoomTime+90:null);','zoomGroup,finish?zoomTime+(zoom.waiting?0:90):null);')
edit('  zoom={left:amount+(zoom&&zoom.left*amount>0?zoom.left:0),anchor,width,height};schedule();','''  // A further event confirms continuing motion. Allow a real preview
  // refill on that event rather than holding the image through a long scroll.
  zoom={left:amount+(zoom&&zoom.left*amount>0?zoom.left:0),anchor,width,height,
   refill:!!(zoom?.waiting||zoom?.refill)};schedule();''')
edit(' return {update,stop,wheel,keydown,get space(){return space;},',''' return {update,stop,wheel,keydown,get space(){return space;},
  holdZoomPreview(miss){
   if(zoom?.refill){zoom.refill=false;return false;}
   if(!zoom||keys.size||Math.abs(zoom.left)>.22||!miss(zoom.width,zoom.height))return false;
   zoom.waiting=true;
   return true;
  },''')
edit(' const mapFrames=nwCreateMapFrames(win,(moving,restore)=>renderMap(moving,true,restore),()=>budget.delay(!!gesture));',''' const mapFrames=nwCreateMapFrames(win,(moving,restore)=>{
  // Only hold the existing image during wheel easing. The frame scheduler
  // still arms its normal restoration timer in case focus interrupts the tick.
  if(moving&&!gesture&&!review&&camera&&el('nw-adaptive-navigation').checked&&
     el('nw-display-mode').value!=='physical'&&navigatorUI?.holdZoomPreview(
      (w,h)=>nwSlowPreviewMiss(ctx,camera,w,h)))return true;
  return renderMap(moving,true,restore);
 },()=>budget.delay(!!gesture));''')
Path('MappoStudio-RV4-07B.html').write_text(src)
