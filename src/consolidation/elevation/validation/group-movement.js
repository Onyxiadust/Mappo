// group movement · world-group-delta.js
import {
  nwBridgeJunctionFollowers, nwCreateAuthority, nwGroupDeltaEqual, nwGroupDeltaFail, nwGroupDeltaIndex,
  nwGroupDeltaPush, nwGroupDeltaRepair, nwGroupDeltaSorted, nwGroupDeltaStationSemantics, nwMoveBentStation,
  nwNormalizeGroupIntent, nwPosePoint, nwRequireAuthority,
} from "mappo:native";
import {
  roadCliffs, terrainRoad,
} from "../roads/cliffs.js";

export function nwVerifyGroupMovementRecords(base,after,request,plan,reported,m,authorityBase,stagedNetworkOnly=false){
 const i=nwNormalizeGroupIntent(request,m),a=base.world,b=after.world,eq=(x,y)=>nwGroupDeltaEqual(x,y,m),strategy=plan?.strategy;
 if(!['direct','same-provider','alternate-provider'].includes(strategy))nwGroupDeltaFail('unsupported movement strategy');
 const fields=strategy==='alternate-provider'?['reassignments','strategy']:['strategy'];
 if(!eq(Object.keys(plan).sort(),fields))nwGroupDeltaFail('unexpected movement plan fields');
 if(!eq({...base,world:null},{...after,world:null})||!eq({...a,entities:null,relations:null},{...b,entities:null,relations:null}))nwGroupDeltaFail('metadata, allocation or policy changed');
 const old=nwGroupDeltaIndex(a.entities,m),next=nwGroupDeltaIndex(b.entities,m),edges=nwGroupDeltaIndex(a.relations,m),newEdges=nwGroupDeltaIndex(b.relations,m);
 if(old.size!==next.size||edges.size!==newEdges.size)nwGroupDeltaFail('unexpected lifecycle change');
 const selected=new Set(i.targetIds),junctions=new Set(),roads=new Set(),effects=new Map(),bindings=new Map(),connections=new Map(),affected=new Set(),repairGuards=new Set(),reassigned=[],handled=new Set();
 const mark=(r,action)=>{m.spend();effects.set(r.id,{id:r.id,kind:r.kind,action,actor:selected.has(r.id)?'manual':'automated'});};
 const shift=p=>{m.spend();const x=p.x+i.dx||0,y=p.y+i.dy||0;if(i.dx&&x===p.x||i.dy&&y===p.y)nwGroupDeltaFail('unrepresentable displacement');return {...p,x,y};};
 for(const id of selected){
  m.spend();const e=old.get(id);
  if(!e||!['parcel','building','junction','road','region','settlement'].includes(e.kind))nwGroupDeltaFail('invalid selected root: '+id);
  if(e.kind==='junction')junctions.add(id);
  if(e.kind==='road'){junctions.add(e.payload.startId);junctions.add(e.payload.endId);}
 }
 const stubFollowers=nwBridgeJunctionFollowers(a,junctions,selected,m,old),followerRoads=new Set(stubFollowers.map(f=>f.roadId));for(const f of stubFollowers){m.spend();junctions.add(f.junctionId);}
 const cliffs=junctions.size?roadCliffs(a,m):[];
 for(const e of old.values()){
  m.spend();const n=next.get(e.id);
  if(!n)nwGroupDeltaFail('missing entity: '+e.id);
  if(e.kind==='road'&&(junctions.has(e.payload.startId)||junctions.has(e.payload.endId))){roads.add(e.id);mark(e,selected.has(e.id)||followerRoads.has(e.id)?'translate':'reshape');}
  if(junctions.has(e.id)){
   if(e.kind!=='junction'||!eq({...e,geometry:{...e.geometry,position:shift(e.geometry.position)}},n))nwGroupDeltaFail('exact junction displacement differs: '+e.id);
   mark(e,'translate');continue;
  }
  if(selected.has(e.id)&&e.kind==='road'){
   if(!eq(terrainRoad({...e,geometry:{...e.geometry,interior:e.geometry.interior.map(shift)}},next,cliffs,m),n))nwGroupDeltaFail('exact road interior displacement differs: '+e.id);
   mark(e,'translate');continue;
  }
  if(selected.has(e.id)&&e.kind==='building'){
   if(!eq({...e,geometry:{...e.geometry,transform:shift(e.geometry.transform)}},n))nwGroupDeltaFail('exact building displacement differs: '+e.id);
   mark(e,'translate');continue;
  }
  if(selected.has(e.id)&&['parcel','region','settlement'].includes(e.kind)){
   const polygons=e.geometry.polygons.map(p=>{m.spend();return {outer:p.outer.map(shift),holes:p.holes.map(h=>h.map(shift))};});
   if(!eq({...e,geometry:{...e.geometry,polygons}},n))nwGroupDeltaFail('exact '+e.kind+' displacement differs: '+e.id);
   mark(e,'translate');continue;
  }
  if(e.kind!=='accessPath'&&!eq(roads.has(e.id)?terrainRoad(e,next,cliffs,m):e,n))nwGroupDeltaFail('unrelated entity changed: '+e.id);
 }
 for(const r of edges.values()){
  m.spend();if(!newEdges.has(r.id))nwGroupDeltaFail('missing relation: '+r.id);
  if(r.kind==='access-binding'){
   nwGroupDeltaPush(bindings,r.targetId,r,m);if(selected.has(r.sourceId))affected.add(r.targetId);
  }else if(r.kind==='connection'){
   nwGroupDeltaPush(connections,r.sourceId,r,m);if(roads.has(r.targetId))affected.add(r.sourceId);
  }
 }
 let repairs=0;
 for(const path of old.values()){
  m.spend();if(path.kind!=='accessPath')continue;
  const n=next.get(path.id);
  if(stagedNetworkOnly||!affected.has(path.id)){if(!eq(path,n))nwGroupDeltaFail('unrelated or staged path changed');continue;}
  if(!eq({...path,geometry:{...path.geometry,points:null}},{...n,geometry:{...n.geometry,points:null}}))nwGroupDeltaFail('path payload or geometry metadata changed');
  const bs=bindings.get(path.id)||[],cs=connections.get(path.id)||[];
  if(bs.length>1||cs.length>1||bs.length&&(!cs.length||bs[0].payload.providerPort.end===cs[0].payload.sourcePort.end))nwGroupDeltaFail('unsupported route topology');
  const binding=bs[0],edge=cs[0],moves=!!binding&&selected.has(binding.sourceId),provider=edge&&old.get(edge.targetId),roadMoves=!!provider&&roads.has(provider.id);
  const rigid=roadMoves&&(selected.has(provider.id)||!provider.geometry.interior.length)&&junctions.has(provider.payload.startId)&&junctions.has(provider.payload.endId);
  const co=moves&&rigid,repair=strategy!=='direct'&&!co&&(moves||roadMoves);
  const points=path.geometry.points;
  if(repair){
   if(!binding||!edge)nwGroupDeltaFail('repair requires exclusive complete route');
   const nr=newEdges.get(edge.id),road=next.get(nr.targetId);
   if(!eq(nwGroupDeltaStationSemantics(edge,m),nwGroupDeltaStationSemantics(nr,m)))nwGroupDeltaFail('unexpected repaired relation semantics');
   const providerChanged=nr.targetId!==edge.targetId,sideChanged=nr.payload.targetPort.side!==edge.payload.targetPort.side;
   const alternate=providerChanged||junctions.size===0&&sideChanged;
   if(alternate&&strategy!=='alternate-provider'||!alternate&&sideChanged)nwGroupDeltaFail('unauthorized provider or side change');
   nwGroupDeltaRepair(path,binding,edge,provider,road,next,moves,i,n,nr,m,junctions.size===0||strategy==='same-provider'&&road.geometry.interior.length>0,junctions.size===0?true:'moving-network');
   for(const id of [binding.id,provider.id,road.id]){m.spend();repairGuards.add(id);}
   if(!eq(path,n)){mark(path,'reshape');repairs++;}
   if(!eq(edge,nr)){mark(edge,'rebind');repairs++;}
   if(alternate)reassigned.push({connectionId:edge.id,roadId:road.id,side:nr.payload.targetPort.side,distance:nr.payload.targetPort.distance});
   handled.add(edge.id);continue;
  }
  let expected=points;
  if(moves){
   expected=co?points.map(shift):[...points];
   const consumer=next.get(binding.sourceId),port=consumer.payload.ports.find(p=>{m.spend();return p.key===binding.payload.entrance.key;});
   if(!port)nwGroupDeltaFail('missing entrance port');
   const k=binding.payload.providerPort.end==='start'?0:points.length-1;
   expected[k]={...points[k],...nwPosePoint(port.point,consumer.geometry.transform)};
   mark(path,'reshape');
  }
  if(!eq(expected,n.geometry.points))nwGroupDeltaFail('exact direct path displacement differs');
  if(edge&&roadMoves&&!co){
   const a=next.get(provider.payload.startId).geometry.position,b=next.get(provider.payload.endId).geometry.position;
   if(provider.geometry.interior.length||a.x!==b.x&&a.y!==b.y){
    const p=points[edge.payload.sourcePort.end==='start'?0:points.length-1],station=edge.payload.targetPort,distance=nwMoveBentStation(next.get(provider.id),next,p,station,m),nr=newEdges.get(edge.id);
    if(!eq({...edge,payload:{...edge.payload,targetPort:{...station,distance}}},nr))nwGroupDeltaFail('direct bent station delta differs');
    if(distance!==station.distance)mark(edge,'rebind');handled.add(edge.id);continue;
   }
   const dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy);
   if(!len)nwGroupDeltaFail('direct remap requires nondegenerate provider');
   const p=points[edge.payload.sourcePort.end==='start'?0:points.length-1],ux=dx/len,uy=dy/len,distance=(p.x-a.x)*ux+(p.y-a.y)*uy,station=edge.payload.targetPort,sign=station.side==='left'?1:-1,radius=provider.payload.width/2;
   if(distance<=0.001||distance>=len-0.001||Math.hypot(a.x+ux*distance-uy*radius*sign-p.x,a.y+uy*distance+ux*radius*sign-p.y)>0.001)nwGroupDeltaFail('direct station disconnected');
   const nr=newEdges.get(edge.id);
   if(!eq({...edge,payload:{...edge.payload,targetPort:{...station,distance}}},nr))nwGroupDeltaFail('direct station delta differs');
   if(distance!==station.distance)mark(edge,'rebind');handled.add(edge.id);
  }
 }
 for(const r of edges.values()){m.spend();if(!handled.has(r.id)&&!eq(r,newEdges.get(r.id)))nwGroupDeltaFail('unrelated relation changed: '+r.id);}
 if(strategy==='same-provider'&&!repairs)nwGroupDeltaFail('no repair effect');
 if(strategy==='alternate-provider'){
  if(!reassigned.length||!Array.isArray(plan.reassignments))nwGroupDeltaFail('missing alternate plan');
  // Plan uses path-ID ordering; compare exact row contents without relying
  // on builder enumeration, while rejecting duplicates and extra rows.
  const expected=nwGroupDeltaSorted(reassigned,m,x=>x.connectionId),actual=nwGroupDeltaSorted(plan.reassignments,m,x=>x.connectionId);
  if(!eq(expected,actual))nwGroupDeltaFail('alternate plan differs');
 }
 const authority=nwCreateAuthority(authorityBase.world,m),actual=nwGroupDeltaSorted(effects.values(),m);
 for(const f of stubFollowers)for(const id of [f.roadId,f.junctionId]){m.spend();nwRequireAuthority(authority,{id,actor:'automated',action:'translate'},{defaultAllowed:true,guard:true});}
 for(const id of selected){m.spend();const e=old.get(id);if(e.kind==='road'&&e.geometry.interior.length)nwRequireAuthority(authority,{id,actor:'manual',action:'reshape'},{defaultAllowed:true});}
 for(const e of actual){m.spend();nwRequireAuthority(authority,e,{defaultAllowed:true});}
 for(const r of edges.values()){
  m.spend();if(!effects.has(r.id)&&(effects.has(r.sourceId)||effects.has(r.targetId)))nwRequireAuthority(authority,{id:r.id,actor:'automated',action:'rebind'},{defaultAllowed:true,guard:true});
 }
 for(const id of repairGuards){m.spend();nwRequireAuthority(authority,{id,actor:'automated',action:'rebind'},{defaultAllowed:true,guard:true});}
 for(const row of reassigned){m.spend();nwRequireAuthority(authority,{id:row.connectionId,actor:'automated',action:'rebind'},{defaultAllowed:true,recordOverride:newEdges.get(row.connectionId)});}
 if(!eq(actual,reported))nwGroupDeltaFail('reported effect inventory differs');
 return actual;
}
