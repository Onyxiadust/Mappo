// render · viewport
import {
  nwRenderBuffer,
} from "mappo:native";
import {
  nwRenderPresentation,
} from "./presentation.js";
import {
  rel10dPrefix,
} from "../../elevation/terrain/contours.js";

// Only the pose is retained. A camera change selects the smaller margin
// until an edit or an intervening unpadded frame resets it (RV4-09).
export const landscapePoses=new WeakMap();

// Preserve the settled artboard size independently of camera reuse. Artwork
// such as ground grain and shoreline clips is rasterized in this coordinate
// system. The visible viewport alone determines detail and label bounds.
export function drawSettledLandscape(ctx,frame,options){
 const {scene,view}=frame,{width,height,dpr}=view;
 const {selected,hover,live,marquee,yardUI,roofDraft,mountainDraft}=options;
 const {width:bw,height:bh}=ctx.canvas;
 const previous=landscapePoses.get(ctx);
 const full=()=>{
  if(!yardUI?.busy()||scene.draft)landscapePoses.delete(ctx);
  return nwRenderPresentation(ctx,frame,options);
 };
 if(!options.allowPreview||view.mode!=='artistic'||scene.draft||live||hover||marquee||
    (Array.isArray(selected)?selected.length:selected)||roofDraft||mountainDraft||
    yardUI?.busy()||(options.terrainMode??'relief')!=='relief'||options.overview||
    !bw||!bh||!ctx.resetTransform||Math.abs(width*dpr-bw)>1e-6||
    Math.abs(height*dpr-bh)>1e-6)return full();
 const labels=scene.plan.areas.some(a=>a.kind==='terrainBand'&&
  (!a.generatedTerrain||a.id.startsWith(rel10dPrefix)));
 const manual=labels&&scene.plan.areas.some(a=>a.kind==='terrainBand'&&
  !a.generatedTerrain&&!a.id.startsWith(rel10dPrefix));
 const {camera}=view;
 const compact=!labels&&!!previous&&(
  (previous.compact&&previous.scene===scene)||
  Math.abs(previous.camera.zoom/camera.zoom-1)>1e-12||
  Math.abs(previous.camera.x-camera.x)*camera.zoom*dpr>bw/8||
  Math.abs(previous.camera.y-camera.y)*camera.zoom*dpr>bh/8);
 const room=Math.sqrt(5000000/(bw*bh));
 const px=Math.min(compact?Math.ceil(64*dpr):Infinity,manual?Math.ceil(168*dpr):Infinity,Math.ceil(bw/8),Math.floor((8192-bw)/2),Math.floor((room*bw-bw)/2));
 const py=Math.min(compact?Math.ceil(48*dpr):Infinity,manual?Math.ceil(72*dpr):Infinity,Math.ceil(bh/8),Math.floor((8192-bh)/2),Math.floor((room*bh-bh)/2));
 if(px<1||py<1)return full();
 const w=bw+2*px,h=bh+2*py;
 const surface=nwRenderBuffer(ctx.canvas.ownerDocument);
 surface.width=w;surface.height=h;
 const target=surface.getContext('2d');
 if(!target||target.isContextLost?.())return full();
 target.save();
 target.setTransform(dpr,0,0,dpr,0,0);
 const result=nwRenderPresentation(target,{scene,view:{...view,width:w/dpr,height:h/dpr}},
  {...options,baseOwner:labels?null:ctx,detailSpan:Math.max(width,height),insetX:labels?px/dpr:0,insetY:labels?py/dpr:0});
 target.restore();
 landscapePoses.set(ctx,{scene,camera:{...camera},compact});
 ctx.save();
 try{
  ctx.resetTransform();
  ctx.drawImage(surface,px,py,bw,bh,0,0,bw,bh);
 }finally{ctx.restore()}
 return result;
}
