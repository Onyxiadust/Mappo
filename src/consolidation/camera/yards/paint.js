// yards · paint
import {
  countryCoverage,
} from "../../landscape/ground/coverage.js";
import {
  drawLife,
} from "../../decorations/art/objects.js";
import {
  drawParcelFences,
} from "../../decorations/art/fences.js";
import {
  drawParcelGarden,
} from "../../decorations/art/garden-beds.js";
import {
  drawVerge,
} from "../../landscape/ground/verge.js";
import {
  nwDrawScatterInstances,
} from "../../landscape/render/scatter.js";
import {
  nwMotionYards,
} from "./motion.js";
import {
  nwVisibleYards,
} from "./visibility.js";
import {
  paintDecorLine,
} from "../../decorations/art/borders.js";
import {
  r17Dust,
} from "../../landscape/roads/dust.js";
import {
  royalBase,
} from "../../decorations/catalog/estates.js";
import {
  yardModel,
} from "../../landscape/placement/survey-cache.js";

export function drawParcelYards(ctx,plan,project,source,existing,view,appearance=null,editor=null,motion=false,prepared=null){
 const data=prepared?.data??yardModel(plan,project,source,existing,appearance);
 const items=prepared?.items??(editor?editor.frame(data):data.items);
 if(view.groundDetail!==false&&countryCoverage)r17Dust(ctx,data,items,view);
 if(motion&&items.length>=100&&items===data.items&&nwMotionYards(ctx,items,project,view))return;
 const visible=nwVisibleYards(items,view);
 if(view.studioTiming)view.studioTiming.culled+=items.length-visible.length;
 nwPaintYardItems(ctx,visible,project,view);
}

export function nwPaintYardItems(ctx,items,project,view){
 drawVerge(ctx,items,view);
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
