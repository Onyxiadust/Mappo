// local streets · local-streets.js
import {
  NW_LIMITS, nwHillsideLayout, nwAppearanceDocumentCapabilities, guard, nwAutomaticTown, nwGeometryPathHitsPolygons, nwBlockDistance, nwCheckWorldBox, nwCreateStructureMeter, nwDiagnosticCodeIs, nwGeoPointNearSegment,
  nwGeometryPointLocation, nwGeometrySegmentsNear, nwIsCandidateRefusal, nwNeighborhood, nwOnMap,
  nwRoadCentreline, nwSegmentRelation, nwReadGenerationDocument, nwStartGeneration, nwLedgerMeasure, nwTownDocument,
} from "mappo:native";
import {
  continuousRoadBand,
} from "../validation/terrain-occupancy.js";
import {
  nwAdmitTown,
} from "./studio.js";

export function terraceStreets(city,p,surveyed){
 const local=new Set(city.refill?[]:city.summary.towns?.roads??[]);
 for(const ids of city.streetGroups?.values()??[])for(const id of ids)if(!surveyed.has(id))local.add(id);
 if(!local.size||!city.plan.areas.some(a=>a.kind==='terrainBand'))return city;
 try{return fit(city,p,local)}catch(e){
  if(nwIsCandidateRefusal(e)||nwDiagnosticCodeIs(e,'RESOURCE_EXHAUSTED'))return city;
  throw e;
 }
 function fit(city,p,local){
 const doc=nwTownDocument(city),w=doc.project.world,locked=new Set(),neighbors=new Map();
 const byId=new Map(w.entities.map(e=>[e.id,e]));
 const pinned=new Set(w.relations.flatMap(r=>[r.sourceId,r.targetId]));
 const edges=[];
 for(const e of w.entities){
  if(e.kind==='terrainBand'){
   const ring=e.geometry.polygons[0].outer;
   for(const [i,a] of ring.entries()){
    const b=ring[(i+1)%ring.length];
    edges.push({a,b,soft:continuousRoadBand(e),l:Math.min(a.x,b.x),r:Math.max(a.x,b.x),t:Math.max(a.y,b.y),d:Math.min(a.y,b.y)});
   }
  }
  if(e.kind!=='road')continue;
  const {startId:a,endId:b,width}=e.payload;
  if(!local.has(e.id)||e.payload.class!=='ordinary'||e.geometry.interior.length||pinned.has(e.id)){
   locked.add(a);locked.add(b);continue;
  }
  for(const [id,other] of [[a,b],[b,a]]){
   if(!neighbors.has(id))neighbors.set(id,[]);
   neighbors.get(id).push({other,width});
  }
 }
 for(const anchor of city.refill?.anchors??[])locked.add(anchor.id);
 const pos=id=>byId.get(id).geometry.position;

 const round=n=>Math.round(n*1000)/1000||0;
 let changed=false;
 for(const [id,links] of neighbors){
  if(locked.has(id)||pinned.has(id))continue;
  const origin=pos(id),arms=links.map(({other,width})=>({to:pos(other),width,length:nwBlockDistance(origin,pos(other))}));
  const reach=Math.min(22,.29*Math.min(...arms.map(a=>a.length)));
  if(reach<1)continue;
  for(const arm of arms){
   const b=arm.to,pad=reach+arm.width+2;
   arm.near=edges.filter(e=>e.l<=Math.max(origin.x,b.x)+pad&&e.r>=Math.min(origin.x,b.x)-pad&&e.d<=Math.max(origin.y,b.y)+pad&&e.t>=Math.min(origin.y,b.y)-pad);
  }
  if(!arms.some(a=>a.near.length))continue;
  const m=nwCreateStructureMeter();
  function score(a){
   let cuts=0,cost=nwBlockDistance(origin,a)/reach;
   for(const arm of arms){
    const b=arm.to,length=nwBlockDistance(a,b);
    if(!nwOnMap(p,a,arm.width/2)||length<.85*arm.length||length>1.22*arm.length)return null;
    if(city.refill&&(city.refill.blocked(a,b,arm.width)||nwGeometryPointLocation(a,city.refill.area.polygons,m)!=='inside'))return null;
    // Losing even a few metres can cost a whole cottage on each side.
    cost+=Math.max(0,arm.length-length)*.32;
    cost+=Math.abs(length/arm.length-1)*2;
    // Where several routes eliminate the same crossings, prefer lanes
    // parallel to the nearby contour, with room between lane and rim.
    const mx=(a.x+b.x)/2,my=(a.y+b.y)/2;
    let nearest=15*15,alignment=0;
    for(const e of arm.near){
     const vx=e.b.x-e.a.x,vy=e.b.y-e.a.y,sq=vx*vx+vy*vy;
     const t=Math.max(0,Math.min(1,((mx-e.a.x)*vx+(my-e.a.y)*vy)/sq));
     const d2=(mx-e.a.x-t*vx)**2+(my-e.a.y-t*vy)**2;
     if(d2<nearest){
      nearest=d2;
      alignment=Math.abs((b.x-a.x)*vy-(b.y-a.y)*vx)/(length*Math.sqrt(sq));
     }
     if(e.l>Math.max(a.x,b.x)+arm.width||e.r<Math.min(a.x,b.x)-arm.width||e.t<Math.min(a.y,b.y)-arm.width||e.d>Math.max(a.y,b.y)+arm.width)continue;
     if(!e.soft&&nwGeometrySegmentsNear(a,b,e.a,e.b,arm.width/2,m))return null;
     if(nwSegmentRelation(a,b,e.a,e.b,m)!=='disjoint')cuts++;
     if(nwGeoPointNearSegment(a,e.a,e.b,arm.width/2+.5,m))cost+=3;
     if(nwGeometrySegmentsNear(a,b,e.a,e.b,arm.width/2,m))cost+=.4;
    }
    cost+=alignment*(1-nearest/225)*2;
   }
   return {cuts,cost};
  }
  let best=score(origin),point=origin;
  if(!best?.cuts)continue;
  for(const fraction of [.25,.5,.75,1])for(let j=0;j<16;j++){
   const angle=Math.PI*j/8,r=reach*fraction;
   const a={x:round(origin.x+r*Math.cos(angle)),y:round(origin.y+r*Math.sin(angle)),z:origin.z};
   const trial=score(a);
   if(!trial||trial.cuts>best.cuts||trial.cuts===best.cuts&&trial.cost>=best.cost)continue;
   if(trial.cuts===best.cuts&&point===origin)continue;
   point=a;best=trial;
  }
  if(point!==origin){byId.get(id).geometry.position=point;changed=true;}
 }
 if(!changed)return city;
  nwCheckWorldBox(w,p);
  const result=nwAdmitTown(city,p,doc);
  const ids=new Set([...city.streetGroups?.values()??[]].flat());
  if(ids.size){
   let length=0;
   for(const e of w.entities)if(ids.has(e.id))length+=nwBlockDistance(pos(e.payload.startId),pos(e.payload.endId));
   result.summary={...city.summary,local:{...city.summary.local,length}};
  }
  return result;
 }
}

