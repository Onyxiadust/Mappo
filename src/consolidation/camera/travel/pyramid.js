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
 const tiles=[],history=[],queue=[];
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
 let settled=null,pending=null,revision=0;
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
    port.postMessage(message);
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
   try{
    const cell=queue[0];
    scratch??=nwRenderBuffer(doc);
    nwTravelRaster(scratch,job,cell);
    const surface=nwRenderBuffer(doc);
    surface.width=scratch.width;surface.height=scratch.height;
    surface.getContext('2d').drawImage(scratch,0,0);
    accept(surface);next();
   }catch{state.rwSource='overview';stop();}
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
  if(task.frame!=null)win.cancelAnimationFrame?.(task.frame);
  if(task.idle!=null)win.cancelIdleCallback?.(task.idle);
  if(task.timer!=null)win.clearTimeout(task.timer);
 }
 function covered(current){
  if(!buffer||buffer.surface.getContext('2d')?.isContextLost?.())return null;
  const pose=nwTravelPose(buffer,current);
  return pose.scale<1.5&&contains(pose,current.width,current.height)?pose:null;
 }
 // Coalesce fits, resizes and file replacement. The opening screen waits
 // for its first image. A loaded map and later poses warm at idle instead.
 function prepare(current){
  if(overviewTimer!=null)scheduleOverview();
  cancelPreparation();
  settled=current;
  const pose=covered(current);
  state.rwPrimed=String(!!pose);
  if(pose&&buffer.revision===revision){
   // Recenter before another ordinary drag can run out of spare image.
   const {x,y,scale}=pose,dx=current.width/scale,dy=current.height/scale;
   if(scale<=1.2&&x>=dx/10&&y>=dy/10&&x+dx*1.1<=buffer.w&&y+dy*1.1<=buffer.h)return;
  }
  const task=pending={};
  function warm(){
   if(pending!==task||dead)return;
   pending=null;
   if(!history.length||!canvas.isConnected||ctx.isContextLost?.()||state.rwMotion==='true')return;
   if(compose(current,true))state.rwPrimed='true';
  }
  if(opening&&doc.getElementById('nw-startup'))task.frame=win.requestAnimationFrame(warm);
  else if(win.requestIdleCallback)task.idle=win.requestIdleCallback(warm,{timeout:500});
  else task.timer=win.setTimeout(warm,32);
 }

 // Save immutable copies before the renderer can recycle its backing canvas.
 // Retain nearby views at different scales, up to 24 million pixels total.
 function remember(image,current){
  if(!image||dead)return;
  const {camera,w,h,surface}=image;
  const amount=surface.width*surface.height;
  if(!amount||amount>24000000)return;
  const i=history.findIndex(row=>row.camera.x===camera.x&&row.camera.y===camera.y&&
   row.camera.zoom===camera.zoom&&row.surface.width===surface.width&&row.surface.height===surface.height&&row.w===w&&row.h===h);
  if(i>=0){history.push(history.splice(i,1)[0]);prepare(current);return}
  while(history.length&&(pixels+amount>24000000||history.length>=12)){
   const old=history.shift();pixels-=old.surface.width*old.surface.height;release(old);
  }
  const copy=nwRenderBuffer(doc);
  copy.width=surface.width;copy.height=surface.height;
  const c=copy.getContext('2d');
  if(!c||c.isContextLost?.())return;
  c.drawImage(surface,0,0);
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
  if(best){
   if(best.image!==history.at(-1))state.rwReuse=String(++serial);
   return best;
  }
  return covered(current)??compose(current,false);
 }
 function compose(current,preparing){
  const {camera,width,height,dpr}=current;
  // Assemble a padded view at the requested zoom. Reproject only when the
  // gesture escapes the gutter or changes level, not for every wheel event.
  const ratio=Math.min(dpr,Math.sqrt(4000000/(width*height*2.25)),5400/Math.max(width,height));
  const bw=Math.ceil(width*ratio*1.5),bh=Math.ceil(height*ratio*1.5);
  // Keep the old frame available until the idle replacement is complete.
  // Charge temporary overlap to the existing detail budget. Never evict a
  // useful sharp view just to refresh an already covered camera.
  const previous=buffer;
  if(preparing&&previous&&pixels+bw*bh>24000000){
   if(covered(current))return null;
   while(history.length>1&&pixels+bw*bh>24000000){
    const old=history.shift();pixels-=old.surface.width*old.surface.height;release(old);
   }
  }
  const surface=!preparing&&previous?previous.surface:nwRenderBuffer(doc);
  if(surface.width!==bw)surface.width=bw;
  if(surface.height!==bh)surface.height=bh;
  const c=surface.getContext('2d');
  if(!c||c.isContextLost?.())return null;
  const target={width:bw,height:bh,camera:{...camera,zoom:camera.zoom*ratio}};
  c.fillStyle=current.groundDetail?'#e4dcc0':'#e6e5d8';c.fillRect(0,0,bw,bh);
  // Mappo's countryside extends beyond the object bounds. Cover that space
  // with the same world-anchored terrain sampler instead of an empty matte.
  if(current.groundDetail&&job.coverage&&!contains(nwTravelPose(coarse??world,target),bw,bh))
   countryPaint(c,scene.plan,target.camera,bw,bh,job.coverage,Math.max(bw,bh));
  function put(row){
   const {x,y,scale}=nwTravelPose(row,target);
   const l=-x*scale,t=-y*scale,r=l+row.w*scale,b=t+row.h*scale;
   if(l>=bw||t>=bh||r<=0||b<=0)return false;
   if(row.pad){
    // Clip on common integer edges, sampling the guard pixels on each side.
    const pad=row.pad*scale;
    c.save();c.beginPath();
    c.rect(Math.round(l),Math.round(t),Math.round(r)-Math.round(l),Math.round(b)-Math.round(t));
    c.clip();c.drawImage(row.surface,l-pad,t-pad,r-l+2*pad,b-t+2*pad);c.restore();
   }else c.drawImage(row.surface,l,t,r-l,b-t);
   return true;
  }
  put(coarse??world);
  if(target.camera.zoom>z/4)for(const tile of tiles)put(tile);
  const density=row=>row.camera.zoom*row.ratio;
  const detail=history.filter(row=>density(row)>=target.camera.zoom/2||!coarse);
  const distance=row=>Math.abs(Math.log(density(row)/target.camera.zoom));
  detail.sort((a,b)=>distance(b)-distance(a));
  let reused=false;
  for(const row of detail){
   if(row.surface.getContext('2d').isContextLost?.())continue;
   if(put(row)&&row!==history.at(-1))reused=true;
  }
  if(c.isContextLost?.())return null;
  if(reused&&!preparing)state.rwReuse=String(++serial);
  buffer={surface,w:bw/ratio,h:bh/ratio,camera:{...camera},ratio,revision};
  if(previous&&previous.surface!==surface)release(previous);
  return nwTravelPose(buffer,current);
 }
 return {dispose,remember,motion,restore,prioritize,resume,get online(){return !!port},get dead(){return dead}};
}
