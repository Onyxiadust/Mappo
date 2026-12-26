// camera · frames
import {
  countryCoverage,
} from "../../landscape/ground/coverage.js";
import {
  nwCameraCosts, nwCameraImages, nwCameraStill,
} from "./stills.js";
import {
  nwPanArtwork,
} from "./pan.js";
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
  rel10dContours, rel10dPrefix,
} from "../../elevation/terrain/contours.js";
import {
  vergeDensity,
} from "../../landscape/ground/settings.js";

export function nwDrawCameraFrame(ctx,frame,options){
 const {scene,view}=frame;
 const {camera,width,height,mode,quality,dpr,groundDetail,scatterDetail,waterDetail,roadDetail,architecture,previewArchitecture}=view;
 const {selected,hover,live,marquee,yardUI,roofDraft,mountainDraft,lighting,contrastOutlines}=options;
 // Manual tags require the original pose. Contour numbers can be repositioned independently.
 const viewportLabels=scene.plan.areas.some(a=>a.kind==='terrainBand'&&
  (!a.generatedTerrain||a.id.startsWith(rel10dPrefix)));
 const canPad=options.allowPreview!==false&&mode==='artistic'&&!scene.draft&&!live&&!hover&&!marquee&&
  !roofDraft&&!mountainDraft&&!yardUI?.busy?.()&&(options.terrainMode??'relief')==='relief';
 const eligible=canPad&&!(Array.isArray(selected)?selected.length:selected);
 const key=[scene,width,height,mode,quality,groundDetail,scatterDetail,waterDetail,
  roadDetail,previewArchitecture,contrastOutlines,vergeDensity,countryCoverage,
  JSON.stringify(architecture),JSON.stringify(lighting),viewportLabels&&rel10dContours];
 if(!options.motion||!eligible){
  const full=options.full??nwRenderPresentation;
  const previous=nwCameraStill.get(ctx)??nwCameraImages.get(ctx)?.images.find(i=>i.original);
  nwCameraStill.delete(ctx);
  nwCameraImages.delete(ctx);
  if(!eligible){
   // Authored height tags anchor the viewport to a padded raster. Keep
   // that sample origin through selection without caching a marked image.
   if(canPad&&viewportLabels&&!options.motion&&ctx.canvas?.ownerDocument){
    const marked=nwPanArtwork(ctx,frame,options,key,null,true);
    if(marked)return marked.stats;
   }
   // A transient hover paints on the visible canvas only. Preserve the
   // separate clean map so starting a drag over an object can use it.
   if(hover&&previous?.padded&&options.allowPreview!==false&&!scene.draft&&
      !live&&!marquee&&!roofDraft&&!mountainDraft&&!yardUI?.busy?.()&&
      !(Array.isArray(selected)?selected.length:selected)&&
      previous.ratio===dpr&&key.every((v,i)=>v===previous.key[i]))
    nwCameraStill.set(ctx,previous);
   return nwRenderPresentation(ctx,frame,options);
  }
  const start=performance.now();
  const {width:bw,height:bh}=ctx.canvas;
  // Capture the clean artwork before labels, handles or tools are drawn.
  // The original camera image can serve the first inward wheel steps.
  if(!bw||!bh||bw*bh>5000000||bw>8192||bh>8192||Math.abs(width*dpr-bw)>.51||Math.abs(height*dpr-bh)>.51){
   // Large views have no padded still. Reuse only at the exact pose.
   const result=full(ctx,frame,!viewportLabels&&!options.overview&&!options.restoring?
    {...options,baseOwner:ctx}:options);
   nwCameraCosts.set(ctx,performance.now()-start);
   return result;
  }
  const pan=nwPanArtwork(ctx,frame,options,key,previous,viewportLabels);
  if(pan){
   nwCameraStill.set(ctx,pan);
   if(pan!==previous)nwCameraCosts.set(ctx,performance.now()-start);
   return pan.displayStats??pan.stats;
  }
  // Don't allocate a large unpadded snapshot just to finish a zoom.
  if(bw*bh>3000000){
   const result=full(ctx,frame,options);
   nwCameraCosts.set(ctx,performance.now()-start);
   return result;
  }
  const still={camera:{...camera},w:width,h:height,ratio:dpr,key,original:true};
  still.stats=full(ctx,frame,{...options,yardUI:{frame(model){
   still.model=model;
   return yardUI?yardUI.frame(model):model.items;
  }}});
  const surface=previous?.surface??nwRenderBuffer(ctx.canvas.ownerDocument);
  if(surface.width!==bw)surface.width=bw;
  if(surface.height!==bh)surface.height=bh;
  const buffer=surface.getContext('2d');
  if(buffer&&!buffer.isContextLost?.()){
   buffer.drawImage(ctx.canvas,0,0);
   still.surface=surface;
   nwCameraStill.set(ctx,still);
  }
  nwCameraCosts.set(ctx,performance.now()-start);
  return still.stats;
 }
 let cache=nwCameraImages.get(ctx);
 if(!cache||!key.every((v,i)=>v===cache.key[i])){
  // Hold one quality level for this gesture. Cached copies must not trigger
  // alternating high/low detail levels as the adaptive budget recovers.
  const slow=options.overview||nwCameraCosts.get(ctx)>50;
  cache={key,slow,images:[]};
  const still=nwCameraStill.get(ctx);
  nwCameraStill.delete(ctx);
  if(still&&key.every((v,i)=>v===still.key[i]))cache.images.push(still);
  nwCameraImages.set(ctx,cache);
 }
 function show(image,x,y,scale){
  const {surface,ratio,model}=image;
  if(model)yardUI?.frame(model);
  if(options.presentLayer?.(image,x,y,scale,width,height)){
   image.paintContours?.(ctx,x,y,scale,width,height,false);
   return image.stats;
  }
  ctx.save();
  ctx.imageSmoothingEnabled=true;
  ctx.drawImage(surface,x*ratio,y*ratio,width*ratio/scale,height*ratio/scale,0,0,width,height);
  ctx.restore();
  image.paintContours?.(ctx,x,y,scale,width,height,false);
  return image.stats;
 }
 // The previous image also covers a short reversal of the zoom wheel.
 for(const image of cache.images){
  const crop=nwPreviewCrop(image,camera,width,height);
  if(crop)return show(image,crop.x,crop.y,crop.scale);
 }
 const px=Math.ceil(width/8),py=Math.ceil(height/8),w=width+2*px,h=height+2*py;
 // Together the two surfaces stay below six million pixels.
 const keep=cache.images[0]?.surface;
 const pixels=Math.min(3000000,6000000-(keep?keep.width*keep.height:0));
 const ratio=Math.min(dpr,(cache.slow&&!viewportLabels) ? .8 : 1.5,8188/w,8188/h,Math.sqrt((pixels-18000)/(w*h)));
 const bw=Math.ceil(w*ratio),bh=Math.ceil(h*ratio);
 const surface=cache.images.length===2?cache.images.pop().surface:nwRenderBuffer(ctx.canvas.ownerDocument);
 if(surface.height>bh)surface.height=bh;
 if(surface.width!==bw)surface.width=bw;
 if(surface.height!==bh)surface.height=bh;
 const target=surface.getContext('2d');
 if(!target||target.isContextLost?.()){
  nwCameraImages.delete(ctx);
  return nwRenderPresentation(ctx,frame,options);
 }
 const image={surface,w,h,ratio,camera:{...camera}};
 target.save();
 try{
  target.setTransform(ratio,0,0,ratio,0,0);
  target.lineJoin='miter';target.lineCap='butt';
  image.stats=nwRenderPresentation(target,{scene,view:{...view,width:w,height:h,dpr:ratio}},
   {...options,motion:false,overview:cache.slow&&!viewportLabels,keepRoofs:camera.zoom>=.5,
    motionSpan:Math.max(width,height),yardUI:{frame(model){image.model=model;return model.items}}});
 }finally{target.restore()}
 cache.images.unshift(image);
 return show(image,px,py,1);
}
