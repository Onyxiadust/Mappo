// studio · frames · nwMountEarth
import {
  canvas, comparisonFrame, decorationDensity, detailFrame, display, fitted, overviewFrame, pixelLimit,
  projectFrame, proposal, rebuilding, releaseFrames,
} from "mappo:context";
import {
  countryCoverage,
} from "../ground/coverage.js";
import {
  nwDrawStudioScene,
} from "./preview.js";
import {
  nwStudioRunner,
} from "mappo:native";
import {
  vergeDensity,
} from "../ground/settings.js";

export function viewport(){
  const w=canvas.clientWidth*2,h=canvas.clientHeight*2;
  if(!w||!h)return null;
  const scale=Math.min(1,Math.sqrt(pixelLimit/(w*h)));
  return {w:Math.max(1,Math.floor(w*scale)),h:Math.max(1,Math.floor(h*scale)),mode:display.value,density:decorationDensity,detail:vergeDensity,coverage:countryCoverage};
 }

export const runner=nwStudioRunner((scene,image,{mode,camera,density,detail,coverage})=>{
  if(density!==decorationDensity||detail!==vergeDensity||coverage!==countryCoverage){image.close?.();return}
  if((rebuilding==='preview'||rebuilding==='live')&&camera){
   // Retain the original close-up for comparison without rendering it again.
   comparisonFrame=detailFrame;
   detailFrame=null;
  }
  releaseFrames();
  if(camera)detailFrame={scene,image,mode,camera,detail,coverage};
  else overviewFrame={scene,image,mode,detail,coverage};
 });

export function validFrame(f,scene,w,h){
  return f?.scene===scene&&f.coverage===countryCoverage&&f.detail===vergeDensity&&f.mode===display.value&&f.image.width===w&&f.image.height===h;
 }

export function overviewFor(scene){
  const {w,h}=viewport();
  if(!validFrame(overviewFrame,scene,w,h)){
   const image=canvas.ownerDocument.createElement('canvas');
   image.width=w;image.height=h;
   nwDrawStudioScene(scene,image.getContext('2d'),fitted(scene,w,h),w,h,display.value,decorationDensity);
   overviewFrame?.image.close?.();
   overviewFrame={scene,image,mode:display.value,detail:vergeDensity,coverage:countryCoverage};
  }
  return overviewFrame.image;
 }

export function artwork(scene,ctx,camera,w,h,moving){
  const from=fitted(scene,w,h);
  const fit=camera.x===from.x&&camera.y===from.y&&camera.zoom===from.zoom;
  if(proposal&&detailFrame?.scene!==scene&&comparisonFrame?.scene===scene){
   [detailFrame,comparisonFrame]=[comparisonFrame,detailFrame];
  }
  if(!validFrame(detailFrame,scene,w,h)){detailFrame?.image.close?.();detailFrame=null;}
  const exact=detailFrame&&camera.x===detailFrame.camera.x&&camera.y===detailFrame.camera.y&&camera.zoom===detailFrame.camera.zoom;
  if(exact)ctx.drawImage(detailFrame.image,0,0);
  else if(fit&&w*h<=pixelLimit)ctx.drawImage(overviewFor(scene),0,0);
  else if(moving){
   ctx.fillStyle='#e6e5d8';ctx.fillRect(0,0,w,h);
   const image=overviewFor(scene);
   projectFrame(ctx,image,fitted(scene,image.width,image.height),camera,w,h);
   if(detailFrame&&camera.zoom>=detailFrame.camera.zoom*.75)
    projectFrame(ctx,detailFrame.image,detailFrame.camera,camera,w,h);
  }else{
   const data=nwDrawStudioScene(scene,ctx,camera,w,h,display.value,decorationDensity);
   if(w*h<=pixelLimit){
    detailFrame?.image.close?.();
    const image=detailFrame?.image.getContext?detailFrame.image:canvas.ownerDocument.createElement('canvas');
    image.width=w;image.height=h;image.getContext('2d').drawImage(canvas,0,0);
    detailFrame={scene,image,camera,mode:display.value,detail:vergeDensity,coverage:countryCoverage};
   }
   return data;
  }
  return {wild:scene.wilderness,styled:scene.propertyCanvas};
 }
