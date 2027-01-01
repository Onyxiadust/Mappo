// generation · regeneration
import {
  guard, nwTrimSettlement, nwTrimStreetGraph, nwAppearanceDocumentCapabilities, nwCreateStructureMeter, nwEvaluateScatter,
  nwGeometryPolygonsContact, nwSettlementHomes, nwStudioSummary, nwSpreadSites, nwStartGeneration, overlaps, studioRegenerationBounds,
} from "mappo:native";
import {
  nwCanvasEmpty,
} from "../persistence/canvas.js";
import {
  trimTerraceLots,
} from "../../elevation/generation/mountains.js";

export function nwOccupiedDraft(city,p,levels,only=null,limit=0,pinned=null,retire=null){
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
 // At minimum road density keep the actual properties on surviving
 // frontage. If none exist, choose the first served feeder in survey order.
 const frontage=new Map();
 if(retire){
  const links=new Map(world.relations.filter(r=>r.kind==='connection').map(r=>[r.sourceId,r.targetId]));
  for(const r of world.relations)if(r.kind==='access-binding')frontage.set(r.sourceId,links.get(r.targetId));
 }
 for(const [id,{i,level,homes,lots,wings}] of groups){
  homes.sort((a,b)=>serial(a)-serial(b));
  // Expansion applies occupancy only to the additional frontage.
  const held=pinned?homes.filter(a=>pinned.has(a.id)):[];
  let fresh=pinned?homes.filter(a=>!pinned.has(a.id)):homes;
  if(retire){
   const rank=new Map([...retire.remove].map((key,i)=>[key,i]));
   for(const r of city.reserves?.get(id)?.corridors??[])rank.set(r.id,rank.size);
   const served=homes.filter(h=>!rank.has(frontage.get(h.id)));
   if(served.length)fresh=served;
   else{
    const first=homes.reduce((a,b)=>rank.get(frontage.get(a.id))<=rank.get(frontage.get(b.id))?a:b);
    fresh=homes.filter(h=>frontage.get(h.id)===frontage.get(first.id));
   }
  }
  const n=retire?fresh.length:pinned?Math.max(held.length,Math.min(limit||homes.length,held.length+Math.round(fresh.length*level/100))):Math.min(limit||homes.length,homes.length,Math.max(1,Math.round(homes.length*level/100)));
  counts[i]=n;eligible[i]=retire?n:homes.length;
  if(n===homes.length&&!retire)continue;
  const keep=new Set([...held,...nwSpreadSites(fresh,n-held.length,p.regionPlan.parcelSeed)]);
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
 // Park unused generated streets with the sites they serve. A deliberate
 // request for extra roads wins. Expansion keeps its existing frontage.
 for(const [id,{i,homes}] of groups){
  const reserve=reserves.get(id),density=city.settlementSettings?.get(id)?.roads??50;
  if(!reserve||pinned||!retire&&(density>50||homes.length<2))continue;
  const prior=city.reserves?.get(id)?.corridors??[];
  const roads=city.plan.roads.concat(prior),vacant=new Set(removed.keys());
  // The initial road target also scales spare branches in seeded towns.
  const spare=city.characterProfiles?density/50:1;
  const fraction=retire||density===0?0:(counts[i]-1)/(homes.length-1)*spare;
  const center=city.summary.regionPlan.centers[i];
  nwTrimStreetGraph({...city,plan:{...city.plan,roads}},world,areas.get(id),center,vacant,{fraction,keep:retire?.keep},null);
  for(const key of vacant)if(!removed.has(key))removed.set(key,id);
  reserve.corridors=roads.filter(r=>removed.get(r.id)===id);
 }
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
 // Road removal is an applied layout edit. Only subsequent occupancy
 // changes may restore homes, and only on the resulting street network.
 if(retire)reserves.delete(only);
 const canonical=(a,b)=>a.id<b.id?-1:a.id>b.id?1:0;
 world.entities.sort(canonical);world.relations.sort(canonical);
 const actual=nwSettlementHomes(world,nwCreateStructureMeter());
 for(const [i,t] of towns.entries()){
  counts[i]=actual.get(t.id);
  if(!counts[i])throw Error('Every settlement needs a functional building.');
 }
 if(only)trimTerraceLots(world,pinned??undefined);
 const labels=new Map();
 for(const e of world.entities)if(e.kind==='building'&&e.payload.label)labels.set(e.id,e.payload.label);
 const summary=nwStudioSummary({...city.summary,distributed:!!reserves.size,
  parcels:{...parcels,eligible},buildings:{...b,signs:labels.size}},world,actual);
 summary.buildings.available=summary.buildings.count;
 const {bytes,view,planning}=nwStartGeneration('landscape',p).admit(nwAppearanceDocumentCapabilities(doc,nwCreateStructureMeter()));
 const result={...city,recipe:p,reserves,summary,bytes,plan:view.plan,planning,propertyCanvas:doc.canvas,propertyLabels:labels,landmarks};
 if(city.wilderness){
  const instances=doc.scatter?nwEvaluateScatter(doc.scatter,doc.project,nwCreateStructureMeter(),doc.palette).instances:[];
  result.wilderness={...city.wilderness,project:doc.project,instances};
  summary.wild={...summary.wild,instances:instances.length};
 }
 return result;
}

export function trim(city,doc,area,center,edit=null){
 // Protect admitted crossings and their paths back to the hub.
 const bands=city.plan.areas.filter(a=>a.kind==='terrainBand');
 const rims=bands.length?guard({areas:bands,paths:[]},city.recipe):null;
 return nwTrimSettlement(city,doc,area,center,edit,rims,nwCanvasEmpty);
}
