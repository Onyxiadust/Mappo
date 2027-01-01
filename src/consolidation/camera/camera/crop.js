// camera · crop
import {
  nwCameraCosts, nwCameraImages, nwCameraStill,
} from "./stills.js";

export function nwPreviewCrop(image,camera,width,height){
  const scale=camera.zoom/image.camera.zoom;
  const x=image.w/2-width/(2*scale)+(camera.x-image.camera.x)*image.camera.zoom;
  const y=image.h/2-height/(2*scale)-(camera.y-image.camera.y)*image.camera.zoom;
  const edge=image.original?-1e-6:1;
  if(scale<=(image.original?1.9:1.45)&&x>=edge&&y>=edge&&x+width/scale<=image.w-edge&&y+height/scale<=image.h-edge)
   return {x,y,scale};
  return null;
}

export function nwSlowPreviewMiss(ctx,camera,width,height){
 const cache=nwCameraImages.get(ctx);
 const still=cache?null:nwCameraStill.get(ctx);
 // An oversized backing may have no still at all. Short wheel gestures
 // can skip a throwaway preview here too. Continued input still refills.
 if(!cache&&!still)return nwCameraCosts.get(ctx)>50&&ctx.canvas?.width*ctx.canvas?.height>3000000;
 if(cache ? !cache.slow : !(nwCameraCosts.get(ctx)>50))return false;
 const images=cache?cache.images:[still];
 return images.length>0&&images.every(image=>!nwPreviewCrop(image,camera,width,height));
}
