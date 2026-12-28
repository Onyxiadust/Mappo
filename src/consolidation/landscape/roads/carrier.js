// roads · carrier
import {r17Banks} from './banks.js';
import {
  lineDistance,
} from "../../decorations/geometry/lines.js";
import {
  nwAppearanceLayers, nwDrawCarrier, xy,
} from "mappo:native";
import {
  r17Default, r17Overrides,
} from "./finishes.js";
import {
  r17Edges,
} from "./kerbs.js";
import {
  r17Join,
} from "./junctions.js";
import {
  r17Paint,
} from "./surface.js";
import {
  r17Survey,
} from "./survey.js";

export function r17TownMask(c,view,q,road,extend){
 const z=view.camera.zoom;
 c.beginPath();
 for(const {a,b} of q.spans){
  const lo=a<=1e-6?-road.width:a-extend,hi=b>=q.length-1e-6?q.length+road.width:b+extend;
  if(hi<=lo)continue;
  for(const f of q.frame){
   const start=Math.max(lo,f.distance===0?lo:f.distance),end=Math.min(hi,f.distance+f.length>=q.length?hi:f.distance+f.length);
   if(end<=start)continue;
   const u=Math.cos(f.angle),v=-Math.sin(f.angle),w=road.width*z*.56+1,p=xy(f.a,view);
   const point=(d,side)=>({x:p.x+u*z*(d-f.distance)-side*v*w,y:p.y+v*z*(d-f.distance)+side*u*w});
   const A=point(start,-1),B=point(end,-1),C=point(end,1),D=point(start,1);
   c.moveTo(A.x,A.y);c.lineTo(B.x,B.y);c.lineTo(C.x,C.y);c.lineTo(D.x,D.y);c.closePath();
   if(end<hi&&hi-end>w/z){
    const e=xy(f.b,view);c.moveTo(e.x+w,e.y);c.arc(e.x,e.y,w,0,Math.PI*2);c.closePath();
   }
  }
 }
 c.clip();
}

export function r17Carrier(plan,project,state,view,worldId,appearance=null,draft=null){
 let network;
 const override=r17Overrides(state),get=id=>draft?.ids.has(id)?draft.value:override?.get(id);
 const force=id=>{const value=get(id);return !!value&&value.surface!=='auto'};
 function carrier(ctx,record,kind,incident){
  if(kind!=='road'&&kind!=='junction'){
   const family=kind==='path'?'path':'bridge.'+(record.appearance??'wood');
   return nwAppearanceLayers(ctx,appearance,family,record.id,view,options=>nwDrawCarrier(ctx,record,kind,view,worldId,incident,options));
  }
  network??=r17Survey(plan,project);
  const crossing=kind==='junction';
  const arms=crossing?(incident?.length?incident:network.at(record.position)).filter(r=>r.incline!=='footRamp'&&!r.footpath):[];
  const road=crossing?arms.reduce((a,b)=>!a||a.width<b.width||a.width===b.width&&a.id>b.id?b:a,null):record;
  if(!road)return false;
  const q=network.survey(road),manual=get(road.id)??r17Default;
  const inTown=crossing?q.inside(lineDistance(record.position,road.points[0])<1e-5?0:q.length):q.all;
  const surface=manual.surface!=='auto'?manual.surface:inTown?q.urban:q.rural;
  const style={surface,weathering:manual.weathering,startJoin:q.startJoin,endJoin:q.endJoin};
  if(crossing)style.forRoad=r=>{
   const part=network.survey(r),v=get(r.id)??r17Default;
   const d=lineDistance(record.position,r.points[0])<1e-5?0:part.length;
   return {surface:v.surface!=='auto'?v.surface:part.inside(d)?part.urban:part.rural,
    weathering:v.weathering,startJoin:part.startJoin,endJoin:part.endJoin};
  };
  const draw=(options={})=>{
   if(manual.surface==='auto'&&Object.keys(options).length)return nwDrawCarrier(ctx,record,kind,view,worldId,incident,options);
   if(crossing)return r17Join(ctx,record,view,worldId,arms,style);
   const ok=r17Paint(ctx,record,view,worldId,style);
   if(!ok||manual.surface!=='auto'||q.all||!q.spans.length||q.urban===q.rural)return ok;
   const fade=Math.min(3,road.width*.54),isDetail=view.camera.zoom>=2;
   for(const [offset,alpha] of isDetail?[[fade,.21],[fade*.4,.36],[-fade*.28,.54],[-fade*.86,1]]:[[0,1]]){
    ctx.save();
    try{
     r17TownMask(ctx,view,q,road,offset);ctx.globalAlpha*=alpha;
     r17Paint(ctx,record,view,worldId,{...style,surface:q.urban});
    }finally{ctx.restore()}
   }
   return true;
  };
  return appearance?nwAppearanceLayers(ctx,appearance,'road',road.id,view,draw):draw();
 }
 carrier.force=force;
 carrier.banks=(ctx,roads,terraces,xy,offscreen,styled)=>{
  network??=r17Survey(plan,project);
  return r17Banks(ctx,roads,terraces,plan.paths,network,view,xy,offscreen,get,styled);
 };
 carrier.verges=(ctx,amount)=>{network??=r17Survey(plan,project);r17Edges(ctx,plan,network,view,amount,get)};
 return carrier;
}