export function nwLocalStreets(network,p,layouts=null){
 const surveyed=new Set(),result=nwStreetDraft(network,p,layouts,surveyed);
 // Preserve intentional crossings and all shared approach junctions.
 // The cosmetic contour pass may still adjust unrelated local streets.
 return network.refill?.edit?result:terraceStreets(result,p,surveyed);
}

export function nwStreetDraft(network,p,layouts,surveyed){
 const source=network.refill?.document??nwReadGenerationDocument(network),world=source.project.world;
 const entities=new Map(world.entities.map(e=>[e.id,e])),roads=[],baseNodes=new Map();
 // The seed point need not coincide with the polygon's centroid.
 const owners=world.entities.filter(e=>e.kind==='settlement')
  .sort((a,b)=>Number(a.id.split(':').at(-1))-Number(b.id.split(':').at(-1)));
 for(const e of entities.values()){
  if(e.kind==='junction'){
   const {x,y}=e.geometry.position;baseNodes.set(x+','+y,e.id);
  }
  if(e.kind!=='road')continue;
  const points=nwRoadCentreline(e,entities),x=points.map(v=>v.x),y=points.map(v=>v.y),pad=e.payload.width/2;
  roads.push({road:e,points,minX:Math.min(...x)-pad,maxX:Math.max(...x)+pad,minY:Math.min(...y)-pad,maxY:Math.max(...y)+pad});
 }
 const centers=network.summary.regionPlan.centers,pipeline=nwStartGeneration('landscape',p);
 // A successful automatic core is a starting street network. Its household
 // target may have shrunk on a constrained fit. Survey the rest of the reserve
 // from its actual junctions, with the same obstacle rules as regeneration.
 const automatic=nwAutomaticTown(p.regionPlan.town)&&!network.refill;
 const cores=new Map();
 if(automatic){
  const towns=network.summary.towns;
  let start=0;
  for(const core of towns?.cores??[]){
   const junctions=new Set();
   for(const id of towns.roads.slice(start,start+core.streets)){
    const {startId,endId}=entities.get(id).payload;
    junctions.add(startId);junctions.add(endId);
   }
   start+=core.streets;
   cores.set(core.center,junctions);
  }
 }
 const survey=cores.size?guard(network.plan,p):null;
 function secondary(c,ns,nearby,scale){
  const shape=[{outer:c.outer,holes:[]}];
  const inside=q=>nwGeometryPointLocation(q,shape,nwCreateStructureMeter())==='inside';
  const anchors=[];
  for(const id of cores.get(c.id)){
   const q=entities.get(id).geometry.position;
   if(inside(q))anchors.push({x:q.x,y:q.y,id});
  }
  const hub=baseNodes.get(c.x+','+c.y);
  if(!hub||!cores.get(c.id).has(hub)||!inside(c))return [];
  // A branch needs usable frontage. Probe the minimum ordinary lot behind
  // either verge. The exact parcel, driveway and building checks follow later.
  function blocked(a,b,width){
   const length=nwBlockDistance(a,b);
   if(length<6||survey.blocked(a,b,width))return true;
   const ux=(b.x-a.x)/length,uy=(b.y-a.y)/length;
   const at=(x,y)=>({x:a.x+ux*x-uy*y,y:a.y+uy*x+ux*y});
   const verge=width/2+.65;
   for(const side of [1,-1])for(let x=length/2;x<length-2.5;x+=5){
    for(const mid of x===length/2?[x]:[x,length-x]){
     const outer=[at(mid-2.5,side*verge),at(mid+2.5,side*verge),
      at(mid+2.5,side*(verge+6)),at(mid-2.5,side*(verge+6))];
     if(!outer.every(inside))continue;
     const lot=[{outer,holes:[]}];
     if(survey.unsafe(lot))continue;
     if(!nearby.some(r=>nwGeometryPathHitsPolygons(r.points,r.road.payload.width/2,lot,nwCreateStructureMeter())))return false;
    }
   }
   return true;
  }
  return nwNeighborhood(c,ns,nearby,baseNodes,entities,p.regionPlan.streetSeed,scale,false,{anchors,blocked}).chosen;
 }
 function hillside(c,ns,nearby,scale,room){
  const shape=[{outer:c.outer,holes:[]}],ids=new Set(),anchors=[];
  const hub=baseNodes.get(c.x+','+c.y);
  if(hub)ids.add(hub);
  for(const {road} of nearby){
   ids.add(road.payload.startId);ids.add(road.payload.endId);
  }
  for(const id of ids){
   const q=entities.get(id).geometry.position;
   if(nwGeometryPointLocation(q,shape,nwCreateStructureMeter())==='inside')anchors.push({x:q.x,y:q.y,id});
  }
  const survey=opts=>nwNeighborhood(c,ns,nearby,baseNodes,entities,p.regionPlan.streetSeed,scale,c.compact,opts).chosen;
  return nwHillsideLayout(c,entities,network.plan,p,anchors,network.refill?.settings?.roads??network.characterProfiles?.get(c.id)?.roads??50,room,survey,true);
 }
 function build(scale,limit=centers.length,extend=true,terrain=true){
  surveyed.clear();
  let ramps=false;
  const ns={...world.allocation.namespaces[0]},items=world.entities.slice(),relations=world.relations.slice();
  const id=()=> 'e:'+ns.namespace+':'+(++ns.highWater);
  let road,ward;
  function add(kind,geometry,payload){
   const row={id:id(),kind,geometry,payload,origin:'generated'};
   items.push(row);
   if(kind==='road')road??=row;
   if(kind==='region')ward??=row;
   return row.id;
  }
  const rows=[],streetGroups=new Map();let length=0,streets=0,districts=0;
  for(const c of centers){
   const owner=owners[c.id-1]?.id;
   if(!owner)throw Error('Missing settlement reserve.');
   const row={center:c.id,roads:0,districts:0};
   rows.push(row);
   if(network.refill&&network.refill.center!==c.id)continue;
   const core=network.refill?null:network.summary.towns?.cores.find(t=>t.center===c.id);
   if(rows.length>limit)continue;
   const nearby=roads.filter(r=>r.minX<c.x+c.reach&&r.maxX>c.x-c.reach&&r.minY<c.y+c.reach&&r.maxY>c.y-c.reach);
   if(core){
    row.town=true;
    // A smaller Town core can leave safe frontage on the regional
    // streets. Survey that remainder without replacing the core's wards.
    if(automatic||c.identity||core.target<core.requested){
     const sourceId=add('region',{kind:'area',z:0,polygons:[{outer:c.outer,holes:[]}]},{role:'conceptual'});
     relations.push({id:id(),kind:'admin-owner',sourceId,targetId:owner,payload:{}});
     row.districts++;districts++;
    }
    if(!automatic||!extend)continue;
   }
   const seed=p.regionPlan.streetSeed;
   const density=network.refill?50:network.characterProfiles?.get(c.id)?.roads??50;
   const spacing=scale*(1+(50-density)*.008);
   const key=layouts&&!core&&!network.refill?JSON.stringify([c,seed,spacing,baseNodes.get(c.x+','+c.y),nearby]):null;
   const prior=layouts?.get(c.id);
   let block;
   const routed=terrain&&!network.refill?.edit?hillside(c,ns,nearby,spacing,NW_LIMITS.entities-items.length):null;
   if(routed)block={chosen:routed,wards:core||network.refill?[]:[c.outer]};
   else if(core)block={chosen:secondary(c,ns,nearby,spacing),wards:[]};
   else if(key&&prior?.key===key)block=prior.block;
   else{
    block=network.refill?.edit?{chosen:network.refill.edit.add,wards:[]}:nwNeighborhood(c,ns,nearby,baseNodes,entities,seed,spacing,c.compact,network.refill);
    if(key){
     // Provisional addresses are private to this search. A different
     // number of houses in another town may consume them next time.
     for(const {a,b} of block.chosen)for(const v of [a,b])if(!entities.has(v.id))delete v.id;
     layouts.set(c.id,{key,block});
    }
   }
   const ids=new Map();
   function node(a){
    if(entities.has(a.id))return a.id;
    if(!ids.has(a))ids.set(a,add('junction',{kind:'point',position:{x:a.x,y:a.y,z:0}},{}));
    return ids.get(a);
   }
   // A regional junction can serve lots even when no branch fits.
   if(!network.refill?.edit&&!block.chosen.length&&!baseNodes.has(c.x+','+c.y))continue;
   const group=[];streetGroups.set(c.id,group);
   for(const e of block.chosen){
    const startId=node(e.a),endId=node(e.b);
    group.push(add('road',{kind:'path',interior:[]},{startId,endId,width:e.width,class:e.ramp?'ramp':'ordinary',rights:'public'}));
    if(routed)surveyed.add(group.at(-1));
    if(e.ramp)ramps=true;
    streets++;row.roads++;length+=e.length;
   }
   if(items.length+block.wards.length>NW_LIMITS.entities)return null;
   if(network.refill){row.districts=1;continue;}
   for(const outer of block.wards){
    const sourceId=add('region',{kind:'area',z:0,polygons:[{outer,holes:[]}]},{role:'conceptual'});
    relations.push({id:id(),kind:'admin-owner',sourceId,targetId:owner,payload:{}});
    districts++;row.districts++;
   }
  }
  const next={...world,entities:items,relations,allocation:{...world.allocation,namespaces:[ns]}};
  // An expansion can introduce the first ramp into a plain terrain draft.
  const draft={...source,project:{...source.project,world:next}};
  const document=ramps?nwAppearanceDocumentCapabilities(draft,nwCreateStructureMeter()):draft;
  const {bytes,planning,view}=pipeline.admit(document,host=>{
   // Opening an archive costs less than reviewing an edit. Probe both
   // tools on the detached host before accepting this spacing.
   if(!streets)return;
   const trace=nwLedgerMeasure.generation,start=trace&&performance.now();
   host.previewRoad({operation:'road-width',targetId:road.id,width:road.payload.width*.95});
   if(trace)trace.roadReview=(trace.roadReview??0)+performance.now()-start;
   if(!ward)return;
   const polygons=ward.geometry.polygons.map(({outer})=>{
    const x=outer.reduce((n,q)=>n+q.x,0)/outer.length,y=outer.reduce((n,q)=>n+q.y,0)/outer.length;
    return {holes:[],outer:outer.map(q=>({x:q.x+.01*(x-q.x),y:q.y+.01*(y-q.y)}))};
   });
   const reviewing=trace&&performance.now();
   host.previewLand({operation:'container-reshape',targetId:ward.id,polygons});
   if(trace)trace.wardReview=(trace.wardReview??0)+performance.now()-reviewing;
  });
  const local={rows,streets,districts,length,scale,missing:rows.filter(r=>!r.roads&&!r.town).map(r=>r.center)};
  return {...network,streetGroups,bytes,planning,plan:view.plan,recipe:p,summary:{...network.summary,districts,local}};
 }
 const span=Math.max(...centers.map(c=>c.width));
 // Increase pitch only to fit actual engine budgets or recover a
 // refused layout. Once pitch covers the reserve, coarsening is spent.
 const area=centers.reduce((n,c)=>n+c.width*c.width,0);
 let scale=Math.max(1,Math.sqrt(area/(NW_LIMITS.entities-world.entities.length||1))/34);
 function attempt(limit,extend=true,terrain=true){
  try{return build(scale,limit,extend,terrain);}
  catch(e){if(!nwDiagnosticCodeIs(e,'RESOURCE_EXHAUSTED')&&!nwIsCandidateRefusal(e))throw e;}
 }
 // A surveyed prefix has a fixed topology. Never silently drop its
 // branches on an admission failure or retry it with the same pitch.
 if(network.refill?.edit){
  const result=build(scale);
  if(!result)throw Error('Not enough record capacity for these streets.');
  return result;
 }
 for(;;scale*=1.5){
  const fit=attempt(centers.length)??(surveyed.size?attempt(centers.length,true,false):null)??
   (cores.size?attempt(centers.length,false,false):null);
  if(fit)return fit;
  if(scale*34>=span)break;
 }
 let lo=1,hi=centers.length-1,best;
 while(lo<=hi){
  const n=Math.floor((lo+hi)/2),fit=attempt(n);
  if(fit){best=fit;lo=n+1;}else hi=n-1;
 }
 return best??build(scale,0);
}
