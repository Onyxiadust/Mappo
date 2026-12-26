// persistence · validation
import {
  adjustableBed, royalCloth,
} from "../catalog/estates.js";
import {
  blooms, gardenSizes,
} from "../art/garden.js";
import {
  dailyDefs,
} from "../catalog/daily.js";
import {
  farmLine,
} from "../catalog/farms.js";
import {
  festivalKind, flagKind,
} from "../art/festival.js";
import {
  fortFit,
} from "../geometry/fortifications.js";
import {
  fortWall,
} from "../catalog/fortifications.js";
import {
  gateOK,
} from "../geometry/gates.js";
import {
  lampStyles,
} from "../art/lamps.js";
import {
  lifeSizes,
} from "../catalog/sizes.js";
import {
  nwCanvasFail,
} from "mappo:native";
import {
  streetSizes,
} from "../catalog/street.js";
import {
  validLine,
} from "../geometry/lines.js";
import {
  wildControl, wildLine,
} from "../catalog/wilderness.js";

export function validateDecorations(items){
 for(const o of items){
  const n=o.points.length;
  if((blooms.includes(o.kind)||Object.hasOwn(gardenSizes,o.kind))&&![0,1,2].includes(o.variant))nwCanvasFail('Invalid garden style.');
  if(blooms.includes(o.kind)&&!Object.hasOwn(o,'closed'))nwCanvasFail('Invalid flower border.');
  if(o.kind==='lantern'){
   if(Object.hasOwn(o,'variant')&&(!Number.isInteger(o.variant)||o.variant<0||o.variant>=lampStyles.length))nwCanvasFail('Invalid lantern style.');
  }else if(Object.hasOwn(streetSizes,o.kind)){
   const styles=Object.hasOwn(dailyDefs,o.kind)?dailyDefs[o.kind][3].length:o.kind==='stall'?3:o.kind==='bench'?2:0;
   if(styles?(!Number.isInteger(o.variant)||o.variant<0||o.variant>=styles):Object.hasOwn(o,'variant'))nwCanvasFail('Invalid street decoration style.');
  }
  if(adjustableBed(o.kind)?(o.size<1||o.size>10||!(o.depth>=1&&o.depth<=10)||n!==0):Object.hasOwn(o,'depth'))nwCanvasFail('Invalid bed dimensions.');
  for(const opt of ['density','deterioration'])if(Object.hasOwn(o,opt)&&(opt!==wildControl(o.kind)||!Number.isInteger(o[opt])))nwCanvasFail('Check the decoration slider.');
  if((wildLine(o.kind)||farmLine(o.kind))&&!Object.hasOwn(o,'closed'))nwCanvasFail('Draw at least two points.');
  if(o.fabric&&(!festivalKind(o.kind)||o.fabric.length!==(royalCloth(o.kind)||o.kind==='dyevat'?1:flagKind(o.kind)?2:3)||o.fabric.some(a=>!/^#[0-9a-fA-F]{6}$/.test(a))))nwCanvasFail('Invalid flag colors.');
  if(o.kind==='bunting'&&!Object.hasOwn(o,'closed'))nwCanvasFail('Bunting needs two or more points.');
  if(fortWall(o.kind)){
   if(!Object.hasOwn(o,'closed')||o.towers?.some(t=>!Number.isInteger(t.edge)||t.edge>=n-(o.closed?0:1)||!Number.isInteger(t.variant)))nwCanvasFail('Check the wall and tower locations.');
  }else if(['flip','corners','keep','towers'].some(key=>Object.hasOwn(o,key)))nwCanvasFail('Only defensive walls support these options.');
  if(!gateOK(o))nwCanvasFail('Invalid gate position.');
  if(Object.hasOwn(o,'closed')){
   if(fortWall(o.kind)&&validLine(o)&&!fortFit(o,o.points.map(p=>({x:p.x*o.scale,y:p.y*o.scale}))))nwCanvasFail('Leave more room between towers and gates.');
   if(!validLine(o))nwCanvasFail('Invalid decoration line.');
   continue;
  }
  if(n>32)nwCanvasFail('Invalid decoration shape.');
  if(Object.hasOwn(lifeSizes,o.kind)?n!==0||!adjustableBed(o.kind)&&o.size!==lifeSizes[o.kind][0]:['oak','shrub','potager'].includes(o.kind)?n||o.size>5:
   ['hedge','flowers'].includes(o.kind)?n<2||o.size>8||o.points.some(p=>Math.hypot(p.x,p.y)>10):
   n<2||n>4||Math.hypot(o.points[0].x-o.points[1].x,o.points[0].y-o.points[1].y)>513)
   nwCanvasFail('Invalid yard shape.');
 }
}
