// geometry · gates
import {
  fortWall,
} from "../catalog/fortifications.js";
import {
  isBorder, lineDistance, lineLerp,
} from "./lines.js";

export function edgeFoot(p,a,b){
 const x=b.x-a.x,y=b.y-a.y,t=Math.min(1,Math.max(0,((p.x-a.x)*x+(p.y-a.y)*y)/(x*x+y*y||1)));
 const point=lineLerp(a,b,t);
 return {point,t,d:lineDistance(point,p)};
}

export function closestEdge(p,pts,closed){
 let best=null;
 for(let i=0;i<pts.length-(closed?0:1);i++){
  const q=edgeFoot(p,pts[i],pts[(i+1)%pts.length]);
  if(!best||q.d<best.d)best={...q,edge:i};
 }
 return best;
}

export function gateBlocks(r,pts,q){
 const gate=r.gates?.find(g=>g.edge===q.edge);
 if(!gate)return false;
 const gap=gateSpan(pts[q.edge],pts[(q.edge+1)%pts.length],gate.t,r.scale*(fortWall(r.kind)?r.keep?3.25:2.26:1));
 return lineDistance(q.point,gap.center)<lineDistance(gap.a,gap.center)+.22*r.scale;
}

export function lineSnap(items,p,z,skip){
 let vertex,edge;
 for(const i of items){
  if(!i.line||i===skip)continue;
  for(const q of i.points){
   const d=lineDistance(p,q);
   if(d*z<=10&&(!vertex||d<vertex.d))vertex={point:q,d};
  }
  if(vertex)continue;
  const hit=closestEdge(p,i.points,i.r.closed);
  if(hit&&hit.d*z<=7&&(!edge||hit.d<edge.d)&&!gateBlocks(i.r,i.points,hit))edge=hit;
 }
 return vertex||edge;
}

export function gateOK(r){
 if(!r.gates)return true;
 const count=r.points.length-(r.closed?0:1);
 return Object.hasOwn(r,'closed')&&!isBorder(r.kind)&&r.gates.length>0&&new Set(r.gates.map(g=>g.edge)).size===r.gates.length&&
 r.gates.every(g=>Number.isInteger(g.edge)&&g.edge>=0&&g.edge<count&&g.t>0&&g.t<1);
}

export function gateSpan(a,b,t,scale){
 const len=lineDistance(a,b),w=Math.min(.92*scale/len,.39),mid=Math.min(1-w,Math.max(w,t));
 return {a:lineLerp(a,b,mid-w),b:lineLerp(a,b,mid+w),center:lineLerp(a,b,mid),mid};
}
