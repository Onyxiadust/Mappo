// refit · world-water.js
import {
  nwLedgerMeasure, NW_GEOMETRY_LIMITS, NW_ROAD_CONSTRUCTION_DEVIATION, nwAutoBridgePoints, nwAutoBridgeWet, nwBridgeDecks,
  nwBridgeEq, nwBridgeFail, nwBridgeStage, nwCreateAuthority, nwGeometryPointLocation, nwRequireAuthority,
  nwRoadCentreline, nwRoadSegmentLength, nwWaterAreaBox, nwWaterBounds, nwWaterBoxesMeet, nwWaterCheckLand,
  nwWaterCorridorOverlaps, nwWaterInventory, nwWaterLength, nwWaterPrepareBuildings, nwWaterSegmentsNear,
  nwWaterSlice, nwWaterStation, nwWaterTerminal,
} from "mappo:native";

export function nwAutoBridgeExtent(points,width,waters,m,carrierId){
 const radius=width/2,stations=[0];
 let first=Infinity,last=-Infinity;
 for(let i=1;i<points.length;i++){
  m.spend();
  const a=points[i-1],b=points[i],len=nwRoadSegmentLength(a,b),base=stations.at(-1);
  stations.push(base+len);
  if(!len)continue;
  const u=(b.x-a.x)/len,v=(b.y-a.y)/len,box=nwWaterBounds([a,b],m);
  function include(lo,hi){
   if(hi<0||lo>len||hi<lo)return;
   first=Math.min(first,base+Math.max(0,lo));
   last=Math.max(last,base+Math.min(len,hi));
  }
  for(const water of waters)for(const polygon of water.geometry.polygons){
   m.spend();
   if(!nwWaterCorridorOverlaps([a,b],radius,[polygon],m))continue;
   if(nwGeometryPointLocation(a,[polygon],m)!=='outside')include(0,0);
   if(nwGeometryPointLocation(b,[polygon],m)!=='outside')include(len,len);
   for(const ring of [polygon.outer,...polygon.holes]){
    for(let j=0;j<ring.length;j++){
     m.spend();
     const c=ring[j],d=ring[(j+1)%ring.length];
     if(!nwWaterBoxesMeet(box,nwWaterBounds([c,d],m),radius,m)||
        !nwWaterSegmentsNear(a,b,c,d,radius,m))continue;
     const ex=d.x-c.x,ey=d.y-c.y,edge=Math.hypot(ex,ey);
     for(const p of [c,d]){
      const dx=p.x-a.x,dy=p.y-a.y,across=dx*v-dy*u;
      if(Math.abs(across)>=radius)continue;
      const along=dx*u+dy*v,span=Math.sqrt(radius*radius-across*across);
      include(along-span,along+span);
     }
     if(!edge)continue;
     const x=ex/edge,y=ey/edge,dx=a.x-c.x,dy=a.y-c.y;
     let lo=0,hi=len;
     for(const [origin,speed,min,max] of [[dx*x+dy*y,u*x+v*y,0,edge],[dy*x-dx*y,v*x-u*y,-radius,radius]]){
      if(!speed){if(origin<min||origin>max)hi=-1;continue}
      const l=(min-origin)/speed,h=(max-origin)/speed;
      lo=Math.max(lo,Math.min(l,h));hi=Math.min(hi,Math.max(l,h));
     }
     include(lo,hi);
    }
   }
  }
 }
 if(!Number.isFinite(first))return nwBroadBridgeExtent(points,width,waters,m,carrierId);
 // Leave a short dry bearing beyond the swept end cap. Avoid tiny slivers
 // at a bend and retain exact stations for terminals and chain joins.
 const length=stations.at(-1),pad=Math.min(.25,width*.06),floor=NW_GEOMETRY_LIMITS.edge;
 let from=Math.max(0,first-pad),to=Math.min(length,last+pad);
 for(const d of stations){
  m.spend();
  if(d<=from&&from-d<floor)from=d;
  if(d>=to&&d-to<floor)to=d;
 }
 if(from<to&&(!from||!nwAutoBridgeWet(nwWaterSlice(points,0,from,m),width,waters,m))&&
    (to===length||!nwAutoBridgeWet(nwWaterSlice(points,to,length,m),width,waters,m)))
  return {fromDistance:from,toDistance:to};
 return nwBroadBridgeExtent(points,width,waters,m,carrierId);
}

