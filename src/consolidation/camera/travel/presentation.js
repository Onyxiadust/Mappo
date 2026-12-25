// travel · presentation
import {
  countryCoverage,
} from "../../landscape/ground/coverage.js";
import {
  nwAtlases, nwCameraPresentation,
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

import {nwTravelPyramid} from "./pyramid.js";
import {countryPaint} from "../ground/sampler.js";

export function nwTravelPresentation(ctx,frame,options){
 const {scene,view}=frame,{camera,width,height,mode,quality,dpr,groundDetail,scatterDetail,waterDetail,roadDetail,architecture,previewArchitecture}=view;
 let sheet=nwTravelSheets.get(ctx);
 if(sheet)sheet.active=false;
 const liveMap=ctx.canvas?.id==='nw-map'&&ctx.canvas.isConnected&&!!ctx.canvas.ownerDocument?.defaultView;
 if(liveMap&&ctx.canvas.dataset.rwMotion!==String(!!options.motion))
  ctx.canvas.dataset.rwMotion=String(!!options.motion);
 if(sheet?.pyramid&&(sheet.pyramid.dead||!options.allowPreview||mode!=='artistic'||
    (options.terrainMode??'relief')!=='relief'||sheet.key[0]!==scene)){
  sheet.pyramid.dispose();nwTravelSheets.delete(ctx);sheet=null;
 }
 if(!options.allowPreview||mode!=='artistic'||scene.draft||options.live||
    options.marquee||options.roofDraft||options.mountainDraft||options.yardUI?.busy?.()||
    (options.terrainMode??'relief')!=='relief'||(!options.motion&&options.overview))
  return nwCameraPresentation(ctx,frame,options);
 const key=[scene,quality,groundDetail,scatterDetail,waterDetail,roadDetail,
  previewArchitecture,options.contrastOutlines,vergeDensity,countryCoverage,rel10dContours,
  JSON.stringify(architecture),JSON.stringify(options.lighting),liveMap?null:JSON.stringify(options.selected??[])];
 if(!sheet||!key.every((v,i)=>v===sheet.key[i])||
    sheet.world.surface.getContext('2d').isContextLost?.()){
  sheet?.pyramid?.dispose();
  const {minX,maxX,minY,maxY}=scene.plan.bounds;
  const aspect=Math.min(4,Math.max(.25,(maxX-minX||1)/(maxY-minY||1)));
  const w=Math.floor(Math.sqrt(1000000*aspect)),h=Math.floor(1000000/w);
  const surface=nwRenderBuffer(ctx.canvas.ownerDocument);
  surface.width=w;surface.height=h;
  const c=surface.getContext('2d');
  if(!c||c.isContextLost?.())return nwCameraPresentation(ctx,frame,options);
  const world={surface,ratio:1,w,h,camera:nwFitCamera(scene.plan.bounds,w,h)};
  const underpaint=liveMap&&groundDetail&&countryCoverage
   ?()=>countryPaint(c,scene.plan,world.camera,w,h,countryCoverage,Math.max(w,h)):null;
  nwTravelLand(c,scene,{...view,width:w,height:h,camera:world.camera},liveMap?[]:options.selected,underpaint);
  sheet={key,world,near:null,active:false};
  if(liveMap)sheet.pyramid=nwTravelPyramid(ctx,frame,options,world);
  nwTravelSheets.set(ctx,sheet);
 }
 // Keep exact tile hits. Only the miss path needs the two motion layers.
 if(options.motion){
  // An exact tile hit still needs to anchor the next gesture at this
  // location after release. Only a finished view may refresh the sheet.
  sheet.active=true;
  if(sheet.near?.surface.getContext('2d').isContextLost?.())sheet.near=null;
  return nwCameraPresentation(ctx,frame,{...options,travelSheet:sheet});
 }
 if(options.hover)return nwCameraPresentation(ctx,frame,options);
 const stats=nwCameraPresentation(ctx,frame,options);
 if(ctx.isContextLost?.())return stats;
 const still=nwCameraStill.get(ctx);
 const matching=still?.key[0]===scene&&still.camera.zoom===camera.zoom&&
  nwPreviewCrop(still,camera,width,height)&&!still.surface.getContext('2d').isContextLost?.();
 const {world}=sheet;
 const near=matching?still:null;
 // Padded artwork is already available in most views. A tile-only hit,
 // selection or oversized viewport may instead need a bounded snapshot.
 if(near)sheet.near=near;
 else{
  const surface=sheet.near?.copy?sheet.near.surface:nwRenderBuffer(ctx.canvas.ownerDocument);
  const ratio=Math.min(dpr,8192/width,8192/height,Math.sqrt(3000000/(width*height)));
  const w=Math.max(1,Math.floor(width*ratio)),h=Math.max(1,Math.floor(height*ratio));
  if(surface.width!==w)surface.width=w;
  if(surface.height!==h)surface.height=h;
  const c=surface.getContext('2d');
  if(c&&!c.isContextLost?.()){
   c.drawImage(ctx.canvas,0,0,w,h);
   sheet.near={surface,camera,w:width,h:height,ratio:w/width,ratioY:h/height,copy:true,stats};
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
