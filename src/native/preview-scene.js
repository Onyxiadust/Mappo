import {nwMatchingPlan} from './preview-matching.js';
import {nwCanvasContext} from './engine/world-canvas.js';
import {nwAppearanceLayers,nwAppearanceRoof,nwAppearanceOptions,nwAppearanceWaterLayers} from './preview-appearance-paint.js';
import {nwDrawCarrier} from './preview-carriers.js';
import {nwDrawScatter} from './preview-scatter.js';
import {nwRoofOptions,nwDrawArchitecture,nwRoofBaseColor} from './preview-architecture.js';
import {nwDrawWaterScene} from './preview-water.js';
import {nwDrawGroundSurface,nwGroundFill} from './preview-ground.js';
import {nwDrawNative,nwWorldToScreen} from './engine/preview-renderer.js';
// Royal Canvas presentation only. Borrow accepted immutable geometry; never
// create an editable world, validate an edit or serialize a display choice.
export const NW_PRESENTATION_MODES=Object.freeze(['artistic','hybrid','physical']);
export const NW_PRESENTATION_PASSES=Object.freeze(['ground','territories','paint','water','carriers','buildings','junctions','editor']);
// Shared parcel edges composite in draw order. Keep that order stable across
// archive normalization without changing hit testing, stored entities or other layers.
const NW_PARCEL_PLANS=new WeakMap();
function nwParcelPresentation(plan){
 const cached=NW_PARCEL_PLANS.get(plan);if(cached)return cached;
 const parcels=plan.areas.filter(a=>a.kind==='parcel');
 let result=plan;
 if(parcels.some((a,i)=>i&&a.id<parcels[i-1].id)){
  parcels.sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0);
  let index=0;
  result=Object.freeze({...plan,areas:Object.freeze(plan.areas.map(a=>a.kind==='parcel'?parcels[index++]:a))});
 }
 NW_PARCEL_PLANS.set(plan,result);return result;
}
const NW_CANVAS_PHYSICAL_PLANS=new WeakMap();
function nwCanvasPhysicalArea(area){
 if(!area.imagery)return area;
 const {imagery,imageAngle,imagePose,imagePlacement,imageWarpMesh,...physical}=area;
 return Object.freeze(physical);
}
function nwCanvasPhysicalPlan(plan){
 let result=NW_CANVAS_PHYSICAL_PLANS.get(plan);
 if(!result){result=Object.freeze({...plan,areas:Object.freeze(plan.areas.map(nwCanvasPhysicalArea)),images:Object.freeze([])});NW_CANVAS_PHYSICAL_PLANS.set(plan,result);}
 return result;
}
export function nwCreatePresentation(){
 let previous=null;
 return Object.freeze({
  scene({plan,palette=null,entities,revision,draft=false,worldId=null,scatter=null,project=null,appearance=null,artwork=null,matching=null}){
   if(previous?.plan===plan&&previous.palette===palette&&previous.entities===entities&&previous.revision===revision&&previous.draft===draft&&previous.worldId===worldId&&previous.scatter===scatter&&previous.project===project&&previous.appearance===appearance&&previous.artwork===artwork&&previous.matching===matching)return previous;
   if(!plan||!Array.isArray(plan.areas)||!Array.isArray(plan.roads)||!Array.isArray(plan.paths)||!Array.isArray(plan.junctions)||!Array.isArray(entities)||!Number.isSafeInteger(revision)||revision<0||typeof draft!=='boolean')throw Error('Invalid presentation source');
   previous=Object.freeze({plan,palette,entities,revision,draft,worldId,scatter,project,appearance,artwork,matching,passes:NW_PRESENTATION_PASSES});return previous;
  }
 });
}
export function nwComposePresentation(scene,{camera,width,height,dpr=1,mode='artistic',quality='maximum',time=null,groundDetail=true,waterDetail=true,architecture={},scatterDetail=true,roadDetail=true,previewArchitecture=false}){
 if(!Object.hasOwn(NW_ROOF_THRESHOLDS,quality)||!scene||!NW_PRESENTATION_MODES.includes(mode)||!camera||![camera.x,camera.y,camera.zoom,width,height,dpr].every(Number.isFinite)||camera.zoom<=0||width<=0||height<=0||dpr<=0||time!==null||typeof groundDetail!=='boolean'||typeof waterDetail!=='boolean'||typeof scatterDetail!=='boolean'||typeof roadDetail!=='boolean'||typeof previewArchitecture!=='boolean')throw Error('Unsupported presentation view');
 // Reserved time input stays null: this batch introduces no animation loop.
 return Object.freeze({scene,view:Object.freeze({camera:Object.freeze({...camera}),width,height,dpr,mode,quality,time,groundDetail,waterDetail,scatterDetail,roadDetail,previewArchitecture,architecture:nwRoofOptions(architecture)})});
}
function nwCanvasPhysicalOutlines(ctx,plan,camera,width,height,selected,hover,live){
 // Selection/hover/live already receive their original physical highlight.
 const excluded=new Set(Array.isArray(selected)?selected:selected?[selected]:[]);if(hover)excluded.add(hover);for(const records of [live?.areas,live?.roads,live?.paths,live?.junctions])for(const row of records??[])excluded.add(row.id);
 const xy=p=>nwWorldToScreen(p,camera,width,height);
 ctx.save();
 try{
  ctx.strokeStyle='#243b53';ctx.lineWidth=1;ctx.setLineDash([4,3]);ctx.beginPath();
  for(const area of plan.areas){if(excluded.has(area.id))continue;for(const polygon of area.polygons)for(const ring of [polygon.outer,...polygon.holes]){if(!ring.length)continue;const first=xy(ring[0]);ctx.moveTo(first.x,first.y);for(const point of ring.slice(1)){const p=xy(point);ctx.lineTo(p.x,p.y);}ctx.closePath();}}
  for(const record of [...plan.roads,...plan.paths]){if(excluded.has(record.id)||!record.points.length)continue;const first=xy(record.points[0]);ctx.moveTo(first.x,first.y);for(const point of record.points.slice(1)){const p=xy(point);ctx.lineTo(p.x,p.y);}}
  for(const junction of plan.junctions){if(excluded.has(junction.id))continue;const p=xy(junction.position);ctx.moveTo(p.x+3,p.y);ctx.arc(p.x,p.y,3,0,2*Math.PI);}
  ctx.stroke();
 }finally{ctx.restore();}
}
// Only immutable scene records are cache keys. Each new edit, draft, layer
// plan, artwork assignment or lighting preview gets a fresh set of styles.
const NW_ROOF_PASSES=new WeakMap();
export const NW_ROOF_CACHE_LIMIT=4096;
export const NW_ROOF_THRESHOLDS=Object.freeze({maximum:0,balanced:6,performance:16});
export function nwRoofPass(scene,view,appearance,roofDraft=null,lighting=null){
 // A session lighting change must not override authored profiles, heights or materials.
 if(lighting&&Object.keys(lighting).length)view={...view,architecture:nwRoofOptions({...view.architecture,...lighting})};
 const {camera,width,height,quality,architecture}=view;
 const key=JSON.stringify([view.previewArchitecture,architecture,lighting]);
 let cache=NW_ROOF_PASSES.get(scene);
 if(!cache||cache.key!==key){
  cache={key,entries:new Map()};
  NW_ROOF_PASSES.set(scene,cache);
 }
 const stats={detailed:0,simple:0,culled:0,hits:0,misses:0,entries:0,bypassed:0};
 const dx=width/(2*camera.zoom),dy=height/(2*camera.zoom);
 const left=camera.x-dx,right=camera.x+dx,bottom=camera.y-dy,top=camera.y+dy;
 const limit=NW_ROOF_THRESHOLDS[quality]/camera.zoom;
 const active=new Map();
 function prepare(a){
  let row=cache.entries.get(a);
  if(row)stats.hits++;
  else{
   stats.misses++;
   let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity;
   for(const polygon of a.polygons)for(const p of polygon.outer){
    x0=Math.min(p.x,x0);y0=Math.min(p.y,y0);
    x1=Math.max(p.x,x1);y1=Math.max(p.y,y1);
   }
   row={x0,x1,y0,y1,span:Math.max(x1-x0,y1-y0)};
   // Sequential scans larger than the budget must not evict the
   // entire working set on every redraw. Overflow draws uncached.
   if(cache.entries.size<NW_ROOF_CACHE_LIMIT)cache.entries.set(a,row);
   else stats.bypassed++;
  }
  // The maximum authored height is 30 m. Include shadows entering the
  // viewport even if every footprint vertex is outside it.
  const editingRoof=roofDraft?.targetId===a.id&&!view.previewArchitecture;
  const pad=appearance||editingRoof?30:architecture.roofHeight;
  if(row.x1+pad<left||row.x0-pad>right||row.y1+pad<bottom||row.y0-pad>top){stats.culled++;return;}
  if(!row.options){
   row.options=architecture;
   if(appearance){
    const r=nwAppearanceRoof(appearance,a.id),l=appearance.state.defaults.lighting??{};
    row.color=r.color;
    if(!view.previewArchitecture)row.options={...architecture,roofProfile:r.profile??'auto',roofMaterial:r.material??'auto',
     roofHeight:r.visualHeightMetres??3,lightAngle:l.directionDegrees??135,lightIntensity:l.intensity??.6,
     lightColor:(l.color??'#fff1d0ff').slice(0,7),roofShadows:l.shadows??true,...lighting};
   }
  }
  // Override just this frame's row. Keep accepted roof options and the
  // spatial appearance index reusable as the pointer moves across choices.
  if(editingRoof){
   const {key,value}=roofDraft;
   row={...row,fill:undefined,options:{...row.options}};
   if(key==='color')row.color=value;
   else if(key==='profile')row.options.roofProfile=value;
   else if(key==='material')row.options.roofMaterial=value;
   else if(key==='visualHeightMetres')row.options.roofHeight=value;
  }
  active.set(a,row);
  return row;
 }
 function draw(target,areas,phase){
  if(phase==='shadows'){
   const visible=[];
   for(const a of areas){
    if(a.imagery)continue;
    const row=prepare(a);
    if(!row||row.span<limit)continue;
    if(appearance||roofDraft?.targetId===a.id)nwDrawArchitecture(target,[a],{...view,architecture:row.options},scene.worldId,phase);
    else visible.push(a);
   }
   stats.entries=cache.entries.size;
   if(visible.length)nwDrawArchitecture(target,visible,view,scene.worldId,phase);
   return true;
  }
  const row=active.get(areas[0]);
  if(!row)return false;
  const painted=nwDrawArchitecture(target,areas,appearance||roofDraft?.targetId===areas[0].id?{...view,architecture:row.options,roofColor:row.color}:view,scene.worldId,phase);
  if(painted)stats.detailed++;
  return painted;
 }
 draw.simpleFill=a=>{
  const row=active.get(a);
  if(!row||row.span>=limit)return null;
  stats.simple++;
  return row.fill??=nwRoofBaseColor(a,scene.worldId,row.options,row.color);
 };
 draw.stats=stats;
 return draw;
}
export function nwRenderPresentation(ctx,{scene,view},{selected=null,live=null,hover=null,marquee=null,overview=false,terrainMode='relief',keepRoofs=false,roofDraft=null,lighting=null,contrastOutlines=false}={}){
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
 const water=(target,bodies)=>nwAppearanceWaterLayers(target,appearance,view,waterOptions=>nwDrawWaterScene(target,bodies,{...view,waterOptions},scene.worldId));
 const carrier=(target,record,kind,incident)=>{const source=kind==='junction'?(incident??[]).slice().sort((a,b)=>a.id<b.id?-1:1)[0]:record,family=kind==='junction'||kind==='road'?'road':kind==='path'?'path':'bridge.'+(record.appearance??'wood');return nwAppearanceLayers(target,appearance,family,source?.id,view,options=>nwDrawCarrier(target,record,kind,view,scene.worldId,incident,options));};
 const architecture=roofs&&view.architecture.roofDetail?nwRoofPass(scene,view,appearance,roofDraft,lighting):null;
 // Preserve the existing compositor and its exact pass order. An adapter,
 // rather than new physical geometry, owns artistic/inspection composition.
 nwDrawNative(ctx,plan,camera,width,height,selected,preview,hover,marquee,physical?null:scene.palette,scene.entities,decorate&&view.groundDetail?ground:null,decorate&&view.waterDetail?water:null,architecture,!physical&&view.scatterDetail&&scene.scatter&&scene.project?((target)=>nwDrawScatter(target,scene.scatter,scene.project,scene.palette,view)):null,decorate&&view.roadDetail?carrier:null,overview,terrainMode,contrastOutlines);
 if(mode==='hybrid')nwCanvasPhysicalOutlines(ctx,nwParcelPresentation(scene.plan),camera,width,height,selected,hover,live);
 return architecture?.stats??null;
}
