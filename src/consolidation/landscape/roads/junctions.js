// roads · junctions
import {
  nwRoadTextureFrames, pattern, xy,
} from "mappo:native";
import {
  r17Bases, r17Brush,
} from "./textures.js";

export function r17Join(ctx,record,view,worldId,incident,style){
 if(!incident.length)return false;
 if(!Object.hasOwn(r17Bases,style.surface))return false;
 if(incident.length===1)return true;
 const z=view.camera.zoom;
 const p=xy(record.position,view);
 const radius=incident.reduce((n,r)=>Math.max(n,r.width*.5*z),0);
 if(radius<2.25)return true;
 const arms=[],tau=Math.PI*2;
 for(const road of incident){
  const frames=nwRoadTextureFrames(road.points);
  if(!frames.length)continue;
  const first=frames[0],start=first.a.x===record.position.x&&first.a.y===record.position.y;
  const frame=start?first:frames.at(-1),sign=start?1:-1;
  const u=Math.cos(frame.angle),v=-Math.sin(frame.angle);
  const axis=Math.cos(first.angle)<-.000001||Math.abs(Math.cos(first.angle))<=.000001&&Math.sin(first.angle)>0?-1:1;
  const phase=z*((Math.cos(first.angle)*first.a.x+Math.sin(first.angle)*first.a.y)+frame.distance+(start?0:frame.length));
  const w=road.width*z;
  const info=style.forRoad?.(road)??style;
  const kind=info.surface;
  const thickness=Math.min(w*.1,(kind==='classic'?.18:kind==='dressed'?.062:kind==='cobbles'?.092:0)*z);
  const width=w-2*thickness;
  const theta=Math.atan2(sign*v,sign*u);
  const length=Math.min(frame.length*z,2.6*radius);
  const brush=r17Brush(ctx,kind,z,width);
  if(!brush)return true;
  arms.push({road,kind,phase,theta,u,v,sign,length,brush,width,axis,age:(info.weathering??0)/100});
 }
 if(arms.length<2)return true;
 arms.sort((a,b)=>a.theta-b.theta);
 ctx.save();
 try{
  // Restrict the union to these local segments, including junctions
  // beside narrow bridge approaches and inward-facing street corners.
  ctx.beginPath();
  for(const a of arms){
   const half=a.width*.5,x=a.u*a.sign,y=a.v*a.sign;
   const far=Math.min(a.length,2.15*radius);
   ctx.moveTo(p.x-y*half,p.y+x*half);ctx.lineTo(p.x+y*half,p.y-x*half);
   ctx.lineTo(p.x+x*far+y*half,p.y+y*far-x*half);
   ctx.lineTo(p.x+x*far-y*half,p.y+y*far+x*half);ctx.closePath();
   ctx.moveTo(p.x+half,p.y);ctx.arc(p.x,p.y,half,0,tau);ctx.closePath();
  }
  ctx.clip();
  for(let i=0;i<arms.length;i++){
   const arm=arms[i],left=arms.at(i-1),right=arms[(i+1)%arms.length];
   const {kind,theta,u,v,phase,brush,width,age}=arm;
   // Radius-weighted bisectors meet the actual edges even at a T
   // where a narrow lane terminates in a broader highway.
   const split=(gap,other)=>{
    if(gap>=2.54)return gap*.5;
    return Math.atan2(width*Math.sin(gap),other.width+width*Math.cos(gap));
   };
   const from=theta-split((theta-left.theta+tau)%tau,left);
   const to=theta+split((right.theta-theta+tau)%tau,right);
   if(kind==='classic'||kind==='cobbles'){
    const origin=xy({x:0,y:0},view);
    brush.set(origin.x,origin.y,1,0);
   }else brush.set(p.x,p.y,u*arm.axis,v*arm.axis,phase*arm.axis);
   const r=Math.max(radius+.5,Math.min(arm.length,radius*2));
   ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.arc(p.x,p.y,r,from-.008,to+.008);ctx.closePath();
   ctx.fillStyle=kind==='classic'?pattern(ctx,worldId,'stone',view,{}):brush.surface;ctx.fill();
   if(age){
    const alpha=ctx.globalAlpha;ctx.globalAlpha*=age;
    ctx.fillStyle=brush.wear;ctx.fill();ctx.globalAlpha=alpha;
   }
  }
  // At a dirt-to-gravel crossing the loose stone fans out into the
  // wheel ruts. The feather is anchored to the world, never the camera.
  const gravel=arms.find(a=>a.kind==='gravel');
  if(gravel&&arms.some(a=>a.kind==='track')&&arms.every(a=>a.kind==='track'||a.kind==='gravel')){
   const a=gravel,alpha=ctx.globalAlpha;
   a.brush.set(p.x,p.y,a.u*a.axis,a.v*a.axis,a.phase*a.axis);
   ctx.fillStyle=a.brush.surface;
   const count=radius<12?4:9;
   for(let k=0;k<count;k++){
    const t=k/(count-1),extent=radius*(1.91-1.41*t);
    ctx.beginPath();
    for(let j=0;j<32;j++){
     const angle=j*tau/32,r=extent*(1+.067*Math.cos(angle*7)+.048*Math.sin(angle*13));
     ctx.lineTo(p.x+r*Math.cos(angle),p.y+r*Math.sin(angle));
    }
    ctx.closePath();
    ctx.globalAlpha=alpha*Math.min(1,(.085+t*.39)*8/count);
    ctx.fill();
   }
   ctx.globalAlpha=alpha;
  }
 }finally{ctx.restore()}
 return true;
}
