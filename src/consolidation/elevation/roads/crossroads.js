import {roadSplitSources} from "./split-merge.js";
// crossroads · world-crossroads.js
import {
  landingToken,
} from "./automatic-landings.js";
import {
  nwAccessGroupReassign, nwBoundedStraightInterior, nwCompleteCarrierEdit, nwCreateAuthority, nwCreateStructureMeter,
  nwCrossroadsCompare, nwCrossroadsEqual, nwCrossroadsFail, nwCrossroadsOn, nwCrossroadsSame, nwGeometrySegmentsNear,
  nwIsEngineRefusal, nwMoveBentStation, nwPlanAddresses, nwRepairCrossroadsAccess, nwRequireAuthority,
  nwRetainRoadStation, nwRoadCentreline, nwRoadSegmentLength, nwSurveyDrawCrossroads, nwSurveyStagedCrossroads,
  nwValidateExclusiveAccessRoute, nwValidateRelationships, nwValidateStructure,
} from "mappo:native";
import {
  roadCliffs, terrainRoad,
} from "./cliffs.js";
import {
  splitSurface,
} from "./climb-draft.js";

export function nwPlanJunctionWeld(base,request,m=nwCreateStructureMeter()){
 const fields=['sourceId','targetId'];
 if(!request||![Object.prototype,null].includes(Object.getPrototypeOf(request))||Reflect.ownKeys(request).length!==2||!fields.every(k=>{const d=Object.getOwnPropertyDescriptor(request,k);return d?.enumerable&&Object.hasOwn(d,'value')&&typeof d.value==='string';})||request.sourceId===request.targetId)nwCrossroadsFail('distinct source and destination junction IDs required');
 const w=base.world,es=new Map(),incident=[];let waters=false;
 nwValidateStructure(base,m);
 for(const e of w.entities){m.spend();es.set(e.id,e);if(e.kind==='bridgeSpan'||e.kind==='waterBody')waters=true;if(e.kind==='road'&&(e.payload.startId===request.sourceId||e.payload.endId===request.sourceId))incident.push(e);}
 const source=es.get(request.sourceId),target=es.get(request.targetId);
 if(source?.kind!=='junction'||target?.kind!=='junction')nwCrossroadsFail('source and target must be existing junctions');
 if(!incident.length)nwCrossroadsFail('weld requires at least one source incident road','CANDIDATE_UNSUPPORTED');
 const affected=new Set([source.id,...incident.map(e=>e.id)]);
 // Retiring an identity with scoped policies or dependencies is a
 // separate design problem; never silently discard a rule or relation.
 for(const r of w.policies.rules){m.spend();if(r.targetId===source.id)nwCrossroadsFail('source junction has explicit policy','AUTHORITY_RESTRICTION');}
 for(const r of w.policies.locks){m.spend();if(r.targetId===source.id)nwCrossroadsFail('source junction is protected','AUTHORITY_RESTRICTION');}
 for(const r of w.relations){m.spend();if(affected.has(r.sourceId)||affected.has(r.targetId))nwCrossroadsFail('dependent source or incident road requires separate weld admission','CANDIDATE_UNSUPPORTED');}
 const authority=nwCreateAuthority(w,m),guard=(id,action)=>nwRequireAuthority(authority,{id,actor:'manual',action},{guard:true});
 guard(source.id,'retire');guard(source.id,'detach');guard(target.id,'connect');
 const cliffs=roadCliffs(w,m),replacements=new Map(),effects=[];
 for(const road of incident){
  m.spend();
  const atStart=road.payload.startId===source.id,other=atStart?road.payload.endId:road.payload.startId;
  if(other===target.id)nwCrossroadsFail('weld would produce a self-loop','GEOMETRIC_CONFLICT');
  // Other endpoint and all interior points keep exact identity/geometry.
  // Full geometry validation later rejects duplicate edges, overlap,
  // degenerate segments, building conflicts and unresolved crossings.
  for(const action of ['reshape','detach','connect'])guard(road.id,action);
  guard(other,'connect');guard(other,'detach');
  const payload={...road.payload,[atStart?'startId':'endId']:target.id};
  replacements.set(road.id,terrainRoad({...road,payload},es,cliffs,m));
  effects.push({id:road.id,kind:'road',action:'reshape',actor:'manual'});
 }
 effects.push({id:source.id,kind:'junction',action:'retire',actor:'manual'});
 effects.sort((a,b)=>{m.spend();return nwCrossroadsCompare(a.id,b.id);});
 return {sourceId:source.id,targetId:target.id,replacements,effects,waters};
}

