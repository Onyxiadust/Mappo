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
  NW_SCATTER_DOMAIN, nwEstateSurface, nwForestPreview, nwRoofOptions, nwTerrainRoofs,
} from "mappo:native";
import {
  nwWoodSets,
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
  nwScatterPresentation,
} from "../../landscape/forest/picking.js";
import {nwPlantTrees} from "../../landscape/forest/trees.js";
import {
  yardModel,
} from "../../landscape/placement/survey-cache.js";

export function nwDrawStudioScene(scene,ctx,camera,w,h,mode,density=70){
 const styled=scene.propertyCanvas;
 const roofs=styled?nwTerrainRoofs(styled,{camera,width:w,height:h,architecture:nwRoofOptions()},scene.worldId):null;
 const wild=nwForestPreview(scene);
 const source=scene.forestDrafts??wild;
 let entry=decorationPreview.get(scene);
 if(!entry||entry.density!==density||entry.source!==source){
  const doc=scene.bytes&&!wild?.project?JSON.parse(new TextDecoder().decode(scene.bytes)):null;
  const project=wild?.project??doc?.project,canvas={...(styled??doc?.canvas),decorationDensity:density};
  const scatter=wild?.sources?.length?{format:'mappo-scatter-state',formatVersion:1,requiredDomains:[NW_SCATTER_DOMAIN],sources:wild.sources}:null;
  const planted=nwPlantTrees({scatter,canvas,project,palette:wild?.palette},null,false,{studio:true,preview:true});
  const appearance=planted.canvas;
  const {instances}=nwScatterPresentation(planted.scatter,project,wild?.palette,appearance.decorations);
  entry={density,source,project,appearance,instances};
  decorationPreview.set(scene,entry);
 }
 const existing=entry.instances,woods=mode==='relief'?nwWoodSets.get(existing):null;
 const village=mode==='relief'&&countryCoverage&&entry.project?
  r19Frame(scene.plan,entry.project,entry.appearance,yardModel(scene.plan,entry.project,source,existing,entry.appearance),null):null;
 const scenery=target=>{
  const view={camera,width:w,height:h};
  if(existing.length)nwDrawScatterInstances(target,existing,entry.project,view,mode==='relief'?countryCoverage:0);
  drawParcelYards(target,scene.plan,entry.project,source,existing,view,entry.appearance,null,false,village);
 };
 const roadProject=wild?.project??r17StudioProject(scene);
 const street=mode==='relief'?r17Carrier(scene.plan,roadProject,styled,{camera,width:w,height:h},scene.worldId):null;
 nwDrawNative(ctx,scene.plan,camera,w,h,null,null,null,null,wild?.palette??scene.roadPalette??null,roadProject?.world?.entities??[],nwEstateSurface(styled),mode==='relief'?
  (target,bodies,depths,terraces)=>nwDrawWaterScene(target,bodies,{camera,width:w,height:h},scene.worldId,depths,terraces):null,roofs,scenery,street,false,mode,false,null,null,countryCoverage,null,false,false,0,0,0,0,null,null,mode==='relief'?woods:null,false,village);
 return {wild,styled};
}
