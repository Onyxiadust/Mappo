// render · yard
import {
  drawLife,
} from "../art/objects.js";
import {
  drawParcelFences,
} from "../art/fences.js";
import {
  drawParcelGarden,
} from "../art/garden-beds.js";
import {
  nwDrawScatterInstances,
} from "./scatter.js";
import {
  paintDecorLine,
} from "../art/borders.js";
import {
  royalBase,
} from "../catalog/estates.js";
import {
  yardModel,
} from "../model/frame.js";

export function drawParcelYards(ctx,plan,project,source,existing,view,appearance=null,editor=null){
 const data=yardModel(plan,project,source,existing,appearance);
 const items=editor?editor.frame(data):data.items;
 const plants=[],fences=[],gardens=[];
 for(const i of items){
  if(i.line||i.life)continue;
  if(i.plant)plants.push(i.plant);
  else if(i.garden)gardens.push(i);
  else fences.push(i.fence);
 }
 for(const item of items)if(item.life&&royalBase(item.r.kind))drawLife(ctx,item,view);
 drawParcelFences(ctx,fences,view);
 for(const i of items)if(i.line)paintDecorLine(ctx,i.r.kind,i.points,i.r.closed,view,i.r.scale,i.r.gates,i.r.variant,i.r.fabric,i.r);
 for(const i of gardens){
  const scale=i.r.scale;
  if(scale===1)drawParcelGarden(ctx,i.garden,view);
  else{
   const {camera,width,height}=view;
   const x=width/2+(i.x-camera.x)*camera.zoom,y=height/2-(i.y-camera.y)*camera.zoom;
   ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);ctx.translate(-x,-y);
   drawParcelGarden(ctx,i.garden,view);ctx.restore();
  }
 }
 for(const item of items)if(item.life&&!royalBase(item.r.kind))drawLife(ctx,item,view);
 if(plants.length)nwDrawScatterInstances(ctx,plants,project,view);
}
