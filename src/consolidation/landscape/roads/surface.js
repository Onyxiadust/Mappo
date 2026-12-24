// roads · surface
import {
  corridor,
} from "../../elevation/render/carriers.js";
import {
  nwRoadTextureFrames, pattern, trace, xy,
} from "mappo:native";
import {
  r17Bases, r17Brush, r17Rims,
} from "./textures.js";

export function r17Paint(ctx,record,view,worldId,style){
 const kind=style.surface;
 if(!record.points?.length||!Number.isFinite(record.width)||record.width<=0||!Object.hasOwn(r17Bases,kind))return false;
 const z=view.camera.zoom,w=record.width*z,half=w*.5,age=Math.min(1,Math.max(0,(style.weathering??0)/100));
 const simple=w<4.5;
 const edge=Math.min(w*.1,(kind==='classic'?.18:kind==='dressed'?.062:kind==='cobbles'?.092:0)*z);
 const size=w-2*edge;
 const ps=record.points;
 // A split carrier folds along its bisector. Cut the texture itself at the
 // bend rather than layering circles over each other at every map vertex.
 const along=kind!=='classic'&&kind!=='cobbles';
 ctx.save();
 try{
  const brush=simple||kind==='classic'&&!age?null:r17Brush(ctx,kind,z,size);
  ctx.lineJoin=ctx.lineCap='round';
  if(record.flatEnds?.length){corridor(ctx,[record],view);ctx.clip()}
  function stroke(col,width){
   ctx.strokeStyle=col;ctx.lineWidth=width;ctx.stroke();
  }
  function worn(mask,fill){
   const alpha=ctx.globalAlpha;ctx.globalAlpha*=age;
   if(fill){ctx.fillStyle=mask;ctx.fill()}else stroke(mask,size);
   ctx.globalAlpha=alpha;
  }
  function paint(fill=false,material=brush?.surface){
   if(fill){ctx.fillStyle=material;ctx.fill()}else stroke(material,size);
   if(age&&brush)worn(brush.wear,fill);
  }
  trace(ctx,record,view);
  if(edge>.22)stroke(r17Rims[kind],w);
  if(simple){
   stroke(r17Bases[kind],size);if(age)worn('rgba(98,75,45,.20)',false);
   return true;
  }
  const origin=xy({x:0,y:0},view);
  if(!along){
   brush?.set(origin.x,origin.y,1,0);
   const classic=kind==='classic'?pattern(ctx,worldId,'stone',view,{}):null;
   paint(false,classic??brush?.surface??r17Bases[kind]);return true;
  }
  if(!brush){stroke(r17Bases[kind],size);return true}
  const frames=nwRoadTextureFrames(ps,record.textureDistance??0);
  if(!frames.length)return true;
  const f=frames[0],first=xy(f.a,view),u=Math.cos(f.angle),v=-Math.sin(f.angle);
  // Anchor the texture to the first point, then advance by cumulative length.
  // Collinear road splits preserve the same physical material phase.
  const phase=(u*f.a.x-v*f.a.y)*z;
  const axis=u<-.000001||Math.abs(u)<=.000001&&v<0?-1:1;
  brush.set(first.x,first.y,u*axis,v*axis,axis*(phase+f.distance*z));
  if(frames.length===1)paint();
  else{
   stroke(r17Bases[kind],size);
   ctx.lineWidth=size;
   corridor(ctx,[{...record,width:size/z}],view);ctx.clip();
   const radius=size*.5;
   let prev=null;
   for(let i=0;i<frames.length;i++){
    const {a,b,length,distance,angle}=frames[i],next=frames[i+1];
    const p=xy(a,view),q=xy(b,view),dx=Math.cos(angle),dy=-Math.sin(angle);
    const a0=prev||{x:p.x-dx*radius,y:p.y-dy*radius,nx:-dy*radius,ny:dx*radius};
    let a1;
    if(next){
     const ux=Math.cos(next.angle),uy=-Math.sin(next.angle);
     const scale=radius/Math.max(.21,1+dx*ux+dy*uy);
     a1={x:q.x,y:q.y,nx:-(dy+uy)*scale,ny:(dx+ux)*scale};
    }else a1={x:q.x+dx*radius,y:q.y+dy*radius,nx:-dy*radius,ny:dx*radius};
    prev=a1;
    if(Math.max(p.x,q.x)<-w||Math.min(p.x,q.x)>view.width+w||
       Math.max(p.y,q.y)<-w||Math.min(p.y,q.y)>view.height+w)continue;
    brush.set(p.x,p.y,dx*axis,dy*axis,axis*(phase+distance*z));
    const extra=i?.56:0;
    ctx.beginPath();
    ctx.moveTo(a0.x+a0.nx-dx*extra,a0.y+a0.ny-dy*extra);
    ctx.lineTo(a1.x+a1.nx,a1.y+a1.ny);ctx.lineTo(a1.x-a1.nx,a1.y-a1.ny);
    ctx.lineTo(a0.x-a0.nx-dx*extra,a0.y-a0.ny-dy*extra);ctx.closePath();paint(true);
   }
  }
 }finally{ctx.restore()}
 return true;
}
