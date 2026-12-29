// redraw · present · nwMountPreview
import {parcelYardCache} from '../../decorations/model/frame.js';
import {nwTravelSheets} from '../../camera/travel/pose.js';
import {presentDraft,keyboardMotion,gesture,cardDraft} from 'mappo:context';
import {nwCameraImages, nwCameraStill} from "../../camera/camera/stills.js";
import {nwDrawWorldContours} from "../render/contours.js";
import {
  canvas, commitReview, editorInk, el, host, lastInk, mapFrames, navigatorUI, planInk, restoreInk, review, royalWatch, stillArt,
} from "mappo:context";
import {
  countryCoverage,
} from "../../landscape/ground/coverage.js";
import {
  nwAtlases,
} from "../../camera/camera/atlas.js";
import {
  nwRenderBuffer,
} from "mappo:native";
import {
  nwRenderPresentation,
} from "../render/presentation.js";
import {
  nwTravelPresentation,
} from "../../camera/travel/presentation.js";
import {
  rel10dContours,
} from "../../elevation/terrain/contours.js";
import {
  vergeDensity,
} from "../../landscape/ground/settings.js";

canvas.addEventListener('contextlost',()=>{stillArt=null;lastInk=null;presentEditor.origin=null;presentEditor.spare=null;presentEditor.parked=null;presentDraft.image=null;});

