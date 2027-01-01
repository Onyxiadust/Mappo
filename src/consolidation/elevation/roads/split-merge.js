// split merge · world-road-edit.js
import {
  NW_LIMITS, nwBoundedStraightInterior, nwCompleteCarrierEdit, nwConstructRoadSplitPoint, nwCreateAuthority,
  nwInspectCrossroads, nwMoveRoadEnds, nwPlanAddresses, nwRepairReshapedRoadDependents, nwRequireAuthority,
  nwRoadCentreline, nwRoadEditFail, nwRoadEditKind, nwRoadEditScope, nwRoadReshapeEffects, nwRoadSegmentLength,
  nwValidateRelationships,
} from "mappo:native";
import {
  automaticJunction, landingToken,
} from "./automatic-landings.js";
import {
  nwRoadEditNew,
} from "./reconstruction.js";
import {
  roadCliffs, terrainRoad,
} from "./cliffs.js";
import {
  splitSurface,
} from "./climb-draft.js";

// Only newly built segments are keys. A fresh reconstruction on Apply
// records its own parents. No lineage is serialized with roads or effects.
export const roadSplitSources=new WeakMap();

export function nwNormalizeRoadEdit(q){
 if(!q||!['road-create','road-retire','junction-create','junction-retire','road-split','road-create-crossroads','road-merge','road-reshape','road-width','junction-weld','road-draw'].includes(q.operation))nwRoadEditFail('unsupported intent','UNSUPPORTED_CAPABILITY');
 if(q.operation==='road-draw'){
  const exact=(v,ks)=>v&&[Object.prototype,null].includes(Object.getPrototypeOf(v))&&Reflect.ownKeys(v).length===ks.length&&ks.every(k=>{const d=Object.getOwnPropertyDescriptor(v,k);return d?.enumerable&&Object.hasOwn(d,'value');});
  if(!exact(q,['operation','nodes','width'])||!Number.isFinite(q.width)||q.width<.01||q.width>NW_LIMITS.coordinate||!Array.isArray(q.nodes)||Object.getPrototypeOf(q.nodes)!==Array.prototype||q.nodes.length<1||q.nodes.length>12||Reflect.ownKeys(q.nodes).length!==q.nodes.length+1)nwRoadEditFail('road draw requires 1–12 exact nodes and positive width');
  const nodes=[];
  for(let k=0;k<q.nodes.length;k++){
   const d=Object.getOwnPropertyDescriptor(q.nodes,String(k)),p=d?.value;
   if(!d?.enumerable||!Object.hasOwn(d,'value'))nwRoadEditFail('invalid drawing node');
   if(exact(p,['junctionId'])&&typeof p.junctionId==='string'&&p.junctionId.length>0)nodes.push(Object.freeze({junctionId:p.junctionId}));
   else if(exact(p,['x','y'])&&[p.x,p.y].every(v=>Number.isFinite(v)&&Math.abs(v)<=NW_LIMITS.coordinate&&!Object.is(v,-0)))nodes.push(Object.freeze({x:p.x,y:p.y}));
   else nwRoadEditFail('drawing node requires exact XY or existing junction identity');
  }
  if(nodes.length===1&&nodes[0].junctionId)nwRoadEditFail('single existing junction is not a new edit');
  return Object.freeze({operation:'road-draw',nodes:Object.freeze(nodes),width:q.width});
 }
 if(q.operation==='junction-weld'){
  const keys=['operation','sourceId','targetId'];
  if(![Object.prototype,null].includes(Object.getPrototypeOf(q))||Reflect.ownKeys(q).length!==keys.length||!keys.every(k=>{const d=Object.getOwnPropertyDescriptor(q,k);return d?.enumerable&&Object.hasOwn(d,'value');})||typeof q.sourceId!=='string'||!q.sourceId||typeof q.targetId!=='string'||!q.targetId||q.sourceId===q.targetId)nwRoadEditFail('exact distinct junction weld intent fields required');
  return Object.freeze({operation:'junction-weld',sourceId:q.sourceId,targetId:q.targetId});
 }
 if(q.operation==='road-width'){
  const whole=Object.getOwnPropertyDescriptor(q,'wholeRoad')?.value===true;
  const keys=['operation','targetId','width',...(whole?['wholeRoad']:[])];
  if(![Object.prototype,null].includes(Object.getPrototypeOf(q))||Reflect.ownKeys(q).length!==keys.length||!keys.every(k=>{const d=Object.getOwnPropertyDescriptor(q,k);return d?.enumerable&&Object.hasOwn(d,'value');})||typeof q.targetId!=='string'||!q.targetId||!Number.isFinite(q.width)||q.width<0.01||q.width>NW_LIMITS.coordinate)nwRoadEditFail('exact road width intent with positive bounded metres required');
  return Object.freeze({operation:q.operation,targetId:q.targetId,width:q.width,...(whole?{wholeRoad:true}:{})});
 }
 if(q.operation==='road-reshape'){
  const keys=['operation','targetId','interior',...(Object.hasOwn(q,'allowAccessLoss')?['allowAccessLoss']:[])];
  const exact=(v,ks)=>v&&[Object.prototype,null].includes(Object.getPrototypeOf(v))&&Reflect.ownKeys(v).length===ks.length&&ks.every(k=>{const d=Object.getOwnPropertyDescriptor(v,k);return d?.enumerable&&Object.hasOwn(d,'value');});
  if(!exact(q,keys)||typeof q.targetId!=='string'||!q.targetId)nwRoadEditFail('exact road reshape intent fields required');
  if(Object.hasOwn(q,'allowAccessLoss')&&typeof q.allowAccessLoss!=='boolean')nwRoadEditFail('invalid access loss permission');
  const rows=q.interior;
  if(!Array.isArray(rows)||Object.getPrototypeOf(rows)!==Array.prototype||rows.length>NW_LIMITS.path-2||Reflect.ownKeys(rows).length!==rows.length+1)nwRoadEditFail('bounded interior point array required');
  const interior=[];
  for(let k=0;k<rows.length;k++){
   const d=Object.getOwnPropertyDescriptor(rows,String(k));
   if(!d?.enumerable||!Object.hasOwn(d,'value')||!exact(d.value,['x','y']))nwRoadEditFail('exact XY point required');
   const {x,y}=d.value;
   if(![x,y].every(n=>Number.isFinite(n)&&Math.abs(n)<=NW_LIMITS.coordinate&&!Object.is(n,-0)))nwRoadEditFail('finite interior coordinates in metres required');
   interior.push(Object.freeze({x,y}));
  }
  return Object.freeze({operation:q.operation,targetId:q.targetId,interior:Object.freeze(interior),...(q.allowAccessLoss===true?{allowAccessLoss:true}:{})});
 }
 if(q.operation==='road-merge'){
  const keys=['operation','targetId'];
  if(![Object.prototype,null].includes(Object.getPrototypeOf(q))||Reflect.ownKeys(q).length!==keys.length||!keys.every(k=>{const d=Object.getOwnPropertyDescriptor(q,k);return d?.enumerable&&Object.hasOwn(d,'value');})||typeof q.targetId!=='string'||!q.targetId)nwRoadEditFail('exact road merge intent fields required');
  return Object.freeze({operation:q.operation,targetId:q.targetId});
 }
 if(q.operation==='road-create-crossroads'){
  const keys=['operation','targetId','startId','endId','width'];
  if(![Object.prototype,null].includes(Object.getPrototypeOf(q))||Reflect.ownKeys(q).length!==keys.length||!keys.every(k=>{const d=Object.getOwnPropertyDescriptor(q,k);return d?.enumerable&&Object.hasOwn(d,'value');})||typeof q.targetId!=='string')nwRoadEditFail('exact crossroads intent fields required');
  const {startId,endId,width}=nwNormalizeRoadEdit({operation:'road-create',startId:q.startId,endId:q.endId,width:q.width});
  return Object.freeze({operation:q.operation,targetId:q.targetId,startId,endId,width});
 }
 if(q.operation==='road-split'){
  if(typeof q.targetId!=='string'||!Number.isFinite(q.distance)||q.distance<=0)nwRoadEditFail('selected road and positive split distance required');
  return Object.freeze({operation:q.operation,targetId:q.targetId,distance:q.distance});
 }
 if(q.operation==='road-retire'||q.operation==='junction-retire'){
  if(typeof q.targetId!=='string')nwRoadEditFail('select a '+nwRoadEditKind(q));
  return Object.freeze({operation:q.operation,targetId:q.targetId});
 }
 if(q.operation==='junction-create'){
  if(![q.x,q.y].every(v=>Number.isFinite(v)&&Math.abs(v)<=NW_LIMITS.coordinate))nwRoadEditFail('finite junction coordinates required');
  return Object.freeze({operation:q.operation,x:q.x||0,y:q.y||0});
 }
 if(typeof q.startId!=='string'||typeof q.endId!=='string'||q.startId===q.endId||!Number.isFinite(q.width)||q.width<0.01||q.width>NW_LIMITS.coordinate)nwRoadEditFail('distinct junctions and positive width required');
 return Object.freeze({operation:q.operation,startId:q.startId,endId:q.endId,width:q.width});
}

