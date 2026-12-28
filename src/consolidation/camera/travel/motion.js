// travel · motion
import {
  nwTravelCopy, nwTravelPose,
} from "./pose.js";

import {nwRenderPresentation} from "../render/presentation.js";

export function nwTravelMotion(ctx,frame,options,sheet){
 const {view}=frame,{width,height}=view;
 const {near,world}=sheet,watch=options.zoomWatch;
 const cached=sheet.pyramid?.motion(view);
 const front=cached??nwTravelPose(near??world,view);
 const {image,x,y,scale}=front;
 const below=!cached&&near&&(x<0||y<0||x+width/scale>near.w||y+height/scale>near.h)
  ?nwTravelPose(world,view):null;
 const ground=view.groundDetail?'#e4dcc0':'#e6e5d8';
 if(!options.presentLayer?.(image,x,y,scale,width,height,below,ground)){
  watch?.cameraPath?.('copy');watch?.count('cameraCopy');
  const token=watch?.begin('camera-copy');
  ctx.save();
  try{
   ctx.imageSmoothingEnabled=true;
   if(below||!near){
    ctx.fillStyle=ground;ctx.fillRect(0,0,width,height);
    if(below)nwTravelCopy(ctx,below);
   }
   nwTravelCopy(ctx,front);
  }finally{ctx.restore();watch?.end(token)}
 }else{watch?.cameraPath?.('layer');watch?.count('cameraLayer')}
 image.paintContours?.(ctx,x,y,scale,width,height,false);
 if(cached&&options.selected?.length)
  nwRenderPresentation(ctx,frame,{...options,feedbackOnly:true});
 const model=options.passive||sheet.model;
 if(model)options.yardUI?.frame(model);
 return near?.stats??null;
}
