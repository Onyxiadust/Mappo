// studio · frames · nwMountEarth
import {
  canvas, comparisonFrame, decorationDensity, detailFrame, display, fitted, overviewFrame, pixelLimit,
  projectFrame, proposal, rebuilding, releaseFrames, observeOverview, exactView, motionOverview,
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
  return {w:Math.max(1,Math.floor(w*scale)),h:Math.max(1,Math.floor(h*scale)),mode:display,density:decorationDensity,detail:vergeDensity,coverage:countryCoverage};
 }

export const runner=nwStudioRunner((scene,image,{mode,camera,density,detail,coverage})=>{
  if(density!==decorationDensity||detail!==vergeDensity||coverage!==countryCoverage){image.close?.();return}
  if((rebuilding==='preview'||rebuilding==='live')&&camera){
   // Retain the original close-up for comparison without rendering it again.
   comparisonFrame=detailFrame;
   detailFrame=null;
  }
  releaseFrames(true);
  if(camera)detailFrame={scene,image,mode,camera,detail,coverage};
  else overviewFrame={scene,image,mode,detail,coverage};
 },observeOverview);

export function validFrame(f,scene,w,h){
  return f?.scene===scene&&!f.stale&&!f.backdrop&&f.mode===display&&f.coverage===countryCoverage&&f.detail===vergeDensity&&f.image.width===w+2*(f.padX??0)&&f.image.height===h+2*(f.padY??0);
 }

export function overviewFor(scene){
  const {w,h}=viewport();
  if(!validFrame(overviewFrame,scene,w,h)){
   const image=canvas.ownerDocument.createElement('canvas');
   image.width=w;image.height=h;
   nwDrawStudioScene(scene,image.getContext('2d'),fitted(scene,w,h),w,h,display,decorationDensity);
   overviewFrame?.image.close?.();
   overviewFrame={scene,image,mode:display,detail:vergeDensity,coverage:countryCoverage};
  }
  return overviewFrame.image;
 }

export function artwork(scene,ctx,camera,w,h,moving){
  const from=fitted(scene,w,h);
  const fit=camera.x===from.x&&camera.y===from.y&&camera.zoom===from.zoom;
  if(proposal&&detailFrame?.scene!==scene&&comparisonFrame?.scene===scene){
   [detailFrame,comparisonFrame]=[comparisonFrame,detailFrame];
  }
  if(detailFrame?.scene!==scene||(!moving&&!validFrame(detailFrame,scene,w,h))){detailFrame?.image.close?.();detailFrame=null;}
  if(exactView(detailFrame,scene,camera,w,h)){
   const x=(detailFrame.padX??0)+Math.round((camera.x-detailFrame.camera.x)*camera.zoom);
   const y=(detailFrame.padY??0)-Math.round((camera.y-detailFrame.camera.y)*camera.zoom);
   ctx.drawImage(detailFrame.image,x,y,w,h,0,0,w,h);
  }
  else if(fit&&w*h<=pixelLimit&&(!moving||validFrame(overviewFrame,scene,w,h)))ctx.drawImage(overviewFor(scene),0,0);
  else if(moving){
   ctx.fillStyle='#e6e5d8';ctx.fillRect(0,0,w,h);
   const near=detailFrame&&(camera.zoom>=detailFrame.camera.zoom*.75||
    overviewFrame?.scene!==scene||overviewFrame.sketch);
   const covers=near&&Math.abs(camera.x-detailFrame.camera.x)*camera.zoom+w/2<=detailFrame.image.width*camera.zoom/detailFrame.camera.zoom/2&&
    Math.abs(camera.y-detailFrame.camera.y)*camera.zoom+h/2<=detailFrame.image.height*camera.zoom/detailFrame.camera.zoom/2;
   if(!covers){
    const overview=motionOverview(scene);
    projectFrame(ctx,overview,fitted(scene,overview.width,overview.height),camera,w,h);
   }
   if(near)projectFrame(ctx,detailFrame.image,detailFrame.camera,camera,w,h);
  }else{
   const data=nwDrawStudioScene(scene,ctx,camera,w,h,display,decorationDensity);
   if(w*h<=pixelLimit){
    detailFrame?.image.close?.();
    const image=detailFrame?.image.getContext?detailFrame.image:canvas.ownerDocument.createElement('canvas');
    image.width=w;image.height=h;image.getContext('2d').drawImage(canvas,0,0);
    detailFrame={scene,image,camera,mode:display,detail:vergeDensity,coverage:countryCoverage};
   }
   return data;
  }
  return {wild:scene.wilderness,styled:scene.propertyCanvas};
 }
