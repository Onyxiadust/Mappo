// presentation · preview-scene.js
import {
  mountainView,
} from "./terrace-style.js";
import {
  nwAppearanceLayers, nwAppearanceWaterLayers, nwCanvasContext, nwCanvasPhysicalArea, nwCanvasPhysicalOutlines,
  nwCanvasPhysicalPlan, nwDrawCarrier, nwDrawGroundSurface, nwDrawScatter, nwGroundFill, nwMatchingPlan,
  nwParcelPresentation, nwRoofPass,
} from "mappo:native";
import {
  nwDrawNative,
} from "./native.js";
import {
  nwDrawWaterScene,
} from "./water.js";

export function nwRenderPresentation(ctx,{scene,view},{selected=null,live=null,hover=null,marquee=null,overview=false,terrainMode='relief',keepRoofs=false,roofDraft=null,lighting=null,mountainDraft=null,contrastOutlines=false}={}){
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
 const carrier=(target,record,kind,incident)=>{const source=kind==='junction'?(incident??[]).slice().sort((a,b)=>a.id<b.id?-1:1)[0]:record,family=kind==='junction'||kind==='road'?'road':kind==='path'?'path':'bridge.'+(record.appearance??'wood');return nwAppearanceLayers(target,appearance,family,source?.id,view,options=>nwDrawCarrier(target,record,kind,view,scene.worldId,incident,options));};
 const architecture=roofs&&view.architecture.roofDetail?nwRoofPass(scene,view,appearance,roofDraft,lighting):null;
 // Preserve the existing compositor and its exact pass order. An adapter,
 // rather than new physical geometry, owns artistic/inspection composition.
 nwDrawNative(ctx,plan,camera,width,height,selected,preview,hover,marquee,physical?null:scene.palette,scene.entities,decorate&&view.groundDetail?ground:null,decorate&&view.waterDetail?water:null,architecture,!physical&&view.scatterDetail&&scene.scatter&&scene.project?((target)=>nwDrawScatter(target,scene.scatter,scene.project,scene.palette,view)):null,decorate&&view.roadDetail?carrier:null,overview,terrainMode,contrastOutlines,mountainView(scene,physical,appearance,mountainDraft),mountainDraft);
 if(mode==='hybrid')nwCanvasPhysicalOutlines(ctx,nwParcelPresentation(scene.plan),camera,width,height,selected,hover,live);
 return architecture?.stats??null;
}
