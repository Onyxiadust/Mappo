// RV4-07C. Retain full detail beyond the viewport in the existing still
// surface. The editor draws tools, signs and selection overlays afterwards.
function nwPanArtwork(ctx,frame,options,key,previous){
 const {scene,view}=frame,{camera,width,height,dpr}=view;
 const {width:bw,height:bh}=ctx.canvas;
 if(options.overview||!ctx.resetTransform||Math.abs(width*dpr-bw)>1e-6||
    Math.abs(height*dpr-bh)>1e-6)return null;
 // A scale change keeps the regular unpadded zoom recovery path.
 if(options.restoring&&(!previous||previous.camera.zoom!==camera.zoom))return null;
 const px=Math.ceil(bw/8),py=Math.ceil(bh/8),w=bw+2*px,h=bh+2*py;
 if(w*h>3000000||w>8192||h>8192)return null;
 function copy(image,x,y){
  ctx.save();ctx.resetTransform();
  ctx.drawImage(image.surface,x,y,bw,bh,0,0,bw,bh);
  ctx.restore();
  return image;
 }
 if(options.restoring&&previous.padded&&previous.ratio===dpr&&
    key.every((v,i)=>v===previous.key[i])&&previous.surface.width===w&&previous.surface.height===h&&
    !previous.surface.getContext('2d')?.isContextLost?.()){
  const crop=nwPreviewCrop(previous,camera,width,height);
  if(crop){
   const x=Math.round(crop.x*dpr),y=Math.round(crop.y*dpr);
   if(Math.abs(crop.x*dpr-x)<1e-6&&Math.abs(crop.y*dpr-y)<1e-6&&
      x>=0&&y>=0&&x+bw<=w&&y+bh<=h){
    if(previous.model)options.yardUI?.frame(previous.model);
    return copy(previous,x,y);
   }
  }
 }
 const surface=previous?.surface??nwRenderBuffer(ctx.canvas.ownerDocument);
 if(surface.height>h)surface.height=h;
 if(surface.width!==w)surface.width=w;
 if(surface.height!==h)surface.height=h;
 const target=surface.getContext('2d');
 if(!target||target.isContextLost?.())return null;
 const image={surface,w:w/dpr,h:h/dpr,ratio:dpr,key,camera:{...camera},original:true,padded:true};
 const store=nwCliffStores.get(ctx);
 if(store)nwCliffStores.set(target,store);
 target.save();
 try{
  target.setTransform(dpr,0,0,dpr,0,0);target.lineJoin='miter';target.lineCap='butt';
  image.stats=nwRenderPresentation(target,{scene,view:{...view,width:image.w,height:image.h}},
   {...options,detailSpan:Math.max(width,height),yardUI:{frame(model){
    image.model=model;
    return options.yardUI?options.yardUI.frame(model):model.items;
   }}});
 }finally{
  target.restore();
  nwCliffStores.delete(target);
 }
 return copy(image,px,py);
}
