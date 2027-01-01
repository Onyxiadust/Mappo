 // RV5. One unmarked, exact-size frame for this editor. No map data or
 // input geometry is cached in the pixels. Labels, handles, yard controls
 // and guides are drawn on the visible canvas only, after this pass.
 let stillArt=null;
 canvas.addEventListener('contextlost',()=>{stillArt=null;});
 function presentEditor(ctx,frame,options,navigating){
  const {scene,view}=frame,{camera,width,height,dpr,mode}=view;
  const {yardUI,selected,hover}=options;
  const w=ctx.canvas.width,h=ctx.canvas.height;
  if(options.motion||navigating&&!options.restoring||mode!=='artistic'||scene.draft||
     options.overview||options.live||options.marquee||options.roofDraft||options.mountainDraft||
     yardUI.hasDraft()||(options.terrainMode??'relief')!=='relief'||!ctx.resetTransform||
     !w||!h||w*h>8388608||ctx.isContextLost?.()){
   stillArt=null;
   return nwTravelPresentation(ctx,frame,options);
  }
  const key=[scene,camera.x,camera.y,camera.zoom,width,height,w,h,dpr,
   view.quality,view.groundDetail,view.scatterDetail,view.roadDetail,view.waterDetail,
   view.previewArchitecture,options.contrastOutlines,options.allowPreview,
   countryCoverage,vergeDensity,rel10dContours,JSON.stringify(view.architecture),
   JSON.stringify(options.lighting)];
  let image=stillArt;
  if(!image||!key.every((v,i)=>v===image.key[i])||image.surface.getContext('2d').isContextLost?.()){
   stillArt=null;
   // Obtain a clean frame from the existing camera/atlas path. Never
   // promote a motion layer, selection outline or drag preview to artwork.
   const stats=nwTravelPresentation(ctx,frame,{...options,hover:null,selected:[]});
   const surface=image?.surface??nwRenderBuffer(ctx.canvas.ownerDocument);
   if(surface.height>h)surface.height=h;
   if(surface.width!==w)surface.width=w;
   if(surface.height!==h)surface.height=h;
   const back=surface.getContext('2d');
   if(!back||back.isContextLost?.()||ctx.isContextLost?.())
    return hover||selected.length?nwTravelPresentation(ctx,frame,options):stats;
   back.drawImage(ctx.canvas,0,0);
   image=stillArt={surface,key,stats,model:yardUI.model()};
  }else{
   ctx.save();ctx.resetTransform();ctx.drawImage(image.surface,0,0);ctx.restore();
   if(image.model)yardUI.frame(image.model);
  }
  // The ordinary camera path cancels speculative edge tile work on
  // interaction. A cache hit bypasses that path. Do not let a previously
  // armed timer start a synchronous terrain pass under the next click.
  if(hover||selected.length||yardUI.busy()){
   const atlas=nwAtlases.get(ctx);
   if(atlas?.timer!=null){clearTimeout(atlas.timer);atlas.timer=null;}
   if(atlas?.idle!=null){globalThis.cancelIdleCallback?.(atlas.idle);atlas.idle=null;}
  }
  if(hover||selected.length)nwRenderPresentation(ctx,frame,{...options,feedbackOnly:true});
  return image.stats;
 }
