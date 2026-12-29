// travel · presentation
import {nwStillBases} from "../../landscape/render/base.js";
import {rel10dPrefix} from "../../elevation/terrain/contours.js";
import {
  countryCoverage,
} from "../../landscape/ground/coverage.js";
import {
  nwAtlases, nwCameraPresentation, nwAtlasRoofChanges,
} from "../camera/atlas.js";
import {
  nwCameraStill,
} from "../camera/stills.js";
import {
  nwFitCamera, nwRenderBuffer,
} from "mappo:native";
import {
  nwPreviewCrop,
} from "../camera/crop.js";
import {
  nwTravelCopy, nwTravelPose, nwTravelSheets,
} from "./pose.js";
import {
  nwTravelLand,
} from "./overview.js";
import {
  rel10dContours,
} from "../../elevation/terrain/contours.js";
import {
  vergeDensity,
} from "../../landscape/ground/settings.js";

import {nwTravelMotion} from './motion.js';
import {nwTravelPyramid} from "./pyramid.js";
import {countryPaint} from "../ground/sampler.js";

export function nwTravelPresentation(ctx,frame,options){
 const {scene,view}=frame,{camera,width,height,mode,quality,dpr,groundDetail,scatterDetail,waterDetail,roadDetail,architecture,previewArchitecture}=view;
 let sheet=nwTravelSheets.get(ctx);
 if(sheet)sheet.active=false;
 const state=ctx.canvas?.dataset;
 const prior=sheet?.pyramid?.restore;
 if(prior&&(options.motion||!options.resume)){
  prior.cancel();
  if(options.motion)state.rwRestore='motion';
 }
 const liveMap=ctx.canvas?.id==='nw-map'&&ctx.canvas.isConnected&&!!ctx.canvas.ownerDocument?.defaultView;
 if(liveMap&&ctx.canvas.dataset.rwMotion!==String(!!options.motion))
  ctx.canvas.dataset.rwMotion=String(!!options.motion);
 const preview=options.allowPreview&&mode==='artistic'&&(options.terrainMode??'relief')==='relief';
 // Preview terrain belongs to the visible canvas, distinct from the
 // accepted camera key (its 2D context). Discard on exit, never promote.
 const draftBase=liveMap&&preview&&options.roofDraft&&!scene.draft&&!options.motion&&!options.overview&&
  !options.live&&!options.marquee&&!options.mountainDraft&&!options.yardUI?.busy?.()&&
  ctx.canvas.width*ctx.canvas.height<=3000000&&!ctx.isContextLost?.()&&
  !scene.plan.areas.some(a=>a.kind==='terrainBand'&&a.id.startsWith(rel10dPrefix));
 if(draftBase)options={...options,baseOwner:ctx.canvas};
 else if(liveMap)nwStillBases.delete(ctx.canvas);
 const invalid=sheet?.pyramid&&(sheet.pyramid.dead||!preview||sheet.key[0]!==scene);
 // An edit or a cancelled gesture can finish without a worker reply.
 if(!invalid&&!options.motion&&!options.resume)sheet?.pyramid?.resume();
 const watch=options.zoomWatch;
 const passive=options.motion&&options.yardUI?.motionModel?.();
 const bypass=!options.allowPreview?'preview-off':mode!=='artistic'?'display':!preview?'terrain-mode':
  scene.draft?'draft':options.live?'live':options.marquee?'marquee':options.roofDraft?'roof':
  options.mountainDraft?'mountain':!passive&&options.yardUI?.busy?.()?'decoration':
  !options.motion&&options.overview?'overview':null;
 if(bypass){
  watch?.cameraPath?.('direct',bypass);watch?.count('cameraDirect');
  // A parked editor still owns the matching accepted worker and tiles.
  // The draft goes through the full uncached renderer either way.
  if(invalid&&!(scene.draft&&options.acceptedScene===sheet.key[0]&&!sheet.pyramid.dead)){
   sheet.pyramid.dispose();nwTravelSheets.delete(ctx);
  }
  return nwCameraPresentation(ctx,frame,options);
 }
 const key=[scene,quality,groundDetail,scatterDetail,waterDetail,roadDetail,
  previewArchitecture,options.contrastOutlines,vergeDensity,countryCoverage,rel10dContours,
  JSON.stringify(architecture),JSON.stringify(options.lighting),liveMap?null:JSON.stringify(options.selected??[])];
 if(invalid||!sheet||!key.every((v,i)=>v===sheet.key[i])||
    sheet.world.surface.getContext('2d').isContextLost?.()){
  // The live travel overview uses the saved roof color only. A
  // profile or height edit still needs a NEW detail pyramid and job.
  const prior=sheet?.key[0];
  const colors=s=>JSON.stringify(s.appearance.objects.filter(r=>r.settings.roof?.color)
   .map(r=>[r.targetId,r.settings.roof.color]));
  const keepWorld=options.roofCard&&liveMap&&sheet?.pyramid&&!sheet.pyramid.dead&&
   key.every((v,i)=>!i||v===sheet.key[i])&&prior.revision+1===scene.revision&&
   !sheet.world.surface.getContext('2d').isContextLost?.()&&
   nwAtlasRoofChanges(prior,scene)?.length===1&&colors(prior)===colors(scene);
  watch?.count('cameraNewSheet');
  let world;
  if(keepWorld)world=sheet.world;
  else{
   const {minX,maxX,minY,maxY}=scene.plan.bounds;
   const aspect=Math.min(4,Math.max(.25,(maxX-minX||1)/(maxY-minY||1)));
   const w=Math.floor(Math.sqrt(1000000*aspect)),h=Math.floor(1000000/w);
   const surface=nwRenderBuffer(ctx.canvas.ownerDocument);
   surface.width=w;surface.height=h;
   const c=surface.getContext('2d');
   if(!c||c.isContextLost?.()){
    watch?.cameraPath?.('direct','surface');watch?.count('cameraFallback');
    sheet?.pyramid?.dispose();nwTravelSheets.delete(ctx);
    return nwCameraPresentation(ctx,frame,options);
   }
   world={surface,ratio:1,w,h,camera:nwFitCamera(scene.plan.bounds,w,h)};
   const underpaint=liveMap&&groundDetail&&countryCoverage
    ?()=>countryPaint(c,scene.plan,world.camera,w,h,countryCoverage,Math.max(w,h)):null;
   function overview(){
   const token=watch?.begin('camera-overview');
   try{nwTravelLand(c,scene,{...view,width:w,height:h,camera:world.camera},liveMap?[]:options.selected,underpaint)}
   finally{watch?.end(token)}
   }
   // Never defer the visible map. A navigation before idle consumes the
   // pending overview synchronously. Superseded sheets cannot publish.
   if(liveMap&&options.bankCommit&&!options.motion&&!options.resume&&globalThis.requestIdleCallback){
    const pending=world;
    pending.ensure=()=>{
     if(!pending.ensure)return;
     if(pending.idle!=null)globalThis.cancelIdleCallback?.(pending.idle);
     delete pending.idle;
     overview();delete pending.ensure;
    };
    pending.idle=globalThis.requestIdleCallback(()=>{
     delete pending.idle;
     if(nwTravelSheets.get(ctx)?.world===pending&&ctx.canvas.isConnected&&!c.isContextLost?.())pending.ensure?.();
    },{timeout:700});
    watch?.count('bankDeferred');
   }else overview();
  }
  if(sheet?.world!==world&&sheet?.world.idle!=null)globalThis.cancelIdleCallback?.(sheet.world.idle);
  const handoff=sheet?.pyramid?.dispose(liveMap);
  sheet={key,world,near:null,active:false};
  if(liveMap)sheet.pyramid=nwTravelPyramid(ctx,frame,options,world,handoff);
  nwTravelSheets.set(ctx,sheet);
 }
 if(options.motion||options.resume||!sheet.pyramid)sheet.world.ensure?.();
 // Keep exact tile hits. Only the miss path needs the two motion layers.
 if(options.motion){
  // An exact tile hit still needs to anchor the next gesture at this
  // location after release. Only a finished view may refresh the sheet.
  sheet.active=true;
  watch?.cameraPath?.('sheet');watch?.count('cameraPass');
  if(passive)watch?.count('cameraSelection');
  if(sheet.near?.surface.getContext('2d').isContextLost?.())sheet.near=null;
  return nwCameraPresentation(ctx,frame,{...options,travelSheet:sheet,passive});
 }
 if(options.hover)return nwCameraPresentation(ctx,frame,options);
 const restore=sheet.pyramid?.restore;
 const asyncDraw=options.resume&&sheet.pyramid?.online&&!restore.disabled;
 let stats;
 if(asyncDraw){
  watch?.cameraPath?.('worker');watch?.count('cameraWorker');
  // Preserve the previous camera until the replacement is complete. An
  // interrupted job may not consume a still or publish an empty atlas.
  const original=nwCameraStill.get(ctx);
  const applied=state.rwApplied;
  try{
   stats=nwCameraPresentation(ctx,frame,{...options,full:restore.start(options.resume)});
   restore.cancel();
   if(state.rwApplied===applied){
    state.rwRestore='reuse';state.rwApplied=String(Number(applied||0)+1);
   }
  }catch(error){
   if(error!==restore.pending)throw error;
   if(original)nwCameraStill.set(ctx,original);
   state.rwMotion='true';sheet.active=true;watch?.cameraPath?.('waiting');watch?.count('cameraPending');
   const preview=nwTravelMotion(ctx,frame,options,sheet);
   restore.model(scene,view,options.yardUI);
   return preview;
  }
 }else{
  if(options.resume&&restore){
   state.rwRestore='fallback';watch?.cameraPath?.('direct','no-worker');watch?.count('cameraFallback');
  }
  stats=nwCameraPresentation(ctx,frame,options);
 }
 // The sharp image (including an exact cache hit) now belongs to the
 // editor. A pending or superseded request never reaches this point.
 if(options.resume)sheet.pyramid?.resume();
 if(ctx.isContextLost?.())return stats;
 const still=nwCameraStill.get(ctx);
 const matching=still?.key[0]===scene&&still.camera.zoom===camera.zoom&&
  nwPreviewCrop(still,camera,width,height)&&!still.surface.getContext('2d').isContextLost?.();
 const {world}=sheet;
 const near=matching?still:null;
 // Padded artwork is already available in most views. A tile-only hit,
 // selection or oversized viewport may instead need a bounded snapshot.
 const snap=sheet.near;
 if(near)sheet.near=near;
 else if(snap?.copy&&snap.camera.x===camera.x&&snap.camera.y===camera.y&&
    snap.camera.zoom===camera.zoom&&snap.w===width&&snap.h===height&&snap.dpr===dpr&&
    !snap.surface.getContext('2d').isContextLost?.()){
  // This is only the travel preview. The sharp live frame was painted
  // above. Avoid downsampling it twice at an unchanged pose.
  watch?.count('cameraRepeat');
 }else{
  // A snapshot lent to history is immutable. Only recycle an evicted
  // backing or a private snapshot that history never retained.
  const spare=snap?.copy&&(snap.pinned?snap.spare:snap.surface);
  const surface=spare&&!spare.getContext('2d')?.isContextLost?.()?spare:nwRenderBuffer(ctx.canvas.ownerDocument);
  const ratio=Math.min(dpr,8192/width,8192/height,Math.sqrt(3000000/(width*height)));
  const w=Math.max(1,Math.floor(width*ratio)),h=Math.max(1,Math.floor(height*ratio));
  if(surface.width!==w)surface.width=w;
  if(surface.height!==h)surface.height=h;
  const c=surface.getContext('2d');
  if(c&&!c.isContextLost?.()){
   const token=watch?.begin('camera-snapshot');
   try{c.globalCompositeOperation='copy';c.drawImage(ctx.canvas,0,0,w,h)}finally{watch?.end(token)}
   sheet.near={surface,camera,w:width,h:height,ratio:w/width,ratioY:h/height,dpr,copy:true,stats};
  }else sheet.near=null;
 }
 const atlas=nwAtlases.get(ctx);
 sheet.model=near?.model??(atlas?.scene===scene?atlas.model:null);
 if(sheet.pyramid){
  if(!(Array.isArray(options.selected)?options.selected.length:options.selected))
   sheet.pyramid.remember(sheet.near,view);
 }
 else if(sheet.near&&sheet.last!==sheet.near){
  const pose=nwTravelPose(sheet.near,{camera:world.camera,width:world.w,height:world.h});
  nwTravelCopy(world.surface.getContext('2d'),pose);
  sheet.last=sheet.near;
 }
 return stats;
}
