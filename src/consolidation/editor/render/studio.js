// render · studio
import {
  countryCoverage,
} from "../../landscape/ground/coverage.js";
import {
  decorationPreview,
} from "../../decorations/studio/preview.js";
import {
  drawParcelYards,
} from "../../camera/yards/paint.js";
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
  nwEstateSurface, nwForestPreview, nwRoofOptions, nwTerrainRoofs,
} from "mappo:native";
import {
  nwWoodland,
} from "../../landscape/forest/stands.js";
import {
  r17Carrier,
} from "../../landscape/roads/carrier.js";
import {
  r17StudioProject,
} from "../../landscape/studio/project.js";
import {
  r19Frame,
} from "../../landscape/settlement/plan.js";
import {
  r20CrownSurvey,
} from "../../landscape/forest/crowns.js";
import {
  yardModel,
} from "../../landscape/placement/survey-cache.js";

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
  drawParcelYards(target,scene.plan,entry.project,source,existing,view,entry.appearance,null,false,village);
 };
 const roadProject=wild?.project??r17StudioProject(scene);
 const street=mode==='relief'?r17Carrier(scene.plan,roadProject,styled,{camera,width:w,height:h},scene.worldId):null;
 nwDrawNative(ctx,scene.plan,camera,w,h,null,null,null,null,wild?.palette??scene.roadPalette??null,roadProject?.world?.entities??[],nwEstateSurface(styled),mode==='relief'?
  (target,bodies,depths,terraces)=>nwDrawWaterScene(target,bodies,{camera,width:w,height:h},scene.worldId,depths,terraces):null,roofs,scenery,street,false,mode,false,null,null,countryCoverage,null,false,false,0,0,0,0,null,null,mode==='relief'?woods:null,false,village);
 return {wild,styled};
}
