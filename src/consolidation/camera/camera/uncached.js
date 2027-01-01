// camera · uncached
import {
  countryCoverage,
} from "../../landscape/ground/coverage.js";
import {
  countryPaint,
} from "../ground/sampler.js";
import {
  nwCliffStores,
} from "../terrain/cliff-stamps.js";
import {
  nwDrawCameraFrame,
} from "./frames.js";
import {
  nwGroundJobs,
} from "../ground/jobs.js";
import {
  nwMatchingPlan, nwParcelPresentation,
} from "mappo:native";
import {
  nwTravelMotion,
} from "../travel/motion.js";

export function nwCameraUncached(ctx,frame,options){
 const task=nwGroundJobs.get(ctx);
 if(task!==undefined){clearTimeout(task);nwGroundJobs.delete(ctx)}
 if(options.motion&&options.allowPreview!==false&&frame.view.mode==='artistic'&&
    frame.view.groundDetail&&countryCoverage&&!frame.scene.draft&&!options.live&&
    (options.terrainMode??'relief')==='relief'){
  const scene=frame.scene;
  // Yield the preview to the browser before preparing the settled view.
  // A newer camera request cancels the pending start.
  nwGroundJobs.set(ctx,setTimeout(()=>{
   nwGroundJobs.delete(ctx);
   countryPaint.warm(nwParcelPresentation(nwMatchingPlan(scene.plan,scene.project,scene.artwork,scene.matching)),frame.view);
  },64));
 }
 if(options.motion&&options.travelSheet)return nwTravelMotion(ctx,frame,options,options.travelSheet);
 if(options.motion||!ctx.getTransform||!ctx.canvas?.ownerDocument||!ctx.resetTransform)
  return nwDrawCameraFrame(ctx,frame,options);
 let store=nwCliffStores.get(ctx);
 if(!store){
  store={items:new Map(),pixels:0,frame:0};
  nwCliffStores.set(ctx,store);
 }
 // A zoom ending at a new scale must not pay to allocate every image.
 // On successive pans at that scale, warm at most one missing image.
 // Obsolete surfaces must not crowd out shadows on a fresh map or
 // at a different scale. Keep the existing reversal policy for gestures.
 if(!options.restoring&&(store.zoom!==frame.view.camera.zoom||store.world!==frame.scene.worldId)){
  store.items.clear();store.pixels=0;
 }
 store.world=frame.scene.worldId;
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
