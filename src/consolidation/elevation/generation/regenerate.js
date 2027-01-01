// regenerate · studio-regenerate.js
import {continuousRoadBand,verifyClimb} from "../validation/terrain-occupancy.js";
import {
  fitStreetPlacements, trimTerraceLots, varyStreetHomes,
} from "./mountains.js";
import {
  nwStreetSurvey, nwStreetSelection, guard, localIds, nwProtectNeighborhood, nwAppearanceDocumentCapabilities, nwCheckWorldBox, nwCreateStructureMeter, nwEvaluateScatter,
  nwGeoBox, nwGeoBoxesMeet, nwGeoPointNearSegment, nwGeoSegmentsNear, nwGeometryPathHitsPolygons,
  nwGeometryPointLocation, nwGeometryPolygonsContact, nwSettlementHomes, nwSpreadSites, nwStartGeneration,
  nwStudioSummary, nwStreetParcels, nwTownDocument, overlaps, studioRegenerationBounds, trim,
} from "mappo:native";
import {
  nwLocalStreets,
} from "./local-streets.js";
import {
  terraceRule,
} from "../validation/terrace-homes.js";

export function nwOccupiedDraft(city,p,levels,only=null,limit=0,pinned=null){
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
  // Expansion applies occupancy only to the additional frontage.
  const held=pinned?homes.filter(a=>pinned.has(a.id)):[];
  const fresh=pinned?homes.filter(a=>!pinned.has(a.id)):homes;
  const n=pinned?Math.max(held.length,Math.min(limit||homes.length,held.length+Math.round(fresh.length*level/100))):Math.min(limit||homes.length,homes.length,Math.max(1,Math.round(homes.length*level/100)));
  counts[i]=n;eligible[i]=homes.length;
  if(n===homes.length)continue;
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
  if(!doc.canvas.objects.length&&!doc.canvas.regions.length&&!Object.keys(doc.canvas.defaults).length)delete doc.canvas;
 }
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

// Use the same hard rims and grade test as final road admission. A road
// may follow continuous ground, but each climb needs its own clear landing.
export function nwStreetTerrain(entities,box,polygons){
 const cliffs=[],meter=nwCreateStructureMeter();
 const bounds={minX:box.l,minY:box.b,maxX:box.r,maxY:box.t};
 let active=false;
 for(const e of entities.values()){
  if(e.kind!=='terrainBand')continue;
  const ring=e.geometry.polygons[0].outer;
  const extent=nwGeoBox(ring,meter);
  if(!nwGeoBoxesMeet(bounds,extent,0))continue;
  if(!active)active=nwGeometryPathHitsPolygons([...ring,ring[0]],0,polygons,meter);
  if(continuousRoadBand(e))continue;
  cliffs.push({id:e.id,ring,box:extent,rise:Math.abs(e.payload.deltaMm)/1000});
 }
 if(!active)return null;
 const blocked=Symbol('unusable climb');
 const refuse=()=>{throw blocked};
 return (a,b,width)=>{
  const m=nwCreateStructureMeter(),radius=width/2,box=nwGeoBox([a,b],m);
  for(const {id,ring,box:bounds,rise} of cliffs){
   if(!nwGeoBoxesMeet(box,bounds,radius))continue;
   const touches=(p,q)=>a===b?nwGeoPointNearSegment(a,p,q,radius,m):nwGeoSegmentsNear(a,b,p,q,radius,m);
   if(!ring.some((p,i)=>touches(p,ring[(i+1)%ring.length])))continue;
   if(a===b)return null;
   try{verifyClimb([a,b],radius,{bandId:id},cliffs,rise,.25,refuse,m);}
   catch(error){if(error===blocked)return null;throw error;}
   return id;
  }
  return 'ordinary';
 };
}

