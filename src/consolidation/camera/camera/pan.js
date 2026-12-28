// camera · pan
import {
  nwCameraCosts,
} from "./stills.js";
import {
  nwCliffStores,
} from "../terrain/cliff-stamps.js";
import {
  nwPreviewCrop,
} from "./crop.js";
import {
  nwRenderBuffer,
} from "mappo:native";
import {
  nwRenderPresentation,
} from "../render/presentation.js";
import {
  nwStillBases,
} from "../../landscape/render/base.js";
import {
  rel10dPrefix,
} from "../../elevation/terrain/contours.js";

export function nwPanArtwork(ctx,frame,options,key,previous,viewportLabels){
 const full=options.full??nwRenderPresentation;
 const {scene,view}=frame,{camera,width,height,dpr}=view;
 const {width:bw,height:bh}=ctx.canvas;
 if(options.overview||!ctx.resetTransform||Math.abs(width*dpr-bw)>1e-6||
    Math.abs(height*dpr-bh)>1e-6)return null;
 // A scale change keeps the regular unpadded zoom recovery path.
 if(options.restoring&&!previous&&!viewportLabels)return null;
 if(!viewportLabels&&options.restoring&&Math.abs(previous.camera.zoom/camera.zoom-1)>1e-12){
  // A short inward wheel move still fits inside the prior artwork.
  // Render the new scale natively, retaining the wider image for a
  // possible reversal instead of copying and shrinking the buffer.
  if(previous.padded&&previous.ratio===dpr&&camera.zoom>previous.camera.zoom&&
     camera.zoom<=previous.camera.zoom*1.45&&key.every((v,i)=>v===previous.key[i])&&
     nwPreviewCrop(previous,camera,width,height)&&!previous.surface.getContext('2d')?.isContextLost?.()){
   const start=performance.now();
   const stats=full(ctx,frame,options);
   nwCameraCosts.set(ctx,performance.now()-start);
   return {...previous,displayStats:stats};
  }
  return null;
 }
 // Share the six-million-pixel budget between a detailed still and
 // a motion preview. Trim margins first on wider or high-DPI surfaces.
 // Manual height tags still depend on the native collision grid.
 const separate=viewportLabels&&scene.plan.areas.every(a=>a.kind!=='terrainBand'||a.generatedTerrain||a.id.startsWith(rel10dPrefix));
 // When a change already requires fresh pixels, avoid rendering a
 // full eighth of a screen on each side. Keep the resulting footprint
 // stable across display switches and minor shifts at the new pose.
 const compact=!viewportLabels&&(options.bankCompact===true||!!previous&&(previous.compact||
  Math.abs(previous.camera.zoom/camera.zoom-1)>1e-12||
  Math.abs(previous.camera.x-camera.x)*camera.zoom*dpr>bw/8||
  Math.abs(previous.camera.y-camera.y)*camera.zoom*dpr>bh/8));
 const room=Math.sqrt(5000000/(bw*bh));
 const px=Math.min(compact?Math.ceil(64*dpr):Infinity,viewportLabels&&!separate?Math.ceil(168*dpr):Infinity,Math.ceil(bw/8),Math.floor((8192-bw)/2),Math.floor((room*bw-bw)/2));
 const py=Math.min(compact?Math.ceil(48*dpr):Infinity,viewportLabels&&!separate?Math.ceil(72*dpr):Infinity,Math.ceil(bh/8),Math.floor((8192-bh)/2),Math.floor((room*bh-bh)/2));
 if(px<1||py<1)return null;
 const w=bw+2*px,h=bh+2*py;
 function copy(image,x,y){
  ctx.save();ctx.resetTransform();
  ctx.drawImage(image.surface,x,y,bw,bh,0,0,bw,bh);
  ctx.restore();
  image.paintContours?.(ctx,x/dpr,y/dpr,1,width,height,true);
  return image;
 }
 const samePose=previous&&previous.camera.x===camera.x&&previous.camera.y===camera.y&&previous.camera.zoom===camera.zoom;
 // A full-resolution still also covers ordinary repaints and small
 // keyboard moves. Never promote a scaled motion image to a settled view.
 const sameScale=previous?.camera.zoom===camera.zoom;
 const reusable=viewportLabels?(samePose||previous?.separate&&sameScale)
  :sameScale||(options.restoring&&previous&&Math.abs(previous.camera.zoom/camera.zoom-1)<=1e-12);
 if(reusable&&previous.original&&previous.padded&&previous.ratio===dpr&&
    key.every((v,i)=>v===previous.key[i])&&previous.surface.width===w&&previous.surface.height===h&&
    !previous.surface.getContext('2d')?.isContextLost?.()){
  const crop=nwPreviewCrop(previous,camera,width,height);
  if(crop){
   const x=Math.round(crop.x*dpr),y=Math.round(crop.y*dpr);
   // Recenter at rest before the next short drag can exhaust the gutter.
   const reserve=(!previous.separate&&options.restoring)||(Math.abs(x-px)<=px/2&&Math.abs(y-py)<=py/2);
   if(reserve&&Math.abs(crop.x*dpr-x)<1e-6&&Math.abs(crop.y*dpr-y)<1e-6&&
      x>=0&&y>=0&&x+bw<=w&&y+bh<=h){
    if(previous.model)options.yardUI?.frame(previous.model);
    // A reused full-detail image still contains its cliff shadows.
    // Count those as used so the next real render keeps warm stamps.
    const shadowStore=nwCliffStores.get(ctx);
    if(shadowStore?.active)for(const stamp of shadowStore.items.values()){
     if(stamp.used===shadowStore.frame-1)stamp.used=shadowStore.frame;
    }
    delete previous.displayStats;
    return copy(previous,x,y);
   }
  }
 }
 const surface=(!options.full&&previous?.surface)||nwRenderBuffer(ctx.canvas.ownerDocument);
 if(surface.height>h)surface.height=h;
 if(surface.width!==w)surface.width=w;
 if(surface.height!==h)surface.height=h;
 const target=surface.getContext('2d');
 if(!target||target.isContextLost?.())return null;
 const image={surface,w:w/dpr,h:h/dpr,ratio:dpr,key,camera:{...camera},original:true,padded:true,separate,compact};
 // Rebuild the upper layers at the existing centre only when the
 // requested viewport is a sharp crop with half its gutter remaining.
 let left=px,top=py;
 const base=!viewportLabels&&nwStillBases.get(ctx);
 if(base&&base.key[0]===scene&&base.camera.zoom===camera.zoom&&
    base.frame.canvas.width===w&&base.frame.canvas.height===h&&base.frame.dpr===dpr){
  const dx=(camera.x-base.camera.x)*camera.zoom*dpr,dy=(base.camera.y-camera.y)*camera.zoom*dpr;
  if(Math.abs(dx)<=Math.min(12,px/2)&&Math.abs(dy)<=Math.min(12,py/2)&&
     Math.abs(dx-Math.round(dx))<1e-6&&Math.abs(dy-Math.round(dy))<1e-6){
   image.camera={...base.camera};left+=Math.round(dx);top+=Math.round(dy);
  }
 }
 const store=nwCliffStores.get(ctx);
 if(store)nwCliffStores.set(target,store);
 target.save();
 try{
  target.setTransform(dpr,0,0,dpr,0,0);target.lineJoin='miter';target.lineCap='butt';
  image.stats=full(target,{scene,view:{...view,camera:image.camera,width:image.w,height:image.h}},
   {...options,detailSpan:Math.max(width,height),
    baseOwner:viewportLabels?null:ctx,contourOverlay:separate?image:null,
    insetX:viewportLabels?px/dpr:0,insetY:viewportLabels?py/dpr:0,
    yardUI:{frame(model){
    image.model=model;
    return options.yardUI?options.yardUI.frame(model):model.items;
   }}});
 }finally{
  target.restore();
  nwCliffStores.delete(target);
 }
 return copy(image,left,top);
}
