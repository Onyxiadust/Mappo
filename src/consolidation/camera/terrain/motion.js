// terrain · motion
import {
  countryCoverage,
} from "../../landscape/ground/coverage.js";
import {
  nwRenderPresentation,
} from "../render/presentation.js";
import {
  rel10dPrefix,
} from "../../elevation/terrain/contours.js";
import {
  vergeDensity,
} from "../../landscape/ground/settings.js";

export const nwMotionSurfaces=new WeakMap(),nwTerrainSamples=new WeakMap();

export function nwMotionTerrain(ctx,scene,view,plan,options){
 const {width,height,camera,groundDetail,quality,dpr:ratio,mode}=view;
 const {selected,overview,terrainMode,keepRoofs}=options;
 const ids=new Set(Array.isArray(selected)?selected:[selected]);
 // These labels are placed against the edges of the real viewport.
 if(terrainMode!=='relief'||plan.areas.some(a=>a.kind==='terrainBand'&&
   (!a.generatedTerrain||ids.has(a.id)||a.id.startsWith(rel10dPrefix))))return null;
 // Paint the first input directly. Building a padded buffer is wasted
 // work for brief nudges and cheap ground at a constant scale.
 const sample=nwTerrainSamples.get(ctx);
 if(!sample||sample.plan!==plan)return null;
 if(sample.zoom===camera.zoom&&sample.ms<32&&!nwMotionSurfaces.has(ctx))return null;
 const key=[plan,scene.project,scene.appearance,scene.palette,scene.worldId,scene.revision,
  width,height,ratio,mode,quality,groundDetail,view.scatterDetail,view.roadDetail,scene.scatter,countryCoverage,vergeDensity,overview];
 const padX=Math.ceil(width*.125),padY=Math.ceil(height*.125);
 const w=width+2*padX,h=height+2*padY;
 const dpr=Math.min(ratio,sample.ms>100?.8:ratio,8190/w,8190/h,Math.sqrt(8360000/(w*h)));
 const bw=Math.ceil(w*dpr),bh=Math.ceil(h*dpr);
 // At most one extra surface per editor. Stay within the editor's backing limit.
 if(bw*bh>8388608||bw>8192||bh>8192)return null;
 let last=nwMotionSurfaces.get(ctx);
 if(last&&(overview||!last.overview)&&key.every((k,i)=>k===last.key[i])){
  const scale=camera.zoom/last.camera.zoom;
  const x=w/2-width/(2*scale)+(camera.x-last.camera.x)*last.camera.zoom;
  const y=h/2-height/(2*scale)-(camera.y-last.camera.y)*last.camera.zoom;
  if(scale<=1.24&&x>=1&&y>=1&&x+width/scale<=w-1&&y+height/scale<=h-1)
   return {...last,x,y,scale,reused:true,depths:scale===1?last.depths:
    new Map(Array.from(last.depths,([id,d])=>[id,d*scale]))};
 }
 const canvas=last?.canvas??ctx.canvas.ownerDocument.createElement('canvas');
 nwMotionSurfaces.delete(ctx);
 if(canvas.width!==bw)canvas.width=bw;
 if(canvas.height!==bh)canvas.height=bh;
 const buffer=canvas.getContext('2d');
 if(!buffer)return null;
 buffer.save();
 let depths;
 try{
  buffer.setTransform(dpr,0,0,dpr,0,0);
  depths=nwRenderPresentation(buffer,{scene,view:{...view,width:w,height:h,dpr}},
   {...options,terrainOnly:Math.max(width,height)});
 }finally{buffer.restore()}
 last={key,overview,canvas,depths,camera:{...camera},x:padX,y:padY,scale:1,dpr};
 nwMotionSurfaces.set(ctx,last);
 return last;
}
