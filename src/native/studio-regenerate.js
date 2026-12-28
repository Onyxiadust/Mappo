import {nwSettlementDelta,nwServedStreets} from './settlement-expansion.js';
import {nwTaggedDraft,nwApplyCharacter} from './settlement-character.js';
import {nwAppearanceDocumentCapabilities} from './engine/preview-host.js';
import {nwCheckWorldBox,nwOnMap} from './world-bounds.js';
import {nwFinishStudioSteps} from './studio-progress.js';
// A Studio-only rebuild. The draft keeps its recipe and its world identity.
// Only streets explicitly recorded by the local generators can be retired.
import {NW_LIMITS,nwCreateStructureMeter} from './engine/world-structure.js';
import {nwGeometryPointLocation,nwGeometrySegmentsNear,nwGeometryPathHitsPolygons,nwGeometryPolygonsContact,nwSegmentRelation} from './engine/world-geometry.js';
import {nwSettlementHomes} from './engine/world-relationships.js';
import {nwEvaluateScatter} from './engine/world-scatter.js';
import {nwStartGeneration} from './generation-foundation.js';
import {nwNeighborhood,nwLocalStreets} from './local-streets.js';
import {nwStreetParcels,nwSpreadSites} from './street-parcels.js';

// Ownership can change without any street or lot being rebuilt. Recount
// the accepted entities, keeping the planner's eligibility data separate.
export function nwStudioSummary(summary,world,homes=nwSettlementHomes(world,nwCreateStructureMeter())){
 if(!summary.buildings)return summary;
 const serial=e=>Number(e.id.split(':').at(-1));
 const towns=world.entities.filter(e=>e.kind==='settlement').sort((a,b)=>serial(a)-serial(b));
 const index=new Map(towns.map((t,i)=>[t.id,i])),owners=new Map();
 for(const r of world.relations)if(r.kind==='admin-owner')owners.set(r.sourceId,r.targetId);
 const lots=towns.map(()=>0),counts=towns.map(t=>homes.get(t.id)??0),totals=towns.map(()=>0);
 const m=nwCreateStructureMeter();
 let count=0,wings=0,rural=0;
 for(const e of world.entities){
  if(e.kind!=='parcel'&&e.kind!=='building')continue;
  let parent=e.id;
  while(owners.has(parent)&&!index.has(parent)){m.spend();parent=owners.get(parent);}
  const i=index.get(parent);
  if(e.kind==='parcel'){
   if(i===undefined)rural++;else lots[i]++;
  }else{
   if(i!==undefined)totals[i]++;
   if(e.payload.functionalClass==='access-required')count++;else wings++;
  }
 }
 return {...summary,
  parcels:{...summary.parcels,counts:lots,count:lots.reduce((a,b)=>a+b,0),rural},
  buildings:{...summary.buildings,counts,totals,count,wings,rural:count-counts.reduce((a,b)=>a+b,0)}};
}

// Use a strict interior point for both the numbered marker and Inspect.
// A concave outline can exclude its previous center and its centroid.
export function nwStudioCenter(center,polygons,world){
 const m=nwCreateStructureMeter(),inside=p=>nwGeometryPointLocation(p,polygons,m)==='inside';
 let point=center;
 if(!inside(center)){
  // Prefer the nearest existing junction, matching local street generation.
  let best=Infinity;
  for(const e of world.entities)if(e.kind==='junction'){
   const p=e.geometry.position,d=Math.hypot(p.x-center.x,p.y-center.y);
   if(d<best&&inside(p)){best=d;point=p;}
  }
  if(best===Infinity){
   // Intersect an open horizontal strip between distinct vertex heights.
   // Even-odd pairs skip holes and work for deeply indented outlines.
   const rings=polygons.flatMap(p=>[p.outer,...p.holes]);
   const ys=[...new Set(rings.flat().map(p=>p.y))].sort((a,b)=>a-b);
   let gap=0,y;
   for(let i=1;i<ys.length;i++)if(ys[i]-ys[i-1]>gap){
    gap=ys[i]-ys[i-1];y=ys[i-1]+gap/2;
   }
   const xs=[];
   for(const ring of rings){
    let a=ring.at(-1);
    for(const b of ring){
     if((a.y>y)!==(b.y>y))xs.push(a.x+(b.x-a.x)*((y-a.y)/(b.y-a.y)));
     a=b;
    }
   }
   xs.sort((a,b)=>a-b);
   let span=0;
   for(let i=1;i<xs.length;i+=2)if(xs[i]-xs[i-1]>span){
    span=xs[i]-xs[i-1];point={x:xs[i-1]+span/2,y};
   }
   if(!inside(point))throw Error('Could not place a marker inside this settlement.');
  }
 }
 const {x,y}=point;
 const outer=polygons.find(p=>nwGeometryPointLocation(point,[p],m)==='inside').outer;
 const box=studioRegenerationBounds(polygons);
 let reach=0;
 for(const p of polygons)for(const v of p.outer)reach=Math.max(reach,Math.hypot(v.x-x,v.y-y));
 return {...center,x,y,outer,reach,width:Math.max(10,Math.min(box.r-box.l,box.t-box.b))};
}

