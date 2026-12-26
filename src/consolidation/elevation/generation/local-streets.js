// local streets · local-streets.js
import {
  NW_LIMITS, nwBlockDistance, nwCheckWorldBox, nwCreateStructureMeter, nwDiagnosticCodeIs, nwGeoPointNearSegment,
  nwGeometryPointLocation, nwGeometrySegmentsNear, nwIsCandidateRefusal, nwNeighborhood, nwOnMap,
  nwRoadCentreline, nwSegmentRelation, nwStartGeneration, nwTownDocument,
} from "mappo:native";
import {
  continuousRoadBand,
} from "../validation/terrain-occupancy.js";
import {
  nwAdmitTown,
} from "./studio.js";

export function terraceStreets(city,p){
 const local=new Set(city.refill?[]:city.summary.towns?.roads??[]);
 for(const ids of city.streetGroups?.values()??[])for(const id of ids)local.add(id);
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
 return terraceStreets(nwStreetDraft(network,p,layouts),p);
}

export function nwStreetDraft(network,p,layouts){
 const source=JSON.parse(new TextDecoder().decode(network.bytes)),world=source.project.world;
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
 function build(scale,limit=centers.length){
  const ns={...world.allocation.namespaces[0]},items=world.entities.slice(),relations=world.relations.slice();
  const id=()=> 'e:'+ns.namespace+':'+(++ns.highWater);
  function add(kind,geometry,payload){
   const row={id:id(),kind,geometry,payload,origin:'generated'};items.push(row);return row.id;
  }
  const rows=[],streetGroups=new Map();let length=0,streets=0,districts=0;
  for(const c of centers){
   const owner=owners[c.id-1]?.id;
   if(!owner)throw Error('Missing settlement reserve.');
   const row={center:c.id,roads:0,districts:0};
   rows.push(row);
   if(network.refill&&network.refill.center!==c.id)continue;
   const core=network.refill?null:network.summary.towns?.cores.find(t=>t.center===c.id);
   if(core){
    row.town=true;
    // A smaller Town core can leave safe frontage on the regional
    // streets. Survey that remainder without replacing the core's wards.
    if((c.identity||core.target<core.requested)&&rows.length<=limit){
     const sourceId=add('region',{kind:'area',z:0,polygons:[{outer:c.outer,holes:[]}]},{role:'conceptual'});
     relations.push({id:id(),kind:'admin-owner',sourceId,targetId:owner,payload:{}});
     row.districts++;districts++;
    }
    continue;
   }
   if(rows.length>limit)continue;
   const seed=p.regionPlan.streetSeed;
   const nearby=roads.filter(r=>r.minX<c.x+c.reach&&r.maxX>c.x-c.reach&&r.minY<c.y+c.reach&&r.maxY>c.y-c.reach);
   const key=layouts&&!network.refill?JSON.stringify([c,seed,scale,baseNodes.get(c.x+','+c.y),nearby]):null;
   const prior=layouts?.get(c.id);
   let block;
   if(key&&prior?.key===key)block=prior.block;
   else{
    block=nwNeighborhood(c,ns,nearby,baseNodes,entities,seed,scale,c.compact,network.refill);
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
   if(!block.chosen.length&&!baseNodes.has(c.x+','+c.y))continue;
   const group=[];streetGroups.set(c.id,group);
   for(const e of block.chosen){
    const startId=node(e.a),endId=node(e.b);
    group.push(add('road',{kind:'path',interior:[]},{startId,endId,width:e.width,class:'ordinary',rights:'public'}));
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
  const {bytes,planning,view}=pipeline.admit({...source,project:{...source.project,world:next}},host=>{
   // Opening an archive costs less than reviewing an edit. Probe both
   // tools on the detached host before accepting this spacing.
   if(!streets)return;
   const added=items.slice(world.entities.length);
   const road=added.find(e=>e.kind==='road'),ward=added.find(e=>e.kind==='region');
   host.previewRoad({operation:'road-width',targetId:road.id,width:road.payload.width*.95});
   if(!ward)return;
   const polygons=ward.geometry.polygons.map(({outer})=>{
    const x=outer.reduce((n,q)=>n+q.x,0)/outer.length,y=outer.reduce((n,q)=>n+q.y,0)/outer.length;
    return {holes:[],outer:outer.map(q=>({x:q.x+.01*(x-q.x),y:q.y+.01*(y-q.y)}))};
   });
   host.previewLand({operation:'container-reshape',targetId:ward.id,polygons});
  });
  const local={rows,streets,districts,length,scale,missing:rows.filter(r=>!r.roads&&!r.town).map(r=>r.center)};
  return {...network,streetGroups,bytes,planning,plan:view.plan,recipe:p,summary:{...network.summary,districts,local}};
 }
 const span=Math.max(...centers.map(c=>c.width));
 // Increase pitch only to fit actual engine budgets or recover a
 // refused layout. Once pitch covers the reserve, coarsening is spent.
 const area=centers.reduce((n,c)=>n+c.width*c.width,0);
 let scale=Math.max(1,Math.sqrt(area/(NW_LIMITS.entities-world.entities.length||1))/34);
 function attempt(limit){
  try{return build(scale,limit);}
  catch(e){if(!nwDiagnosticCodeIs(e,'RESOURCE_EXHAUSTED')&&!nwIsCandidateRefusal(e))throw e;}
 }
 for(;;scale*=1.5){
  const fit=attempt(centers.length);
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
