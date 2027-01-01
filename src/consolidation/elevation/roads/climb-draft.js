// climb draft · world-road-edit.js
import {
  NW_LIMITS, NW_TERRAIN_ADMISSION, nwCrossroadsConstruct, nwDiagnosticCodeIs, nwGeoBox, nwGeoBoxesMeet,
  nwGeoFail, nwGeoPointNearSegment, nwGeoPolyBox, nwGeoSegment, nwGeoSegmentsNear, nwGeometryPathHitsPolygons,
  nwGeometryWorldPolygons, nwIsEngineRefusal, nwMoveRoadEnds, nwPlanAddresses, nwRoadCentreline,
  nwRoadEditFail, nwRoadEditScope, nwRoadScopeInventory, nwRoadSegmentLength, nwRoadTerminalDegrees,
  nwValidateRoadCorridorContact,
} from "mappo:native";
import {
  climbBypass,
} from "./climb-profile.js";
import {
  continuousRoadBand, verifyClimb,
} from "../validation/terrain-occupancy.js";
import {
  landingPayload,
} from "./automatic-landings.js";
import {
  nwNormalizeRoadEdit,
} from "./split-merge.js";

export function drawnRoadClass(a,b,bands,m){
 if(!NW_TERRAIN_ADMISSION)return 'ordinary';
 let crossed=false;
 for(const e of bands){
  m.spend();
  if(e.kind!=='terrainBand'||continuousRoadBand(e))continue;
  const ring=e.geometry.polygons[0].outer;
  for(let j=0;j<ring.length;j++){
   const contact=nwGeoSegment(a,b,ring[j],ring[(j+1)%ring.length],m);
   if(contact==='disjoint')continue;
   if(contact!=='cross'||crossed)return 'ordinary';
   crossed=true;
  }
 }
 return crossed?'ramp':'ordinary';
}

export function newLinkClass(w,i,m){
 let a,b;const bands=[];
 for(const e of w.entities){
  m.spend();
  if(e.kind==='terrainBand')bands.push(e);
  if(e.id===i.startId)a=e.geometry.position;
  if(e.id===i.endId)b=e.geometry.position;
 }
 return drawnRoadClass(a,b,bands,m);
}

export function crossedRoadStations(a,b,es,m){
 const stations=[];
 for(const e of es.values()){
  m.spend();if(e.kind!=='road')continue;
  const ps=nwRoadCentreline(e,es);
  for(let j=1;j<ps.length;j++){
   const c=ps[j-1],d=ps[j];
   if(nwGeoSegment(a,b,c,d,m)!=='cross')continue;
   const p=nwCrossroadsConstruct(a,b,c,d,m);
   if(p)stations.push(Math.hypot(p.x-a.x,p.y-a.y));
  }
 }
 return stations.sort((s,t)=>{m.spend();return s-t});
}

export function splitSurface(road,start,end,cliffs,m){
 if(!cliffs.length)return;
 const points=[start,...road.geometry.interior,end];
 let crosses=false;
 for(let i=1;i<points.length;i++){
  if(drawnRoadClass(points[i-1],points[i],cliffs,m)==='ramp'){crosses=true;break}
 }
 const kind=crosses?(road.payload.class==='footRamp'?'footRamp':'ramp'):'ordinary';
 if(road.payload.class!==kind)road.payload={...road.payload,class:kind};
}

export function roadLandings(input,cliffs,es,m,segmentStations=null){
 try{return planRoadLandings(input,cliffs,es,m,segmentStations,false)}
 catch(e){
  if(!nwDiagnosticCodeIs(e,'GEOMETRIC_CONFLICT'))throw e;
  return planRoadLandings(input,cliffs,es,m,segmentStations,true);
 }
}

