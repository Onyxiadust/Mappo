// placement · space
import {
  nwCreateStructureMeter, nwEstateBounds,
} from "mappo:native";
import {
  yardClearance,
} from "./clearance.js";

export function createPlacementSpace(plan,existing){
 // Bucket nearby geometry once per plan. Keep regional obstacles out of
 // the grid when their bounds span a large part of the map.
 const bins=new Map(),large=[],cell=x=>Math.floor(x/24);
 function visit(box,fn){
  const l=cell(box.left),r=cell(box.right),b=cell(box.bottom),t=cell(box.top);
  if((r-l+1)*(t-b+1)>256)return false;
  for(let x=l;x<=r;x++)for(let y=b;y<=t;y++)fn(x+','+y);
  return true;
 }
 function add(box,margin,data){
  const bounds={left:box.left-margin,right:box.right+margin,bottom:box.bottom-margin,top:box.top+margin};
  const item={bounds,...data};
  if(!visit(bounds,key=>{
   if(!bins.has(key))bins.set(key,[]);
   bins.get(key).push(item);
  }))large.push(item);
 }
 const m=nwCreateStructureMeter();
 for(const e of plan.areas){
  if(!['building','terrainBand','waterBody'].includes(e.kind))continue;
  for(const poly of e.polygons){
   const rim=e.kind==='terrainBand';
   add(nwEstateBounds(poly.outer,m),1,{ps:[poly],rim,water:e.kind==='waterBody',buildingId:e.id,house:e.kind==='building'});
  }
 }
 const accessPaths=new Set(plan.paths);
 const pathsById=new Map(plan.paths.map(p=>[p.id,p]));
 for(const e of [...plan.roads,...plan.paths]){
  if(!e.points?.length)continue;
  const pad=(e.width??1)/2+.45;
  add(nwEstateBounds(e.points,m),pad,{line:e.points,pad,street:!accessPaths.has(e),access:accessPaths.has(e)});
 }
 function occupy(p){
  const r=p.radius+.22;
  add({left:p.x,right:p.x,bottom:p.y,top:p.y},r,{center:p,pad:r});
 }
 for(const p of existing)occupy(p);
 return {bins,large,visit,add,occupy,pathsById,m,clear:yardClearance};
}
