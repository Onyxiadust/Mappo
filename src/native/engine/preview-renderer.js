import {nwPaletteLibraryRecipes,nwPaletteResource} from './world-palette.js';
import {nwRiverLip,nwGeometryPointLocation} from './world-geometry.js';
import {nwBridgeDecks} from './world-water.js';
import {nwLedgerMeasure} from './world-ledger.js';
// Native first mounted renderer. One read-only derived render view.
import { nwCreateStructureMeter,NW_LIMITS,nwProjectImageWarpMesh,nwProjectImageFrame,nwImagePlacement,nwResolveImagery } from './world-structure.js';
import { nwGeometryWorldPolygons,nwRoadCentreline } from './world-geometry.js';
export function nwRenderPlan(project,m=nwCreateStructureMeter()){
 return nwLedgerMeasure(m,'render-plan',()=>{
 const entities=new Map(),areas=[],roads=[],paths=[],junctions=[],images=[],bound=new Set();
 for(const r of project.world.relations){m.spend();if(r.kind==='access-binding')bound.add(r.sourceId);}
 for(const e of project.world.entities){m.spend();entities.set(e.id,e);if(e.payload.imagery)images.push(e.payload.imagery);}
 let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity;
 const add=p=>{m.spend();minX=Math.min(minX,p.x);maxX=Math.max(maxX,p.x);minY=Math.min(minY,p.y);maxY=Math.max(maxY,p.y);};
 for(const e of entities.values()){
  m.spend();if(['assetDefinition','imageResource'].includes(e.kind))continue;const g=e.geometry;
  if(g.kind==='area'||g.kind==='localArea'){
   const polygons=nwGeometryWorldPolygons(e,m);
   for(const p of polygons){for(const v of p.outer)add(v);for(const h of p.holes)for(const v of h)add(v);}
   const image=nwResolveImagery(e,entities,m);
   let terrace=null;
   if(e.kind==='terrainBand'){
    let cursor=e,heightMm=0,depth=0;
    while(cursor){m.spend();heightMm+=cursor.payload.deltaMm;depth++;cursor=entities.get(cursor.payload.parentId);}
    terrace={heightMm,depth,riseMm:e.payload.deltaMm,...(e.origin==='generated'?{generatedTerrain:true}:{})};
   }
   areas.push({id:e.id,kind:e.kind,polygons,...terrace,...(e.kind==='waterBody'?{waterKind:e.payload.waterKind}:{}),...(image?{imagery:image,imageAngle:e.geometry.transform.rotation,imagePose:e.geometry.transform,imagePlacement:nwImagePlacement(e,m,image),imageWarpMesh:e.payload.imagePlacement?.warp?nwBuildImageWarpMesh(e.payload.imagePlacement,e.geometry.polygons,m):null}:{}),...(e.kind==='building'&&e.payload.functionalClass==='access-required'&&!bound.has(e.id)?{disconnected:true}:{})});
  }else if(g.kind==='point'){add(g.position);junctions.push({id:e.id,position:g.position});}
  else if(e.kind==='bridgeSpan'){for(const deck of nwBridgeDecks(e,entities,m)){for(const p of deck.points){const r=deck.width/2;add({x:p.x-r,y:p.y-r});add({x:p.x+r,y:p.y+r});}paths.push({...deck,kind:'bridgeSpan'});}}
  else{
   const points=g.kind==='path'?nwRoadCentreline(e,entities):g.points;
   for(const p of points){const r=e.payload.width/2;add({x:p.x-r,y:p.y-r});add({x:p.x+r,y:p.y+r});}
   (e.kind==='road'?roads:paths).push({id:e.id,points,width:e.payload.width,...(['ramp','footRamp'].includes(e.payload.class)?{incline:e.payload.class}:{})});
  }
 }
 function elevation(point){
  let level=0,height=0;
  for(const a of areas){
   m.spend();
   if(a.depth>level&&nwGeometryPointLocation(point,a.polygons,m)==='inside'){level=a.depth;height=a.heightMm;}
  }
  return height;
 }
 for(const r of roads)if(r.incline){
  r.riseMm=elevation(r.points.at(-1))-elevation(r.points[0]);
  let run=0;
  for(let i=1;i<r.points.length;i++){const a=r.points[i-1],b=r.points[i];run+=Math.hypot(b.x-a.x,b.y-a.y);}
  r.grade=Math.abs(r.riseMm)/(10*run);
 }
 const bands=areas.filter(a=>a.kind==='terrainBand');
 if(bands.length)for(const body of areas){
  m.spend();if(body.waterKind!=='river')continue;
  const falls=[];
  for(const band of bands){
   m.spend();const crest=nwRiverLip(body.polygons,band.polygons[0].outer,m);
   if(crest)falls.push({bandId:band.id,...crest,riseMm:band.riseMm,heightMm:band.heightMm});
  }
  if(falls.length)body.falls=falls.sort((a,b)=>b.heightMm-a.heightMm);
 }
 const bounds=Number.isFinite(minX)?{minX,minY,maxX,maxY}:{minX:-10,minY:-10,maxX:10,maxY:10};
 return {areas,roads,paths,junctions,bounds,images};
 });
}
export function nwFitCamera(bounds,width,height){
 const spanX=Math.max(1,bounds.maxX-bounds.minX),spanY=Math.max(1,bounds.maxY-bounds.minY);
 return {x:(bounds.minX+bounds.maxX)/2,y:(bounds.minY+bounds.maxY)/2,zoom:Math.max(.0001,Math.min(10000,Math.min(Math.max(1,width-64)/spanX,Math.max(1,height-64)/spanY)))};
}
export function nwWorldToScreen(point,camera,width,height){
 return {x:width/2+(point.x-camera.x)*camera.zoom,y:height/2-(point.y-camera.y)*camera.zoom};
}
export function nwScreenToWorld(point,camera,width,height){
 return {x:camera.x+(point.x-width/2)/camera.zoom,y:camera.y-(point.y-height/2)/camera.zoom};
}
// Studio can render into an OffscreenCanvas in its generation worker.
function nwRenderBuffer(doc){
 return doc?doc.createElement('canvas'):new OffscreenCanvas(1,1);
}
const NW_PALETTE_IMAGES=new WeakMap();

function nwPaletteCanvasImage(image,doc){
 let canvas=NW_PALETTE_IMAGES.get(image);
 if(canvas)return canvas;
 canvas=nwRenderBuffer(doc);
 canvas.width=image.width;
 canvas.height=image.height;
 const ctx=canvas.getContext('2d'),pixels=ctx.createImageData(image.width,image.height);
 let offset=0;
 for(const chunk of image.rgba){
  const raw=atob(chunk);
  for(let i=0;i<raw.length;i++)pixels.data[offset++]=raw.charCodeAt(i);
 }
 ctx.putImageData(pixels,0,0);
 NW_PALETTE_IMAGES.set(image,canvas);
 return canvas;
}

function nwBoundPaletteMaterial(state,binding){
 const library=binding&&state.libraries.find(row=>row.key===binding.libraryKey);
 const recipe=library&&nwPaletteLibraryRecipes(library).find(row=>row.key===binding.recipeKey);
 if(!recipe)return null;
 return {recipe,image:nwPaletteResource(library,recipe.material.resourceKey)?.imagery};
}

function nwPaintPaletteMaterial(ctx,style,origin,zoom,paint){
 if(!style)return;
 const {recipe,image}=style,{material}=recipe;
 ctx.save();
 try{
  ctx.globalAlpha=recipe.opacity;
  if(image){
   const pattern=ctx.createPattern(nwPaletteCanvasImage(image,ctx.canvas.ownerDocument),'repeat');
   if(!pattern)return;
   const radians=material.rotationDegrees*Math.PI/180,c=Math.cos(radians),s=Math.sin(radians);
   const sx=material.size.x*zoom/image.width,sy=material.size.y*zoom/image.height;
   pattern.setTransform({a:c*sx,b:-s*sx,c:s*sy,d:c*sy,e:origin.x+material.offset.x*zoom,f:origin.y-material.offset.y*zoom});
   paint(pattern);
  }else paint(material.color);
 }finally{ctx.restore();}
}

export function nwDrawPaletteMaterial(ctx,style,x,y,w,h,origin,zoom){
 nwPaintPaletteMaterial(ctx,style,origin,zoom,fill=>{
  ctx.fillStyle=fill;
  ctx.fillRect(x,y,w,h);
 });
}