export function nwBuildJunctionWeld(base,request,m=nwCreateStructureMeter(),landingStage=null){
 const plan=nwPlanJunctionWeld(base,request,m),entities=[];
 for(const e of base.world.entities){m.spend();if(e.id!==plan.sourceId)entities.push(plan.replacements.get(e.id)||e);}
 const root={...base,world:{...base.world,entities}},c=plan.waters?nwCompleteCarrierEdit(base,root,m,{kind:'weld',sourceId:request.sourceId,targetId:request.targetId}):{project:root,effects:[]},project=c.project,evidence=landingStage===landingToken?null:nwValidateRelationships(project,m);
 return {project,effects:[...plan.effects,...c.effects],evidence};
}

export function nwForgePlan(base,staged,m,drawingIds=null){
 if(drawingIds!==null&&base!==staged)nwCrossroadsFail('drawing forge requires one detached root','INTERNAL_VERIFICATION_DEFECT');
 const survey=drawingIds===null?nwSurveyStagedCrossroads(base,staged,m,true):nwSurveyDrawCrossroads(staged,drawingIds,m);
 if(survey.blockedContactIndices.length||!survey.sites.length||survey.sites.some(s=>!['exact-site','bounded-site'].includes(s.disposition))){
  const blocked=survey.blockedContactIndices.map(i=>survey.contacts[i]),ambiguous=survey.sites.filter(s=>!['exact-site','bounded-site'].includes(s.disposition)),reasons=[...new Set([...blocked.map(c=>c.disposition),...ambiguous.map(s=>s.disposition)])];
  const affectedRecordIds=[...new Set([...blocked,...ambiguous].flatMap(c=>c.roadIds))].slice(0,32);
  nwCrossroadsFail('forge requires one unambiguous exact site or bounded crossing with no unresolved contacts'+(reasons.length?': '+reasons.join(', '):': no crossing site'),'CANDIDATE_UNSUPPORTED',{affectedRecordIds});
 }
 const w=staged.world,es=new Map(),old=new Map(),scopes=new Set();
 for(const e of base.world.entities){m.spend();old.set(e.id,e);if(['region','settlement'].includes(e.kind))scopes.add(e.id);}
 for(const e of w.entities){m.spend();es.set(e.id,e);}
 // DC-2 accepts geometry-only staging: no new/removed records, policy,
 // allocation, relationship or non-geometric payload changes. Root intent
 // and root effect authorization remain the calling operation's duty.
 if(old.size!==es.size||!nwCrossroadsEqual({...base,world:null},{...staged,world:null},m)||!nwCrossroadsEqual({...base.world,entities:null},{...w,entities:null},m))nwCrossroadsFail('forge requires unchanged staged metadata and identity inventory','CANDIDATE_UNSUPPORTED');
 for(const [id,e] of es){
  m.spend();const prior=old.get(id);
  if(!prior||!nwCrossroadsEqual({...prior,geometry:null},{...e,geometry:null},m)||!['road','junction'].includes(e.kind)&&!nwCrossroadsEqual(prior,e,m))nwCrossroadsFail('forge requires road/junction-only geometric staging','CANDIDATE_UNSUPPORTED');
 }
 const authority=nwCreateAuthority(base.world,m),guard=(id,action)=>nwRequireAuthority(authority,{id,actor:'automated',action},{guard:true,defaultAllowed:true});
 const splits=new Map(),keys=[],sites=[];
 for(const [index,site] of survey.sites.entries()){
  m.spend();const point={...site.point,z:0},reuse=site.junctionIds[0]||null,key='junction:'+index;
  sites.push({point,reuse,key});
  if(reuse)guard(reuse,'connect');else keys.push(key);
  for(const id of site.roadIds){
   m.spend();const road=es.get(id),points=nwRoadCentreline(road,es);
   if(nwCrossroadsSame(points[0],point)||nwCrossroadsSame(points.at(-1),point)){
    const endpoint=nwCrossroadsSame(points[0],point)?road.payload.startId:road.payload.endId;
    if(endpoint!==reuse)nwCrossroadsFail('incompatible terminal identity','INTERNAL_VERIFICATION_DEFECT');
    guard(id,'connect');continue;
   }
   let cut=null;
   if(site.disposition==='bounded-site'){
    const contact=survey.contacts[site.contactIndices[0]],segment=contact.segmentIndices[contact.roadIds.indexOf(id)];
    if(!Number.isInteger(segment)||!points[segment+1]||!nwBoundedStraightInterior(points[segment],points[segment+1],point,m))nwCrossroadsFail('missing bounded split witness','INTERNAL_VERIFICATION_DEFECT');
    cut={segment,vertex:false,point,index};
   }
   for(let i=1;!cut&&i<points.length;i++){
    m.spend();
    if(nwCrossroadsSame(points[i],point)){cut={segment:i-1,vertex:true,point,index};break;}
    if(!nwCrossroadsSame(points[i-1],point)&&nwCrossroadsOn(point,points[i-1],points[i],m)){
     cut={segment:i-1,vertex:false,point,index};break;
    }
   }
   if(!cut)nwCrossroadsFail('missing exact split witness','INTERNAL_VERIFICATION_DEFECT');
   let split=splits.get(id);
   if(!split){
    for(const action of ['reshape','detach','connect','create'])guard(id,action);
    for(const endpoint of [road.payload.startId,road.payload.endId])for(const action of ['detach','connect'])guard(endpoint,action);
    split={road,points,cuts:[]};splits.set(id,split);
   }
   split.cuts.push(cut);keys.push('tail:'+id+':'+index);
  }
 }
 if(!splits.size)nwCrossroadsFail('site has no road interior to split','INTERNAL_VERIFICATION_DEFECT');
 // No unreviewed policy or relationship inheritance into a fresh fragment.
 // Match the conservative scope rule of the existing explicit split,
 // using the automated actor for topology companions.
 for(const r of base.world.policies.rules){
  m.spend();if(splits.has(r.targetId)||scopes.has(r.targetId)&&r.actor==='automated'&&['create','connect'].includes(r.action)&&r.decision==='deny')nwCrossroadsFail('policy-bearing split or unresolved creation scope','AUTHORITY_RESTRICTION');
 }
 for(const l of base.world.policies.locks){m.spend();if(scopes.has(l.targetId))nwCrossroadsFail('protected creation scope','AUTHORITY_RESTRICTION');}
 const moved=new Set(survey.roadIds),changed=new Set([...moved,...splits.keys()]),stationEdges=[],bindings=new Map(),connections=new Map(),otherPathRelations=new Set();
 const append=(map,id,r)=>{m.spend();const rows=map.get(id)||[];rows.push(r);map.set(id,rows);};
 for(const r of w.relations){
  m.spend();
  if(r.kind==='access-binding')append(bindings,r.targetId,r);
  else if(r.kind==='connection')append(connections,r.sourceId,r);
  else for(const id of [r.sourceId,r.targetId]){m.spend();if(es.get(id)?.kind==='accessPath')otherPathRelations.add(id);}
  if(!changed.has(r.sourceId)&&!changed.has(r.targetId))continue;
  if(r.kind==='connection'&&r.payload.targetPort.kind==='roadStation'&&changed.has(r.targetId)&&es.get(r.sourceId)?.kind==='accessPath'){stationEdges.push(r);continue;}
  nwCrossroadsFail('dependent road requires infrastructure reconciliation','CANDIDATE_UNSUPPORTED');
 }
 // Existing CW obstruction inventory: only actual changed-road corridor
 // contact can expand the access closure to a stationary other provider.
 const movingRoads=[...moved].map(id=>{m.spend();const r=es.get(id);return {r,points:nwRoadCentreline(r,es)};});
 for(const [id,rows] of connections){
  m.spend();if(rows.some(r=>{m.spend();return changed.has(r.targetId);}))continue;
  const path=es.get(id),pp=path.geometry.points;let hit=false;
  for(const {r,points:rp} of movingRoads){
   m.spend();const radius=path.payload.width/2+r.payload.width/2;
   for(let i=1;i<pp.length&&!hit;i++)for(let j=1;j<rp.length&&!hit;j++){m.spend();hit=nwGeometrySegmentsNear(pp[i-1],pp[i],rp[j-1],rp[j],radius,m);}
   if(hit)break;
  }
  if(hit){if(rows.length!==1)nwCrossroadsFail('obstructed route requires exclusive terminal','CANDIDATE_UNSUPPORTED');stationEdges.push(rows[0]);}
 }
 const reservation=nwPlanAddresses(w.allocation,w.allocation.namespaces[0].namespace,keys,m),ids=new Map(reservation.addresses.map(a=>[a.key,a.id]));
 const junctionIds=sites.map(s=>{m.spend();return s.reuse||ids.get(s.key);}),replacements=new Map(),created=[],effects=[],spans=new Map(),relationChanges=new Map();
 const create=e=>{created.push(e);effects.push({id:e.id,kind:e.kind,action:'create',actor:'automated'});};
 for(const [i,s] of sites.entries()){m.spend();if(!s.reuse)create({id:junctionIds[i],kind:'junction',origin:'authored',geometry:{kind:'point',position:s.point},payload:{}});}
 const splitCliffs=roadCliffs(w,m);
 for(const [id,{road,points,cuts}] of splits){
  let from=points[0];
  m.spend();
  // Sort by directed position on the original polyline. Within a segment
  // compare its dominant coordinate, never round cumulative arclength.
  cuts.sort((a,b)=>{
   m.spend();if(a.segment!==b.segment)return a.segment-b.segment;
   const p=points[a.segment],q=points[a.segment+1],axis=Math.abs(q.x-p.x)>=Math.abs(q.y-p.y)?'x':'y';
   return (a.point[axis]-b.point[axis])*Math.sign(q[axis]-p[axis]);
  });
  let begin=1,startId=road.payload.startId,fragmentId=id,prefix=0,segment=0;
  const fragments=[];spans.set(id,fragments);
  for(const cut of cuts){
   m.spend();const end=cut.segment+1,interior=points.slice(begin,end);m.spend(1+interior.length);
   const fragment={...road,id:fragmentId,origin:fragmentId===id?road.origin:'authored',geometry:{...road.geometry,interior},payload:{...road.payload,startId,endId:junctionIds[cut.index]}};
   if(fragmentId!==id)roadSplitSources.set(fragment,id);
   else if(roadSplitSources.has(road))roadSplitSources.set(fragment,roadSplitSources.get(road));
   splitSurface(fragment,from,cut.point,splitCliffs,m);from=cut.point;
   if(fragmentId===id){replacements.set(id,fragment);effects.push({id,kind:'road',action:'reshape',actor:'automated'});}else create(fragment);
   while(segment<cut.segment){m.spend();prefix+=Math.hypot(points[segment+1].x-points[segment].x,points[segment+1].y-points[segment].y);segment++;}
   const distance=prefix+Math.hypot(cut.point.x-points[segment].x,cut.point.y-points[segment].y);
   fragments.push({road:fragment,end:distance});
   begin=end+(cut.vertex?1:0);startId=junctionIds[cut.index];fragmentId=ids.get('tail:'+id+':'+cut.index);
  }
  const interior=points.slice(begin,-1);m.spend(1+interior.length);
  const tail={...road,id:fragmentId,origin:'authored',geometry:{...road.geometry,interior},payload:{...road.payload,startId}};
  splitSurface(tail,from,points.at(-1),splitCliffs,m);
  roadSplitSources.set(tail,id);
  create(tail);fragments.push({road:tail,end:Infinity});
 }
 // The same original directed station selects exactly one continuation.
 // The existing station-retention kernel proves its physical terminal;
 // full relationship validation proves path clearance and span.
 const finalEntities=new Map(es);
 for(const e of replacements.values()){m.spend();finalEntities.set(e.id,e);}
 for(const e of created){m.spend();finalEntities.set(e.id,e);}
 // Splitting a carrier at a dry island retains the crossing identity. Remap
 // the directed metre interval across the actual continuing road fragments;
 // final physical validation still proves every dry join and wet corridor.
 for(const bridge of es.values()){
  m.spend();if(bridge.kind!=='bridgeSpan'||!bridge.geometry.intervals.some(a=>{m.spend();return spans.has(a.carrierId);}))continue;
  guard(bridge.id,'reshape');const intervals=[];
  for(const a of bridge.geometry.intervals){
   m.spend();const fragments=spans.get(a.carrierId);if(!fragments){intervals.push(a);continue;}
   const lo=Math.min(a.fromDistance,a.toDistance),hi=Math.max(a.fromDistance,a.toDistance),parts=[];let begin=0;
   for(const f of fragments){
    m.spend();const points=nwRoadCentreline(f.road,finalEntities);let length=0;for(let k=1;k<points.length;k++){m.spend();length+=nwRoadSegmentLength(points[k-1],points[k]);}
    const left=Math.max(lo,begin),right=Math.min(hi,f.end);
    if(left<right)parts.push({carrierId:f.road.id,fromDistance:left===begin?0:left-begin,toDistance:right===f.end?length:right-begin});
    begin=f.end;
   }
   if(a.fromDistance>a.toDistance){parts.reverse();for(const p of parts){m.spend();[p.fromDistance,p.toDistance]=[p.toDistance,p.fromDistance];}}
   intervals.push(...parts);
  }
  const next={...bridge,geometry:{...bridge.geometry,intervals}};replacements.set(bridge.id,next);finalEntities.set(bridge.id,next);effects.push({id:bridge.id,kind:'bridgeSpan',action:'reshape',actor:'automated'});
 }
 let drawingAuthority=null;
 stationEdges.sort((a,b)=>{m.spend();return nwCrossroadsCompare(a.id,b.id);});
 for(const edge of stationEdges){
  m.spend();const locator=edge.payload.targetPort,path=es.get(edge.sourceId),fragments=spans.get(edge.targetId)||[{road:finalEntities.get(edge.targetId),end:Infinity}];
  const bs=bindings.get(path.id)||[],cs=connections.get(path.id)||[],binding=bs[0],exclusive=bs.length===1&&cs.length===1&&binding.payload.providerPort.end!==edge.payload.sourcePort.end&&!otherPathRelations.has(path.id);
  let chosen=null,station=null,points=path.geometry.points;
  try{
   if(!moved.has(edge.targetId)){
    for(const span of fragments){
     m.spend();
     if(Math.abs(locator.distance-span.end)<=path.payload.width/2+.001)nwCrossroadsFail('crossroads too close to access station','RELATIONSHIP_CONFLICT');
     if(locator.distance<span.end){chosen=span.road;break;}
    }
    if(!chosen)nwCrossroadsFail('station fragment missing','INTERNAL_VERIFICATION_DEFECT');
    station=spans.has(edge.targetId)?nwRetainRoadStation(old.get(edge.targetId),chosen,locator,finalEntities,m,true):locator;
   }else{
    if(!exclusive)nwCrossroadsFail('moving served provider requires exclusive complete access','CANDIDATE_UNSUPPORTED');
    const terminal=points[edge.payload.sourcePort.end==='start'?0:points.length-1],matches=[];
    for(const span of fragments){
     m.spend();try{const distance=nwMoveBentStation(span.road,finalEntities,terminal,locator,m);matches.push({road:span.road,distance});}
     catch(e){if(!nwIsEngineRefusal(e,'move'))throw e;}
    }
    if(matches.length!==1)nwCrossroadsFail('no unique continuing moved station','RELATIONSHIP_CONFLICT');
    chosen=matches[0].road;station={...locator,distance:matches[0].distance};
   }
   if(exclusive)nwValidateExclusiveAccessRoute(path,binding,{...edge,targetId:chosen.id,payload:{...edge.payload,targetPort:station}},finalEntities,m);
  }catch(e){
   if(!exclusive||!nwIsEngineRefusal(e,'geometry','relationships','crossroads','move'))throw e;
   // Reconstruct only the original path, on a continuation of its own
   // provider and original side. No retirement or fresh access identity.
   let repair;
   try{repair=nwRepairCrossroadsAccess(path,binding,edge,fragments.map(s=>{m.spend();return s.road;}),finalEntities,m);}
   catch(error){
    // For a drawing obstructing a stationary unsplit provider, the existing
    // creation recovery policy may select a different locally valid provider.
    // Keep moving/split-provider continuation semantics unchanged.
    if(drawingIds===null||changed.has(edge.targetId)||!nwIsEngineRefusal(error,'geometry','relationships','access'))throw error;
    for(const id of [edge.targetId,path.id,edge.id,binding.id,binding.sourceId])guard(id,'rebind');
    guard(path.id,'reshape');
    if(!drawingAuthority)drawingAuthority=nwCreateAuthority({...w,entities:[...finalEntities.values()],allocation:reservation.allocation},m);
    repair=nwAccessGroupReassign(path,binding,edge,finalEntities.get(edge.targetId),finalEntities,0,0,drawingAuthority,m,false,true,true,true);
    nwRequireAuthority(drawingAuthority,{id:repair.roadId,actor:'automated',action:'rebind'},{guard:true,defaultAllowed:true});
   }
   chosen=finalEntities.get(repair.roadId);station=repair.station;points=repair.points;
  }
  const pathChanged=!nwCrossroadsEqual(points,path.geometry.points,m),stationChanged=chosen.id!==edge.targetId||station.distance!==locator.distance||station.side!==locator.side;
  if(!pathChanged&&!stationChanged)continue;
  guard(edge.targetId,'rebind');guard(path.id,'rebind');guard(edge.id,'rebind');
  if(exclusive){guard(binding.id,'rebind');guard(binding.sourceId,'rebind');}
  if(pathChanged){
   guard(path.id,'reshape');const next={...path,geometry:{...path.geometry,points}};
   replacements.set(path.id,next);finalEntities.set(path.id,next);effects.push({id:path.id,kind:'accessPath',action:'reshape',actor:'automated'});
  }
  if(stationChanged){
   const next={...edge,targetId:chosen.id,payload:{...edge.payload,targetPort:station}};
   nwRequireAuthority(authority,{id:edge.id,actor:'automated',action:'rebind'},{guard:true,defaultAllowed:true,recordOverride:next});
   relationChanges.set(edge.id,next);effects.push({id:edge.id,kind:'connection',action:'rebind',actor:'automated'});
  }
 }
 created.sort((a,b)=>{m.spend();return nwCrossroadsCompare(a.id,b.id);});
 effects.sort((a,b)=>{m.spend();return nwCrossroadsCompare(a.id,b.id);});
 return {junctionId:junctionIds[0],junctionIds,reservation,replacements,created,effects,relationChanges};
}
