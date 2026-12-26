// terrain · water
import {
  NW_WATER_COLORS, NW_WATER_CONTEXTS, nwAppearanceRGB, nwGroundSeed, nwWaterPixel,
} from "mappo:native";
import {
  countryCoverage,
} from "../../landscape/ground/coverage.js";
import {
  livingBanks,
} from "../../landscape/shore/survey.js";
import {
  livingShoreProfile,
} from "../../landscape/shore/profile.js";
import {
  paintCurrent, riverRuns, shoreProfile,
} from "../../elevation/render/water.js";
import {
  paintShore,
} from "../../landscape/shore/paint.js";

export function nwDrawWaterScene(ctx,bodies,view,worldId,depths=null,terraces=[]){
 if(!bodies.length)return false;
 const doc=ctx.canvas?.ownerDocument??(typeof OffscreenCanvas==='function'?{createElement:()=>new OffscreenCanvas(1,1)}:null);
 if(!doc?.createElement)return false;
 const coverage=view.groundDetail===false?0:countryCoverage/100;
 let cache=NW_WATER_CONTEXTS.get(ctx);
 if(!cache){
  // A document restore uses a new context each time. Share only the
  // immutable texture sources. Patterns and bank masks belong to the draw.
  let pool=NW_WATER_CONTEXTS.get(doc);
  if(!pool){pool={tiles:new Map()};NW_WATER_CONTEXTS.set(doc,pool)}
  cache={tiles:pool.tiles,patterns:new WeakMap(),edge:doc.createElement('canvas')};
  NW_WATER_CONTEXTS.set(ctx,cache);
 }
 const {camera,width,height}=view,xy=p=>({x:width/2+(p.x-camera.x)*camera.zoom,y:height/2-(p.y-camera.y)*camera.zoom}),seed=nwGroundSeed(worldId),origin=xy({x:0,y:0});
 // RV4-05. Bound work in backing pixels, including the widest bank
 // and a raster gutter. Keep full polygons for islands and shared water.
 const transform=ctx.getTransform(),regions=new Map();
 const W=ctx.canvas.width,H=ctx.canvas.height;
 const {a,b,c,d,e,f}=transform;
 const crop=a>0&&d>0&&Number.isFinite(a+d)&&b===0&&c===0&&e===0&&f===0&&
  ctx.globalCompositeOperation==='source-over'&&(!ctx.filter||ctx.filter==='none')&&
  !ctx.shadowBlur&&!ctx.shadowOffsetX&&!ctx.shadowOffsetY;
 function region(body){
  if(!crop)return {x:0,y:0,w:W,h:H};
  let left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity;
  for(const polygon of body.polygons)for(const ring of [polygon.outer,...polygon.holes])for(const vertex of ring){
   const {x,y}=xy(vertex);
   left=Math.min(left,x);right=Math.max(right,x);
   top=Math.min(top,y);bottom=Math.max(bottom,y);
  }
  const pad=(coverage?13:3)*camera.zoom;
  const x=Math.max(0,Math.floor((left-pad)*a)-3),y=Math.max(0,Math.floor((top-pad)*d)-3);
  return {x,y,w:Math.min(W,Math.ceil((right+pad)*a)+3)-x,h:Math.min(H,Math.ceil((bottom+pad)*d)+3)-y};
 }
 const allWater=bodies;
 bodies=bodies.filter(body=>{
  const r=region(body);regions.set(body,r);return r.w>0&&r.h>0;
 });
 if(!bodies.length)return true;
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
  const key=seed+':'+kind+':'+JSON.stringify(options);
  let tile=cache.tiles.get(key);
  if(tile)cache.tiles.delete(key);
  if(!tile||tile.getContext('2d').isContextLost?.()){
   tile=doc.createElement('canvas');tile.width=tile.height=128;const target=tile.getContext('2d'),image=target.createImageData(128,128);
   const base=NW_WATER_COLORS[kind],color=nwAppearanceRGB(options.color)??base,variation=options.variation??1;
   for(let y=0;y<128;y++)for(let x=0;x<128;x++){
    const p=nwWaterPixel(seed,kind,x,y),offset=(y*128+x)*4;
    for(let i=0;i<3;i++)image.data[offset+i]=Math.round(color[i]+(p[i]-base[i])*variation);
    image.data[offset+3]=255;
   }
   target.putImageData(image,0,0);
  }
  cache.tiles.set(key,tile);
  if(cache.tiles.size>8)cache.tiles.delete(cache.tiles.keys().next().value);
  let pattern=cache.patterns.get(tile);
  if(!pattern){
   pattern=ctx.createPattern(tile,'repeat');if(!pattern)return false;
   cache.patterns.set(tile,pattern);
  }
  pattern.setTransform({a:camera.zoom/2,b:0,c:0,d:-camera.zoom/2,e:origin.x,f:origin.y});
  ctx.save();trace(ctx,rows);ctx.clip('nonzero');ctx.fillStyle=pattern;ctx.fillRect(0,0,width,height);ctx.restore();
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
 // Each body's shoreline excludes every other wet polygon. This retains islands
 // and concave boundaries while suppressing seams inside overlapping water.
 for(const body of bodies){
  const {x,y,w,h}=regions.get(body);
  // Keep mask winding and antialiasing identical even for disjoint islands.
  const masks=allWater;
  const shared=bodies.some(other=>{
   const r=regions.get(other);
   return other!==body&&r.x<x+w&&r.y<y+h&&r.x+r.w>x&&r.y+r.h>y;
  });
  const others=shared?allWater.filter(other=>other!==body):[];
  const profile=coverage?livingShoreProfile(body,xy,camera.zoom,width,height,coverage,depths):depths&&['lake','river'].includes(body.waterKind)?shoreProfile(body,xy,camera.zoom,seed,width,height,depths):null;
  if(crop&&profile&&!profile.edges.length)continue;
  // Keep the original pixel origin. Translating a path into a tightly
  // cropped bitmap changes antialiasing along some fractional shorelines.
  // Only the area through the last sampled row and column is needed.
  const cols=x+w,rows=y+h;
  if(edge.height>rows)edge.height=rows;
  if(edge.width!==cols)edge.width=cols;
  if(edge.height!==rows)edge.height=rows;
  const target=edge.getContext('2d');
  for(const side of ['land','water']){
  const options=view.waterOptions?.(body.waterKind??'lake',body.id)??{},bank=options.bankStrength??1,bankColor=nwAppearanceRGB(options.bankColor)??[177,157,111];
  target.resetTransform();target.clearRect(x,y,w,h);
  target.save();
  if(crop){target.beginPath();target.rect(x,y,w,h);target.clip();}
  target.setTransform(transform);
  target.save();target.lineJoin='round';target.lineCap='round';
  if(profile)paintShore(target,profile,side,camera.zoom,bank,bankColor);
  else {trace(target,[body]);for(let layer=10;layer>=1;layer--){target.lineWidth=(side==='land'?3:6)*layer/10*camera.zoom;target.strokeStyle=side==='land'?'rgba('+bankColor.join(',')+','+(.065*bank)+')':'rgba(154,211,191,'+(.075*bank)+')';target.stroke();}}
  target.fillStyle='#000';if(others.length){target.globalCompositeOperation='destination-out';trace(target,others);target.fill('nonzero');}
  target.globalCompositeOperation=side==='land'?'destination-out':'destination-in';trace(target,masks);target.fill('nonzero');target.restore();target.restore();
  ctx.save();ctx.resetTransform();ctx.drawImage(edge,x,y,w,h,x,y,w,h);ctx.restore();
 }}
 return true;
}