export function planRoadLandings(input,cliffs,es,m,segmentStations,detour){
 if(!cliffs.length||!NW_TERRAIN_ADMISSION)return input;
 const out=[input.nodes[0]];
 const point=p=>p.junctionId?es.get(p.junctionId)?.geometry.position:p;
 const fail=()=>nwRoadEditFail('There is not enough room for a ramp between these cliffs. Try a longer route.','GEOMETRIC_CONFLICT');
 for(let i=1;i<input.nodes.length;i++){
  const a=point(input.nodes[i-1]),b=point(input.nodes[i]);
  if(!a||!b)nwRoadEditFail('drawing endpoint must be an existing junction');
  const hits=[],u=b.x-a.x,v=b.y-a.y,L=Math.hypot(u,v);
  for(const band of cliffs){
   const ring=band.geometry.polygons[0].outer;
   for(let j=0;j<ring.length;j++){
    const c=ring[j],d=ring[(j+1)%ring.length];
    if(nwGeoSegment(a,b,c,d,m)!=='cross')continue;
    const dx=d.x-c.x,dy=d.y-c.y;
    const station=L*((c.x-a.x)*dy-(c.y-a.y)*dx)/(u*dy-v*dx);
    if(!Number.isFinite(station))fail();
    hits.push({station,min:detour?0:Math.abs(band.payload.deltaMm)/250});
   }
  }
  if(hits.length>1){
   hits.sort((x,y)=>{m.spend();return x.station-y.station});
   const pad=input.width*(detour ? .6 : .5)+1e-6;
   let cap=L;
   for(let j=hits.length-1;j>0;j--){
    const h=hits[j];if(cap<h.station+pad)fail();
    h.latest=Math.min(cap-h.min,h.station-pad);cap=h.latest;
   }
   const stations=segmentStations??crossedRoadStations(a,b,es,m);
   let prev=0;
   for(let j=1;j<hits.length;j++){
    const p=hits[j-1],q=hits[j],lower=Math.max(prev+p.min,p.station+pad);
    if(lower>q.latest||prev>p.station-pad)fail();
    const crossings=stations.filter(d=>{m.spend();return d>p.station&&d<q.station});
    if(crossings.length){
     if(crossings[0]<lower||crossings.at(-1)>q.latest)fail();
     prev=crossings.at(-1);continue;
    }
    const s=Math.min(q.latest,Math.max(lower,(p.station+q.station)/2));
    out.push({x:a.x+u*s/L||0,y:a.y+v*s/L||0});prev=s;
   }
  }
  out.push(input.nodes[i]);
 }
 return out.length===input.nodes.length?input:nwNormalizeRoadEdit({...input,nodes:out});
}

export function throughRimCorner(p,q,ring,j,radius,m){
 const n=ring.length,c=ring[j],d=ring[(j+1)%n];
 if(nwGeoPointNearSegment(p,c,d,radius,m)||nwGeoPointNearSegment(q,c,d,radius,m))return false;
 const side=(a,b)=>(q.x-p.x)*(b.y-a.y)-(q.y-p.y)*(b.x-a.x);
 for(const [a,b,v] of [[ring[(j+n-1)%n],c,c],[d,ring[(j+2)%n],d]]){
  if(nwGeoSegment(p,q,a,b,m)==='cross'&&nwGeoPointNearSegment(v,p,q,radius,m)&&side(c,d)*side(a,b)>0)return true;
 }
 return false;
}

