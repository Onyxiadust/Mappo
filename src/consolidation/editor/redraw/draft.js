// A single unmarked image belongs to one immutable review or drag background.
// The accepted still, history and export paths never see draft pixels.
import {el,keyboardMotion,royalWatch,cardDraft,review} from 'mappo:context';
import {nwPanArtwork} from '../../camera/camera/pan.js';
import {nwCameraStill,nwCameraImages} from '../../camera/camera/stills.js';
import {nwRenderBuffer} from 'mappo:native';
import {nwTravelLand} from '../../camera/travel/overview.js';
import {nwTravelPose,nwTravelCopy} from '../../camera/travel/pose.js';
import {countryCoverage} from '../../landscape/ground/coverage.js';
import {vergeDensity} from '../../landscape/ground/settings.js';
import {rel10dContours,rel10dPrefix} from '../../elevation/terrain/contours.js';
import {nwRenderPresentation} from '../render/presentation.js';

export function presentDraft(ctx,frame,options,moving,ink,paint,contours){
 const {view,scene}=frame,{width,height,camera,dpr}=view;
 const {yardUI,selected,live,hover}=options;
 const w=ctx.canvas.width,h=ctx.canvas.height;
 // Keep at most one keyboard backing and one review. Large surfaces
 // use the original single slot to stay within the editor pixel budget.
 const keyboard=keyboardMotion.current();
 // A survey band's height tags are independent of selection. A reviewed
 // move may therefore replay its clean capture with fresh feedback.
 const survey=selected?.length===1&&selected[0].startsWith(rel10dPrefix)&&
  scene.plan.areas.some(a=>a.kind==='terrainBand'&&a.id===selected[0]);
 const bank=keyboard&&w*h<=4194304?keyboard:presentDraft;
 if(keyboard&&bank!==keyboard)keyboard.image=null;
 function bypass(reason){
  bank.image=null;
  royalWatch.count('draftBypass');royalWatch.count(reason);
  return paint(options);
 }
 if(!w||!h||w*h>8388608||w>8192||h>8192)return bypass('draftTooLarge');
 if(!ctx.resetTransform||ctx.isContextLost?.())return bypass('draftLost');
 // Fractional backing pixels must start with the same opaque ground on
 // both the uncached path and capture. Otherwise the edge blends old ink.
 if(w>width*dpr||h>height*dpr){
  ctx.save();
  try{
   ctx.resetTransform();ctx.fillStyle='#e6e5d8';
   if(w>width*dpr)ctx.fillRect(w-1,0,1,h);
   if(h>height*dpr)ctx.fillRect(0,h-1,w,1);
  }finally{ctx.restore()}
 }
 if(!el('nw-adaptive-navigation').checked)return bypass('draftDisabled');
 if(view.mode!=='artistic'||(options.terrainMode??'relief')!=='relief'||
    options.marquee||options.roofDraft||options.mountainDraft||options.roadFinishDraft||
    yardUI.busy()||!survey&&selected?.length&&scene.plan.areas.some(a=>a.kind==='terrainBand'&&selected.includes(a.id)))
  return bypass('draftUnsupported');
 const key=[scene,width,height,dpr,w,h,view.quality,view.groundDetail,view.waterDetail,
  view.roadDetail,view.scatterDetail,view.previewArchitecture,options.contrastOutlines,
  countryCoverage,vergeDensity,rel10dContours,JSON.stringify(view.architecture),
  JSON.stringify(options.lighting),!!live];
 const old=bank.image;
 // Only bridge a slider sample to its own independently reviewed height.
 // Neither the accepted scene nor a moving camera can enter this path.
 if(survey&&!moving&&!live&&review?.intent.operation==='terrain-height'&&
    review.plan===scene.plan&&old?.key[0]!==scene){
  const prior=old?.key[0],target=review.intent.targetId;
  function same(a,b){
   if(Object.is(a,b))return true;
   if(!a||!b||typeof a!=='object'||typeof b!=='object'||Array.isArray(a)!==Array.isArray(b))return false;
   const keys=Object.keys(a);
   return keys.length===Object.keys(b).length&&keys.every(k=>Object.hasOwn(b,k)&&same(a[k],b[k]));
  }
  if(!prior||old.heightTarget!==target||selected[0]!==target||old.back.isContextLost?.())
   royalWatch.count('heightReviewCold');
  else if(camera.x!==old.camera.x||camera.y!==old.camera.y||camera.zoom!==old.camera.zoom)
   royalWatch.count('heightReviewPose');
  else if(!key.every((v,i)=>!i||old.key[i]===v))royalWatch.count('heightReviewDisplay');
  else if(!prior.draft||prior.worldId!==scene.worldId||prior.revision!==scene.revision||
          prior.project!==scene.project||prior.entities!==scene.entities||prior.artwork!==scene.artwork||
          prior.matching!==scene.matching||prior.scatter!==scene.scatter||
          !same(prior.appearance,scene.appearance)||!same(prior.palette,scene.palette)||!same(prior.plan,scene.plan))
   royalWatch.count('heightReviewMismatch');
  else{
   old.key=key;old.heightTarget=null;
   royalWatch.count('heightReviewReuse');
  }
 }
 const mismatch=!old?'draftCold':old.key[0]!==scene?'draftSourceChanged':
  !key.every((v,i)=>old.key[i]===v)?'draftDisplayChanged':
  old.back.isContextLost?.()?'draftLost':null;
 const exact=!mismatch&&camera.x===old.camera.x&&camera.y===old.camera.y&&camera.zoom===old.camera.zoom;
 if(!mismatch&&(exact||moving&&!live)){
  const token=royalWatch.begin('draft-replay');
  ctx.save();
  try{
   if(exact){
    ctx.resetTransform();ctx.drawImage(old.surface,0,0);
    royalWatch.count('draftHit');royalWatch.route('replay');
    if(live)royalWatch.count(keyboard?'keyboardReplay':'dragReplay');
    else if(hover)royalWatch.count('hoverReplay');
   }else{
    // Reproject only while navigating. Fill exposed edges from this draft's
    // geometry. Always sample the original, never the previous motion frame.
    const pose=nwTravelPose(old,view);
    if(pose.x<0||pose.y<0||pose.x+width/pose.scale>width||pose.y+height/pose.scale>height)
     nwTravelLand(ctx,scene,view,[]);
    nwTravelCopy(ctx,pose);
    ink.draftMotion=true;
    royalWatch.count('draftMotion');royalWatch.route('motion');
   }
  }finally{ctx.restore();royalWatch.end(token)}
  // Dashed settlement borders inherit the last carrier's stroke caps.
  ctx.lineCap=old.cap;ctx.lineJoin=old.join;
  if(old.model)yardUI.frame(old.model);
  nwRenderPresentation(ctx,frame,{...options,feedbackOnly:true});
  contours(options);
  return old.stats;
 }
 royalWatch.count(mismatch??'draftViewChanged');
 bank.image=null;
 let next=null;
 // Publish only after a complete draw. A lost surface always falls back
 // to a normal render. Each slot owns its surface.
 function captureDraft(){
  const surface=old&&mismatch!=='draftLost'?old.surface:nwRenderBuffer(ctx.canvas.ownerDocument);
  if(surface.height>h)surface.height=h;
  if(surface.width!==w)surface.width=w;
  if(surface.height!==h)surface.height=h;
  const back=surface.getContext('2d');
  if(!back||back.isContextLost?.()||ctx.isContextLost?.())return;
  const token=royalWatch.begin('cache-copy');
  try{
   back.globalCompositeOperation='copy';
   back.drawImage(ctx.canvas,0,0);
  }finally{royalWatch.end(token)}
  next={surface,back,key,camera,w:width,h:height,cap:ctx.lineCap,join:ctx.lineJoin};
 }
 // A retained review needs the exact stationary cliff stamp pass even
 // when the scheduler requested a low-cost post-wheel restoration.
 // Use the camera's own integer gutter calculation. Keep a single clean
 // source for the crop and Apply. Never include warnings or selection ink.
 function bankFrame(){
  const q=review;
  if(live||moving||options.overview||!q||q.plan!==scene.plan||
     q.intent.operation!=='automatic-crossing'||q.intent.edit?.operation!=='container-reshape'||
     q.effects.length!==1||q.effects[0].kind!=='waterBody'||q.effects[0].id!==q.intent.edit.targetId||
     scene.artwork||scene.matching||scene.appearance?.regions?.length||
     scene.appearance?.objects?.some(r=>r.settings.character)||
     scene.plan.areas.some(a=>a.kind==='terrainBand'&&(!a.generatedTerrain||a.id.startsWith(rel10dPrefix))))return;
  let cap,join;
  function stop(target){cap=target.lineCap;join=target.lineJoin}
  stop.unmarked=true;
  const previous=nwCameraStill.get(ctx);
  const bankCompact=!!previous?.compact&&previous.camera.zoom===camera.zoom;
  const padded=nwPanArtwork(ctx,frame,{...options,bankCompact,selected:[],hover:null,restoring:false,
   captureDraft:stop,full:nwRenderPresentation},key,null,false);
  if(!padded||!cap||padded.surface.getContext('2d').isContextLost?.())return;
  nwCameraStill.delete(ctx);nwCameraImages.delete(ctx);
  ctx.lineCap=cap;ctx.lineJoin=join;
  captureDraft();
  if(next)next.padded=padded;
  nwRenderPresentation(ctx,frame,{...options,feedbackOnly:true});
  contours(options);
  royalWatch.count('bankPadded');
  if(padded.stats){
   royalWatch.count('roofHits',padded.stats.hits);
   royalWatch.count('roofMisses',padded.stats.misses);
   royalWatch.count('roofBypassed',padded.stats.bypassed);
  }
  return padded;
 }
 const padded=bankFrame();
 const stats=padded?padded.stats:paint({...options,restoring:false,captureDraft});
 if(next){
  if(survey)royalWatch.count('elevationReview');
  bank.image={...next,stats,model:yardUI.model(),
   heightTarget:!review&&cardDraft?.request.operation==='terrain-height'?cardDraft.id:null};
  royalWatch.count('draftCapture');royalWatch.route('capture');
 }else{royalWatch.count('draftBypass');royalWatch.count('draftLost')}
 return stats;
}
