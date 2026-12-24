// recovery · world-coordinator.js
import {
  dragCliffs, draggedPayload,
} from "../roads/cliffs.js";
import {
  nwBridgeJunctionFollowers, nwCoordFail, nwMovePoint,
} from "mappo:native";

export function nwCoordStageAccessRecovery(i){return (base,m)=>{
 const target=base.world.entities.find(e=>{m.spend();return e.id===i.targetId;});
 if(!target||!['building','road','junction'].includes(target.kind))nwCoordFail('unsupported lifecycle movement root','UNSUPPORTED_CAPABILITY');
 const junctions=new Set(target.kind==='road'?[target.payload.startId,target.payload.endId]:target.kind==='junction'?[target.id]:[]);
 const followers=nwBridgeJunctionFollowers(base.world,junctions,new Set([target.id]),m);for(const f of followers){m.spend();junctions.add(f.junctionId);}
 const move=p=>{m.spend();return nwMovePoint(p,i.dx,i.dy);};
 const records=base.world.entities.map(e=>{
  m.spend();const g=e.geometry;
  if(junctions.has(e.id))return {...e,geometry:{...g,position:move(g.position)}};
  if(e.id!==target.id)return e;
  if(e.kind==='building')return {...e,geometry:{...g,transform:move(g.transform)}};
  if(e.kind==='road'&&g.interior.length)return {...e,geometry:{...g,interior:g.interior.map(move)}};
  return e;
 });
 const cliffs=dragCliffs(target,base.world,m);
 if(cliffs.length){
  const es=new Map(records.map(e=>{m.spend();return [e.id,e]}));
  for(let k=0;k<records.length;k++){
   m.spend();const e=records[k],payload=draggedPayload(e,target,es,cliffs,m);
   if(payload!==e.payload)records[k]={...e,payload};
  }
 }
 return {...base,world:{...base.world,entities:records}};
};}
