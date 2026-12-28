// placement · public space
import {
  NW_CANVAS_SCHEMA, nwEstateBounds, nwEstateNear,
} from "mappo:native";
import {
  freeYard,
} from "../../decorations/persistence/ownership.js";
import {
  lifeSizes,
} from "../../decorations/catalog/sizes.js";
import {
  lineDistance,
} from "../../decorations/geometry/lines.js";
import {markAutoDecoration} from "./identity.js";
import {
  nwWoodSets,
} from "../forest/stands.js";
import {
  placeFarmPlots,
} from "../../decorations/placement/fields.js";
import {
  placeHighlands,
} from "./highlands.js";
import {
  placePublicAreas,
} from "./public-areas.js";
import {
  placeRoadside,
} from "./roadside.js";
import {
  placeShoreCompanions,
} from "./companions.js";
import {
  placeStreetFurniture,
} from "./streets.js";
import {
  placeUndergrowth,
} from "./undergrowth.js";
import {
  placeWilderness,
} from "./wilderness.js";
import {
  placeWoodlandEdges,
} from "../../decorations/placement/woodland.js";
import {
  styledDecoration,
} from "../../decorations/model/styles.js";

export function placeFreeDecorations({add, appearance, bins, clear, context, existing, labels, large, lots, m, occupy, owners, plan, project, rate, visit}){
  if(!rate||appearance?.landscapeEdited)return;
  const watch=owners?.replay?.watch,clock=watch?.begin('public-space');
  try{
  const rows=owners.get(freeYard).rows,bankCompanions=[];
  for(const a of plan.areas)if(a.kind==='parcel')for(const p of a.polygons)add(nwEstateBounds(p.outer,m),.5,{ps:[p]});
  function nearShoreRim(p){
   const box={left:p.x-6,right:p.x+6,top:p.y+6,bottom:p.y-6};
   const edges=new Set(large);
   visit(box,key=>{for(const o of bins.get(key)??[])if(o.rim)edges.add(o)});
   for(const o of edges)if(o.rim&&nwEstateNear(box,o.bounds))
    for(const poly of o.ps)if([poly.outer,...poly.holes].some(ring=>!clear(p,ring,6,true,null)))return true;
   return false;
  }
  function safe(p,r,forest=null,shore=null){
   const {x,y}=p,b=plan.bounds;
   if(x-r<b.minX||x+r>b.maxX||y-r<b.minY||y+r>b.maxY)return false;
   const padding=forest?Math.max(forest.roadClearanceMetres,forest.pathClearanceMetres,
    forest.buildingClearanceMetres,forest.waterClearanceMetres):0;
   const reach=r+padding;
   const box={left:x-reach,right:x+reach,top:y+reach,bottom:y-reach};
   const nearby=new Set();
   for(const o of large)if(nwEstateNear(box,o.bounds))nearby.add(o);
   if(!visit(box,key=>{
    for(const o of bins.get(key)??[])if(nwEstateNear(box,o.bounds))nearby.add(o);
   }))return false;
   for(const o of nearby){
    if(o.center){if(lineDistance(p,o.center)<=r+o.pad)return false}
    else if(o.line){
     const extra=forest&&(o.street||o.access)?Math.max(0,(o.street?forest.roadClearanceMetres:forest.pathClearanceMetres)-.45):0;
     if(!clear(p,o.line,r+o.pad+extra,false))return false;
    }else for(const poly of o.ps){
     if(shore&&o.water){
      // Check the entire rotated footprint against its intended surface.
      // An island is dry. The wet side cannot enter a hole or a second
      // body. The same obstacle grid still protects bridges and approaches.
      const radius=r+.09;
      if(shore.wet&&poly===shore.poly)continue;
      if(!clear(p,poly.outer,radius,true,false)&&!poly.holes.some(h=>clear(p,h,radius,true,true)))return false;
      continue;
     }
     const gap=forest&&o.house?forest.buildingClearanceMetres:forest&&o.water?forest.waterClearanceMetres:.22;
     if(!clear(p,poly.outer,r+(o.rim?.8:gap),true,o.rim?null:false)||poly.holes.some(h=>!clear(p,h,r+gap,true,null)))return false;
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
  function put(k,p,a,v,scale=1,...slot){
   if(rows.length>=limit)return false;
   const r=styledDecoration(k,p.x||0,p.y||0,a*180/Math.PI||0,v);
   r.scale*=scale;
   const [w,h]=lifeSizes[k],radius=publicRadius(k,r.scale);
   if(!safe(p,radius))return false;
   rows.push(markAutoDecoration(r,...slot));occupy({...p,radius});return true;
  }
  // Portable saves canonicalize record order. Process numeric ordinals
  // before reserving space, so a lexicographic reorder cannot move a stop.
  function roadOrder(a,b){
   return Number(a.slice(a.lastIndexOf(':')+1))-Number(b.slice(b.lastIndexOf(':')+1))||(a<b?-1:a>b?1:0);
  }
  const stableRoads=plan.roads.slice().sort((a,b)=>roadOrder(a.id,b.id));
  const towns=plan.areas.filter(e=>e.kind==='settlement').flatMap(e=>e.polygons);
  const openGround=(p,r,forest=null)=>safe(p,r,forest)&&towns.every(poly=>clear(p,poly.outer,r,true,false));
  // The public-area pass queues companions. Every later pass reserves
  // its footprint before we try those companions against the dry bank.
  const woods=nwWoodSets.get(existing);
  const space={replay:owners?.replay,plan,project,existing,lots,rate,context,labels,m,large,visit,bins,clear,occupy,markFree:markAutoDecoration,
    rows,safe,nearLanding,limit,publicRadius,put,bankCompanions,nearShoreRim,stableRoads,roadOrder,openGround,towns,add};
  placeFarmPlots(space);
  placeWoodlandEdges(space);
  const shore=watch?.begin('shore-placement');
  try{placePublicAreas(space)}finally{if(shore)watch.end(shore)}
  placeStreetFurniture(space);
  placeRoadside({...space,planting:woods?.planting});
  placeHighlands(space);
  placeWilderness(space);
  const guards=new Set();
  if((woods||bankCompanions.length)&&rows.length<limit){
   for(const lock of project?.world?.policies?.locks??[])guards.add(lock.targetId);
   for(const rule of project?.world?.policies?.rules??[])if(rule.decision==='deny')guards.add(rule.targetId);
   for(const rel of project?.world?.relations??[])if(guards.has(rel.id)){guards.add(rel.sourceId);guards.add(rel.targetId)}
   for(const a of plan.areas)if(guards.has(a.id)&&a.kind==='region')
    for(const poly of a.polygons)add(nwEstateBounds(poly.outer,m),.5,{ps:[poly]});
  }
  if(woods&&rows.length<limit)placeUndergrowth({...space,woods,guards});
  placeShoreCompanions({bankCompanions,rows,limit,guards});
  }finally{if(clock)watch.end(clock)}
}