const NW_PALETTE_RENDER_INDEX=new WeakMap();
function nwPaletteRenderIndex(palette){
 if(!palette)return null;
 let index=NW_PALETTE_RENDER_INDEX.get(palette);
 if(index)return index;
 const indexed=bindings=>new Map(bindings.map(binding=>[binding.slot,nwBoundPaletteMaterial(palette,binding)]));
 const city=indexed(palette.city),regions=new Map(),objects=new Map(palette.objects.map(row=>[row.targetId,indexed(row.bindings)]));
 for(const row of palette.regions)for(const [slot,style] of indexed(row.bindings)){
  if(!regions.has(slot))regions.set(slot,[]);
  regions.get(slot).push({id:row.regionId,style});
 }
 const paint=palette.paintLayers.map(layer=>({
  erases:layer.operations.some(operation=>operation.mode==='erase'),
  operations:layer.operations.map(operation=>({
   shape:operation.shape,erase:operation.mode==='erase',style:nwBoundPaletteMaterial(palette,operation.binding)
  }))
 }));
 index={city,regions,objects,paint};
 NW_PALETTE_RENDER_INDEX.set(palette,index);
 return index;
}
function nwPaletteRenderBounds(points){
 const bounds={x0:Infinity,y0:Infinity,x1:-Infinity,y1:-Infinity};
 for(const p of points){
  bounds.x0=Math.min(bounds.x0,p.x);bounds.y0=Math.min(bounds.y0,p.y);
  bounds.x1=Math.max(bounds.x1,p.x);bounds.y1=Math.max(bounds.y1,p.y);
 }
 return bounds;
}

// Shared geometry for accepted brush strokes and their live feedback.
export function nwDrawPaintStroke(ctx,points,radius,xy,zoom,color){
 const first=xy(points[0]);
 ctx.beginPath();
 if(points.length===1){
  ctx.arc(first.x,first.y,radius*zoom,0,Math.PI*2);
  ctx.fillStyle=color;ctx.fill();return;
 }
 ctx.moveTo(first.x,first.y);
 for(let i=1;i<points.length;i++){const p=xy(points[i]);ctx.lineTo(p.x,p.y);}
 ctx.strokeStyle=color;ctx.lineWidth=2*radius*zoom;ctx.lineJoin='round';ctx.lineCap='round';ctx.stroke();
}
const NW_PAINT_VIEWPORT_BUFFERS=new WeakMap();
// No intermediate grows past the main backing size, even transiently
// when a wide viewport is replaced by a tall one or vice versa.
function nwSizeViewportBuffer(canvas,w,h){
 if(canvas.height>h)canvas.height=h;
 if(canvas.width!==w)canvas.width=w;
 if(canvas.height!==h)canvas.height=h;
}
function nwPaintViewportBuffer(ctx){
 let canvas=NW_PAINT_VIEWPORT_BUFFERS.get(ctx.canvas);
 if(!canvas){canvas=nwRenderBuffer(ctx.canvas.ownerDocument);NW_PAINT_VIEWPORT_BUFFERS.set(ctx.canvas,canvas);}
 nwSizeViewportBuffer(canvas,ctx.canvas.width,ctx.canvas.height);
 return canvas;
}

function nwDrawPaintLayers(ctx,layers,xy,origin,zoom,width,height){
 function render(target,layer){
  for(const {shape,erase,style} of layer.operations){
   target.save();
   try{
    if(erase){
     target.globalCompositeOperation='destination-out';
     nwDrawPaintStroke(target,shape.points,shape.radius,xy,zoom,'#000');
    }else if(shape.kind==='stroke'){
     nwPaintPaletteMaterial(target,style,origin,zoom,color=>nwDrawPaintStroke(target,shape.points,shape.radius,xy,zoom,color));
    }else{
     target.beginPath();
     for(const polygon of shape.polygons)for(const ring of [polygon.outer,...polygon.holes]){
      const first=xy(ring[0]);target.moveTo(first.x,first.y);
      for(let i=1;i<ring.length;i++){const point=xy(ring[i]);target.lineTo(point.x,point.y);}
      target.closePath();
     }
     target.clip('evenodd');
     nwDrawPaletteMaterial(target,style,0,0,width,height,origin,zoom);
    }
   }finally{target.restore();}
  }
 }
 for(const layer of layers){
  if(!layer.erases){render(ctx,layer);continue;}
  const buffer=nwPaintViewportBuffer(ctx),target=buffer.getContext('2d');
  target.resetTransform();target.clearRect(0,0,buffer.width,buffer.height);
  target.setTransform(ctx.getTransform());
  render(target,layer);
  ctx.save();
  try{ctx.resetTransform();ctx.drawImage(buffer,0,0);}finally{ctx.restore();}
 }
}

export function nwRoadTextureFrames(points,initialDistance=0){
 const frames=[];let distance=initialDistance;
 for(let i=1;i<points.length;i++){
  const a=points[i-1],b=points[i],dx=b.x-a.x,dy=b.y-a.y,length=Math.hypot(dx,dy);
  if(!length)continue;
  frames.push({a,b,distance,length,angle:Math.atan2(dy,dx)});
  distance+=length;
 }
 return frames;
}
function nwPaintRoadMaterial(ctx,record,style,xy,zoom,line,initialDistance=record.textureDistance??0){
 if(!style.image||style.recipe.material.anchor!=='surface'){
  nwPaintPaletteMaterial(ctx,style,xy({x:0,y:0}),zoom,color=>line(record,color));return;
 }
 // Each segment retains metre scale and cumulative phase. Round caps cover
 // bends deterministically, with the outgoing segment taking overlap priority.
 for(const frame of nwRoadTextureFrames(record.points,initialDistance)){
  const material=style.recipe.material,c=Math.cos(frame.angle),s=Math.sin(frame.angle);
  const offset=material.offset,origin=xy({x:frame.a.x-c*frame.distance,y:frame.a.y-s*frame.distance});
  const local={...style,recipe:{...style.recipe,material:{...material,
   offset:{x:c*offset.x-s*offset.y,y:s*offset.x+c*offset.y},
   rotationDegrees:material.rotationDegrees+frame.angle*180/Math.PI}}};
  nwPaintPaletteMaterial(ctx,local,origin,zoom,color=>line({...record,points:[frame.a,frame.b]},color));
 }
}
// A canvas-to-canvas copy can retain a snapshot of the entire viewport
// for each tiny stroke. Keep rasterization in the original coordinate space,
// then isolate the finished pixels with one 64 KiB scratch tile per map.
const NW_EDGE_TRANSFERS=new WeakMap();
function nwCompositeEdge(ctx,buffer,x,y,w,h){
 // The device-pixel rectangle, not world zoom, determines whether it fits.
 const size=128;
 if(w<=size&&h<=size&&buffer.width>size&&buffer.height>size){
  let transfer=NW_EDGE_TRANSFERS.get(ctx.canvas);
  if(!transfer){
   const tile=nwRenderBuffer(ctx.canvas.ownerDocument);
   tile.width=tile.height=size;
   transfer=tile.getContext('2d',{willReadFrequently:true});
   if(transfer)NW_EDGE_TRANSFERS.set(ctx.canvas,transfer);
  }
  if(transfer){
   transfer.clearRect(0,0,w,h);
   transfer.drawImage(buffer,x,y,w,h,0,0,w,h);
   ctx.drawImage(transfer.canvas,0,0,w,h,x,y,w,h);
   return;
  }
 }
 ctx.drawImage(buffer,x,y,w,h,x,y,w,h);
}
function nwPaintRoadEdge(ctx,record,style,xy,zoom){
 const treatment=style.recipe.edge,half=record.width/2;
 const outside=treatment.side==='outside'?treatment.width:treatment.side==='center'?treatment.width/2:0;
 const inside=treatment.side==='inside'?treatment.width:treatment.side==='center'?treatment.width/2:0;
 const points=record.points.map(xy),bounds=nwPaletteRenderBounds(points),transform=ctx.getTransform();
 const pad=(half+outside)*zoom+2;
 const left=Math.max(0,Math.floor((bounds.x0-pad)*transform.a)),top=Math.max(0,Math.floor((bounds.y0-pad)*transform.d));
 const right=Math.min(ctx.canvas.width,Math.ceil((bounds.x1+pad)*transform.a)),bottom=Math.min(ctx.canvas.height,Math.ceil((bounds.y1+pad)*transform.d));
 if(right<=left||bottom<=top)return;
 const buffer=nwPaintViewportBuffer(ctx),target=buffer.getContext('2d');
 target.resetTransform();target.clearRect(left,top,right-left,bottom-top);
 target.setTransform(transform);
 function stroke(row,color){
  const first=xy(row.points[0]);target.beginPath();target.moveTo(first.x,first.y);
  for(const point of row.points.slice(1)){const p=xy(point);target.lineTo(p.x,p.y);}
  target.strokeStyle=color;target.lineWidth=row.width*zoom;target.lineCap='round';target.lineJoin='round';target.stroke();
 }
 nwPaintRoadMaterial(target,{...record,width:2*(half+outside)},style,xy,zoom,stroke);
 if(half>inside){
  target.save();target.globalCompositeOperation='destination-out';
  stroke({...record,width:2*(half-inside)},'#000');target.restore();
 }
 ctx.save();
 try{
  // The current region clip remains active during compositing.
  ctx.resetTransform();nwCompositeEdge(ctx,buffer,left,top,right-left,bottom-top);
 }finally{ctx.restore();}
}

