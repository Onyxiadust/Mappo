import {nwCliffStores} from '../terrain/cliff-stamps.js';
// Only the expensive draw is deferred. The camera, crop, tile assembly,
// overlays and editor hit model remain owned by the normal presentation.
import {nwRenderPresentation} from '../render/presentation.js';
import {rel10dLabels} from '../labels/contours.js';
import {nwScatterPresentation} from '../../landscape/forest/picking.js';
import {yardModel} from '../../landscape/placement/survey-cache.js';

export function nwTravelRestore(ctx,schedule){
 const canvas=ctx.canvas,state=canvas.dataset;
 const recent=[];
 let pixels=0,serial=0,discarded=0,work=null,disabled=false;
 // Test the actual clip coverage once. Some offscreen implementations
 // make a diagonal edge fully opaque where the editor paints half a pixel.
 function needsDocument(){
  if(!canvas.ownerDocument?.createElement||!OffscreenCanvas.prototype.getContext)return false;
  function alpha(surface){
   surface.width=surface.height=4;
   const c=surface.getContext('2d');
   c.beginPath();c.moveTo(0,0);c.lineTo(4,0);c.lineTo(0,4);c.closePath();
   c.clip();c.fillRect(0,0,4,4);
   return c.getImageData(3,0,1,1).data[3];
  }
  try{return alpha(new OffscreenCanvas(4,4))!==alpha(canvas.ownerDocument.createElement('canvas'))}
  catch{return true}
 }
 let documentPaint;
 function release(image){
  if(image.close)image.close();
  else image.width=image.height=1;
 }
 // Splitting the browser's paint commands across unrelated tasks can
 // change rounding at translucent edges. Keep a successful paint intact.
 // If input arrives, throw away the unfinished surface before giving the
 // browser control. Only restart if the requested camera is still current.
 function local(task,frame,options,store){
  const {spec}=task,{w,h,a,d,detailSpan,insetX,insetY,separate,id}=spec;
  const win=canvas.ownerDocument.defaultView;
  task.sent=true;
  function queue(){
   task.tick=win.requestAnimationFrame(()=>{
    // Present one whole motion frame before starting a document paint.
    // This also lets the browser deliver a wheel event coalesced with it.
    if(task===work)task.tick=win.requestAnimationFrame(()=>{
     if(task===work)task.turn=setTimeout(step,0);
    });
   });
  }
  function step(){
   if(work!==task)return;
   const surface=task.surface=canvas.ownerDocument.createElement('canvas');
   const overlay=separate?{collect:true}:null;
   let poll=0;
   function checkInput(){
    const now=performance.now();
    if(now<poll)return;
    poll=now+4;
    if(win.navigator.scheduling?.isInputPending?.({includeContinuous:true}))throw task;
   }
   try{
    checkInput();
    surface.width=w;surface.height=h;
    const context=surface.getContext('2d');
    context.setTransform(a,0,0,d,0,0);
    if(store)nwCliffStores.set(context,store);
    const stats=nwRenderPresentation(context,frame,{
     detailSpan,insetX,insetY,contourOverlay:overlay,selected:[],checkInput,
     contrastOutlines:options.contrastOutlines,lighting:options.lighting
    });
    if(context.isContextLost?.()){fail();return}
    // Queued events get a turn before this result can be published.
    // Retain ownership until then so cancellation can release the surface.
    task.tick=win.requestAnimationFrame(()=>{
     if(task!==work)return;
     task.surface=null;
     complete({bitmap:surface,id,stats,cap:context.lineCap,join:context.lineJoin,labels:overlay?.labels});
    });
   }catch(error){
    if(error!==task){fail();return}
    release(surface);task.surface=null;queue();
   }
  }
  queue();
 }
 function cancel(){
  if(!work)return;
  clearTimeout(work.watch);clearTimeout(work.turn);
  if(work.tick!=null)canvas.ownerDocument.defaultView.cancelAnimationFrame(work.tick);
  if(work.surface)release(work.surface);
  if(work.reply)release(work.reply.bitmap);
  work=null;state.rwDiscarded=String(++discarded);
  if(state.rwRestore==='pending')state.rwRestore='cancelled';
 }
 function dispose(){
  cancel();
  for(const row of recent)release(row.bitmap);
  recent.length=0;pixels=0;
  for(const key of ['rwRestore','rwApplied','rwDiscarded','rwBackend'])delete state[key];
 }
 function complete(data){
  if(!work||work.spec.id!==data.id){if(data.bitmap)release(data.bitmap);return}
  if(!data.bitmap||data.bitmap.width!==work.spec.w||data.bitmap.height!==work.spec.h){
   if(data.bitmap)release(data.bitmap);fail();return;
  }
  clearTimeout(work.watch);work.reply=data;
  work.resume();
 }
 function fail(){
  disabled=true;
  const resume=work?.resume;
  cancel();
  if(resume){state.rwRestore='fallback';resume()}
 }
 function take(){
  if(!work||work.sent)return null;
  work.sent=true;
  return work.spec;
 }
 function model(scene,view,ui){
  if(!ui||!view.scatterDetail||scene.plan.hideDecor||!scene.project)return;
  const data=nwScatterPresentation(scene.scatter,scene.project,scene.palette,scene.appearance?.decorations);
  ui.frame(yardModel(scene.plan,scene.project,scene.scatter,data.instances,scene.appearance));
 }
 // Equivalent wheel landings can differ by floating point roundoff. Require
 // the same detail thresholds and less than 1e-7 backing pixels of drift.
 function matches(left,right){
  if(left.signature!==right.signature)return false;
  const l=left.view.camera,r=right.view.camera;
  if(l.zoom===r.zoom&&l.x===r.x&&l.y===r.y)return true;
  if([.5,1,1.25,2.3,5,1/(left.view.dpr*.6),.5/(left.view.dpr*.6)]
   .some(z=>Math.sign(l.zoom-z)!==Math.sign(r.zoom-z)))return false;
  return Math.abs(l.zoom/r.zoom-1)*Math.max(left.w,left.h)<1e-7&&
   Math.max(Math.abs(l.x-r.x),Math.abs(l.y-r.y))*l.zoom*Math.max(left.a,left.d)<1e-7;
 }
 function start(resume){
  function paint(target,frame,options){
   const {view,scene}=frame,{width:w,height:h}=target.canvas;
   const {a,d}=target.getTransform();
   const {detailSpan=0,insetX=0,insetY=0,contourOverlay}=options;
   const separate=!!contourOverlay;
   if(disabled||!w||!h||w*h>16600000||target.isContextLost?.()){
    cancel();state.rwRestore='fallback';
    return nwRenderPresentation(target,frame,options);
   }
   const spec={view,w,h,a,d,detailSpan,insetX,insetY,separate,
    signature:JSON.stringify([w,h,a,d,view.width,view.height,view.dpr,detailSpan,insetX,insetY,separate])};
   if(work&&!matches(spec,work.spec))cancel();
   const index=recent.findIndex(row=>matches(spec,row.spec));
   let row;
   if(index>=0){
    cancel();row=recent.splice(index,1)[0];recent.push(row);
    state.rwRestore='reuse';
   }else{
    if(!work){
     spec.id=++serial;
     // Recreate any warm cliff stamps from geometry at their original
     // pixel origin. Sending their large backing canvases would block input.
     const store=nwCliffStores.get(target);
     if(store?.active&&store.refill){
      spec.shadows=[];
      for(const [id,item] of store.items){
       if(item.W===w&&item.H===h&&item.zoom===view.camera.zoom&&!item.target.isContextLost?.()){
        // The request and its eventual presentation are two camera
       // passes. Preserve the stamps passed to the renderer across
       // that extra pass so a reverse pan sees the same shadow mask.
       item.used=store.frame;
       const {path,alpha,cut,drop,left,top}=item;
        spec.shadows.push({id,path,alpha,cut,drop,left,top});
       }
      }
     }
     work={spec,resume,sent:false,watch:setTimeout(fail,15000)};
     state.rwRestore='pending';
     documentPaint??=needsDocument();
     state.rwBackend=documentPaint?'document':'worker';
     if(documentPaint){
      // A pending document paint may reuse the editor's shadow pixels,
      // but must allocate its own surface on a miss, even if cancelled.
      const copy=store?.active&&store.refill?{...store,borrowed:true,items:new Map(
       Array.from(store.items,([key,item])=>[key,{...item}]))}:null;
      local(work,frame,options,copy);
     }else schedule();
    }
    if(!work?.reply)throw pending;
    row={...work.reply,spec:work.spec};
    work=null;
    // Two ordinary ultrawide views fit within 12 MP. Allow one larger
    // frame up to the atlas limit, evicting everything else first.
    while(recent.length&&(pixels+w*h>12000000||recent.length>=4)){
     const old=recent.shift();pixels-=old.spec.w*old.spec.h;release(old.bitmap);
    }
    recent.push(row);pixels+=w*h;
    state.rwRestore='ready';
   }
   state.rwApplied=String(Number(state.rwApplied||0)+1);
   target.save();
   try{target.resetTransform();target.drawImage(row.bitmap,0,0)}
   finally{target.restore()}
   // The next passes (especially dashed settlement outlines) inherit the
   // native renderer's stroke caps and joins on an unpadded viewport.
   if(row.cap){target.lineCap=row.cap;target.lineJoin=row.join}
   if(row.labels)rel10dLabels(row.labels,contourOverlay);
   model(scene,view,options.yardUI);
   return row.stats;
  }
  return paint;
 }
 // Stop the synchronous paint before any cache can capture a placeholder.
 // A later normal editor paint consumes the reply only if it still matches.
 const pending={};
 return {start,cancel,dispose,complete,take,fail,model,pending,
  // Only a background paint can safely start before the usual input
  // quiet period. A document paint could still block a following gesture.
  get background(){return !disabled&&!(documentPaint??=needsDocument())},
  get waiting(){return !!work},get disabled(){return disabled}};
}