export function nwRoadSplitPlan(base,i,m){
 const w=base.world,es=new Map(),scopes=new Set();let waters=false;
 for(const e of w.entities){m.spend();es.set(e.id,e);if(e.kind==='waterBody'||e.kind==='bridgeSpan')waters=true;if(['region','settlement'].includes(e.kind))scopes.add(e.id);}
 const road=es.get(i.targetId);
 if(road?.kind!=='road')nwRoadEditFail('select a road','INVALID_INPUT');
 const points=nwRoadCentreline(road,es),lengths=[];
 let total=0;for(let k=0;k<points.length-1;k++){m.spend();const length=nwRoadSegmentLength(points[k],points[k+1]);lengths.push(length);total+=length;}
 const d=i.distance;
 if(!Number.isFinite(d)||d<=0.001||total-d<=0.001)nwRoadEditFail('split must be strictly inside road');
 let prefix=0,p=null,cut=null,firstInterior=null,secondInterior=null;
 for(let k=0;k<lengths.length;k++){
  m.spend();const end=prefix+lengths[k];
  if(d===end&&k<lengths.length-1){
   p=points[k+1];cut=end;firstInterior=points.slice(1,k+1);secondInterior=points.slice(k+2,-1);break;
  }
  if(d<end){
   const local=d-prefix,represented=nwConstructRoadSplitPoint(points[k],points[k+1],local,m);
   if(!represented)nwRoadEditFail('split position exceeds bounded numerical representation','GEOMETRIC_CONFLICT',{affectedRecordIds:[road.id]});
   p=represented.p;cut=prefix+represented.cut;firstInterior=points.slice(1,k+1);secondInterior=points.slice(k+1,-1);break;
  }
  prefix=end;
 }
 if(!p)nwRoadEditFail('split must be strictly inside road');
 const authority=nwCreateAuthority(w,m);
 for(const action of ['reshape','detach','connect'])nwRequireAuthority(authority,{id:road.id,actor:'manual',action},{guard:true});
 for(const id of [road.payload.startId,road.payload.endId])for(const action of ['detach','connect'])nwRequireAuthority(authority,{id,actor:'manual',action},{guard:true});
 for(const e of w.entities){m.spend();if(e.kind==='junction'&&e.geometry.position.x===p.x&&e.geometry.position.y===p.y)nwRoadEditFail('split coincides with existing junction','GEOMETRIC_CONFLICT',{affectedRecordIds:[road.id,e.id]});}
 for(const rule of w.policies.rules){
  m.spend();if(rule.targetId===road.id)nwRoadEditFail('policy-bearing road requires separate split policy','AUTHORITY_RESTRICTION',{affectedRecordIds:[road.id]});
  if(scopes.has(rule.targetId)&&rule.actor==='manual'&&['create','connect'].includes(rule.action)&&rule.decision==='deny')nwRoadEditFail('creation scope permission unresolved','AUTHORITY_RESTRICTION');
 }
 for(const l of w.policies.locks){m.spend();if(scopes.has(l.targetId))nwRoadEditFail('protected creation scope','AUTHORITY_RESTRICTION');}
 const changed=new Map();
 for(const rel of w.relations){
  m.spend();if(rel.sourceId!==road.id&&rel.targetId!==road.id)continue;
  if(rel.kind!=='connection'||rel.targetId!==road.id||rel.payload.targetPort.kind!=='roadStation')nwRoadEditFail('unsupported split relationship','UNSUPPORTED_CAPABILITY',{affectedRecordIds:[road.id,rel.id]});
  const station=rel.payload.targetPort.distance,path=es.get(rel.sourceId);
  if(path?.kind!=='accessPath'||Math.abs(station-cut)<=path.payload.width/2+0.001)nwRoadEditFail('split too close to access station','RELATIONSHIP_CONFLICT',{affectedRecordIds:[road.id,rel.id]});
  if(station>cut){
   nwRequireAuthority(authority,{id:rel.id,actor:'manual',action:'rebind'},{guard:true});
   nwRequireAuthority(authority,{id:path.id,actor:'manual',action:'rebind'},{guard:true});
   changed.set(rel.id,station-cut);
  }
 }
 const cliffs=roadCliffs(w,m),[start,end]=nwMoveRoadEnds(road,es);
 const half=(interior,a,b)=>{
  const copy={...road,geometry:{...road.geometry,interior}};
  if(['ordinary','ramp'].includes(road.payload.class))splitSurface(copy,a,b,cliffs,m);
  return copy.payload;
 };
 return {road,p,cut,firstInterior,secondInterior,changed,waters,head:half(firstInterior,start,p),tail:half(secondInterior,p,end)};
}

