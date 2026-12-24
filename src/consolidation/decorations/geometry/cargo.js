// geometry · cargo
import {
  lineDistance, lineEdges,
} from "./lines.js";
import {
  streetSizes,
} from "../catalog/street.js";
import {
  walkLanterns,
} from "./lanterns.js";

export function cargoSteps(kind,points,loop,scale,visit){
 const d=streetSizes[kind][0],gap=d*scale*1.045,cell=gap*(kind==='gravestone'?2.2:1.5),grid=new Map();
 const square=kind!=='cask',ratio=streetSizes[kind][1]/d;
 function overlap(p,a,q,b){
  const dx=p.x-q.x,dy=p.y-q.y;
  if(!square)return Math.hypot(dx,dy)<gap;
  const cos=Math.abs(Math.cos(a-b)),sin=Math.abs(Math.sin(a-b));
  const along=gap*(1+cos+ratio*sin)/2,across=gap*(ratio*(1+cos)+sin)/2;
  for(const t of [a,b]){
   const u=Math.cos(t),v=Math.sin(t);
   if(Math.abs(dx*u+dy*v)>=along||Math.abs(dy*u-dx*v)>=across)return false;
  }
  return true;
 }
 const chain=lineEdges(points,loop);
 let length=0;
 for(let i=1;i<chain.length;i++)length+=lineDistance(chain[i],chain[i-1]);
 const count=Math.max(1,Math.min(Math.floor(length/gap),Math.round(length/((kind==='ridgecamp'?4.65:kind==='bullseye'?2.74:kind==='colonnade'?2.82:kind==='gravestone'?1.68:square?1.32:1.12)*scale))));
 walkLanterns(points,loop,scale,(p,t)=>{
  const angle=(t-90)*Math.PI/180,x=Math.floor(p.x/cell),y=Math.floor(p.y/cell);
  for(let j=x-1;j<=x+1;j++)for(let k=y-1;k<=y+1;k++){
   const near=grid.get(j+','+k);
   if(near&&near.some(([q,a])=>overlap(p,angle,q,a)))return;
  }
  const key=x+','+y;
  if(!grid.has(key))grid.set(key,[]);
  grid.get(key).push([p,angle]);visit(p,t-90,d);
 },length?length/(scale*count):1);
}
