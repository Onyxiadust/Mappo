// Render the same artistic scene as the settled camera, with a guard band
// for cliff faces, shadows and strokes crossing a tile edge. No editor UI.
import {nwRenderPresentation} from '../render/presentation.js';

export function nwTravelRaster(surface,job,part){
 const {scene,view,lighting,contrastOutlines}=job;
 const {camera,w,h,pad,span}=part;
 const width=w+2*pad,height=h+2*pad;
 if(surface.width!==width)surface.width=width;
 if(surface.height!==height)surface.height=height;
 const ctx=surface.getContext('2d');
 if(!ctx||ctx.isContextLost?.())throw Error('Unavailable preview surface');
 ctx.save();
 try{
  ctx.resetTransform();
  ctx.clearRect(0,0,width,height);
  ctx.lineJoin='miter';ctx.lineCap='butt';
  nwRenderPresentation(ctx,{scene,view:{...view,camera,width,height,dpr:1}},{
   lighting,contrastOutlines,detailSpan:span,contourOverlay:{},selected:[],backgroundTile:true
  });
  if(ctx.isContextLost?.())throw Error('Lost preview surface');
 }finally{ctx.restore()}
}
