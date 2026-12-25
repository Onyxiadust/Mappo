// render · export
import {
  nwCreateStructureMeter,
} from "mappo:native";
import {
  nwScatterDisplay, nwScatterPresentation,
} from "../forest/picking.js";

export function nwPngBounds(scene){
 const b={...scene.plan.bounds};
 // A planted crown can extend beyond the physical map and is no longer
 // represented by the scatter bounds. Include it in the overview fit.
 for(const row of scene.appearance?.decorations??[]){
  if(row.kind!=='shrub'&&row.kind!=='oak'&&row.kind!=='spruce')continue;
  const r=row.size*row.scale*(row.kind==='spruce'?.5:1);
  b.minX=Math.min(b.minX,row.x-r);b.maxX=Math.max(b.maxX,row.x+r);
  b.minY=Math.min(b.minY,row.y-r);b.maxY=Math.max(b.maxY,row.y+r);
 }
 if(scene.scatter){
  const display=nwScatterDisplay(scene.project,nwCreateStructureMeter(),0);
  for(const i of nwScatterPresentation(scene.scatter,scene.project,scene.palette,scene.appearance?.decorations).instances){
   const r=display(i).radius;
   b.minX=Math.min(b.minX,i.x-r);b.maxX=Math.max(b.maxX,i.x+r);
   b.minY=Math.min(b.minY,i.y-r);b.maxY=Math.max(b.maxY,i.y+r);
  }
 }
 return b;
}