export function* nwRegenerateSettlementSteps(city,id,seed,settings,preserve,expansion=null){
 const number=city.ownership?.towns.get(id),area=city.plan.areas.find(a=>a.id===id&&a.kind==='settlement');
 if(!number||!area)throw Error('Choose a populated settlement.');
 if(area.polygons.length!==1||area.polygons[0].holes.length)throw Error('Regeneration needs one continuous outline without holes.');
 if(settings){
  for(const key of ['density','roads','commerce','wealth','limit']){
   const value=settings[key];
   if(!Number.isInteger(value)||value<0||value>(key==='limit'?300:100))throw Error('Invalid settlement setting.');
  }
  if(!['auto','hamlet','village','town','city'].includes(settings.type)||typeof settings.name!=='string'||settings.name.length>48)throw Error('Invalid settlement profile.');
 }
 let edit=expansion;
 const reshaped=city.changedOutlines?.has(id);
 if(preserve&&settings){
  const density=city.recipe.regionPlan.density;
  const prior=city.settlementSettings?.get(id)??{density:density[number]??density[0],limit:0,roads:50,commerce:50,wealth:50,type:'auto'};
  // A preview is relative to the applied map. Even an equivalent slider
  // value must preserve the layout. Explicit rerolls use preserve=false.
  const style=prior.commerce!==settings.commerce||prior.wealth!==settings.wealth;
  const occupancy=prior.density!==settings.density||prior.limit!==settings.limit;
  if(prior.roads===settings.roads&&prior.type===settings.type&&(style||!occupancy&&(prior.name??'')===settings.name)){
   yield [35,'Surveying occupied street frontage'];
   const result=occupancy?nwOccupiedDraft(city,city.recipe,{[number]:settings.density},id,settings.limit):{...city};
   result.settlementSettings=new Map(city.settlementSettings).set(id,{...settings});
   const world=style?null:JSON.parse(new TextDecoder().decode(result.bytes)).project.world;
   if(world)nwCheckWorldBox(world,city.recipe);
   return {city:result,world,homes:result.summary.buildings.counts[number-1],streets:0,characterOnly:!occupancy};
  }
 }
 if(preserve&&settings&&(!reshaped||settings.roads!==(city.settlementSettings?.get(id)?.roads??50))){
  const density=city.recipe.regionPlan.density;
  const previous=city.settlementSettings?.get(id)??{density:density[number]??density[0],limit:0,roads:50,commerce:50,wealth:50,type:'auto'};
  const profile=['commerce','wealth','type'].some(k=>previous[k]!==settings[k]);
  if(previous.roads!==settings.roads||profile&&city.settlementSettings?.has(id)){
   edit=nwStreetSelection(nwStreetSurvey(city,id,seed),settings.roads);
   if(edit.floor&&previous.type===settings.type){
    yield [40,'Keeping homes on connected frontage'];
    const settlementSettings=new Map(city.settlementSettings).set(id,{...settings});
    const sparse=nwOccupiedDraft({...city,settlementSettings},city.recipe,{[number]:100},id,0,null,edit);
    const result=settings.density<100||settings.limit?
     nwOccupiedDraft(sparse,city.recipe,{[number]:settings.density},id,settings.limit):sparse;
    const {world}=JSON.parse(new TextDecoder().decode(result.bytes)).project;
    nwCheckWorldBox(world,city.recipe);
    return {city:result,world,homes:result.summary.buildings.counts[number-1],streets:0,densityOnly:true};
   }
   const same=!profile&&previous.density===settings.density&&previous.limit===settings.limit;
   if(!reshaped&&same&&!edit.add.length&&!edit.remove.size){
    const settlementSettings=new Map(city.settlementSettings).set(id,{...settings});
    const {world}=JSON.parse(new TextDecoder().decode(city.bytes)).project;
    nwCheckWorldBox(world,city.recipe);
    return {world,city:{...city,settlementSettings},homes:city.summary.buildings.counts[number-1],streets:0,densityOnly:true};
   }
   edit.partial=!reshaped&&same&&settings.density===100&&!settings.limit&&!city.reserves?.has(id);
  }
  // Changing a cap or name must not reroll streets. An explicit regeneration
  // with all settings unchanged still requests a new layout.
  const occupancy=previous.density!==settings.density||previous.limit!==settings.limit;
  if((occupancy||(previous.name??'')!==settings.name)&&['roads','commerce','wealth','type'].every(k=>previous[k]===settings[k])){
   yield [40,occupancy?'Spacing homes along existing streets':'Updating settlement name'];
   const result=occupancy?nwOccupiedDraft(city,city.recipe,{[number]:settings.density},id,settings.limit):{...city};
   result.settlementSettings=new Map(city.settlementSettings).set(id,{...settings});
   const {world}=JSON.parse(new TextDecoder().decode(result.bytes)).project;
   nwCheckWorldBox(world,city.recipe);
   return {world,city:result,homes:result.summary.buildings.counts[number-1],streets:0,densityOnly:true};
  }
 }
 const doc=JSON.parse(new TextDecoder().decode(city.bytes)),centers=city.summary.regionPlan.centers.slice(),original=centers[number-1];
 const kept=expansion?localIds(city,number):trim(city,doc,area,original,edit),world=doc.project.world,outer=area.polygons[0].outer;
 const inside=p=>nwGeometryPointLocation(p,area.polygons,nwCreateStructureMeter())==='inside';
 const distance=p=>Math.hypot(p.x-original.x,p.y-original.y);
 const attached=new Set();
 for(const e of world.entities)if(kept.has(e.id)){attached.add(e.payload.startId);attached.add(e.payload.endId);}
 const nodes=world.entities.filter(e=>e.kind==='junction'&&attached.has(e.id)).map(e=>({...e.geometry.position,id:e.id})).filter(inside).sort((a,b)=>distance(a)-distance(b));
 const anchor=inside(original)?original:nodes[0];
 if(!anchor&&expansion)return null;
 if(!anchor)throw Error('Include a street junction in the outline to connect the new streets.');
 const reach=Math.max(...outer.map(p=>Math.hypot(p.x-anchor.x,p.y-anchor.y)));
 const size=studioRegenerationBounds(area.polygons);
 if(reach>Math.max(city.recipe.width,city.recipe.height)*2)throw Error('Keep the outline within the world survey.');
 centers[number-1]={...original,x:anchor.x,y:anchor.y,outer,reach,width:Math.max(10,Math.min(size.r-size.l,size.t-size.b))};
 const formatVersion=city.recipe.wildBase??city.recipe.sculptBase??city.recipe.formatVersion;
 const p={...city.recipe,formatVersion,regionPlan:{...city.recipe.regionPlan,...(expansion?{}:{streetSeed:seed,parcelSeed:seed,buildingSeed:seed})}};
 const level=settings?.density??p.regionPlan.density[number]??p.regionPlan.density[0];
 p.regionPlan.density={...p.regionPlan.density,[number]:100};
 yield [15,'Checking regional connections'];
 // A street edit can validate the removals and insertions as one
 // document. Exclude removed records from the obstruction survey.
 const document=nwAppearanceDocumentCapabilities(doc,nwCreateStructureMeter());
 const base=edit?null:nwStartGeneration('landscape',p).admit(document);
 const live=edit&&new Set(world.entities.map(e=>e.id));
 const plan=edit?{areas:city.plan.areas.filter(a=>live.has(a.id)),paths:city.plan.paths.filter(a=>live.has(a.id))}:base.view.plan;
 if(expansion)plan.areas.push(...expansion.vacant);
 const refill={center:number,area,settings:settings?{...settings,limit:0}:null,anchors:nodes,...guard(plan,p)};
 if(expansion)nwProtectNeighborhood(refill,expansion);
 if(edit)Object.assign(refill,{document,edit});
 const network={...city,refill,bytes:base?.bytes,plan,summary:{...city.summary,regionPlan:{...city.summary.regionPlan,centers}}};
 yield [35,'Rebuilding local streets'];
 const streets=nwLocalStreets(network,p);
 const fresh=streets.streetGroups.get(number)??[];
 // A protected crossing can already serve the entire outline. Refit its
 // existing frontage when no additional branch fits. Lot and home
 // admission below still require a working driveway for every home.
 if(!edit&&!fresh.length&&!streets.plan.roads.some(r=>kept.has(r.id)&&!r.incline))
  throw Error('No connected local street fits. Extend the outline around a junction.');
 yield [50,'Fitting lots and homes',fresh.length+' new street segments'];
 let layout=nwStreetParcels(streets,p);
 const fitted=nwTownDocument(layout);
 const oldLots=new Set(world.entities.filter(e=>e.kind==='parcel').map(e=>e.id));
 const retained=new Set(world.entities.map(e=>e.id));
 const varied=varyStreetHomes(fitted.project.world,p.regionPlan,retained);
 const trimmed=trimTerraceLots(fitted.project.world,oldLots);
 const adjusted=fitStreetPlacements(fitted,p,retained);
 if(adjusted||trimmed||varied){
  const {bytes,view,planning}=adjusted??nwStartGeneration('landscape',p).admit(fitted);
  layout={...layout,bytes,plan:view.plan,planning};
 }
 if(expansion&&layout.summary.buildings?.count!==layout.summary.parcels.count)return null;
 if((!edit?.partial&&!layout.summary.buildings?.counts[number-1])||layout.summary.buildings.count!==layout.summary.parcels.count)
  throw Error('No complete set of homes fits these streets. Try another layout or widen the outline.');
 const reserves=new Map(city.reserves),changedOutlines=new Set(city.changedOutlines);
 reserves.delete(id);changedOutlines.delete(id);
 // A rebuild replaces only this settlement's reserve. Scatter is checked
 // once below against the finished layout, alongside the other towns.
 const rebuiltStreets=new Map(city.rebuiltStreets);
 rebuiltStreets.set(number,new Set([...kept,...fresh]));
 const built=level<100||settings?.limit
  ?nwOccupiedDraft({...layout,rebuiltStreets,settlementSettings:new Map(city.settlementSettings).set(id,settings),reserves,wilderness:null},p,{[number]:level},id,settings?.limit,expansion?live:null)
  :layout;
 if(built!==layout&&built.reserves.has(id))reserves.set(id,built.reserves.get(id));
 yield [87,'Checking homes and vegetation'];
 const final=JSON.parse(new TextDecoder().decode(built.bytes)),project=final.project;
 nwCheckWorldBox(project.world,p);
 terraceRule(null,project.world);
 const homes=nwSettlementHomes(project.world,nwCreateStructureMeter());
 if([...homes.values()].includes(0))throw Error('Every settlement needs a functional building.');
 const labels=new Map(),active=new Set();
 for(const e of project.world.entities){
  active.add(e.id);
  if(e.kind==='building'&&e.payload.label)labels.set(e.id,e.payload.label);
 }
 const wilderness=city.wilderness?{...city.wilderness,project,instances:final.scatter?nwEvaluateScatter(final.scatter,project,nwCreateStructureMeter(),final.palette).instances:[]}:null;
 const landmarks=new Set([...(city.landmarks??[]),...(built.landmarks??[])].filter(id=>active.has(id)));
 const summary=nwStudioSummary({...city.summary,distributed:!!reserves.size,
  regionPlan:{...city.summary.regionPlan,centers}},project.world,homes);
 if(expansion&&summary.buildings.civilization){
  const civic=summary.buildings.civilization.slice(),prior=civic[number-1];
  const uses={...prior?.uses};
  for(const [name,n] of Object.entries(built.summary.buildings.civilization?.[number-1]?.uses??{}))uses[name]=(uses[name]??0)+n;
  civic[number-1]={...prior,uses};
  summary.buildings.civilization=civic;
  summary.buildings.signs=labels.size;
 }
 if(!expansion&&summary.buildings.civilization){
  summary.buildings.civilization=summary.buildings.civilization.slice();
  summary.buildings.civilization[number-1]=built.summary.buildings.civilization?.[number-1]??{uses:{},landmarks:[]};
 }
 const settlementSettings=new Map(city.settlementSettings);
 if(settings)settlementSettings.set(id,{...settings});
 return {world:project.world,streets:fresh.length,homes:summary.buildings.counts[number-1],
  city:{...city,propertyDesigns:built.propertyDesigns,settlementSettings,reserves,changedOutlines,bytes:built.bytes,plan:built.plan,planning:built.planning,rebuiltStreets,propertyLabels:labels,
   propertyCanvas:final.canvas,landmarks,wilderness,summary}};
}
