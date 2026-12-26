// shore · water
import {
  NW_WATER_COLORS, NW_WATER_CONTEXTS, nwAppearanceRGB, nwGroundSeed, nwWaterPixel,
} from "mappo:native";
import {
  countryCoverage,
} from "../ground/coverage.js";
import {
  livingBanks,
} from "./survey.js";
import {
  livingShoreProfile,
} from "./profile.js";
import {
  paintCurrent, riverRuns, shoreProfile,
} from "../../elevation/render/water.js";
import {
  paintShore,
} from "./paint.js";

export function nwDrawWaterScene(ctx,bodies,view,worldId,depths=null,terraces=[]){
 if(!bodies.length)return false;
 const doc=ctx.canvas?.ownerDocument??(typeof OffscreenCanvas==='function'?{createElement:()=>new OffscreenCanvas(1,1)}:null);
 if(!doc?.createElement)return false;
 const coverage=view.groundDetail===false?0:countryCoverage/100;
 let cache=NW_WATER_CONTEXTS.get(ctx);if(!cache){cache={tiles:new Map(),edge:doc.createElement('canvas')};NW_WATER_CONTEXTS.set(ctx,cache);}
 const {camera,width,height}=view,xy=p=>({x:width/2+(p.x-camera.x)*camera.zoom,y:height/2-(p.y-camera.y)*camera.zoom}),seed=nwGroundSeed(worldId),origin=xy({x:0,y:0});
 function trace(target,rows){target.beginPath();for(const body of rows)for(const polygon of body.polygons)for(const ring of [polygon.outer,...polygon.holes]){const p=xy(ring[0]);target.moveTo(p.x,p.y);for(const v of ring.slice(1)){const q=xy(v);target.lineTo(q.x,q.y);}target.closePath();}}
 // Draw only cascading channels beneath their source and receiving pools.
 // Preserve ordinary water order, including unrelated flat rivers.
 const cascades=bodies.some(b=>b.falls?.length);
 const terrain=depths&&cascades&&camera.zoom>1.25?new Map(terraces.map(a=>[a.id,a])):null;
 for(const pass of cascades?['cascade','lake','river','ocean']:['lake','river','ocean']){
  const kind=pass==='cascade'?'river':pass;
  const kindRows=bodies.filter(b=>(b.waterKind??'lake')===kind&&(pass==='cascade')===!!b.falls?.length);if(!kindRows.length)continue;
 const groups=new Map();for(const body of kindRows){const options=view.waterOptions?.(kind,body.id)??{},k=JSON.stringify(options);if(!groups.has(k))groups.set(k,{rows:[],options});groups.get(k).rows.push(body);}
 for(const {rows,options} of groups.values()){
  const key=seed+':'+kind+':'+JSON.stringify(options);let entry=cache.tiles.get(key);
  if(entry){cache.tiles.delete(key);cache.tiles.set(key,entry);}else{
   const tile=doc.createElement('canvas');tile.width=tile.height=128;const target=tile.getContext('2d'),image=target.createImageData(128,128);
   for(let y=0;y<128;y++)for(let x=0;x<128;x++){const p=nwWaterPixel(seed,kind,x,y),base=NW_WATER_COLORS[kind],color=nwAppearanceRGB(options.color)??base;image.data.set(p.map((v,i)=>i===3?255:Math.max(0,Math.min(255,Math.round(color[i]+(v-base[i])*(options.variation??1))))),(y*128+x)*4);}
   target.putImageData(image,0,0);const pattern=ctx.createPattern(tile,'repeat');if(!pattern)return false;entry={tile,pattern};cache.tiles.set(key,entry);while(cache.tiles.size>8)cache.tiles.delete(cache.tiles.keys().next().value);
  }
  entry.pattern.setTransform({a:camera.zoom/2,b:0,c:0,d:-camera.zoom/2,e:origin.x,f:origin.y});
  ctx.save();trace(ctx,rows);ctx.clip('nonzero');ctx.fillStyle=entry.pattern;ctx.fillRect(0,0,width,height);ctx.restore();
  if(kind==='lake'&&coverage&&!options.color)for(const body of rows){
   const rings=livingBanks(body).filter(r=>r.wetland);
   if(rings.length){
    trace(ctx,[{polygons:rings.map(r=>r.poly)}]);
    ctx.fillStyle='rgba(99,149,118,'+(.61*coverage)+')';ctx.fill('nonzero');
   }
  }
  if(terrain&&pass==='cascade')for(const body of rows){
   const marks=riverRuns(body,terrain);
   if(!marks.length)continue;
   ctx.save();trace(ctx,[body]);ctx.clip('nonzero');
   paintCurrent(ctx,marks,xy,camera.zoom,width,height);ctx.restore();
  }
 }}
 const edge=cache.edge;
 if(edge.height>ctx.canvas.height)edge.height=ctx.canvas.height;
 if(edge.width!==ctx.canvas.width)edge.width=ctx.canvas.width;
 if(edge.height!==ctx.canvas.height)edge.height=ctx.canvas.height;
 const target=edge.getContext('2d');
 // Each body's shoreline excludes every other wet polygon. This retains islands
 // and concave boundaries while suppressing seams inside overlapping water.
 // The widest round bank stroke is 6 m, so allow 3 m on either side plus
 // raster coverage. Reject only a complete miss of the backing surface.
 // Keep every body in the fill and overlap masks, including islands.
 const transform=ctx.getTransform();
 function shorelineVisible(body){
  const {a,b,c,d,e,f}=transform;
  if(![a,d].every(Number.isFinite)||ctx.globalCompositeOperation!=='source-over'||b!==0||c!==0||e!==0||f!==0||!(a>0&&d>0))return true;
  let left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity;
  for(const polygon of body.polygons)for(const ring of [polygon.outer,...polygon.holes])for(const vertex of ring){
   const {x,y}=xy(vertex);
   left=Math.min(left,x);right=Math.max(right,x);
   top=Math.min(top,y);bottom=Math.max(bottom,y);
  }
  const pad=(coverage?13:3)*camera.zoom;
  return !((right+pad)*a < -2||(bottom+pad)*d < -2||
   (left-pad)*a>edge.width+2||(top-pad)*d>edge.height+2);
 }
 for(const body of bodies.filter(shorelineVisible)){
  const profile=coverage?livingShoreProfile(body,xy,camera.zoom,width,height,coverage,depths):depths&&['lake','river'].includes(body.waterKind)?shoreProfile(body,xy,camera.zoom,seed,width,height,depths):null;
  for(const side of ['land','water']){
  const options=view.waterOptions?.(body.waterKind??'lake',body.id)??{},bank=options.bankStrength??1,bankColor=nwAppearanceRGB(options.bankColor)??[177,157,111];
  target.resetTransform();target.clearRect(0,0,edge.width,edge.height);target.setTransform(transform);
  target.save();target.lineJoin='round';target.lineCap='round';
  if(profile)paintShore(target,profile,side,camera.zoom,bank,bankColor);
  else for(let layer=10;layer>=1;layer--){trace(target,[body]);target.lineWidth=(side==='land'?3:6)*layer/10*camera.zoom;target.strokeStyle=side==='land'?'rgba('+bankColor.join(',')+','+(.065*bank)+')':'rgba(154,211,191,'+(.075*bank)+')';target.stroke();}
  target.fillStyle='#000';target.globalCompositeOperation='destination-out';trace(target,bodies.filter(other=>other!==body));target.fill('nonzero');
  target.globalCompositeOperation=side==='land'?'destination-out':'destination-in';trace(target,bodies);target.fill('nonzero');target.restore();
  ctx.save();ctx.resetTransform();ctx.drawImage(edge,0,0);ctx.restore();
 }}
 return true;
}