export function nwCrossroadsPlan(base,i,m){
 const w=base.world,es=new Map();for(const e of w.entities){m.spend();es.set(e.id,e);}
 const target=es.get(i.targetId);
 if(target?.kind!=='road'||target.geometry.interior.length)nwRoadEditFail('crossroads requires selected straight road','UNSUPPORTED_CAPABILITY');
 const create={operation:'road-create',startId:i.startId,endId:i.endId,width:i.width};
 nwRoadEditScope(base,create,m);
 const seed=nwPlanAddresses(w.allocation,w.allocation.namespaces[0].namespace,['road'],m),probe=nwRoadEditNew(create,seed);
 const detached={...base,world:{...w,allocation:seed.allocation,entities:[...w.entities,probe]}};
 const contacts=nwInspectCrossroads(detached,{roadIds:[target.id,probe.id],nearMetres:0},m).contacts;
 if(contacts.length!==1||!['x-crossing','t-junction'].includes(contacts[0].kind)||contacts[0].disposition!=='exact-witness')nwRoadEditFail('requires one exact T or X crossing','GEOMETRIC_CONFLICT',{affectedRecordIds:[target.id]});
 const p={...contacts[0].point,z:0},same=q=>q.x===p.x&&q.y===p.y;
 const a=es.get(target.payload.startId).geometry.position,b=es.get(target.payload.endId).geometry.position,c=es.get(i.startId).geometry.position,d=es.get(i.endId).geometry.position;
 const splitOld=!same(a)&&!same(b),splitNew=!same(c)&&!same(d),cut=Math.hypot(p.x-a.x,p.y-a.y),len=Math.hypot(b.x-a.x,b.y-a.y);
 if(splitOld&&(cut<=.01||len-cut<=.01)||splitNew&&(Math.hypot(p.x-c.x,p.y-c.y)<=.01||Math.hypot(p.x-d.x,p.y-d.y)<=.01))nwRoadEditFail('crossroads segment below split floor','GEOMETRIC_CONFLICT');
 const junctions=[];for(const e of w.entities){m.spend();if(e.kind==='junction'&&same(e.geometry.position))junctions.push(e.id);}
 if(junctions.length>1)nwRoadEditFail('ambiguous coincident junctions','GEOMETRIC_CONFLICT',{affectedRecordIds:[target.id]});
 const reuse=junctions[0]||null;
 if(!reuse&&(!splitOld||!splitNew))nwRoadEditFail('missing endpoint witness','INTERNAL_VERIFICATION_DEFECT');
 const authority=nwCreateAuthority(w,m);
 if(reuse)nwRequireAuthority(authority,{id:reuse,actor:'manual',action:'connect'},{guard:true});
 const changed=new Map();
 if(splitOld){
  for(const action of ['reshape','detach','connect'])nwRequireAuthority(authority,{id:target.id,actor:'manual',action},{guard:true});
  for(const id of [target.payload.startId,target.payload.endId])for(const action of ['detach','connect'])nwRequireAuthority(authority,{id,actor:'manual',action},{guard:true});
  for(const rule of w.policies.rules){m.spend();if(rule.targetId===target.id)nwRoadEditFail('policy-bearing road requires separate split policy','AUTHORITY_RESTRICTION',{affectedRecordIds:[target.id]});}
  for(const rel of w.relations){
   m.spend();if(rel.sourceId!==target.id&&rel.targetId!==target.id)continue;
   if(rel.kind!=='connection'||rel.targetId!==target.id||rel.payload.targetPort.kind!=='roadStation')nwRoadEditFail('unsupported crossroads relationship','UNSUPPORTED_CAPABILITY',{affectedRecordIds:[target.id,rel.id]});
   const station=rel.payload.targetPort.distance,path=es.get(rel.sourceId);
   if(path?.kind!=='accessPath'||Math.abs(station-cut)<=path.payload.width/2+.001)nwRoadEditFail('crossroads too close to access station','RELATIONSHIP_CONFLICT',{affectedRecordIds:[target.id,rel.id]});
   if(station>cut){
    nwRequireAuthority(authority,{id:rel.id,actor:'manual',action:'rebind'},{guard:true});
    nwRequireAuthority(authority,{id:path.id,actor:'manual',action:'rebind'},{guard:true});
    changed.set(rel.id,station-cut);
   }
  }
 }
 const keys=['new-road-a',...(splitNew?['new-road-b']:[]),...(splitOld?['old-road-tail']:[]),...(!reuse?['junction']:[])];
 return {target,p,reuse,splitOld,splitNew,changed,es,cliffs:roadCliffs(w,m),reservation:nwPlanAddresses(w.allocation,w.allocation.namespaces[0].namespace,keys,m)};
}

