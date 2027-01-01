// studio · preview-generation.js
import {
  NW_ESTATE_GUILDS, nwAppearanceDocumentCapabilities, nwArchitectShelves, nwAttachTown, nwAutomaticTown,
  nwBankCensus, nwCheckWorldBox, nwCivicCenter, nwCreateStructureMeter, nwEmptyCanvas, nwFitWorldOutlines,
  nwGeometryPathHitsPolygons, nwGeometrySegmentsNear, nwRegionalProfile, nwRegionalRefusal, nwRegionalTownDraft,
  nwRoadCentreline, nwRoadTerminalDegrees, nwRoyalSurvey, nwSettleShelves, nwStartGeneration, nwStudioFor,
  nwTownDocument, nwValidateRoadCorridorContact,
} from "mappo:native";
import {
  checkGeneratedHomes,
} from "../validation/terrace-homes.js";
import {
  continuousRoadBand,
} from "../validation/terrain-occupancy.js";
import {
  nwPlanningGround,
} from "./ground.js";
import {
  nwUpperArchitecture,
} from "./architecture.js";

export function nwAdmitTown(city,p,doc){
 checkGeneratedHomes(doc.project.world);
 const {bytes,planning,view}=nwStartGeneration('landscape',p).admit(nwAppearanceDocumentCapabilities(doc,nwCreateStructureMeter()));
 return {...city,bytes,planning,plan:view.plan,propertyCanvas:doc.canvas};
}

export function nwScreenTownStreets(base,lookup,proposed){
 const roads=[],rims=[],water=[];
 for(const e of base.entities){
  if(e.kind==='road')roads.push(e);
  if(e.kind==='terrainBand'&&!continuousRoadBand(e))rims.push(e.geometry.polygons[0].outer);
  if(e.kind==='waterBody')water.push(e.geometry.polygons);
 }
 const meter=nwCreateStructureMeter(),degrees=nwRoadTerminalDegrees(lookup,meter);
 for(const road of proposed){
  for(const other of roads)nwValidateRoadCorridorContact(road,other,lookup,meter,degrees);
  const points=nwRoadCentreline(road,lookup),radius=road.payload.width/2;
  for(const rim of rims)for(let j=1;j<points.length;j++){
   if(rim.some((v,k)=>nwGeometrySegmentsNear(points[j-1],points[j],v,rim[(k+1)%rim.length],radius,meter)))
    throw Error('Town street crosses a cliff.');
  }
  if(water.some(poly=>nwGeometryPathHitsPolygons(points,radius,poly,meter)))throw Error('Town street crosses water.');
 }
}

export function* nwBuildTownCores(city,p,local,group){
 const towns={cores:[],fallback:[],wards:[],roads:[]};
 const total=city.summary.regionPlan.centers.length;
 let index=0,source;
 for(const c of city.summary.regionPlan.centers){
  yield [30+Math.floor(17*index/total),'Building settlements','Settlement '+(++index)+' of '+total];
  const t=nwRegionalProfile(p,c);
  if(!t.settings.target)continue;
  let reason='No street junction';
  const requested=t.settings.target;
  if(!city.plan.areas.some(e=>e.kind==='terrainBand'))t.landscape.hillside=t.landscape.summit=0;
  // The regional map stays fixed across retries for this center.
  let ground,stock,approaches;
  // Only automatic sizing can relax. Preserve explicit profiles verbatim.
  while(t.settings.target>0){
  try{
   source??=nwTownDocument(city);
   ground??=local?(local.ground??=nwPlanningGround(source.project.world)):nwPlanningGround(source.project.world);
   stock??=source.project.world.entities.filter(e=>!continuousRoadBand(e)&&['junction','road','terrainBand','waterBody','bridgeSpan'].includes(e.kind));
   // A previous core can change the approaches to this one. Compare the
   // ordered road geometry too. Weld and validate every placement anew.
   if(local)approaches??=JSON.stringify([c.x,c.y,stock.filter(e=>e.kind!=='terrainBand'&&e.kind!=='waterBody'),city.plan.roads.map(r=>r.points)]);
   const key=local&&JSON.stringify(t),prior=local?.cores.get(c.id);
   const draft=prior&&prior.approaches===approaches&&prior.key===key?prior.draft:
    nwRegionalTownDraft(t,city,c,p,stock,ground,local);
   const nodes=draft.town.project.world.entities.filter(e=>e.kind==='junction');
   const near=e=>Math.hypot(e.geometry.position.x,e.geometry.position.y);
   const choices=new Set([nodes.slice().sort((a,b)=>near(a)-near(b))[0]]);
   for(const k of ['x','y'])for(const sign of [-1,1])choices.add(nodes.slice().sort((a,b)=>sign*(a.geometry.position[k]-b.geometry.position[k]))[0]);
   for(const node of choices)try{
    const result=nwAttachTown(city,p,c,draft,node,source,group);
    if(local&&approaches.length+key.length<=131072)local.cores.set(c.id,{approaches,key,draft});
    city=result.city;source=result.doc;
    const {roads,wards,...detail}=result.detail;
    towns.cores.push({...detail,requested,target:t.settings.target,streets:roads.length,districts:wards.length});
    towns.roads.push(...roads);towns.wards.push(...wards);
    reason=null;break;
   }catch(e){reason=nwRegionalRefusal(e);}
  }catch(e){reason=nwRegionalRefusal(e);}
  if(!reason||!nwAutomaticTown(p.regionPlan.town))break;
  t.settings.target=Math.floor(t.settings.target/2);
  if(t.settings.target<5)t.places=[];
  }
  if(reason)towns.fallback.push({center:c.id,reason});
 }
 // The original full admission is mandatory before handing off to streets.
 // If a combined archive fails, replay with individual editor admissions.
 if(group&&towns.cores.length)try{city=nwAdmitTown(city,p,source);}
 catch(error){nwRegionalRefusal(error);return null;}
 return {...city,summary:{...city.summary,towns}};
}

