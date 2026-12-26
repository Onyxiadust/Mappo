// cliffs · world-transformation.js
import {
  NW_TERRAIN_ADMISSION, nwMoveRoadEnds,
} from "mappo:native";
import {
  continuousRoadBand,
} from "../validation/terrain-occupancy.js";
import {
  splitSurface,
} from "./climb-draft.js";

export function roadCliffs(w,m){
 return NW_TERRAIN_ADMISSION?w.entities.filter(e=>{m.spend();return e.kind==='terrainBand'&&!continuousRoadBand(e)}):[];
}

export function terrainRoad(road,es,cliffs,m){
 if(!cliffs.length||road.kind!=='road'||!['ordinary','ramp'].includes(road.payload.class))return road;
 const copy={...road};
 splitSurface(copy,...nwMoveRoadEnds(road,es),cliffs,m);
 return copy.payload===road.payload?road:copy;
}

export function draggedPayload(road,target,es,cliffs,m){
 const p=road.payload;
 const roots=target.kind==='road'?[target.payload.startId,target.payload.endId]:[target.id];
 if(road.kind!=='road'||(!roots.includes(p.startId)&&!roots.includes(p.endId))||
    !['ordinary','ramp'].includes(p.class)||!cliffs.length)return p;
 return terrainRoad({...es.get(road.id),payload:p},es,cliffs,m).payload;
}

export function dragCliffs(target,world,m){
 return ['junction','road'].includes(target.kind)&&NW_TERRAIN_ADMISSION?
 world.entities.filter(e=>{m.spend();return e.kind==='terrainBand'&&!continuousRoadBand(e)}):[];
}
