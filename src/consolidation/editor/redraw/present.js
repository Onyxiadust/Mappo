// redraw · present · nwMountPreview
import {nwCameraImages, nwCameraStill} from "../../camera/camera/stills.js";
import {nwDrawWorldContours} from "../render/contours.js";
import {
  canvas, commitReview, editorInk, el, host, lastInk, mapFrames, navigatorUI, planInk, restoreInk, review, stillArt,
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

canvas.addEventListener('contextlost',()=>{stillArt=null;lastInk=null;presentEditor.spare=null;presentEditor.parked=null;});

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
  // A full draft used to discard the old crop. Preserve that sampling
  // origin on the first accepted paint after a direct placement.
  if(commitReview.placing&&commitReview.placing!==host.view()){
   commitReview.placing=null;
   nwCameraStill.delete(ctx);
   nwCameraImages.delete(ctx);
  }
  const prior=stillArt?.key[0],rename=commitReview.rename;
  // A public preview still paints synchronously, using the accepted map
  // underneath its pending label. Never promote a draft into the cache.
  const labelPreview=scene.draft&&review?.intent.operation==='building-label'&&
   scene.plan===review.plan&&prior&&prior.plan===host.view().plan&&
   prior.project===scene.project&&prior.revision===scene.revision;
  const parked=presentEditor.parked;
  presentEditor.parked=null;
  if(moving||mode!=='artistic'||(scene.draft&&!labelPreview&&!options.temporary)||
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
   view.previewArchitecture,options.contrastOutlines,
   scene.draft?el('nw-adaptive-navigation').checked:options.allowPreview,
   countryCoverage,vergeDensity,rel10dContours,JSON.stringify(view.architecture),
   JSON.stringify(options.lighting)];
  if(selected.length&&scene.plan.areas.some(a=>a.kind==='terrainBand'&&a.generatedTerrain&&selected.includes(a.id))&&
     scene.plan.areas.some(a=>a.kind==='terrainBand'&&!a.generatedTerrain))
   return paint(options);
  // Park the one clean surface outside hover and damage lookup. Draft
  // pixels are never copied into it. A changed pose or display setting
  // discards it even when the edit is later canceled.
  const saved=parked?.view===host.view()?parked.image:null;
  let image=stillArt??saved;
  if(saved&&ink)ink.previous=null;
  // Building names are drawn after this clean surface. Only the host's
  // validated single-label transition may carry it across revisions.
  // Filtered plans, drafts and changes to any other render input miss.
  const acceptedLabel=rename&&prior&&prior.plan===rename.before.plan&&scene.plan===rename.after.plan&&
   host.view()===rename.after&&prior.project===rename.before.document.project&&
   scene.project===rename.after.document.project&&scene.revision===prior.revision+1;
  // The camera can settle via a worker or a padded crop. Its sampling
  // can differ from a fresh edit render, even at the same final pose.
  // Permit ordinary feedback, but never carry that result to a new plan.
  const reuse=(acceptedLabel||labelPreview)&&!image.restored&&
   prior.worldId===scene.worldId&&prior.palette===scene.palette&&prior.scatter===scene.scatter&&
   prior.appearance===scene.appearance&&prior.artwork===scene.artwork&&prior.matching===scene.matching;
  const compatible=image&&key.every((v,i)=>!i||v===image.key[i])&&!image.surface.getContext('2d').isContextLost?.();
  const hit=compatible&&(image.key[0]===scene||reuse);
  if(scene.draft&&!hit){
   stillArt=null;
   const base=image?.key[0],accepted=host.view();
   if(!options.temporary||!compatible||image.restored||base.draft||base.plan!==accepted.plan||
      base.revision!==accepted.revision||base.project!==accepted.document.project||
      options.restoring||canvas.dataset.rwRestore==='pending')return paint(options);
   const stats=paint({...options,acceptedScene:base});
   if(host.view()===accepted&&!ctx.isContextLost?.())presentEditor.parked={view:accepted,image};
   return stats;
  }
  if(hit&&saved)stillArt=image;
  if(hit&&acceptedLabel){
   image.key=key;
   // This is valid for the proven label transition and feedback. A
   // later public cancellation must sample the current revision anew.
   image.rebased=true;
   // Compare both label layouts, including displaced neighbours and leaders.
   if(ink?.previous?.view===rename.before)ink.previous={...ink.previous,view:rename.after};
  }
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
   // Fractional DPR can leave part of the last device pixel outside the
   // ground fill. Cover that fringe with the same opaque ground base as
   // nwDrawNative so neither capture nor restoration blends old ink.
   const right=width*dpr,bottom=height*dpr;
   if(w>right||h>bottom){
    ctx.save();
    try{
     ctx.resetTransform();ctx.fillStyle='#e6e5d8';
     if(w>right)ctx.fillRect(Math.floor(right),0,w-Math.floor(right),h);
     if(h>bottom)ctx.fillRect(0,Math.floor(bottom),w,h-Math.floor(bottom));
    }finally{ctx.restore();}
   }
   const stats=paint({...options,roofCard:!!commitReview.roof&&!options.restoring&&!resume,restoring:options.restoring||!!resume,resume,hover:null,selected:[]});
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
   image=stillArt={surface,key,stats,model:yardUI.model(),restored:!!(options.restoring||resume)};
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