export function nwCrossroadsDelta(i,plan,res,m){
 const ids=Object.fromEntries(res.addresses.map(a=>[a.key,a.id])),j=plan.reuse||ids.junction,old=plan.target,entities=new Map(),relations=new Map(),effects=[];
 const create=record=>{entities.set(record.id,record);effects.push({id:record.id,kind:record.kind,action:'create',actor:'manual'});};
 if(!plan.reuse)create({id:j,kind:'junction',origin:'authored',geometry:{kind:'point',position:plan.p},payload:{}});
 if(plan.splitOld){
  entities.set(old.id,{...old,payload:{...old.payload,endId:j}});effects.push({id:old.id,kind:'road',action:'reshape',actor:'manual'});
  create({...old,id:ids['old-road-tail'],origin:'authored',payload:{...old.payload,startId:j}});
 }
 const make=(id,startId,endId)=>({id,kind:'road',origin:'authored',geometry:{kind:'path',interior:[]},payload:{startId,endId,width:i.width,class:'ordinary',rights:'public'}});
 create(make(ids['new-road-a'],i.startId,plan.splitNew?j:i.endId));
 if(plan.splitNew)create(make(ids['new-road-b'],j,i.endId));
 for(const [id,distance] of [...plan.changed].sort(([a],[b])=>{m.spend();return a<b?-1:a>b?1:0;})){
  m.spend();relations.set(id,{targetId:ids['old-road-tail'],distance});effects.push({id,kind:'connection',action:'rebind',actor:'manual'});
 }
 if(plan.cliffs.length){
  if(!plan.reuse)plan.es.set(j,entities.get(j));
  for(const [id,e] of entities){m.spend();entities.set(id,terrainRoad(e,plan.es,plan.cliffs,m));}
 }
 if(plan.splitOld)roadSplitSources.set(entities.get(ids['old-road-tail']),old.id);
 return {entities,relations,effects};
}

