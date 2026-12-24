// generation · regeneration
import {
  localIds, nwAppearanceDocumentCapabilities, nwCreateStructureMeter, nwEvaluateScatter, nwGeometryPointLocation,
  nwGeometryPolygonsContact, nwSettlementHomes, nwSpreadSites, nwStartGeneration, overlaps, studioRegenerationBounds,
} from "mappo:native";
import {
  nwCanvasEmpty,
} from "../persistence/canvas.js";
import {
  trimTerraceLots,
} from "../../elevation/generation/mountains.js";

export function nwOccupiedDraft(city,p,levels,only=null,limit=0){
 const doc=JSON.parse(new TextDecoder().decode(city.bytes)),world=doc.project.world;
 const serial=e=>Number(e.id.split(':').at(-1));
 const towns=world.entities.filter(e=>e.kind==='settlement').sort((a,b)=>serial(a)-serial(b));
 const reserves=new Map(city.reserves),removed=new Map(),groups=new Map();
 const b=city.summary.buildings,parcels=city.summary.parcels;
 const counts=b.counts.slice(),eligible=(parcels.eligible??parcels.counts).slice();
 const landmarks=new Set(city.landmarks),areas=new Map(city.plan.areas.map(a=>[a.id,a]));
 for(const [i,t] of towns.entries()){
  if(only&&t.id!==only)continue;
  const level=levels[i+1]??levels[0];
  if(level===100&&!reserves.has(t.id)&&!only)continue;
  groups.set(t.id,{i,level,homes:[],lots:[],wings:[]});
  const prior=reserves.get(t.id);
  if(prior){
   world.entities.push(...prior.entities);world.relations.push(...prior.relations);
   if(prior.objects.length){
    doc.canvas??={...prior.canvas,objects:[]};
    doc.canvas.objects.push(...prior.objects);
   }
   for(const a of prior.areas)areas.set(a.id,a);
   for(const id of prior.landmarks)landmarks.add(id);
   reserves.delete(t.id);
  }
 }
 const owners=new Map(world.relations.filter(r=>r.kind==='admin-owner').map(r=>[r.sourceId,r.targetId]));
 for(const e of world.entities){
  if(e.kind!=='building'&&e.kind!=='parcel')continue;
  let id=e.id;
  while(owners.has(id))id=owners.get(id);
  const group=groups.get(id);
  if(!group)continue;
  const a=areas.get(e.id);
  const row={...studioRegenerationBounds(a.polygons),id:e.id,polygons:a.polygons};
  if(e.kind==='parcel')group.lots.push(row);
  else if(e.payload.functionalClass==='access-required')group.homes.push(row);
  else group.wings.push(row);
 }
 for(const [id,{i,level,homes,lots,wings}] of groups){
  homes.sort((a,b)=>serial(a)-serial(b));
  const n=Math.min(limit||homes.length,homes.length,Math.max(1,Math.round(homes.length*level/100)));
  counts[i]=n;eligible[i]=homes.length;
  if(n===homes.length)continue;
  const keep=new Set(nwSpreadSites(homes,n,p.regionPlan.parcelSeed));
  const meter=nwCreateStructureMeter();
  const parcel=a=>lots.find(l=>overlaps(l,a)&&nwGeometryPolygonsContact(a.polygons,l.polygons,meter));
  const occupied=new Set();
  for(const h of homes){
   const lot=parcel(h);
   if(keep.has(h)){
    if(lot)occupied.add(lot);
   }else{
    removed.set(h.id,id);
    if(lot)removed.set(lot.id,id);
   }
  }
  for(const lot of occupied)removed.delete(lot.id);
  for(const wing of wings){
   const lot=parcel(wing);
   if(lot&&removed.has(lot.id))removed.set(wing.id,id);
  }
  reserves.set(id,{entities:[],relations:[],objects:[],areas:[],landmarks:[]});
 }
 for(const r of world.relations)if(r.kind==='access-binding'&&removed.has(r.sourceId))removed.set(r.targetId,removed.get(r.sourceId));
 const stash=(row,key,id)=>{
  const town=removed.get(id);
  if(!town)return true;
  reserves.get(town)[key].push(row);return false;
 };
 world.entities=world.entities.filter(e=>stash(e,'entities',e.id));
 world.relations=world.relations.filter(r=>stash(r,'relations',removed.has(r.sourceId)?r.sourceId:r.targetId));
 for(const id of removed.keys()){
  if(areas.has(id))stash(areas.get(id),'areas',id);
  if(landmarks.delete(id))stash(id,'landmarks',id);
 }
 if(doc.canvas){
  doc.canvas.objects=doc.canvas.objects.filter(o=>stash(o,'objects',o.targetId));
  for(const id of groups.keys()){
   const records=reserves.get(id);
   if(records?.objects.length)records.canvas={...doc.canvas,objects:[],regions:[]};
  }
  if(nwCanvasEmpty(doc.canvas))delete doc.canvas;
 }
 const canonical=(a,b)=>a.id<b.id?-1:a.id>b.id?1:0;
 world.entities.sort(canonical);world.relations.sort(canonical);
 const actual=nwSettlementHomes(world,nwCreateStructureMeter());
 for(const [i,t] of towns.entries()){
  counts[i]=actual.get(t.id);
  if(!counts[i])throw Error('Every settlement needs a functional building.');
 }
 if(only)trimTerraceLots(world);
 const labels=new Map(),urban=counts.reduce((a,b)=>a+b,0);
 let wings=0;
 for(const e of world.entities)if(e.kind==='building'){
  if(e.payload.label)labels.set(e.id,e.payload.label);
  if(e.payload.functionalClass!=='access-required')wings++;
 }
 const summary={...city.summary,distributed:!!reserves.size,parcels:{...parcels,count:urban,counts:counts.slice(),eligible},
  buildings:{...b,count:urban+b.rural,available:urban+b.rural,counts,wings,signs:labels.size}};
 const {bytes,view,planning}=nwStartGeneration('landscape',p).admit(nwAppearanceDocumentCapabilities(doc,nwCreateStructureMeter()));
 const result={...city,recipe:p,reserves,summary,bytes,plan:view.plan,planning,propertyCanvas:doc.canvas,propertyLabels:labels,landmarks};
 if(city.wilderness){
  const instances=doc.scatter?nwEvaluateScatter(doc.scatter,doc.project,nwCreateStructureMeter(),doc.palette).instances:[];
  result.wilderness={...city.wilderness,project:doc.project,instances};
  summary.wild={...summary.wild,instances:instances.length};
 }
 return result;
}

