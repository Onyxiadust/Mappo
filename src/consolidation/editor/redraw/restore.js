// redraw · restore · nwMountPreview
import {
  camera, lastSize, layerPlan,
} from "mappo:context";
import {
  nwWorldToScreen,
} from "mappo:native";

export function visibleInkEdges(current){
  const {width,height}=lastSize,edges=[];
  const project=p=>nwWorldToScreen(p,camera,width,height);
  for(const area of layerPlan(current.view.plan).areas){
   if(area.kind!=='settlement'||!current.borders.has(area.id))continue;
   for(const polygon of area.polygons)for(const ring of [polygon.outer,...polygon.holes]){
    if(!ring.length)continue;
    let p=project(ring.at(-1));
    for(const point of ring){
     const q=project(point),x0=Math.min(p.x,q.x),x1=Math.max(p.x,q.x),
      y0=Math.min(p.y,q.y),y1=Math.max(p.y,q.y);
     if(x1>=-4&&x0<=width+4&&y1>=-4&&y0<=height+4)
      edges.push({x0,x1,y0,y1,x:p.x,y:p.y,dx:q.x-p.x,dy:q.y-p.y});
     p=q;
    }
   }
  }
  return edges;
 }

export function restoreInk(ctx,image,ink,rects){
  const {a,d}=ink.current.transform;
  ctx.save();
  try{
   ctx.resetTransform();
   for(const {l,t,r,b} of rects){
    const w=r-l,h=b-t;
    ctx.drawImage(image.surface,l,t,w,h,l,t,w,h);
   }
  }finally{ctx.restore();}
  ink.local=true;
  ink.intersects=(x0,y0,x1,y1)=>rects.some(q=>q.r>x0*a&&q.b>y0*d&&q.l<x1*a&&q.t<y1*d);
 }