export function nwWaterShorePaths(polygons){
 return polygons.flatMap((polygon,part)=>[polygon.outer,...polygon.holes].map((ring,index)=>({
  part,ring:index,points:[...ring,ring[0]]
 })));
}
const NW_WATER_GROUND_BUFFERS=new WeakMap();
function nwWaterGroundBuffer(ctx){
 let canvas=NW_WATER_GROUND_BUFFERS.get(ctx.canvas);
 if(!canvas){canvas=nwRenderBuffer(ctx.canvas.ownerDocument);NW_WATER_GROUND_BUFFERS.set(ctx.canvas,canvas);}
 nwSizeViewportBuffer(canvas,ctx.canvas.width,ctx.canvas.height);
 const target=canvas.getContext('2d');target.resetTransform();
 target.clearRect(0,0,canvas.width,canvas.height);target.drawImage(ctx.canvas,0,0);
 return canvas;
}

export function nwDrawNative(ctx,plan,camera,width,height,selectedId=null,live=null,hoverId=null,marquee=null,palette=null,entities=[],ground=null,water=null,architecture=null,scatter=null,carriers=null,overview=false,terrainMode='relief',contrastOutlines=false){
 const xy=p=>nwWorldToScreen(p,camera,width,height);
 // Only discard ordinary submissions whose complete visual bounds miss the view.
 // Keep the full plan for picking/validation and keep overlays, water composition
 // and artwork on their existing paths. Uncertain bounds always draw.
 let cullOrdinary=true;
 const viewport={x0:camera.x-width/(2*camera.zoom),x1:camera.x+width/(2*camera.zoom),
  y0:camera.y-height/(2*camera.zoom),y1:camera.y+height/(2*camera.zoom)};
 function offscreen(points,radius){
  if(!cullOrdinary||!points.length||!Number.isFinite(radius)||radius<0||
     ![viewport.x0,viewport.x1,viewport.y0,viewport.y1].every(Number.isFinite))return false;
  const b=nwPaletteRenderBounds(points);
  return [b.x0,b.x1,b.y0,b.y1].every(Number.isFinite)&&
   (b.x1+radius<viewport.x0||b.x0-radius>viewport.x1||b.y1+radius<viewport.y0||b.y0-radius>viewport.y1);
 }
 function offscreenArea(a){
  // A miter may reach farther than half a pixel. Overestimate its extent.
  if(a.kind==='waterBody')return false;
  // A single solid footprint already has the complete point list.
  const polygon=a.polygons.length===1?a.polygons[0]:null;
  const points=polygon&&!polygon.holes.length?polygon.outer:a.polygons.flatMap(p=>[...p.outer,...p.holes.flat()]);
  return offscreen(points,(Math.max(1,ctx.miterLimit||10)+2)/camera.zoom);
 }
 function ring(points){const p=xy(points[0]);ctx.moveTo(p.x,p.y);for(let i=1;i<points.length;i++){const q=xy(points[i]);ctx.lineTo(q.x,q.y);}ctx.closePath();}
 function area(a,fill,stroke,terrain=null){if(offscreenArea(a)){ctx.beginPath();ctx.fillStyle=fill;if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=1;}return;}const trace=()=>{ctx.beginPath();for(const p of a.polygons){ring(p.outer);for(const h of p.holes)ring(h);}};trace();let painted=false;if(terrain){ctx.save();try{ctx.clip('evenodd');painted=terrain(ctx,a)===true;}finally{ctx.restore();}trace();}if(!painted){ctx.fillStyle=fill;ctx.fill('evenodd');}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=1;ctx.stroke();}}
 function line(a,stroke){if(offscreen(a.points,Math.max(.25/camera.zoom,a.width/2)+2/camera.zoom)){ctx.beginPath();ctx.strokeStyle=stroke;ctx.lineWidth=Math.max(.5,a.width*camera.zoom);ctx.lineCap='round';ctx.lineJoin='round';return;}ctx.beginPath();const p=xy(a.points[0]);ctx.moveTo(p.x,p.y);for(const v of a.points.slice(1)){const q=xy(v);ctx.lineTo(q.x,q.y);}ctx.strokeStyle=stroke;ctx.lineWidth=Math.max(.5,a.width*camera.zoom);ctx.lineCap='round';ctx.lineJoin='round';ctx.stroke();}
 function bridgeDeck(a){const colors={wood:['#705444','#d8bc86'],stone:['#666965','#c3c6bf'],iron:['#344751','#8da4ae']}[a.appearance??'wood'];line(a,colors[0]);line({...a,width:Math.max(.01,a.width-Math.min(1,a.width*.3))},colors[1]);}
 // Keep authored paint layers and ground masks while deferring expensive
 // carrier textures and shore decoration during overview navigation.
 const groundStyles=nwPaletteRenderIndex(palette),styles=overview?null:groundStyles,worldOrigin=xy({x:0,y:0}),paletteMeter=styles?.regions.size?nwCreateStructureMeter():null;
 // Match archive ID order for overlaps, without changing the plan used by picking.
 const byId=(a,b)=>a.id<b.id?-1:a.id>b.id?1:0;
 const roads=plan.roads.slice().sort(byId);
 const buildings=plan.areas.filter(a=>a.kind==='building').sort(byId);
 const regionShapes=new Map(),waterKinds=new Map(),incident=new Map();
 if(groundStyles||carriers){
  if(groundStyles?.regions.size)for(const area of plan.areas)if(area.kind==='region'){
   regionShapes.set(area.id,{area,bounds:nwPaletteRenderBounds(area.polygons.flatMap(p=>p.outer))});
  }
  const roadRecords=new Map(plan.roads.map(row=>[row.id,row]));
  for(const entity of entities){
   if(entity.kind==='waterBody')waterKinds.set(entity.id,entity.payload.waterKind);
   if(entity.kind==='road'){
    const record=roadRecords.get(entity.id);
    if(!record)continue;
    for(const id of [entity.payload.startId,entity.payload.endId]){
     if(!incident.has(id))incident.set(id,[]);
     incident.get(id).push(record);
    }
   }
  }
  for(const records of incident.values())records.sort(byId);
 }
 function traceArea(shape){ctx.beginPath();for(const p of shape.polygons){ring(p.outer);for(const h of p.holes)ring(h);}}
 function clipped(shape,paint){
  ctx.save();
  try{traceArea(shape);ctx.clip('evenodd');paint();}finally{ctx.restore();}
 }
 function styleSurface(slot,id,points,radius,paint){
  if(!styles)return;
  const explicit=styles.objects.get(id)?.get(slot);
  if(explicit){paint(explicit);return;}
  const city=styles.city.get(slot);
  if(city)paint(city);
  const masks=styles.regions.get(slot);
  if(!masks?.length)return;
  const bounds=nwPaletteRenderBounds(points);
  for(const mask of masks){
   const shape=regionShapes.get(mask.id);
   if(!shape)continue;
   const b=shape.bounds;
   if(bounds.x1+radius<b.x0||bounds.x0-radius>b.x1||bounds.y1+radius<b.y0||bounds.y0-radius>b.y1)continue;
   clipped(shape.area,()=>paint(mask.style,true));
  }
 }
 function pointStyle(slot,id,point){
  let style=styles?.city.get(slot)??null;
  for(const mask of styles?.regions.get(slot)??[]){
   const shape=regionShapes.get(mask.id);
   if(shape&&nwGeometryPointLocation(point,shape.area.polygons,paletteMeter)!=='outside')style=mask.style;
  }
  return styles?.objects.get(id)?.get(slot)??style;
 }
 function carrierStyled(record,kind){
  if(!styles)return false;const slots=kind==='road'?['road.surface','road.edge']:kind==='path'?['path.surface','path.edge']:['bridge.'+(record.appearance??'wood')+'.deck','bridge.'+(record.appearance??'wood')+'.edge'];
  const bounds=nwPaletteRenderBounds(record.points);for(const slot of slots){if(styles.objects.get(record.id)?.has(slot)||styles.city.has(slot))return true;for(const layer of styles.regions.get(slot)??[]){const shape=regionShapes.get(layer.id);if(!shape)continue;const b=shape.bounds,pad=record.width/2+(layer.style.recipe.edge?.width??0);if(bounds.x1+pad>=b.x0&&bounds.x0-pad<=b.x1&&bounds.y1+pad>=b.y0&&bounds.y0-pad<=b.y1)return true;}}return false;
 }
 function paletteLine(record,slot,neutral){
  const edgeSlot=slot.replace('.surface','.edge'),explicit=styles?.objects.get(record.id)?.get(edgeSlot);
  const edges=explicit?[explicit]:[styles?.city.get(edgeSlot),...(styles?.regions.get(edgeSlot)??[]).map(mask=>mask.style)];
  let radius=Math.max(.25/camera.zoom,record.width/2);
  for(const style of edges){const edge=style?.recipe.edge;if(edge)radius=Math.max(radius,record.width/2+(edge.side==='outside'?edge.width:edge.side==='center'?edge.width/2:0));}
  if(offscreen(record.points,radius+2/camera.zoom)){line(record,neutral);return;}
  if(!carriers||carrierStyled(record,slot==='road.surface'?'road':'path')||carriers(ctx,record,slot==='road.surface'?'road':'path')!==true)line(record,neutral);
  styleSurface(slot,record.id,record.points,record.width/2,(style,replace)=>{
   if(replace)line(record,neutral);
   nwPaintRoadMaterial(ctx,record,style,xy,camera.zoom,line);
  });
  styleSurface(edgeSlot,record.id,record.points,record.width/2,(style)=>{
   nwPaintRoadEdge(ctx,record,style,xy,camera.zoom);
  });
 }
 ctx.fillStyle='#e6e5d8';ctx.fillRect(0,0,width,height);if(ground){ctx.save();try{ground(ctx,{kind:'ground'});}finally{ctx.restore();}}
 nwDrawPaletteMaterial(ctx,groundStyles?.city.get('ground.fill'),0,0,width,height,worldOrigin,camera.zoom);
 for(const kind of ['settlement','region'])for(const a of plan.areas)if(a.kind===kind){
  if(kind==='settlement')area(a,'#d1d7bf','#7e9078',ground);
  else area(a,'#c4ccb2','#a2ad92',ground);
 }
 for(const mask of groundStyles?.regions.get('ground.fill')??[]){
  const shape=regionShapes.get(mask.id);
  if(!shape)continue;
  if(offscreenArea(shape.area))continue;
  area(shape.area,'#c4ccb2','#a2ad92');
  clipped(shape.area,()=>nwDrawPaletteMaterial(ctx,mask.style,0,0,width,height,worldOrigin,camera.zoom));
 }
 const terraces=plan.areas.filter(a=>a.kind==='terrainBand').sort((a,b)=>a.depth-b.depth||byId(a,b));
 // The editable rim stays on its exact map coordinates. Project the face
 // toward the lower surface, outside a rise and inside a cut.
 const selected=new Set(Array.isArray(selectedId)?selectedId:selectedId?[selectedId]:[]);
 const terraceLabels=[];
 for(const a of terraces){
  const outer=a.polygons[0].outer;
  if(offscreen(outer,52/camera.zoom))continue;
  const down=a.riseMm<0,stroke=down?'#365e65':'#765237',points=outer.map(xy);
  let left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity,winding=0;
  for(const [i,p] of points.entries()){
   const q=points[(i+1)%points.length];
   left=Math.min(left,p.x);right=Math.max(right,p.x);top=Math.min(top,p.y);bottom=Math.max(bottom,p.y);
   winding+=p.x*q.y-p.y*q.x;
  }
  const metres=Math.abs(a.riseMm)/1000;
  const drop=Math.min(34,Math.min(right-left,bottom-top)*.24,2+3*Math.sqrt(metres*camera.zoom));
  const dx=.38*drop,dy=drop;
  ctx.save();ctx.lineJoin='round';
  if(terrainMode==='relief'){
  const high=Math.tanh(a.heightMm/70000);
  const surface=ctx.createLinearGradient(left,top,right,bottom);
  // Each generated cut has its own depth. Keep adjacent shelves legible
  // even where a cliff face projects away from the viewer.
  if(down&&a.generatedTerrain){
   const light=84-Math.min(36,a.depth*4+12*Math.tanh(Math.abs(a.heightMm)/140000));
   surface.addColorStop(0,'hsl(145, 22%, '+light+'%)');
   surface.addColorStop(1,'hsl(163, 21%, '+(light-9)+'%)');
  }else{
  surface.addColorStop(0,down?'#b7d2bf':'hsl(43, 49%, '+(73+high*16)+'%)');
  surface.addColorStop(1,down?'hsl(166, 19%, '+(49+high*14)+'%)':'hsl(36, 40%, '+(53+high*17)+'%)');
  }
  ctx.beginPath();ring(outer);ctx.fillStyle=surface;ctx.fill();
  // Existing world-anchored ground artwork follows terrace tops. Preserve
  // the relief wash, and leave outlines and cliff faces unobscured.
  if(groundStyles?.city.has('ground.fill')||groundStyles?.regions.has('ground.fill')){
   const material=style=>nwPaintPaletteMaterial(ctx,style,worldOrigin,camera.zoom,fill=>{
    ctx.globalAlpha*=.72;ctx.fillStyle=fill;ctx.fillRect(left,top,right-left,bottom-top);
   });
   ctx.save();ctx.clip();
   material(groundStyles.city.get('ground.fill'));
   for(const mask of groundStyles.regions.get('ground.fill')??[]){
    const shape=regionShapes.get(mask.id);
    if(shape&&!offscreenArea(shape.area))clipped(shape.area,()=>material(mask.style));
   }
   ctx.restore();ctx.beginPath();ring(outer);
  }
  ctx.save();
  if(!down)ctx.rect(-1,-1,width+2,height+2);
  ctx.clip('evenodd');
  // Soft contact shadow beneath the foot of the cliff.
  ctx.save();ctx.translate(dx,dy);ctx.beginPath();ring(outer);
  ctx.strokeStyle='rgba(37,28,24,.24)';ctx.lineWidth=drop*.42;
  ctx.shadowColor='rgba(29,24,19,.6)';ctx.shadowBlur=drop*.44;
  ctx.shadowOffsetX=dx*.28;ctx.shadowOffsetY=dy*.22;ctx.stroke();ctx.restore();
  for(const [i,p] of points.entries()){
   const q=points[(i+1)%points.length],vx=q.x-p.x,vy=q.y-p.y;
   const side=Math.sign(winding)*(down?-1:1);
   if(side*(vy*dx-vx*dy)<=0)continue;
   const light=side*(vx-.68*vy)/Math.hypot(vx,vy);
   const shade=(down?31:37)+light*11;
   const color=t=>'hsl('+(down?'174, 18%, ':'26, 30%, ')+(shade+t)+'%)';
   const face=ctx.createLinearGradient(0,top,0,bottom);
   face.addColorStop(0,color(3));face.addColorStop(1,color(-4));
   ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(q.x,q.y);
   ctx.lineTo(q.x+dx,q.y+dy);ctx.lineTo(p.x+dx,p.y+dy);ctx.closePath();
   ctx.fillStyle=face;ctx.fill();ctx.lineWidth=.8;ctx.strokeStyle=color(-5);ctx.stroke();
   for(const t of [.18,.52,.87]){
    ctx.beginPath();ctx.moveTo(p.x+dx*t,p.y+dy*t);ctx.lineTo(q.x+dx*t,q.y+dy*t);
    ctx.lineWidth=t===.18?1.5:1;ctx.strokeStyle=t===.52?'rgba(26,17,14,.24)':'rgba(255,229,179,.27)';ctx.stroke();
   }
  }
  ctx.restore();
  }else{
   // Colours encode absolute height, including positive steps below datum.
   const level=Math.min(1,Math.log1p(Math.abs(a.heightMm)/10000)/Math.log(51));
   ctx.fillStyle=terrainMode==='cartographic'?'#f5f0dd':!a.heightMm?'#e7d9ae':
    a.heightMm<0?'hsl(183, 48%, '+(81-56*level)+'%)':'hsl('+(46-36*level)+', 72%, '+(81-49*level)+'%)';
   ctx.beginPath();ring(outer);ctx.fill();
  }
  ctx.beginPath();ring(outer);ctx.lineWidth=terrainMode==='relief'?2.6:2;ctx.strokeStyle=stroke;ctx.stroke();
  ctx.lineWidth=1.5;ctx.strokeStyle=down?'#d8f1ee':'#fff3ce';ctx.setLineDash([4,4]);ctx.stroke();
  ctx.restore();
  if(!a.generatedTerrain||terrainMode==='elevation'||selected.has(a.id))terraceLabels.push({anchor:points[0],stroke,label:(a.heightMm/1000)+' m · '+(down?'↓':'↑')+metres+' m'});
 }
 const occupiedLabels=new Set();
 for(const {anchor,stroke,label} of terraceLabels){
  ctx.save();ctx.font='bold 12px sans-serif';ctx.textBaseline='middle';
  const w=ctx.measureText(label).width+12;
  let x=anchor.x+3,y=anchor.y-20;
  // Try the other corners before stacking labels. Fixed cells bound work per label.
  for(const [u,v] of [[x,y],[x,y+24],[x-w-6,y],[x-w-6,y+24],[x,y-24],[x,y+48]]){
   if(u<0||u+w>width||v<0||v+19>height)continue;
   const cells=[];
   for(let i=Math.floor(u/8);i<=Math.floor((u+w+2)/8);i++)
    for(let j=Math.floor(v/4);j<=Math.floor((v+20)/4);j++)cells.push(i+','+j);
   if(cells.some(key=>occupiedLabels.has(key)))continue;
   x=u;y=v;for(const key of cells)occupiedLabels.add(key);break;
  }
  ctx.fillStyle=stroke;ctx.fillRect(x,y,w,19);
  ctx.fillStyle='#fff';ctx.fillText(label,x+6,y+10);ctx.restore();
 }
 for(const a of plan.areas)if(a.kind==='parcel'){
  const tile=ground?.parcelFill?.(ctx,a);
  area(a,tile||'#dbe0ca','#9ca88d',tile?null:ground);
 }
 if(groundStyles?.paint.length)nwDrawPaintLayers(ctx,groundStyles.paint,xy,worldOrigin,camera.zoom,width,height);
 const waterBodies=plan.areas.filter(area=>area.kind==='waterBody');
 // The receiving lake covers the squared-off end of a cascading channel.
 if(waterBodies.some(a=>a.falls?.length))waterBodies.sort((a,b)=>Number(!!b.falls)-Number(!!a.falls));
 // Explicit Palette water materials/shorelines keep their existing complete compositor.
 const customWater=styles&&[...styles.city.keys(),...styles.regions.keys(),...[...styles.objects.values()].flatMap(map=>[...map.keys()])].some(slot=>slot.startsWith('water.'));
 // Only a Palette fill can read the pre-water snapshot. Procedural water
 // and the neutral fallback never restore the ground under an opacity mask.
 const waterGround=customWater&&waterBodies.length?nwWaterGroundBuffer(ctx):null;
 let detailedWater=false;if(water&&!customWater){ctx.save();try{detailedWater=water(ctx,waterBodies)===true;}finally{ctx.restore();}}
 for(const a of waterBodies){
  if(!detailedWater)area(a,'#8ec8df',styles?null:'#367f9d');
  if(styles)styleSurface('water.'+(a.waterKind??waterKinds.get(a.id))+'.fill',a.id,a.polygons.flatMap(p=>p.outer),0,style=>{
   clipped(a,()=>{
    // Restore the complete ground appearance before applying opacity.
    ctx.save();ctx.resetTransform();ctx.drawImage(waterGround,0,0);ctx.restore();
    nwDrawPaletteMaterial(ctx,style,0,0,width,height,worldOrigin,camera.zoom);
   });
  });
 }
 function traceWater(target,bodies){
  target.beginPath();
  for(const body of bodies)for(const polygon of body.polygons)for(const ring of [polygon.outer,...polygon.holes]){
   const first=xy(ring[0]);target.moveTo(first.x,first.y);
   for(const point of ring.slice(1)){const p=xy(point);target.lineTo(p.x,p.y);}
   target.closePath();
  }
 }
 function waterShore(body,style){
  const buffer=nwPaintViewportBuffer(ctx),target=buffer.getContext('2d'),edge=style.recipe.edge;
  target.resetTransform();target.clearRect(0,0,buffer.width,buffer.height);target.setTransform(ctx.getTransform());
  function stroke(record,color){
   const first=xy(record.points[0]);target.beginPath();target.moveTo(first.x,first.y);
   for(const point of record.points.slice(1)){const p=xy(point);target.lineTo(p.x,p.y);}
   target.lineWidth=record.width*camera.zoom;target.lineJoin='round';target.lineCap='round';target.strokeStyle=color;target.stroke();
  }
  target.save();
  // Only exposed portions of this body's ordered rings receive treatment.
  for(const path of nwWaterShorePaths(body.polygons)){
   nwPaintRoadMaterial(target,{points:path.points,width:edge.side==='center'?edge.width:2*edge.width},style,xy,camera.zoom,stroke);
  }
  target.globalCompositeOperation='destination-out';
  traceWater(target,waterBodies.filter(other=>other.id!==body.id));target.fill('nonzero');
  if(edge.side==='land'){traceWater(target,waterBodies);target.fill('nonzero');}
  else if(edge.side==='water'){
   // Keep just the intersection with the union of accepted wet polygons.
   target.globalCompositeOperation='destination-in';
   traceWater(target,waterBodies);target.fill('nonzero');
  }
  target.restore();
  ctx.save();ctx.resetTransform();ctx.drawImage(buffer,0,0);ctx.restore();
 }
 if(styles&&!detailedWater)for(const body of waterBodies){
  const explicit=styles.objects.get(body.id)?.get('water.shore');
  if(explicit){waterShore(body,explicit);continue;}
  const inherited=styles.city.get('water.shore')??{recipe:{
   opacity:1,material:{kind:'solid',color:'#367f9dff'},
   edge:{width:1/camera.zoom,side:'center'}
  }};
  const layers=styles.regions.get('water.shore')??[];
  function excludeRegions(after){
   for(const mask of after){
    const shape=regionShapes.get(mask.id);
    if(!shape)continue;
    ctx.beginPath();ctx.rect(0,0,width,height);
    for(const polygon of shape.area.polygons){
     ring(polygon.outer);for(const hole of polygon.holes)ring(hole);
    }
    ctx.clip('evenodd');
   }
  }
  ctx.save();
  excludeRegions(layers);waterShore(body,inherited);ctx.restore();
  for(let index=0;index<layers.length;index++){
   const mask=layers[index],shape=regionShapes.get(mask.id);
   if(!shape)continue;
   clipped(shape.area,()=>{excludeRegions(layers.slice(index+1));waterShore(body,mask.style);});
  }
 }
 // Keep the crest on the exact rim. Each sheet follows the downhill normal
 // of its own rim segment, including the reversed normal of a depression.
 for(const body of waterBodies)if(body.falls?.length){
  clipped(body,()=>{
   for(const fall of body.falls){
    const lip=fall.lip.map(xy),sign=Math.sign(fall.riseMm);
    const drop=terrainMode==='relief'?Math.min(34,2+3*Math.sqrt(Math.abs(fall.riseMm)*camera.zoom/1000)):4;
    ctx.save();
    ctx.lineCap='round';
    for(let i=1;i<lip.length;i++){
     const a=lip[i-1],b=lip[i],x=b.x-a.x,y=b.y-a.y,w=Math.hypot(x,y);
     if(w<.1||Math.max(a.x,b.x)<-90||Math.max(a.y,b.y)<-90||Math.min(a.x,b.x)>width+90||Math.min(a.y,b.y)>height+90)continue;
     ctx.save();ctx.translate(a.x,a.y);ctx.rotate(Math.atan2(y,x));ctx.transform(1,0,sign*fall.shear,sign,0,0);
     // Glaze the existing river colour. Let the foot fade back into the
     // channel and keep small-scale drops legible with tone alone.
     const sheet=ctx.createLinearGradient(0,-1,0,drop*1.25);
     sheet.addColorStop(0,'rgba(31,75,78,0)');
     sheet.addColorStop(.1,'rgba(196,222,204,.46)');
     sheet.addColorStop(.32,'rgba(55,116,120,.28)');
     sheet.addColorStop(.66,'rgba(24,68,75,.44)');
     sheet.addColorStop(.82,'rgba(178,209,191,.38)');
     sheet.addColorStop(1,'rgba(178,209,191,0)');
     ctx.fillStyle=sheet;ctx.fillRect(-.3,-1,w+.6,drop*1.25+1);
     if(terrainMode==='relief'&&w>6){
      const n=Math.min(24,Math.ceil(w/11));
      for(let j=0;j<n;j++){
       const f=((j*37+13)%61)/61,t=(j+.3+.4*f)*w/n;
       ctx.strokeStyle='rgba(205,227,207,.22)';
       ctx.lineWidth=.8+1.4*f;ctx.beginPath();ctx.moveTo(t,drop*.12);
       ctx.lineTo(t,drop*(.48+f*.4));ctx.stroke();
       // Short, broken ripples instead of individual foam particles.
       const r=Math.min(4,w/n*.35),h=drop*(.96+.1*f);
       ctx.strokeStyle='rgba(214,228,204,.44)';ctx.lineWidth=1;
       ctx.beginPath();ctx.moveTo(t-r,h);ctx.quadraticCurveTo(t,h+1.6,t+r,h);ctx.stroke();
      }
     }
     ctx.restore();
    }
    ctx.restore();
   }
  });
 }
 if(architecture){ctx.save();try{architecture(ctx,buildings,'shadows');}finally{ctx.restore();}}
 // Retaining masonry sits beneath the normal carrier, with open ends at
 // the landings. Keep its visual footprint independent of hit testing.
 // Measure from the low landing along the polyline. A switchback can double
 // back almost to its origin, so screen position is a poor height proxy.
 const climbs=new Map();
 function rampWalls(r){
  const z=camera.zoom,w=r.width*z;
  const cap=Math.min(9,Math.max(.65,Math.min(.48,r.width*.18)*z));
  const depth=cap*(.8+Math.min(1.8,r.grade/15));
  const relief=terrainMode==='relief';
  const lift=relief?Math.min(depth*2.2,w*.86,22):depth;
  if(offscreen(r.points,r.width/2+(cap*1.2+lift*2+2)/z))return;
  const points=r.riseMm<0?r.points.slice().reverse():r.points;
  const frames=nwRoadTextureFrames(points),last=frames.at(-1);
  if(!last)return;
  const length=last.distance+last.length;
  const profile=[{...xy(points[0]),t:0}];
  for(const {a,b,distance,length:run} of frames){
   // Include both transitions even on a perfectly straight incline.
   for(const t of [.12,.46,.82,.94]){
    const d=t*length-distance;
    if(d>0&&d<run)profile.push({...xy({x:a.x+(b.x-a.x)*d/run,y:a.y+(b.y-a.y)*d/run}),t});
   }
   profile.push({...xy(b),t:(distance+run)/length});
  }
  if(relief)climbs.set(r.id,{frames,length});
  ctx.save();ctx.lineJoin='round';ctx.lineCap='butt';
  function layer(offset,pad,color){
   ctx.beginPath();
   for(const p of profile){
    // Grow the visible wall up the climb, then bed it into the top landing.
    const d=offset*(relief ? .14+.86*Math.min(p.t/.82,(1-p.t)/.18):1);
    const x=p.x+d*.38,y=p.y+d;
    if(p.t===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);
   }
   ctx.lineWidth=w+2*pad;ctx.strokeStyle=color;ctx.stroke();
  }
  layer(lift*1.35,cap*1.2,'rgba(49,32,21,.24)');
  layer(lift,cap,'#534134');
  if(relief)layer(lift*.78,cap,'#735943');
  layer(lift*.52,cap,'#897058');
  if(relief)layer(lift*.26,cap,'#ae9270');
  layer(0,cap,'#675642');
  layer(0,cap*.76,'#dfc8a1');
  if(cap>1.2){
   ctx.setLineDash([Math.max(.65,cap*.16),Math.max(3,z*1.1)]);
   layer(0,cap*.76,'#92795c');
  }
  ctx.restore();
 }
 function rampLight(r,climb){
  // Fade back to the connecting street at either landing. Cumulative
  // distance keeps the tint continuous when the route changes direction.
  const strength=Math.min(1,r.grade/16);
  const stops=[[0,0],[.12,-.29],[.46,-.04],[.82,.32],[.94,.19],[1,0]];
  function tint(t){
   let i=1;while(i<stops.length-1&&t>stops[i][0])i++;
   const [a,x]=stops[i-1],[b,y]=stops[i],v=x+(y-x)*(t-a)/(b-a);
   return 'rgba('+(v<0?'39,32,30':'255,244,203')+','+Math.abs(v)*strength+')';
  }
  ctx.save();ctx.lineWidth=Math.max(.5,r.width*camera.zoom);ctx.lineCap='butt';
  // Reserve a short section on both sides of each corner. Paint that
  // section once with a round join so translucent strokes never stack there.
  ctx.lineJoin='round';
  const frames=climb.frames;
  let trim=0;
  for(let i=0;i<frames.length;i++){
   const {a,b,distance,length,angle}=frames[i],next=frames[i+1];
   const radius=r.width/2;
   const end=next?Math.min(length*.45,next.length*.45,radius*Math.abs(Math.tan((next.angle-angle)/2))):0;
   const at=(from,to,t)=>xy({x:from.x+(to.x-from.x)*t,y:from.y+(to.y-from.y)*t});
   const p=at(a,b,trim/length),q=at(b,a,end/length);
   const lo=(distance+trim)/climb.length,hi=(distance+length-end)/climb.length;
   const light=ctx.createLinearGradient(p.x,p.y,q.x,q.y);
   light.addColorStop(0,tint(lo));
   for(const [t] of stops)if(t>lo&&t<hi)light.addColorStop((t-lo)/(hi-lo),tint(t));
   light.addColorStop(1,tint(hi));
   ctx.strokeStyle=light;ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(q.x,q.y);ctx.stroke();
   if(end>0){
    const corner=xy(b),out=at(b,next.b,end/next.length);
    ctx.strokeStyle=tint((distance+length)/climb.length);
    ctx.beginPath();ctx.moveTo(q.x,q.y);ctx.lineTo(corner.x,corner.y);ctx.lineTo(out.x,out.y);ctx.stroke();
   }
   trim=end;
  }
  ctx.restore();
 }
 function rampArrows(r){
  const points=r.riseMm<0?r.points.slice().reverse():r.points;
  ctx.save();ctx.lineJoin='round';ctx.lineCap='round';ctx.beginPath();
  const size=Math.max(2,Math.min(5,r.width*camera.zoom*.24));
  for(let i=1;i<points.length;i++){
   const a=xy(points[i-1]),b=xy(points[i]),dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy);
   if(d<2*size+4)continue;
   const n=Math.min(64,Math.ceil(d/36)),u=dx/d*size,v=dy/d*size;
   for(let j=0;j<n;j++){
    const x=a.x+dx*(j+.5)/n,y=a.y+dy*(j+.5)/n;
    ctx.moveTo(x-u-v,y-v+u);ctx.lineTo(x+u,y+v);ctx.lineTo(x-u+v,y-v-u);
   }
  }
  ctx.strokeStyle='#45382b';ctx.lineWidth=3.3;ctx.stroke();
  ctx.strokeStyle='#fff6d4';ctx.lineWidth=1.55;ctx.stroke();ctx.restore();
 }
 function roadSurface(r){
  if(r.incline==='footRamp')paletteLine(r,'path.surface','#a89a80');
  else paletteLine(r,'road.surface','#f8f4e9');
  if(r.incline&&climbs.has(r.id))rampLight(r,climbs.get(r.id));
 }
 for(const r of roads)if(r.incline)rampWalls(r);
 for(const r of roads)roadSurface(r);
 for(const r of plan.paths)if(r.kind!=='bridgeSpan')paletteLine(r,'path.surface','#a89a80');
 const bridgeStations=new Map();
 for(const deck of plan.paths)if(deck.kind==='bridgeSpan'){
  const station=bridgeStations.get(deck.id)??0;
  const r={...deck,textureDistance:station};
  bridgeStations.set(deck.id,station+nwRoadTextureFrames(deck.points).reduce((sum,frame)=>sum+frame.length,0));
  if(!carriers||carrierStyled(r,'bridge')||carriers(ctx,r,'bridge')!==true)bridgeDeck(r);
  styleSurface('bridge.'+(r.appearance??'wood')+'.deck',r.id,r.points,r.width/2,(style,replace)=>{
   if(replace)bridgeDeck(r);
   nwPaintRoadMaterial(ctx,r,style,xy,camera.zoom,line);
  });
  styleSurface('bridge.'+(r.appearance??'wood')+'.edge',r.id,r.points,r.width/2,style=>{
   nwPaintRoadEdge(ctx,r,style,xy,camera.zoom);
  });
 }
 // A tiny procedural roof can use the existing even-odd fill directly.
 // Keep holes, outlines, image precedence and overlay ordering unchanged.
 const roof=architecture?((target,area)=>architecture(target,[area],'roof')):null;
 for(const a of buildings)if(!a.imagery){
  const simple=architecture?.simpleFill?.(a);
  area(a,simple??(a.disconnected?'#e5af68':'#ad8b65'),a.disconnected?'#b85a21':'#765e45',simple?null:roof);
 }
 nwPaintImagery(ctx,plan,camera,width,height);
 for(const j of plan.junctions){
  const p=xy(j.position);
  const radius=styles||carriers?Math.max(4.5,...(incident.get(j.id)??[]).map(road=>road.width*camera.zoom/2)):Math.max(4.5,Math.min(6,camera.zoom*.4));
  if(offscreen([j.position],(radius+2)/camera.zoom)){ctx.beginPath();ctx.fillStyle='#818e79';ctx.strokeStyle='#46574a';ctx.lineWidth=1;continue;}
  if(carriers&&!pointStyle('junction.surface',j.id,j.position)&&!(incident.get(j.id)??[]).some(r=>carrierStyled(r,r.incline==='footRamp'?'path':'road'))&&carriers(ctx,j,'junction',incident.get(j.id)??[])===true)continue;
  const circle=()=>{ctx.beginPath();ctx.arc(p.x,p.y,radius,0,2*Math.PI);};
  const fill=color=>{circle();ctx.fillStyle=color;ctx.fill();};
  fill('#818e79');
  let style=pointStyle('junction.surface',j.id,j.position),carrier=null;
  if(!style)for(const road of incident.get(j.id)??[]){
   const candidate=pointStyle(road.incline==='footRamp'?'path.surface':'road.surface',road.id,j.position);
   if(candidate){style=candidate;carrier=road;break;}
  }
  if(style){
   if(carrier&&style.recipe.material.anchor==='surface'){
    const start=carrier.points[0],atStart=start.x===j.position.x&&start.y===j.position.y;
    const frames=nwRoadTextureFrames(carrier.points),frame=atStart?frames[0]:frames.at(-1);
    const station=atStart?0:frame.distance+frame.length;
    const angle=frame.angle,c=Math.cos(angle),s=Math.sin(angle),material=style.recipe.material;
    const origin=xy({x:j.position.x-c*station,y:j.position.y-s*station});
    const local={...style,recipe:{...style.recipe,material:{...material,rotationDegrees:material.rotationDegrees+angle*180/Math.PI,
     offset:{x:c*material.offset.x-s*material.offset.y,y:s*material.offset.x+c*material.offset.y}}}};
    nwPaintPaletteMaterial(ctx,local,origin,camera.zoom,fill);
   }else nwPaintPaletteMaterial(ctx,style,style.recipe.material.anchor==='object'?p:worldOrigin,camera.zoom,fill);
  }
  circle();ctx.strokeStyle='#46574a';ctx.lineWidth=1;ctx.stroke();
 }
 if(scatter){ctx.save();try{scatter(ctx);}finally{ctx.restore();}}
 // The compact editor adds a contrasting halo. Other views retain the single-stroke outline.
 cullOrdinary=false;
 function outline(ids,color,inner,weight){
  const paper='#fffef7d9';
  function border(){
   if(contrastOutlines){ctx.strokeStyle=paper;ctx.lineWidth=weight+2;ctx.stroke();}
   ctx.strokeStyle=color;ctx.lineWidth=weight;ctx.stroke();
  }
  if(contrastOutlines){ctx.save();ctx.lineJoin='round';}
  for(const a of plan.areas)if(ids.has(a.id)){ctx.beginPath();for(const p of a.polygons){ring(p.outer);for(const h of p.holes)ring(h);}border();}
  for(const records of [roads,plan.paths])for(const l of records)if(ids.has(l.id)){
   const width=contrastOutlines?Math.max(l.width,.5/camera.zoom):l.width;
   if(contrastOutlines)line({...l,width:width+2*(weight+1)/camera.zoom},paper);
   line({...l,width:width+2*(contrastOutlines?weight:weight-1)/camera.zoom},color);
   if(l.kind==='bridgeSpan')bridgeDeck(l);else if(l.incline)roadSurface(l);else if(styles)paletteLine(l,records===roads?'road.surface':'path.surface',inner);else line(l,inner);}
  for(const j of plan.junctions)if(ids.has(j.id)){const p=xy(j.position);ctx.beginPath();ctx.arc(p.x,p.y,8,0,2*Math.PI);border();}
  if(contrastOutlines)ctx.restore();
 }
 // One scan for the entire group; no per-selection full-scene search.
 if(!live&&hoverId&&!selected.has(hoverId))outline(new Set([hoverId]),'#c46b10','#f6e1af',2);
 if(selected.size)outline(selected,'#087b83','#cce9df',3);
 for(const r of roads)if(r.incline&&(terrainMode==='elevation'||selected.has(r.id)))rampArrows(r);
 // Use a screen-space warning glyph as well as color; never infer loss
 // from unvalidated live geometry. The renderer's plan carries the facts.
 for(const a of buildings)if(a.disconnected){
  const ring=a.polygons[0]?.outer;if(!ring?.length)continue;
  let x=0,y=0;for(const p of ring){x+=p.x;y+=p.y;}
  const p=xy({x:x/ring.length,y:y/ring.length});
  if(p.x<-10||p.y<-10||p.x>width+10||p.y>height+10)continue;
  ctx.save();ctx.beginPath();ctx.arc(p.x,p.y,9,0,2*Math.PI);ctx.fillStyle='#9d4019';ctx.fill();
  ctx.fillStyle='#ffffff';ctx.font='bold 13px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('!',p.x,p.y);ctx.restore();
 }
 if(marquee){
  const x=Math.min(marquee.start.x,marquee.end.x),y=Math.min(marquee.start.y,marquee.end.y),w=Math.abs(marquee.end.x-marquee.start.x),h=Math.abs(marquee.end.y-marquee.start.y);
  ctx.save();ctx.fillStyle='rgba(8,123,131,.12)';ctx.fillRect(x,y,w,h);ctx.strokeStyle='#087b83';ctx.lineWidth=1.5;ctx.setLineDash([5,3]);ctx.strokeRect(x,y,w,h);ctx.restore();
 }
 // Draw only the intended, unvalidated motion over the accepted city.
 // Amber/blue is deliberately not a validity or authority verdict.
 if(live){
  ctx.save();ctx.globalAlpha=.8;
  const warn=!!live.feedback?.possible;
  for(const a of live.areas){area(a,warn?'#e9ba72':'#68bad3',warn?'#96510d':'#075c87');if(a.imagery){nwDrawImageFacade(ctx,a,camera,width,height);area(a,'rgba(0,0,0,0)',warn?'#96510d':'#075c87');}}
  for(const r of live.roads){line({...r,width:r.width+3/camera.zoom},warn?'#96510d':'#075c87');line(r,warn?'#e9ba72':'#86d4eb');}
  for(const r of live.paths)line({...r,width:Math.max(r.width,2/camera.zoom)},'#d58a21');
  for(const g of live.guides||[])line(g,'#075c87');
  for(const p0 of live.handles||[]){const p=xy(p0);ctx.beginPath();ctx.arc(p.x,p.y,5,0,2*Math.PI);ctx.fillStyle='#86d4eb';ctx.fill();ctx.strokeStyle='#075c87';ctx.lineWidth=2;ctx.stroke();}
  for(const j of live.junctions){const p=xy(j.position);ctx.beginPath();ctx.arc(p.x,p.y,7,0,2*Math.PI);ctx.fillStyle=warn?'#e9ba72':'#86d4eb';ctx.fill();ctx.strokeStyle=warn?'#96510d':'#075c87';ctx.lineWidth=2;ctx.stroke();}
  if(live.motionGuide){
   const {start,dx,dy,axis}=live.motionGuide,x=start.x+dx,y=start.y+dy;
   ctx.globalAlpha=1;ctx.lineWidth=1.5;ctx.strokeStyle='#3b5367';ctx.setLineDash([5,4]);
   ctx.beginPath();ctx.moveTo(start.x,start.y);ctx.lineTo(x,start.y);ctx.lineTo(x,y);ctx.stroke();ctx.setLineDash([]);
   if(axis!=='free'){ctx.strokeStyle='#527b97';ctx.globalAlpha=.55;ctx.beginPath();if(axis==='x'){ctx.moveTo(0,start.y);ctx.lineTo(width,start.y);}else{ctx.moveTo(start.x,0);ctx.lineTo(start.x,height);}ctx.stroke();ctx.globalAlpha=1;}
  }
  if(live.feedback){
   const f=live.feedback;ctx.globalAlpha=1;ctx.font='12px system-ui,sans-serif';ctx.textBaseline='top';
   ctx.fillStyle='#faf9f3';ctx.fillRect(8,8,Math.min(width-16,Math.max(ctx.measureText(f.measurement).width,ctx.measureText(f.hint).width)+16),40);
   ctx.fillStyle='#303b32';ctx.fillText(f.measurement,16,14);ctx.fillStyle=warn?'#96510d':'#455b66';ctx.fillText(f.hint+' · unvalidated',16,30);
  }
  ctx.restore();
 }
}