export function trim(city,doc,area,center){
 const w=doc.project.world,ids=new Set(),inside=p=>nwGeometryPointLocation(p,area.polygons,nwCreateStructureMeter())==='inside';
 const owner=city.ownership,held=[];
 for(const a of city.plan.areas)if(a.kind==='building'){
  if(owner.members.get(a.id)===area.id&&inside(studioRegenerationBounds(a.polygons)))ids.add(a.id);
  else held.push({...studioRegenerationBounds(a.polygons),polygons:a.polygons});
 }
 for(const a of city.plan.areas)if(a.kind==='parcel'){
  let parent=a.id;
  while(owner.links.has(parent)&&!owner.towns.has(parent))parent=owner.links.get(parent).targetId;
  const box=studioRegenerationBounds(a.polygons);
  if(parent===area.id&&inside(box)&&!held.some(v=>overlaps(box,v)&&nwGeometryPolygonsContact(a.polygons,v.polygons,nwCreateStructureMeter())))ids.add(a.id);
 }
 for(const r of w.relations)if(r.kind==='access-binding'&&ids.has(r.sourceId))ids.add(r.targetId);
 const locals=localIds(city,center.id),keep=new Set(),nodes=new Set(),graph=new Map(),ends=new Map();
 const roads=w.entities.filter(e=>e.kind==='road');
 for(const r of roads){
  const pair=[r.payload.startId,r.payload.endId];ends.set(r.id,pair);
  if(!locals.has(r.id))continue;
  for(const id of pair){
   nodes.add(id);if(!graph.has(id))graph.set(id,[]);
   graph.get(id).push(r.id);
  }
 }
 // Keep links used by surviving homes, bridges and streets extending beyond
 // the outline. Connect their junctions back to the regional entry point.
 for(const r of w.relations)if(!ids.has(r.sourceId)&&!ids.has(r.targetId)){
  keep.add(r.sourceId);keep.add(r.targetId);
 }
 for(const e of w.entities)if(e.kind==='bridgeSpan')for(const i of e.geometry.intervals)keep.add(i.carrierId);
 for(const r of city.plan.roads)if(city.roadSettings?.has(r.id)||!locals.has(r.id)||r.incline||r.points.some(p=>!inside(p)))keep.add(r.id);
 const hub=w.entities.find(e=>e.kind==='junction'&&e.geometry.position.x===center.x&&e.geometry.position.y===center.y);
 const root=hub?.id??nodes.values().next().value;
 const previous=new Map([[root,null]]),queue=[root];
 for(const at of queue)for(const road of graph.get(at)??[])for(const to of ends.get(road)){
  if(previous.has(to))continue;
  previous.set(to,{at,road});queue.push(to);
 }
 for(const road of roads)if(keep.has(road.id))for(let id of ends.get(road.id)){
  while(previous.get(id)){
   const step=previous.get(id);keep.add(step.road);id=step.at;
  }
 }
 for(const r of roads){
  if(locals.has(r.id)&&!keep.has(r.id))ids.add(r.id);
  else for(const id of ends.get(r.id))nodes.delete(id);
 }
 for(const id of nodes)if(id!==root&&!keep.has(id))ids.add(id);
 w.entities=w.entities.filter(e=>!ids.has(e.id));
 w.relations=w.relations.filter(r=>!ids.has(r.sourceId)&&!ids.has(r.targetId));
 if(doc.canvas)for(const key of ['objects','regions'])doc.canvas[key]=doc.canvas[key].filter(r=>!ids.has(r.targetId));
 // A single-settlement draft can lose its last styled or labelled object.
 if(doc.canvas&&nwCanvasEmpty(doc.canvas))delete doc.canvas;
 return new Set([...locals].filter(id=>!ids.has(id)));
}
