// render · presentation
import {
  countryCoverage,
} from "../../landscape/ground/coverage.js";
import {
  drawParcelYards,
} from "../../camera/yards/paint.js";
import {
  mountainView,
} from "../../elevation/render/terrace-style.js";
import {
  nwAppearanceLayers, nwAppearanceWaterLayers, nwCanvasContext, nwCanvasPhysicalArea, nwCanvasPhysicalOutlines,
  nwCanvasPhysicalPlan, nwDrawGroundSurface, nwGroundFill, nwMatchingPlan, nwParcelPresentation,
  nwRenderBuffer, nwRoofPass,
} from "mappo:native";
import {
  nwDrawNative,
} from "./feedback.js";
import {
  nwDrawScatterInstances,
} from "../../landscape/render/scatter.js";
import {
  nwDrawWaterScene,
} from "../../camera/terrain/water.js";
import {
  nwMotionTerrain,
} from "../../camera/terrain/motion.js";
import {
  nwScatterPresentation,
} from "../../landscape/forest/picking.js";
import {
  nwStillBase,
} from "../../camera/terrain/base.js";
import {
  nwWoodSets,
} from "../../landscape/forest/stands.js";
import {
  r17Carrier,
} from "../../landscape/roads/carrier.js";
import {
  r19Frame,
} from "../../landscape/settlement/plan.js";
import {
  vergeDensity,
} from "../../landscape/ground/settings.js";
import {
  yardModel,
} from "../../landscape/placement/survey-cache.js";

