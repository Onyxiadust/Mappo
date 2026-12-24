// editing · join
import {
  closestEdge, gateBlocks,
} from "../geometry/gates.js";
import {
  lineDistance, lineLimit, makeLine,
} from "../geometry/lines.js";
import {
  yardObject,
} from "../model/records.js";

export function joinedRows(lot,id,rows,index,record,change){
 const path=yardObject(id,lot.anchor,record,index).points;
 const contacts=change?[path[change.index]]:path;
 for(let i=0;i<rows.length;i++){
  const r=rows[i];
  if(index===i||!Object.hasOwn(r,'closed'))continue;
  let pts=yardObject(id,lot.anchor,r,i).points,updated=r;
  if(change?.from){
   const next=pts.map(p=>lineDistance(change.from,p)<1e-6?contacts[0]:p);
   if(next.some((p,j)=>p!==pts[j])){
    updated=makeLine(r.kind,next,r.closed,lot.anchor,r);
    if(!updated)return null;
    pts=next;
   }
  }
  for(const p of contacts){
   if(pts.length>=lineLimit||pts.some(q=>lineDistance(p,q)<.001*r.scale))continue;
   const q=closestEdge(p,pts,r.closed);
   if(!q||q.d>1e-6||gateBlocks(updated,pts,q))continue;
   pts.splice(q.edge+1,0,p);
   updated=makeLine(r.kind,pts,r.closed,lot.anchor,updated);
   if(!updated)return null;
  }
  rows[i]=updated;
 }
 return rows;
}
