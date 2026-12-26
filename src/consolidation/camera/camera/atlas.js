// camera · atlas
import {
  countryCoverage,
} from "../../landscape/ground/coverage.js";
import {
  nwCameraImages, nwCameraStill,
} from "./stills.js";
import {
  nwCameraUncached,
} from "./uncached.js";
import {
  nwGroundJobs,
} from "../ground/jobs.js";
import {
  nwPreviewCrop,
} from "./crop.js";
import {
  nwRenderBuffer,
} from "mappo:native";
import {
  nwRenderPresentation,
} from "../render/presentation.js";
import {
  nwScatterPresentation,
} from "../../landscape/forest/picking.js";
import {
  rel10dPrefix,
} from "../../elevation/terrain/contours.js";
import {
  vergeDensity,
} from "../../landscape/ground/settings.js";
import {
  yardModel,
} from "../../landscape/placement/survey-cache.js";

export const nwAtlases=new WeakMap();

export function nwAtlasRoofChanges(a,b){
 if(!a||a.worldId!==b.worldId||a.appearance===b.appearance||
    !a.appearance||!b.appearance)return null;
 for(const k of ['project','plan','palette','matching','artwork','scatter','entities'])
  if(a[k]!==b[k])return null;
 const {objects:before,...x}=a.appearance,{objects:after,...y}=b.appearance;
 const same=(v,w)=>v===w||JSON.stringify(v)===JSON.stringify(w);
 if(!same(x,y))return null;
 const prev=new Map(before.map(r=>[r.targetId,r.settings])),next=new Map(after.map(r=>[r.targetId,r.settings]));
 const changes=[];
 for(const id of new Set([...prev.keys(),...next.keys()])){
  const p=prev.get(id),q=next.get(id);
  if(same(p,q))continue;
  const {roof:oldRoof,generatedRoofFields:oldFields,...left}=p??{},
        {roof:newRoof,generatedRoofFields:newFields,...right}=q??{};
  if(!same(left,right)||same(oldRoof,newRoof))return null;
  const area=b.plan.areas.find(r=>r.kind==='building'&&r.id===id);
  if(!area)return null;
  let l=Infinity,t=Infinity,r=-Infinity,u=-Infinity;
  for(const poly of area.polygons)for(const v of poly.outer){
   l=Math.min(l,v.x);t=Math.min(t,-v.y);r=Math.max(r,v.x);u=Math.max(u,-v.y);
  }
  changes.push({l,t,r,u});
 }
 return changes;
}

