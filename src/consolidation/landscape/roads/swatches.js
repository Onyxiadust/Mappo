// roads · swatches
import {
  r17Paint,
} from "./surface.js";

export function r17Thumbnail(canvas,key){
 if(canvas.dataset.finish===key)return;
 const w=canvas.width=174,h=canvas.height=54,ctx=canvas.getContext('2d');
 const view={width:w,height:h,camera:{x:0,y:0,zoom:19}};
 const road={id:'sample',points:[{x:-10,y:-.6},{x:10,y:.6}],width:3.62};
 for(const [i,surface] of (key==='auto'?['track','gravel','cobbles','dressed']:[key]).entries()){
  ctx.save();
  if(key==='auto'){ctx.beginPath();ctx.rect(i*w/4,0,w/4+1,h);ctx.clip()}
  r17Paint(ctx,road,view,'preview',{surface,weathering:28});ctx.restore();
 }
 canvas.dataset.finish=key;
}
