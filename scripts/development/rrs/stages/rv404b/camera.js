// Reuse the static artwork only for unselected adaptive camera gestures.
// Keep hit testing and the editor's screen-space overlay passes live.
const nwCameraStill=new WeakMap(),nwCameraImages=new WeakMap(),nwCameraCosts=new WeakMap();
function nwCameraPresentation(ctx,frame,options){
 const {scene,view}=frame;
 const {camera,width,height,mode,quality,dpr,groundDetail,scatterDetail,waterDetail,roadDetail,architecture,previewArchitecture}=view;
 const {selected,hover,live,marquee,yardUI,roofDraft,mountainDraft,lighting,contrastOutlines}=options;
 const eligible=options.allowPreview!==false&&mode==='artistic'&&!scene.draft&&!live&&!hover&&!marquee&&
  !(Array.isArray(selected)?selected.length:selected)&&!roofDraft&&!mountainDraft&&
  !yardUI?.busy?.()&&(options.terrainMode??'relief')==='relief'&&
  !scene.plan.areas.some(a=>a.kind==='terrainBand'&&(!a.generatedTerrain||a.id.startsWith(rel10dPrefix)));
 const key=[scene,width,height,mode,quality,groundDetail,scatterDetail,waterDetail,
  roadDetail,previewArchitecture,contrastOutlines,vergeDensity,countryCoverage,
  JSON.stringify(architecture),JSON.stringify(lighting)];
 if(!options.motion||!eligible){
  const previous=nwCameraStill.get(ctx);
  nwCameraStill.delete(ctx);
  nwCameraImages.delete(ctx);
  if(!eligible)return nwRenderPresentation(ctx,frame,options);
  const start=performance.now();
  const {width:bw,height:bh}=ctx.canvas;
  // Capture the clean artwork before labels, handles or tools are drawn.
  // The original camera image can serve the first inward wheel steps.
  if(!bw||!bh||bw*bh>3000000||Math.abs(width*dpr-bw)>.51||Math.abs(height*dpr-bh)>.51){
   const result=nwRenderPresentation(ctx,frame,options);
   nwCameraCosts.set(ctx,performance.now()-start);
   return result;
  }
  const still={camera:{...camera},w:width,h:height,ratio:dpr,key,original:true};
  still.stats=nwRenderPresentation(ctx,frame,{...options,yardUI:{frame(model){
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
  ctx.save();
  ctx.imageSmoothingEnabled=true;
  ctx.drawImage(surface,x*ratio,y*ratio,width*ratio/scale,height*ratio/scale,0,0,width,height);
  ctx.restore();
  return image.stats;
 }
 // The previous image also covers a short reversal of the zoom wheel.
 for(const image of cache.images){
  const scale=camera.zoom/image.camera.zoom;
  const x=image.w/2-width/(2*scale)+(camera.x-image.camera.x)*image.camera.zoom;
  const y=image.h/2-height/(2*scale)-(camera.y-image.camera.y)*image.camera.zoom;
  const edge=image.original?-1e-6:1;
  if(scale<=(image.original?1.9:1.45)&&x>=edge&&y>=edge&&x+width/scale<=image.w-edge&&y+height/scale<=image.h-edge)
   return show(image,x,y,scale);
 }
 const px=Math.ceil(width/8),py=Math.ceil(height/8),w=width+2*px,h=height+2*py;
 // Together the two surfaces stay below six million pixels.
 const ratio=Math.min(dpr,cache.slow?.8:1.5,8188/w,8188/h,Math.sqrt(2980000/(w*h)));
 const bw=Math.ceil(w*ratio),bh=Math.ceil(h*ratio);
 const surface=cache.images.length===2?cache.images.pop().surface:nwRenderBuffer(ctx.canvas.ownerDocument);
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
   {...options,motion:false,overview:cache.slow,keepRoofs:camera.zoom>=.5,
    motionSpan:Math.max(width,height),yardUI:{frame(model){image.model=model;return model.items}}});
 }finally{target.restore()}
 cache.images.unshift(image);
 return show(image,px,py,1);
}
