// render · export
import {
  nwCreateStructureMeter,
} from "mappo:native";
import {
  nwScatterDisplay, nwScatterPresentation,
} from "../forest/picking.js";

export function nwPngBounds(scene){
 const b={...scene.plan.bounds};
 if(scene.scatter){
  const display=nwScatterDisplay(scene.project,nwCreateStructureMeter(),0);
  for(const i of nwScatterPresentation(scene.scatter,scene.project,scene.palette).instances){
   const r=display(i).radius;
   b.minX=Math.min(b.minX,i.x-r);b.maxX=Math.max(b.maxX,i.x+r);
   b.minY=Math.min(b.minY,i.y-r);b.maxY=Math.max(b.maxY,i.y+r);
  }
 }
 return b;
}
