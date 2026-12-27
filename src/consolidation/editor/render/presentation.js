// render · presentation
import {
  countryCoverage,
} from "../../landscape/ground/coverage.js";
import {
  drawParcelYards,
} from "../../camera/yards/paint.js";
import {
  mountainView,
} from "../../elevation/render/terrace-style.js";
import {
  nwAppearanceLayers, nwAppearanceWaterLayers, nwCanvasContext, nwCanvasPhysicalArea, nwCanvasPhysicalOutlines,
  nwCanvasPhysicalPlan, nwDrawGroundSurface, nwGroundFill, nwMatchingPlan, nwParcelPresentation,
  nwRoofPass,
} from "mappo:native";
import {
  nwDrawNative,
} from "./feedback.js";
import {
  nwDrawScatterInstances,
} from "../../landscape/render/scatter.js";
import {
  nwDrawWaterScene,
} from "../../camera/terrain/water.js";
import {
  nwMotionTerrain,
} from "../../camera/terrain/motion.js";
import {
  nwScatterPresentation,
} from "../../landscape/forest/picking.js";
import {
  nwStillBase,
} from "../../camera/terrain/base.js";
import {
  nwWoodSets,
} from "../../landscape/forest/stands.js";
import {
  r17Carrier,
} from "../../landscape/roads/carrier.js";
import {
  r19Frame,
} from "../../landscape/settlement/plan.js";
import {
  vergeDensity,
} from "../../landscape/ground/settings.js";
import {
  yardModel,
} from "../../landscape/placement/survey-cache.js";

export function nwRenderPresentation(ctx,{scene,view},{baseOwner=null,roofCard=false,motionSpan=0,detailSpan=0,insetX=0,insetY=0,contourOverlay=null,terrainOnly=false,motion=false,yardUI=null,selected=null,live=null,hover=null,marquee=null,overview=false,terrainMode='relief',keepRoofs=false,roofDraft=null,lighting=null,roadFinishDraft=null,mountainDraft=null,contrastOutlines=false,feedbackOnly=false,checkInput=null,backgroundTile=false,contours}={}){
 const {camera,width,height,mode}=view,physical=mode==='physical',plan=nwParcelPresentation(physical?nwCanvasPhysicalPlan(scene.plan):nwMatchingPlan(scene.plan,scene.project,scene.artwork,scene.matching));
 const preview=physical&&live?{...live,areas:live.areas.map(nwCanvasPhysicalArea)}:live;
 const decorate=!physical&&!overview;
 const roofs=decorate||(!physical&&keepRoofs);
 const appearance=roofs?nwCanvasContext(scene.appearance,scene.project,scene.palette):null;
 const ground=(target,surface)=>{const family='ground.'+(surface.kind==='ground'?'background':surface.kind);return nwAppearanceLayers(target,appearance,family,surface.id,view,options=>nwDrawGroundSurface(target,surface,view,scene.worldId,options));};
 // At overview scale the 0.6 m parcel fade is narrower than one
 // device pixel. Reuse the world-anchored tile for the even-odd fill.
 // Keep the full layer resolver for authored surface settings.
 if(!appearance&&camera.zoom*view.dpr*.6<(view.quality==='performance'?1:view.quality==='balanced'?.5:0)){
  let tile;
  ground.parcelFill=(target,surface)=>tile??=nwGroundFill(target,surface,view,scene.worldId);
 }
 const water=(target,bodies,depths,terraces)=>nwAppearanceWaterLayers(target,appearance,view,waterOptions=>nwDrawWaterScene(target,bodies,{...view,waterOptions},scene.worldId,depths,terraces));
 const carrier=decorate&&view.roadDetail?r17Carrier(plan,scene.project,scene.appearance,view,scene.worldId,appearance,roadFinishDraft):null;
 const architecture=!feedbackOnly&&roofs&&view.architecture.roofDetail?nwRoofPass(scene,view,appearance,roofDraft,lighting):null;
 // Preserve the existing compositor and its exact pass order. An adapter,
 // rather than new physical geometry, owns artistic/inspection composition.
 const scatterData=!feedbackOnly&&!physical&&view.scatterDetail&&scene.project?
  nwScatterPresentation(scene.scatter,scene.project,scene.palette,scene.appearance?.decorations):null;
 const showDecor=!!scatterData&&!scene.plan.hideDecor;
 const showScatter=!!scatterData&&!scene.plan.decorOnly;
 const village=!feedbackOnly&&!physical&&scene.project&&view.groundDetail&&countryCoverage&&terrainMode==='relief'
  ?r19Frame(plan,scene.project,scene.appearance,showDecor?yardModel(scene.plan,scene.project,scene.scatter,scatterData.instances,scene.appearance):null,terrainOnly?null:yardUI):null;
 const base=baseOwner&&!village?.draft?nwStillBase(baseOwner,scene,view,detailSpan,contrastOutlines,vergeDensity,roofCard):null;
 const terrainFrame=motion&&!physical&&!mountainDraft&&!live&&!village?.draft
  ?nwMotionTerrain(ctx,scene,view,plan,{selected,overview,terrainMode,keepRoofs,contrastOutlines}):
   base?.frame;
 const woods=showScatter&&terrainMode==='relief'?nwWoodSets.get(scatterData.instances):null;
 const depths=nwDrawNative(ctx,plan,camera,width,height,selected,preview,hover,marquee,physical?null:scene.palette,scene.entities,decorate&&view.groundDetail?ground:null,decorate&&view.waterDetail?water:null,architecture,scatterData?(target=>{
  const data=scatterData;
  if(showScatter&&data.instances.length)nwDrawScatterInstances(target,data.instances,scene.project,view,terrainMode==='relief'&&view.groundDetail?countryCoverage:0);
  if(showDecor)drawParcelYards(target,scene.plan,scene.project,scene.scatter,data.instances,view,scene.appearance,yardUI,motion&&!live,village);
 }):null,decorate&&view.roadDetail?carrier:null,overview,terrainMode,contrastOutlines,mountainView(scene,physical,appearance,mountainDraft),mountainDraft,!physical&&view.groundDetail?countryCoverage:0,terrainFrame,terrainOnly,motion&&!terrainFrame,motionSpan,detailSpan,insetX,insetY,contourOverlay,base?.capture,woods,feedbackOnly,village,checkInput,backgroundTile,contours);
 if(terrainOnly)return depths;
 if(mode==='hybrid')nwCanvasPhysicalOutlines(ctx,nwParcelPresentation(scene.plan),camera,width,height,selected,hover,live);
 return architecture?.stats??null;
}