export function nwBroadBridgeExtent(points,width,waters,m,carrierId){
 const implicated=new Set([carrierId]);
 let distance=0,lo=Infinity,hi=-Infinity;const candidates=[0],length=nwWaterLength(points,m);
 for(let k=1;k<points.length;k++){
  m.spend();const a=points[k-1],b=points[k],len=nwRoadSegmentLength(a,b);candidates.push(distance,distance+len);
  for(const body of waters)for(const polygon of body.geometry.polygons){m.spend();if(!nwWaterCorridorOverlaps([a,b],width/2,[polygon],m))continue;
   implicated.add(body.id);let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity;for(const p of polygon.outer){m.spend();minX=Math.min(minX,p.x);minY=Math.min(minY,p.y);maxX=Math.max(maxX,p.x);maxY=Math.max(maxY,p.y);}const r=width/2;let t0=0,t1=1;
   for(const [v,d,min,max] of [[a.x,b.x-a.x,minX-r,maxX+r],[a.y,b.y-a.y,minY-r,maxY+r]]){m.spend();if(d===0){if(v<min||v>max){t0=1;t1=0;break;}}else{const x=(min-v)/d,y=(max-v)/d;t0=Math.max(t0,Math.min(x,y));t1=Math.min(t1,Math.max(x,y));}}
   if(t0>t1)continue;const first=distance+t0*len,last=distance+t1*len;lo=Math.min(lo,first);hi=Math.max(hi,last);
   // A default approach allowance, not a legal shoreline setback. Existing
   // dimensional floor bounds construction; accepted tangency laws are unchanged.
   const margin=Math.max(width,NW_GEOMETRY_LIMITS.edge);candidates.push(Math.max(0,first-margin),Math.min(length,last+margin));
  }distance+=len;
 }
 if(!Number.isFinite(lo))return null;candidates.push(length);candidates.sort((a,b)=>{m.spend();return a-b;});let from=null,to=null;
 const dry=d=>{if(d===0||d===length)return true;const p=nwWaterStation(points,d,m);return !nwAutoBridgeWet([p,p],width,waters,m);};
 for(const d of candidates){m.spend();if(d<=lo&&dry(d))from=d;if(d>=hi&&to===null&&dry(d))to=d;}
 if(from===null||to===null||from>=to)nwBridgeFail('no supported dry bridge approaches across this water; reshape the shoreline or carrier','GEOMETRIC_CONFLICT',[...implicated]);return {fromDistance:from,toDistance:to};
}

