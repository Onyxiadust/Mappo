// roads · finishes
import {
  nwEmptyCanvas,
} from "mappo:native";

export const r17Names={auto:'Automatic',track:'Cart track',gravel:'Gravel road',cobbles:'Old cobbles',dressed:'Dressed stone',classic:'Original paving'};

export const r17Hints={auto:'Follows road width, nearby buildings and settlement edges.',track:'Bare earth with wagon ruts and a grassy centre.',gravel:'Compacted stone chips with loose edges.',cobbles:'Rounded stones for a well-used village street.',dressed:'Cut limestone with a dark border for main streets.',classic:'The original rectangular stone paving.'};

export const r17Default=Object.freeze({surface:'auto',weathering:28});

export const r17Plans=new WeakMap(),r17ByState=new WeakMap();

export function r17Overrides(state){
 if(!state)return null;
 let map=r17ByState.get(state);
 if(!map){
  map=new Map();
  for(const o of state.objects??[])if(o.settings?.roadFinish)map.set(o.targetId,o.settings.roadFinish);
  r17ByState.set(state,map);
 }
 return map;
}

export function r17WithFinish(canvas,ids,value){
 const base=canvas??nwEmptyCanvas(),objects=[],pending=new Set(ids);
 const store=value.surface!=='auto'||value.weathering!==r17Default.weathering;
 for(const row of base.objects){
  if(!pending.delete(row.targetId)){objects.push(row);continue}
  const settings={...row.settings};
  if(store)settings.roadFinish={...value};else delete settings.roadFinish;
  if(Object.keys(settings).length)objects.push({targetId:row.targetId,settings});
 }
 if(store)for(const targetId of pending)objects.push({targetId,settings:{roadFinish:{...value}}});
 return {...base,objects};
}
