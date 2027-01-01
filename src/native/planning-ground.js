// RU-02. Physical support is independent of which generator owns the draft.
import {nwPrepareTerrainBands,nwGeometryPointLocation} from './engine/world-geometry.js';
import {nwCreateStructureMeter,nwWorldCapacity} from './engine/world-structure.js';

export function nwPlanningGround(world,m=nwCreateStructureMeter()){
 const bands=[],water=[];
 for(const e of world.entities){
  m.spend();
  if(e.kind==='terrainBand')bands.push(e);
  if(e.kind==='waterBody')water.push(e);
 }
 const terrain=nwPrepareTerrainBands(bands,m);
 const wetAt=(point,meter=nwCreateStructureMeter())=>water.some(e=>nwGeometryPointLocation(point,e.geometry.polygons,meter)!=='outside');
 // Keep original order for the route search. The native support index sorts
 // its own rows, which can otherwise change route tie breaking.
 return Object.freeze({bands:Object.freeze(bands),water:Object.freeze(water),terrain,wetAt,
  at(point,meter=nwCreateStructureMeter()){
   const support=terrain.surface(point,meter);
   const wet=wetAt(point,meter);
   return Object.freeze({...support,wet});
  }});
}

export function nwPlanCapacity(world,entities=0,relations=0,stage='Plan'){
 if(![entities,relations].every(n=>Number.isSafeInteger(n)&&n>=0))throw Error('Invalid planning allowance.');
 const limits=nwWorldCapacity(world);
 const freeEntities=limits.entities-world.entities.length,freeRelations=limits.relations-world.relations.length;
 if(entities>freeEntities||relations>freeRelations)
  throw Error(stage+' needs '+entities+' more entities and '+relations+' relationships. Remaining capacity is '+freeEntities+' entities and '+freeRelations+' relationships. Reduce the request or free space.');
 return Object.freeze({entities:world.entities.length,relations:world.relations.length,freeEntities,freeRelations});
}

// A terrace property uses a parcel, a main building and a path, with two
// ownership links, access and connection. Check wings separately at placement.
export function nwReserveProperties(world,n,extra=0,links=0){
 return nwPlanCapacity(world,3*n+extra,4*n+links,'Property plan');
}

export function nwPlanningBlocks(world){
 const ids=new Set([...world.policies.locks,...world.policies.rules.filter(r=>r.decision==='deny')].map(r=>r.targetId));
 for(const r of world.relations)if(ids.has(r.id)){ids.add(r.sourceId);ids.add(r.targetId);}
 return ids;
}
