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
import {nwStreetParcels} from './street-parcels.js';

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
export function nwRegenerateSettlement(city,id,seed,stepped=false,settings=null){
 const steps=nwRegenerateSettlementSteps(city,id,seed,settings);
 return stepped?steps:nwFinishStudioSteps(steps);
}
function* nwRegenerateSettlementSteps(city,id,seed,settings){
 const number=city.ownership?.towns.get(id),area=city.plan.areas.find(a=>a.id===id&&a.kind==='settlement');
 if(!number||!area)throw Error('Choose a populated settlement.');
 if(area.polygons.length!==1||area.polygons[0].holes.length)throw Error('Regeneration needs one continuous outline without holes.');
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
 if(settings){
  for(const key of ['density','roads','commerce','farms','wealth','limit']){
   const value=settings[key];
   if(!Number.isInteger(value)||value<0||value>(key==='limit'?300:100))throw Error('Invalid settlement setting.');
  }
  if(!['auto','hamlet','village','town','city'].includes(settings.type)||typeof settings.name!=='string'||settings.name.length>48)throw Error('Invalid settlement profile.');
  p.regionPlan.density={...p.regionPlan.density,[number]:settings.density};
 }
 yield [15,'Checking regional connections'];
 const base=nwStartGeneration('landscape',p).admit(nwAppearanceDocumentCapabilities(doc,nwCreateStructureMeter()));
 const refill={center:number,area,settings,anchors:nodes,...guard(base.view.plan,p)};
 const network={...city,refill,bytes:base.bytes,plan:base.view.plan,summary:{...city.summary,regionPlan:{...city.summary.regionPlan,centers}}};
 yield [35,'Rebuilding local streets'];
 const streets=nwLocalStreets(network,p);
 const fresh=streets.streetGroups.get(number)??[];
 if(!fresh.length)throw Error('No connected local street fits. Extend the outline around a junction.');
 yield [50,'Fitting lots and homes',fresh.length+' new street segments'];
 const built=nwStreetParcels(streets,p);
 if(!built.summary.buildings?.counts[number-1]||built.summary.buildings.count!==built.summary.parcels.count)
  throw Error('No complete set of homes fits these streets. Try another layout or widen the outline.');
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
 const summary={...city.summary,buildings:{...city.summary.buildings}};
 if(summary.buildings.civilization){
  summary.buildings.civilization=summary.buildings.civilization.slice();
  summary.buildings.civilization[number-1]=built.summary.buildings.civilization?.[number-1]??{uses:{},landmarks:[]};
 }
 const settlementSettings=new Map(city.settlementSettings);
 if(settings)settlementSettings.set(id,{...settings});
 return {world:project.world,streets:fresh.length,homes:built.summary.buildings.count,
  city:{...city,settlementSettings,bytes:built.bytes,plan:built.plan,planning:built.planning,rebuiltStreets,propertyLabels:labels,
   propertyCanvas:final.canvas,landmarks,wilderness,summary}};
}