const nwImageCanvases=new Map();
export function nwImageCanvas(image,doc){let c=nwImageCanvases.get(image);if(c)return c;c=nwRenderBuffer(doc);c.width=image.width;c.height=image.height;const data=new Uint8ClampedArray(image.width*image.height*4);let at=0;for(const chunk of image.rgba){const raw=atob(chunk);for(let i=0;i<raw.length;i++)data[at++]=raw.charCodeAt(i);}c.getContext('2d').putImageData(new ImageData(data,image.width,image.height),0,0);nwImageCanvases.set(image,c);return c;}
function nwPaintImagery(ctx,plan,camera,width,height){
 const painted=plan.areas.filter(a=>a.imagery).sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0),active=new Set([...(plan.images??[]),...painted.map(a=>a.imagery)]);for(const [image,c]of nwImageCanvases)if(!active.has(image)){c.width=0;c.height=0;nwImageCanvases.delete(image);}
 for(const a of painted)nwDrawImageFacade(ctx,a,camera,width,height);
}
// Retain the renderer entry point for callers of the original mesh API.
export function nwBuildImageWarpMesh(p,polygons,m=nwCreateStructureMeter()){
 return nwProjectImageWarpMesh(p,polygons,m);
}
const nwWarpBuffers=new WeakMap(),nwWarpSources=new WeakMap();
function nwOpaqueWarpSources(image){
 let stored=nwWarpSources.get(image);if(stored)return stored;
 const doc=image.ownerDocument,color=nwRenderBuffer(doc),alpha=nwRenderBuffer(doc);color.width=alpha.width=image.width;color.height=alpha.height=image.height;
 const raw=image.getContext('2d').getImageData(0,0,image.width,image.height),rgb=new ImageData(image.width,image.height),mask=new ImageData(image.width,image.height);
 for(let i=0;i<raw.data.length;i+=4){const a=raw.data[i+3];for(let k=0;k<3;k++){rgb.data[i+k]=Math.round(raw.data[i+k]*a/255);mask.data[i+k]=a;}rgb.data[i+3]=mask.data[i+3]=255;}
 color.getContext('2d').putImageData(rgb,0,0);alpha.getContext('2d').putImageData(mask,0,0);stored={color,alpha};nwWarpSources.set(image,stored);return stored;
}
function nwPaintWarpedImage(ctx,image,mesh){
 const transform=ctx.getTransform(),epsilon=.8/Math.max(1,Math.min(Math.hypot(transform.a,transform.b),Math.hypot(transform.c,transform.d)));
 for(const indices of mesh.triangles){
  const source=indices.map(i=>({x:mesh.points[i].x,y:-mesh.points[i].y})),target=indices.map(i=>({x:mesh.targets[i].x,y:-mesh.targets[i].y}));
  const [a,b,c]=source,[d,e,f]=target,sx=b.x-a.x,sy=b.y-a.y,tx=c.x-a.x,ty=c.y-a.y,det=sx*ty-sy*tx;
  if(det===0)continue;
  const ux=e.x-d.x,uy=e.y-d.y,vx=f.x-d.x,vy=f.y-d.y,A=(ux*ty-vx*sy)/det,B=(uy*ty-vy*sy)/det,C=(vx*sx-ux*tx)/det,D=(vy*sx-uy*tx)/det;
  const center={x:(d.x+e.x+f.x)/3,y:(d.y+e.y+f.y)/3},expanded=target.map(v=>{const dx=v.x-center.x,dy=v.y-center.y,l=Math.hypot(dx,dy);return l?{x:v.x+dx/l*epsilon,y:v.y+dy/l*epsilon}:v;});
  ctx.save();ctx.beginPath();ctx.moveTo(expanded[0].x,expanded[0].y);ctx.lineTo(expanded[1].x,expanded[1].y);ctx.lineTo(expanded[2].x,expanded[2].y);ctx.closePath();ctx.clip();
  ctx.transform(A,B,C,D,d.x-A*a.x-C*a.y,d.y-B*a.x-D*a.y);ctx.drawImage(image,-.5,-.5,1,1);ctx.restore();
 }
}

