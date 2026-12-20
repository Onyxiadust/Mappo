import {nwDiversityWord} from './engine/town-generator.js';
import {nwGeometryPolygonsContact,nwGeometryPathHitsPolygons} from './engine/world-geometry.js';
import {nwUpperHouseholds} from './upper-households.js';
// RGEO-09F-B. Civic placement runs first. Only the remaining upper
// footprints can change. Match the actual parcel by owner and entry.
import {nwCreateStructureMeter} from './engine/world-structure.js';
import {nwGeometryPointLocation,nwGeometryWorldPolygons,nwClassifyOccupiedArea} from './engine/world-geometry.js';

export function nwUpperArchitecture(world,s,engine,form,advanced,seed,mode=null,share=null,estate=null){
 const districts=new Map(s.districts.map((d,i)=>[d.region,{d,i,lots:[],next:0}]));
 const owner=new Map(world.relations.filter(r=>r.kind==='admin-owner').map(r=>[r.sourceId,r.targetId]));
 const civic=new Set(s.civic.places.map(v=>v.id));
 const regional=estate?.frontage;
 const plots=regional&&new Map(world.entities.filter(e=>e.kind==='parcel').map(e=>[e.id,e.geometry.polygons]));
 const parcels=new Map(),rows=[],masons=[],forms={},m=nwCreateStructureMeter();
 let landmarks=0;
 for(const e of world.entities)if(e.kind==='parcel'){
  parcels.set(e.geometry.polygons,e.id);
  districts.get(owner.get(e.id))?.lots.push(e.geometry.polygons);
 }
 for(const e of world.entities)if(e.kind==='building'){
  const site=regional?.get(e.id);
  if(regional&&!site)continue;
  const group=districts.get(owner.get(e.id));
  if(!group)continue;
  const {d,i,lots}=group,index=group.next++;
  const {x,y,rotation}=e.geometry.transform,entry={x,y};
  const lot=site?plots.get(site.parcel):lots.find(l=>nwGeometryPointLocation(entry,l,m)==='inside');
  if(!lot)throw Error('Missing upper parcel at a building entrance.');
  const detail=d.frontage?.find(f=>Math.hypot(f.entry.x-x,f.entry.y-y)<1e-6);
  if(civic.has(e.id)){landmarks++;continue;}
  rows.push({e,parcelId:parcels.get(lot),entry,rotation,lot,ring:lot[0].outer,index:rows.length,key:'upper:'+i+':'+index,
   street:site?'regional:'+site.street.split(':').at(-1):'upper:'+i,elevated:!site,detail,localForm:detail?.form,original:e.geometry.polygons[0]});
 }
 engine.nwFitUpperLots(rows,form,advanced,seed,m,mode);
 // An uphill civic move releases a valley lot after the first pass.
 // Give that lot the same options before counting either zone.
 const released=[];
 for(const {id,district} of s.civic.vacated??[]){
  const e=world.entities.find(b=>b.id===id),{x,y,rotation}=e.geometry.transform,entry={x,y};
  const lot=[...parcels.keys()].find(l=>nwGeometryPointLocation(entry,l,m)==='inside');
  const row={e,parcelId:parcels.get(lot),entry,rotation,lot,ring:lot[0].outer,key:'released:'+released.length,street:'valley',released:true};
  engine.nwFitUpperLots([row],form,advanced,seed,m,district??mode);
  rows.push(row);released.push(row);
 }
 const stamps=[];
 if(estate)nwStampHeights(world,rows,engine,estate.packs,seed,m,stamps);
 for(const {e,shape,lot,detail,mason,district,entry,form:chosen,stamped,released:valley} of rows){
  if(stamped){forms.stamp=(forms.stamp??0)+1;continue;}
  const geometry={...e.geometry,polygons:[shape]};
  const footprint=nwGeometryWorldPolygons({...e,geometry},m);
  if(nwClassifyOccupiedArea(footprint,lot,m)!=='contained')throw Error('Upper footprint exceeds the surveyed parcel.');
  e.geometry=geometry;
  if(detail)detail.form=chosen;
  if(mason){
   (valley?estate.settlement.masons:masons).push({...entry,...mason,id:e.id,district});
   if(detail)detail.district=district;
  }
  if(!valley)forms[chosen]=(forms[chosen]??0)+1;
 }
 // V39 defers all ordinary households until civic moves are complete.
 // Bring the exact parcel and original seed key into the common fitter.
 if(advanced?.universal){
  const byId=new Map(world.entities.map(e=>[e.id,e]));
  for(const site of estate.settlement.charter){
   const {district,principalId,parcelId,key}=site,e=byId.get(principalId);
   const {x,y,rotation}=e.geometry.transform,lot=byId.get(parcelId).geometry.polygons;
   const row={e,site,parcelId,entry:{x,y},rotation,lot,ring:lot[0].outer,key,district,shape:e.geometry.polygons[0],released:true};
   rows.push(row);released.push(row);
  }
 }
 const household=share===null?null:nwUpperHouseholds(world,rows.filter(r=>!r.stamped&&!r.released),advanced,share,seed,m);
 if(estate){
  household.growth=[];
  const reclaimed=nwUpperHouseholds(world,released,advanced,share,seed,m);
  reclaimed.growth=[];
  const entities=new Map(world.entities.map(e=>[e.id,e]));
  for(const row of rows){
   if(row.stamped)continue;
   const {e,district,parcelId}=row,principalId=e.id,{x,y}=e.geometry.transform;
   const group=row.released?reclaimed:household;
   const wings=group.properties.filter(b=>b.principalId===principalId);
   const memberIds=wings.map(b=>b.id),members=[e,...memberIds.map(id=>entities.get(id))];
   const {wealth,material,profile}=advanced.charter[district];
   if(!row.site)e.payload.height=Math.max(3,e.payload.height+Math.round((wealth-50)/16));
   for(const b of row.site?members.slice(1):members)estate.canvas.objects.push({targetId:b.id,settings:{generatedRoofFields:['profile','material','visualHeightMetres'],roof:{profile,material,visualHeightMetres:Math.min(30,b.payload.height)}}});
   if(advanced.neighborhood){
    const builder=estate.settlement.builders?.find(b=>b.id===principalId);
    if(builder){
     builder.door={x,y};builder.setback=Math.hypot(x-builder.street.x,y-builder.street.y);
    }
   }
   if(row.site)Object.assign(row.site,{x,y,memberIds});
   else estate.settlement.charter.push({district,x,y,principalId,memberIds,styled:true});
   if(!wings.length||!advanced.household.growth)continue;
   // The shared bay fitter assumes convex parcels. Check the actual
   // footprint and all other members and approaches before each edit.
   const paths=wings.filter(w=>w.pathId).map(w=>entities.get(w.pathId).geometry.points);
   paths.push(entities.get(world.relations.find(r=>r.sourceId===principalId&&r.kind==='access-binding').targetId).geometry.points);
   const clearBay=(i,corners)=>{
    const bay=[{outer:corners,holes:[]}];
    return nwClassifyOccupiedArea(bay,row.lot,m)==='contained'&&
     !members.some((b,j)=>i!==j&&nwGeometryPolygonsContact(nwGeometryWorldPolygons(b,m),bay,m))&&
     !paths.some(path=>nwGeometryPathHitsPolygons(path,.51,bay,m));
   };
   const size=(tag,n)=>nwDiversityWord(seed,'buildings',row.key,tag)%n;
   const fit={main:e.geometry.polygons[0],door:e.geometry.transform,extras:members.slice(1)};
   const edits=[];
   engine.nwGrowEstate({s:row,rotation:row.rotation,index:0,size,clearBay},fit,fit,advanced.household.growth,1,1,edits,m);
   for(const {index,phase,corners,area} of edits)group.growth.push({id:members[index].id,principalId,parcelId,phase,corners,area});
  }
  const valley=estate.settlement.household;
  if(advanced.universal)Object.assign(valley,{fitted:reclaimed.fitted,routed:reclaimed.routed});
  if(reclaimed.neighbors)valley.neighbors=reclaimed.neighbors;
  valley.attempted+=reclaimed.attempted;valley.capacityLimited||=reclaimed.capacityLimited;
  for(const k of ['properties','courts','guilds','growth'])if(reclaimed[k].length)(valley[k]??=[]).push(...reclaimed[k]);
  for(const b of estate.settlement.masons){
   const e=entities.get(b.id),{x,y}=e.geometry.transform;
   Object.assign(b,{x,y});
  }
 }
 if(household)for(const b of masons){
  const {x,y}=rows.find(r=>r.e.id===b.id).e.geometry.transform;
  Object.assign(b,{x,y});
 }
 return {...(estate?{stamps}:{}),...(household?{household}:{}),count:rows.length-released.length,landmarks,forms,...(mode?{masons}:{})};
}