export function climbOptions(a,b,required,width,m){
 const dx=b.x-a.x,dy=b.y-a.y,span=Math.hypot(dx,dy),options=[];
 if(!span||span>=required||span<=width)return options;
 const offset=(t,h)=>({x:a.x+dx*t-dy*h/span||0,y:a.y+dy*t+dx*h/span||0,z:0});
 // Two turns on a traverse. Test mirrored routes with different approach lengths.
 // Solve for the shallowest lateral offset meeting each target run.
 for(const [s,t,side] of [[.16,.16,-1],[.16,.16,1],[.08,.08,1],[.08,.22,1],[.22,.08,1],[.05,.05,-1],[0,0,1]]){
  if((1-s-t)*span<=width)continue;
  const run=h=>Math.hypot(s*span,h)+Math.hypot((1-s-t)*span,h*(1-side))+Math.hypot(t*span,h);
  for(const factor of [1.005,1.15,1.45]){
   let lo=0,hi=required*factor;
   for(let k=0;k<22;k++){m.spend();const mid=(lo+hi)/2;if(run(mid)<required*factor)lo=mid;else hi=mid}
   if(Math.min(Math.hypot(s*span,hi),Math.hypot(t*span,hi))<width/2)continue;
   for(const sign of [1,-1]){
    const p=offset(s,sign*hi),q=offset(1-t,sign*hi*side);
    if([p.x,p.y,q.x,q.y].every(v=>Number.isFinite(v)&&Math.abs(v)<=NW_LIMITS.coordinate))
     options.push({interior:[p,q],length:run(hi),offset:hi,factor});
   }
  }
 }
 return options.sort((x,y)=>{m.spend();return x.factor-y.factor||x.offset-y.offset||x.length-y.length});
}

export function routeClimb(road,es,cliffs,m){
 const [a,b]=nwMoveRoadEnds(road,es),span=nwRoadSegmentLength(a,b),radius=road.payload.width/2;
 if(!cliffs.some(c=>{m.spend();return span<Math.abs(c.payload.deltaMm)/250}))return;
 const child=cliffs.find(c=>{
  const ring=c.geometry.polygons[0].outer;
  return ring.some((v,j)=>nwGeoSegment(a,b,v,ring[(j+1)%ring.length],m)==='cross');
 });
 if(!child)return;
 const rise=Math.abs(child.payload.deltaMm)/1000;
 if(span>=rise*4)return;
 const options=climbOptions(a,b,rise*4,road.payload.width,m);
 if(!options.length)return;
 const envelope=nwGeoBox([a,b,...options.flatMap(o=>o.interior)],m);
 const bands=cliffs.map(e=>{
  m.spend();const ring=e.geometry.polygons[0].outer;
  return {id:e.id,ring,box:nwGeoBox(ring,m)};
 }).filter(c=>nwGeoBoxesMeet(envelope,c.box,radius));
 const roads=[],areas=[],paths=[];
 for(const e of es.values()){
  m.spend();if(e.id===road.id)continue;
  if(e.kind==='road'){
   const ps=nwRoadCentreline(e,es);
   if(nwGeoBoxesMeet(envelope,nwGeoBox(ps,m),radius+e.payload.width/2))roads.push(e);
  }else if(e.kind==='waterBody'||e.kind==='building'){
   const ps=nwGeometryWorldPolygons(e,m);
   if(nwGeoBoxesMeet(envelope,nwGeoPolyBox(ps,m),radius))areas.push(ps);
  }else if(e.kind==='accessPath'&&nwGeoBoxesMeet(envelope,nwGeoBox(e.geometry.points,m),radius+e.payload.width/2))paths.push(e);
 }
 const degrees=roads.length?nwRoadTerminalDegrees(es,m):null;
 const reject=reason=>nwGeoFail(reason,'GEOMETRIC_CONFLICT');
 for(const option of options){
  m.spend();const points=[a,...option.interior,b],candidate={...road,geometry:{...road.geometry,interior:option.interior}};
  try{
   verifyClimb(points,radius,{bandId:child.id},bands,rise,.25,reject,m);
   if(areas.some(ps=>nwGeometryPathHitsPolygons(points,radius,ps,m)))continue;
   if(paths.some(p=>p.geometry.points.some((v,j,ps)=>j&&points.some((q,k)=>k&&nwGeoSegmentsNear(ps[j-1],v,points[k-1],q,radius+p.payload.width/2,m)))))continue;
   for(const other of roads)nwValidateRoadCorridorContact(candidate,other,es,m,degrees);
   return option.interior;
  }catch(error){if(!nwDiagnosticCodeIs(error,'GEOMETRIC_CONFLICT')||!nwIsEngineRefusal(error,'geometry'))throw error}
 }
}

