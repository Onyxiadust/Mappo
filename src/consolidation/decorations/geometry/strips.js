// geometry · strips
import {
  nwWorldToScreen,
} from "mappo:native";
import {
  streetPaint,
} from "../art/street.js";

export function wildStrip(c,k,chain,view,scale,v,r){
 const {width,height,camera}=view,z=scale*camera.zoom;
 const step=k==='ruins'?.91:k==='shorestones'?.54:.46;
 for(let j=1;j<chain.length;j++){
  const a=nwWorldToScreen(chain[j-1],camera,width,height),b=nwWorldToScreen(chain[j],camera,width,height);
  const d=Math.hypot(b.x-a.x,b.y-a.y),n=Math.max(1,Math.round(d/z/step));
  const t=-Math.atan2(b.y-a.y,b.x-a.x)*180/Math.PI;
  let lo=0,hi=1;
  for(const [x,dx,w] of [[a.x,b.x-a.x,width],[a.y,b.y-a.y,height]]){
   if(!dx){if(x< -2*z||x>w+2*z)hi=-1;continue}
   const u=(-2*z-x)/dx,bound=(w+2*z-x)/dx;
   lo=Math.max(lo,Math.min(u,bound));hi=Math.min(hi,Math.max(u,bound));
  }
  for(let i=Math.floor(lo*n);i<Math.ceil(hi*n);i++){
   const u=(i+.5)/n;
   streetPaint(c,k,v,a.x+(b.x-a.x)*u,a.y+(b.y-a.y)*u,z,t,{index:i+j*253,span:d/n/z,deterioration:r?.deterioration});
  }
 }
}
