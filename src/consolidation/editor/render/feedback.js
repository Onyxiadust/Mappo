import {nwLedgerMeasure} from '../diagnostics/ledger.js';
// render · feedback
import {
  countryPaint,
} from "../../camera/ground/sampler.js";
import {
  defaultMountain, goldDepth, mountainRoot, terraceBase, terraceTile,
} from "../../elevation/render/terrace-style.js";
import {
  groundRoads, shadeRoad,
} from "../../elevation/render/road-surface.js";
import {
  highlandBands,
} from "../../landscape/highlands/bands.js";
import {
  highlandGrass,
} from "../../landscape/highlands/grass.js";
import {
  nwCliffStamp,
} from "../../camera/terrain/cliff-stamps.js";
import {
  nwCreateStructureMeter, nwDrawImageFacade, nwDrawPaletteMaterial, nwGeometryPointLocation, nwPaintImagery,
  nwPaintPaletteMaterial, nwPaintRoadEdge, nwPaintRoadMaterial, nwPaintViewportBuffer, nwPaletteRenderBounds,
  nwRoadTextureFrames, nwWaterGroundBuffer, nwWaterShorePaths, nwWorldToScreen,
} from "mappo:native";
import {
  nwDrawPaintLayers, nwPaletteRenderIndex,
} from "../../landscape/ground/meadow.js";
import {
  nwTerrainSamples,
} from "../../camera/terrain/motion.js";
import {
  paintShoulder, rel10dSurface, slopeSettings, wallShare, worldShoulder,
} from "../../elevation/render/shoulders.js";
import {
  r19Entries, r19Paint,
} from "../../landscape/settlement/layers.js";
import {
  r20Paint,
} from "../../landscape/habitat/paint.js";
import {
  rel10dDraw,
} from "../../camera/labels/contours.js";
import {
  rel10dContours, rel10dPrefix,
} from "../../elevation/terrain/contours.js";