export function nwClimbDraft(city,p,t,request,centers,pass,search){
 const doc=pass.read(city),{world}=doc.project,base=world.entities.length;
 const q={...t.landscape,spanX:p.width,spanY:p.height,repairPass:true,search};
 const serial=e=>Number(e.id.split(':').at(-1));
 const rows=world.entities.filter(e=>!continuousRoadBand(e)&&['terrainBand','waterBody'].includes(e.kind)).sort((a,b)=>serial(a)-serial(b));
 const indices=new Map(rows.map((e,i)=>[e.id,i]));
 const survey=nwRoyalSurvey(q,rows.map(e=>({...e,parent:indices.get(e.payload.parentId)??null}))).finish(world).after;
 const owners=world.entities.filter(e=>e.kind==='settlement').sort((a,b)=>serial(a)-serial(b));
 const nearest=f=>centers.reduce((a,b)=>Math.hypot(f.x-b.x,f.y-b.y)<Math.hypot(f.x-a.x,f.y-a.y)?b:a);
 const reserve={base,connectedOnly:true,bounds:p,withinReach:(f,outer)=>{
  const c=nearest(f);
  return outer.every(v=>Math.hypot(v.x-c.x,v.y-c.y)<=Math.max(c.reach,c.width)+30);
 },ownerAt:f=>owners[nearest(f).id-1].id};
 const s=nwSettleShelves(doc.project,q,survey,request,p.regionPlan.buildingSeed,reserve);
 if(reserve.usedRim)search.usedRim=true;
 const counts=city.summary.regionPlan.centers.map(()=>0);
 if(!s.districts.length)return {city,counts,reason:'No connected shelf fit',attempts:s.routes.attempts};
 reserve.populate();
 for(const d of s.districts)counts[nearest(d.center).id-1]+=d.homes;
 const {engine,advanced,packs,nwEstateNames}=nwStudioFor(t).town(t,false,false,'options');
 const banks=nwBankCensus(world);
 s.waterfront={doors:banks.districts.flatMap(d=>d.points),squares:0};
 const landmarks=structuredClone(city.summary.towns.cores.flatMap(r=>r.landmarks));
 // Valley properties are already built and decorated. They cannot
 // serve as empty swap destinations for a civic building.
 const occupied=world.entities.slice(0,base).filter(e=>e.kind==='building').map(e=>({id:e.id,principalId:e.id}));
 const settlement={landmarks,charter:[],masons:[],household:{properties:occupied,attempted:0}};
 const canvas=doc.canvas??=nwEmptyCanvas();
 s.civic=nwCivicCenter({project:doc.project,canvas,settlement},s,t);
 advanced.neighborhood={confluence:true,reclaim:true,living:true,centers:s.civic.places,custom:!!(t.charter||t.household||t.builders)};
 s.architecture=nwUpperArchitecture(world,s,engine,t.settings.form,advanced,p.regionPlan.buildingSeed,t.settings.mode,q.upperHouseholds,{packs,canvas,settlement});
 if(t.household?.labels){
  const names=new Map(s.architecture.household.properties.map(b=>[b.id,nwEstateNames[b.kind]]));
  for(const g of s.architecture.household.guilds??[])names.set(g.principalId,NW_ESTATE_GUILDS[g.trade].main);
  for(const e of world.entities.slice(base))if(names.get(e.id))e.payload.label=names.get(e.id);
 }
 const wings=world.entities.slice(base).filter(e=>e.kind==='building'&&e.payload.functionalClass==='decorative').length;
 let result,reason;
 try{
  // Shelf proposals splice terrain rims, append roads and replace the
  // allocation. Keep the fallback intact without cloning every property.
  const trial={...world,entities:world.entities.map(e=>e.kind==='terrainBand'?structuredClone(e):e)};
  const candidate={...doc,project:{...doc.project,world:trial}};
  s.shelves=nwArchitectShelves(trial,s,q);
  nwCheckWorldBox(trial,p);
  nwFitWorldOutlines(trial,p,city);
  result=pass.accept(city,p,candidate);
 }catch(error){
  reason=nwRegionalRefusal(error);
  nwCheckWorldBox(world,p);
  nwFitWorldOutlines(world,p,city);
  result=pass.accept(city,p,doc);
 }
 return {city:result,settlers:s,counts,wings,attempts:s.routes.attempts,ramps:s.routes.ramps,unmet:s.unmet,reason};
}