export function nwRoadMergePlan(base,i,m,retain=null){
 const w=base.world,es=new Map(),incident=[];let waters=false;
 for(const e of w.entities){m.spend();es.set(e.id,e);if(e.kind==='waterBody'||e.kind==='bridgeSpan')waters=true;if(e.kind==='road'&&[e.payload.startId,e.payload.endId].includes(i.targetId))incident.push(e);}
 const junction=es.get(i.targetId);
 if(junction?.kind!=='junction')nwRoadEditFail('select a junction');
 if(incident.length!==2)nwRoadEditFail('merge requires exactly two incident roads','RELATIONSHIP_CONFLICT',{affectedRecordIds:[junction.id]});
 // Deterministically retain an authored road in preference to a generated
 // one; otherwise prefer the canonical ID. Retire the other only by consent.
 incident.sort((a,b)=>{m.spend();return (a.origin==='authored'?0:1)-(b.origin==='authored'?0:1)||(a.id<b.id?-1:a.id>b.id?1:0);});
 if(retain&&incident[1].id===retain)incident.reverse();
 const [keep,drop]=incident,j=junction.id;
 if((!retain||!automaticJunction(junction))&&incident.some(r=>r.geometry.interior.length)||['width','rights'].some(k=>keep.payload[k]!==drop.payload[k])||(keep.payload.class!==drop.payload.class&&!incident.every(r=>['ordinary','ramp'].includes(r.payload.class))))nwRoadEditFail('merge requires straight roads with matching width, compatible types and identical rights','UNSUPPORTED_CAPABILITY',{affectedRecordIds:[keep.id,drop.id]});
 const prepend=keep.payload.startId===j,outerKeep=prepend?keep.payload.endId:keep.payload.startId,outerDrop=drop.payload.startId===j?drop.payload.endId:drop.payload.startId;
 const a=es.get(outerKeep).geometry.position,b=es.get(outerDrop).geometry.position,p=junction.geometry.position;
 const near=(r,end)=>(r.payload.startId===j?r.geometry.interior[0]:r.geometry.interior.at(-1))??end;
 if(outerKeep===outerDrop||!nwBoundedStraightInterior(near(keep,a),near(drop,b),p,m))nwRoadEditFail('merge requires a collinear non-overlapping chain within the numerical construction bound','GEOMETRIC_CONFLICT',{affectedRecordIds:[keep.id,drop.id,j]});
 function distanceToEnd(r,end){
  let prev=p,length=0;
  const path=r.geometry.interior.slice();
  if(r.payload.endId===j)path.reverse();
  for(const q of [...path,end]){m.spend();length+=Math.hypot(q.x-prev.x,q.y-prev.y);prev=q}
  return length;
 }
 const keepLength=distanceToEnd(keep,a),dropLength=distanceToEnd(drop,b);
 if(!(keepLength>=.01&&dropLength>=.01))nwRoadEditFail('merge segment below numerical floor','GEOMETRIC_CONFLICT');
 const startId=prepend?outerDrop:outerKeep,endId=prepend?outerKeep:outerDrop,reverseDrop=prepend?drop.payload.endId!==j:drop.payload.startId!==j;
 const authority=nwCreateAuthority(w,m);
 for(const [id,actions] of [[keep.id,['reshape','detach','connect']],[drop.id,['retire','detach']],[j,['retire','detach']],[outerKeep,['detach','connect']],[outerDrop,['detach','connect']]])for(const action of actions)nwRequireAuthority(authority,{id,actor:'manual',action},{guard:true});
 for(const r of w.policies.rules){m.spend();if([keep.id,drop.id,j].includes(r.targetId))nwRoadEditFail('policy-bearing road or junction requires separate merge policy','AUTHORITY_RESTRICTION',{affectedRecordIds:[r.targetId]});}
 const changes=new Map();
 for(const r of w.relations){
  m.spend();
  if(r.sourceId===j||r.targetId===j)nwRoadEditFail('junction has dependent relationships','RELATIONSHIP_CONFLICT',{affectedRecordIds:[j,r.id]});
  if(![keep.id,drop.id].includes(r.sourceId)&&![keep.id,drop.id].includes(r.targetId))continue;
  if(r.kind!=='connection'||![keep.id,drop.id].includes(r.targetId)||r.payload.targetPort.kind!=='roadStation'||es.get(r.sourceId)?.kind!=='accessPath')nwRoadEditFail('unsupported merge relationship','UNSUPPORTED_CAPABILITY',{affectedRecordIds:[r.id]});
  const loc=r.payload.targetPort;
  if(r.targetId===keep.id&&!prepend)continue;
  const distance=r.targetId===keep.id?dropLength+loc.distance:(prepend?0:keepLength)+(reverseDrop?dropLength-loc.distance:loc.distance);
  const side=r.targetId===drop.id&&reverseDrop?(loc.side==='left'?'right':'left'):loc.side;
  nwRequireAuthority(authority,{id:r.id,actor:'manual',action:'rebind'},{guard:true});
  nwRequireAuthority(authority,{id:r.sourceId,actor:'manual',action:'rebind'},{guard:true});
  changes.set(r.id,{...r,targetId:keep.id,payload:{...r.payload,targetPort:{...loc,distance,side}}});
 }
 const extra=drop.geometry.interior.slice();
 if(reverseDrop)extra.reverse();
 const interior=prepend?extra.concat(keep.geometry.interior):keep.geometry.interior.concat(extra);
 const retained=terrainRoad({...keep,geometry:{...keep.geometry,interior},payload:{...keep.payload,startId,endId}},es,roadCliffs(w,m),m);
 const effects=[{id:keep.id,kind:'road',action:'reshape',actor:'manual'},{id:drop.id,kind:'road',action:'retire',actor:'manual'},{id:j,kind:'junction',action:'retire',actor:'manual'},...[...changes.keys()].sort((a,b)=>{m.spend();return a<b?-1:a>b?1:0;}).map(id=>({id,kind:'connection',action:'rebind',actor:'manual'}))];
 return {keep,drop,j,retained,changes,effects,waters,bridgeRemap:{kind:'merge',keepId:keep.id,dropId:drop.id,keepLength,dropLength,prepend,reverseDrop},reservation:nwPlanAddresses(w.allocation,w.allocation.namespaces[0].namespace,[],m)};
}