export function nwRiverRefit(base,intent,waters,es,m){
 const retired=intent?.operation==='container-retire';
 if(!base||!waters.length||!retired&&intent?.edit?.operation!=='container-reshape')return null;
 const id=retired?intent.targetId:intent.edit.targetId,river=es.get(id);
 if(!retired&&river?.payload.waterKind!=='river')return null;
 const previous=base.world.entities.find(e=>{m.spend();return e.id===id});
 if(previous?.kind!=='waterBody')return null;
 // The removed bank is absent from the final inventory. Reconstruct the
 // former fit in original water order before moving any automatic end.
 const oldWaters=base.world.entities.filter(e=>{m.spend();return e.kind==='waterBody'});
 const boxes=(retired?[previous]:[previous,river]).map(w=>nwWaterAreaBox(w.geometry.polygons,m));
 return (deck,carrier,points,length)=>{
  const width=deck.payload.deckWidth,box=nwWaterBounds(points,m);
  if(!boxes.some(b=>nwWaterBoxesMeet(box,b,width/2,m)))return null;
  const rows=deck.geometry.intervals;
  const index=rows.findIndex(a=>{m.spend();return a.carrierId===carrier.id});
  if(index<0||index>0&&index<rows.length-1)return null;
  const a=rows[index],reverse=a.fromDistance>a.toDistance;
  const start=reverse?'toDistance':'fromDistance',end=reverse?'fromDistance':'toDistance';
  const left=reverse?index===rows.length-1:index===0,right=reverse?index===0:index===rows.length-1;
  const norm=d=>nwWaterTerminal(points,d,m)?length:d;
  const lo=norm(a[start]),hi=norm(a[end]);
  const before=nwAutoBridgeExtent(points,width,oldWaters,m,carrier.id);
  if(!before)return null;
  const after=nwAutoBridgeExtent(points,width,waters,m,carrier.id);
  if(!after)return null;
  // A remote bank edit must never modernize another crossing. Compare
  // dimensions rather than object identities, including reversed routes.
  const same=(x,y)=>Math.abs(x-y)<=NW_ROAD_CONSTRUCTION_DEVIATION;
  const movedLeft=left&&!same(before.fromDistance,after.fromDistance);
  const movedRight=right&&!same(before.toDistance,after.toDistance);
  if(!movedLeft&&!movedRight)return null;
  const matches=fit=>fit&&(!left||same(lo,fit.fromDistance))&&(!right||same(hi,fit.toDistance));
  if(!matches(before)){
   if(retired||rows.length!==1||!matches(nwBroadBridgeExtent(points,width,oldWaters,m,carrier.id)))return null;
   // Upgrade both old box-based ends together to keep future fits identifiable.
   if(same(lo,after.fromDistance)&&same(hi,after.toDistance))return null;
   return after;
  }
  const fromDistance=movedLeft?after.fromDistance:a[start],toDistance=movedRight?after.toDistance:a[end];
  if(same(lo,fromDistance)&&same(hi,toDistance))return null;
  return {fromDistance,toDistance};
 };
}

