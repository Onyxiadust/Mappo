// studio · preview
import {
  countryCoverage, countryDefault,
} from "../ground/coverage.js";
import {
  decorationPreview,
} from "../../decorations/studio/preview.js";
import {
  drawParcelYards,
} from "../render/yards.js";
import {
  nwDrawNative,
} from "../render/terrain.js";
import {
  nwDrawScatterInstances,
} from "../render/scatter.js";
import {
  nwDrawWaterScene,
} from "../shore/water.js";
import {
  nwEstateSurface, nwFitCamera, nwForestPreview, nwRoofOptions, nwTerrainRoofs,
} from "mappo:native";
import {
  nwWoodland,
} from "../forest/stands.js";
import {
  r17Carrier,
} from "../roads/carrier.js";
import {
  r17StudioProject,
} from "./project.js";
import {
  r19Frame,
} from "../settlement/plan.js";
import {
  r20CrownSurvey,
} from "../forest/crowns.js";
import {
  vergeDensity,
} from "../ground/settings.js";
import {
  yardModel,
} from "../placement/survey-cache.js";

export function nwDrawStudioScene(scene,ctx,camera,w,h,mode,density=70){
 const styled=scene.propertyCanvas;
 const roofs=styled?nwTerrainRoofs(styled,{camera,width:w,height:h,architecture:nwRoofOptions()},scene.worldId):null;
 const wild=nwForestPreview(scene);
 const woods=wild?nwWoodland(wild.instances,wild.sources,wild.palette,wild.forestLayers,scene.plan.areas):null;
 r20CrownSurvey(woods,wild?.project);
 let entry=decorationPreview.get(scene);
  if(!entry||entry.density!==density){
   const doc=scene.bytes&&!wild?.project?JSON.parse(new TextDecoder().decode(scene.bytes)):null;
   entry={density,project:wild?.project??doc?.project,appearance:{...(styled??doc?.canvas),decorationDensity:density}};
   decorationPreview.set(scene,entry);
  }
 const source=scene.forestDrafts??wild,existing=wild?.instances??[];
 const village=mode==='relief'&&countryCoverage&&entry.project?
  r19Frame(scene.plan,entry.project,entry.appearance,yardModel(scene.plan,entry.project,source,existing,entry.appearance),null):null;
 const scenery=target=>{
  const view={camera,width:w,height:h};
  if(wild)nwDrawScatterInstances(target,wild.instances,wild.project,view,mode==='relief'?countryCoverage:0);
  drawParcelYards(target,scene.plan,entry.project,source,existing,view,entry.appearance,null,village);
 };
 const roadProject=wild?.project??r17StudioProject(scene);
 const street=mode==='relief'?r17Carrier(scene.plan,roadProject,styled,{camera,width:w,height:h},scene.worldId):null;
 nwDrawNative(ctx,scene.plan,camera,w,h,null,null,null,null,wild?.palette??scene.roadPalette??null,roadProject?.world?.entities??[],nwEstateSurface(styled),mode==='relief'?
  (target,bodies,depths,terraces)=>nwDrawWaterScene(target,bodies,{camera,width:w,height:h},scene.worldId,depths,terraces):null,roofs,scenery,street,false,mode,false,null,null,countryCoverage,mode==='relief'?woods:null,village);
 return {wild,styled};
}

export function nwStudioOverview(scene,{w,h,mode,camera,density,detail=100,coverage=countryDefault}){
 countryCoverage=coverage;
 vergeDensity=detail;
 const image=new OffscreenCanvas(w,h),x=scene.recipe.width/2,y=scene.recipe.height/2;
 camera??=nwFitCamera({minX:-x,maxX:x,minY:-y,maxY:y},w,h);
 nwDrawStudioScene(scene,image.getContext('2d'),camera,w,h,mode,density);
 return image.transferToImageBitmap();
}
