// editing · lines
import {
  blooms,
} from "../../decorations/art/garden.js";
import {
  cargoLine,
} from "../../decorations/catalog/trade.js";
import {
  closestEdge, gateOK, gateSpan,
} from "../../decorations/geometry/gates.js";
import {
  farmLine,
} from "../../decorations/catalog/farms.js";
import {
  fortFit,
} from "../../decorations/geometry/fortifications.js";
import {
  fortWall,
} from "../../decorations/catalog/fortifications.js";
import {
  lineLerp, validLine,
} from "../../decorations/geometry/lines.js";
import {
  wildLine,
} from "../../decorations/catalog/wilderness.js";
import {
  yardObject,
} from "../../decorations/model/records.js";

export function makeLine(kind,pts,closed,anchor,prior={}){
 const x=pts.reduce((a,p)=>a+p.x,0)/pts.length,y=pts.reduce((a,p)=>a+p.y,0)/pts.length;
 const turn=prior.turn??0,scale=prior.scale??1,t=turn*Math.PI/180,c=Math.cos(t)/scale,s=Math.sin(t)/scale;
 const points=pts.map(p=>({x:(p.x-x)*c+(p.y-y)*s||0,y:(p.y-y)*c-(p.x-x)*s||0}));
 const size=Math.max(.01,Math.min(512,...points.map(p=>2*Math.hypot(p.x,p.y))));
 const r={kind,x:x-anchor.x||0,y:y-anchor.y||0,turn,scale,size,closed,points};
 if(prior.groundDetail!==undefined)r.groundDetail=prior.groundDetail;
 if(kind==='ruins'&&prior.deterioration!==undefined)r.deterioration=prior.deterioration;
 if(wildLine(kind)||fortWall(kind)||cargoLine(kind)||farmLine(kind)||kind==='bunting'||kind==='bollard'){
  r.variant=prior.variant??1;if(prior.fabric)r.fabric=prior.fabric;
 }
 if(kind==='lantern'&&prior.variant!==undefined)r.variant=prior.variant;
 if(blooms.includes(kind))r.variant=prior.variant??1;
 if(prior.gates){
  if(pts.length===prior.points.length){
   const gates=prior.gates.filter(g=>g.edge<pts.length-(closed?0:1));
   if(gates.length)r.gates=gates;
  }else{
   const old=yardObject('',anchor,prior,0).points;
   r.gates=prior.gates.map(g=>{
    const p=gateSpan(old[g.edge],old[(g.edge+1)%old.length],g.t,scale*(fortWall(kind)?prior.keep?3.25:2.26:1)).center;
    const q=closestEdge(p,pts,closed);
    return {edge:q.edge,t:Math.max(.001,Math.min(.999,q.t))};
   });
  }
 }
 if(fortWall(kind)){
  for(const key of ['flip','corners','keep'])if(prior[key])r[key]=true;
  if(prior.towers?.length){
   const old=yardObject('',anchor,prior,0).points;
   r.towers=prior.towers.map(t=>{
    if(pts.length===old.length&&t.edge<pts.length-(closed?0:1))return t;
    const hit=closestEdge(lineLerp(old[t.edge],old[(t.edge+1)%old.length],t.t),pts,closed);
    return {...t,edge:hit.edge,t:hit.t};
   });
  }
  if(!fortFit(r,pts))return null;
 }
 return validLine(r)&&gateOK(r)?r:null;
}
