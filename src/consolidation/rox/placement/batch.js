// Statically pack only the existing primary proposal calculation. Keep each
// point obstacle in JavaScript so Math.hypot retains browser rounding.
import {roxEngine} from "../engine.js";

export function roxPrepareHousehold(land,edges,obstacles){
 const packStart=roxEngine.trace?performance.now():0;
 const centers=[];
 function polygonSize(poly){
  let n=2+poly.outer.length*2;
  for(const hole of poly.holes)n+=1+hole.length*2;
  return n;
 }
 let size=2+5*edges.length+polygonSize(land);
 for(const o of obstacles){
  if(o.center){centers.push(o);continue;}
  size+=o.line?7+o.line.length*2:5+polygonSize(o.ps[0]);
 }
 const data=new Float64Array(size);
 let at=0;
 function ring(points){
  data[at++]=points.length;
  for(const p of points){data[at++]=p.x;data[at++]=p.y;}
 }
 function polygon(poly){
  data[at++]=1+poly.holes.length;
  ring(poly.outer);
  for(const hole of poly.holes)ring(hole);
 }
 data[at++]=edges.length;
 for(const e of edges){
  data[at++]=e.a.x;data[at++]=e.a.y;
  data[at++]=e.u;data[at++]=e.v;data[at++]=e.len;
 }
 data[at++]=obstacles.length-centers.length;
 polygon(land);
 for(const o of obstacles){
  if(o.center)continue;
  data[at++]=o.line?1:o.rim?3:2;
  data[at++]=o.bounds.left;data[at++]=o.bounds.right;
  data[at++]=o.bounds.bottom;data[at++]=o.bounds.top;
  if(o.line){data[at++]=o.pad;ring(o.line);}
  else polygon(o.ps[0]);
 }
 if(at!==size)throw new Error('ROX household data length mismatch');
 const prepared=roxEngine.prepareLot(data,packStart);
 if(!prepared)throw new Error('Missing prepared ROX lot');
 return {
  batch(width,radius){return prepared.batch(width,radius);},
  clearCenters(p,radius){
   for(const o of centers){
    if(p.x+radius<o.bounds.left||p.x-radius>o.bounds.right||p.y+radius<o.bounds.bottom||p.y-radius>o.bounds.top)continue;
    if(Math.hypot(p.x-o.center.x,p.y-o.center.y)<radius+o.pad)return false;
   }
   return true;
  }
 };
}
