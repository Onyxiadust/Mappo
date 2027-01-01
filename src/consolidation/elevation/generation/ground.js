// ground · planning-ground.js
import {
  nwCreateStructureMeter, nwGeometryPointLocation, nwPrepareTerrainBands,
} from "mappo:native";
import {
  planningSteps,
} from "./topography.js";

export function nwPlanningGround(world,m=nwCreateStructureMeter()){
 const bands=[],water=[];
 for(const e of world.entities){
  m.spend();
  if(e.kind==='terrainBand')bands.push(e);
  if(e.kind==='waterBody')water.push(e);
 }
 const steps=planningSteps(bands),terrain=nwPrepareTerrainBands(steps,m);
 const wetAt=(point,meter=nwCreateStructureMeter())=>water.some(e=>nwGeometryPointLocation(point,e.geometry.polygons,meter)!=='outside');
 // Keep original order for the route search. The native support index sorts
 // its own rows, which can otherwise change route tie breaking.
 return Object.freeze({bands:Object.freeze(steps),water:Object.freeze(water),terrain,wetAt,
  at(point,meter=nwCreateStructureMeter()){
   const support=terrain.surface(point,meter);
   const wet=wetAt(point,meter);
   return Object.freeze({...support,wet});
  }});
}