function nwProtectNeighborhood(refill,expansion){
 const unsafe=refill.unsafe;
 refill.unsafe=polygons=>unsafe(polygons)||nwGeometryPolygonsContact(polygons,expansion.before,nwCreateStructureMeter());
}

function localIds(city,center){
 if(city.rebuiltStreets?.has(center))return city.rebuiltStreets.get(center);
 const ids=new Set(city.streetGroups?.get(center));
 const towns=city.summary.towns;
 let i=0;
 for(const core of towns?.cores??[]){
  if(core.center===center)for(const id of towns.roads.slice(i,i+core.streets))ids.add(id);
  i+=core.streets;
 }
 return ids;
}
function studioRegenerationBounds(polygons){
 let l=Infinity,b=Infinity,r=-Infinity,t=-Infinity;
 for(const p of polygons)for(const v of p.outer){l=Math.min(l,v.x);b=Math.min(b,v.y);r=Math.max(r,v.x);t=Math.max(t,v.y);}
 return {l,b,r,t,x:(l+r)/2,y:(t+b)/2};
}
function overlaps(a,b){return a.l<=b.r&&a.r>=b.l&&a.b<=b.t&&a.t>=b.b;}
// Select whole households only after fitting the complete street network,
// including the original core and upland districts. Unselected records stay
// in the private draft so the popup can restore the same sites on infill.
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

function trim(city,doc,area,center,edit=null){
 return nwTrimSettlement(city,doc,area,center,edit,null,canvas=>!canvas.objects.length&&!canvas.regions.length&&!Object.keys(canvas.defaults).length);
}
export function nwTrimSettlement(city,doc,area,center,edit,rims,empty){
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
 // Reuse whole properties only outside the changed corridors. Expand
 // through parcel membership and access before retaining any record.
 if(edit?.partial){
  const changed=edit.add.map(e=>({points:[e.a,e.b],width:e.width}));
  for(const r of city.plan.roads)if(edit.remove.has(r.id))changed.push(r);
  const boxes=[];
  for(const r of changed)for(let i=1;i<r.points.length;i++){
   const a=r.points[i-1],b=r.points[i],d=r.width/2+2;
   boxes.push({l:Math.min(a.x,b.x)-d,r:Math.max(a.x,b.x)+d,t:Math.max(a.y,b.y)+d,b:Math.min(a.y,b.y)-d});
  }
  const affected=new Set(),access=new Map(),groups=new Map();
  for(const r of w.relations){
   if(r.kind==='access-binding')access.set(r.sourceId,r.targetId);
   if(r.kind==='connection'&&edit.remove.has(r.targetId))affected.add(r.sourceId);
  }
  const areas=city.plan.areas.filter(a=>ids.has(a.id)).map(a=>({...studioRegenerationBounds(a.polygons),id:a.id,kind:a.kind}));
  const lots=areas.filter(a=>a.kind==='parcel');
  const link=(a,b)=>{
   if(!groups.has(a))groups.set(a,[]);
   if(!groups.has(b))groups.set(b,[]);
   groups.get(a).push(b);groups.get(b).push(a);
  };
  for(const a of areas){
   if(boxes.some(b=>overlaps(a,b)))affected.add(a.id);
   if(access.has(a.id))link(a.id,access.get(a.id));
   if(a.kind==='building')for(const b of lots)if(overlaps(a,b))link(a.id,b.id);
  }
  for(const r of city.plan.paths)if(ids.has(r.id)&&boxes.some(b=>overlaps(studioRegenerationBounds([{outer:r.points,holes:[]}]),b)))affected.add(r.id);
  for(const id of affected)for(const next of groups.get(id)??[])affected.add(next);
  for(const id of ids)if(!affected.has(id))ids.delete(id);
  // Refit the vacated sites and their frontage, not distant empty land.
  // If the entire household stock is affected, allow a full refit.
  if(areas.some(a=>a.kind==='building'&&!affected.has(a.id))){
   edit.zones=[...boxes,...areas.filter(a=>affected.has(a.id))];
  }
 }
 const kept=nwTrimStreetGraph(city,w,area,center,ids,edit,rims);
 w.entities=w.entities.filter(e=>!ids.has(e.id));
 w.relations=w.relations.filter(r=>!ids.has(r.sourceId)&&!ids.has(r.targetId));
 if(doc.canvas)for(const key of ['objects','regions'])doc.canvas[key]=doc.canvas[key].filter(r=>!ids.has(r.targetId));
 // A single-settlement draft can lose its last styled or labelled object.
 if(doc.canvas&&empty(doc.canvas))delete doc.canvas;
 return kept;
}

