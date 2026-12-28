// render · studio
import {nwLedgerMeasure} from '../diagnostics/ledger.js';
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

export function nwDrawStudioScene(scene,ctx,camera,w,h,mode,density=70,timing={}){
 const watch=nwLedgerMeasure.watch,span=watch?.begin('studio-prepare');
 const start=performance.now();
 try{
 const styled=scene.propertyCanvas;
 const roofs=styled?nwTerrainRoofs(styled,{camera,width:w,height:h,architecture:nwRoofOptions()},scene.worldId):null;
 const wild=nwForestPreview(scene);
 const source=scene.forestDrafts??wild;
 let probes=null;
 let entry=decorationPreview.get(scene);
 if(!entry||entry.density!==density||entry.source!==source||entry.plan!==scene.plan||
    entry.forest!==wild||entry.styled!==styled||entry.bytes!==scene.bytes){
  watch?.step(span,'studio-plant');
  const planting=performance.now();
  const doc=scene.bytes&&!wild?.project?JSON.parse(new TextDecoder().decode(scene.bytes)):null;
  const project=wild?.project??doc?.project,canvas={...(styled??doc?.canvas),decorationDensity:density};
  const scatter=wild?.sources?.length?{format:'mappo-scatter-state',formatVersion:1,requiredDomains:[NW_SCATTER_DOMAIN],sources:wild.sources}:null;
  const presentation={};
  // A bounded scratch buffer of four numbers per test. Exhaustion simply
  // returns to the exact placement predicate. It never limits placements.
  probes={lots:new Map(),remaining:131072,record:true};
  const planted=nwPlantTrees({scatter,canvas,project,palette:wild?.palette},null,false,{studio:true,preview:true,presentation,probes});
  probes.record=false;
  const appearance=planted.canvas;
  const {instances}=nwScatterPresentation(planted.scatter,project,wild?.palette,appearance.decorations,presentation);
  timing.plant=performance.now()-planting;
  // Never reuse the companion planting pass as the final yard layout.
  // Its planting mask and the final forest's collision set are different.
  entry={density,source,project,appearance,instances,plan:scene.plan,forest:wild,styled,bytes:scene.bytes};
  decorationPreview.set(scene,entry);
 }
 const existing=entry.instances,woods=mode==='relief'?nwWoodSets.get(existing):null;
 watch?.step(span,'studio-yards');
 if(!entry.yards){
  const survey=performance.now();
  entry.yards=yardModel(scene.plan,entry.project,source,existing,entry.appearance,true,probes);
  timing.yards=performance.now()-survey;
 }else timing.reuse=1;
 const village=mode==='relief'&&countryCoverage&&entry.project?
  (entry.village??=r19Frame(scene.plan,entry.project,entry.appearance,entry.yards,null)):null;
 const scenery=target=>{
  const view={camera,width:w,height:h,studioTiming:timing};
  // Taper only shrinks built-in crowns. Stamps may warp beyond their
  // nominal radius, so leave those to the full mesh-aware renderer.
  const z=camera.zoom,visible=[];
  for(const item of existing){
   if(item.appearance.kind!=='stamp'){
    const x=(item.x-camera.x)*z+w/2,y=(item.y-camera.y)*z+h/2,r=item.radius*z+2;
    if(x+r<0||x-r>w||y+r<0||y-r>h)continue;
   }
   visible.push(item);
  }
  timing.culled=existing.length-visible.length;
  if(visible.length)nwDrawScatterInstances(target,visible,entry.project,view,mode==='relief'?countryCoverage:0);
  drawParcelYards(target,scene.plan,entry.project,source,existing,view,entry.appearance,null,false,village??{data:entry.yards});
 };
 watch?.step(span,'studio-prepare');
 const roadProject=wild?.project??r17StudioProject(scene);
 const street=mode==='relief'?r17Carrier(scene.plan,roadProject,styled,{camera,width:w,height:h},scene.worldId):null;
 const drawing=performance.now();
 nwDrawNative(ctx,scene.plan,camera,w,h,null,null,null,null,wild?.palette??scene.roadPalette??null,roadProject?.world?.entities??[],nwEstateSurface(styled),mode==='relief'?
  (target,bodies,depths,terraces)=>nwDrawWaterScene(target,bodies,{camera,width:w,height:h},scene.worldId,depths,terraces):null,roofs,scenery,street,false,mode,false,null,null,countryCoverage,null,false,false,0,0,0,0,null,null,mode==='relief'?woods:null,false,village);
 timing.draw=performance.now()-drawing;
 timing.total=performance.now()-start;
 watch?.studio('local',timing);
 return {wild,styled};
 }finally{if(span)watch.end(span);}
}
