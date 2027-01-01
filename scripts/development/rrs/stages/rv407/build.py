from pathlib import Path
import hashlib
src=Path('MappoStudio-RV4-06.html').read_text()
assert hashlib.sha256(src.encode()).hexdigest()==Path('rv407/base.sha256').read_text().split()[0]
def edit(a,b):
 global src
 assert src.count(a)==1,a
 src=src.replace(a,b)
edit('function nwDrawNative(ctx,',Path('rv407/shadow.js').read_text()+'\nfunction nwDrawNative(ctx,')
edit('  if(rimVisible){','  if(rimVisible&&!nwCliffStamp(ctx,a.id,points,toes,dx,drop,camera.zoom,left,top,right,bottom,halo)){')
edit('motion:adaptive&&navigating&&!restoring,yardUI','restoring,motion:adaptive&&navigating&&!restoring,yardUI')
edit('function nwCameraPresentation(ctx,frame,options){','''function nwCameraPresentation(ctx,frame,options){
 if(options.motion||!ctx.getTransform||!ctx.canvas?.ownerDocument||!ctx.resetTransform)
  return nwDrawCameraFrame(ctx,frame,options);
 let store=nwCliffStores.get(ctx);
 if(!store){
  store={items:new Map(),pixels:0,frame:0};
  nwCliffStores.set(ctx,store);
 }
 // A zoom ending at a new scale must not pay to allocate every image.
 // On successive pans at that scale, warm at most one missing image.
 store.refill=options.restoring?(store.zoom===frame.view.camera.zoom?1:0):Infinity;
 store.zoom=frame.view.camera.zoom;
 store.active=true;store.frame++;
 try{return nwDrawCameraFrame(ctx,frame,options)}
 finally{
  store.active=false;
  for(const [id,item] of store.items)if(item.used!==store.frame&&(!options.restoring||store.frame-item.used>1)){
   store.items.delete(id);store.pixels-=item.w*item.h;
  }
 }
}
function nwDrawCameraFrame(ctx,frame,options){''')
Path('MappoStudio-RV4-07.html').write_text(src)