// Apply the same reachability rules to a street rebuild and a temporary
// occupancy change. In the latter case ids already names the vacant sites.
export function nwTrimStreetGraph(city,w,area,center,ids,edit,rims){
 const inside=p=>nwGeometryPointLocation(p,area.polygons,nwCreateStructureMeter())==='inside';
 const locals=new Set(localIds(city,center.id)),keep=new Set(edit?.keep),nodes=new Set(),graph=new Map(),ends=new Map();
 const thinning=!!(edit?.order||edit?.remove?.size||edit?.fraction!==undefined);
 if(thinning&&city.shelfStreets?.length){
  const regions=new Set(w.relations.filter(r=>r.kind==='admin-owner'&&r.targetId===area.id).map(r=>r.sourceId));
  for(const [road,region,branch] of city.shelfStreets)if(regions.has(region)){
   for(const id of branch??[road])locals.add(id);
  }
 }
 const roads=w.entities.filter(e=>e.kind==='road');
 for(const r of roads){
  const pair=[r.payload.startId,r.payload.endId];ends.set(r.id,pair);
  if(!locals.has(r.id))continue;
  if(r.origin!=='generated'||r.payload.rights!=='public')keep.add(r.id);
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
 for(const r of city.plan.roads)if(city.roadSettings?.has(r.id)||!locals.has(r.id)||r.points.some(p=>!inside(p))||
  !thinning&&(r.incline||rims&&r.points.some((q,i)=>i&&rims.blocked(r.points[i-1],q,r.width))))keep.add(r.id);
 const hub=w.entities.find(e=>e.kind==='junction'&&e.geometry.position.x===center.x&&e.geometry.position.y===center.y);
 const root=hub?.id??nodes.values().next().value;
 // Prefer a usable frontage at the hub over an isolated ramp stub.
 const ramps=new Set(city.plan.roads.filter(r=>r.incline).map(r=>r.id));
 if(thinning)for(const list of graph.values())list.sort((a,b)=>Number(ramps.has(a))-Number(ramps.has(b)));
 const previous=new Map([[root,null]]),queue=[root];
 for(const at of queue)for(const road of graph.get(at)??[])for(const to of ends.get(road)){
  if(previous.has(to))continue;
  previous.set(to,{at,road});queue.push(to);
 }
 // A secondary entrance may attach outside the local component. Do not
 // sever a retained entrance or driveway from its own network.
 for(const r of roads)if(locals.has(r.id)&&!previous.has(r.payload.startId))keep.add(r.id);
 for(const road of roads)if(keep.has(road.id))for(let id of ends.get(road.id)){
  while(previous.get(id)){
   const step=previous.get(id);keep.add(step.road);id=step.at;
  }
 }
 if(edit?.order||edit?.fraction!==undefined){
  // Each prefix is rooted in the retained network. Loops follow the
  // spanning streets so lowering density removes shortcuts first.
  const ordered=new Set();
  for(const step of previous.values())if(step&&!keep.has(step.road))ordered.add(step.road);
  for(const r of roads)if(locals.has(r.id)&&!keep.has(r.id))ordered.add(r.id);
  if(edit.order)edit.order.push(...ordered);
  else for(const id of [...ordered].slice(0,Math.round(ordered.size*edit.fraction)))keep.add(id);
 }
 for(const r of roads){
  if(locals.has(r.id)&&!keep.has(r.id))ids.add(r.id);
  else for(const id of ends.get(r.id))nodes.delete(id);
 }
 for(const id of nodes)if(id!==root&&!keep.has(id))ids.add(id);
 return new Set([...locals].filter(id=>ends.has(id)&&!ids.has(id)));
}
function guard(plan,recipe,roadSurvey=false){
 const obstacles=[],rims=[];
 for(const a of plan.areas){
  if(['waterBody','building','parcel'].includes(a.kind))obstacles.push({...studioRegenerationBounds(a.polygons),polygons:a.polygons});
  if(a.kind==='terrainBand')for(const p of a.polygons)for(const ring of [p.outer,...p.holes])ring.forEach((a,i)=>{
   const b=ring[(i+1)%ring.length];rims.push({a,b,l:Math.min(a.x,b.x),r:Math.max(a.x,b.x),b0:Math.min(a.y,b.y),t:Math.max(a.y,b.y)});
  });
 }
 const paths=plan.paths.filter(p=>p.kind==='accessPath');
 return {
  blocked(a,b,width){
   if(!nwOnMap(recipe,a,width/2)||!nwOnMap(recipe,b,width/2))return true;
   const m=nwCreateStructureMeter(),d=width/2,box={l:Math.min(a.x,b.x)-d,r:Math.max(a.x,b.x)+d,b:Math.min(a.y,b.y)-d,t:Math.max(a.y,b.y)+d};
   return obstacles.some(o=>overlaps(box,o)&&nwGeometryPathHitsPolygons([a,b],d,o.polygons,m))||
    paths.some(p=>p.points.some((q,i)=>i&&nwGeometrySegmentsNear(a,b,p.points[i-1],q,d+p.width/2,m)))||
    !roadSurvey&&rims.some(r=>r.l<=box.r&&r.r>=box.l&&r.b0<=box.t&&r.t>=box.b&&nwGeometrySegmentsNear(a,b,r.a,r.b,d,m));
  },
  unsafe(polygons){
   if(polygons.some(q=>q.outer.some(v=>!nwOnMap(recipe,v))))return true;
   const m=nwCreateStructureMeter(),box=studioRegenerationBounds(polygons),ring=polygons[0].outer;
   return obstacles.some(o=>overlaps(box,o)&&nwGeometryPolygonsContact(polygons,o.polygons,m))||
    rims.some(r=>r.l<=box.r&&r.r>=box.l&&r.b0<=box.t&&r.t>=box.b&&ring.some((q,i)=>nwSegmentRelation(r.a,r.b,q,ring[(i+1)%ring.length],m)!=='disjoint'));
  }
 };
}
// Only the elevation provider can certify crossings. The base build
// keeps the conservative rim guard.
function nwStreetTerrain(entities,box,polygons){return null;}

// Full-outline growth for generation, regeneration and the density survey.
// Keep the usual pattern when a contour clips a corner with no usable crossing.
export function nwHillsideLayout(c,entities,plan,recipe,anchors,roads,room,survey,vary=false){
 if(!roads||!anchors.length)return null;
 const polygons=[{outer:c.outer,holes:[]}];
 const route=nwStreetTerrain(entities,studioRegenerationBounds(polygons),polygons);
 if(!route)return null;
 const expansion={...nwSettlementDelta([],polygons),roads,room};
 const chosen=survey({grow:true,anchors,expansion,route,vary,...guard(plan,recipe,true)});
 const rims=guard({areas:plan.areas.filter(a=>a.kind==='terrainBand'),paths:[]},recipe);
 return chosen.some(e=>e.ramp||rims.blocked(e.a,e.b,0))?chosen:null;
}

// This is a read-only survey. Never use a UI drawing or an old worker
// result as input to an admission. Recompute from the actual draft there.
export function nwStreetSurvey(city,id,seed,expansion=null){
 const number=city.ownership.towns.get(id),area=city.plan.areas.find(a=>a.id===id&&a.kind==='settlement');
 if(!area||!number||area.polygons.length!==1||area.polygons[0].holes.length)throw Error('Choose a continuous settlement.');
 const doc=JSON.parse(new TextDecoder().decode(city.bytes)),world=doc.project.world;
 const all=new Map(world.entities.map(e=>[e.id,e])),order=[];
 const original=city.summary.regionPlan.centers[number-1];
 const protectedIds=expansion?localIds(city,number):trim(city,doc,area,original,{order});
 const active=new Set(world.entities.map(e=>e.id));
 const plan={areas:city.plan.areas.filter(a=>active.has(a.id)),paths:city.plan.paths.filter(a=>active.has(a.id))};
 const box=studioRegenerationBounds(area.polygons),outer=area.polygons[0].outer;
 const c={...original,outer,width:Math.max(10,Math.min(box.r-box.l,box.t-box.b)),
  reach:Math.max(...outer.map(q=>Math.hypot(q.x-original.x,q.y-original.y)))};
 const nearby=[],nodes=new Map(),anchors=[],ends=new Set(),optional=new Set(order);
 let through=false;
 for(const r of city.plan.roads){
  const radius=r.width/2;
  if(!overlaps(box,{l:Math.min(...r.points.map(p=>p.x))-radius,r:Math.max(...r.points.map(p=>p.x))+radius,
   b:Math.min(...r.points.map(p=>p.y))-radius,t:Math.max(...r.points.map(p=>p.y))+radius}))continue;
  const road=all.get(r.id);
  nearby.push({road,points:r.points});
  for(const key of [road.payload.startId,road.payload.endId]){
   if(!optional.has(r.id)&&!r.incline&&nwGeometryPointLocation(all.get(key).geometry.position,area.polygons,nwCreateStructureMeter())==='inside')through=true;
   ends.add(key);
  }
 }
 for(const e of all.values())if(e.kind==='junction'){
  const {x,y}=e.geometry.position;
  nodes.set(x+','+y,e.id);
  if(ends.has(e.id)&&nwGeometryPointLocation({x,y},area.polygons,nwCreateStructureMeter())==='inside')anchors.push({x,y,id:e.id});
 }
 // An edited outline may have a label position between junctions.
 // Grow only from real nodes when the retained network reaches the site.
 if(!nodes.has(c.x+','+c.y)&&anchors.length){
  const distance=a=>Math.hypot(a.x-c.x,a.y-c.y);
  const root=anchors.reduce((a,b)=>distance(a)<=distance(b)?a:b);
  c.x=root.x;c.y=root.y;
  c.reach=Math.max(...outer.map(q=>Math.hypot(q.x-c.x,q.y-c.y)));
 }
 const room=NW_LIMITS.entities-world.entities.length;
 const scale=Math.max(1,Math.sqrt(c.width*c.width/Math.max(1,room))/18);
 const survey=opts=>nwNeighborhood(c,world.allocation.namespaces[0],nearby,nodes,all,seed,scale,c.compact,opts).chosen;
 let chosen;
 if(expansion){
  plan.areas.push(...expansion.vacant);
  for(const r of expansion.corridors??[])plan.paths.push({...r,kind:'accessPath'});
  expansion.room=room;
  const route=anchors.length?nwStreetTerrain(all,box,area.polygons):null;
  const options={grow:true,anchors,expansion,route,...guard(plan,city.recipe,!!route)};
  nwProtectNeighborhood(options,expansion);
  chosen=survey(options);
 }else{
  chosen=nwHillsideLayout(c,all,plan,city.recipe,anchors,100,room,survey)??
   survey({grow:true,anchors,...guard(plan,city.recipe)});
 }
 // Provisional junction addresses belong only to the search. Keep shared
 // endpoints as shared objects for the final allocation and connectivity.
 for(const e of chosen)for(const q of [e.a,e.b])if(!all.has(q.id))delete q.id;
 const minimum=through||protectedIds.size?0:Math.min(order.length,1);
 return {order,minimum,chosen,pivot:city.settlementSettings?.get(id)?.roads??50};
}

export function nwStreetSelection(survey,value){
 const {order,minimum,chosen,pivot}=survey;
 const n=value<pivot?minimum+Math.round((order.length-minimum)*value/pivot):order.length;
 const extra=value>pivot?Math.round(chosen.length*(value-pivot)/(100-pivot)):0;
 const add=nwServedStreets(chosen.slice(0,extra));
 // A rounded minimum uses existing frontage. A deliberate request for
 // extra streets must not share a cached preview with occupancy pruning.
 const floor=value<pivot&&n===minimum;
 const mode=floor?'minimum':value>50?'extra':'normal';
 return {keep:order.slice(0,n),remove:new Set(order.slice(n)),add,floor,key:mode+'/'+n+'/'+add.length};
}

// Studio preferences travel with the draft and its undo snapshot only.
export function nwRegenerateSettlement(city,id,seed,stepped=false,settings=null,preserve=false,expansion=null){
 const steps=nwStyledSettlementSteps(city,id,seed,settings,preserve,expansion);
 return stepped?steps:nwFinishStudioSteps(steps);
}
function* nwStyledSettlementSteps(city,id,seed,settings,preserve,expansion){
 const result=yield* nwRegenerateSettlementSteps(city,id,seed,settings,preserve,expansion);
 if(!result)return result;
 function complete(){
  const tagged=nwTaggedDraft(result.city);
  if(tagged===result.city&&result.world)return result;
  return {...result,city:tagged,world:JSON.parse(new TextDecoder().decode(tagged.bytes)).project.world};
 }
 if(!settings)return complete();
 if(!city.recipe.regionPlan.architecture)return complete();
 const previous=city.settlementSettings?.get(id);
 const active=settings.wealth!==50||settings.commerce!==50;
 const reset=previous&&(previous.wealth!==50||previous.commerce!==50);
 if(!active&&!reset)return complete();
 if(expansion&&result.homes<=city.summary.buildings.counts[city.ownership.towns.get(id)-1])return complete();
 yield [92,'Checking buildings and yards'];
 const pinned=expansion?new Set(city.ownership.members.keys()):null;
 const {city:styled,world}=nwApplyCharacter(result.city,id,settings,pinned);
 return {...result,city:styled,world};
}
function* nwRegenerateSettlementSteps(city,id,seed,settings,preserve,expansion=null){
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
 if(!edit&&!fresh.length)throw Error('No connected local street fits. Extend the outline around a junction.');
 yield [50,'Fitting lots and homes',fresh.length+' new street segments'];
 const layout=nwStreetParcels(streets,p);
 if(expansion&&layout.summary.buildings?.count!==layout.summary.parcels.count)return null;
 if((!edit?.partial&&!layout.summary.buildings?.counts[number-1])||layout.summary.buildings.count!==layout.summary.parcels.count)
  throw Error('No complete set of homes fits these streets. Try another layout or widen the outline.');
 const reserves=new Map(city.reserves),changedOutlines=new Set(city.changedOutlines);
 reserves.delete(id);changedOutlines.delete(id);
 // A rebuild replaces only this settlement's reserve. Scatter is checked
 // once below against the finished layout, alongside the other towns.
 const built=level<100||settings?.limit
  ?nwOccupiedDraft({...layout,reserves,wilderness:null},p,{[number]:level},id,settings?.limit,expansion?live:null)
  :layout;
 if(built!==layout&&built.reserves.has(id))reserves.set(id,built.reserves.get(id));
 yield [87,'Checking homes and vegetation'];
 const final=JSON.parse(new TextDecoder().decode(built.bytes)),project=final.project;
 nwCheckWorldBox(project.world,p);
 const homes=nwSettlementHomes(project.world,nwCreateStructureMeter());
 if([...homes.values()].includes(0))throw Error('Every settlement needs a functional building.');
 const labels=new Map(),active=new Set();
 for(const e of project.world.entities){
  active.add(e.id);
  if(e.kind==='building'&&e.payload.label)labels.set(e.id,e.payload.label);
 }
 const rebuiltStreets=new Map(city.rebuiltStreets);
 rebuiltStreets.set(number,new Set([...kept,...fresh]));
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
