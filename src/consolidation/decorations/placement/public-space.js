// placement · public space
import {
  NW_CANVAS_SCHEMA, nwEstateBounds, nwEstateNear,
} from "mappo:native";
import {
  freeYard,
} from "../persistence/ownership.js";
import {
  lifeSizes,
} from "../catalog/sizes.js";
import {
  lineDistance,
} from "../geometry/lines.js";
import {
  placeFarmPlots,
} from "./fields.js";
import {
  placePublicAreas,
} from "./public-areas.js";
import {
  placeStreetFurniture,
} from "./streets.js";
import {
  placeWilderness,
} from "./wilderness.js";
import {
  placeWoodlandEdges,
} from "./woodland.js";
import {
  styledDecoration,
} from "../model/styles.js";

export function placeFreeDecorations({add, appearance, bins, clear, context, existing, labels, large, lots, m, occupy, owners, plan, project, rate, visit}){
  if(!rate||appearance?.landscapeEdited)return;
  const rows=owners.get(freeYard).rows;
  for(const a of plan.areas)if(a.kind==='parcel')for(const p of a.polygons)add(nwEstateBounds(p.outer,m),.5,{ps:[p]});
  function safe(p,r){
   const {x,y}=p,b=plan.bounds;
   if(x-r<b.minX||x+r>b.maxX||y-r<b.minY||y+r>b.maxY)return false;
   const box={left:x-r,right:x+r,top:y+r,bottom:y-r};
   const nearby=new Set(large);
   if(!visit(box,key=>{for(const o of bins.get(key)??[])nearby.add(o)}))return false;
   for(const o of nearby){
    if(!nwEstateNear(box,o.bounds))continue;
    if(o.center){if(lineDistance(p,o.center)<=r+o.pad)return false}
    else if(o.line){if(!clear(p,o.line,r+o.pad,false))return false}
    else for(const poly of o.ps){
     if(!clear(p,poly.outer,r+(o.rim?.8:.22),true,o.rim?null:false)||poly.holes.some(h=>!clear(p,h,r+.22,true,null)))return false;
    }
   }
   return true;
  }
  function nearLanding(p){
   const box={left:p.x-32,right:p.x+32,bottom:p.y-32,top:p.y+32};
   let near=false;
   visit(box,key=>{
    for(const o of bins.get(key)??[])if((o.house||o.street)&&nwEstateNear(box,o.bounds)){near=true;break}
   });
   return near;
  }
  // Include the full rotating crossbar and lantern caps.
  const limit=NW_CANVAS_SCHEMA.properties.decorations.maxItems;
  function publicRadius(k,scale){
   return (k==='lantern'?1.38:Math.hypot(...lifeSizes[k])/2)*scale+.14;
  }
  function put(k,p,a,v,scale=1){
   if(rows.length>=limit)return false;
   const r=styledDecoration(k,p.x||0,p.y||0,a*180/Math.PI||0,v);
   r.scale*=scale;
   const [w,h]=lifeSizes[k],radius=publicRadius(k,r.scale);
   if(!safe(p,radius))return false;
   rows.push(r);occupy({...p,radius});return true;
  }
  const space={plan,project,existing,lots,rate,context,labels,m,large,visit,bins,clear,occupy,rows,safe,nearLanding,limit,publicRadius,put};
  placeFarmPlots(space);
  placeWoodlandEdges(space);
  placePublicAreas(space);
  placeStreetFurniture(space);
  placeWilderness(space);
}
