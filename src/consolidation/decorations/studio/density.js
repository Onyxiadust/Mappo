// studio · density · nwMountEarth
import {
  accept, bottom, button, candidate, canvas, chosen, comparisonFrame, currentRecipe, detailFrame,
  display, fitted, inspection, make, message, nature, overviewFrame, paint, pixelLimit, projectFrame,
  epoch, frame, localLock, previewAdvice, progress, proposal, rebuilding, releaseFrames, validFrame,
} from "mappo:context";
import {
  decoratedWorld, nwDrawStudioScene,
} from "./preview.js";
import {
  nwCommitForests, nwStudioRunner, nwLedgerMeasure,
} from "mappo:native";

import {yardModel} from "../model/frame.js";

export let decorationDensity=70;

export function viewport(){
  const w=canvas.clientWidth*2,h=canvas.clientHeight*2;
  if(!w||!h)return null;
  const scale=Math.min(1,Math.sqrt(pixelLimit/(w*h)));
  return {w:Math.max(1,Math.floor(w*scale)),h:Math.max(1,Math.floor(h*scale)),mode:display,density:decorationDensity};
 }

export const runner=nwStudioRunner((scene,image,{mode,camera,density})=>{
  if(density!==decorationDensity){image.close?.();return}
  if((rebuilding==='preview'||rebuilding==='live')&&camera){
   // Retain the original close-up for comparison without rendering it again.
   comparisonFrame=detailFrame;
   detailFrame=null;
  }
  releaseFrames();
  if(camera)detailFrame={scene,image,mode,camera};
  else overviewFrame={scene,image,mode};
 });

export const use=button(bottom,'earth-use','Use world',async()=>{
  if(!candidate||use.disabled||rebuilding)return;
  const source=candidate,ticket=epoch,job=progress.start('Preparing your map');
  localLock('install');
  try{
   await job.step(0,'Preparing your map','Checking the world before opening it in the editor.');
   if(ticket!==epoch||candidate!==source||!job.current()||use.disabled||frame.inert)return;
   const start=performance.now(),ready=nwCommitForests(candidate);
   let hint=null;
   const prepared=runner.take(ready,viewport(),value=>{hint=value;});
   const bytes=prepared??decoratedWorld(ready.bytes,decorationDensity,{bounds:ready.recipe});
   const built=performance.now();
   // A pending confirmation or an exception must not leave an old
   // preview attached to a future map. The yard model verifies the key.
   let used=false;
   yardModel.pending=hint;
   try{
    if(!accept(bytes,JSON.stringify(currentRecipe()),inspection?.source===candidate?chosen?.entity:null))
     message.textContent='The open map changed. Reopen Generation Studio.';
    used=!!hint&&yardModel.pending===null;
   }finally{yardModel.pending=null;}
   const end=performance.now();
   nwLedgerMeasure.watch?.studio('handoff',{total:end-start,plant:built-start,open:end-built,yardReuse:used?1:0,reuse:prepared?1:0,bytes:bytes.length});
  }catch(error){
   if(job.current())message.textContent='Could not open this world. '+previewAdvice(error);
  }finally{
   if(job.current())progress.clear();
   if(rebuilding==='install'&&ticket===epoch)localLock(false);
  }
 },'primary');

export function overviewFor(scene){
  const {w,h}=viewport();
  if(!validFrame(overviewFrame,scene,w,h)){
   const image=canvas.ownerDocument.createElement('canvas');
   image.width=w;image.height=h;
   nwDrawStudioScene(scene,image.getContext('2d'),fitted(scene,w,h),w,h,display,decorationDensity);
   overviewFrame?.image.close?.();
   overviewFrame={scene,image,mode:display};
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
   const data=nwDrawStudioScene(scene,ctx,camera,w,h,display,decorationDensity);
   if(w*h<=pixelLimit){
    detailFrame?.image.close?.();
    const image=detailFrame?.image.getContext?detailFrame.image:canvas.ownerDocument.createElement('canvas');
    image.width=w;image.height=h;image.getContext('2d').drawImage(canvas,0,0);
    detailFrame={scene,image,camera,mode:display};
   }
   return data;
  }
  return {wild:scene.wilderness,styled:scene.propertyCanvas};
 }

export const decorationControls=(()=>{
 const decorLabel=make(nature.panel,'label',null,'Decoration density ');
 const decorValue=make(decorLabel,'output',null,'70%');
 const decorSlider=make(decorLabel,'input','earth-decoration-density');
 decorSlider.type='range';decorSlider.min=0;decorSlider.max=100;decorSlider.step=1;decorSlider.value=decorationDensity;
 decorSlider.title='Adds yard details, trade stalls, farm supplies and shoreline plants wherever they fit. Off keeps hand-placed items.';
 let decorTimer;
 decorSlider.oninput=()=>{
  decorationDensity=Number(decorSlider.value);
  decorValue.textContent=decorationDensity?decorationDensity+'%':'Off';
  releaseFrames();clearTimeout(decorTimer);decorTimer=setTimeout(()=>paint(),110);
 };
 return decorSlider;
})();
