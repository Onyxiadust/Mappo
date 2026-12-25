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
import {nwTravelRaster} from './raster.js';

export function nwTravelPyramid(ctx,frame,options,world){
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
 const opening=!!doc.getElementById('nw-startup');
 state.rwOverview='false';state.rwPrimed='false';
 state.rwBase=w+'x'+h;state.rwReady='false';state.rwReuse='0';state.rwSource='pending';
 const tiles=[],history=[],queue=[];
 let pixels=0,serial=0,dead=false,port=null,url=null,timer=null,idle=null,buffer=null;
 let scratch=null,coarse=null;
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
 function stop(){
  clearTimeout(timer);
  if(idle!=null)globalThis.cancelIdleCallback?.(idle);
  if(port){
   // Firefox must finish its in-flight OffscreenCanvas paint. Detach the
   // old scene and let the worker exit at the next message boundary.
   port.onmessage=({data})=>data.bitmap?.close();
   port.onerror=port.onmessageerror=null;
   port.postMessage({stop:true});port=null;
  }
  if(url)URL.revokeObjectURL(url);
  url=null;
  if(scratch){scratch.width=scratch.height=1;scratch=null;}
 }
 function dispose(){
  dead=true;stop();
  for(const image of [...tiles,...history])release(image);
  if(coarse)release(coarse);
  if(buffer)release(buffer);
  tiles.length=history.length=queue.length=0;
  coarse=buffer=null;
  for(const key of ['rwReady','rwBase','rwSource','rwReuse','rwOverview','rwPrimed'])delete state[key];
 }
 function accept(surface){
  const cell=queue.shift(),image={...cell,surface};
  if(!cell.pad){
   coarse=image;state.rwOverview='true';
   if(buffer)buffer.valid=false;
  }
  else tiles.push(image);
  if(!queue.length){state.rwReady='true';stop();}
 }
 function next(){
  if(dead||!queue.length)return;
  if(!canvas.isConnected||ctx.isContextLost?.()){dispose();return}
  if(port){port.postMessage({part:queue[0]});return}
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
  stop();state.rwSource='idle';
  for(const image of tiles)release(image);
  tiles.length=0;
  plan(1024);next();
 }
 function begin(){
  if(dead||!canvas.isConnected)return;
  if(!nwStudioBundle||typeof Worker!=='function'||typeof OffscreenCanvas!=='function')return local();
  try{
   plan(2048);
   url=URL.createObjectURL(new Blob([nwStudioBundle],{type:'text/javascript'}));
   const worker=port=new Worker(url,{name:'Mappo Map Cache'});
   state.rwSource='worker';
   worker.onmessage=({data})=>{
    if(dead||worker!==port){data.bitmap?.close();return}
    if(!data.bitmap){local();return}
    accept(data.bitmap);next();
   };
   worker.onerror=event=>{event.preventDefault();if(worker===port)local()};
   worker.onmessageerror=()=>{if(worker===port)local()};
   worker.postMessage({job,part:queue[0]});
  }catch{local()}
 }
 // Overlap the first overview with the main editor's detailed paint.
 // Keep the normal debounce for bursts of edits and subsequent loads.
 if(opening)begin();else timer=setTimeout(begin,180);

 // The initial fit can change during mount. Prime only the final camera
 // and keep this padded image for the first pan or zoom out.
 let pending=null;
 function prepare(current){
  if(!opening||!doc.getElementById('nw-startup'))return;
  pending=current;
  doc.defaultView.requestAnimationFrame(()=>{
   if(dead||pending!==current||!history.length||!canvas.isConnected||!doc.getElementById('nw-startup'))return;
   pending=null;
   if(motion(current,true))state.rwPrimed='true';
  });
 }

 // Save immutable copies before the renderer can recycle its backing canvas.
 // Retain nearby views at different scales, up to 24 million pixels total.
 function remember(image,current){
  if(buffer)buffer.valid=false;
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
  pixels+=amount;
  prepare(current);
 }
 function contains(pose,width,height){
  const {image,x,y,scale}=pose;
  return x>=0&&y>=0&&x+width/scale<=image.w&&y+height/scale<=image.h;
 }
 function motion(current,prime=false){
  if(dead)return null;
  const {camera,width,height,dpr}=current;
  // Use a previously visited sharp view directly when it covers the screen.
  // Keep the CSS motion transform on Firefox, with no tile upload per tick.
  let best=null,match=Infinity;
  for(let i=history.length-1;!prime&&i>=0;i--){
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
  if(buffer?.valid){
   const pose=nwTravelPose(buffer,current);
   if(pose.scale<1.5&&contains(pose,width,height)&&!buffer.surface.getContext('2d').isContextLost?.())return pose;
  }
  // Assemble a padded view at the requested zoom. Reproject only when the
  // gesture escapes the gutter or changes level, not for every wheel event.
  const ratio=Math.min(dpr,Math.sqrt(4000000/(width*height*2.25)),5400/Math.max(width,height));
  const surface=buffer?.surface??nwRenderBuffer(doc);
  const bw=Math.ceil(width*ratio*1.5),bh=Math.ceil(height*ratio*1.5);
  if(surface.width!==bw)surface.width=bw;
  if(surface.height!==bh)surface.height=bh;
  const c=surface.getContext('2d');
  if(!c||c.isContextLost?.())return null;
  const target={width:bw,height:bh,camera:{...camera,zoom:camera.zoom*ratio}};
  buffer={surface,w:bw/ratio,h:bh/ratio,camera,ratio,valid:true};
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
  if(reused)state.rwReuse=String(++serial);
  return nwTravelPose(buffer,current);
 }
 return {dispose,remember,motion,get dead(){return dead}};
}
