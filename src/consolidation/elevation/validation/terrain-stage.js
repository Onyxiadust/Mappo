// terrain stage · world-land.js
import {
  fittedTerrain, terrainCopies, terrainStage,
} from "../editing/terrain-fit.js";
import {
  nwLandFail, nwLandId, nwRoadEditEq, nwTerrainAddition, nwTerrainEffect, nwTerrainEqual, nwTerrainPassenger,
  nwTerrainPassengerEffect,
} from "mappo:native";
import {
  nwTerrainChange, nwTerrainScope,
} from "./terrain-edit.js";
import {
  nwTerrainReservation,
} from "../persistence/slope-request.js";

export function nwTerrainVerify(before,after,i,res,reported,m){
 const raw=terrainStage(before,i,res,m);
 verifyTerrainStage(before,raw.project,i,res,raw.effects,m);
 const expected=fittedTerrain(before,raw,i,m);
 if(!nwRoadEditEq(expected.project,after,m)||!nwRoadEditEq(expected.effects,reported,m))
  nwLandFail('Terrain road replay mismatch','INTERNAL_VERIFICATION_DEFECT');
 return reported;
}

export function verifyTerrainStage(before,after,i,res,reported,m){
 const fail=()=>nwLandFail('terrain delta mismatch','INTERNAL_VERIFICATION_DEFECT');
 const a=before.world,b=after.world,plan=nwTerrainReservation(before,i,m);
 if(!nwTerrainEqual(plan,res,m)||(plan.addresses.length?!nwTerrainEqual(b.allocation,plan.allocation,m):b.allocation!==a.allocation))fail();
 const {target,ids,carried}=nwTerrainScope(a,i,m),id=nwLandId(plan,'terrain');
 if(before.schemaVersion!==after.schemaVersion||a.id!==b.id||a.name!==b.name||a.units!==b.units||a.coordinateSystem!==b.coordinateSystem||
    a.relations!==b.relations||a.policies!==b.policies)fail();
 let cursor=0;const effects=[];
 for(const prior of a.entities){
  m.spend();
  const part=carried?.get(prior.id);
  if(part){
   const next=nwTerrainPassenger(prior,i,part,m),actual=b.entities[cursor++];
   if(!actual||next.id!==actual.id||next.origin!==actual.origin||next.kind!==actual.kind||next.payload!==actual.payload||
      !nwTerrainEqual(next.geometry,actual.geometry,m)||Object.keys(next).length!==Object.keys(actual).length)fail();
   effects.push(nwTerrainPassengerEffect(prior,i,part));continue;
  }
  if(id||!ids.has(prior.id)){if(b.entities[cursor++]!==prior)fail();continue;}
  const expected=nwTerrainChange(prior,i,m);
  if(prior===target&&nwTerrainEqual(prior,expected,m))fail();
  if(expected&&!nwTerrainEqual(expected,b.entities[cursor++],m))fail();
  effects.push(nwTerrainEffect(prior.id,expected?'reshape':'retire'));
 }
 if(i.operation==='terrain-copy'){
  for(const e of terrainCopies(a,i,plan,m)){
   if(!nwTerrainEqual(e,b.entities[cursor++],m))fail();
   effects.push(nwTerrainEffect(e.id,'create',i));
  }
 }else if(id){
  if(!nwTerrainEqual(nwTerrainAddition(i,target,id,m),b.entities[cursor++],m))fail();
  effects.push(nwTerrainEffect(id,'create',i));
 }
 effects.sort((x,y)=>{m.spend();return x.id<y.id?-1:x.id>y.id?1:0;});
 if(cursor!==b.entities.length||!nwTerrainEqual(effects,reported,m))fail();
 return effects;
}
