// placement · space
import {
  nwCreateStructureMeter, nwEstateBounds,
} from "mappo:native";
import {
  yardClearance,
} from "./clearance.js";

export function createPlacementSpace(plan,existing,indexRims=false){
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
 // A survey reads a fixed render plan synchronously. Index only its long
 // terrain and shoreline rings. Discard groups with this placement space.
 // Each survey uses its own current rings, including edited closing edges.
 const rims=indexRims?new Map():null;
 function clear(p,points,r,closed,inside){
  const groups=closed&&rims.get(points);
  if(!groups)return yardClearance(p,points,r,closed,inside);
  // Each open chain includes the preceding vertex. The first starts at
  // the last vertex of the ring, so the closing edge is tested exactly once.
  if(!groups.length){
   for(let i=0;i<points.length;i+=8){
    const chain=[points[i?i-1:points.length-1]];
    let left=chain[0].x,right=left,bottom=chain[0].y,top=bottom;
    for(let j=i;j<Math.min(i+8,points.length);j++){
     const v=points[j];
     chain.push(v);
     left=Math.min(left,v.x);right=Math.max(right,v.x);
     bottom=Math.min(bottom,v.y);top=Math.max(top,v.y);
    }
    groups.push({left,right,bottom,top,chain});
   }
  }
  // The caller needs distance only. Strict separation reproduces the
  // original edge rejection, including equality at the clearance radius.
  let hit=false;
  for(const g of groups){
   if(p.y<g.bottom-r||p.y>g.top+r)continue;
   // Even an edge far to the right can change inside/outside parity.
   // Use the original directed-edge arithmetic and exact chain order.
   if(inside!==null&&p.y>=g.bottom&&p.y<g.top){
    for(let i=1;i<g.chain.length;i++){
     const a=g.chain[i-1],b=g.chain[i];
     if((a.y>p.y)!==(b.y>p.y)&&p.x-a.x<(b.x-a.x)*(p.y-a.y)/(b.y-a.y))hit=!hit;
    }
   }
   if(p.x<g.left-r||p.x>g.right+r)continue;
   if(!yardClearance(p,g.chain,r,false))return false;
  }
  return inside===null||hit===(inside??false);
 }
 for(const e of plan.areas){
  if(!['building','terrainBand','waterBody'].includes(e.kind))continue;
  for(const poly of e.polygons){
   const rim=e.kind==='terrainBand';
   if(rims&&(rim||e.kind==='waterBody'))for(const ring of [poly.outer,...poly.holes])
    if(ring.length>=16)rims.set(ring,[]);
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
 return {bins,large,visit,add,occupy,pathsById,m,clear:rims?.size?clear:yardClearance};
}