export function presentEditor(ctx,frame,options,navigating,ink){
  // Draw once on the visible camera, including after a cached tile replay.
  // The clean still below already includes the overlay on subsequent hits.
  function contours(settings){
   const token=royalWatch.begin('contours');
   try{nwDrawWorldContours(ctx,frame,settings)}finally{royalWatch.end(token)}
  }
  function paint(settings){
   const stats=nwTravelPresentation(ctx,frame,settings);
   if(stats&&!settings.feedbackOnly){
    royalWatch.count('roofHits',stats.hits);
    royalWatch.count('roofMisses',stats.misses);
    royalWatch.count('roofBypassed',stats.bypassed);
   }
   contours(settings);
   return stats;
  }
  const {scene,view}=frame,{camera,width,height,dpr,mode}=view;
  const {yardUI,selected,hover}=options;
  const w=ctx.canvas.width,h=ctx.canvas.height;
  const moving=options.motion||navigating&&!options.restoring;
  // A full draft used to discard the old crop. Preserve that sampling
  // origin on the first accepted paint after a direct placement.
  if(commitReview.placing&&commitReview.placing!==host.view()){
   commitReview.placing=null;
   nwCameraStill.delete(ctx);
   nwCameraImages.delete(ctx);
  }
  const prior=stillArt?.key[0],rename=commitReview.rename;
  function stillKey(){
   return [scene,camera.x,camera.y,camera.zoom,width,height,w,h,dpr,
    view.quality,view.groundDetail,view.scatterDetail,view.roadDetail,view.waterDetail,
    view.previewArchitecture,options.contrastOutlines,
    scene.draft?el('nw-adaptive-navigation').checked:options.allowPreview,
    countryCoverage,vergeDensity,rel10dContours,JSON.stringify(view.architecture),
    JSON.stringify(options.lighting)];
  }
  // Keep the last exact bank as a reference while the vertex handles move.
  // Only shade the difference. A changed pose, project, display or layer
  // falls through to the full renderer. Nothing from this pass is promoted.
  if(options.bank&&gesture?.vertex&&gesture.base===host.view()&&options.allowPreview&&
     !moving&&mode==='artistic'&&!options.restoring&&!options.overview&&!options.mountainDraft&&
     !options.roofDraft&&!options.roadFinishDraft&&!options.marquee&&!yardUI.busy()&&
     (options.terrainMode??'relief')==='relief'&&ctx.resetTransform){
   const image=stillArt,base=image?.key[0];
   const area=scene.plan.areas.find(a=>a.id===options.bank.id);
   if(area&&base&&!base.draft&&base.plan===gesture.base.plan&&base.revision===scene.revision&&
      base.worldId===scene.worldId&&base.project===scene.project&&base.palette===scene.palette&&
      base.scatter===scene.scatter&&base.appearance===scene.appearance&&base.artwork===scene.artwork&&
      base.matching===scene.matching&&stillKey().every((v,i)=>!i||image.key[i]===v)&&
      !ctx.isContextLost?.()&&!image.surface.getContext('2d').isContextLost?.()){
    ctx.save();
    try{ctx.resetTransform();ctx.globalCompositeOperation='copy';ctx.drawImage(image.surface,0,0)}
    finally{ctx.restore()}
    function path(shape){
     for(const polygon of shape.polygons)for(const ring of [polygon.outer,...polygon.holes]){
      for(let i=0;i<ring.length;i++){
       const p=ring[i],x=width/2+(p.x-camera.x)*camera.zoom,y=height/2-(p.y-camera.y)*camera.zoom;
       if(i)ctx.lineTo(x,y);else ctx.moveTo(x,y);
      }
      ctx.closePath();
     }
    }
    ctx.save();
    try{
     ctx.beginPath();path(options.bank);path(area);ctx.clip('evenodd');
     ctx.fillStyle='rgba(224,201,150,.68)';ctx.fillRect(0,0,width,height);
     ctx.beginPath();path(area);ctx.fillStyle='rgba(52,142,158,.85)';ctx.fill('evenodd');
    }finally{ctx.restore()}
    if(image.model)yardUI.frame(image.model);
    nwRenderPresentation(ctx,frame,{...options,feedbackOnly:true});
    royalWatch.route('replay');royalWatch.count('bankGuide');
    return image.stats;
   }
  }
  // Until validation, show the translated guide over the unchanged map.
  // Do not build a fictitious surface with the entire mountain removed.
  const keyboard=options.live&&keyboardMotion.current();
  const band=keyboard||(options.live&&gesture?.edit&&!gesture.transform?gesture:null);
  const waterMove=band?.descriptor?.areas.length===1&&band.descriptor.areas[0].kind==='waterBody';
  if((waterMove||band?.descriptor?.areas.some(a=>a.kind==='terrainBand'))&&
     !moving&&mode==='artistic'&&!options.restoring&&!options.overview&&!options.mountainDraft&&
     !options.roofDraft&&!options.roadFinishDraft&&!options.marquee&&!yardUI.busy()&&
     (options.terrainMode??'relief')==='relief'&&options.allowPreview&&ctx.resetTransform){
   const guide=stillArt??band.terrainStill,base=guide?.key[0];
   if(base&&!base.draft&&band.base===host.view()&&base.plan===band.base.plan&&
      base.revision===scene.revision&&base.worldId===scene.worldId&&base.project===scene.project&&
      base.palette===scene.palette&&base.scatter===scene.scatter&&base.appearance===scene.appearance&&
      base.artwork===scene.artwork&&base.matching===scene.matching&&
      stillKey().every((v,i)=>!i||guide.key[i]===v)&&!ctx.isContextLost?.()&&
      !guide.surface.getContext('2d').isContextLost?.()){
    // Keep the unmarked surface separate from the moving outline.
    // It can return only through the exact accepted-scene check below.
    band.terrainStill=guide;
    stillArt=null;presentEditor.parked=null;presentEditor.origin=null;presentEditor.spare=null;
    ctx.save();
    try{ctx.resetTransform();ctx.globalCompositeOperation='copy';ctx.drawImage(guide.surface,0,0)}
    finally{ctx.restore()}
    if(guide.model)yardUI.frame(guide.model);
    nwRenderPresentation(ctx,frame,{...options,feedbackOnly:true});
    royalWatch.route('replay');if(keyboard)royalWatch.count('keyboardReplay');
    royalWatch.count(waterMove?'bankGuide':'terrainGuide');if(!waterMove)royalWatch.count('elevationGuide');
    return guide.stats;
   }
  }
  // A public preview still paints synchronously, using the accepted map
  // underneath its pending label. Never promote a draft into the cache.
  const labelPreview=scene.draft&&review?.intent.operation==='building-label'&&
   scene.plan===review.plan&&prior&&prior.plan===host.view().plan&&
   prior.project===scene.project&&prior.revision===scene.revision;
  // Capture the final slider sample before handles or labels. Only a
  // separately validated, identical height edit may consume this surface.
  const heightSample=scene.draft&&!review&&!gesture&&!moving&&!options.restoring&&
   cardDraft?.view===host.view()&&cardDraft.request.operation==='terrain-height'&&
   selected?.length===1&&selected[0]===cardDraft.id&&
   (Math.abs(width*dpr-w)>1e-6||Math.abs(height*dpr-h)>1e-6||w*h>5000000);
  if(scene.draft&&!labelPreview&&(heightSample||options.live||review&&review.intent.operation!=='building-label')){
   const previous=stillArt;
   if(previous)royalWatch.count('stillInvalidated');
   stillArt=null;presentEditor.parked=null;presentEditor.origin=null;presentEditor.spare=null;
   const stats=presentDraft(ctx,frame,options,moving,ink,paint,contours);
   // A parked still can serve cancellation only at its exact original pose.
   if(previous&&options.temporary&&!moving&&!previous.restored)
    presentEditor.parked={view:host.view(),image:previous};
   return stats;
  }
  const clean=presentDraft.image;
  presentDraft.image=null;
  if(options.motion)royalWatch.route('adaptive');
  const parked=presentEditor.parked;
  presentEditor.parked=null;
  if(moving||mode!=='artistic'||(scene.draft&&!labelPreview&&!options.temporary)||
     options.overview||options.live||options.marquee||options.roofDraft||options.mountainDraft||
     yardUI.hasDraft()||(options.terrainMode??'relief')!=='relief'||!ctx.resetTransform||
     !w||!h||w*h>8388608||ctx.isContextLost?.()){
   // Park one clean backing store outside hover and damage lookup.
   // A wheel reversal may land on exactly the same accepted image.
   const surface=stillArt?.surface??presentEditor.spare;
   presentEditor.spare=moving&&mode==='artistic'&&!scene.draft&&surface&&
    surface.width===w&&surface.height===h&&!ctx.isContextLost?.()?surface:null;
   if(!presentEditor.spare)presentEditor.origin=null;
   else if(stillArt)presentEditor.origin=stillArt.rebased||!stillArt.directYard||stillArt.key[0]!==scene||!yardUI.motionModel()?null:
    {view:host.view(),image:stillArt};
   if(stillArt)royalWatch.count('stillInvalidated');
   stillArt=null;
   return paint(options);
  }
  const spare=presentEditor.spare,origin=presentEditor.origin;
  presentEditor.origin=null;presentEditor.spare=null;
  const key=stillKey();
  if(selected.length&&scene.plan.areas.some(a=>a.kind==='terrainBand'&&a.generatedTerrain&&selected.includes(a.id))&&
     scene.plan.areas.some(a=>a.kind==='terrainBand'&&!a.generatedTerrain))
   return paint(options);
  // Park the one clean surface outside hover and damage lookup. Draft
  // pixels are never copied into it. A changed pose or display setting
  // discards it even when the edit is later canceled.
  const sheet=options.restoring&&nwTravelSheets.get(ctx);
  // A direct decoration restore can sample the scene differently from
  // a padded still or worker. Require the same painter and exact pose.
  if(sheet?.active&&!stillArt&&origin?.view===host.view()&&sheet.key[0]===scene&&yardUI.motionModel()&&
     origin.image.surface===spare&&key.every((v,i)=>origin.image.key[i]===v)&&
     !spare.getContext('2d').isContextLost?.()){
   sheet.pyramid?.restore.cancel();sheet.active=false;sheet.pyramid?.resume();
   canvas.dataset.rwMotion='false';canvas.dataset.rwRestore='reuse';
   royalWatch.cameraPath('restored');royalWatch.count('cameraReturn');
   stillArt=origin.image;
   if(ink)ink.previous=null;
  }
  // A refused keyboard move leaves the accepted scene unchanged. Replay
  // its clean image in full, then draw current feedback and diagnostics.
  // A validated review, rebase, lost surface or changed pose must miss.
  const guide=!stillArt&&!scene.draft&&!review&&!options.restoring&&keyboardMotion.acceptedGuide;
  const rejected=guide&&!guide.restored&&!guide.rebased&&key.every((v,i)=>guide.key[i]===v)&&
   !guide.surface.getContext('2d').isContextLost?.();
  const saved=rejected?guide:parked?.view===host.view()?parked.image:null;
  let image=stillArt??saved;
  if(saved&&ink)ink.previous=null;
  // Building names are drawn after this clean surface. Only the host's
  // validated single-label transition may carry it across revisions.
  // Filtered plans, drafts and changes to any other render input miss.
  const acceptedLabel=rename&&prior&&prior.plan===rename.before.plan&&scene.plan===rename.after.plan&&
   host.view()===rename.after&&prior.project===rename.before.document.project&&
   scene.project===rename.after.document.project&&scene.revision===prior.revision+1;
  // The camera can settle via a worker or a padded crop. Its sampling
  // can differ from a fresh edit render, even at the same final pose.
  // Permit ordinary feedback, but never carry that result to a new plan.
  const reuse=(acceptedLabel||labelPreview)&&!image.restored&&
   prior.worldId===scene.worldId&&prior.palette===scene.palette&&prior.scatter===scene.scatter&&
   prior.appearance===scene.appearance&&prior.artwork===scene.artwork&&prior.matching===scene.matching;
  const compatible=image&&key.every((v,i)=>!i||v===image.key[i])&&!image.surface.getContext('2d').isContextLost?.();
  const hit=compatible&&(image.key[0]===scene||reuse);
  royalWatch.count(hit?'stillHit':'stillMiss');
  if(scene.draft&&!hit){
   stillArt=null;
   const base=image?.key[0],accepted=host.view();
   if(!options.temporary||!compatible||image.restored||base.draft||base.plan!==accepted.plan||
      base.revision!==accepted.revision||base.project!==accepted.document.project||
      options.restoring||canvas.dataset.rwRestore==='pending')return paint(options);
   const stats=paint({...options,acceptedScene:base});
   if(host.view()===accepted&&!ctx.isContextLost?.())presentEditor.parked={view:accepted,image};
   return stats;
  }
  if(hit)royalWatch.route('still');
  if(hit&&saved)stillArt=image;
  if(hit&&rejected){ctx.lineCap=image.cap;ctx.lineJoin=image.join;}
  if(hit&&acceptedLabel){
   image.key=key;
   // This is valid for the proven label transition and feedback. A
   // later public cancellation must sample the current revision anew.
   image.rebased=true;
   // Compare both label layouts, including displaced neighbours and leaders.
   if(ink?.previous?.view===rename.before)ink.previous={...ink.previous,view:rename.after};
  }
  if(!hit){
   if(image)royalWatch.count('stillInvalidated');
   stillArt=null;
   // Obtain a clean frame from the existing camera/atlas path. Never
   // promote a motion layer, selection outline or drag preview to artwork.
   const resume=options.allowPreview&&!yardUI.busy()&&
    (options.restoring||canvas.dataset.rwRestore==='pending')?()=>{
     // Re-enter through the editor. A newly started wheel or drag owns
     // the next frame and always wins over a late worker completion.
     if(canvas.isConnected&&!mapFrames.pending()&&!navigatorUI?.inMotion)
      mapFrames.queue(false,true);
    }:null;
   // Fractional DPR can leave part of the last device pixel outside the
   // ground fill. Cover that fringe with the same opaque ground base as
   // nwDrawNative so neither capture nor restoration blends old ink.
   const right=width*dpr,bottom=height*dpr;
   if(w>right||h>bottom){
    ctx.save();
    try{
     ctx.resetTransform();ctx.fillStyle='#e6e5d8';
     if(w>right)ctx.fillRect(Math.floor(right),0,w-Math.floor(right),h);
     if(h>bottom)ctx.fillRect(0,Math.floor(bottom),w,h-Math.floor(bottom));
    }finally{ctx.restore();}
   }
   // Only reuse the image before warnings, handles and contours. The
   // ordinary camera still owns capture, travel preparation and overlays.
   // An integer backing may use a different sample origin. Require
   // the exact padded buffer and crop for that case.
   function acceptedArtwork(){
    const move=commitReview.motion;
    function reject(reason){
     if(move?.applied.intent.operation==='terrain-height'){
      royalWatch.count('heightFallback');royalWatch.count(reason);
     }
    }
    if(!move||!clean||resume||options.restoring||scene.draft||!options.allowPreview||
       options.roadFinishDraft||options.overview||clean.back.isContextLost?.()||
       move.result!==host.view()||move.result.plan!==scene.plan||
       (!clean.padded&&Math.abs(width*dpr-w)<=1e-6&&Math.abs(height*dpr-h)<=1e-6&&w*h<=5000000))return reject('heightGuard');
    const old=clean.key[0],q=move.applied;
    const heightEdit=q.intent.operation==='terrain-height';
    const water=q.intent.operation==='automatic-crossing'&&q.intent.edit?.operation==='container-reshape'&&
     q.effects.length===1&&q.effects[0].kind==='waterBody'&&q.effects[0].id===q.intent.edit.targetId;
    if(!old.draft||(!heightEdit&&old.plan!==q.plan)||old.worldId!==scene.worldId||old.revision+1!==scene.revision||
       old.revision!==q.baseRevision||old.project==null||scene.project!==move.result.document.project||
       old.artwork||scene.artwork||old.matching||scene.matching||!water&&(old.scatter||scene.scatter)||
       old.appearance?.regions?.length||old.appearance?.objects?.some(r=>r.settings.character)||
       clean.camera.x!==camera.x||clean.camera.y!==camera.y||clean.camera.zoom!==camera.zoom)return reject('heightSource');
    const expected=[old,width,height,dpr,w,h,view.quality,view.groundDetail,view.waterDetail,
     view.roadDetail,view.scatterDetail,view.previewArchitecture,options.contrastOutlines,
     countryCoverage,vergeDensity,rel10dContours,JSON.stringify(view.architecture),
     JSON.stringify(options.lighting),false];
    if(!expected.every((v,i)=>clean.key[i]===v))return reject('heightDisplay');
    function equal(a,b){
     if(Object.is(a,b))return true;
     if(!a||!b||typeof a!=='object'||typeof b!=='object'||Array.isArray(a)!==Array.isArray(b))return false;
     const keys=Object.keys(a);
     return keys.length===Object.keys(b).length&&keys.every(k=>Object.hasOwn(b,k)&&equal(a[k],b[k]));
    }
    // On this path the renderer reads building, band and access coordinates
    // exclusively from the plan. Check that entire plan, including access
    // lines, independently rebuilt on Apply. Compare all other records.
    const left=old.project.world,right=scene.project.world;
    function sameLink(a,i){
     const b=right.relations[i];
     if(equal(a,b))return true;
     // A connection may slide along its road. The station distance is
     // engine metadata. The projected endpoints themselves must match
     // the independently rebuilt plan, and every other field must match.
     if(a.kind!=='connection'||b?.kind!=='connection'||
        a.payload.targetPort?.kind!=='roadStation'||b.payload.targetPort?.kind!=='roadStation')return false;
     const port={...a.payload.targetPort,distance:b.payload.targetPort.distance};
     return equal({...a,payload:{...a.payload,targetPort:port}},b);
    }
    // A single bank edit may reuse the pre-overlay review only if the
    // independently committed project, obstacles and display agree. Read
    // editor picks from the accepted model even when pixels are identical.
    const model=water?parcelYardCache.get(scene.plan):clean.model;
    if(water&&(!equal(old.project,scene.project)||!equal(old.scatter,scene.scatter)||
       clean.model&&(!model||model.project!==scene.project||model.source!==scene.scatter||
        model.appearance!==scene.appearance||!equal(clean.model.items,model.items))||
       !equal(old.entities.map(e=>e.id===q.intent.edit.targetId?right.entities.find(t=>t.id===e.id):e),right.entities)))
     return reject('heightSource');
    if(!equal(old.plan,scene.plan)||!equal(old.appearance,scene.appearance)||!equal(old.palette,scene.palette)||
       left.relations.length!==right.relations.length||!left.relations.every(sameLink)||!equal(left.policies,right.policies)||
       !water&&old.entities!==left.entities||scene.entities!==right.entities||left.entities.length!==right.entities.length)return reject('heightChanged');
    if(heightEdit&&(!equal(q.plan,scene.plan)||q.effects.length!==1||q.effects[0].id!==q.intent.targetId))return reject('heightMultiple');
    const terrain=heightEdit||q.intent.operation==='terrain-transform';
    const changed=new Set(q.effects.map(e=>e.id));
    if(!left.entities.every((a,i)=>{
     const b=right.entities[i];
     if(a===b)return true;
     if(!changed.has(a.id))return equal(a,b);
     if(heightEdit){
      if(a.kind!=='terrainBand'||a.id!==q.intent.targetId)return false;
      return equal({...a,payload:{...a.payload,deltaMm:q.intent.deltaMm}},b);
     }
     if(terrain&&a.kind==='junction'){
      // A mountain may carry a junction. Only the exact point already
      // visible in both the reviewed and accepted plans can be reused.
      const point=scene.plan.junctions.find(j=>j.id===a.id);
      if(!point||!equal(b.geometry,{kind:'point',position:point.position}))return false;
     }else if(!(terrain?a.kind==='terrainBand':['building','accessPath'].includes(a.kind)))return equal(a,b);
     const {geometry:x,...u}=a,{geometry:y,...v}=b;
     return equal(u,v);
    }))return reject('heightChanged');
    return (target,actual,settings)=>{
     if(water&&clean.padded){
      const image=clean.padded,v=actual.view;
      if(actual.scene!==scene||v.camera.x!==camera.x||v.camera.y!==camera.y||v.camera.zoom!==camera.zoom||
         v.dpr!==dpr||image.ratio!==dpr||image.w!==v.width||image.h!==v.height||
         settings.motion||settings.overview||settings.detailSpan!==Math.max(width,height)||
         target.canvas.width!==image.surface.width||target.canvas.height!==image.surface.height||
         settings.insetX||settings.insetY||settings.contourOverlay||image.surface.getContext('2d').isContextLost?.()){
       royalWatch.count('bankFallback');return nwRenderPresentation(target,actual,settings);
      }
      target.save();
      try{target.resetTransform();target.globalCompositeOperation='copy';target.drawImage(image.surface,0,0)}
      finally{target.restore()}
      target.lineCap=clean.cap;target.lineJoin=clean.join;
      if(model)settings.yardUI?.frame(model);
      nwRenderPresentation(target,actual,{...settings,feedbackOnly:true});
      royalWatch.count('bankArtwork');royalWatch.count('acceptedArtwork');
      return {...clean.stats,hits:0,misses:0,bypassed:0};
     }
     if(target!==ctx||actual!==frame||settings.detailSpan||settings.motion||settings.overview||
        clean.back.isContextLost?.())return nwRenderPresentation(target,actual,settings);
     ctx.save();
     try{ctx.resetTransform();ctx.globalCompositeOperation='copy';ctx.drawImage(clean.surface,0,0)}
     finally{ctx.restore()}
     ctx.lineCap=clean.cap;ctx.lineJoin=clean.join;
     if(model)settings.yardUI?.frame(model);
     if(water)royalWatch.count('bankArtwork');
     nwRenderPresentation(ctx,frame,{...settings,feedbackOnly:true,promoteTerrain:terrain});
     if(heightEdit)royalWatch.count('heightArtwork');
     royalWatch.count('acceptedArtwork');
     return {...clean.stats,hits:0,misses:0,bypassed:0};
    };
   }
   const bankCommit=commitReview.motion?.applied.intent.edit?.operation==='container-reshape';
   const proof=bankCommit&&royalWatch.begin('bank-proof');
   let full;
   try{full=acceptedArtwork()}finally{if(proof)royalWatch.end(proof)}
   if(bankCommit&&!full)royalWatch.count('bankFallback');
   const stats=paint({...options,full,bankCompact:!!full&&!!clean?.padded?.compact,
    bankCommit:bankCommit&&!!full,roofCard:!!commitReview.roof&&!options.restoring&&!resume,restoring:options.restoring||!!resume,resume,hover:null,selected:[]});
   if(resume&&canvas.dataset.rwRestore==='pending'){
    presentEditor.spare=spare;
    if(hover||selected.length)nwRenderPresentation(ctx,frame,{...options,feedbackOnly:true});
    return stats;
   }
   const reusable=spare&&spare.width===w&&spare.height===h&&spare.getContext('2d');
   const surface=image?.surface??(reusable&&!reusable.isContextLost?.()?spare:nwRenderBuffer(ctx.canvas.ownerDocument));
   if(surface.height>h)surface.height=h;
   if(surface.width!==w)surface.width=w;
   if(surface.height!==h)surface.height=h;
   const back=surface.getContext('2d');
   if(!back||back.isContextLost?.()||ctx.isContextLost?.())
    return hover||selected.length?paint(options):stats;
   // A newly allocated surface starts transparent. Match it even when
   // the settled frame has transparent pixels.
   if(surface===spare)back.clearRect(0,0,w,h);
   const copy=royalWatch.begin('cache-copy');
   try{back.drawImage(ctx.canvas,0,0)}finally{royalWatch.end(copy)}
   royalWatch.count('stillRebuilt');
   image=stillArt={surface,key,stats,cap:ctx.lineCap,join:ctx.lineJoin,model:yardUI.model(),directYard:!!yardUI.motionModel(),restored:!!(options.restoring||resume)};
  }
  if(ink)ink.current=editorInk(ctx,image,scene,options,navigating);
  if(hit){
   const rects=ink&&planInk(ink.previous,ink.current);
   if(rects)restoreInk(ctx,image,ink,rects);
   else{ctx.save();ctx.resetTransform();ctx.drawImage(image.surface,0,0);ctx.restore();}
   if(image.model)yardUI.frame(image.model);
  }
  // The ordinary camera path cancels speculative edge tile work on
  // interaction. A cache hit bypasses that path. Do not let a previously
  // armed timer start a synchronous terrain pass under the next click.
  if(hover||selected.length||yardUI.busy()){
   const atlas=nwAtlases.get(ctx);
   if(atlas?.timer!=null){clearTimeout(atlas.timer);atlas.timer=null;}
   if(atlas?.idle!=null){globalThis.cancelIdleCallback?.(atlas.idle);atlas.idle=null;}
  }
  if(hover||selected.length)nwRenderPresentation(ctx,frame,{...options,feedbackOnly:true});
  return image.stats;
 }
