import {nwRoofCraft,nwRoofCourses,nwRoofFinish} from './preview-roof-craft.js';
import {nwPitchedRoof} from './preview-pitched-roof.js';
import {nwAppearanceRGB} from './preview-appearance-paint.js';
import {nwGroundSeed} from './preview-ground.js';
// Derived roofs only: no accepted fields, physical elevation or editable geometry.
const NW_ROOF_GEOMETRY=new WeakMap(),NW_ROOF_PALETTES=[[151,77,53],[110,125,126],[169,130,69],[112,105,124]];
export const NW_ROOF_PROFILES=Object.freeze(['auto','flat','gabled','hipped']);
export function nwRoofGeometry(area){
 let result=NW_ROOF_GEOMETRY.get(area);if(result)return result;
 const polygon=area.polygons[0],ring=polygon.outer,flat=()=>Object.freeze({supported:false,faces:[],ridge:null});
 if(area.polygons.length!==1||polygon.holes.length||ring.length!==4){result=flat();}else{
  let vertices=ring.map(p=>({x:p.x,y:p.y}));let dx=vertices[1].x-vertices[0].x,dy=vertices[1].y-vertices[0].y,len=Math.hypot(dx,dy),other=Math.hypot(vertices[2].x-vertices[1].x,vertices[2].y-vertices[1].y);
  if(other>len){vertices=[...vertices.slice(1),vertices[0]];dx=vertices[1].x-vertices[0].x;dy=vertices[1].y-vertices[0].y;len=Math.hypot(dx,dy);other=Math.hypot(vertices[2].x-vertices[1].x,vertices[2].y-vertices[1].y);}
  const perpendicular=vertices.every((p,i)=>{const q=vertices[(i+1)%4],r=vertices[(i+2)%4],ax=q.x-p.x,ay=q.y-p.y,bx=r.x-q.x,by=r.y-q.y;return Math.abs(ax*bx+ay*by)<=Math.max(1,Math.hypot(ax,ay)*Math.hypot(bx,by))*1e-7;});
  if(!perpendicular||len<.001||other<.001)result=flat();else{
   const [a,b,c,d]=vertices,mid=(p,q,t=.5)=>({x:p.x+(q.x-p.x)*t,y:p.y+(q.y-p.y)*t}),left=mid(a,d),right=mid(b,c),inset=Math.min(.25,other/(2*len)),l=mid(left,right,inset),r=mid(left,right,1-inset);
   result=Object.freeze({supported:true,vertices,width:len,depth:other,angle:Math.atan2(dy,dx),gabled:[[a,b,right,left],[left,right,c,d]],hipped:[[a,b,r,l],[b,c,r],[c,d,l,r],[d,a,l]],ridge:{gabled:[left,right],hipped:[l,r]}});
  }
 }
 NW_ROOF_GEOMETRY.set(area,result);return result;
}
export function nwRoofOptions({roofDetail=true,roofProfile='auto',roofMaterial='auto',roofHeight=3,lightAngle=135,lightIntensity=.6,lightColor='#fff1d0',roofShadows=true}={}){
 if(typeof roofDetail!=='boolean'||typeof roofShadows!=='boolean'||!NW_ROOF_PROFILES.includes(roofProfile)||!['auto','tile','slate','thatch','stone'].includes(roofMaterial)||!Number.isFinite(roofHeight)||roofHeight<0||roofHeight>30||!Number.isFinite(lightAngle)||lightAngle<0||lightAngle>360||!Number.isFinite(lightIntensity)||lightIntensity<0||lightIntensity>1||!/^#[a-f0-9]{6}$/i.test(lightColor))throw Error('Unsupported roof display settings');
 return Object.freeze({roofDetail,roofProfile,roofMaterial,roofHeight,lightAngle,lightIntensity,lightColor,roofShadows});
}
export function nwResolvedMaterial(worldId,id,material){
 return !material||material==='auto'?['tile','slate','thatch','stone'][nwGroundSeed((worldId??'')+':'+id)%4]:material;
}
function nwRoofPalette(seed,material){
 return NW_ROOF_PALETTES[material==='auto'?seed%4:['tile','slate','thatch','stone'].indexOf(material)];
}
export function nwRoofMaterialHex(worldId,id,material){
 return '#'+nwRoofPalette(nwGroundSeed((worldId??'')+':'+id),material).map(v=>v.toString(16).padStart(2,'0')).join('');
}
function nwRoofColors(seed,o,roofColor,tint){
 const base=roofColor?nwAppearanceRGB(roofColor):nwRoofPalette(seed,o.roofMaterial);
 return shade=>'rgb('+base.map((n,i)=>Math.round(Math.min(255,Math.max(0,n*(.75+shade*o.lightIntensity*.4)*(1-o.lightIntensity*.16+o.lightIntensity*.16*tint[i]))))).join(',')+')';
}
export function nwRoofBaseColor(area,worldId,o,roofColor){
 const tint=[1,3,5].map(i=>parseInt(o.lightColor.slice(i,i+2),16)/255);
 return nwRoofColors(nwGroundSeed((worldId??'')+':'+area.id),o,roofColor,tint)(1);
}
export function nwDrawArchitecture(ctx,areas,view,worldId,phase){
 const {camera,width,height,architecture:o}=view,xy=p=>({x:width/2+(p.x-camera.x)*camera.zoom,y:height/2-(p.y-camera.y)*camera.zoom}),angle=o.lightAngle*Math.PI/180,light=[Math.cos(angle),Math.sin(angle)],tint=[1,3,5].map(i=>parseInt(o.lightColor.slice(i,i+2),16)/255);
 const visible=a=>{const points=a.polygons.flatMap(p=>p.outer),pad=o.roofHeight;return points.some(p=>p.x>=camera.x-width/(2*camera.zoom)-pad&&p.x<=camera.x+width/(2*camera.zoom)+pad&&p.y>=camera.y-height/(2*camera.zoom)-pad&&p.y<=camera.y+height/(2*camera.zoom)+pad)||!(points.every(p=>p.x<camera.x-width/(2*camera.zoom)-pad)||points.every(p=>p.x>camera.x+width/(2*camera.zoom)+pad)||points.every(p=>p.y<camera.y-height/(2*camera.zoom)-pad)||points.every(p=>p.y>camera.y+height/(2*camera.zoom)+pad));};
 if(phase==='shadows'){
  if(!o.roofShadows||!o.roofHeight||!o.lightIntensity)return false;
  ctx.save();ctx.fillStyle='rgba(38,35,40,'+(o.lightIntensity*.24)+')';
  for(const a of areas){if(a.imagery||!visible(a))continue;ctx.beginPath();for(const polygon of a.polygons)for(const ring of [polygon.outer,...polygon.holes]){ring.forEach((v,i)=>{const p=xy({x:v.x-light[0]*o.roofHeight*.7,y:v.y-light[1]*o.roofHeight*.7});if(i)ctx.lineTo(p.x,p.y);else ctx.moveTo(p.x,p.y);});ctx.closePath();}ctx.fill('evenodd');}ctx.restore();return true;
 }
 const a=areas[0];if(a.imagery||!visible(a))return false;
 const seed=nwGroundSeed((worldId??'')+':'+a.id),color=nwRoofColors(seed,o,view.roofColor,tint);
 ctx.fillStyle=color(1);ctx.fillRect(0,0,width,height); // Caller clips the exact physical rings, including holes.
 if(o.roofProfile==='flat')return true;
 const rect=nwRoofGeometry(a);
 const profile=o.roofProfile==='auto'?(rect.supported&&rect.width>rect.depth*1.4?'gabled':'hipped'):o.roofProfile;
 const trace=points=>{
  for(let i=0;i<points.length;i++){
   const p=xy(points[i]);if(i)ctx.lineTo(p.x,p.y);else ctx.moveTo(p.x,p.y);
  }
  ctx.closePath();
 };
 const zoom=camera.zoom,material=nwResolvedMaterial(worldId,a.id,o.roofMaterial);
 let budget=3600;
 for(const [index,part] of nwPitchedRoof(a,profile).entries()){
  const isolate=part.fallback&&a.polygons.length>1;
  if(isolate){
   ctx.save();ctx.beginPath();
   const poly=a.polygons[index];trace(poly.outer);for(const hole of poly.holes)trace(hole);
   ctx.clip('evenodd');
  }
  // Batch coplanar patches to avoid anti-aliased hairlines at internal cuts.
  for(const {nx,ny,rings} of part.groups){
   ctx.beginPath();for(const ring of rings)trace(ring);
   ctx.fillStyle=color(1+(nx*light[0]+ny*light[1])*.94);ctx.fill();
  }
  if(zoom>=5){
   const poly=a.polygons[index],origin=poly.outer[0],plan=nwRoofCraft(part,origin,(seed+index)>>>0);
   if(zoom>=7)for(let i=0;i<part.groups.length&&budget>0;i++){
    budget=nwRoofCourses(ctx,part.groups[i],plan.bounds[i],origin,material,seed,zoom,xy,trace,budget);
   }
   nwRoofFinish(ctx,part,poly,plan,xy,trace,zoom,light,o,color,material);
   if(isolate)ctx.restore();
   continue;
  }
  const line=Math.min(2.6,Math.max(.65,camera.zoom*.115));
  for(const kind of ['valley','hip','ridge']){
   let count=0;ctx.beginPath();
   for(const edge of part.seams)if(edge.kind===kind){
    const p=xy(edge.a),q=xy(edge.b);
    ctx.moveTo(p.x,p.y);ctx.lineTo(q.x,q.y);count++;
   }
   if(!count)continue;
   ctx.lineWidth=line*(kind==='hip'?.68:1);
   ctx.strokeStyle=kind==='valley'?'rgba(47,26,22,.64)':kind==='hip'?'rgba(255,233,197,.48)':'rgba(255,239,209,.87)';
   ctx.stroke();
  }
  if(isolate)ctx.restore();
 }
 return true;
}