export function nwCompleteAutomaticBridges(root,i,m,onlyExistingRoads=null,waterBase=null,retirementBase=waterBase,retirementSource=null){
 let project=root.project;const effects=[...root.effects],steps=[],es=new Map(),waters=[],bridges=[];
 const buildings=[],junctions=[],incident=new Set();
 for(const e of project.world.entities){
  m.spend();es.set(e.id,e);
  if(e.kind==='waterBody')waters.push(e);
  else if(e.kind==='bridgeSpan')bridges.push(e);
  else if(waterBase){
   if(e.kind==='building')buildings.push(e);
   if(e.kind==='junction')junctions.push(e);
   if(e.kind==='road'){m.spend(2);incident.add(e.payload.startId);incident.add(e.payload.endId);}
  }
 }
 // A single vertex replacement changes containment only inside the
 // triangle fan spanning its two incident edges, including the wrap edge.
 // Require a stationary roster. Different topology takes the broad path.
 const watch=nwLedgerMeasure.watch;
 function riverScope(){
  if(!waterBase||i?.operation!=='automatic-crossing'||i.edit?.operation!=='container-reshape'||
     effects.length!==1||effects[0].kind!=='waterBody')return null;
  const id=i.edit.targetId,current=es.get(id),prior=waterBase.world.entities;
  if(current?.payload.waterKind!=='river'||prior.length!==es.size)return null;
  let original;
  for(const e of prior){
   m.spend();
   if(e.id===id)original=e;
   else if(es.get(e.id)!==e)return null;
  }
  if(!original||current.payload!==original.payload)return null;
  const a=original.geometry.polygons,b=current.geometry.polygons;
  if(a.length!==b.length)return null;
  let box=null;
  for(let j=0;j<a.length;j++){
   m.spend();
   if(a[j].holes.length!==b[j].holes.length)return null;
   for(let k=-1;k<a[j].holes.length;k++){
    const left=k<0?a[j].outer:a[j].holes[k],right=k<0?b[j].outer:b[j].holes[k];
    m.spend();if(left.length!==right.length||left.length<3)return null;
    for(let n=0;n<left.length;n++){
     m.spend();
     if(left[n].x===right[n].x&&left[n].y===right[n].y)continue;
     if(box)return null;
     box=nwWaterBounds([left[(n+left.length-1)%left.length],left[n],right[n],left[(n+1)%left.length]],m);
    }
   }
  }
  return box;
 }
 const bank=waterBase?nwLedgerMeasure(m,'river-scope',riverScope):null;
 if(waterBase)watch?.count(bank?'riverLocal':'riverBroad');
 // Only water edits can invalidate stationary land. Preflight preserves
 // blocker order. Full final-world validation rebuilds its own candidates.
 const inventory=nwWaterInventory(waters,m);
 if(waterBase&&waters.length){
  // Restrict only the preflight query. Classify against the complete new
  // polygon and preserve obstruction order. Final admission has its own grid.
  const land=bank?{rows:[{body:es.get(i.edit.targetId),parts:[bank],box:bank}]}:inventory;
  nwWaterCheckLand(land,nwWaterPrepareBuildings(buildings,m),junctions.filter(e=>{m.spend();return !incident.has(e.id);}),m);
 }
 // A separate wet deck on a shared carrier must not keep a newly dry span
 // alive. Keep single-deck station repair and unrelated dry authored decks.
 // Water edits leave carrier geometry unchanged. Index only when needed.
 let wetCarriers=null;
 function hasWetDeck(id){
  if(!wetCarriers){
   wetCarriers=new Set();
   for(const deck of bridges)for(const interval of deck.geometry.intervals){
    m.spend();const {carrierId,fromDistance,toDistance}=interval;
    if(wetCarriers.has(carrierId))continue;
    const line=nwAutoBridgePoints(es.get(carrierId),es);
    if(nwAutoBridgeWet(nwWaterSlice(line,fromDistance,toDistance,m),deck.payload.deckWidth,waters,m))wetCarriers.add(carrierId);
   }
  }
  return wetCarriers.has(id);
 }
 // Use normal retirement authority, reservation and complete-delta validation;
 // never hide a deck solely in rendering or remove its underlying road/path.
 const retired=new Set();
 if(retirementBase){
  const old=retirementSource?.entities??new Map(),oldWaters=retirementSource?.waters??[];if(!retirementSource)for(const e of retirementBase.world.entities){m.spend();old.set(e.id,e);if(e.kind==='waterBody')oldWaters.push(e);}
  let authority=null,retirementScope=null;
  for(const b of bridges){
   m.spend();const prior=old.get(b.id);if(!prior||onlyExistingRoads&&!b.geometry.intervals.some(a=>{m.spend();return onlyExistingRoads.has(a.carrierId);}))continue;let wasWet=false,isDry=true;
   for(const a of b.geometry.intervals){
    m.spend();const c=es.get(a.carrierId),points=nwAutoBridgePoints(c,es);
    // A shortened carrier may still need bounded station repair below. If
    // its entire actual route is dry even at deck width, every supported
    // remaining deck section is dry: retire without slicing invalid stations.
    // Otherwise defer to repair; never clamp or extrapolate an old interval.
    const end=Math.max(a.fromDistance,a.toDistance),length=nwWaterLength(points,m);
    if(end>length&&!nwWaterTerminal(points,end,m)){if(nwAutoBridgeWet(points,Math.max(c.payload.width,b.payload.deckWidth),waters,m))isDry=false;continue;}
    const carrierWet=nwAutoBridgeWet(points,c.payload.width,waters,m);
    if(carrierWet&&(!waterBase||bridges.length<2||b.geometry.intervals.length!==1||!hasWetDeck(c.id)))isDry=false;
    else if(nwAutoBridgeWet(nwWaterSlice(points,a.fromDistance,a.toDistance,m),b.payload.deckWidth,waters,m))isDry=false;
   }
   for(const a of prior.geometry.intervals){m.spend();const p=old.get(a.carrierId);if(p&&nwAutoBridgeWet(nwWaterSlice(nwAutoBridgePoints(p,old),a.fromDistance,a.toDistance,m),prior.payload.deckWidth,oldWaters,m))wasWet=true;}
   if(!wasWet||!isDry)continue;
   authority??=nwCreateAuthority(retirementBase.world,m);nwRequireAuthority(authority,{id:b.id,actor:'automated',action:'retire'},{defaultAllowed:true,guard:true});
   // Bridge-only removals do not alter surviving carrier/scope records or
   // policies. Reuse this invocation's exact source index for each guarded
   // retirement; final admission still rejects every dangling association.
   retirementScope??={entities:es,authority:nwCreateAuthority(project.world,m)};
   const r=nwBridgeStage(project,{operation:'bridge-retire',targetId:b.id},m,retirementScope);project=r.project;effects.push(...r.effects);steps.push(r.reservation);retired.add(b.id);
  }
 }
 // Resolve each existing declaration once on this invocation's world. This
 // replaces a city-wide carrier x bridge scan, not any coverage predicate.
 const refit=nwRiverRefit(waterBase,i,waters,es,m);
 const byCarrier=new Map(),updatedIntervals=new Map();for(const b of bridges){m.spend();if(retired.has(b.id))continue;const seen=new Set();for(const a of b.geometry.intervals){m.spend();if(seen.has(a.carrierId))continue;seen.add(a.carrierId);const rows=byCarrier.get(a.carrierId)??[];rows.push(b);byCarrier.set(a.carrierId,rows);}}
 for(const carrier of es.values()){
  m.spend();if(!['road','accessPath'].includes(carrier.kind)||onlyExistingRoads&&!onlyExistingRoads.has(carrier.id))continue;const points=nwAutoBridgePoints(carrier,es),width=carrier.payload.width,related=byCarrier.get(carrier.id)??[];

  // Existing decks can extend beyond the carrier width. They still need
  // station repair and independent wet/dry checks at their declared width.
  const bounds=related.length?null:nwWaterBounds(points,m);
  if(bank&&!related.length&&!nwWaterBoxesMeet(bounds,bank,width/2,m)){
   watch?.count('riverSkipped');continue;
  }
  if(bank)watch?.count('riverChecked');
  const candidates=related.length?waters:inventory.candidates(bounds,width/2);
  if(!candidates)continue;
  let needs=false;const coverage=[],length=nwWaterLength(points,m);
  for(const b of related)for(const a of b.geometry.intervals){m.spend();if(a.carrierId!==carrier.id)continue;const distances=[a.fromDistance,a.toDistance].map(d=>{m.spend();return nwWaterTerminal(points,d,m)?length:d;});if(distances[0]<=length&&distances[1]<=length)coverage.push([Math.min(...distances),Math.max(...distances)]);else needs=true;for(const d of distances){if(d>length){needs=true;continue;}const p=nwWaterStation(points,d,m);if(d!==0&&d!==length&&nwAutoBridgeWet([p,p],b.payload.deckWidth,waters,m))needs=true;}}
  coverage.sort((a,b)=>{m.spend();return a[0]-b[0];});let start=0;for(const [a,b]of coverage){m.spend();if(a>start&&nwAutoBridgeWet(nwWaterSlice(points,start,a,m),width,candidates,m))needs=true;start=Math.max(start,b);}if(start<length&&nwAutoBridgeWet(nwWaterSlice(points,start,length,m),width,candidates,m))needs=true;
  const fitted=refit&&related.length===1?refit(related[0],carrier,points,length):null;
  if(!needs&&!fitted)continue;if(related.length>1)nwBridgeFail('automatic repair with multiple decks on one carrier is unsupported','UNSUPPORTED_CAPABILITY',[carrier.id]);
  const prior=related[0],deckWidth=prior?.payload.deckWidth??width,extent=fitted??nwAutoBridgeExtent(points,deckWidth,candidates,m,carrier.id);
  const intervals=prior?(updatedIntervals.get(prior.id)??prior.geometry.intervals):[],indices=[];for(let k=0;k<intervals.length;k++){m.spend();if(intervals[k].carrierId===carrier.id)indices.push(k);}if(indices.length>1)nwBridgeFail('automatic repair of a repeated carrier route is unsupported','UNSUPPORTED_CAPABILITY',[carrier.id,prior.id]);
  if(!extent){
   if(!prior)continue;const index=indices[0];
   // This whole carrier is dry even at deck width, but its old station no
   // longer fits. Trim only a terminal route section; never clamp its anchor,
   // divide a continuing chain, or discard a still-wet section. Final world
   // admission must independently prove the remaining bridge's dry abutment.
   if(intervals.length<2||index!==0&&index!==intervals.length-1)nwBridgeFail('shortened dry bridge section needs explicit route adjustment','UNSUPPORTED_CAPABILITY',[prior.id,carrier.id]);
   const nextIntervals=intervals.filter((a,k)=>{m.spend();return k!==index;}),request={operation:'bridge-reshape',targetId:prior.id,intervals:nextIntervals,name:prior.payload.name,deckWidth},r=nwBridgeStage(project,request,m);project=r.project;updatedIntervals.set(prior.id,nextIntervals);effects.push(...r.effects);steps.push(r.reservation);continue;
  }
  if(prior){const index=indices[0],a=intervals[index],lo=Math.min(a.fromDistance,a.toDistance),hi=Math.max(a.fromDistance,a.toDistance);
   // Keep continuing stations where they are in range and their full end
   // cap remains dry. Otherwise review a freshly constructed dry approach;
   // never clamp or percentage-rescale the stored span.
   if(!fitted)for(const [key,d]of [['fromDistance',lo],['toDistance',hi]])if(d<=length){const p=nwWaterStation(points,d,m);if(!nwAutoBridgeWet([p,p],deckWidth,waters,m))extent[key]=key==='fromDistance'?Math.min(extent[key],d):Math.max(extent[key],d);}
   if(a.fromDistance>a.toDistance)[extent.fromDistance,extent.toDistance]=[extent.toDistance,extent.fromDistance];
   // Preserve the declared route and its exact internal joins. Only its outer
   // abutments may extend through the existing bounded placement constructor.
   if(index>0)extent.fromDistance=a.fromDistance;if(index<intervals.length-1)extent.toDistance=a.toDistance;}
  const nextIntervals=prior?intervals.map((a,k)=>{m.spend();return k===indices[0]?{carrierId:carrier.id,...extent}:a;}):[{carrierId:carrier.id,...extent}],request={operation:prior?'bridge-reshape':'bridge-create',...(prior?{targetId:prior.id}:{}),intervals:nextIntervals,name:prior?.payload.name??(carrier.kind==='road'?'Road bridge':'Footbridge'),deckWidth},r=nwBridgeStage(project,request,m);project=r.project;if(prior)updatedIntervals.set(prior.id,nextIntervals);effects.push(...r.effects);steps.push(r.reservation);
 }
 return {project,intent:i,effects:[...new Map(effects.map(e=>{m.spend();return [e.id,e];})).values()],reservation:{root:root.reservation,steps},created:root.created};
}