export function nwDrawImageFacade(ctx,a,camera,width,height){
  const p=a.imagePlacement,angle=a.imageAngle,c=Math.cos(angle),s=Math.sin(angle),pose=a.imagePose;
  const x=pose.x+p.x*c-p.y*s,y=pose.y+p.x*s+p.y*c,ux=p.ux*c-p.uy*s,uy=p.ux*s+p.uy*c,vx=p.vx*c-p.vy*s,vy=p.vx*s+p.vy*c;
  const image=nwImageCanvas(a.imagery,ctx.canvas.ownerDocument);ctx.save();
  if(p.clip){ctx.beginPath();for(const polygon of a.polygons)for(const ring of [polygon.outer,...polygon.holes]){ring.forEach((v,i)=>{const px=width/2+(v.x-camera.x)*camera.zoom,py=height/2-(v.y-camera.y)*camera.zoom;i?ctx.lineTo(px,py):ctx.moveTo(px,py);});ctx.closePath();}ctx.clip('evenodd');}
  ctx.globalAlpha=p.opacity;ctx.transform(ux*camera.zoom,-uy*camera.zoom,-vx*camera.zoom,vy*camera.zoom,width/2+(x-camera.x)*camera.zoom,height/2-(y-camera.y)*camera.zoom);if(p.warp){
   const local=Object.hasOwn(a,'imageWarpMesh')?null:a.polygons.map(poly=>{const ring=r=>r.map(v=>{const x=v.x-pose.x,y=v.y-pose.y;return {x:x*c+y*s,y:-x*s+y*c};});return {outer:ring(poly.outer),holes:poly.holes.map(ring)};});
   const mesh=Object.hasOwn(a,'imageWarpMesh')?a.imageWarpMesh:nwBuildImageWarpMesh(p,local);
   if(mesh){
    // Rasterize opaque premultiplied colour and alpha separately. Shared
    // triangle edges can overlap without multiplying source transparency.
    // The painter negates mesh Y for Canvas. Include that sign exactly once.
    const matrix=ctx.getTransform(),frame={x:matrix.e,y:matrix.f,ux:matrix.a,uy:matrix.b,vx:-matrix.c,vy:-matrix.d};
    const screen=mesh.targets.map(v=>nwProjectImageFrame(frame,v));
    const left=Math.max(0,Math.floor(Math.min(...screen.map(v=>v.x)))-2),top=Math.max(0,Math.floor(Math.min(...screen.map(v=>v.y)))-2),right=Math.min(ctx.canvas.width,Math.ceil(Math.max(...screen.map(v=>v.x)))+2),bottom=Math.min(ctx.canvas.height,Math.ceil(Math.max(...screen.map(v=>v.y)))+2);
    if(right>left&&bottom>top){
     let buffers=nwWarpBuffers.get(ctx.canvas);if(!buffers){buffers={color:nwRenderBuffer(ctx.canvas.ownerDocument),alpha:nwRenderBuffer(ctx.canvas.ownerDocument)};nwWarpBuffers.set(ctx.canvas,buffers);}
     const sources=nwOpaqueWarpSources(image),w=right-left,h=bottom-top;
     for(const key of ['color','alpha']){const buffer=buffers[key];nwSizeViewportBuffer(buffer,w,h);const target=buffer.getContext('2d',{willReadFrequently:true});target.setTransform(1,0,0,1,0,0);target.clearRect(0,0,w,h);target.setTransform(matrix.a,matrix.b,matrix.c,matrix.d,matrix.e-left,matrix.f-top);target.globalAlpha=1;target.globalCompositeOperation='source-over';nwPaintWarpedImage(target,sources[key],mesh);}
     const rgb=buffers.color.getContext('2d').getImageData(0,0,w,h),mask=buffers.alpha.getContext('2d').getImageData(0,0,w,h);
     for(let i=0;i<rgb.data.length;i+=4){const a=mask.data[i];for(let k=0;k<3;k++)rgb.data[i+k]=a?Math.round(rgb.data[i+k]*255/a):0;rgb.data[i+3]=Math.round(a*mask.data[i+3]/255);}
     buffers.color.getContext('2d').putImageData(rgb,0,0);ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.drawImage(buffers.color,left,top);ctx.restore();
    }
   }else ctx.drawImage(image,-.5,-.5,1,1);
  }else ctx.drawImage(image,-.5,-.5,1,1);ctx.restore();
}