export function nwDrawNative(ctx,plan,camera,width,height,selectedId=null,live=null,hoverId=null,marquee=null,palette=null,entities=[],ground=null,water=null,architecture=null,scatter=null,carriers=null,overview=false,terrainMode='relief',contrastOutlines=false,mountainContext=null,mountainDraft=null,coverAmount=0,terrainFrame=null,terrainOnly=false,measureTerrain=false,motionSpan=0,detailSpan=0,insetX=0,insetY=0,overlay=null,captureBase=null,woods=null,feedbackOnly=false,village=null,checkInput=null,backgroundTile=false,contours=rel10dContours,captureDraft=null,draftSurface=false,promoteTerrain=false,bankBase=null){
 const timer=nwLedgerMeasure.watch,span=timer?.begin(feedbackOnly?'overlays':'terrain');
 try{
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
 const selected=new Set(Array.isArray(selectedId)?selectedId:selectedId?[selectedId]:[]);
 // A road highlight needs the whole sorted network for grades and walls.
 // Elevation mode also draws arrows on unselected ramps.
 const highlightedRoad=feedbackOnly&&plan.roads.some(r=>r.id===hoverId||selected.has(r.id));
 const roads=!feedbackOnly||highlightedRoad||terrainMode==='elevation'?plan.roads.slice().sort(byId):[];
 // Feedback outlines use plan.areas. Only warning glyphs need buildings
 // in archive order after the clean background has been restored.
 const buildings=plan.areas.filter(a=>a.kind==='building'&&(!feedbackOnly||a.disconnected)).sort(byId);
 const regionShapes=new Map(),waterKinds=new Map(),incident=new Map();
 if(groundStyles||carriers){
  if(groundStyles?.regions.size)for(const area of plan.areas)if(area.kind==='region'){
   regionShapes.set(area.id,{area,bounds:nwPaletteRenderBounds(area.polygons.flatMap(p=>p.outer))});
  }
  if(!feedbackOnly){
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
  if(slot==='road.surface'&&carriers?.force?.(record.id)){
   if(offscreen(record.points,record.width/2+2/camera.zoom))return;
   if(carriers(ctx,record,'road'))return;
  }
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
 const terraces=plan.areas.filter(a=>a.kind==='terrainBand').sort((a,b)=>a.depth-b.depth||byId(a,b));
 const cutStroke=terrainMode==='relief'?'#705036':'#365e65';
 const terrainStart=measureTerrain?performance.now():0;
 let rel10dField=null,riverContours=null;
 const climbs=new Map();
 // Highlight redraws share the full pass's lighting profile, even when
 // the terrain and bank pixels already exist on the backing canvas.
 const bankLighting=terrainMode==='relief'&&terraces.length&&roads.length&&carriers?.banks&&ctx.createLinearGradient;
 let bankLight=null;
 function prepareDrape(){
  const surface=groundRoads(rel10dField,roads,plan.junctions,wallShare);
  for(const [i,r] of roads.entries())if(r.incline){
   const bed=surface.records.get(r.id);
   roads[i]=bed.ramp?{...r,...bed.profile.stats}:{...r,footpath:r.incline==='footRamp',incline:null};
  }
 }
 function paintTags(terraceLabels){
 if(!contours)return;
 const occupiedLabels=new Set();
 for(const {anchor,stroke,label} of terraceLabels){
  ctx.save();ctx.font='bold 12px sans-serif';ctx.textBaseline='middle';
  const w=ctx.measureText(label).width+12;
  let x=anchor.x-insetX+3,y=anchor.y-insetY-20;
  // Try the other corners before stacking labels. Fixed cells bound work per label.
  for(const [u,v] of [[x,y],[x,y+24],[x-w-6,y],[x-w-6,y+24],[x,y-24],[x,y+48]]){
   if(u<0||u+w>width-2*insetX||v<0||v+19>height-2*insetY)continue;
   const cells=[];
   for(let i=Math.floor(u/8);i<=Math.floor((u+w+2)/8);i++)
    for(let j=Math.floor(v/4);j<=Math.floor((v+20)/4);j++)cells.push(i+','+j);
   if(cells.some(key=>occupiedLabels.has(key)))continue;
   x=u;y=v;for(const key of cells)occupiedLabels.add(key);break;
  }
  x+=insetX;y+=insetY;
  ctx.fillStyle=stroke;ctx.fillRect(x,y,w,19);
  ctx.fillStyle='#fff';ctx.fillText(label,x+6,y+10);ctx.restore();
 }
 }
 if(feedbackOnly){
  // A generated terrace normally has no height tag until selected.
  const tags=[];
  for(const a of terraces)if(a.generatedTerrain&&selected.has(a.id)&&!a.id.startsWith(rel10dPrefix)){
   const down=a.riseMm<0,stroke=down?cutStroke:a.riseMm>0?'#92512b':'#765237';
   tags.push({anchor:xy(a.polygons[0].outer[0]),stroke,label:(a.heightMm/1000)+' m · '+(down?'↓':'↑')+Math.abs(a.riseMm)/1000+' m'});
  }
  if(tags.length)paintTags(tags);
  // Only a highlighted road needs the corresponding grade and shading.
  if(highlightedRoad||promoteTerrain){
   rel10dField=rel10dSurface(terraces,draftSurface,timer,terrainMode==='relief');
   if(highlightedRoad&&rel10dField)prepareDrape();
   if(highlightedRoad)for(const r of roads)if(r.incline&&(r.id===hoverId||selected.has(r.id)))rampWalls(r);
  }
  feedback();
  if(buildings.length)drawWarnings();
  if(live)drawMotion();
  return;
 }
 const cliffDepths=terrainFrame?.depths??new Map();
 timer?.count(terrainFrame?'terrainHit':'terrainMiss');
 if(terrainFrame){
  const {canvas,x,y,dpr,scale}=terrainFrame;
  ctx.save();ctx.imageSmoothingEnabled=true;
  ctx.drawImage(canvas,x*dpr,y*dpr,width*dpr/scale,height*dpr/scale,0,0,width,height);
  ctx.restore();
 }else{
 const terraceLabels=[];
 if(bankBase?.prior){
  const prior=bankBase.prior;
  ctx.save();
  try{ctx.resetTransform();ctx.globalCompositeOperation='copy';ctx.drawImage(prior.canvas,0,0)}
  finally{ctx.restore()}
  for(const [id,value] of prior.depths)cliffDepths.set(id,value);
  ctx.lineCap=prior.cap;ctx.lineJoin=prior.join;
  timer?.count('bankGround');
 }else{
 checkInput?.();
 ctx.fillStyle='#e6e5d8';ctx.fillRect(0,0,width,height);if(ground){ctx.save();try{ground(ctx,{kind:'ground'});}finally{ctx.restore();}}
 nwDrawPaletteMaterial(ctx,groundStyles?.city.get('ground.fill'),0,0,width,height,worldOrigin,camera.zoom);
 for(const kind of ['settlement','region'])for(const a of plan.areas)if(a.kind===kind){
  if(village)ctx.save();
  if(village&&!village.bound)ctx.globalAlpha*=.36;
  if(kind==='settlement')area(a,'#d1d7bf',village?null:'#7e9078',ground);
  else area(a,'#c4ccb2',village?null:'#a2ad92',ground);
  if(village)ctx.restore();
 }
 for(const mask of groundStyles?.regions.get('ground.fill')??[]){
  const shape=regionShapes.get(mask.id);
  if(!shape)continue;
  if(offscreenArea(shape.area))continue;
  area(shape.area,'#c4ccb2','#a2ad92');
  clipped(shape.area,()=>nwDrawPaletteMaterial(ctx,mask.style,0,0,width,height,worldOrigin,camera.zoom));
 }
 checkInput?.();
 if(coverAmount&&terrainMode==='relief')countryPaint(ctx,plan,camera,width,height,coverAmount,terrainOnly||motionSpan,detailSpan,timer,!backgroundTile&&!terrainOnly&&!motionSpan);
 checkInput?.();
 const terracePatterns=new Map();
 function terracePaint(style){
  if(!terracePatterns.has(style)){
   const pattern=ctx.createPattern(terraceTile(style,ctx.canvas.ownerDocument),'repeat');
   const scale=camera.zoom*.76;
   if(pattern)pattern.setTransform({a:scale,b:0,c:0,d:scale,e:worldOrigin.x,f:worldOrigin.y});
   terracePatterns.set(style,pattern);
  }
  return terracePatterns.get(style)||'#c79d63';
 }
 slopeSettings.clear();
 for(const a of terraces)if(a.slopePercent<100)slopeSettings.set(a.id,a.slopePercent);
 // The editable rim stays on its exact map coordinates. Project the face
 // toward the lower surface, outside a rise and inside a cut.
 function terraceCuts(roads,xy,z,offscreen){
 const segments=[],mouths=[];
 for(const road of roads){
  const radius=road.width*z/2;
  if(offscreen(road.points,road.width+60/z))continue;
  const path=road.points.map(xy);
  for(let i=1;i<path.length;i++){
   const a=path[i-1],b=path[i],u=b.x-a.x,v=b.y-a.y,len=Math.hypot(u,v);
   if(len>1e-6)segments.push({a,b,u,v,len,radius,path});
  }
 }
 function wall(points,dx,dy,left,top,right,bottom){
  const hits=[],depth=Math.hypot(dx,dy);
  for(const s of segments){
   const {a,b,u,v}=s;
   if(Math.max(a.x,b.x)<left||Math.min(a.x,b.x)>right||Math.max(a.y,b.y)<top||Math.min(a.y,b.y)>bottom)continue;
   let p=points.at(-1);
   for(const q of points){
    const ex=q.x-p.x,ey=q.y-p.y,det=u*ey-v*ex;
    const x=p.x-a.x,y=p.y-a.y;
    p=q;
    if(Math.abs(det)<1e-8)continue;
    const t=(x*ey-y*ex)/det,k=(x*v-y*u)/det;
    if(t<0||t>1||k<0||k>1)continue;
    const cx=a.x+t*u,cy=a.y+t*v;
    if(hits.some(h=>h.path===s.path&&Math.hypot(h.cx-cx,h.cy-cy)<.25))continue;
    const flare=Math.max(1,s.radius*.42,depth*.72);
    const hit={...s,cx,cy,flare,reach:s.radius+flare+depth};
    hits.push(hit);mouths.push(hit);
   }
  }
  if(!hits.length)return null;
  // Lower the face smoothly on either bank. Include the toe's sideways
  // projection so the downhill edge cannot jut back onto the pavement.
  function project(x,y,near){
   let scale=1;
   for(const h of near){
    const {a,u,v,len,radius,flare}=h;
    const t=Math.max(0,Math.min(1,((x-a.x)*u+(y-a.y)*v)/(len*len)));
    const rx=x-a.x-t*u,ry=y-a.y-t*v,d=Math.hypot(rx,ry);
    const drift=Math.max(0,-(rx*dx+ry*dy)/Math.max(d,.001));
    const f=Math.max(0,Math.min(1,(d-radius*1.06)/(flare+drift*1.5)));
    scale=Math.min(scale,f*f*(3-2*f));
   }
   return {x:x+scale*dx,y:y+scale*dy};
  }
  return points.map((p,i)=>{
   const q=points[(i+1)%points.length],vx=q.x-p.x,vy=q.y-p.y,len=Math.hypot(vx,vy);
   const steps=[0,1],near=[];
   if(len)for(const h of hits){
    const r=h.reach+depth;
    if(Math.max(p.x,q.x)<Math.min(h.a.x,h.b.x)-r||Math.min(p.x,q.x)>Math.max(h.a.x,h.b.x)+r||
       Math.max(p.y,q.y)<Math.min(h.a.y,h.b.y)-r||Math.min(p.y,q.y)>Math.max(h.a.y,h.b.y)+r)continue;
    near.push(h);
    // Sample only the part of this edge inside the expanded road strip.
    const slope=(vx*h.v-vy*h.u)/h.len,offset=((p.x-h.a.x)*h.v-(p.y-h.a.y)*h.u)/h.len;
    const mid=slope?-offset/slope:0,span=slope?r/Math.abs(slope):1;
    const lo=slope?Math.max(0,mid-span):0,hi=slope?Math.min(1,mid+span):1;
    if(hi<=lo)continue;
    const n=Math.min(96,Math.ceil((hi-lo)*len/1.6));
    for(let j=0;j<=n;j++)steps.push(lo+(hi-lo)*j/n);
   }
   return steps.sort((a,b)=>a-b).map(t=>project(p.x+t*vx,p.y+t*vy,near));
  });
 }
 function shoulders(ctx){
  if(!mouths.length||!ctx.createRadialGradient)return;
  ctx.save();ctx.lineCap=ctx.lineJoin='round';
  for(const {path,cx,cy,radius,reach} of mouths){
   const extent=reach+radius*2+4;
   if(cx<-extent||cy<-extent||cx>width+extent||cy>height+extent)continue;
   ctx.beginPath();ctx.moveTo(path[0].x,path[0].y);
   for(let i=1;i<path.length;i++)ctx.lineTo(path[i].x,path[i].y);
   for(const [factor,color] of [[1.29,'104,61,33,.27'],[1.20,'186,135,83,.75'],[1.10,'224,184,134,.6']]){
    const g=ctx.createRadialGradient(cx,cy,radius,cx,cy,reach+radius*.55);
    g.addColorStop(0,'rgba('+color+')');g.addColorStop(1,'rgba('+color.split(',').slice(0,3).join(',')+',0)');
    ctx.lineWidth=2*radius*factor;ctx.strokeStyle=g;ctx.stroke();
   }
  }
  ctx.restore();
 }
 return {wall,shoulders};
}
 const cuts=terrainMode==='relief'&&terraces.length?terraceCuts(roads,xy,camera.zoom,offscreen):null;

 const demoSurface=terraces.some(a=>a.id.startsWith(rel10dPrefix));
 for(const a of terraces){
  checkInput?.();
  const outer=a.polygons[0].outer;
  const gold=terrainMode==='relief'&&a.riseMm>0;
  const profile=demoSurface||gold?null:worldShoulder(a);
  if(offscreen(outer,Math.max(52/camera.zoom,profile?.width??0)))continue;
  const down=a.riseMm<0,stroke=down?cutStroke:gold?'#92512b':'#765237',points=outer.map(xy);
  let left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity,winding=0;
  for(const [i,p] of points.entries()){
   const q=points[(i+1)%points.length];
   left=Math.min(left,p.x);right=Math.max(right,p.x);top=Math.min(top,p.y);bottom=Math.max(bottom,p.y);
   winding+=p.x*q.y-p.y*q.x;
  }
  const metres=Math.abs(a.riseMm)/1000;
  const wall=gold?1:wallShare(a.id),drop=(gold?goldDepth(a.slopePercent):wall)*Math.min(34,Math.min(right-left,bottom-top)*.24,2+3*Math.sqrt(metres*camera.zoom));
  const dx=.38*drop,dy=drop;
  cliffDepths.set(a.id,drop);
  ctx.save();ctx.lineJoin='round';
  if(terrainMode==='relief'){
  const opacity=profile?.amount? .55+.45*wall : .18+.82*wall;
  const ambient=ctx.globalAlpha;
  const high=Math.tanh(a.heightMm/70000);
  const root=gold&&mountainContext?mountainRoot(mountainContext.es,a.id):null;
  const finish=root&&mountainDraft?.root===root?mountainDraft.value:mountainContext?.objects.get(root)?.mountain??defaultMountain;
  const surface=gold?terraceBase[finish.texture]:ctx.createLinearGradient(left,top,right,bottom);
  // Lowered ground is still land. Deepen the olive wash on nested
  // shelves, including cuts in a mountain above sea level.
  if(down){
   const shade=Math.min(22,(a.depth??0)*3+8*Math.tanh(metres/30));
   surface.addColorStop(0,'hsl(61, 32%, '+(69-shade)+'%)');
   surface.addColorStop(1,'hsl(77, 25%, '+(56-shade)+'%)');
  }else if(!gold){
   surface.addColorStop(0,'hsl(43, 49%, '+(73+high*16)+'%)');
   surface.addColorStop(1,'hsl(36, 40%, '+(53+high*17)+'%)');
  }
  if(profile)paintShoulder(ctx,outer,ring,surface,profile,camera.zoom,width,height,opacity*(1-wall));
  ctx.globalAlpha=ambient*opacity;
  ctx.beginPath();ring(outer);ctx.fillStyle=surface;ctx.fill();
  if(down&&coverAmount){
   ctx.save();ctx.globalAlpha*=.78*coverAmount/100;
   ctx.fillStyle=terracePaint('valley');ctx.fill();ctx.restore();
  }
  if(gold&&finish.weathering){
   ctx.save();ctx.globalAlpha*=finish.weathering/100;
   ctx.fillStyle=terracePaint(finish.texture);ctx.fill();ctx.restore();
  }
  if(gold&&coverAmount)highlandGrass(ctx,highlandBands(plan,entities).get(a.id),finish,worldOrigin,camera.zoom,coverAmount);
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
  if(wall>0){ctx.globalAlpha*=wall;
  // Soft contact shadow beneath the foot of the cliff.

  const toes=gold&&cuts?.wall(points,dx,dy,left,top,right,bottom);
  // The face can project one drop below its rim. Include the round
  // stroke, offset and a generous blur halo before limiting shadow work.
  const halo=Math.ceil(4*drop+12);
  const rimVisible=points.some((p,i)=>{
   const q=points[(i+1)%points.length];
   return Math.max(p.x,q.x)>=-halo&&Math.min(p.x,q.x)<=width+halo&&
    Math.max(p.y,q.y)>=-halo&&Math.min(p.y,q.y)<=height+halo;
  });
  if(rimVisible&&!nwCliffStamp(ctx,a.id,points,toes,dx,drop,camera.zoom,left,top,right,bottom,halo)){
  ctx.save();ctx.beginPath();
  const sx=Math.floor(left)-halo,sy=Math.floor(top)-halo;
  const ex=Math.ceil(right)+halo,ey=Math.ceil(bottom)+halo;
  if(sx>0||sy>0||ex<width||ey<height){
   ctx.rect(sx,sy,ex-sx,ey-sy);ctx.clip();ctx.beginPath();
  }
  if(toes){
   ctx.moveTo(toes[0][0].x,toes[0][0].y);
   for(const edge of toes)for(const pt of edge)ctx.lineTo(pt.x,pt.y);
   ctx.closePath();
  }else{ctx.translate(dx,dy);ring(outer)}
  ctx.strokeStyle='rgba(37,28,24,.24)';ctx.lineWidth=drop*.42;
  ctx.shadowColor='rgba(29,24,19,.6)';ctx.shadowBlur=drop*.44;
  ctx.shadowOffsetX=dx*.28;ctx.shadowOffsetY=dy*.22;ctx.stroke();ctx.restore();
  }
  for(const [i,p] of points.entries()){
   const q=points[(i+1)%points.length],vx=q.x-p.x,vy=q.y-p.y;
   const side=Math.sign(winding)*(down?-1:1);
   if(side*(vy*dx-vx*dy)<=0)continue;
   // Projected toes stay within one drop of the rim. Keep the continuous
   // shadow path above intact, including road cutouts at the viewport edge.
   const pad=drop+4;
   if(Math.max(p.x,q.x)<-pad||Math.min(p.x,q.x)>width+pad||
      Math.max(p.y,q.y)<-pad||Math.min(p.y,q.y)>height+pad)continue;
   const light=side*(vx-.68*vy)/Math.hypot(vx,vy);
   const shade=gold?39+light*6:down?36+light*8:31+light*11;
   const color=t=>'hsl('+(down?'29, 38%, ':'23, 52%, ')+(shade+t)+'%)';
   // Interpolate along the projected wall, keeping strata parallel to the rim.
   const normal=(vy*dx-vx*dy)/(vx*vx+vy*vy);
   const face=gold?ctx.createLinearGradient(p.x,p.y,p.x+vy*normal,p.y-vx*normal):ctx.createLinearGradient(0,top,0,bottom);
   if(gold){
    face.addColorStop(0,color(12));face.addColorStop(.16,color(5));
    face.addColorStop(.52,color(1));face.addColorStop(.53,color(-6));
    face.addColorStop(.64,color(-3));face.addColorStop(1,color(-13));
   }else{face.addColorStop(0,color(3));face.addColorStop(1,color(-4))}
   ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(q.x,q.y);

   const toe=toes&&toes[i];
   if(toe)for(let j=toe.length-1;j>=0;j--)ctx.lineTo(toe[j].x,toe[j].y);
   else{ctx.lineTo(q.x+dx,q.y+dy);ctx.lineTo(p.x+dx,p.y+dy)}
   ctx.closePath();
   ctx.fillStyle=face;ctx.fill();ctx.lineWidth=.8;ctx.strokeStyle=color(-5);ctx.stroke();
   if(gold){

    ctx.beginPath();
    if(toe){ctx.moveTo(toe[0].x,toe[0].y);for(const pt of toe)ctx.lineTo(pt.x,pt.y)}
    else{ctx.moveTo(p.x+dx,p.y+dy);ctx.lineTo(q.x+dx,q.y+dy)}
    ctx.lineWidth=1;ctx.strokeStyle='#512813';ctx.stroke();
    continue;
   }
   for(const t of [.18,.52,.87]){
    ctx.beginPath();ctx.moveTo(p.x+dx*t,p.y+dy*t);ctx.lineTo(q.x+dx*t,q.y+dy*t);
    ctx.lineWidth=t===.18?1.5:1;ctx.strokeStyle=t===.52?'rgba(26,17,14,.24)':'rgba(255,229,179,.27)';ctx.stroke();
   }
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
  ctx.beginPath();ring(outer);ctx.globalAlpha*=wall;ctx.lineWidth=terrainMode==='relief'?1.45:2;ctx.strokeStyle=stroke;ctx.stroke();
  ctx.restore();
  if(!a.id.startsWith(rel10dPrefix)&&(!a.generatedTerrain||terrainMode==='elevation'||selected.has(a.id)))terraceLabels.push({anchor:points[0],stroke,label:(a.heightMm/1000)+' m · '+(down?'↓':'↑')+metres+' m'});
 }
 cuts?.shoulders(ctx);
 if(!terraceLabels.length)bankBase?.capture?.(ctx,cliffDepths);
 }
 checkInput?.();
 rel10dField=rel10dSurface(terraces,draftSurface,timer,terrainMode==='relief');
 if(rel10dField){
  riverContours=rel10dDraw(rel10dField,ctx,xy,camera,width,height,plan,terrainMode==='relief',insetX,insetY,overlay,contours);
  prepareDrape();
 }
 paintTags(terraceLabels);
 checkInput?.();
 if(coverAmount&&terrainMode==='relief'){
  timer?.step(span,'wildlife');
  r20Paint(ctx,plan,{camera,width,height,backgroundTile},village,woods,coverAmount,cliffDepths,timer);
  timer?.step(span,'terrain');
 }
 for(const a of plan.areas)if(a.kind==='parcel'){
  if(village&&!village.land.lots.get(a.id)?.custom)continue;
  const tile=ground?.parcelFill?.(ctx,a);
  area(a,tile||'#dbe0ca','#9ca88d',tile?null:ground);
 }
 checkInput?.();
 timer?.step(span,'settlement-ground');
 if(village)r19Paint(ctx,village.land,{camera,width,height},village.items,coverAmount);
 checkInput?.();
 if(groundStyles?.paint.length)nwDrawPaintLayers(ctx,groundStyles.paint,xy,worldOrigin,camera.zoom,width,height,woods,coverAmount);
 if(village)r19Entries(ctx,village.land,{camera,width,height},coverAmount,carrierStyled);
 }
 if(!terrainFrame)timer?.count('terrainRebuilt');
 if(terrainOnly)return cliffDepths;
 timer?.step(span,'water');
 if(measureTerrain&&!nwTerrainSamples.has(ctx))
  nwTerrainSamples.set(ctx,{plan,zoom:camera.zoom,ms:performance.now()-terrainStart});
 function traceWater(target,bodies){
  target.beginPath();
  for(const body of bodies)for(const polygon of body.polygons)for(const ring of [polygon.outer,...polygon.holes]){
   const first=xy(ring[0]);target.moveTo(first.x,first.y);
   for(const point of ring.slice(1)){const p=xy(point);target.lineTo(p.x,p.y);}
   target.closePath();
  }
 }
 // The shadow clip is needed even when the water pixels were reused.
 let waterBodies;
 if(!terrainFrame?.includesWater){
 waterBodies=plan.areas.filter(area=>area.kind==='waterBody');
 checkInput?.();
 if(coverAmount&&terrainMode==='relief'&&carriers?.verges)carriers.verges(ctx,coverAmount);
 // The receiving lake covers the squared-off end of a cascading channel.
 if(waterBodies.some(a=>a.falls?.length))waterBodies.sort((a,b)=>Number(!!b.falls)-Number(!!a.falls));
 // Explicit Palette water materials/shorelines keep their existing complete compositor.
 const customWater=styles&&[...styles.city.keys(),...styles.regions.keys(),...[...styles.objects.values()].flatMap(map=>[...map.keys()])].some(slot=>slot.startsWith('water.'));
 // Only a Palette fill can read the pre-water snapshot. Procedural water
 // and the neutral fallback never restore the ground under an opacity mask.
 const waterGround=customWater&&waterBodies.length?nwWaterGroundBuffer(ctx):null;
 checkInput?.();
 let detailedWater=false;if(water&&!customWater){ctx.save();try{detailedWater=water(ctx,waterBodies,terrainMode==='relief'&&terraces.length?cliffDepths:null,terraces)===true;}finally{ctx.restore();}}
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
 // Carry the actual terrain isolines over the banks and channel, beneath
 // the whitewater, bridge decks and roads. Cached bases include this pass.
 riverContours?.();
 // Keep the crest on the exact rim. Each sheet follows the downhill normal
 // of its own rim segment, including the reversed normal of a depression.
 function drawCascade(ctx,lip,fall,depth,zoom){
 const a=lip[0],b=lip.at(-1),w=Math.hypot(b.x-a.x,b.y-a.y);
 if(w<.7||depth<=0)return;
 const u=(b.x-a.x)/w,v=(b.y-a.y)/w,sign=Math.sign(fall.riseMm);
 const exposed=sign*(u-.38*v)*depth;
 const front=Math.min(1,Math.max(0,exposed/Math.max(1,depth*.5)));
 const h=Math.max(exposed,Math.min(w*.18,depth*.43,12),.8);
 const shear=sign*fall.shear*(1-.75*front);
 const rim=lip.map(p=>({x:(p.x-a.x)*u+(p.y-a.y)*v,y:sign*((p.y-a.y)*u-(p.x-a.x)*v)}));
 const pad=Math.min(100,h*(1.6+Math.abs(shear))+4);
 function extend(p,q,t){
  const slope=(q.y-p.y)/Math.max(.001,Math.abs(q.x-p.x));
  return {x:p.x+t,y:p.y-Math.max(-1,Math.min(1,slope))*Math.abs(t)};
 }
 rim.unshift(extend(rim[0],rim[1],-pad));
 rim.push(extend(rim.at(-1),rim.at(-2),pad));
 ctx.save();
 ctx.transform(u,v,-v*sign,u*sign,a.x,a.y);
 ctx.lineCap=ctx.lineJoin='round';
 // Keep texture positions stable while panning or zooming.
 let seed=13;
 for(const c of fall.bandId)seed=(Math.imul(seed,31)+c.charCodeAt(0))>>>0;
 const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const baseSeed=seed;
 const alpha=ctx.globalAlpha;
 const size=Math.min(1,w/16);
 const froth=Math.min(4.4,Math.max(.6,h*.21))*size;
 for(let i=1;i<rim.length;i++){
  const p=rim[i-1],q=rim[i],x=q.x-p.x,y=q.y-p.y,span=Math.hypot(x,y);
  if(span<.01)continue;
  const normal=(x-y*shear)*h/(span*span);
  if(normal<=0)continue;
  const sheet=ctx.createLinearGradient(p.x+y*normal*.28,p.y-x*normal*.28,p.x-y*normal*1.55,p.y+x*normal*1.55);
  for(const [t,color] of [[0,'20,80,91,0'],[.1,'21,92,102,.34'],[.16,'221,251,233,.82'],[.27,'127,220,215,.72'],[.55,'18,95,119,.8'],[.65,'25,84,103,.86'],[.72,'169,235,221,.75'],[.81,'191,239,220,.48'],[1,'96,190,188,0']])
   sheet.addColorStop(t,'rgba('+color+')');
  ctx.globalAlpha=alpha*(.49+.51*front);
  ctx.fillStyle=sheet;ctx.beginPath();
  for(const [r,k] of [[p,-.28],[q,-.28],[q,1.55],[p,1.55]])ctx.lineTo(r.x+shear*h*k,r.y+h*k);
  ctx.closePath();ctx.fill();
  if(w<5)continue;
  seed=(Math.imul(i,2654435761)^baseSeed)>>>0;
  const count=Math.min(120,Math.ceil(span/Math.max(2.8,zoom*.16)));
  for(let j=0;j<count;j++){
   const t=(j+rand())/count,s=p.x+t*x,r=p.y+t*y;
   const noise=rand(),width=.45+rand()*froth*.68;
   if(front>.1&&h>3){
    ctx.globalAlpha=alpha*front*(.15+.35*noise);
    ctx.strokeStyle='#dcfffa';ctx.lineWidth=width;
    ctx.beginPath();ctx.moveTo(s,r);
    const d=h*(.24+rand()*.75);
    ctx.quadraticCurveTo(s+shear*d*.34+(rand()-.5)*froth,r+d*.4,s+shear*d,r+d);ctx.stroke();
   }
   const foot=h+froth*(noise-.38);
   ctx.globalAlpha=alpha*(.42+.43*rand())*(.64+front*.36);
   ctx.strokeStyle='#e4fbef';
   const fx=s+shear*foot,fy=r+foot,breadth=froth*(.48+rand()*.93);
   ctx.lineWidth=.3+froth*(.19+rand()*.47);
   ctx.beginPath();ctx.moveTo(fx-breadth,fy+noise*froth);
   ctx.quadraticCurveTo(fx,fy-froth*(.5+rand()),fx+breadth,fy+froth*rand());ctx.stroke();
   ctx.strokeStyle='#edfff6';ctx.lineWidth=.5+froth*.22;
   ctx.beginPath();ctx.moveTo(s,r);ctx.lineTo(s+width*1.4,r+y/span*width*1.4);ctx.stroke();
   if(noise>.52){
    const tail=foot+froth*(1.2+rand()*1.8),k=s+shear*tail;
    ctx.globalAlpha*=.68;ctx.lineWidth=Math.max(.6,width*.55);
    ctx.beginPath();ctx.moveTo(k-width,r+tail);ctx.quadraticCurveTo(k,r+tail+width*.7,k+width,r+tail);ctx.stroke();
   }
  }
 }
 ctx.restore();
}
 for(const body of waterBodies)if(body.falls?.length){
  clipped(body,()=>{
   for(const fall of body.falls){
    const lip=fall.lip.map(xy),sign=Math.sign(fall.riseMm);
    if(!cliffDepths.has(fall.bandId)||offscreen(fall.lip,120/camera.zoom))continue;
    if(terrainMode==='relief'){
     drawCascade(ctx,lip,fall,cliffDepths.get(fall.bandId),camera.zoom);
     continue;
    }
    const drop=4;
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
     ctx.restore();
    }
    ctx.restore();
   }
  });
 }
 }
 if(captureBase)captureBase(ctx.canvas,cliffDepths);
 checkInput?.();
 timer?.step(span,'buildings');
 if(architecture){ctx.save();try{architecture(ctx,buildings,'shadows');}finally{ctx.restore();}}
 // Retaining masonry sits beneath the normal carrier, with open ends at
 // the landings. Keep its visual footprint independent of hit testing.
 // Measure from the low landing along the polyline. A switchback can double
 // back almost to its origin, so screen position is a poor height proxy.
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

  if(relief){climbs.set(r.id,{frames,length});return}
  const profile=[{...xy(points[0]),t:0}];
  for(const {a,b,distance,length:run} of frames){
   // Include both transitions even on a perfectly straight incline.
   for(const t of [.12,.46,.82,.94]){
    const d=t*length-distance;
    if(d>0&&d<run)profile.push({...xy({x:a.x+(b.x-a.x)*d/run,y:a.y+(b.y-a.y)*d/run}),t});
   }
   profile.push({...xy(b),t:(distance+run)/length});
  }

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
  const strength=.47*Math.min(1,r.grade/16);
  const landing=Math.min(.28,r.width/climb.length);
  const stops=bankLighting?[[0,0],[landing,0],[.34,-.12],[.5,0],[.66,.15],[1-landing,0],[1,0]]:
   [[0,0],[.12,-.29],[.46,-.04],[.82,.32],[.94,.19],[1,0]];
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
  if(r.footpath||r.incline==='footRamp')paletteLine(r,'path.surface','#a89a80');
  else paletteLine(r,'road.surface','#f8f4e9');
  if(r.incline&&climbs.has(r.id))rampLight(r,climbs.get(r.id));
  else if(rel10dField&&terrainMode==='relief'&&!offscreen(r.points,r.width/2))
   for(const seg of rel10dField.drape.records.get(r.id)?.segments??[])shadeRoad(ctx,seg,xy,camera.zoom);
 }
 function bridgeJoins(ctx,decks,xy,z,paintWater){
 const ends=new Map(),keys=new Set(),groups=new Map();
 const carriersByDeck=new Map();
 if(decks.length){
  const byRoad=new Map(roads.map(r=>[r.id,r]));
  for(const e of entities)if(e.kind==='bridgeSpan')
   carriersByDeck.set(e.id,e.geometry.intervals.map(i=>byRoad.get(i.carrierId)).filter(Boolean));
 }
 const key=p=>p.x+','+p.y;
 for(const deck of decks){
  if(!groups.has(deck.id))groups.set(deck.id,new Map());
  const counts=groups.get(deck.id);
  for(const p of [deck.points[0],deck.points.at(-1)])counts.set(key(p),(counts.get(key(p))??0)+1);
 }
 if(decks.length){
  ctx.save();paintWater();ctx.clip('nonzero');
  ctx.lineJoin='round';ctx.lineCap='butt';
  for(const deck of decks){
   const w=z*deck.width,h=deck.levels;
   const d=Math.min(w*.19,z*.65,12)+(h&&terraces.length?Math.min(18,1.6*Math.sqrt(z*Math.max(0,h.first-h.bankA,h.last-h.bankB))):0);
   if(w<2)continue;
   ctx.beginPath();
   for(const point of deck.points){const p=xy(point);ctx.lineTo(p.x+d*.46,p.y+d)}
   ctx.lineWidth=w+d*.55;ctx.strokeStyle='rgba(21,58,54,.17)';ctx.stroke();
   ctx.lineWidth=w;ctx.strokeStyle='rgba(19,49,46,.29)';ctx.stroke();
  }
  ctx.restore();
 }
 for(const deck of decks){
  const points=deck.points.filter((p,i,ps)=>!i||key(p)!==key(ps[i-1]));
  if(points.length<2)continue;
  const w=z*deck.width;
  const finish=deck.appearance??'wood';
  const colors={wood:['#634831','#af8960','#e3bf8a'],stone:['#665845','#ab9779','#e0cba2'],iron:['#344750','#667a7a','#abbcb3']}[finish];
  const open=[];
  for(const i of [0,points.length-1]){
   if(groups.get(deck.id).get(key(points[i]))!==1)continue;
   keys.add(key(points[i]));
   for(const road of carriersByDeck.get(deck.id)??[]){
    for(const q of [road.points[0],road.points.at(-1)]){
     if(Math.hypot(q.x-points[i].x,q.y-points[i].y)<=road.width*.5+.1)keys.add(key(q));
    }
   }
   const p=xy(points[i]),q=xy(points[i?i-1:1]);
   const angle=Math.atan2(q.y-p.y,q.x-p.x);
   open.push({p,angle});
   if(w<4)continue;
   ctx.save();ctx.translate(p.x,p.y);ctx.rotate(angle);
   const unit=Math.min(z,w*.28);
   ctx.scale(unit,unit);
   for(const side of [-1,1]){
    ctx.save();ctx.scale(1,side);ctx.translate(0,w/(2*unit));
    // Short, splayed wing walls follow the approach on either side.
    ctx.beginPath();ctx.moveTo(-1.62,-.16);ctx.lineTo(-1,.4);ctx.lineTo(.54,.36);ctx.lineTo(1.23,-.09);ctx.closePath();ctx.fillStyle="rgba(114,78,46,.25)";ctx.fill();
    function wing(offset,color){
     ctx.beginPath();ctx.moveTo(-1.02,-.06+offset);ctx.lineTo(-.98,.29+offset);
     ctx.lineTo(.51,.24+offset);ctx.lineTo(.56,-.1+offset);ctx.lineTo(-.2,-.16+offset);
     ctx.closePath();ctx.fillStyle=color;ctx.fill();
    }
    wing(.11,'rgba(61,43,27,.28)');wing(0,colors[0]);
    ctx.beginPath();ctx.moveTo(-.9,.015);ctx.lineTo(-.9,.22);ctx.lineTo(.43,.175);
    ctx.lineTo(.44,-.06);ctx.lineTo(-.15,-.1);ctx.closePath();ctx.fillStyle=colors[1];ctx.fill();
    ctx.beginPath();ctx.moveTo(-.9,.20);ctx.lineTo(.43,.155);ctx.strokeStyle=colors[2];ctx.lineWidth=.045;ctx.stroke();
    ctx.restore();
   }
   ctx.restore();
  }
  ends.set(deck,{points,open,colors,w});
 }
 return {
  meets:p=>keys.has(key(p)),
  prepare(deck,r){
   const join=ends.get(deck);
   if(!join)return;
   r.points=join.points;
   r.flatEnds=join.open.map(({p})=>p);
  },
  finish(deck){
   const join=ends.get(deck);
   if(!join||join.w<4)return;
   const {open,colors,w}=join;
   const t=Math.min(w*.075,z*.22);
   for(const {p,angle} of open){
    ctx.save();ctx.translate(p.x,p.y);ctx.rotate(angle);
    ctx.fillStyle=colors[0];ctx.fillRect(-t*.28,-w/2,t,w);
    ctx.fillStyle=colors[2];ctx.fillRect(t*.32,-w*.45,t*.32,w*.9);ctx.restore();
   }
  }
 };
}
 function drawRaisedBridge(ctx,deck,road,xy,z){
 const h=deck.levels;
 if(!road||!h||z*deck.width<3)return;
 const wood=deck.appearance==='wood',iron=deck.appearance==='iron';
 const capA=Math.max(0,h.first-h.bankA),capB=Math.max(0,h.last-h.bankB);
 const depth=v=>Math.min(34,3*Math.sqrt(z*Math.max(0,v)));
 const low=h.reverse?capB:capA,high=h.reverse?capA:capB;
 const bridgeStart=h.runA,bridgeEnd=h.runA+h.run;
 const shape=(ps,fill,stroke)=>{
  ctx.beginPath();for(const p of ps)ctx.lineTo(p.x,p.y);ctx.closePath();
  ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=.8;ctx.stroke()}
 };
 ctx.save();ctx.lineJoin='round';
 const fascia=iron?'#374950':wood?'#67412a':'#695c4d';
 const faces=nwRoadTextureFrames(road.points);
 for(const f of faces){
  const p=xy(f.a),ux=Math.cos(f.angle),uy=-Math.sin(f.angle);
  const side=ux-.38*uy>=0?1:-1,nx=-uy*side,ny=ux*side;
  const pt=(s,t=0,k=0)=>({x:p.x+ux*z*(s-f.distance)+nx*t+.38*k,y:p.y+uy*z*(s-f.distance)+ny*t+k});
  const offset=(p,k)=>({x:p.x+.38*k,y:p.y+k});
  const cuts=[f.distance,...[bridgeStart,bridgeEnd].filter(s=>s>f.distance&&s<f.distance+f.length),f.distance+f.length];
  for(let i=1;i<cuts.length;i++){
   const a=cuts[i-1],b=cuts[i],mid=(a+b)/2;
   if((b-a)*z<.05)continue;
   const span=mid>bridgeStart&&mid<bridgeEnd;
   const half=(span?deck.width:road.width)*z*.5;
   function drop(s){
    if(span){
     const t=(s-bridgeStart)/h.run;
     return Math.max(Math.min(5,z*.32),depth(low)*(1-t)+depth(high)*t);
    }
    if(mid<=bridgeStart)return depth(low)*s/bridgeStart;
    return depth(high)*(1-(s-bridgeEnd)/h.runB);
   }
   const da=Math.max(0,drop(a)),db=Math.max(0,drop(b));
   if(Math.max(da,db)<.5)continue;
   const A=pt(a,half-.5),B=pt(b,half-.5);
   const face=(fa,fb,ta,tb,color,edge)=>shape([offset(A,fa),offset(B,fb),offset(B,tb),offset(A,ta)],color,edge);
   face(0,0,da+1.4,db+1.4,'rgba(44,31,20,.17)');
   if(!span){
    face(0,0,da,db,'#83644b','#60452f');
    face(0,0,da*.65,db*.65,'#997658');
    face(0,0,da*.28,db*.28,'#b29069');
    face(0,0,Math.min(da,2),Math.min(db,2),'#6a5038');
    continue;
   }
   // Space the supports in metres so their positions survive zoom changes.
   const n=Math.min(96,Math.max(2,Math.ceil(h.run/5)));
   for(let k=0;k<=n;k++){
    const s=bridgeStart+h.run*k/n;
    if(s<a||s>b||drop(s)<3)continue;
    const d=drop(s),r=Math.min(h.run/n*.22,(k===0||k===n) ? .61 : .41);
    const pillar=(r0,r1,t0,t1,color,edge)=>shape([pt(s-r0,half-1,t0),pt(s+r0,half-1,t0),pt(s+r1,half-1,t1),pt(s-r1,half-1,t1)],color,edge);
    pillar(r,r*1.2,0,d,'#937658','#554333');
    pillar(r*.78,r*.97,0,d*.84,'#b19a78');
    pillar(r*1.28,r*1.3,d*.83,d,'#72583f','#5c4f40');
    pillar(r*1.3,r*1.2,0,d*.23,'#54412f');
   }
   const lip=Math.min(7,Math.max(1,z*.39));
   face(0,0,Math.min(da,lip),Math.min(db,lip),fascia,'#473729');
   face(0,0,Math.min(da,lip*.3),Math.min(db,lip*.3),iron?'#71868b':wood?'#ae7b47':'#b7a381');
  }
 }
 ctx.restore();
}
 checkInput?.();
 timer?.step(span,'roads');
 const joins=carriers&&terrainMode==='relief'?bridgeJoins(ctx,plan.paths.filter(d=>d.kind==='bridgeSpan'&&!carrierStyled(d,'bridge')),xy,camera.zoom,()=>traceWater(ctx,waterBodies??plan.areas.filter(a=>a.kind==='waterBody'))):null;
 if(joins&&terraces.length){
  const elevated=plan.paths.filter(d=>d.levels&&!offscreen(d.points,d.width+40/camera.zoom));
  if(elevated.length){
   const byRoad=new Map(roads.map(road=>[road.id,road]));
   for(const deck of elevated)drawRaisedBridge(ctx,deck,byRoad.get(deck.levels.roadId),xy,camera.zoom);
  }
 }
 // Draw after the reusable terrain and before every road, deck and junction.
 if(bankLighting)
  bankLight=carriers.banks(ctx,roads,terraces,xy,offscreen,carrierStyled);
 for(const r of roads)if(r.incline)rampWalls(r);
 for(const r of roads){checkInput?.();roadSurface(r);}
 for(const r of plan.paths)if(r.kind!=='bridgeSpan'){
  checkInput?.();
  if(village?.land.paths.has(r.id)&&!carrierStyled(r,'path'))continue;
  paletteLine(r,'path.surface','#a89a80');
 }
 const bridgeStations=new Map();
 for(const deck of plan.paths)if(deck.kind==='bridgeSpan'){
  const station=bridgeStations.get(deck.id)??0;
  const r={...deck,textureDistance:station};
  joins?.prepare(deck,r);
  bridgeStations.set(deck.id,station+nwRoadTextureFrames(deck.points).reduce((sum,frame)=>sum+frame.length,0));
  if(!carriers||carrierStyled(r,'bridge')||carriers(ctx,r,'bridge')!==true)bridgeDeck(r);
  styleSurface('bridge.'+(r.appearance??'wood')+'.deck',r.id,r.points,r.width/2,(style,replace)=>{
   if(replace)bridgeDeck(r);
   nwPaintRoadMaterial(ctx,r,style,xy,camera.zoom,line);
  });
  styleSurface('bridge.'+(r.appearance??'wood')+'.edge',r.id,r.points,r.width/2,style=>{
   nwPaintRoadEdge(ctx,r,style,xy,camera.zoom);
  });
  if(joins&&terraces.length&&deck.levels?.grade>.1&&!carrierStyled(deck,'bridge')){
   const h=deck.levels,weight=Math.min(1,h.grade/20);
   ctx.save();ctx.lineWidth=deck.width*camera.zoom*.84;ctx.lineCap='butt';
   for(const f of nwRoadTextureFrames(deck.points)){
    const a=xy(f.a),b=xy(f.b),gradient=ctx.createLinearGradient(a.x,a.y,b.x,b.y);
    for(const t of [0,.5,1]){
     const frac=(f.distance+f.length*t)/h.run;
     const tone=(frac-.5)*Math.sign(h.last-h.first)*weight;
     gradient.addColorStop(t,'rgba('+(tone>0?'255,233,171':'53,41,31')+','+Math.abs(tone)*.45+')');
    }
    ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.strokeStyle=gradient;ctx.stroke();
   }
   ctx.restore();
  }
  joins?.finish(deck);
 }
 for(const j of plan.junctions){
  checkInput?.();
  const p=xy(j.position);
  const radius=styles||carriers?Math.max(4.5,...(incident.get(j.id)??[]).map(road=>road.width*camera.zoom/2)):Math.max(4.5,Math.min(6,camera.zoom*.4));
  if(offscreen([j.position],(radius+2)/camera.zoom)){ctx.beginPath();ctx.fillStyle='#818e79';ctx.strokeStyle='#46574a';ctx.lineWidth=1;continue;}
  if(joins?.meets(j.position)&&(incident.get(j.id)?.length??0)<=2&&!pointStyle('junction.surface',j.id,j.position))continue;
  if(carriers?.force&&(incident.get(j.id)??[]).some(r=>carriers.force(r.id))&&carriers(ctx,j,'junction',incident.get(j.id))===true)continue;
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
 if(rel10dField&&terrainMode==='relief')for(const {p,tile} of rel10dField.drape.nodes){
  const a=xy(p);
  ctx.save();ctx.beginPath();ctx.arc(a.x,a.y,tile.width*camera.zoom/2,0,Math.PI*2);
  ctx.clip();shadeRoad(ctx,tile,xy,camera.zoom);ctx.restore();
 }
 checkInput?.();
 // Apply the light once across a continuous finish, including junction paint.
 bankLight?.();
 timer?.step(span,'decorations');
 if(scatter){ctx.save();try{scatter(ctx);}finally{ctx.restore();}}
 timer?.step(span,'buildings');
 // A tiny procedural roof can use the existing even-odd fill directly.
 // Keep holes, outlines, image precedence and overlay ordering unchanged.
 checkInput?.();
 const roof=architecture?((target,area)=>architecture(target,[area],'roof')):null;
 for(const a of buildings)if(!a.imagery){
  checkInput?.();
  const simple=architecture?.simpleFill?.(a);
  area(a,simple??(a.disconnected?'#e5af68':'#ad8b65'),a.disconnected?'#b85a21':'#765e45',simple?null:roof);
 }
 nwPaintImagery(ctx,plan,camera,width,height);
 // Snapshot before selection, warnings, motion and tool overlays.
 captureDraft?.(ctx);
 if(captureDraft?.unmarked)return;
 timer?.step(span,'overlays');
 // The compact editor adds a contrasting halo. Other views retain the single-stroke outline.
 function feedback(){
 cullOrdinary=false;
 function outline(ids,color,inner,weight){
  const paper='#fffef7d9';
  function border(){
   if(contrastOutlines){ctx.strokeStyle=paper;ctx.lineWidth=weight+2;ctx.stroke();}
   ctx.strokeStyle=color;ctx.lineWidth=weight;ctx.stroke();
  }
  if(contrastOutlines){ctx.save();ctx.lineJoin='round';}
  for(const a of plan.areas)if(ids.has(a.id)){ctx.beginPath();for(const p of a.polygons){ring(p.outer);for(const h of p.holes)ring(h);}border();}
  const selectedLines=[];
  for(const records of [roads,plan.paths])for(const l of records)if(ids.has(l.id)){
   selectedLines.push([records,l]);
   const width=contrastOutlines?Math.max(l.width,.5/camera.zoom):l.width;
   if(contrastOutlines)line({...l,width:width+2*(weight+1)/camera.zoom},paper);
   line({...l,width:width+2*(contrastOutlines?weight:weight-1)/camera.zoom},color);
  }
  for(const [records,l] of selectedLines){
   if(l.kind==='bridgeSpan')bridgeDeck(l);else if(l.incline||rel10dField&&records===roads)roadSurface(l);else if(styles)paletteLine(l,records===roads?'road.surface':'path.surface',inner);else line(l,inner);}
  for(const j of plan.junctions)if(ids.has(j.id)){const p=xy(j.position);ctx.beginPath();ctx.arc(p.x,p.y,8,0,2*Math.PI);border();}
  if(contrastOutlines)ctx.restore();
 }
 // One scan for the entire group; no per-selection full-scene search.
 if(!live&&hoverId&&!selected.has(hoverId))outline(new Set([hoverId]),'#c46b10','#f6e1af',2);
 if(selected.size)outline(selected,'#087b83','#cce9df',3);
 for(const r of roads)if(r.incline&&(terrainMode==='elevation'||selected.has(r.id)))rampArrows(r);

 }
 checkInput?.();
 feedback();
 function drawWarnings(){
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
 }
 drawWarnings();
 if(marquee){
  const x=Math.min(marquee.start.x,marquee.end.x),y=Math.min(marquee.start.y,marquee.end.y),w=Math.abs(marquee.end.x-marquee.start.x),h=Math.abs(marquee.end.y-marquee.start.y);
  ctx.save();ctx.fillStyle='rgba(8,123,131,.12)';ctx.fillRect(x,y,w,h);ctx.strokeStyle='#087b83';ctx.lineWidth=1.5;ctx.setLineDash([5,3]);ctx.strokeRect(x,y,w,h);ctx.restore();
 }
 // Draw only the intended, unvalidated motion over the accepted city.
 // Amber/blue is deliberately not a validity or authority verdict.
 if(live)drawMotion();
 function drawMotion(){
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
 }finally{if(span)timer.end(span)}
}