export function nwAdaptRoadDecks(project,old,next,changed,waters,remapped,effects,m){
 const affected=[],count=new Map();
 for(const e of old.values()){
  m.spend();
  if(e.kind!=='bridgeSpan')continue;
  let relevant=false;
  for(const row of e.geometry.intervals){
   m.spend();
   const id=row.carrierId;
   count.set(id,(count.get(id)??0)+1);
   if(changed.has(id)&&old.get(id)?.kind==='road')relevant=true;
  }
  if(relevant&&!remapped?.has(e.id))affected.push(e);
 }
 if(!affected.length)return project;
 const current=new Map();
 for(const e of project.world.entities){m.spend();if(e.kind==='bridgeSpan')current.set(e.id,e)}
 for(const original of affected){
  const deck=current.get(original.id);
  if(!deck)continue;
  const prior=original.geometry.intervals;
  let before=0,after=0;
  for(const row of prior){
   m.spend();
   before=Math.max(before,old.get(row.carrierId).payload.width);
   after=Math.max(after,next.get(row.carrierId).payload.width);
  }
  // A deliberately wider deck keeps its extra room until the road outgrows it.
  const width=original.payload.deckWidth;
  const deckWidth=width===before?after:Math.max(width,after);
  let dirty=deckWidth!==width;
  const intervals=deck.geometry.intervals.map((row,index)=>{
   m.spend();
   const id=row.carrierId,source=prior[index];
   if(count.get(id)!==1||(!changed.has(id)&&deckWidth===width)||
      (index>0&&index<prior.length-1))return row;
   const p=nwAutoBridgePoints(old.get(id),old),q=nwAutoBridgePoints(next.get(id),next);
   const was=nwAutoBridgeExtent(p,width,waters,m,id);
   if(!was)return row;
   const reversed=source.fromDistance>source.toDistance;
   const first=reversed?'toDistance':'fromDistance',last=reversed?'fromDistance':'toDistance';
   const left=reversed?index===prior.length-1:index===0,right=reversed?index===0:index===prior.length-1;
   const same=(x,y)=>Math.abs(x-y)<=NW_ROAD_CONSTRUCTION_DEVIATION;
   const matches=fit=>fit&&(!left||same(source[first],fit.fromDistance))&&(!right||same(source[last],fit.toDistance));
   if(!matches(was)&&!(prior.length===1&&matches(nwBroadBridgeExtent(p,width,waters,m,id))))return row;
   const fit=nwAutoBridgeExtent(q,deckWidth,waters,m,id);
   // Leave loss of water, chain joins and custom end repairs to the existing
   // lifecycle pass. Only move exterior stations of a continuing span.
   if(!fit)return row;
   const out={...row};
   if(left&&!same(row[first],fit.fromDistance))out[first]=fit.fromDistance;
   if(right&&!same(row[last],fit.toDistance))out[last]=fit.toDistance;
   if(out[first]!==row[first]||out[last]!==row[last])dirty=true;
   return out;
  });
  if(!dirty)continue;
  const result=nwBridgeStage(project,{operation:'bridge-reshape',targetId:deck.id,
   intervals,name:deck.payload.name,deckWidth},m);
  project=result.project;
  effects.push(...result.effects);
 }
 return project;
}