// Reuse the same port rebasing, fit margin and image handling as the valley.
function nwStampHeights(world,rows,engine,packs,seed,m,stamps){
 const ids=new Map(),sources=new Map();
 world.allocation=structuredClone(world.allocation);
 const allocation=world.allocation.namespaces[0];
 const add=(key,kind,geometry,data)=>{
  const id='e:'+allocation.namespace+':'+(++allocation.highWater),payload=structuredClone(data);
  if(payload.imageResourceId)payload.imageResourceId=ids.get(payload.imageResourceId);
  ids.set(key,id);world.entities.push({id,kind,geometry,origin:'generated',payload});
 };
 for(const row of rows){
  const {district,e,entry,rotation,key,detail}=row,pack=packs[district];
  if(!pack)continue;
  if(!sources.has(district))sources.set(district,engine.nwTownStamps(pack.text,pack.percent,m,'high:'+district+':'));
  const size=(tag,n)=>nwDiversityWord(seed,'buildings',key,tag)%n;
  const t=engine.nwChooseHouseStamp(sources.get(district),row,entry,engine.nwStreetNormal(rotation),size,add,m);
  if(!t)continue;
  const {ports,height,imageResourceId,imagePlacement}=t.payload;
  e.geometry.polygons=t.polygons;
  e.payload={functionalClass:'access-required',ports,height,assetDefinitionId:ids.get(t.key),
   ...(t.imageKey?{imageResourceId:ids.get(imageResourceId),imagePlacement}:{})};
  world.relations.find(r=>r.sourceId===e.id&&r.kind==='access-binding').payload.entrance.key=ports[0].key;
  row.stamped=true;if(detail)detail.form='stamp';
  stamps.push({id:e.id,district,...entry});
 }
}
