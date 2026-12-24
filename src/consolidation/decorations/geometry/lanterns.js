// geometry · lanterns
import {
  lineDistance, lineEdges, lineLerp,
} from "./lines.js";

export function walkLanterns(pts,loop,scale,visit,spacing=5){
 if(!pts.length)return;
 const chain=lineEdges(pts,loop),lengths=chain.slice(1).map((p,i)=>lineDistance(chain[i],p));
 const length=lengths.reduce((s,d)=>s+d,0);
 if(!length){visit(pts[0],0);return;}
 const count=Math.max(loop?3:1,Math.round(length/(spacing*scale)));
 let edge=0,start=0;
 for(let j=0;j<(loop?count:count+1);j++){
  const d=length*j/count;
  while(edge<lengths.length-1&&d>start+lengths[edge])start+=lengths[edge++];
  const a=chain[edge],b=chain[edge+1];
  const turn=Math.atan2(b.y-a.y,b.x-a.x)*180/Math.PI+90;
  visit(lineLerp(a,b,(d-start)/(lengths[edge]||1)),turn);
 }
}