export function nwCompleteMovingBridgesIndexed(before,staged,m,translation,old,next,remappedBridges=null){
 const roads=new Set(),oldWaters=[];
 const carrierPoints=(e,es)=>e.kind==='road'?nwRoadCentreline(e,es):e.geometry.points;
 for(const e of old.values()){
  m.spend();if(e.kind==='waterBody')oldWaters.push(e);if(!['road','accessPath'].includes(e.kind))continue;const n=next.get(e.id);
  // Unchanged accepted records retain the same actual geometry. A road also
  // depends on both junction records: their identity must match before skipping
  // any reconstruction, so moving a shared junction still changes its roads.
  if(e===n){m.spend();if(e.kind==='accessPath')continue;m.spend(2);if(old.get(e.payload.startId)===next.get(e.payload.startId)&&old.get(e.payload.endId)===next.get(e.payload.endId))continue;}
  if(n?.kind===e.kind&&(e.payload.width!==n.payload.width||!nwBridgeEq(carrierPoints(e,old),carrierPoints(n,next),m)))roads.add(e.id);
 }
 if(!roads.size)return {project:staged,effects:[]};
 let project=staged;const terminalLengths=new Map(),canonicalEffects=[];
 // Preserve exact terminal identities for translated carriers and explicit
 // shared joins. Moving a shared node can reshape a neighboring carrier.
 // Interior metre anchors and unjoined reshape ends remain unchanged.
 if(translation)for(const id of roads){
  m.spend();const a=carrierPoints(old.get(id),old),b=carrierPoints(next.get(id),next),translated=a.length===b.length&&a.every((p,k)=>{m.spend();return b[k].x===(p.x+translation.dx||0)&&b[k].y===(p.y+translation.dy||0);});
  const from=nwWaterLength(a,m),to=nwWaterLength(b,m);if(from!==to)terminalLengths.set(id,{from,to,translated,points:a});
 }
 const endpoint=(a,d)=>{m.spend();const r=old.get(a.carrierId),n=next.get(a.carrierId);if(r?.kind!=='road'||n?.kind!=='road')return null;const points=nwRoadCentreline(r,old),key=d===0?'startId':d===nwWaterLength(points,m)||nwWaterTerminal(points,d,m)?'endId':null;const id=key&&(translation?.endpointAliases?.[r.payload[key]]??r.payload[key]);return key&&id===n.payload[key]?id:null;};
 for(const e of old.values()){
  m.spend();if(e.kind!=='bridgeSpan'||!terminalLengths.size||remappedBridges?.has(e.id))continue;let changed=false;
  const joins=new Set(),prior=e.geometry.intervals;
  for(let k=1;k<prior.length;k++){m.spend();const id=endpoint(prior[k-1],prior[k-1].toDistance);if(id&&id===endpoint(prior[k],prior[k].fromDistance)){joins.add((k-1)+':to');joins.add(k+':from');}}
  const intervals=prior.map((a,k)=>{m.spend();const length=terminalLengths.get(a.carrierId);if(!length)return a;const fromDistance=(a.fromDistance===length.from||nwWaterTerminal(length.points,a.fromDistance,m))&&(length.translated||joins.has(k+':from'))?length.to:a.fromDistance,toDistance=(a.toDistance===length.from||nwWaterTerminal(length.points,a.toDistance,m))&&(length.translated||joins.has(k+':to'))?length.to:a.toDistance;if(fromDistance!==a.fromDistance||toDistance!==a.toDistance)changed=true;return {...a,fromDistance,toDistance};});
  if(changed){const r=nwBridgeStage(project,{operation:'bridge-reshape',targetId:e.id,intervals,name:e.payload.name,deckWidth:e.payload.deckWidth},m);project=r.project;canonicalEffects.push(...r.effects);}
 }
 project=nwAdaptRoadDecks(project,old,next,roads,oldWaters,remappedBridges,canonicalEffects,m);
 const r=nwCompleteAutomaticBridges({project,effects:canonicalEffects,reservation:null},null,m,roads,null,before,{entities:old,waters:oldWaters}),authority=nwCreateAuthority(before.world,m);
 const completed=r.project===staged?next:new Map();if(r.project!==staged)for(const e of r.project.world.entities){m.spend();completed.set(e.id,e);}for(const e of old.values()){m.spend();const n=completed.get(e.id);if(e.kind==='bridgeSpan'&&n?.kind==='bridgeSpan'&&e.geometry.intervals.some(a=>roads.has(a.carrierId))&&!nwBridgeEq(nwBridgeDecks(e,old,m),nwBridgeDecks(n,completed,m),m))r.effects.push({id:e.id,kind:'bridgeSpan',action:'reshape'});}
 r.effects=[...new Map(r.effects.map(e=>{m.spend();return [e.id,e];})).values()];
 for(const e of r.effects){m.spend();if(e.kind!=='bridgeSpan'||!['reshape','create','retire'].includes(e.action))nwBridgeFail('movement bridge lifecycle unsupported','UNSUPPORTED_CAPABILITY',[e.id]);nwRequireAuthority(e.action==='create'?nwCreateAuthority(r.project.world,m):authority,{id:e.id,actor:'automated',action:e.action},{defaultAllowed:true,guard:true});}
 if(r.effects.some(e=>{m.spend();return e.action==='create';}))r.project={...r.project,world:{...r.project.world,entities:[...r.project.world.entities].sort((a,b)=>{m.spend();return a.id<b.id?-1:a.id>b.id?1:0;})}};
 return {project:r.project,effects:r.effects.map(e=>{m.spend();return {id:e.id,kind:e.kind,action:e.action};})};
}
