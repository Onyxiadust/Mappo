// geometry · lines
import {
  blooms,
} from "../art/garden.js";
import {
  cargoLine,
} from "../catalog/trade.js";
import {
  closestEdge, gateOK, gateSpan,
} from "./gates.js";
import {
  decorParcel,
} from "../editing/parcel.js";
import {
  farmLine,
} from "../catalog/farms.js";
import {
  fortFit,
} from "./fortifications.js";
import {
  fortWall,
} from "../catalog/fortifications.js";
import {
  nwCreateStructureMeter, nwGeoSegment, nwGeometryPointLocation,
} from "mappo:native";
import {
  wildLine, wildLines,
} from "../catalog/wilderness.js";
import {
  yardObject,
} from "../model/records.js";

export const linearDecor=new Set([...wildLines,'curtain','stockade','ridgecamp','bullseye','colonnade','gravestone','crate','cask','orchardrow','ditch','vineyard','bunting','bollard',...blooms,'lantern','stone','rail','picket','corner','hedge','flowers']);

export const isBorder=k=>wildLine(k)||cargoLine(k)||farmLine(k)||k==='bunting'||k==='bollard'||k==='lantern'||blooms.includes(k)||k==='hedge'||k==='flowers';

export const lineDistance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);

export const lineLerp=(a,b,t)=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t});

export function lineEdges(points,loop){
 return loop?[...points,points[0]]:points;
}

export function lineControls(item){
 if(item.line)return item.points;
 if(item.fence)return item.points.slice(0,2);
 // Thin dense artwork samples for legacy beds without changing their saved shape.
 const a=item.points;
 if(a.length<=6)return a;
 return Array.from({length:6},(_,j)=>a[Math.round(j*(a.length-1)/5)]);
}

export function lineParcel(plan,points,loop){
 if(!points.length)return null;
 const lot=decorParcel(plan,points[0]);
 if(!lot)return null;
 const m=nwCreateStructureMeter(),path=lineEdges(points,loop);
 for(let j=1;j<path.length;j++){
  const a=path[j-1],b=path[j];
  if(nwGeometryPointLocation(b,lot.polygons,m)==='outside')return null;
  const ts=[0,1],dx=b.x-a.x,dy=b.y-a.y,d=dx*dx+dy*dy;
  if(!d)continue;
  for(const poly of lot.polygons)for(const ring of [poly.outer,...poly.holes])for(let i=0;i<ring.length;i++){
   const u=ring[i],v=ring[(i+1)%ring.length],rel=nwGeoSegment(a,b,u,v,m);
   if(rel==='cross')return null;
   if(rel!=='disjoint')for(const p of [u,v]){
    const t=((p.x-a.x)*dx+(p.y-a.y)*dy)/d;
    if(t>0&&t<1)ts.push(t);
   }
  }
  ts.sort((x,y)=>x-y);
  for(let i=1;i<ts.length;i++)if(ts[i]>ts[i-1]&&nwGeometryPointLocation(lineLerp(a,b,(ts[i]+ts[i-1])/2),lot.polygons,m)==='outside')return null;
 }
 return lot;
}

export const lineLimit=256;

export function validLine(r){
 if(!linearDecor.has(r.kind)||r.points.length<(r.closed?3:2)||r.points.length>lineLimit)return false;
 let length=0;
 const chain=lineEdges(r.points,r.closed);
 for(let j=1;j<chain.length;j++){
  const d=lineDistance(chain[j],chain[j-1]);
  if(d<.001)return false;
  length+=d;
 }
 return length<=100000;
}

export function makeLine(kind,pts,closed,anchor,prior={}){
 const x=pts.reduce((a,p)=>a+p.x,0)/pts.length,y=pts.reduce((a,p)=>a+p.y,0)/pts.length;
 const turn=prior.turn??0,scale=prior.scale??1,t=turn*Math.PI/180,c=Math.cos(t)/scale,s=Math.sin(t)/scale;
 const points=pts.map(p=>({x:(p.x-x)*c+(p.y-y)*s||0,y:(p.y-y)*c-(p.x-x)*s||0}));
 const size=Math.max(.01,Math.min(512,...points.map(p=>2*Math.hypot(p.x,p.y))));
 const r={kind,x:x-anchor.x||0,y:y-anchor.y||0,turn,scale,size,closed,points};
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