export function nwRenderPresentation(ctx,{scene,view},{yardPlan=null,zoomWatch=null,baseOwner=null,roofCard=false,motionSpan=0,detailSpan=0,insetX=0,insetY=0,contourOverlay=null,terrainOnly=false,motion=false,yardUI=null,selected=null,live=null,hover=null,marquee=null,overview=false,terrainMode='relief',keepRoofs=false,roofDraft=null,lighting=null,roadFinishDraft=null,mountainDraft=null,contrastOutlines=false,feedbackOnly=false,checkInput=null,backgroundTile=false,contours,captureDraft=null,promoteTerrain=false}={}){
 const {camera,width,height,mode}=view,physical=mode==='physical',plan=nwParcelPresentation(physical?nwCanvasPhysicalPlan(scene.plan):nwMatchingPlan(scene.plan,scene.project,scene.artwork,scene.matching));
 const preview=physical&&live?{...live,areas:live.areas.map(nwCanvasPhysicalArea)}:live;
 const decorate=!physical&&!overview;
 const roofs=decorate||(!physical&&keepRoofs);
 const appearance=roofs?nwCanvasContext(scene.appearance,scene.project,scene.palette):null;
 const ground=(target,surface)=>{const family='ground.'+(surface.kind==='ground'?'background':surface.kind);return nwAppearanceLayers(target,appearance,family,surface.id,view,options=>nwDrawGroundSurface(target,surface,view,scene.worldId,options));};
 // At overview scale the 0.6 m parcel fade is narrower than one
 // device pixel. Reuse the world-anchored tile for the even-odd fill.
 // Keep the full layer resolver for authored surface settings.
 if(!appearance&&camera.zoom*view.dpr*.6<(view.quality==='performance'?1:view.quality==='balanced'?.5:0)){
  let tile;
  ground.parcelFill=(target,surface)=>tile??=nwGroundFill(target,surface,view,scene.worldId);
 }
 const water=(target,bodies,depths,terraces)=>nwAppearanceWaterLayers(target,appearance,view,waterOptions=>nwDrawWaterScene(target,bodies,{...view,waterOptions},scene.worldId,depths,terraces));
 const carrier=decorate&&view.roadDetail?r17Carrier(plan,scene.project,scene.appearance,view,scene.worldId,appearance,roadFinishDraft):null;
 // Keep immutable building geometry across the review and the independently
 // reconstructed accepted plan. Never replace a host entity or its geometry.
 function roofPass(){
  const owner=ctx.canvas?.ownerDocument;
  if(!owner||backgroundTile||terrainOnly||!scene.project||!Object.isFrozen(scene.project))
   return nwRoofPass(scene,view,appearance,roofDraft,lighting);
  const banks=nwRenderPresentation.roofs??=new WeakMap();
  let bank=banks.get(owner);
  if(!bank||bank.worldId!==scene.worldId){
   bank={worldId:scene.worldId,areas:new Map()};banks.set(owner,bank);
  }
  // Keep the native style cache only for the same frozen appearance inputs.
  // Different projects can still share exactly equal footprint geometry.
  if(bank.project!==scene.project||bank.appearance!==scene.appearance||bank.palette!==scene.palette){
   bank.project=scene.project;bank.appearance=scene.appearance;bank.palette=scene.palette;
   bank.styles={worldId:scene.worldId};
  }
  const pass=nwRoofPass(bank.styles,view,appearance,roofDraft,lighting),active=new Map();
  function area(a){
   if(a.imagery||!Object.isFrozen(a))return a;
   const last=bank.areas.get(a.id);
   if(last===a)return a;
   if(last&&Object.keys(last).length===Object.keys(a).length&&Object.keys(a).every(k=>
     k==='polygons'||Object.hasOwn(last,k)&&last[k]===a[k])&&
     a.polygons.length===last.polygons.length&&a.polygons.every((p,i)=>{
      const q=last.polygons[i];
      function match(x,y){return x.length===y.length&&x.every((v,j)=>v.x===y[j].x&&v.y===y[j].y)}
      return match(p.outer,q.outer)&&p.holes.length===q.holes.length&&p.holes.every((h,j)=>match(h,q.holes[j]));
     }))return last;
   if(bank.areas.size<4096||last)bank.areas.set(a.id,a);
   return a;
  }
  function draw(target,areas,phase){
   if(phase==='shadows'){
    const x=width/(2*camera.zoom)+31,y=height/(2*camera.zoom)+31;
    for(const a of areas){
     if(zoomWatch&&!a.imagery&&a.polygons.length===1){
      const ring=a.polygons[0].outer;
      if(ring.every(p=>p.x<camera.x-x)||ring.every(p=>p.x>camera.x+x)||
         ring.every(p=>p.y<camera.y-y)||ring.every(p=>p.y>camera.y+y))continue;
     }
     active.set(a,area(a));
    }
   }
   areas=areas.filter(a=>active.has(a));
   return pass(target,areas.map(a=>active.get(a)??a),phase);
  }
  draw.simpleFill=a=>pass.simpleFill(active.get(a)??a);
  draw.stats=pass.stats;
  return draw;
 }
 const architecture=!feedbackOnly&&roofs&&view.architecture.roofDetail?roofPass():null;
 // Preserve the existing compositor and its exact pass order. An adapter,
 // rather than new physical geometry, owns artistic/inspection composition.
 const clock=zoomWatch?.begin('yard-scatter');
 let scatterData;
 try{scatterData=!feedbackOnly&&!physical&&view.scatterDetail&&scene.project?
  nwScatterPresentation(scene.scatter,scene.project,scene.palette,scene.appearance?.decorations):null;}finally{if(clock)zoomWatch.end(clock)}
 const showDecor=!!scatterData&&!scene.plan.hideDecor;
 const showScatter=!!scatterData&&!scene.plan.decorOnly;
 const village=!feedbackOnly&&!physical&&scene.project&&view.groundDetail&&countryCoverage&&terrainMode==='relief'
  ?r19Frame(plan,scene.project,scene.appearance,showDecor?yardModel(yardPlan??scene.plan,scene.project,scene.scatter,scatterData.instances,scene.appearance,false,null,zoomWatch):null,terrainOnly?null:yardUI):null;
 const base=baseOwner&&!village?.draft?nwStillBase(baseOwner,scene,view,detailSpan,contrastOutlines,vergeDensity,roofCard):null;
 const terrainFrame=motion&&!physical&&!mountainDraft&&!live&&!village?.draft
  ?nwMotionTerrain(ctx,scene,view,plan,{selected,overview,terrainMode,keepRoofs,contrastOutlines}):
   base?.frame;
 const woods=showScatter&&terrainMode==='relief'?nwWoodSets.get(scatterData.instances):null;
 // One bounded, opaque pre-habitat layer for the active editor. All
 // river-dependent content (including vegetation) is repainted above it.
 function underlying(){
  const owner=ctx.canvas?.ownerDocument,w=ctx.canvas.width,h=ctx.canvas.height;
  if(!owner||!zoomWatch||!ctx.resetTransform||ctx.isContextLost?.()||motion||terrainFrame||feedbackOnly||
     physical||terrainOnly||overview||motionSpan||backgroundTile||terrainMode!=='relief'||marquee||
     live||mountainDraft||roofDraft||roadFinishDraft||!w||!h||w*h>5000000||w>8192||h>8192||
     scene.artwork||scene.matching||!scene.project||!Object.isFrozen(scene.project)||village?.draft||
     !plan.areas.some(a=>a.kind==='waterBody'&&a.waterKind==='river')||
     plan.areas.some(a=>a.kind==='terrainBand'&&(!a.generatedTerrain||selected?.includes(a.id))))return;
  const layers=nwRenderPresentation.ground??=new WeakMap();
  const key=[scene.worldId,camera.x,camera.y,camera.zoom,width,height,view.dpr,w,h,mode,view.quality,
   view.groundDetail,view.waterDetail,view.roadDetail,view.scatterDetail,detailSpan,contrastOutlines,
   countryCoverage,vergeDensity,!!village,!!village?.bound,scene.appearance,scene.palette,scene.project];
  const prior=layers.get(owner);
  if(scene.draft){
   if(!captureDraft||!prior||!key.every((x,i)=>i===key.length-1||x===prior.key[i])||prior.back.isContextLost?.())return;
   // A review may change bridge geometry or other records. Compare all
   // non-water drawing inputs, including reordered records and road cuts.
   const before=prior.key.at(-1);
   if(before!==scene.project){
    const records=p=>({...p,world:{...p.world,entities:p.world.entities.map(e=>
     e.kind==='waterBody'?{...e,geometry:null}:e)}});
    if(JSON.stringify(records(before))!==JSON.stringify(records(scene.project)))return;
   }
   const strip=p=>({...p,areas:p.areas.filter(a=>a.kind!=='waterBody')});
   if(JSON.stringify(strip(plan))!==JSON.stringify(strip(prior.plan)))return;
   return {prior};
  }
  if(!baseOwner&&ctx.canvas.id!=='nw-map')return;
  return {capture(source,depths){
   layers.delete(owner);
   const canvas=prior?.canvas??nwRenderBuffer(owner);
   if(canvas.height>h)canvas.height=h;
   if(canvas.width!==w)canvas.width=w;
   if(canvas.height!==h)canvas.height=h;
   const back=canvas.getContext('2d');
   if(!back||source.isContextLost?.()||back.isContextLost?.())return;
   back.globalCompositeOperation='copy';back.drawImage(source.canvas,0,0);
   layers.set(owner,{canvas,back,key,plan,depths:new Map(depths),cap:source.lineCap,join:source.lineJoin});
  }};
 }
 const depths=nwDrawNative(ctx,plan,camera,width,height,selected,preview,hover,marquee,physical?null:scene.palette,scene.entities,decorate&&view.groundDetail?ground:null,decorate&&view.waterDetail?water:null,architecture,scatterData?(target=>{
  const data=scatterData;
  if(showScatter&&data.instances.length)nwDrawScatterInstances(target,data.instances,scene.project,view,terrainMode==='relief'&&view.groundDetail?countryCoverage:0);
  if(showDecor)drawParcelYards(target,yardPlan??scene.plan,scene.project,scene.scatter,data.instances,view,scene.appearance,yardUI,motion&&!live,village);
 }):null,decorate&&view.roadDetail?carrier:null,overview,terrainMode,contrastOutlines,mountainView(scene,physical,appearance,mountainDraft),mountainDraft,!physical&&view.groundDetail?countryCoverage:0,terrainFrame,terrainOnly,motion&&!terrainFrame,motionSpan,detailSpan,insetX,insetY,contourOverlay,base?.capture,woods,feedbackOnly,village,checkInput,backgroundTile,contours,captureDraft,!!scene.draft,promoteTerrain,underlying());
 if(terrainOnly)return depths;
 if(mode==='hybrid')nwCanvasPhysicalOutlines(ctx,nwParcelPresentation(scene.plan),camera,width,height,selected,hover,live);
 return architecture?.stats??null;
}
