import {nwAppearanceDocumentCapabilities} from './engine/preview-host.js';
import {nwCheckWorldBox,nwOnMap} from './world-bounds.js';
import {nwFinishStudioSteps} from './studio-progress.js';
// A Studio-only rebuild. The draft keeps its recipe and its world identity.
// Only streets explicitly recorded by the local generators can be retired.
import {nwCreateStructureMeter} from './engine/world-structure.js';
import {nwGeometryPointLocation,nwGeometrySegmentsNear,nwGeometryPathHitsPolygons,nwGeometryPolygonsContact,nwSegmentRelation} from './engine/world-geometry.js';
import {nwSettlementHomes} from './engine/world-relationships.js';
import {nwEvaluateScatter} from './engine/world-scatter.js';
import {nwStartGeneration} from './generation-foundation.js';
import {nwLocalStreets} from './local-streets.js';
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

function trim(city,doc,area,center){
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
 if(doc.canvas&&!doc.canvas.objects.length&&!doc.canvas.regions.length&&!Object.keys(doc.canvas.defaults).length)delete doc.canvas;
 return new Set([...locals].filter(id=>!ids.has(id)));
}
function guard(plan,recipe){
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
    rims.some(r=>r.l<=box.r&&r.r>=box.l&&r.b0<=box.t&&r.t>=box.b&&nwGeometrySegmentsNear(a,b,r.a,r.b,d,m));
  },
  unsafe(polygons){
   if(polygons.some(q=>q.outer.some(v=>!nwOnMap(recipe,v))))return true;
   const m=nwCreateStructureMeter(),box=studioRegenerationBounds(polygons),ring=polygons[0].outer;
   return obstacles.some(o=>overlaps(box,o)&&nwGeometryPolygonsContact(polygons,o.polygons,m))||
    rims.some(r=>r.l<=box.r&&r.r>=box.l&&r.b0<=box.t&&r.t>=box.b&&ring.some((q,i)=>nwSegmentRelation(r.a,r.b,q,ring[(i+1)%ring.length],m)!=='disjoint'));
  }
 };
}
// Studio preferences travel with the draft and its undo snapshot only.
export function nwRegenerateSettlement(city,id,seed,stepped=false,settings=null,preserve=false){
 const steps=nwRegenerateSettlementSteps(city,id,seed,settings,preserve);
 return stepped?steps:nwFinishStudioSteps(steps);
}
function* nwRegenerateSettlementSteps(city,id,seed,settings,preserve){
 const number=city.ownership?.towns.get(id),area=city.plan.areas.find(a=>a.id===id&&a.kind==='settlement');
 if(!number||!area)throw Error('Choose a populated settlement.');
 if(area.polygons.length!==1||area.polygons[0].holes.length)throw Error('Regeneration needs one continuous outline without holes.');
 if(settings){
  for(const key of ['density','roads','commerce','farms','wealth','limit']){
   const value=settings[key];
   if(!Number.isInteger(value)||value<0||value>(key==='limit'?300:100))throw Error('Invalid settlement setting.');
  }
  if(!['auto','hamlet','village','town','city'].includes(settings.type)||typeof settings.name!=='string'||settings.name.length>48)throw Error('Invalid settlement profile.');
 }
 if(preserve&&settings&&!city.changedOutlines?.has(id)){
  const density=city.recipe.regionPlan.density;
  const previous=city.settlementSettings?.get(id)??{density:density[number]??density[0],limit:0,roads:50,commerce:50,farms:50,wealth:50,type:'auto'};
  // Changing a cap or name must not reroll streets. An explicit regeneration
  // with all settings unchanged still requests a new layout.
  const occupancy=previous.density!==settings.density||previous.limit!==settings.limit;
  if((occupancy||(previous.name??'')!==settings.name)&&['roads','commerce','farms','wealth','type'].every(k=>previous[k]===settings[k])){
   yield [40,occupancy?'Spacing homes along existing streets':'Updating settlement name'];
   const result=occupancy?nwOccupiedDraft(city,city.recipe,{[number]:settings.density},id,settings.limit):{...city};
   result.settlementSettings=new Map(city.settlementSettings).set(id,{...settings});
   const {world}=JSON.parse(new TextDecoder().decode(result.bytes)).project;
   nwCheckWorldBox(world,city.recipe);
   return {world,city:result,homes:result.summary.buildings.counts[number-1],streets:0,densityOnly:true};
  }
 }
 const doc=JSON.parse(new TextDecoder().decode(city.bytes)),centers=city.summary.regionPlan.centers.slice(),original=centers[number-1];
 const kept=trim(city,doc,area,original),world=doc.project.world,outer=area.polygons[0].outer;
 const inside=p=>nwGeometryPointLocation(p,area.polygons,nwCreateStructureMeter())==='inside';
 const distance=p=>Math.hypot(p.x-original.x,p.y-original.y);
 const attached=new Set();
 for(const e of world.entities)if(kept.has(e.id)){attached.add(e.payload.startId);attached.add(e.payload.endId);}
 const nodes=world.entities.filter(e=>e.kind==='junction'&&attached.has(e.id)).map(e=>({...e.geometry.position,id:e.id})).filter(inside).sort((a,b)=>distance(a)-distance(b));
 const anchor=inside(original)?original:nodes[0];
 if(!anchor)throw Error('Include a street junction in the outline to connect the new streets.');
 const reach=Math.max(...outer.map(p=>Math.hypot(p.x-anchor.x,p.y-anchor.y)));
 const size=studioRegenerationBounds(area.polygons);
 if(reach>Math.max(city.recipe.width,city.recipe.height)*2)throw Error('Keep the outline within the world survey.');
 centers[number-1]={...original,x:anchor.x,y:anchor.y,outer,reach,width:Math.max(10,Math.min(size.r-size.l,size.t-size.b))};
 const formatVersion=city.recipe.wildBase??city.recipe.sculptBase??city.recipe.formatVersion;
 const p={...city.recipe,formatVersion,regionPlan:{...city.recipe.regionPlan,streetSeed:seed,parcelSeed:seed,buildingSeed:seed}};
 const level=settings?.density??p.regionPlan.density[number]??p.regionPlan.density[0];
 p.regionPlan.density={...p.regionPlan.density,[number]:100};
 yield [15,'Checking regional connections'];
 const base=nwStartGeneration('landscape',p).admit(nwAppearanceDocumentCapabilities(doc,nwCreateStructureMeter()));
 const refill={center:number,area,settings:settings?{...settings,limit:0}:null,anchors:nodes,...guard(base.view.plan,p)};
 const network={...city,refill,bytes:base.bytes,plan:base.view.plan,summary:{...city.summary,regionPlan:{...city.summary.regionPlan,centers}}};
 yield [35,'Rebuilding local streets'];
 const streets=nwLocalStreets(network,p);
 const fresh=streets.streetGroups.get(number)??[];
 if(!fresh.length)throw Error('No connected local street fits. Extend the outline around a junction.');
 yield [50,'Fitting lots and homes',fresh.length+' new street segments'];
 const layout=nwStreetParcels(streets,p);
 if(!layout.summary.buildings?.counts[number-1]||layout.summary.buildings.count!==layout.summary.parcels.count)
  throw Error('No complete set of homes fits these streets. Try another layout or widen the outline.');
 const reserves=new Map(city.reserves),changedOutlines=new Set(city.changedOutlines);
 reserves.delete(id);changedOutlines.delete(id);
 // A rebuild replaces only this settlement's reserve. Scatter is checked
 // once below against the finished layout, alongside the other towns.
 const built=level<100||settings?.limit
  ?nwOccupiedDraft({...layout,reserves,wilderness:null},p,{[number]:level},id,settings?.limit)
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
 if(summary.buildings.civilization){
  summary.buildings.civilization=summary.buildings.civilization.slice();
  summary.buildings.civilization[number-1]=built.summary.buildings.civilization?.[number-1]??{uses:{},landmarks:[]};
 }
 const settlementSettings=new Map(city.settlementSettings);
 if(settings)settlementSettings.set(id,{...settings});
 return {world:project.world,streets:fresh.length,homes:summary.buildings.counts[number-1],
  city:{...city,settlementSettings,reserves,changedOutlines,bytes:built.bytes,plan:built.plan,planning:built.planning,rebuiltStreets,propertyLabels:labels,
   propertyCanvas:final.canvas,landmarks,wilderness,summary}};
}
