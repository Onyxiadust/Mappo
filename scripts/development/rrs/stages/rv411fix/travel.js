// RV4-11A. The camera must not wait for textures, shadows or layout to
// render a newly exposed strip. Keep the real map geometry under available
// artwork. This pass only paints into the disposable navigation buffer.
function nwTravelLand(ctx,scene,view,selected){
 const {camera,width,height}=view,z=camera.zoom;
 const plan=nwParcelPresentation(nwMatchingPlan(scene.plan,scene.project,scene.artwork,scene.matching));
 const areas=plan.areas;
 const l=camera.x-width/(2*z),t=camera.y+height/(2*z),r=l+width/z,b=t-height/z;
 const chosen=new Set(Array.isArray(selected)?selected:selected?[selected]:[]);
 function visible(points,pad){
  const box=nwPaletteRenderBounds(points);
  return box.x1+pad>=l&&box.y1+pad>=b&&box.x0-pad<=r&&box.y0-pad<=t;
 }
 function trace(points){
  ctx.moveTo(points[0].x,points[0].y);
  for(let i=1;i<points.length;i++)ctx.lineTo(points[i].x,points[i].y);
 }
 function area(a,fill,edge){
  if(a.polygons.length===1&&!visible(a.polygons[0].outer,2/z))return;
  ctx.beginPath();
  for(const p of a.polygons){
   trace(p.outer);ctx.closePath();
   for(const h of p.holes){trace(h);ctx.closePath()}
  }
  ctx.fillStyle=fill;ctx.fill('evenodd');
  const focus=chosen.has(a.id);
  if(edge||focus){
   ctx.lineWidth=(focus?3:1)/z;
   ctx.strokeStyle=focus?'#127b75':edge;ctx.stroke();
  }
 }
 function line(a,fill,edge){
  if(!visible(a.points,a.width+3/z))return;
  ctx.beginPath();trace(a.points);
  const w=Math.max(.6/z,a.width),focus=chosen.has(a.id);
  ctx.lineWidth=w+(focus?5:1.4)/z;
  ctx.strokeStyle=focus?'#127b75':edge;ctx.stroke();
  ctx.lineWidth=w;ctx.strokeStyle=fill;ctx.stroke();
 }
 ctx.save();
 try{
  ctx.fillStyle=view.groundDetail?'#e4dcc0':'#e6e5d8';ctx.fillRect(0,0,width,height);
  ctx.scale(z,-z);ctx.translate(-l,-t);
  ctx.lineJoin=ctx.lineCap='round';
  for(const kind of ['settlement','region'])for(const a of areas)if(a.kind===kind)
   area(a,kind==='settlement'?'#c8d1b3':'#bdcba7','#859778');
  const terraces=areas.filter(a=>a.kind==='terrainBand').sort((a,b)=>a.depth-b.depth);
  for(const a of terraces)area(a,a.heightMm<0?'#96b5a3':'#cfaa72','#90552f');
  for(const a of areas)if(a.kind==='parcel')area(a,'#d7d9bb','#a5ad8e');
  for(const a of areas)if(a.kind==='waterBody')area(a,'#42879b','#386e83');
  for(const a of plan.roads)line(a,a.footpath?'#b2a283':'#cfc5ac','#aa997c');
  for(const a of plan.paths)line(a,a.kind==='bridgeSpan'?'#cfa86e':'#bdaa88','#897a62');
  const colors=new Map();
  for(const row of scene.appearance?.objects??[]){
   const color=row.settings.roof?.color;
   if(color)colors.set(row.targetId,color);
  }
  for(const a of areas)if(a.kind==='building')
   area(a,a.disconnected?'#e5af68':colors.get(a.id)??'#9f5540','#664533');
 }finally{ctx.restore()}
}
// At most one 1 MP world overview per editor. Blend in finished, clean
// artwork at its world coordinates before the live sign and tool passes.
// It is never a source for settled tiles, exports, picking or document data.
const nwTravelSheets=new WeakMap();
function nwTravelPose(image,{camera,width,height}){
 const scale=camera.zoom/image.camera.zoom;
 const x=(image.w-width/scale)/2+(camera.x-image.camera.x)*image.camera.zoom;
 const y=(image.h-height/scale)/2+(image.camera.y-camera.y)*image.camera.zoom;
 return {image,x,y,scale};
}
function nwTravelCopy(c,{image,x,y,scale}){
 c.drawImage(image.surface,-x*scale,-y*scale,image.w*scale,image.h*scale);
}
function nwTravelMotion(ctx,frame,options,sheet){
 const {view}=frame,{width,height}=view;
 const {near,world}=sheet;
 const front=nwTravelPose(near??world,view);
 const {image,x,y,scale}=front;
 const below=near&&(x<0||y<0||x+width/scale>near.w||y+height/scale>near.h)
  ?nwTravelPose(world,view):null;
 const ground=view.groundDetail?'#e4dcc0':'#e6e5d8';
 if(!options.presentLayer?.(image,x,y,scale,width,height,below,ground)){
  ctx.save();
  try{
   ctx.imageSmoothingEnabled=true;
   if(below||!near){
    ctx.fillStyle=ground;ctx.fillRect(0,0,width,height);
    if(below)nwTravelCopy(ctx,below);
   }
   nwTravelCopy(ctx,front);
  }finally{ctx.restore()}
 }
 image.paintContours?.(ctx,x,y,scale,width,height,false);
 if(sheet.model)options.yardUI?.frame(sheet.model);
 return near?.stats??null;
}
function nwTravelPresentation(ctx,frame,options){
 const {scene,view}=frame,{camera,width,height,mode,quality,dpr,groundDetail,scatterDetail,waterDetail,roadDetail,architecture,previewArchitecture}=view;
 let sheet=nwTravelSheets.get(ctx);
 if(sheet)sheet.active=false;
 if(!options.allowPreview||mode!=='artistic'||scene.draft||options.live||
    options.marquee||options.roofDraft||options.mountainDraft||options.yardUI?.busy?.()||
    (options.terrainMode??'relief')!=='relief'||(!options.motion&&options.overview))
  return nwCameraPresentation(ctx,frame,options);
 const key=[scene,width,height,quality,groundDetail,scatterDetail,waterDetail,roadDetail,
  previewArchitecture,options.contrastOutlines,vergeDensity,countryCoverage,rel10dContours,
  JSON.stringify(architecture),JSON.stringify(options.lighting),JSON.stringify(options.selected??[])];
 if(!sheet||!key.every((v,i)=>v===sheet.key[i])||
    sheet.world.surface.getContext('2d').isContextLost?.()){
  const {minX,maxX,minY,maxY}=scene.plan.bounds;
  const aspect=Math.min(4,Math.max(.25,(maxX-minX||1)/(maxY-minY||1)));
  const w=Math.floor(Math.sqrt(1000000*aspect)),h=Math.floor(1000000/w);
  const surface=nwRenderBuffer(ctx.canvas.ownerDocument);
  surface.width=w;surface.height=h;
  const c=surface.getContext('2d');
  if(!c||c.isContextLost?.())return nwCameraPresentation(ctx,frame,options);
  const world={surface,ratio:1,w,h,camera:nwFitCamera(scene.plan.bounds,w,h)};
  nwTravelLand(c,scene,{...view,width:w,height:h,camera:world.camera},options.selected);
  sheet={key,world,near:null,active:false};
  nwTravelSheets.set(ctx,sheet);
 }
 // Keep exact tile hits. Only the miss path needs the two motion layers.
 if(options.motion){
  // An exact tile hit still needs to anchor the next gesture at this
  // location after release. Only a finished view may refresh the sheet.
  sheet.active=true;
  if(sheet.near?.surface.getContext('2d').isContextLost?.())sheet.near=null;
  return nwCameraPresentation(ctx,frame,{...options,travelSheet:sheet});
 }
 if(options.hover)return nwCameraPresentation(ctx,frame,options);
 const stats=nwCameraPresentation(ctx,frame,options);
 if(ctx.isContextLost?.())return stats;
 const still=nwCameraStill.get(ctx);
 const matching=still?.key[0]===scene&&still.camera.zoom===camera.zoom&&
  nwPreviewCrop(still,camera,width,height)&&!still.surface.getContext('2d').isContextLost?.();
 const {world}=sheet;
 const near=matching?still:null;
 // Padded artwork is already available in most views. A tile-only hit,
 // selection or oversized viewport may instead need a bounded snapshot.
 if(near)sheet.near=near;
 else{
  const surface=sheet.near?.copy?sheet.near.surface:nwRenderBuffer(ctx.canvas.ownerDocument);
  const ratio=Math.min(dpr,8192/width,8192/height,Math.sqrt(3000000/(width*height)));
  const w=Math.max(1,Math.floor(width*ratio)),h=Math.max(1,Math.floor(height*ratio));
  if(surface.width!==w)surface.width=w;
  if(surface.height!==h)surface.height=h;
  const c=surface.getContext('2d');
  if(c&&!c.isContextLost?.()){
   c.drawImage(ctx.canvas,0,0,w,h);
   sheet.near={surface,camera,w:width,h:height,ratio:w/width,ratioY:h/height,copy:true,stats};
  }else sheet.near=null;
 }
 const atlas=nwAtlases.get(ctx);
 sheet.model=near?.model??(atlas?.scene===scene?atlas.model:null);
 if(sheet.near&&sheet.last!==sheet.near){
  const pose=nwTravelPose(sheet.near,{camera:world.camera,width:world.w,height:world.h});
  nwTravelCopy(world.surface.getContext('2d'),pose);
  sheet.last=sheet.near;
 }
 return stats;
}
