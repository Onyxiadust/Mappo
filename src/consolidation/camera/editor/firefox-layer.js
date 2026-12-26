// editor · firefox layer · nwMountPreview
import {
  canvas, ctx, doc, win,
} from "mappo:context";

export let cameraLayer=null,layerShown=false;

export function dropCameraLayer(){
  if(!cameraLayer)return;
  cameraLayer.remove();
  cameraLayer.replaceChildren();
  cameraLayer=null;
 }

export function presentCameraLayer(image,x,y,scale,width,height,below=null,ground=""){
  const {surface,ratio}=image;
  if(!canvas.isConnected||surface.ownerDocument!==doc||!win.CSS?.supports?.('transform','translate3d(0px,0px,0px)')||
     surface.getContext('2d')?.isContextLost?.()||!(ratio>0&&scale>0))return false;
  if(!cameraLayer){
   cameraLayer=doc.createElement('div');
   cameraLayer.className='nw-camera-layer';
   cameraLayer.setAttribute('aria-hidden','true');
   cameraLayer.style.cssText='position:absolute;left:0;top:0;pointer-events:none;overflow:hidden;contain:strict;width:'+width+'px;height:'+height+'px';
   canvas.before(cameraLayer);
  }
  if(cameraLayer.style.width!==width+"px")cameraLayer.style.width=width+"px";
  if(cameraLayer.style.height!==height+"px")cameraLayer.style.height=height+"px";
  if(below){
   const under=below.image.surface;
   if(cameraLayer.lastChild!==surface)cameraLayer.replaceChildren(surface);
   if(cameraLayer.firstChild!==under)cameraLayer.prepend(under);
   under.style.transform='translate3d('+(-below.x*below.scale)+'px,'+(-below.y*below.scale)+'px,0) scale('+below.scale+')';
  }else if(cameraLayer.lastChild!==surface)cameraLayer.replaceChildren(surface);

  if(ground&&cameraLayer.ground!==ground){cameraLayer.style.backgroundColor=ground;cameraLayer.ground=ground;}
  const transform='translate3d('+(-x*scale)+'px,'+(-y*scale)+'px,0) scale('+(scale/ratio)+(image.ratioY?','+(scale/image.ratioY):'')+')';
  if(surface.style.transform!==transform)surface.style.transform=transform;
  ctx.save();ctx.resetTransform();ctx.clearRect(0,0,canvas.width,canvas.height);ctx.restore();
  layerShown=true;
  return true;
 }

export const cameraPresenter=/Firefox\/[0-9]+/.test(win.navigator?.userAgent||'')?presentCameraLayer:null;
