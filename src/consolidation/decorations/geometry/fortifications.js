// geometry · fortifications
import {
  closestEdge,
} from "./gates.js";
import {
  fortDefs, fortGate, fortWall,
} from "../catalog/fortifications.js";
import {
  lineDistance, lineLerp,
} from "./lines.js";

export function fortSites(r,pts){
 const sites=[];
 for(const t of r.towers??[]){
  const a=pts[t.edge],b=pts[(t.edge+1)%pts.length];
  if(a&&b)sites.push({...t,p:lineLerp(a,b,t.t),turn:Math.atan2(b.y-a.y,b.x-a.x)*180/Math.PI});
 }
 if(r.corners)for(let i=r.closed?0:1;i<pts.length-(r.closed?0:1);i++){
  const p=pts[i],a=pts[(i+pts.length-1)%pts.length],b=pts[(i+1)%pts.length];
  const turn=Math.atan2(b.y-p.y,b.x-p.x);
  if(Math.cos(turn-Math.atan2(p.y-a.y,p.x-a.x))>.993)continue;
  if(sites.some(s=>lineDistance(p,s.p)<4.3*r.scale))continue;
  if(r.gates?.some(g=>lineDistance(p,fortGate(pts[g.edge],pts[(g.edge+1)%pts.length],g,r).center)<(r.keep?7.55:4.6)*r.scale))continue;
  sites.push({kind:r.kind==='stockade'?'lookout':'turret',variant:r.variant,p,turn:turn*180/Math.PI,auto:true});
 }
 return sites;
}

export function fortFit(r,pts){
 const sites=fortSites({...r,corners:false},pts);
 for(const [i,s] of sites.entries()){
  if(sites.slice(0,i).some(o=>lineDistance(s.p,o.p)<(fortDefs[o.kind][1]+fortDefs[s.kind][1])*.49*r.scale))return false;
  if(r.gates?.some(g=>lineDistance(s.p,fortGate(pts[g.edge],pts[(g.edge+1)%pts.length],g,r).center)<(r.keep?7.55:4.36)*r.scale))return false;
 }
 return !r.gates?.some(g=>lineDistance(pts[g.edge],pts[(g.edge+1)%pts.length])<(r.keep?10.5:5.4)*r.scale);
}

export function fortSnap(items,p,z){
 let best=null;
 for(const item of items){
  if(!fortWall(item.r.kind))continue;
  const q=closestEdge(p,item.points,item.r.closed);
  if(!q||q.d>Math.max(11/z,1.12*item.r.scale))continue;
  const a=item.points[q.edge],b=item.points[(q.edge+1)%item.points.length];
  for(const t of [0,1]){
   const vertex=t?b:a;
   if(lineDistance(p,vertex)<=Math.max(13/z,1.35*item.r.scale)){q.t=t;q.point=vertex;break}
  }
  if(!best||q.d<best.d)best={...q,item,turn:Math.atan2(b.y-a.y,b.x-a.x)*180/Math.PI};
 }
 return best;
}
