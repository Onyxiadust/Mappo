// carriers · preview-carriers.js
import {
  xy,
} from "mappo:native";

export function corridor(ctx,records,view){ctx.beginPath();for(const record of records){const r=record.width*view.camera.zoom/2,ps=record.points.map(p=>xy(p,view));for(let i=1;i<ps.length;i++){const a=ps[i-1],b=ps[i],len=Math.hypot(b.x-a.x,b.y-a.y);if(!len)continue;const nx=-(b.y-a.y)/len*r,ny=(b.x-a.x)/len*r;ctx.moveTo(a.x+nx,a.y+ny);ctx.lineTo(a.x-nx,a.y-ny);ctx.lineTo(b.x-nx,b.y-ny);ctx.lineTo(b.x+nx,b.y+ny);ctx.closePath();}for(const p of ps){if(record.flatEnds?.some(q=>q.x===p.x&&q.y===p.y))continue;ctx.moveTo(p.x+r,p.y);ctx.arc(p.x,p.y,r,0,2*Math.PI);ctx.closePath();}}}
