// model · styles
import {
  adjustableBed,
} from "../catalog/estates.js";
import {
  blooms, gardenSizes,
} from "../art/garden.js";
import {
  dailyDefs,
} from "../catalog/daily.js";
import {
  decorStyles,
} from "../catalog/choices.js";
import {
  farmLine,
} from "../catalog/farms.js";
import {
  fortWall,
} from "../catalog/fortifications.js";
import {
  lifeSizes,
} from "../catalog/sizes.js";
import {
  wildLine,
} from "../catalog/wilderness.js";

export function styledDecoration(kind,x,y,turn,style){
 const r=decorRecord(kind,x,y,turn);
 if(adjustableBed(kind))r.depth=lifeSizes[kind][1];
 if(wildLine(kind)||fortWall(kind)||farmLine(kind))return {...r,variant:style,closed:false,points:[{x:-r.size/2,y:0},{x:r.size/2,y:0}]};
 if(kind==='bunting')return {...r,variant:style,closed:false,points:[{x:-2.5,y:0},{x:2.5,y:0}]};
 if(Object.hasOwn(dailyDefs,kind)||kind==='bench'||kind==='stall'||kind==='lantern')r.variant=style;
 if(Object.hasOwn(gardenSizes,kind)){
  r.variant=style;
  if(!['raised','herb','rain'].includes(kind))r.scale=[.72,1,1.23][style];
  return r;
 }
 if(blooms.includes(kind)){
  const span=[.58,.78,.95][style]*.3;
  return {...r,variant:style,closed:false,size:span*2,points:[{x:-span,y:0},{x:span,y:0}]};
 }
 if(kind==='oak'||kind==='shrub'){
  r.size=(kind==='oak'?[1.05,1.6,2.15]:[.48,.72,1.05])[style];
  r.variant=37+style;
 }else if(kind==='hedge'||kind==='flowers'){
  const shape=decorStyles[kind][style];
  for(const p of r.points){
   const t=p.x*2/r.size;
   p.y=shape==='Straight'?0:shape==='Wavy'?.34*Math.sin(t*3.6):.8*t*t;
  }
 }
 return r;
}

export function decorRecord(kind,x=0,y=0,turn=0){
 const size=lifeSizes[kind]?.[0]??({oak:1.6,shrub:.72,potager:3.6,flowers:4.8,hedge:4.8,corner:3.2}[kind]??5);
 const points=[];
 if(kind==='hedge'||kind==='flowers'){
  for(let i=-10;i<=10;i++){
   const t=i/10;
   points.push({x:t*size/2,y:kind==='hedge'?.55*t*t:.25*Math.sin(3*t)});
  }
 }else if(['rail','picket','stone','corner'].includes(kind)){
  points.push({x:-size/2,y:0},{x:size/2,y:0});
  if(kind==='corner')points.push({x:-1.1,y:.34},{x:-.59,y:.34});
 }
 return {kind,x,y,turn,scale:1,size,points,...(kind==='oak'||kind==='shrub'?{variant:37}:{})};
}