export function fitDrawnClimbs(created,es,cliffs,m){
 if(!cliffs.length)return;
 for(const e of created){m.spend();es.set(e.id,e)}
 for(const road of created){
  m.spend();if(road.kind!=='road'||road.payload.class!=='ramp')continue;
  const [a,b]=nwMoveRoadEnds(road,es);
  const interior=routeClimb(road,es,cliffs,m)??(crossedRoadStations(a,b,es,m).length?null:climbBypass(road,es,cliffs,m));
  if(interior)road.geometry={...road.geometry,interior};
 }
}

export function nwRoadDrawPlan(base,request,m){
 const input=nwNormalizeRoadEdit(request),w=base.world,cliffs=[],keys=[],seen=new Set(),positions=new Set(),es=new Map();
 // These read-only inventories belong to one draw-plan invocation and its
 // original meter. Distinct staged worlds and independent proof/Apply calls
 // always build fresh inventories. Every per-node authority check still runs.
 const inventories=new Map(),scope=(project,intent,drawContact=false)=>{
  let inventory=inventories.get(project.world);
  if(!inventory){inventory=nwRoadScopeInventory(project.world,m);inventories.set(project.world,inventory);}
  return nwRoadEditScope(project,intent,m,drawContact,inventory);
 };
 for(const e of w.entities){
  m.spend();es.set(e.id,e);if(e.kind==='terrainBand'&&!continuousRoadBand(e))cliffs.push(e);
 }
 const i=roadLandings(input,cliffs,es,m);
 for(const [k,p] of i.nodes.entries()){
  m.spend();if(!p.junctionId)keys.push('node:'+k);
  else if(es.get(p.junctionId)?.kind!=='junction')nwRoadEditFail('drawing endpoint must be an existing junction');
  const xy=p.junctionId?es.get(p.junctionId).geometry.position:p,key=JSON.stringify([xy.x,xy.y]);
  if(positions.has(key))nwRoadEditFail('drawing requires distinct junction positions');
  positions.add(key);
  if(k)keys.push('segment:'+k);
 }
 const reservation=nwPlanAddresses(w.allocation,w.allocation.namespaces[0].namespace,keys,m),ids=new Map(reservation.addresses.map(a=>[a.key,a.id])),nodes=[],created=[];
 for(const [k,p] of i.nodes.entries()){
  m.spend();
  if(p.junctionId){nodes.push(p.junctionId);continue;}
  scope(base,{operation:'junction-create',x:p.x,y:p.y},i.nodes.length>1);
  const id=ids.get('node:'+k);nodes.push(id);
  const inserted=i!==input&&!input.nodes.some(q=>{m.spend();return q.x===p.x&&q.y===p.y});
  created.push({id,kind:'junction',origin:'authored',geometry:{kind:'point',position:{x:p.x,y:p.y,z:0}},payload:inserted?landingPayload():{}});
 }
 const staged={...base,world:{...w,entities:[...w.entities,...created],allocation:reservation.allocation}};
 for(let k=1;k<nodes.length;k++){
  m.spend();const q={operation:'road-create',startId:nodes[k-1],endId:nodes[k],width:i.width};
  scope(staged,q);
  const at=p=>p.junctionId?es.get(p.junctionId).geometry.position:p;
  const roadClass=drawnRoadClass(at(i.nodes[k-1]),at(i.nodes[k]),cliffs,m);
  created.push({id:ids.get('segment:'+k),kind:'road',origin:'authored',geometry:{kind:'path',interior:[]},payload:{startId:q.startId,endId:q.endId,width:i.width,class:roadClass,rights:'public'}});
 }
 fitDrawnClimbs(created,es,cliffs,m);
 const project={...base,world:{...w,entities:[...w.entities,...created],allocation:reservation.allocation}},effects=created.map(e=>({id:e.id,kind:e.kind,action:'create',actor:'manual'}));
 return {intent:input,reservation,project,effects,created};
}
