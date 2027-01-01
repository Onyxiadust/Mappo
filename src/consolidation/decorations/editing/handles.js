// editing · handles
import {
  lineDistance, lineLerp,
} from "../geometry/lines.js";
import {
  nwWorldToScreen,
} from "mappo:native";

export function decorHandles(points,closed,view){
 const {camera,width,height}=view,screen=points.map(p=>nwWorldToScreen(p,camera,width,height));
 const marks=screen.map((p,i)=>({...p,i}));
 for(let j=0;j<screen.length-(closed?0:1);j++){
  const a=screen[j],b=screen[(j+1)%screen.length];
  if(lineDistance(a,b)>36)marks.push({...lineLerp(a,b,.5),i:j+1,plus:true});
 }
 return marks;
}

export function paintDecorHandles(ctx,marks,index,editing){
 ctx.save();
 for(const p of marks){
  if(p.plus&&!editing)continue;
  const active=p.i===index&&!p.plus;
  ctx.beginPath();ctx.arc(p.x,p.y,p.plus?9:active?7:5,0,2*Math.PI);
  ctx.fillStyle=p.plus?'#11695f':active?'#ffce72':'#fafff9';ctx.fill();
  ctx.lineWidth=2;ctx.strokeStyle=p.plus?'#fcfff6':'#146860';ctx.stroke();
  if(p.plus){
   ctx.beginPath();ctx.moveTo(p.x-4,p.y);ctx.lineTo(p.x+4,p.y);ctx.moveTo(p.x,p.y-4);ctx.lineTo(p.x,p.y+4);ctx.stroke();
  }
 }
 ctx.restore();
}
