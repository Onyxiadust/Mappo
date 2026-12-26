// Fit and export use the same accepted positions as the artwork pass.
import {nwCreateStructureMeter,nwDiagnosticRecordBounds} from "mappo:native";
import {nwScatterDisplay,nwScatterPresentation} from "../forest/picking.js";
import {yardModel} from "../placement/survey-cache.js";
import {lifeSizes} from "../../decorations/catalog/sizes.js";

export function nwPngBounds(scene,{filtered=false,detail=true}={}){
 const {plan,project,appearance,scatter,palette}=scene;
 const b=filtered?{minX:Infinity,minY:Infinity,maxX:-Infinity,maxY:-Infinity}:{...plan.bounds};
 function include(x,y,r=0){
  b.minX=Math.min(b.minX,x-r);b.maxX=Math.max(b.maxX,x+r);
  b.minY=Math.min(b.minY,y-r);b.maxY=Math.max(b.maxY,y+r);
 }
 // A layer-filtered plan retains the unfiltered bounds for world-space
 // textures. Measure the remaining records without changing that plan.
 if(filtered){
  for(const [kind,rows] of [['area',plan.areas],['line',plan.roads],['line',plan.paths],['point',plan.junctions]]){
   for(const row of rows){
    const box=nwDiagnosticRecordBounds({kind,row});
    include(box.minX,box.minY);include(box.maxX,box.maxY);
   }
  }
 }
 if(detail&&project){
  const {instances}=nwScatterPresentation(scatter,project,palette,appearance?.decorations);
  if(!plan.decorOnly&&instances.length){
   const display=nwScatterDisplay(project,nwCreateStructureMeter(),0);
   for(const i of instances)include(i.x,i.y,display(i).radius);
  }
  if(!plan.hideDecor){
   // Resolve parcel anchors, independent items and edits to generated
   // decorations before measuring them. Use transformed line vertices.
   for(const item of yardModel(plan,project,scatter,instances,appearance).items){
    const {r,x,y,points,plant}=item;
    const size=lifeSizes[r.kind];
    const radius=plant?.radius??(size?Math.hypot(...size)/2:r.size)*r.scale;
    if(!points.length)include(x,y,radius);
    for(const p of points)include(p.x,p.y,r.scale);
   }
  }
 }
 return Number.isFinite(b.minX)&&Number.isFinite(b.minY)&&Number.isFinite(b.maxX)&&Number.isFinite(b.maxY)?b:{...plan.bounds};
}