export function nwBuildRoadMerge(base,i,res,plan,m,stage=null){
 const w=base.world,entities=[];
 for(const e of w.entities){m.spend();if(e.id!==plan.drop.id&&e.id!==plan.j)entities.push(e.id===plan.keep.id?plan.retained:e);}
 const relations=w.relations.map(r=>{m.spend();return plan.changes.get(r.id)||r;});
 const root={...base,world:{...w,entities,relations,allocation:res.allocation}},completion=plan.waters?nwCompleteCarrierEdit(base,root,m,plan.bridgeRemap):{project:root,effects:[]},project=completion.project,evidence=stage===landingToken?null:nwValidateRelationships(project,m);
 return {project,intent:i,effects:[...plan.effects,...completion.effects],evidence};
}

export function nwBuildRoadReshape(base,i,res,plan,m,landingStage=null){
 const w=base.world,repair=nwRepairReshapedRoadDependents(base,plan.target,plan.record,m);
 const entities=w.entities.map(e=>{m.spend();return e.id===plan.target.id?plan.record:repair.entityChanges.get(e.id)||e;});
 const relations=w.relations.map(r=>{m.spend();return repair.relationChanges.get(r.id)||r;});
 const project={...base,world:{...w,entities,relations,allocation:res.allocation}};
 const c=plan.waters?nwCompleteCarrierEdit(base,project,m):{project,effects:[]};return {project:c.project,intent:i,effects:[...nwRoadReshapeEffects(plan,repair,m),...c.effects],evidence:landingStage===landingToken?null:nwValidateRelationships(c.project,m)};
}
