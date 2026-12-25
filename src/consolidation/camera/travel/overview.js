// travel · overview
import {
  nwMatchingPlan, nwPaletteRenderBounds, nwParcelPresentation,
} from "mappo:native";

export function nwTravelLand(ctx,scene,view,selected,underpaint=null){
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
  underpaint?.();
  ctx.scale(z,-z);ctx.translate(-l,-t);
  ctx.lineJoin=ctx.lineCap='round';
  for(const kind of ['settlement','region'])for(const a of areas)if(a.kind===kind)
   area(a,kind==='settlement'?'#c8d1b3':'#bdcba7','#859778');
  const terraces=areas.filter(a=>a.kind==='terrainBand').sort((a,b)=>a.depth-b.depth);
  for(const a of terraces)area(a,a.riseMm<0?'#aba66b':'#cfaa72',a.riseMm<0?'#705036':'#90552f');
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
