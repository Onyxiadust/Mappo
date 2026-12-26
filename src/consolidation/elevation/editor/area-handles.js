// area handles · preview-handles.js
import {
  nwWorldToScreen,
} from "mappo:native";

export function nwAreaHandleLayout(plan,ids,camera,width,height,customPivot=null){
 if(!Array.isArray(ids)||!ids.length||new Set(ids).size!==ids.length||
   !Number.isFinite(camera?.zoom)||camera.zoom<=0||
   !Number.isFinite(camera.x)||!Number.isFinite(camera.y)||
   !Number.isFinite(width)||!Number.isFinite(height)||width<=0||height<=0)return null;
 const selected=new Set(ids),found=new Set();
 let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity,areaOnly=true;
 const include=p=>{if(!Number.isFinite(p?.x)||!Number.isFinite(p?.y))return false;minX=Math.min(minX,p.x);minY=Math.min(minY,p.y);maxX=Math.max(maxX,p.x);maxY=Math.max(maxY,p.y);return true;};
 for(const a of plan.areas){
  if(!selected.has(a.id))continue;
  if(!['parcel','building','region','settlement'].includes(a.kind)&&!(ids.length===1&&a.kind==='terrainBand')||found.has(a.id))return null;
  found.add(a.id);
  for(const poly of a.polygons)for(const p of poly.outer){
   if(!Number.isFinite(p.x)||!Number.isFinite(p.y))return null;
   minX=Math.min(minX,p.x);minY=Math.min(minY,p.y);maxX=Math.max(maxX,p.x);maxY=Math.max(maxY,p.y);
  }
 }
 // Use road centreline and junction positions, exactly as the rotation
 // engine resolves its pivot. Road width is not a scaleable dimension.
 for(const road of plan.roads||[]){
  if(!selected.has(road.id))continue;
  if(found.has(road.id)||!road.points?.length||!road.points.every(include))return null;
  found.add(road.id);areaOnly=false;
 }
 for(const junction of plan.junctions||[]){
  if(!selected.has(junction.id))continue;
  if(found.has(junction.id)||!include(junction.position))return null;
  found.add(junction.id);areaOnly=false;
 }
 if(found.size!==selected.size||!Number.isFinite(minX)||areaOnly&&(!(maxX>minX)||!(maxY>minY)))return null;
 const canRotate=areaOnly||ids.length>1||(plan.roads||[]).some(r=>selected.has(r.id));
 if(customPivot!==null&&(!Number.isFinite(customPivot?.x)||!Number.isFinite(customPivot?.y)))return null;
 const pivot=Object.freeze(customPivot===null?{x:(minX+maxX)/2||0,y:(minY+maxY)/2||0}:{x:customPivot.x||0,y:customPivot.y||0});
 const topLeft=nwWorldToScreen({x:minX,y:maxY},camera,width,height),bottomRight=nwWorldToScreen({x:maxX,y:minY},camera,width,height);
 const center=nwWorldToScreen(pivot,camera,width,height);
 if(![topLeft,bottomRight,center].every(p=>Number.isFinite(p.x)&&Number.isFinite(p.y)))return null;
 // Preserve the true world bounds. A minimum screen-space corner frame
 // avoids colliding handles when the selection is tiny or extremely thin.
 // The center of this visual frame is independent of a custom pivot.
 const cx=(topLeft.x+bottomRight.x)/2,cy=(topLeft.y+bottomRight.y)/2;
 const hx=Math.max(24,(bottomRight.x-topLeft.x)/2),hy=Math.max(24,(bottomRight.y-topLeft.y)/2);
 const corners=[['se',1,1],['nw',-1,-1],['ne',1,-1],['sw',-1,1]];
 const handles=[{kind:'pivot',x:center.x,y:center.y}];
 const cornerHandles=(kind,extra)=>corners.map(([corner,sx,sy])=>{
  let x=cx+sx*(hx+extra),y=cy+sy*(hy+extra);
  // Avoid a custom pivot occluding a corner. Shift only the screen
  // affordance, never the authoritative bounds or transformation origin.
  if(Math.hypot(x-center.x,y-center.y)<18){x+=sx*32;y+=sy*32;}
  return {kind,corner,x,y};
 });
 // Four proportional resize corners, one top-right rotation affordance.
 // Removed rotation handles are absent from both drawing and hit testing.
 if(areaOnly)handles.push(...cornerHandles('scale',0));
 if(canRotate)handles.push(cornerHandles('rotate',24).find(h=>h.corner==='ne'));
 for(let i=1;i<handles.length;i++){
  const h=handles[i],sx=h.corner.endsWith('e')?1:-1,sy=h.corner.startsWith('s')?1:-1;
  // Bounded screen-only separation from earlier handles, including a
  // displaced custom pivot. No change to drag origin or world geometry.
  for(let j=0;j<handles.length&&handles.slice(0,i).some(p=>Math.hypot(h.x-p.x,h.y-p.y)<19);j++){h.x+=sx*24;h.y+=sy*24;}
 }
 // Edge grips use the scale family, with explicit axis metadata.
 if(areaOnly)for(const [edge,sx,sy] of [['e',1,0],['w',-1,0],['n',0,-1],['s',0,1]]){
  const h={kind:'scale',edge,x:cx+sx*Math.max(32,hx),y:cy+sy*Math.max(32,hy)};
  for(let j=0;j<handles.length&&handles.some(p=>Math.hypot(h.x-p.x,h.y-p.y)<19);j++){h.x+=sx*24;h.y+=sy*24;}
  handles.push(h);
 }
 // Translation handles are outside the selection and independent of the
 // custom rotation/scale pivot. Avoid all prior hit circles.
 for(const [axis,sx,sy] of [['x',1,0],['y',0,1]]){
  const h={kind:'move',axis,x:cx+sx*(hx+30),y:cy+sy*(hy+30)};
  for(let j=0;j<handles.length&&handles.some(p=>Math.hypot(h.x-p.x,h.y-p.y)<19);j++){h.x+=sx*24;h.y+=sy*24;}
  handles.push(h);
 }
 for(const handle of handles)Object.freeze(handle);
 return Object.freeze({pivot,targetIds:Object.freeze([...selected].sort()),bounds:Object.freeze({left:topLeft.x,top:topLeft.y,right:bottomRight.x,bottom:bottomRight.y}),handles:Object.freeze(handles)});
}
