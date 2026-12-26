// redraw · present · nwMountPreview
import {nwDrawWorldContours} from "../render/contours.js";
import {
  canvas, editorInk, lastInk, mapFrames, navigatorUI, planInk, restoreInk, stillArt,
} from "mappo:context";
import {
  countryCoverage,
} from "../../landscape/ground/coverage.js";
import {
  nwAtlases,
} from "../../camera/camera/atlas.js";
import {
  nwRenderBuffer,
} from "mappo:native";
import {
  nwRenderPresentation,
} from "../render/presentation.js";
import {
  nwTravelPresentation,
} from "../../camera/travel/presentation.js";
import {
  rel10dContours,
} from "../../elevation/terrain/contours.js";
import {
  vergeDensity,
} from "../../landscape/ground/settings.js";

canvas.addEventListener('contextlost',()=>{stillArt=null;lastInk=null;presentEditor.spare=null;});

export function presentEditor(ctx,frame,options,navigating,ink){
  // Draw once on the visible camera, including after a cached tile replay.
  // The clean still below already includes the overlay on subsequent hits.
  function paint(settings){
   const stats=nwTravelPresentation(ctx,frame,settings);
   nwDrawWorldContours(ctx,frame,settings);
   return stats;
  }
  const {scene,view}=frame,{camera,width,height,dpr,mode}=view;
  const {yardUI,selected,hover}=options;
  const w=ctx.canvas.width,h=ctx.canvas.height;
  const moving=options.motion||navigating&&!options.restoring;
  if(moving||mode!=='artistic'||scene.draft||
     options.overview||options.live||options.marquee||options.roofDraft||options.mountainDraft||
     yardUI.hasDraft()||(options.terrainMode??'relief')!=='relief'||!ctx.resetTransform||
     !w||!h||w*h>8388608||ctx.isContextLost?.()){
   // Keep only the backing store during navigation. The key, model and
   // stats must become unavailable to hover and damage restoration.
   const surface=stillArt?.surface??presentEditor.spare;
   presentEditor.spare=moving&&mode==='artistic'&&!scene.draft&&surface&&
    surface.width===w&&surface.height===h&&!ctx.isContextLost?.()?surface:null;
   stillArt=null;
   return paint(options);
  }
  const spare=presentEditor.spare;
  presentEditor.spare=null;
  const key=[scene,camera.x,camera.y,camera.zoom,width,height,w,h,dpr,
   view.quality,view.groundDetail,view.scatterDetail,view.roadDetail,view.waterDetail,
   view.previewArchitecture,options.contrastOutlines,options.allowPreview,
   countryCoverage,vergeDensity,rel10dContours,JSON.stringify(view.architecture),
   JSON.stringify(options.lighting)];
  if(selected.length&&scene.plan.areas.some(a=>a.kind==='terrainBand'&&a.generatedTerrain&&selected.includes(a.id))&&
     scene.plan.areas.some(a=>a.kind==='terrainBand'&&!a.generatedTerrain))
   return paint(options);
  let image=stillArt;
  const hit=image&&key.every((v,i)=>v===image.key[i])&&!image.surface.getContext('2d').isContextLost?.();
  if(!hit){
   stillArt=null;
   // Obtain a clean frame from the existing camera/atlas path. Never
   // promote a motion layer, selection outline or drag preview to artwork.
   const resume=options.allowPreview&&!yardUI.busy()&&
    (options.restoring||canvas.dataset.rwRestore==='pending')?()=>{
     // Re-enter through the editor. A newly started wheel or drag owns
     // the next frame and always wins over a late worker completion.
     if(canvas.isConnected&&!mapFrames.pending()&&!navigatorUI?.inMotion)
      mapFrames.queue(false,true);
    }:null;
   const stats=paint({...options,restoring:options.restoring||!!resume,resume,hover:null,selected:[]});
   if(resume&&canvas.dataset.rwRestore==='pending'){
    presentEditor.spare=spare;
    if(hover||selected.length)nwRenderPresentation(ctx,frame,{...options,feedbackOnly:true});
    return stats;
   }
   const reusable=spare&&spare.width===w&&spare.height===h&&spare.getContext('2d');
   const surface=image?.surface??(reusable&&!reusable.isContextLost?.()?spare:nwRenderBuffer(ctx.canvas.ownerDocument));
   if(surface.height>h)surface.height=h;
   if(surface.width!==w)surface.width=w;
   if(surface.height!==h)surface.height=h;
   const back=surface.getContext('2d');
   if(!back||back.isContextLost?.()||ctx.isContextLost?.())
    return hover||selected.length?paint(options):stats;
   // A newly allocated surface starts transparent. Match it even when
   // the settled frame has transparent pixels.
   if(surface===spare)back.clearRect(0,0,w,h);
   back.drawImage(ctx.canvas,0,0);
   image=stillArt={surface,key,stats,model:yardUI.model()};
  }
  if(ink)ink.current=editorInk(ctx,image,scene,options,navigating);
  if(hit){
   const rects=ink&&planInk(ink.previous,ink.current);
   if(rects)restoreInk(ctx,image,ink,rects);
   else{ctx.save();ctx.resetTransform();ctx.drawImage(image.surface,0,0);ctx.restore();}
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
