// model · frame
import {
  freeYard,
} from "../persistence/ownership.js";
import {
  royalBase,
} from "../catalog/estates.js";
import {
  surveyParcelYards,
} from "../placement/survey.js";
import {
  yardAnchor, yardObject, yardRecord,
} from "./records.js";
import {
  yardSurveyKey,
} from "./survey-cache.js";

export const parcelYardCache=new WeakMap();

// Frame data belongs to a particular plan. Only generated rows can be
// shared across compatible plans. Re-read every saved row on each miss.
export let lastYardSurvey=null;

export function yardModel(plan,project,source,existing,appearance){
 let data=parcelYardCache.get(plan);
 if(data&&data.source===source&&data.project===project&&data.appearance===appearance)return data;
 const gardens=[],fences=[],life=[];
 const lots=new Map(),items=[];
 for(const a of plan.areas)if(a.kind==='parcel'&&a.polygons[0]?.outer.length)lots.set(a.id,{anchor:yardAnchor(a),rows:[]});
 for(const row of appearance?.objects??[]){
  const lot=lots.get(row.targetId);
  if(lot&&row.settings.yard){lot.rows=row.settings.yard;lot.saved=true;}
 }
 lots.set(freeYard,{anchor:{x:0,y:0},rows:[...(appearance?.decorations??[])],saved:true});
 const key=yardSurveyKey(plan,project,existing,appearance);
 const free=lots.get(freeYard).rows,manual=free.length;
 if(lastYardSurvey&&key.every((part,i)=>part===lastYardSurvey.key[i])){
  for(const [id,rows] of lastYardSurvey.generated)lots.get(id).rows=rows;
  for(const row of lastYardSurvey.wild)free.push(row);
 }else{
  const plants=surveyParcelYards(plan,project,existing,gardens,fences,life,lots,appearance);
  for(const o of [...fences,...gardens,...plants,...life]){
   const lot=lots.get(o.parcelId);
   if(lot&&!lot.saved)lot.rows.push(yardRecord(o,lot.anchor));
  }
  const generated=new Map();
  for(const [id,lot] of lots)if(!lot.saved)generated.set(id,lot.rows);
  lastYardSurvey={key,generated,wild:free.slice(manual)};
 }
 for(const [id,lot] of lots)lot.rows.forEach((r,i)=>items.push(yardObject(id,lot.anchor,r,i)));
 // Keep the original indices for map edits. Pick figures before their bases.
 if(items.some(i=>royalBase(i.r.kind)))items.sort((a,b)=>Number(royalBase(b.r.kind))-Number(royalBase(a.r.kind)));
 data={lots,items,project,source,appearance};
 parcelYardCache.set(plan,data);
 return data;
}
