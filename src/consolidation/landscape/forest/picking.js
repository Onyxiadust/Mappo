// forest · picking
import {
  NW_SCATTER_SCENES, nwCreateStructureMeter, nwScatterStampBounds,
} from "mappo:native";
import {
  countryCoverage,
} from "../ground/coverage.js";
import {
  nwEvaluateScatter,
} from "./scatter.js";
import {
  nwWoodland,
} from "./stands.js";
import {
  r20CrownRadius, r20CrownSurvey,
} from "./crowns.js";

export function nwScatterPresentation(state,project,palette=null){
 if(!state||!project)return {instances:[],summary:{instances:0,candidates:0}};
 let cache=NW_SCATTER_SCENES.get(state);const previous=cache?.get(project);
 if(previous&&previous.palette===palette)return previous.data;
 const value=nwEvaluateScatter(state,project,nwCreateStructureMeter(),palette);
 if(Object.isFrozen(state)&&Object.isFrozen(project)){if(!cache){cache=new WeakMap();NW_SCATTER_SCENES.set(state,cache);}for(const row of value.instances)Object.freeze(row);Object.freeze(value.instances);cache.set(project,{palette,data:value});}
 r20CrownSurvey(nwWoodland(value.instances,state.sources,palette,null,project.world.entities),project);
 return value;
}

export function nwScatterDisplay(project,meter,amount=countryCoverage){
 let entities=null;
 const bounds=new Map();
 return i=>{
  if(i.appearance.kind!=='stamp')return {radius:r20CrownRadius(i,project,amount)};
  entities??=new Map(project.world.entities.map(e=>[e.id,e]));
  const def=entities.get(i.appearance.definitionId);
  if(!def.payload.imagePlacement?.warp)return {radius:i.radius,def,entities};
  if(!bounds.has(def))bounds.set(def,nwScatterStampBounds(def,entities,meter));
  const {radius,mesh}=bounds.get(def);
  return {radius:Math.ceil(radius*i.scale*1000)/1000,def,entities,mesh};
 };
}

export function nwScatterPick(instances,project,key,p,amount=countryCoverage){
 const display=nwScatterDisplay(project,nwCreateStructureMeter(),amount),distance=i=>Math.hypot(i.x-p.x,i.y-p.y);
 return instances.filter(i=>i.sourceKey===key&&distance(i)<=display(i).radius).sort((a,b)=>distance(a)-distance(b))[0]??null;
}
