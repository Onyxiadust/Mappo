// art · thumbnail
import {
  drawBanner, flagKind,
} from "./festival.js";
import {
  drawLife,
} from "./objects.js";
import {
  drawParcelFences,
} from "./fences.js";
import {
  drawParcelGarden,
} from "./garden-beds.js";
import {
  farmLine,
} from "../catalog/farms.js";
import {
  fortWall,
} from "../catalog/fortifications.js";
import {
  gardenSizes,
} from "./garden.js";
import {
  lampBounds, paintLamp,
} from "./lamps.js";
import {
  nwDrawScatterInstances,
} from "../render/scatter.js";
import {
  paintDecorLine,
} from "./borders.js";
import {
  streetSizes,
} from "../catalog/street.js";
import {
  styledDecoration,
} from "../model/styles.js";
import {
  wildLine,
} from "../catalog/wilderness.js";
import {
  yardObject,
} from "../model/records.js";

export function decorDraw(ctx,item,view){
 if(item.line)return paintDecorLine(ctx,item.r.kind,item.points,item.r.closed,view,item.r.scale,item.r.gates,item.r.variant,item.r.fabric,item.r);
 if(item.life)drawLife(ctx,item,view);
 else if(item.garden)drawParcelGarden(ctx,item.garden,view);
 else if(item.fence)drawParcelFences(ctx,[item.fence],view);
 else nwDrawScatterInstances(ctx,[item.plant],null,view);
}

export function decorThumb(doc,kind,style=1){
 const c=doc.createElement('canvas'),r=styledDecoration(kind,0,0,0,style),width=248,height=144;
 c.width=width;c.height=height;c.setAttribute('aria-hidden','true');
 const item=yardObject('preview:7',{x:0,y:0},r,0);
 if(kind==='lantern'){
  const {x0,x1}=lampBounds(style);
  paintLamp(c.getContext('2d'),style,width/2-(x0+x1)*48,height/2,96,0);
  return c;
 }
 if(flagKind(kind)){
  drawBanner(c.getContext('2d'),width*.16,height*.41,0,78,r);return c;
 }
 if(wildLine(kind)||fortWall(kind)||farmLine(kind)){decorDraw(c.getContext('2d'),item,{width,height,camera:{x:0,y:0,zoom:kind==='orchardrow'?18:36}});return c;}
 if(kind==='bunting'){
  decorDraw(c.getContext('2d'),item,{width,height,camera:{x:0,y:-.45,zoom:40}});
  return c;
 }
 const span=Object.hasOwn(streetSizes,kind)?Math.max(r.size*.78,streetSizes[kind][1]*1.34):item.line?1.22:Object.hasOwn(gardenSizes,kind)?r.size*(kind==='raised'?.85:1.43):item.plant?(kind==="shrub"?2.48:4.88):item.garden&&!r.points.length?r.size*1.25:r.size*.78;
 decorDraw(c.getContext('2d'),item,{width,height,camera:{x:0,y:0,zoom:height/span}});
 return c;
}
