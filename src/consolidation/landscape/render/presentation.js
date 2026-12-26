// render · presentation
import {
  nwStillBase,
} from "./base.js";
import {
  vergeDensity,
} from "../ground/settings.js";
import {
  countryCoverage,
} from "../ground/coverage.js";
import {
  drawParcelYards,
} from "./yards.js";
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
} from "./terrain.js";
import {
  nwDrawScatterInstances,
} from "./scatter.js";
import {
  nwDrawWaterScene,
} from "../shore/water.js";
import {
  nwScatterPresentation,
} from "../forest/picking.js";
import {
  nwWoodSets,
} from "../forest/stands.js";
import {
  r17Carrier,
} from "../roads/carrier.js";
import {
  r19Frame,
} from "../settlement/plan.js";
import {
  yardModel,
} from "../placement/survey-cache.js";

export function nwRenderPresentation(ctx,{scene,view},{baseOwner=null,detailSpan=0,insetX=0,insetY=0,yardUI=null,selected=null,live=null,hover=null,marquee=null,overview=false,terrainMode='relief',keepRoofs=false,roofDraft=null,lighting=null,roadFinishDraft=null,mountainDraft=null,contrastOutlines=false}={}){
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
 const architecture=roofs&&view.architecture.roofDetail?nwRoofPass(scene,view,appearance,roofDraft,lighting):null;
 // Preserve the existing compositor and its exact pass order. An adapter,
 // rather than new physical geometry, owns artistic/inspection composition.
 const scatterData=!physical&&view.scatterDetail&&scene.project?
  nwScatterPresentation(scene.scatter,scene.project,scene.palette):null;
 const village=!physical&&scene.project&&view.groundDetail&&countryCoverage&&terrainMode==='relief'
  ?r19Frame(plan,scene.project,scene.appearance,scatterData?yardModel(scene.plan,scene.project,scene.scatter,scatterData.instances,scene.appearance):null,yardUI):null;
 const base=baseOwner&&!village?.draft&&!roadFinishDraft&&!mountainDraft
  ?nwStillBase(baseOwner,scene,view,detailSpan,contrastOutlines,vergeDensity):null;
 const woods=scatterData&&terrainMode==='relief'?nwWoodSets.get(scatterData.instances):null;
 nwDrawNative(ctx,plan,camera,width,height,selected,preview,hover,marquee,physical?null:scene.palette,scene.entities,decorate&&view.groundDetail?ground:null,decorate&&view.waterDetail?water:null,architecture,!physical&&view.scatterDetail&&scene.project?(target=>{
  const data=scatterData;
  if(data.instances.length)nwDrawScatterInstances(target,data.instances,scene.project,view,terrainMode==='relief'&&view.groundDetail?countryCoverage:0);
  drawParcelYards(target,scene.plan,scene.project,scene.scatter,data.instances,view,scene.appearance,yardUI,village);
 }):null,decorate&&view.roadDetail?carrier:null,overview,terrainMode,contrastOutlines,mountainView(scene,physical,appearance,mountainDraft),mountainDraft,!physical&&view.groundDetail?countryCoverage:0,woods,village,detailSpan,insetX,insetY,base);
 if(mode==='hybrid')nwCanvasPhysicalOutlines(ctx,nwParcelPresentation(scene.plan),camera,width,height,selected,hover,live);
 return architecture?.stats??null;
}
