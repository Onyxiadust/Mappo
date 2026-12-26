// art · borders
import {
  blooms, gardenPaint,
} from "./garden.js";
import {
  cargoLine,
} from "../catalog/trade.js";
import {
  cargoSteps,
} from "../geometry/cargo.js";
import {
  drawGarland,
} from "./festival.js";
import {
  drawParcelFences,
} from "./fences.js";
import {
  farmLine,
} from "../catalog/farms.js";
import {
  farmRow,
} from "./planting.js";
import {
  fortWall,
} from "../catalog/fortifications.js";
import {
  gateSpan,
} from "../geometry/gates.js";
import {
  isBorder, lineDistance, lineEdges, lineLerp,
} from "../geometry/lines.js";
import {
  nwWorldToScreen,
} from "mappo:native";
import {
  paintFort,
} from "./fortifications.js";
import {
  paintGate,
} from "./gates.js";
import {
  paintLamp,
} from "./lamps.js";
import {
  paintParcelGarden,
} from "./garden-beds.js";
import {
  streetPaint,
} from "./street.js";
import {
  walkLanterns,
} from "../geometry/lanterns.js";
import {
  wildLine,
} from "../catalog/wilderness.js";
import {
  wildStrip,
} from "../geometry/strips.js";

export const borderStrips=new Map();

export function paintDecorLine(ctx,kind,points,loop,view,scale=1,gates=[],variant=kind==='lantern'?0:1,fabric,wall){
 const {width,height,camera}=view,z=camera.zoom,chain=lineEdges(points,loop);
 if(!points.length||z<.65)return;
 if(wildLine(kind))return wildStrip(ctx,kind,chain,view,scale,variant,wall);
 if(fortWall(kind))return paintFort(ctx,points,wall??{kind,scale,closed:loop,variant,gates},view);
 if(farmLine(kind))return farmRow(ctx,kind,chain,view,scale,variant);
 if(kind==='bunting')return drawGarland(ctx,points,loop,view,scale,variant,fabric);
 if(cargoLine(kind)){
  cargoSteps(kind,points,loop,scale,(p,t)=>{
   const q=nwWorldToScreen(p,camera,width,height),pad=z*scale;
   if(q.x>=-pad&&q.x<=width+pad&&q.y>=-pad&&q.y<=height+pad)streetPaint(ctx,kind,variant,q.x,q.y,pad,t);
  });
  return;
 }
 if(kind==='bollard'){
  walkLanterns(points,loop,scale,p=>{
   const q=nwWorldToScreen(p,camera,width,height),pad=z*scale;
   if(q.x>=-pad&&q.x<=width+pad&&q.y>=-pad&&q.y<=height+pad)
    streetPaint(ctx,kind,variant,q.x,q.y,pad,0);
  },1.85);
  return;
 }
 if(kind==='lantern'){
  walkLanterns(points,loop,scale,(p,turn)=>{
   const q=nwWorldToScreen(p,camera,width,height),pad=2*z*scale;
   if(q.x>=-pad&&q.x<=width+pad&&q.y>=-pad&&q.y<=height+pad)
    paintLamp(ctx,variant,q.x,q.y,z*scale,turn);
  });
  return;
 }
 const fences=[];
 for(let j=1;j<chain.length;j++){
  const a=chain[j-1],b=chain[j],length=lineDistance(a,b);
  if(length<.001)continue;
  const u=nwWorldToScreen(a,camera,width,height),v=nwWorldToScreen(b,camera,width,height);
  if(Math.max(u.x,v.x)<-z*scale||Math.min(u.x,v.x)>width+z*scale||Math.max(u.y,v.y)<-z*scale||Math.min(u.y,v.y)>height+z*scale)continue;
  if(!isBorder(kind)){
   let leaves;
   if(kind==='corner'){
    const d=Math.min(.45,length*.25);
    leaves=[d,d*2].map(t=>({x:a.x+((b.x-a.x)*t-(b.y-a.y)*.34)/length,y:a.y+((b.y-a.y)*t+(b.x-a.x)*.34)/length}));
   }
   const gate=gates.find(g=>g.edge===j-1);
   if(gate){
    const gap=gateSpan(a,b,gate.t,scale);
    fences.push({a,b:gap.a,style:kind},{a:gap.b,b,style:kind});
   }else fences.push({a,b,style:kind,leaves});
   continue;
  }
  ctx.save();ctx.translate(u.x,u.y);ctx.rotate(Math.atan2(v.y-u.y,v.x-u.x));
  if(z*scale<4){
   ctx.lineCap='round';ctx.lineWidth=.62*z*scale;ctx.strokeStyle=kind==='hedge'?'#56672e':'#99935e';
   ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(length*z,0);ctx.stroke();
  }else{
   if(blooms.includes(kind)){
    const w=[.58,.78,.95][variant]*z*scale;
    const n=Math.max(1,Math.round(length*z/(w*.62))),step=length*z/n;

    for(let i=0;i<n;i++){
     const q=lineLerp(u,v,(i+.5)/n);
     if(q.x<-w||q.y<-w||q.x>width+w||q.y>height+w)continue;
     gardenPaint(ctx,kind,variant,(i+.5)*step,Math.sin(i*35)*w*.055,w,i*2.4);
    }
    ctx.restore();continue;
   }
   const n=Math.ceil(length/(4.8*scale)),span=length*z/n;
   for(let k=0;k<n;k++){
    const pos=lineLerp(u,v,(k+.5)/n),pad=span+z*scale;
    if(pos.x < -pad||pos.x>width+pad||pos.y < -pad||pos.y>height+pad)continue;
    const key=kind+((j+k)%5);
    if(!borderStrips.has(key)){
     const tile=typeof OffscreenCanvas==='function'?new OffscreenCanvas(372,96):document.createElement('canvas');
     tile.width=372;tile.height=96;
     const g=tile.getContext('2d');g.translate(186,48);g.scale(60,-60);
     paintParcelGarden(g,{style:kind,seed:111+(j+k)%5,size:4.8,center:{x:0,y:0},path:Array.from({length:21},(_,i)=>({x:(i-10)*.24,y:0}))});
     borderStrips.set(key,tile);
    }
    const w=span/4.8;
    ctx.drawImage(borderStrips.get(key),k*span-.7*w,-.8*z*scale,6.2*w,1.6*z*scale);
   }
  }
  ctx.restore();
 }
 if(fences.length)drawParcelFences(ctx,fences,view);
 for(const g of gates)paintGate(ctx,gateSpan(points[g.edge],points[(g.edge+1)%points.length],g.t,scale),view,kind==='stone');
}
