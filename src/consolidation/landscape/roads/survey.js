// roads · survey
import {
  lineLerp,
} from "../../decorations/geometry/lines.js";
import {
  nwEstateDistance, nwPaletteRenderBounds, nwRoadTextureFrames,
} from "mappo:native";
import {
  r17Plans,
} from "./finishes.js";
import {
  yardAnchor,
} from "../../decorations/model/records.js";

export function r17Contains(p,ring){
 let inside=false;
 for(let i=0,j=ring.length-1;i<ring.length;j=i++){
  const a=ring[j],b=ring[i];
  if((a.y>p.y)!==(b.y>p.y)&&p.x<a.x+(p.y-a.y)*(b.x-a.x)/(b.y-a.y))inside=!inside;
 }
 return inside;
}

export function r17Survey(plan,project){
 const prior=r17Plans.get(plan);
 if(prior&&prior.project===project)return prior;
 const nodes=new Map(),info=new Map(),towns=[],landmarks=[],known=new Map();
 const key=p=>p.x+','+p.y;
 for(const e of project?.world?.entities??[])if(e.kind==='building'&&e.payload?.label){
  const name=e.payload.label;
  if(/palace|citadel|castle|cathedral|noble estate|royal hall/i.test(name))known.set(e.id,'royal');
  else if(/mill|farm|barn|orchard|stable|granary/i.test(name))known.set(e.id,'farm');
 }
 for(const a of plan.areas){
  if(a.kind==='building'&&known.has(a.id)){
   const p=a.polygons[0]?.outer;if(p?.length)landmarks.push({...yardAnchor(a),type:known.get(a.id)});
  }
  if(a.kind==='settlement')for(const poly of a.polygons){
   const box=nwPaletteRenderBounds(poly.outer);towns.push({...box,poly});
  }
 }
 function join(p,r){
  const k=key(p);let list=nodes.get(k);if(!list)nodes.set(k,list=[]);list.push(r);
 }
 for(const r of plan.roads){
  if(!r.points?.length||r.incline==='footRamp'||r.footpath)continue;
  join(r.points[0],r);join(r.points.at(-1),r);
 }
 function survey(r){
  if(info.has(r.id))return info.get(r.id);
  const points=r.points,frame=nwRoadTextureFrames(points),last=frame.at(-1);
  const length=last?last.distance+last.length:0;
  const {x0,x1,y0,y1}=nwPaletteRenderBounds(points);
  const local=towns.filter(t=>x1>=t.x0&&x0<=t.x1&&y1>=t.y0&&y0<=t.y1);
  let royal=false,farm=false;
  for(const p of landmarks){
   const reach=p.type==='royal'?24:15;
   if(p.x<x0-reach||p.x>x1+reach||p.y<y0-reach||p.y>y1+reach)continue;
   if(frame.some(f=>nwEstateDistance(p,f.a,f.b)<reach)){
    if(p.type==='royal')royal=true;else farm=true;
   }
  }
  const rural=royal&&r.width>=5?'dressed':r.width>=7?'cobbles':r.width<=(farm?4:3.5)?'track':'gravel';
  const urban=royal&&r.width>=4||r.width>=7?'dressed':'cobbles';
  const cuts=[0,length];
  for(const {poly} of local)for(const ring of [poly.outer,...poly.holes]){
   for(let i=0,j=ring.length-1;i<ring.length;j=i++){
    const c=ring[j],d=ring[i],vx=d.x-c.x,vy=d.y-c.y;
    for(const {a,b,length:len,distance} of frame){
     const ux=b.x-a.x,uy=b.y-a.y,det=ux*vy-uy*vx;
     if(Math.abs(det)<1e-10)continue;
     const dx=c.x-a.x,dy=c.y-a.y,t=(dx*vy-dy*vx)/det,s=(dx*uy-dy*ux)/det;
     if(t>=0&&t<=1&&s>=0&&s<=1)cuts.push(distance+t*len);
    }
   }
  }
  function at(d){
   const f=frame.find(f=>d<=f.distance+f.length)??last;
   return f?lineLerp(f.a,f.b,Math.max(0,Math.min(1,(d-f.distance)/f.length))):points[0];
  }
  cuts.sort((a,b)=>a-b);
  const spans=[];
  for(let i=1;i<cuts.length;i++){
   const a=cuts[i-1],b=cuts[i];if(b-a<1e-6)continue;
   const p=at((a+b)/2);
   if(!local.some(({poly})=>r17Contains(p,poly.outer)&&!poly.holes.some(h=>r17Contains(p,h))))continue;
   if(spans.length&&a-spans.at(-1).b<1e-5)spans.at(-1).b=b;else spans.push({a,b});
  }
  function joinSize(p){
   let n=0;
   for(const e of nodes.get(key(p))??[])if(e.id!==r.id)n=Math.max(n,e.width/2);
   return n;
  }
  const inside=d=>spans.some(t=>d>=t.a-1e-6&&d<=t.b+1e-6);
  const result={rural,urban,length,frame,at,spans,inside,all:spans.length===1&&inside(0)&&inside(length),
   startJoin:joinSize(points[0]),endJoin:joinSize(points.at(-1))};
  info.set(r.id,result);return result;
 }
 const network={project,survey,at:p=>nodes.get(key(p))??[]};
 r17Plans.set(plan,network);return network;
}
