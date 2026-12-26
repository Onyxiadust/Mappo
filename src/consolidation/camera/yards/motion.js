// yards · motion
import {
  nwPaintYardItems,
} from "./paint.js";
import {
  nwRenderBuffer,
} from "mappo:native";
import {
  nwVisibleYards,
} from "./visibility.js";
import {
  vergeDensity,
} from "../../landscape/ground/settings.js";

export const nwMovingYards=new WeakMap();

export function nwMotionYards(ctx,items,project,view){
 const {camera,width,height,dpr:ratio}=view;
 const key=[items,project,width,height,ratio,vergeDensity,camera.zoom>=3];
 const padX=Math.ceil(width/8),padY=Math.ceil(height/8);
 const w=width+2*padX,h=height+2*padY;
 let entry=nwMovingYards.get(ctx);
 if(entry&&key.every((v,i)=>entry.key[i]===v)){
  const {canvas,dpr,camera:origin}=entry;
  const scale=camera.zoom/origin.zoom;
  const x=w/2-width/(2*scale)+(camera.x-origin.x)*origin.zoom;
  const y=h/2-height/(2*scale)-(camera.y-origin.y)*origin.zoom;
  if(x>=1&&y>=1&&x+width/scale<=w-1&&y+height/scale<=h-1&&scale<=1.2){
   ctx.drawImage(canvas,x*dpr,y*dpr,width*dpr/scale,height*dpr/scale,0,0,width,height);
   return true;
  }
 }
 // One transparent surface, capped independently at four megapixels.
 const dpr=Math.min(ratio,8190/w,8190/h,Math.sqrt(3980000/(w*h)));
 const bw=Math.ceil(w*dpr),bh=Math.ceil(h*dpr);
 if(bw*bh>4000000)return false;
 const canvas=entry?.canvas??nwRenderBuffer(ctx.canvas.ownerDocument);
 nwMovingYards.delete(ctx);
 if(canvas.width!==bw)canvas.width=bw;
 if(canvas.height!==bh)canvas.height=bh;
 const buffer=canvas.getContext('2d');
 if(!buffer)return false;
 buffer.save();
 try{
  buffer.resetTransform();buffer.clearRect(0,0,bw,bh);
  buffer.setTransform(dpr,0,0,dpr,0,0);
  const padded={...view,width:w,height:h,dpr};
  nwPaintYardItems(buffer,nwVisibleYards(items,padded),project,padded);
 }finally{buffer.restore()}
 nwMovingYards.set(ctx,{key,camera:{...camera},canvas,dpr});
 ctx.drawImage(canvas,padX*dpr,padY*dpr,width*dpr,height*dpr,0,0,width,height);
 return true;
}
