// terrain · base
import {nwAtlasRoofChanges} from "../camera/atlas.js";
import {
  countryCoverage,
} from "../../landscape/ground/coverage.js";
import {
  nwCliffStores,
} from "./cliff-stamps.js";
import {
  nwRenderBuffer,
} from "mappo:native";
import {
  nwStillBases,
} from "../../landscape/render/base.js";

export function nwStillBase(owner,scene,view,detailSpan,contrastOutlines,useDetail=null,roofCard=false){
 const {camera,width,height,dpr,mode,quality,groundDetail,waterDetail}=view;
 const w=Math.round(width*dpr),h=Math.round(height*dpr);
 const old=nwStillBases.get(owner);
 if(!w||!h||w*h>16600000||w>8192||h>8192||
    Math.abs(width*dpr-w)>1e-6||Math.abs(height*dpr-h)>1e-6){
  nwStillBases.delete(owner);return null;
 }
 const key=[scene,camera.zoom,width,height,dpr,mode,quality,groundDetail,waterDetail,
  countryCoverage,view.scatterDetail,view.roadDetail,detailSpan,contrastOutlines,useDetail];
 // This buffer ends BEFORE every roof, shadow, road and foreground
 // occluder. Compare both accepted plans and their full non-roof state.
 // Always rebuild the entire foreground, even for a tiny roof.
 const prior=old?.key[0];
 const roofOnly=roofCard&&prior&&!prior.draft&&!scene.draft&&scene.revision===prior.revision+1&&
  old.camera.x===camera.x&&old.camera.y===camera.y&&nwAtlasRoofChanges(prior,scene)?.length===1;
 if(old&&key.every((v,i)=>v===old.key[i]||(i===0&&roofOnly))&&!old.buffer.isContextLost?.()){
  const dx=(camera.x-old.camera.x)*camera.zoom*dpr,dy=(old.camera.y-camera.y)*camera.zoom*dpr;
  if(Math.abs(dx)<1e-6&&Math.abs(dy)<1e-6){
   const store=nwCliffStores.get(owner);
   if(store?.active)for(const stamp of store.items.values()){
    if(stamp.used===store.frame-1)stamp.used=store.frame;
   }
   if(roofOnly)old.key=key;
   return old;
  }
 }
 return {capture(source,depths){
  nwStillBases.delete(owner);
  const canvas=old?.frame.canvas??nwRenderBuffer((owner.canvas??owner).ownerDocument);
  if(source.width!==w||source.height!==h)return;
  if(canvas.height>h)canvas.height=h;
  if(canvas.width!==w)canvas.width=w;
  if(canvas.height!==h)canvas.height=h;
  const buffer=canvas.getContext('2d');
  if(!buffer||buffer.isContextLost?.())return;
  buffer.drawImage(source,0,0);
  const frame={canvas,x:0,y:0,dpr,scale:1,depths,includesWater:true};
  nwStillBases.set(owner,{key,buffer,frame,camera:{...camera}});
 }};
}
