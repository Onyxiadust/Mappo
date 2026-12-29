// One pinned map per editor, plus a bounded set of detailed views. Coordinates
// are in world space: a different wheel anchor or fractional pixel offset does
// not prevent reuse. This cache is never authoritative for a settled paint.
import {nwRenderBuffer,nwStudioBundle} from 'mappo:native';
import {rel10dContours} from '../../elevation/terrain/contours.js';
import {countryCoverage} from '../../landscape/ground/coverage.js';
import {vergeDensity} from '../../landscape/ground/settings.js';
import {nwPngBounds} from '../../landscape/render/export.js';
import {countryPaint} from '../ground/sampler.js';
import {nwTravelPose} from './pose.js';
import {nwTravelRestore} from './restore.js';
import {nwTravelRaster} from './raster.js';

export function nwTravelPyramid(ctx,frame,options,world,handoff=null){
 const zoomWatch=options.zoomWatch;
 const {scene,view}=frame,canvas=ctx.canvas,doc=canvas.ownerDocument;
 const bounds=nwPngBounds(scene);
 const cx=(bounds.minX+bounds.maxX)/2,cy=(bounds.minY+bounds.maxY)/2;
 const sx=Math.max(1,bounds.maxX-bounds.minX),sy=Math.max(1,bounds.maxY-bounds.minY);
 // Keep a margin for artwork overhanging the geometry. Use the same scale
 // along both axes, including on long, narrow maps.
 const span=8192,z=span/(Math.max(sx,sy)*1.12);
 const w=sx>=sy?span:Math.ceil(span*sx/sy),h=sy>=sx?span:Math.ceil(span*sy/sx);
 const job={scene,view,lighting:options.lighting,contrastOutlines:options.contrastOutlines,
  coverage:countryCoverage,verge:vergeDensity,contours:rel10dContours};
 const state=canvas.dataset;
 let busy=false,reserved=false,initial=true,guard=null;
 const quiet=180;
 let overviewTimer=null;
 const restore=nwTravelRestore(ctx,()=>{if(!busy&&port)next()});
 const opening=!!doc.getElementById('nw-startup');
 state.rwOverview='false';state.rwPrimed='false';
 state.rwBase=w+'x'+h;state.rwReady='false';state.rwReuse='0';state.rwSource='pending';
 const tiles=[],history=[],queue=[],motionGround=new Map();
 let pixels=0,serial=0,dead=false,port=null,url=null,timer=null,idle=null,buffer=null;
 let scratch=null,coarse=null;
 const win=doc.defaultView;
 // One renderer per live map. Keep the worker across scene replacements,
 // but never its paint state. The FIFO release reply follows every reply
 // for the old scene, including a restore with a potentially reused ID.
 function releaseScene(worker){
  const entry={worker,waiting:true,wake:null};
  function finish(failed){
   if(!entry.waiting)return;
   entry.waiting=false;
   if(failed){
    worker.onerror=worker.onmessageerror=null;
    try{worker.postMessage({stop:true})}catch{}
    entry.worker=null;
   }
   entry.wake?.();
  }
  worker.onmessage=({data})=>{
   if(data.released)finish(false);
   else data.bitmap?.close();
  };
  worker.onerror=worker.onmessageerror=()=>finish(true);
  try{worker.postMessage({release:true})}catch{finish(true)}
  return entry;
 }
 let settled=null,pending=null,revision=0,returnView=null;
 function forgetReturn(){
  if(returnView)release(returnView);
  returnView=null;
 }
 // Send a full, small artistic view first. Generate the permanent base in
 // guarded sections so masks and temporary paint surfaces stay tile-sized.
 const part=(x,y,width,height,ratio,pad)=>({
  w:width,h:height,span:span*ratio,pad,
  camera:{x:cx+(x+width/2-w*ratio/2)/(z*ratio),
   y:cy-(y+height/2-h*ratio/2)/(z*ratio),zoom:z*ratio}
 });
 function plan(edge){
  queue.length=0;
  if(!coarse)queue.push(part(0,0,Math.ceil(w/4),Math.ceil(h/4),.25,0));
  const cells=[];
  for(let y=0;y<h;y+=edge)for(let x=0;x<w;x+=edge)
   cells.push(part(x,y,Math.min(edge,w-x),Math.min(edge,h-y),1,64));
  const distance=cell=>Math.hypot(cell.camera.x-view.camera.x,cell.camera.y-view.camera.y);
  queue.push(...cells.sort((a,b)=>distance(a)-distance(b)));
 }
 function release(image){
  if(image.surface.close)image.surface.close();
  else image.surface.width=image.surface.height=1;
 }
 // The first part stays in the queue until a real bitmap arrives.
 // Let foreground views settle during the existing edit debounce.
 // A restore can use the prepared scene immediately, even during this turn.
 function scheduleOverview(){
  clearTimeout(overviewTimer);
  overviewTimer=setTimeout(()=>{
   overviewTimer=null;
   if(port&&!dead)next();
  },quiet);
 }
 function stop(){
  clearTimeout(overviewTimer);overviewTimer=null;
  clearTimeout(timer);clearTimeout(guard);guard=null;reserved=false;busy=false;
  if(idle!=null)globalThis.cancelIdleCallback?.(idle);
  if(port){
   // Firefox must finish its in-flight OffscreenCanvas paint. Detach the
   // old scene and let the worker exit at the next message boundary.
   port.onmessage=({data})=>data.bitmap?.close();
   port.onerror=port.onmessageerror=null;
   try{port.postMessage({stop:true})}catch{}
   port=null;
  }
  if(url)URL.revokeObjectURL(url);
  url=null;
  if(scratch){scratch.width=scratch.height=1;scratch=null;}
 }
 function dispose(replacing=false){
  if(dead)return;
  dead=true;restore.dispose();cancelPreparation();settled=null;
  let nextWorker=null;
  if(handoff)handoff.wake=null;
  if(replacing&&canvas.isConnected&&!ctx.isContextLost?.()){
   nextWorker=handoff??(port?releaseScene(port):null);
   port=null;
  }else if(handoff)port=handoff.worker;
  handoff=null;
  stop();
  for(const image of [...tiles,...history])release(image);
  if(coarse)release(coarse);
  if(buffer)release(buffer);
  tiles.length=history.length=queue.length=0;
  forgetReturn();motionGround.clear();
  coarse=buffer=null;
  for(const key of ['rwReady','rwBase','rwSource','rwReuse','rwOverview','rwPrimed'])delete state[key];
  return nextWorker;
 }
 function accept(surface){
  const cell=queue.shift(),image={...cell,surface};
  if(!cell.pad){
   coarse=image;state.rwOverview='true';
  }
  else tiles.push(image);
  if(!queue.length){state.rwReady='true';if(!port)stop();}
  // Better artwork does not invalidate pixels from this same scene. Refresh
  // on the overview and final tile, never once per tile or during a gesture.
  if(!cell.pad||!queue.length){
   revision++;
   if(settled&&state.rwMotion!=='true')prepare(settled);
  }
 }
 // Reserve the worker at input delivery, before even the first moving
 // frame. A tile already painting can finish, but never start its successor
 // ahead of the final view. A new gesture also invalidates any late reply.
 function prioritize(final){
  if(dead||!port)return false;
  const interrupted=restore.waiting;
  // A wheel can lose focus before its first animation tick, leaving no
  // presentation to release the reservation. The motion flag takes over
  // once the first frame arrives, even for a long stationary drag.
  if(!reserved&&state.rwMotion!=='true'){
   guard=setTimeout(()=>{
    guard=null;
    if(!dead&&state.rwMotion!=='true'&&!restore.waiting)resume();
   },160);
  }
  reserved=true;
  restore.cancel();
  cancelPreparation();
  if(!final)return interrupted;
  return canvas.width*canvas.height<=8388608&&restore.background;
 }
 function resume(){
  clearTimeout(guard);guard=null;reserved=false;
  if(port&&!busy&&!restore.waiting)next();
 }
 function next(){
  if(dead||busy)return;
  if(!canvas.isConnected||ctx.isContextLost?.()){dispose();return}
  if(port){
   // At most one job can own the scene. The newest viewport takes
   // precedence over the next section of the 8192-pixel overview.
   const spec=restore.take();
   if(!spec&&(!queue.length||overviewTimer!=null||reserved||state.rwMotion==='true'))return;
   busy=true;
   try{
    const message=spec?{restore:spec}:{part:queue[0]};
    if(initial){message.job=job;initial=false;}
    const dispatch=zoomWatch?.begin('camera-dispatch');
    try{port.postMessage(message)}finally{zoomWatch?.end(dispatch)}
   }catch{local()}
   return;
  }
  if(!queue.length)return;
  // Sandboxed file viewers can deny blob workers. Keep the same renderer
  // and draw just one smaller section per idle callback in that case.
  function draw(){
   idle=null;
   if(dead)return;
   if(doc.hidden||state.rwMotion==='true'){
    timer=setTimeout(next,250);return;
   }
   const localPaint=zoomWatch?.begin('camera-local');
   try{
    const cell=queue[0];
    scratch??=nwRenderBuffer(doc);
    nwTravelRaster(scratch,job,cell);
    const surface=nwRenderBuffer(doc);
    surface.width=scratch.width;surface.height=scratch.height;
    surface.getContext('2d').drawImage(scratch,0,0);
    accept(surface);next();
   }catch{state.rwSource='overview';stop();}finally{zoomWatch?.end(localPaint)}
  }
  if(globalThis.requestIdleCallback)idle=globalThis.requestIdleCallback(draw);
  else timer=setTimeout(draw,80);
 }
 function local(){
  if(dead)return;
  stop();restore.fail();state.rwSource='idle';
  if(state.rwReady==='true')return;
  for(const image of tiles)release(image);
  tiles.length=0;
  plan(1024);next();
 }
 function begin(){
  if(dead)return;
  if(!canvas.isConnected){dispose();return}
  if(!handoff&&(!nwStudioBundle||typeof Worker!=='function'||typeof OffscreenCanvas!=='function'))return local();
  try{
   if(handoff?.waiting){
    // Use the same failure window as a foreground restore. Never let
    // an unresponsive old renderer stall the new camera indefinitely.
    handoff.wake=()=>{clearTimeout(timer);begin()};
    timer=setTimeout(()=>{
     if(dead||!handoff?.waiting)return;
     handoff.wake=null;port=handoff.worker;handoff=null;local();
    },15000);
    return;
   }
   plan(2048);
   port=handoff?.worker;
   handoff=null;
   if(!port){
    url=URL.createObjectURL(new Blob([nwStudioBundle],{type:'text/javascript'}));
    port=new Worker(url,{name:'Mappo Map Cache'});
   }
   const worker=port;
   state.rwSource='worker';
   worker.onmessage=({data})=>{
    if(dead||worker!==port){data.bitmap?.close();return}
    busy=false;
    if(data.prepared){
     // A retired scene has a different message handler. Only this
     // owner can grant the draw, and its next release cancels the grant.
     scheduleOverview();
     if(restore.waiting)next();
     return;
    }
    if(data.id!=null){restore.complete(data);next();return}
    if(!data.bitmap){local();return}
    accept(data.bitmap);next();
   };
   worker.onerror=event=>{event.preventDefault();if(worker===port)local()};
   worker.onmessageerror=()=>{if(worker===port)local()};
   next();
  }catch{local()}
 }
 // Prepare the opening worker during the main editor's detailed paint.
 // Coalesce repeated edits before cloning a new scene.
 if(opening)begin();else timer=setTimeout(begin,quiet);

 function cancelPreparation(){
  const task=pending;
  if(!task)return;
  pending=null;
  if(task.surface){release(task);task.surface=null}
  zoomWatch?.count('warmCancel');
  task.advance=null;
  if(task.frame!=null)win.cancelAnimationFrame?.(task.frame);
  if(task.idle!=null)win.cancelIdleCallback?.(task.idle);
  if(task.timer!=null)win.clearTimeout(task.timer);
 }
 function covered(current,limit=1.5){
  if(!buffer||buffer.surface.getContext('2d')?.isContextLost?.())return null;
  const pose=nwTravelPose(buffer,current);
  return (!buffer.transient||limit>1.5)&&pose.scale<limit&&contains(pose,current.width,current.height)?pose:null;
 }
 // Coalesce fits, resizes and file replacement. The opening screen waits
 // for its first image. A loaded map and later poses warm at idle instead.
 function prepare(current){
  // A repeated settle at an unchanged revision may retain the alternate
  // view. A replacement scene or a resized backing cannot use it.
  if(returnView&&(returnView.revision!==revision||returnView.width!==current.width||
     returnView.height!==current.height||returnView.dpr!==current.dpr))forgetReturn();
  if(overviewTimer!=null)scheduleOverview();
  // Keep a partially prepared view across duplicate settle callbacks.
  if(pending&&pending.revision===revision&&settled?.width===current.width&&
     settled.height===current.height&&settled.dpr===current.dpr&&
     settled.camera.x===current.camera.x&&settled.camera.y===current.camera.y&&
     settled.camera.zoom===current.camera.zoom)return;
  cancelPreparation();
  settled=current;
  const pose=covered(current);
  state.rwPrimed=String(!!pose);
  if(pose&&buffer.revision===revision){
   // Recenter before another ordinary drag can run out of spare image.
   const {x,y,scale}=pose,dx=current.width/scale,dy=current.height/scale;
   if(scale<=1.2&&x>=dx/10&&y>=dy/10&&x+dx*1.1<=buffer.w&&y+dy*1.1<=buffer.h)return;
  }
  const task=pending={revision};
  function later(){
   if(win.requestIdleCallback)task.idle=win.requestIdleCallback(warm,{timeout:140});
   else task.timer=win.setTimeout(warm,8);
  }
  function warm(){
   if(pending!==task||dead)return;
   task.idle=task.frame=task.timer=null;
   if(!history.length||!canvas.isConnected||ctx.isContextLost?.()||state.rwMotion==='true'){
    cancelPreparation();return;
   }
   const token=zoomWatch?.begin('camera-warm'),start=win.performance.now();
   try{
    // Only publish the complete image. Yield between bands so input
    // can cancel a replacement without exposing a partial frame.
    zoomWatch?.count('warmSlice');
    let result=task.advance?task.advance():compose(current,true,false,task);
    for(let part=1;part<3&&result===false&&win.performance.now()-start<3&&
          !win.navigator?.scheduling?.isInputPending?.();part++)result=task.advance();
    if(result===false){later();return}
    if(result){
     state.rwPrimed='true';zoomWatch?.count('warmReady');
     task.surface=null;pending=null;task.advance=null;
    }else cancelPreparation();
   }finally{
    zoomWatch?.warmSlice?.(win.performance.now()-start);
    zoomWatch?.end(token);
   }
  }
  if(opening&&doc.getElementById('nw-startup'))task.frame=win.requestAnimationFrame(warm);
  else later();
 }

 // Save immutable snapshots. Padded renderer surfaces remain recyclable.
 // Scale storage with the active backing and available device class.
 // The original hard ceiling still bounds all full-detail history.
 function allowance(current){
  const pixels=current.width*current.height*current.dpr**2;
  const tight=win.navigator?.deviceMemory<=4;
  return Math.min(tight?12000000:24000000,Math.max(6000000,Math.ceil(pixels*(tight?4:8))));
 }
 function remember(image,current){
  if(!image||dead)return;
  const {camera,w,h,surface}=image;
  const amount=surface.width*surface.height;
  const budget=allowance(current);
  if(!amount||amount>budget)return;
  const i=history.findIndex(row=>row.camera.x===camera.x&&row.camera.y===camera.y&&
   row.camera.zoom===camera.zoom&&row.surface.width===surface.width&&row.surface.height===surface.height&&row.w===w&&row.h===h);
  if(i>=0){
   if(i!==history.length-1)revision++;
   history.push(history.splice(i,1)[0]);prepare(current);return;
  }
  let spare=null;
  while(history.length&&(pixels+amount>budget||history.length>=Math.min(12,Math.max(3,Math.ceil(budget/amount))))){
   const old=history.shift();pixels-=old.surface.width*old.surface.height;
   const back=!spare&&old.surface.width===surface.width&&old.surface.height===surface.height&&old.surface.getContext('2d');
   if(back&&!back.isContextLost?.())spare=old.surface;
   else release(old);
  }
  let copy=surface;
  if(image.copy){
   // The unpadded travel snapshot already contains precisely these pixels.
   // Hand it to history once and return the evicted slot for the next pose.
   image.pinned=true;image.spare=spare;
  }else{
   copy=spare??nwRenderBuffer(doc);
   if(copy.width!==surface.width)copy.width=surface.width;
   if(copy.height!==surface.height)copy.height=surface.height;
   const c=copy.getContext('2d');
   if(!c||c.isContextLost?.())return;
   c.globalCompositeOperation='copy';c.drawImage(surface,0,0);
  }
  if(spare)zoomWatch?.count('warmSurfaceReuse');
  history.push({surface:copy,camera:{...camera},w,h,ratio:surface.width/w});
  pixels+=amount;revision++;
  prepare(current);
 }
 function contains(pose,width,height){
  const {image,x,y,scale}=pose;
  return x>=0&&y>=0&&x+width/scale<=image.w&&y+height/scale<=image.h;
 }
 function motion(current){
  if(dead)return null;
  cancelPreparation();
  settled=null;
  const {camera,width,height,dpr}=current;
  // Use a previously visited sharp view directly when it covers the screen.
  // Keep the CSS motion transform on Firefox, with no tile upload per tick.
  let best=null,match=Infinity;
  for(let i=history.length-1;i>=0;i--){
   const row=history[i],pose=nwTravelPose(row,current);
   if(pose.scale<.72||pose.scale>1.4||!contains(pose,width,height)||row.surface.getContext('2d').isContextLost?.())continue;
   const distance=Math.abs(Math.log(pose.scale));
   if(distance<match){best=pose;match=distance;}
   if(distance===0)break;
  }
  if(best&&best.image!==history.at(-1))state.rwReuse=String(++serial);
  const zooming=(buffer??history.at(-1))?.camera.zoom!==camera.zoom;
  if(!zooming){
   // Only a live pan can revisit this second gutter. It never
   // participates in stills, wheel sampling or a new scene.
   let match=best??covered(current);
   if(!match&&returnView&&returnView.revision===revision&&returnView.camera.zoom===camera.zoom&&
      returnView.width===width&&returnView.height===height&&returnView.dpr===dpr&&
      !returnView.surface.getContext('2d')?.isContextLost?.()){
    const pose=nwTravelPose(returnView,current);
    if(contains(pose,width,height)){
     match=pose;returnView=buffer;buffer=pose.image;
     zoomWatch?.count('panReturn');
    }
   }
   zoomWatch?.count(best?'cameraHistory':match?'cameraBuffer':'cameraCompose');
   if(match)return match;
   if(returnView)zoomWatch?.count('panReturnMiss');
   const token=zoomWatch?.begin('pan-compose');
   try{return compose(current,false)}finally{zoomWatch?.end(token)}
  }
  // While wheeling, stretch a covered gutter for another step before
  // composing millions of pixels. Neither prepare nor remember uses it
  // as an exact still. The ordinary pan threshold stays unchanged.
  forgetReturn();
  const watch=zoomWatch;
  // A recent sharp layer can also cover further inward steps. Prefer
  // the existing detailed buffer at its normal threshold before stretching.
  let reusable=best??covered(current,2.25);
  if(!reusable)for(let i=history.length-1;i>=0;i--){
   const row=history[i],pose=nwTravelPose(row,current);
   if(pose.scale<1.4||pose.scale>2.25||!contains(pose,width,height)||row.surface.getContext('2d').isContextLost?.())continue;
   reusable=pose;break;
  }
  watch?.count(!reusable?'cameraCompose':reusable.image===buffer?'cameraBuffer':'cameraHistory');
  const token=watch?.begin(reusable?'zoom-reuse':'zoom-compose');
  try{
   watch?.count(reusable?'zoomReuse':'zoomCompose');
   return reusable??compose(current,false,true);
  }finally{if(token)watch.end(token)}
 }
 function compose(current,preparing,wheel=false,task=null){
  const {camera,width,height,dpr}=current;
  // Assemble a padded view at the requested zoom. Reproject only when the
  // gesture escapes the gutter or changes level, not for every wheel event.
  const ratio=Math.min(dpr,Math.sqrt((wheel?2250000:4000000)/(width*height*2.25)),5400/Math.max(width,height));
  const bw=Math.ceil(width*ratio*1.5),bh=Math.ceil(height*ratio*1.5);
  // Keep the old frame available until the idle replacement is complete.
  // Charge temporary overlap to the existing detail budget. Never evict a
  // useful sharp view just to refresh an already covered camera.
  const previous=buffer;
  const budget=allowance(current);
  if(preparing)forgetReturn();
  if(preparing&&previous&&pixels+bw*bh>budget){
   if(covered(current))return null;
   while(history.length>1&&pixels+bw*bh>budget){
    const old=history.shift();pixels-=old.surface.width*old.surface.height;release(old);
   }
  }
  // Charge both buffers against the existing budget. Never displace
  // sharp history for an optional return path. Recycle the older gutter.
  const keep=!preparing&&!wheel&&previous&&!previous.transient&&previous.revision===revision&&
   previous.width===width&&previous.height===height&&previous.dpr===dpr&&
   previous.camera.zoom===camera.zoom&&pixels+previous.surface.width*previous.surface.height+bw*bh<=budget;
  if(!keep){
   if(!preparing&&!wheel&&previous&&pixels+previous.surface.width*previous.surface.height+bw*bh>budget)
    zoomWatch?.count('panBudgetMiss');
   forgetReturn();
  }
  if(keep&&returnView)zoomWatch?.count('panSurfaceReuse');
  const surface=keep?(returnView?.surface??nwRenderBuffer(doc)):
   !preparing&&previous?previous.surface:nwRenderBuffer(doc);
  if(keep)returnView=null;
  if(task)task.surface=surface;
  if(surface.width!==bw)surface.width=bw;
  if(surface.height!==bh)surface.height=bh;
  const c=surface.getContext('2d');
  if(!c||c.isContextLost?.())return null;
  // Align just the temporary backing to whole source pixels. The
  // returned pose retains the exact camera including fractional input.
  let center={...camera},strips=null;
  const tileCount=tiles.length,base=coarse??world;
  if(keep&&previous.ratio===ratio&&previous.tileCount===tileCount&&
     !previous.surface.getContext('2d')?.isContextLost?.()){
   const scale=camera.zoom*ratio;
   const dx=Math.round((previous.camera.x-camera.x)*scale);
   const dy=Math.round((camera.y-previous.camera.y)*scale);
   const l=Math.max(0,dx),t=Math.max(0,dy),r=Math.min(bw,bw+dx),b=Math.min(bh,bh+dy);
   const aligned=dx===(previous.camera.x-camera.x)*scale&&dy===(camera.y-previous.camera.y)*scale;
   if((aligned||bw*bh>=500000)&&l<r&&t<b&&(r-l)*(b-t)>=bw*bh*.25){
    center.x=previous.camera.x-dx/scale;center.y=previous.camera.y+dy/scale;
    c.drawImage(previous.surface,l-dx,t-dy,r-l,b-t,l,t,r-l,b-t);
    strips=[];
    if(dx)strips.push({l:dx>0?0:r,r:dx>0?l:bw,t:0,b:bh});
    if(dy)strips.push({l,r,t:dy>0?0:b,b:dy>0?t:bh});
    zoomWatch?.count('panStrip');zoomWatch?.count('panSavedPixels',(r-l)*(b-t));
   }
  }else if(keep)zoomWatch?.count('panStripReset');
  const target={width:bw,height:bh,camera:{...center,zoom:camera.zoom*ratio}};
  let clip=null;
  function put(row){
   const {x,y,scale}=nwTravelPose(row,target);
   const l=-x*scale,t=-y*scale,r=l+row.w*scale,b=t+row.h*scale;
   if(l>=bw||t>=bh||r<=0||b<=0)return false;
   if(clip&&(l>=clip.r+1||t>=clip.b+1||r<=clip.l-1||b<=clip.t-1))return false;
   if(row.pad){
    // Clip on common integer edges, sampling the guard pixels on each side.
    const pad=row.pad*scale;
    c.save();c.beginPath();
    c.rect(Math.round(l),Math.round(t),Math.round(r)-Math.round(l),Math.round(b)-Math.round(t));
    c.clip();c.drawImage(row.surface,l-pad,t-pad,r-l+2*pad,b-t+2*pad);c.restore();
   }else c.drawImage(row.surface,l,t,r-l,b-t);
   return true;
  }
  const density=row=>row.camera.zoom*row.ratio;
  const detail=history.filter(row=>density(row)>=target.camera.zoom/2||!coarse);
  const distance=row=>Math.abs(Math.log(density(row)/target.camera.zoom));
  detail.sort((a,b)=>distance(b)-distance(a));
  // All sharp map captures include opaque ground. Skip layers hidden
  // completely behind a sharp image, leaving a pixel for filtering.
  let start=-1;
  for(let i=detail.length-1;i>=0;i--){
   const row=detail[i],{x,y,scale}=nwTravelPose(row,target);
   if(x*scale>=1&&y*scale>=1&&(row.w-x)*scale>bw+1&&(row.h-y)*scale>bh+1&&
      !row.surface.getContext('2d').isContextLost?.()){start=i;break}
  }
  let reused=false;
  function paintPart(bounds){
   clip=bounds;
   c.save();
   try{
    if(clip){
     c.beginPath();c.rect(clip.l,clip.t,clip.r-clip.l,clip.b-clip.t);c.clip();
    }
     c.fillStyle=current.groundDetail?'#e4dcc0':'#e6e5d8';c.fillRect(0,0,bw,bh);
     // Mappo's countryside extends beyond the object bounds. Cover that space
     // with the same world-anchored terrain sampler instead of an empty matte.
     if(current.groundDetail&&job.coverage&&!contains(nwTravelPose(base,target),bw,bh)){
      const token=zoomWatch?.begin('motion-ground');
      try{countryPaint(c,scene.plan,target.camera,bw,bh,job.coverage,Math.max(bw,bh),0,zoomWatch,false,motionGround,clip)}
      finally{zoomWatch?.end(token)}
     }
    if(start<0){
     put(base);
     if(target.camera.zoom>z/4)for(let i=0;i<tileCount;i++)put(tiles[i]);
    }else zoomWatch?.count('cameraCovered');
    for(let i=Math.max(0,start);i<detail.length;i++){
     const row=detail[i];
     if(row.surface.getContext('2d').isContextLost?.())continue;
     if(put(row)&&row!==history.at(-1))reused=true;
    }
   }finally{c.restore()}
  }
  let top=0;
  function advance(){
   if(c.isContextLost?.())return null;
   if(task){
    const bottom=Math.min(bh,top+Math.max(1,Math.floor(240000/bw)));
    paintPart({l:0,r:bw,t:top,b:bottom});
    top=bottom;
    if(top<bh)return false;
   }else if(strips){
    for(const part of strips)paintPart(part);
   }else{
    if(!wheel)zoomWatch?.count('panFull');
    paintPart(null);
   }
   if(c.isContextLost?.())return null;
   if(reused&&!preparing)state.rwReuse=String(++serial);
   buffer={surface,w:bw/ratio,h:bh/ratio,camera:center,tileCount,ratio,revision,transient:wheel,width,height,dpr};
   if(keep)returnView=previous;
   else if(previous&&previous.surface!==surface)release(previous);
   return nwTravelPose(buffer,current);
  }
  if(task)task.advance=advance;
  return advance();
 }
 return {dispose,remember,motion,restore,prioritize,resume,get online(){return !!port},get dead(){return dead}};
}