export function nwCameraPresentation(ctx,frame,options){
 const {scene,view}=frame,{width,height,camera,dpr}=view;
 const {width:w,height:h}=ctx.canvas;
 const old=nwAtlases.get(ctx);
 if(old?.timer){clearTimeout(old.timer);old.timer=null}
 if(old?.idle!=null){globalThis.cancelIdleCallback?.(old.idle);old.idle=null}
 // A live Firefox layer already spans the world. Replaying exact tiles
 // into the top canvas here would repeatedly tear down that layer.
 if(options.motion&&options.travelSheet&&options.presentLayer)
  return nwCameraUncached(ctx,frame,options);
 const {selected,live,hover,marquee,roofDraft,mountainDraft,yardUI}=options;
 if(!ctx.resetTransform||!ctx.canvas.ownerDocument||options.allowPreview===false||
    view.mode!=='artistic'||scene.draft||live||hover||marquee||roofDraft||mountainDraft||
    (Array.isArray(selected)?selected.length:selected)||yardUI?.busy?.()||
    (options.terrainMode??'relief')!=='relief'||(!options.motion&&options.overview)||
    !w||!h||w*h>16600000||Math.abs(width*dpr-w)>1e-6||Math.abs(height*dpr-h)>1e-6||
    scene.plan.areas.some(a=>a.kind==='terrainBand'&&(!a.generatedTerrain||a.id.startsWith(rel10dPrefix))))
  return nwCameraUncached(ctx,frame,options);
 const config=JSON.stringify([width,height,dpr,view.quality,view.groundDetail,view.waterDetail,
  view.roadDetail,view.scatterDetail,view.previewArchitecture,view.architecture,
  options.contrastOutlines,options.lighting,countryCoverage,vergeDensity]);
 const atlas=old??{items:new Map(),hits:0,partial:0,captures:0,evictions:0,prepared:0};
 if(!old)nwAtlases.set(ctx,atlas);
 const items=atlas.items,N=384,limit=192;
 if(config!==atlas.config||scene!==atlas.scene){
  const dirty=config===atlas.config&&nwAtlasRoofChanges(atlas.scene,scene);
  if(!dirty)items.clear();
  else for(const [id,tile] of items){
   // Allow the maximum roof shadow in any direction plus trim and AA.
   const z=tile.scale,pad=32*z+12*dpr;
   if(dirty.some(b=>b.l*z-pad<tile.x+N&&b.r*z+pad>tile.x&&
      b.t*z-pad<tile.y+N&&b.u*z+pad>tile.y))items.delete(id);
  }
  atlas.model=null;atlas.stats=null;atlas.config=config;atlas.scene=scene;
 }
 const scale=camera.zoom*dpr;
 const x=camera.x*scale-w/2,y=-camera.y*scale-h/2;
 if(!Number.isFinite(x+y+scale)||Math.abs(x)+Math.abs(y)>1e12||!(scale>0))
  return nwCameraUncached(ctx,frame,options);
 // A fractional translation must never interpolate a settled view.
 const ix=Math.floor(x+5e-7),iy=Math.floor(y+5e-7);
 const fx=Math.round((x-ix)*1e6)/1e6,fy=Math.round((y-iy)*1e6)/1e6;
 // Wheel easing can land a few floating-point steps away from the
 // same zoom. Use an existing atlas scale only within roundoff and
 // below a tenth of the phase quantum across the entire visible grid.
 // Leave the camera, painting transform and fractional phase untouched.
 // Numeric proximity must never bridge a change in level of detail
 // (overview, roof quality, cascades, contours or road detail).
 const roofLimit=view.quality==='performance'?1:view.quality==='balanced'?.5:0;
 const level=zoom=>(zoom<.5)+(zoom<1)+(zoom<=1)+(zoom<=1.25)+(zoom<=2.3)+
  (zoom<=5)+(zoom*dpr*.6<roofLimit);
 const detail=level(camera.zoom);
 let keyScale=scale;
 const extent=Math.abs(camera.x)+Math.abs(camera.y)+(w+h+2*N)/scale;
 for(const tile of items.values()){
  const delta=Math.abs(tile.scale-scale);
  if(delta<=32*Number.EPSILON*scale&&delta*extent<1e-7&&tile.detail===detail){
   keyScale=tile.scale;break;
  }
 }
 const prefix=detail+'/'+keyScale+'/'+fx+'/'+fy+'/';
 function touch(id,t){
  items.delete(id);items.set(id,t);
  if(items.size>limit){items.delete(items.keys().next().value);atlas.evictions++}
 }
 function cells(l,t,r,b,visit){
  for(let i=Math.floor(l/N)*N;i<r;i+=N)for(let j=Math.floor(t/N)*N;j<b;j+=N){
   const id=prefix+i+'/'+j;
   visit(id,i,j,Math.max(l,i),Math.max(t,j),Math.min(r,i+N),Math.min(b,j+N));
  }
 }
 function save(source,l,t,r,b,ox,oy,background=false){
  cells(l,t,r,b,(id,i,j,L,T,R,B)=>{
   let tile=items.get(id);
   if(!tile||tile.c.isContextLost?.()){
    const canvas=nwRenderBuffer(ctx.canvas.ownerDocument);
    canvas.width=canvas.height=N;
    const c=canvas.getContext('2d');
    if(!c||c.isContextLost?.())return;
    tile={c,x:i+fx,y:j+fy,scale:keyScale,detail,rects:[]};
   }
   // An idle edge fill uses a different sample origin. Put the extra
   // artwork behind the opaque pixels the user has already seen.
   if(background){
    tile.c.save();
    tile.c.globalCompositeOperation='destination-over';
   }
   try{tile.c.drawImage(source,L-ox,T-oy,R-L,B-T,L-i,T-j,R-L,B-T)}
   finally{if(background)tile.c.restore()}
   // Keep only proven coverage. Drop redundant subrectangles, never
   // infer that two disconnected patches fill their bounding box.
   tile.rects=tile.rects.filter(a=>a[0]<L||a[1]<T||a[2]>R||a[3]>B);
   tile.rects.push([L,T,R,B]);
   if(tile.rects.length>12)tile.rects.shift();
   touch(id,tile);
  });
 }
 // Preserve Firefox's live drag layer for a nearby full-size still.
 if(options.motion&&options.presentLayer){
  const prior=nwCameraStill.get(ctx)??nwCameraImages.get(ctx)?.images.find(i=>i.original);
  if(prior?.padded&&prior.camera.zoom===camera.zoom&&prior.key[0]===scene&&
     nwPreviewCrop(prior,camera,width,height))return nwCameraUncached(ctx,frame,options);
 }
 const patches=[];
 let left=w,top=h,right=0,bottom=0;
 cells(ix,iy,ix+w,iy+h,(id,i,j,L,T,R,B)=>{
  const tile=items.get(id);
  if(tile&&!tile.c.isContextLost?.()&&tile.rects.some(a=>a[0]<=L&&a[1]<=T&&a[2]>=R&&a[3]>=B)){
   patches.push({tile,i,j,L,T,R,B});touch(id,tile);
  }else{
   left=Math.min(left,L-ix);top=Math.min(top,T-iy);
   right=Math.max(right,R-ix);bottom=Math.max(bottom,B-iy);
  }
 });
 function replay(){
  ctx.save();ctx.resetTransform();
  try{for(const {tile,i,j,L,T,R,B} of patches)
   ctx.drawImage(tile.c.canvas,L-i,T-j,R-L,B-T,L-ix,T-iy,R-L,B-T);
  }finally{ctx.restore()}
 }
 const capture={...options,yardUI:{frame(model){
  atlas.model=model;return yardUI?.frame(model)??model.items;
 },busy:()=>false}};
 function renderRect(L,T,R,B,background){
  const pad=Math.ceil(48*dpr),bw=R-L+2*pad,bh=B-T+2*pad;
  if(bw>8192||bh>8192||bw*bh>5000000)return false;
  const canvas=nwRenderBuffer(ctx.canvas.ownerDocument);
  canvas.width=bw;canvas.height=bh;
  const c=canvas.getContext('2d');
  if(!c||c.isContextLost?.())return false;
  c.setTransform(dpr,0,0,dpr,0,0);
  const cam={zoom:camera.zoom,x:camera.x+((L+R-w)/2)/scale,y:camera.y-((T+B-h)/2)/scale};
  const render=background?nwRenderPresentation:options.full??nwRenderPresentation;
  const stats=render(c,{scene,view:{...view,width:bw/dpr,height:bh/dpr,camera:cam}},
   {detailSpan:Math.max(width,height),contrastOutlines:options.contrastOutlines,
    lighting:options.lighting,yardUI:background?null:capture.yardUI});
  if(c.isContextLost?.())return false;
  save(canvas,ix+L,iy+T,ix+R,iy+B,ix+L-pad,iy+T-pad,background);
  if(!background){
   atlas.stats=stats;replay();ctx.save();ctx.resetTransform();
   ctx.drawImage(canvas,pad,pad,R-L,B-T,L,T,R-L,B-T);ctx.restore();
  }
  return true;
 }
 function idle(){
  if(options.motion||items.size>=limit||!globalThis.requestIdleCallback||ctx.canvas.ownerDocument.hidden)return;
  // Fill one incomplete edge tile after the viewport has been quiet.
  atlas.timer=setTimeout(()=>{
   atlas.timer=null;
   atlas.idle=requestIdleCallback(deadline=>{
    atlas.idle=null;
    if(ctx.isContextLost?.()||ctx.canvas.width!==w||ctx.canvas.height!==h||deadline.timeRemaining()<12||ctx.canvas.ownerDocument.hidden||nwAtlases.get(ctx)!==atlas)return;
    let done=false;
    cells(ix,iy,ix+w,iy+h,(id,i,j)=>{
     if(done)return;
     const tile=items.get(id);
     if(!tile||tile.rects.some(a=>a[0]===i&&a[1]===j&&a[2]===i+N&&a[3]===j+N))return;
     done=true;
     if(renderRect(i-ix,j-iy,i-ix+N,j-iy+N,true))atlas.prepared++;
    });
   });
  },1600);
 }
 if(right===0){
  const task=nwGroundJobs.get(ctx);
  if(task!==undefined){clearTimeout(task);nwGroundJobs.delete(ctx)}
  replay();
  if(!atlas.model&&view.scatterDetail&&!scene.plan.hideDecor&&scene.project&&yardUI){
   const data=nwScatterPresentation(scene.scatter,scene.project,scene.palette,scene.appearance?.decorations);
   atlas.model=yardModel(scene.plan,scene.project,scene.scatter,data.instances,scene.appearance);
  }
  if(atlas.model)yardUI?.frame(atlas.model);
  atlas.hits++;idle();return null;
 }
 if(!options.motion&&patches.length&&(right-left)*(bottom-top)<w*h*.58&&
    renderRect(left,top,right,bottom,false)){
  atlas.partial++;idle();return atlas.stats;
 }
 const stats=nwCameraUncached(ctx,frame,options.motion?options:capture);
 if(!options.motion&&!ctx.isContextLost?.()){
  // Retain nearby pixels the existing still has already painted. Use
  // its actual centre, including any offset inherited from a pan.
  const image=nwCameraStill.get(ctx);
  const crop=image?.padded&&image.ratio===dpr&&image.camera.zoom===camera.zoom&&
   image.key[0]===scene&&nwPreviewCrop(image,camera,width,height);
  const dx=crop&&Math.round(crop.x*dpr),dy=crop&&Math.round(crop.y*dpr);
  if(crop&&Math.abs(crop.x*dpr-dx)<1e-6&&Math.abs(crop.y*dpr-dy)<1e-6&&
     dx>=0&&dy>=0&&dx+w<=image.surface.width&&dy+h<=image.surface.height){
   const L=ix-dx,T=iy-dy;
   save(image.surface,L,T,L+image.surface.width,T+image.surface.height,L,T);
  }else save(ctx.canvas,ix,iy,ix+w,iy+h,ix,iy);
  atlas.captures++;atlas.stats=stats;idle();
 }
 return stats;
}
