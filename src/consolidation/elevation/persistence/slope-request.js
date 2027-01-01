// slope request · world-land.js
import {
  NW_LIMITS, nwLandArray, nwLandFail, nwLandFields, nwLandNumber, nwPlanAddresses,
} from "mappo:native";
import {
  nwTerrainScope,
} from "../validation/terrain-edit.js";

export const nwTerrainFields=Object.freeze({
 'terrain-ramp':['startId','endId','mode','width','interior'],
 'terrain-create':['name','parentId','deltaMm','polygons'],
 'terrain-slope':['targetId','slopePercent'],
 'terrain-height':['targetId','deltaMm'],
 'terrain-reshape':['targetId','polygons'],
 'terrain-transform':['targetId','pivotX','pivotY','dx','dy','angleDegrees','scaleX','scaleY'],
 'terrain-copy':['targetId','parentId','dx','dy'],
 'terrain-retire':['targetId']
});

export function nwTerrainRequest(q,m){
 const keys=['operation',...nwTerrainFields[q.operation]],values=nwLandFields(q,keys),i={};
 keys.forEach((k,index)=>{m.spend();i[k]=values[index];});
 for(const k of ['targetId','parentId','startId','endId'])if(Object.hasOwn(i,k)&&!(k==='parentId'&&i[k]===null)&&
  (typeof i[k]!=='string'||i[k].length>51||!/^e:[a-f0-9]{32}:[1-9][0-9]{0,15}$/.test(i[k])))nwLandFail('invalid band ID');
 if(Object.hasOwn(i,'name')&&(typeof i.name!=='string'||!i.name.trim()||i.name.length>256))nwLandFail('invalid band name');
 if(Object.hasOwn(i,'deltaMm')&&(!Number.isSafeInteger(i.deltaMm)||!i.deltaMm||Math.abs(i.deltaMm)>100000000))nwLandFail('invalid terrain rise');
 if(i.operation==='terrain-slope'&&(!Number.isInteger(i.slopePercent)||i.slopePercent<0||i.slopePercent>100))nwLandFail('Invalid terrain slope');
 if(i.operation==='terrain-ramp'){
  if(i.startId===i.endId||!['road','foot'].includes(i.mode)||!Number.isFinite(i.width)||i.width<.01||i.width>NW_LIMITS.coordinate)nwLandFail('invalid ramp endpoints, mode or width');
  i.interior=nwLandArray(i.interior,0,NW_LIMITS.path-2,v=>{m.spend();const [x,y]=nwLandFields(v,['x','y']);return Object.freeze({x:nwLandNumber(x),y:nwLandNumber(y),z:0});});
 }
 if(Object.hasOwn(i,'polygons')){
  i.polygons=nwLandArray(i.polygons,1,1,p=>{
   const [outer,holes]=nwLandFields(p,['outer','holes']);
   const points=nwLandArray(outer,3,NW_LIMITS.vertices,v=>{m.spend();const [x,y]=nwLandFields(v,['x','y']);return Object.freeze({x:nwLandNumber(x),y:nwLandNumber(y)});});
   return Object.freeze({outer:points,holes:nwLandArray(holes,0,0,()=>{})});
  });
 }
 for(const k of ['dx','dy','pivotX','pivotY','angleDegrees','scaleX','scaleY'])if(Object.hasOwn(i,k)){
  i[k]=nwLandNumber(i[k]);if(k.startsWith('scale')&&i[k]<=0)nwLandFail('positive scale required');
 }
 return Object.freeze(i);
}

export function nwTerrainReservation(base,i,m){
 const a=base.world.allocation;
 if(i.operation==='terrain-copy'){
  const {ids}=nwTerrainScope(base.world,i,m);
  return nwPlanAddresses(a,a.namespaces[0].namespace,Array.from(ids,id=>id===i.targetId?'terrain':'terrain:'+id),m);
 }
 return nwPlanAddresses(a,a.namespaces[0].namespace,['terrain-create','terrain-ramp'].includes(i.operation)?['terrain']:[],m);
}
