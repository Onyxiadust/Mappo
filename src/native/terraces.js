import {nwOnMap} from './world-bounds.js';
import {nwShelfFrontage} from './shelf-frontage.js';
import {nwEstateSite,nwEstateGround,nwGreatEstate} from './great-estates.js';
import {nwArchitectureSummary,nwArchitectHouse,nwRecordProperty} from './grand-architects.js';
import {nwMountainRoads,nwTryMountainNetwork} from './mountain-roads.js';
import {nwMicroSurvey} from './land-survey.js';
import {nwFrontageCuts,nwSurveyCandidate,nwPlotCorner,nwFitSurveyHome,nwFinishPlots} from './surveyors.js';
import {nwQuarterOrder,nwQuarterBuilding,nwGrowthRoom} from './living-kingdom.js';
import {nwApproachMiss} from './kings-roads.js';
import {nwHeartBuildings} from './kingdom.js';
import {nwPlanningGround,nwPlanCapacity} from './planning-ground.js';
// RT-07. Work on generated districts before the native archive gate.
// All distances below are metres. A lot's local Y points away from the road.
import {nwRoadCentreline,nwRoadLocateStation,nwGeometryPointLocation,nwGeometryPathHitsPolygons,nwGeometryPolygonsContact,nwGeometrySegmentsNear} from './engine/world-geometry.js';
import {nwValidateRelationships} from './engine/world-relationships.js';
import {nwCreateStructureMeter} from './engine/world-structure.js';

import {nwPosePoint} from './engine/world-pose.js';
import {nwHillKind,nwHillPlan,nwHillScore} from './hill-lords.js';

const terraceSizes={compact:[9,12,7],village:[13,17,10],spacious:[18,23,13]};
export function nwTerraceRecipe(p){
 if(!Number.isInteger(p.homes)||p.homes<1||p.homes>60||typeof p.lots!=='string'||!Object.hasOwn(terraceSizes,p.lots))
  throw Error('Choose a lot size and 1–60 terrace homes.');
}

// Clip each boundary edge to the entire frontage strip. Subtract its depth
// interval, including reentrant corners that a four-corner test would miss.
function spans(ring,left,right,m){
 const cuts=[];
 for(let i=0;i<ring.length;i++){
  m.spend();
  let a=ring[i],b=ring[(i+1)%ring.length];
  if(a.x>b.x)[a,b]=[b,a];
  if(b.x<left||a.x>right)continue;
  const slope=b.x===a.x?0:(b.y-a.y)/(b.x-a.x);
  const u=a.y+Math.max(0,left-a.x)*slope,v=b.y-Math.max(0,b.x-right)*slope;
  cuts.push([Math.min(u,v),Math.max(u,v)]);
 }
 cuts.sort((a,b)=>a[0]-b[0]);
 let start=1;
 const ranges=[];
 for(const [lo,hi] of cuts){
  if(lo-start>=8)ranges.push([start+.6,lo-.6]);
  start=Math.max(start,hi);
 }
 return ranges;
}

function terraceCandidates(d,roads,p,m,estate=false){
 const [preferred,depth,minWidth]=estate?[28,34,16]:terraceSizes[p.lots],options=[];
 const ring=d.polygon.outer,q=p.plots&&!estate?p.plots:null;
 const minimum=q?Math.max(6.4,minWidth*.84):minWidth;
 for(const r of roads){
  if(r.height!==d.height)continue;
  for(const segment of r.segments)for(const sign of [1,-1]){
   const {a,ux,uy,len,offset}=segment,radius=r.width/2;
   const local=ring.map(v=>({x:(v.x-a.x)*ux+(v.y-a.y)*uy,y:sign*((v.y-a.y)*ux-(v.x-a.x)*uy)-radius}));
   const left=Math.min(...local.map(v=>v.x)),right=Math.max(...local.map(v=>v.x));
   if(right-left<minimum||Math.max(...local.map(v=>v.y))<8||Math.min(...local.map(v=>v.y))>32)continue;
   const point=(x,y)=>({x:a.x+ux*x-uy*sign*(y+radius)||0,y:a.y+uy*x+ux*sign*(y+radius)||0});
   const rotation=Math.atan2(uy*sign,ux*sign)||0;
   // Only the driveway cap must fit between the two bends. Both edges
   // of the actual lot are independently clipped against the dry district.
   const from=Math.max(.8,left+minimum/2),to=Math.min(len-.8,right-minimum/2);
   const steps=Math.max(1,Math.ceil((to-from)/2));
   const cuts=q?nwFrontageCuts(q,p.seed,segment,sign,from,to,preferred,minWidth,m):null;
   for(let j=0;j<(cuts?cuts.length:steps+1)&&from<=to;j++){
    const x=cuts?cuts[j].x:from+(to-from)*j/steps;
    for(const width of cuts?[cuts[j].width]:estate?[preferred,22,minWidth]:[preferred,minWidth]){
     const half=width/2;
     if(x-half<left||x+half>right)continue;
     for(const [near,far] of spans(local,x-half-.5,x+half+.5,m)){
      if(near>32||far-near<(estate?18:6.8)||nwGeometryPointLocation(point(x,(near+far)/2),[d.polygon],m)!=='inside')continue;
      const back=Math.min(far,near+depth);
      const outer=[point(x-half*sign,near),point(x+half*sign,near),point(x+half*sign,back),point(x-half*sign,back)];
      const station={kind:'roadStation',distance:offset+x,side:sign===1?'left':'right'};
      const terminal=nwRoadLocateStation(r.points,station.distance,station.side,r.width,1e-6,m);
      if(typeof terminal==='string')continue;
      const entry=point(x,near+1.2),path=[{...entry,z:0},{...terminal.point,z:0}];
      const score=width*.95+Math.min(depth,back-near)*.35-near*.65-Math.hypot(entry.x-d.center.x,entry.y-d.center.y)*.055;
      const c={score,pathLength:near+1.2,width,depth:back-near,parcel:[{outer,holes:[]}],entry,rotation,path,station,r,index:terminal.segment};
      if(q)nwSurveyCandidate(c,q,d,sign,nwPlotCorner(r,segment,x,width),cuts[j].rank,p.seed);
      options.push(c);
      break;
     }
    }
   }
  }
 }
 return options.sort((a,b)=>b.score-a.score);
}

function clearApproach(c,taken,roads,bands,water,m){
 const near=(v,w,r)=>{
  for(let k=1;k<c.path.length;k++)if(nwGeometrySegmentsNear(c.path[k-1],c.path[k],v,w,r,m))return true;
  return false;
 };
 for(const t of taken){
  if(nwGeometryPolygonsContact(c.parcel,t.parcel,m)||t.path&&nwGeometryPathHitsPolygons(t.path,.5,c.parcel,m)||
    nwGeometryPathHitsPolygons(c.path,.5,t.parcel,m)||t.path&&t.path.some((v,k)=>k&&near(t.path[k-1],v,1)))return false;
 }
 for(const r of roads)for(const [i,s] of r.segments.entries()){
  if(c.r===r&&c.index===i)continue;
  if(near(s.a,s.b,r.width/2+.5))return false;
 }
 for(const w of water)if(nwGeometryPathHitsPolygons(c.path,.6,w.geometry.polygons,m))return false;
 for(const band of bands){
  const ring=band.geometry.polygons[0].outer;
  for(let i=0;i<ring.length;i++)if(near(ring[i],ring[(i+1)%ring.length],.6))return false;
 }
 return true;
}

// A small lot keeps the civic silhouette but drops the service wings.
// Scale in the local door frame so the native entrance remains on its edge.
function civicPlan(c,kind,style){
 if(!c.survey&&c.width>=16&&c.depth>=18)return nwHillPlan(c,kind,style);
 const plan=nwHillPlan({width:24,depth:28},kind,style);
 const scale=Math.min(1,(c.width-1.6)/21.2,(c.depth-2)/19);
 for(const loop of [plan.outer,...plan.holes])for(const v of loop){v.x*=scale;v.y*=scale;}
 plan.wings=[];
 return plan;
}

function placeHome(world,c,region,style,kind=null,civic=false,design=null){
 const allocation=world.allocation.namespaces[0],id=()=>'e:'+allocation.namespace+':'+(++allocation.highWater);
 function entity(kind,geometry,payload){
  const e={id:id(),kind,geometry,payload,origin:'generated'};world.entities.push(e);return e.id;
 }
 function link(kind,sourceId,targetId,payload={}){
  world.relations.push({id:id(),kind,sourceId,targetId,payload});
 }
 function cottage(){
  const w=Math.min(6,(c.width-2)/2),h=Math.min(13,Math.floor(c.depth-2.2));
  const corners=[[-w,0],[w,0]];
  if(w>=3.5&&h>=7&&style%3===1)corners.push([w,h-3],[w-3,h-3],[w-3,h]);
  else if(w>=3.5&&h>=7&&style%3===2)corners.push([w,h-3],[w-2,h-3],[w-2,h],[2-w,h],[2-w,h-3],[-w,h-3]);
  else corners.push([w,h]);
  if(corners.at(-1)[0]!==-w)corners.push([-w,h]);
  const outer=corners.map(([x,y])=>({x,y}));
  return {outer,holes:[],height:4+style%3,wings:[]};
 }
 const {outer,holes,height,wings}=design??(kind?(civic?civicPlan:nwHillPlan)(c,kind,style):cottage());
 if(c.survey&&!design)nwFitSurveyHome(c,outer,holes);
 nwPlanCapacity(world,3+wings.length,4+wings.length,'Property with outbuildings');
 const parcel=entity('parcel',{kind:'area',z:0,polygons:c.parcel},{role:'independent'});
 const building=entity('building',{kind:'localArea',polygons:[{outer,holes}],transform:{...c.entry,z:0,rotation:c.rotation}},
  {functionalClass:'access-required',height,ports:[{key:'entry',point:{x:0,y:0},role:'entrance'}]});
 for(const wing of wings){
  // Each wing has its own pose so editing it does not pivot around the main door.
  const mid=key=>{
   const vs=wing.outer.map(p=>p[key]);
   return (Math.min(...vs)+Math.max(...vs))/2;
  };
  const x=mid('x'),y=mid('y');
  const center=nwPosePoint({x,y},{...c.entry,rotation:c.rotation});
  const local=wing.outer.map(v=>({x:v.x-x,y:v.y-y}));
  const auxiliary=entity('building',{kind:'localArea',polygons:[{outer:local,holes:[]}],transform:{...center,z:0,rotation:c.rotation}},
   {functionalClass:'decorative',height:wing.height,ports:[]});
  link('admin-owner',auxiliary,region.id);
 }
 const path=entity('accessPath',{kind:'freePath',points:c.path},{width:1,rights:'public'});
 for(const source of [parcel,building])link('admin-owner',source,region.id);
 link('access-binding',building,path,{slot:'pedestrian',entrance:{kind:'port',key:'entry'},providerPort:{kind:'endpoint',end:'start'},mode:'pedestrian'});
 link('connection',path,c.r.id,{sourcePort:{kind:'endpoint',end:'end'},targetPort:c.station,mode:'pedestrian'});
 if(c.architect){
  const {p,d}=c.architect;
  nwRecordProperty(c,d,p,kind,wings,building,world);c.zone=d;
 }
 if(kind)return {kind,plot:c.parcel[0].outer,auxiliaries:wings.map(w=>w.key),court:holes.length>0};
}

export function nwTerraces(project,settlement,p,scope=null,ground=null){
 const world=project.world,m=nwCreateStructureMeter(),es=new Map(world.entities.map(e=>[e.id,e]));
 const ofKind=k=>world.entities.filter(e=>e.kind===k);
 const {bands,water,terrain}=ground??nwPlanningGround(world,m),regions=scope?.region?settlement.districts.map(()=>scope.region):ofKind('region').slice(-settlement.districts.length);
 const degree=new Map();
 if(p.plots)for(const r of ofKind('road'))for(const id of [r.payload.startId,r.payload.endId])degree.set(id,1+(degree.get(id)??0));
 const roads=ofKind('road').map(e=>{
  const points=nwRoadCentreline(e,es),segments=[];
  let offset=0;
  for(let i=1;i<points.length;i++){
   const a=points[i-1],b=points[i],len=Math.hypot(b.x-a.x,b.y-a.y);
   segments.push({a,b,len,offset,ux:(b.x-a.x)/len,uy:(b.y-a.y)/len});offset+=len;
  }
  const height=e.payload.class==='ordinary'&&(!scope||scope.roads.has(e.id))?terrain.surface({x:points[0].x,y:points[0].y},m).heightMm/1000:null;
  return {id:e.id,width:e.payload.width,points,segments,height,startCorner:degree.get(e.payload.startId)>1,endCorner:degree.get(e.payload.endId)>1};
 });
 const lists=settlement.districts.map(d=>terraceCandidates(d,roads,p,m)),taken=[],counts=lists.map(()=>0);
 const estates=[],hearts=[],gaps=[],regular=lists.map(()=>0);
 if(p.growth)lists.forEach((list,i)=>nwQuarterOrder(list,settlement.districts[i]));
 if(p.hearts){
  for(const [i,d] of settlement.districts.entries()){
   if(!d.heart)continue;
   const kind=nwHeartBuildings[d.heart.kind];
   const record={...d.heart,district:i,height:d.height};
   if(!kind){
    const {x,y}=d.center,plot=[{x:x-4,y:y-4},{x:x+4,y:y-4},{x:x+4,y:y+4},{x:x-4,y:y+4}];
    const parcel=[{outer:plot,holes:[]}];
    nwPlanCapacity(world,1,1,'Village green');
    const a=world.allocation.namespaces[0],id=()=>'e:'+a.namespace+':'+(++a.highWater),sourceId=id();
    world.entities.push({id:sourceId,kind:'parcel',geometry:{kind:'area',z:0,polygons:parcel},payload:{role:'independent'},origin:'generated'});
    world.relations.push({id:id(),kind:'admin-owner',sourceId,targetId:regions[i].id,payload:{}});
    taken.push({parcel});hearts.push({...record,plot,landmark:null});continue;
   }
   const near=c=>c.score-.5*Math.hypot(c.entry.x-d.center.x,c.entry.y-d.center.y);
   const candidates=[...terraceCandidates(d,roads,p,m,true),...terraceCandidates(d,roads,{...p,plots:null,lots:'village'},m),...terraceCandidates(d,roads,{...p,plots:null,lots:'compact'},m)];
   candidates.sort((a,b)=>near(b)-near(a));
   const c=candidates.find(c=>(!p.frontage||p.frontage[i]===c.r.id)&&clearApproach(c,taken,roads,bands,water,m)&&(!scope||scope.clear(c,m)));
   if(!c)throw nwApproachMiss('No connected plot for '+d.role+'. Increase planning squares or try a different site.');
   if(p.architecture)c.architect={p,d};
   const landmark=placeHome(world,c,regions[i],p.seed+i,kind,true);
   taken.push(c);counts[i]++;hearts.push({...record,plot:landmark.plot,landmark:kind,auxiliaries:landmark.auxiliaries});
  }
 }
 const greens=hearts.filter(h=>!h.landmark).length;
 if(p.estates){
  const options=settlement.districts.flatMap((d,i)=>terraceCandidates(d,roads,p,m,true).map(c=>({c,i,score:p.grounds?nwEstateSite(c,p,d,terrain,water,m):nwHillScore(c,p,d,i)})));
  options.sort((a,b)=>b.score-a.score);
  // Spread the first round across elevations, then share districts.
  for(const spread of [true,false]){
   const levels=new Set();
   for(const {c,i} of options){
    if(estates.length>=p.estates)break;
    const d=settlement.districts[i];
    if(spread&&levels.has(d.height)||!clearApproach(c,taken,roads,bands,water,m)||scope&&!scope.clear(c,m))continue;
    const kind=c.site?.kind??nwHillKind(p,d,estates.length);
    if(p.architecture)c.architect={p,d};
    const start=world.entities.length,seed=p.seed+estates.length;
    const estate=placeHome(world,c,regions[i],seed,kind,false,p.grounds?nwGreatEstate(c,kind,seed):null);
    if(p.grounds)estate.grounds=nwEstateGround(world,start,c,m);
    estates.push({...estate,district:i,height:d.height});
    counts[i]++;taken.push(c);levels.add(d.height);
   }
  }
 }
 // Give each served district a first opportunity before filling the next row.
 const cursor=lists.map(()=>0);
 // An open lot is a planning exclusion, never a phantom owner, house or
 // driveway. Count it separately from actual plots and protect its interior.
 const vacant=[];
 function leaveGap(i,list){
  if(!p.growth?.gaps||regular[i]!==1||vacant.some(v=>v.district===i))return;
  const c=list.slice(cursor[i]).find(c=>clearApproach(c,[...taken,...vacant],roads,bands,water,m)&&(!scope||scope.clear(c,m)));
  if(!c)return;
  vacant.push({parcel:c.parcel,district:i});gaps.push({district:i,plot:c.parcel[0].outer});
 }
 let changed=true;
 while(changed&&taken.length-greens<p.homes){
  changed=false;
  const order=[...lists.entries()];
  if(p.hearts){
   const pressure=i=>(counts[i]+1)/p.hearts[settlement.districts[i].influence].strength;
   order.sort(([i],[j])=>pressure(i)-pressure(j));
  }
  if(p.growth){
   const first=i=>Number(settlement.districts[i].satellite===true&&!counts[i]);
   order.sort(([i],[j])=>first(j)-first(i));
  }
  for(const [i,list] of order){
   if(taken.length-greens===p.homes)break;
   while(cursor[i]<list.length){
    const c=list[cursor[i]++];
    const d=settlement.districts[i];
    if(p.growth&&!nwGrowthRoom(c,taken,p.growth,d))continue;
    if(!clearApproach(c,vacant.length?[...taken,...vacant]:taken,roads,bands,water,m)||scope&&!scope.clear(c,m))continue;
    const kind=p.growth?nwQuarterBuilding(d,c,regular[i]):null;
    if(p.architecture)c.architect={p,d};
    const design=p.architecture?nwArchitectHouse(c,d,p,taken.length,m):null;
    placeHome(world,c,regions[i],p.seed+taken.length,kind,!!kind,design);
    counts[i]++;taken.push(c);regular[i]++;leaveGap(i,list);changed=true;break;
   }
   if(p.hearts&&changed)break;
  }
 }
 if(taken.length===greens)throw nwApproachMiss('No terrace home fits with a clear entrance. Try compact lots, a different route or more planning squares.');
 const surveyed=p.plots?{lots:nwFinishPlots(taken,vacant,settlement.districts,scope,roads,m)}:{};
 nwValidateRelationships(project,nwCreateStructureMeter(),{strictConnectivity:true});
 const growth=p.growth?{gaps,plannedSatellites:settlement.districts.filter(d=>d.satellite).length,
  satellites:settlement.districts.filter((d,i)=>d.satellite&&counts[i]).length,requestedSatellites:p.growth.satellites}:{};
 const styled=p.architecture?{architecture:nwArchitectureSummary(world,taken,settlement.districts,m)}:{};
 return {...styled,...surveyed,...growth,counts,placed:taken.length-greens,shortfall:p.homes-taken.length+greens,...(p.hearts?{hearts}:{}),...(p.estates?{estates,estateShortfall:p.estates-estates.length}: {})};
}

// RGEO-07. Each street and all of its properties fit inside one checked
// rectangle on one support. A local street is not a descent to the valley.
export function nwSettleShelves(project,q,survey,request,seed,reserve=null){
 if(reserve?.connectedOnly){
  // Before populate(), the planner only appends records and advances
  // the allocation. Keep the original arrays intact for an exact retry.
  const w=project.world,entities=w.entities,relations=w.relations,ns=w.allocation.namespaces[0];
  const highWater=ns.highWater,trial={...reserve};
  w.entities=entities.slice();w.relations=relations.slice();
  let result;
  try{
   result=nwTryMountainNetwork(project,connect=>nwPlanShelves(project,q,survey,request,seed,trial,connect));
  }finally{
   if(!result){w.entities=entities;w.relations=relations;ns.highWater=highWater;}
  }
  if(result){Object.assign(reserve,trial);return result;}
 }
 return nwPlanShelves(project,q,survey,request,seed,reserve,nwMountainRoads);
}
function nwPlanShelves(project,q,survey,request,seed,reserve,connect){
 const world=project.world,m=nwCreateStructureMeter(),owner=world.entities.find(e=>e.kind==='settlement');
 const bands=world.entities.filter(e=>e.kind==='terrainBand'),water=world.entities.filter(e=>e.kind==='waterBody');
 const taken=[],districts=[],candidates=[],scanned=[],allocation=world.allocation.namespaces[0];
 const id=()=>'e:'+allocation.namespace+':'+(++allocation.highWater);
 const needs={...request};
 const corridors=[],skipped=[],build=[],guards=[],deferred=[];
 const paths=[];
 let probes=0,attempts=0;
 const climb=!!q.sharedClimbs,landings=[];
 // Within one shelf proposal only streets and buildings change. Discard
 // this cache with the proposal, including when comparing a second world.
 const probeCache=q.livingStreets||reserve?.connectedOnly?{ground:nwPlanningGround(world),support:new Map(),regionalWorld:!!reserve?.connectedOnly,fixedCount:reserve?.connectedOnly?world.entities.length:0}:null;
 let repairing=false,regional=false,search=null;
 const pending=[],blocks=[];
 let limit=Math.min(32,(climb?22:12)+Math.ceil((needs.terrace+needs.summit)/6));
 function add(kind,geometry,payload){
  const e={id:id(),kind,geometry,payload,origin:'generated'};
  world.entities.push(e);return e;
 }
 const existing=[];
 if(reserve?.connectedOnly){
  const byId=new Map(world.entities.map(e=>[e.id,e]));
  for(const e of world.entities){
   const lot=e.kind==='parcel'?e.geometry.polygons:null;
   const points=lot?lot[0].outer:e.kind==='road'?nwRoadCentreline(e,byId):e.kind==='accessPath'?e.geometry.points:null;
   if(!points)continue;
   const pad=lot?0:e.payload.width/2;
   const xs=points.map(p=>p.x),ys=points.map(p=>p.y);
   existing.push({lot,points,pad,l:Math.min(...xs)-pad,r:Math.max(...xs)+pad,b:Math.min(...ys)-pad,t:Math.max(...ys)+pad});
  }
 }
 const boundaries=bands.map(e=>{
  const ring=e.geometry.polygons[0].outer;
  return {ring:[...ring,ring[0]],x:ring.map(p=>p.x),y:ring.map(p=>p.y)};
 }).map(b=>({...b,l:Math.min(...b.x),r:Math.max(...b.x),b:Math.min(...b.y),t:Math.max(...b.y)}));
 function district(g,f,kind,count,localOnly=false){
  if(reserve?.connectedOnly&&(localOnly||probes>=limit))return 0;
  if(q.search?.separate&&districts.length&&districts.every(d=>d.height===g.height)&&
   districts.every(d=>d.kind!==kind))return 0;
  // A local frame aligned to the rim. An 18 by 12 seed holds a short
  // one-sided lane. Extend it only while the whole envelope stays clear.
  const u=Math.cos(f.angle),v=Math.sin(f.angle);
  const pos=(x,y)=>({x:f.x+u*x-v*y||0,y:f.y+v*x+u*y||0});
  const box=(l,r,b,t)=>[{outer:[pos(l,b),pos(r,b),pos(r,t),pos(l,t)],holes:[]}];
  function safe(rect){
   if(reserve?.withinReach&&!reserve.withinReach(f,rect[0].outer))return false;
   if(reserve?.bounds&&rect[0].outer.some(v=>!nwOnMap(reserve.bounds,v,1.3)))return false;

   if(taken.some(p=>nwGeometryPolygonsContact(p,rect,m)))return false;
   const xs=rect[0].outer.map(p=>p.x),ys=rect[0].outer.map(p=>p.y);
   const l=Math.min(...xs),r=Math.max(...xs),b=Math.min(...ys),t=Math.max(...ys);
   for(const e of existing){
    if(e.l>r||e.r<l||e.b>t||e.t<b)continue;
    if(e.lot?nwGeometryPolygonsContact(e.lot,rect,m):nwGeometryPathHitsPolygons(e.points,e.pad,rect,m))return false;
   }
   for(const ps of corridors){
    if(ps.every(p=>p.x<l-1.3)||ps.every(p=>p.x>r+1.3)||ps.every(p=>p.y<b-1.3)||ps.every(p=>p.y>t+1.3))continue;
    if(nwGeometryPathHitsPolygons(ps,1.3,rect,m))return false;
   }
   for(const e of boundaries){
    if(e.l>r||e.r<l||e.b>t||e.t<b)continue;
    if(nwGeometryPathHitsPolygons(e.ring,0,rect,m))return false;
   }
   return !water.some(e=>nwGeometryPolygonsContact(rect,e.geometry.polygons,m));
  }
  let l=-9,r=9;
  if(!safe(box(l,r,-6,6)))return 0;
  const both=count>=3&&safe(box(l,r,-15,6));
  const bottom=both?-15:-6;
  const slots=Math.min(7,Math.ceil(count/(both?2:1)));
  for(let i=2;i<slots;i++){
   if(safe(box(l,r+9,bottom,6)))r+=9;
   else if(safe(box(l-9,r,bottom,6)))l-=9;
   else break;
  }
  const cap=Math.min(count,(r-l)/9*(both?2:1));
  const room=nwPlanCapacity(world);
  const n=Math.min(cap,Math.floor((room.freeEntities-4)/3),Math.floor((room.freeRelations-1)/4));
  if(n<1)return 0;
  const rect=box(l,r,bottom,6);
  const checkpoint=[world.entities.length,world.relations.length,allocation.highWater];
  const region=add('region',{kind:'area',z:0,polygons:rect},{role:'conceptual'});
  world.relations.push({id:id(),kind:'admin-owner',sourceId:region.id,targetId:reserve?.ownerAt?.(f)??owner.id,payload:{}});
  const points=[l+1.4,r-1.4].map(x=>({...pos(x,-4.4),z:0}));
  const [a,b]=points.map(position=>add('junction',{kind:'point',position},{}));
  const road=add('road',{kind:'path',interior:[]},{class:'ordinary',rights:'public',width:2.4,startId:a.id,endId:b.id});
  const d={kind,height:g.height,support:g.id,region:region.id,road:road.id,center:pos((l+r)/2,-4.4),homes:n,coarse:g.coarse};
  if(reserve){
   // Protect frontage on both sides while the street still has no parcels.
   const side=[box(l+.3,r-.3,-2.9,5.6)[0].outer];
   if(both)side.push(box(l+.3,r-.3,-14.4,-5.9)[0].outer);
   d.connected=false;
   for(let i=0;i<n;i++){
    const x=l+4.5+9*(both?Math.floor(i/2):i),sign=both&&i%2?-1:1;
    side.push([pos(x,-4.4+sign*1.2),pos(x,-4.4+sign*2.8)]);
   }
   if(!localOnly&&probes<limit){
    probes++;
    const net=connect(project,{districts:[d]},q.roadGrade,guards.concat(side),climb||repairing,repairing,regional,probeCache);
    attempts+=net.attempts;
    if(!d.connected){
     world.entities.length=checkpoint[0];world.relations.length=checkpoint[1];allocation.highWater=checkpoint[2];
     deferred.push({g,f});
     skipped.push({center:d.center,kind,height:g.height,reason:'No validated approach within search limits'});
     return 0;
    }
    // Only streets appended for this district belong to its branch.
    d.branch=world.entities.slice(checkpoint[0]).filter(e=>e.kind==='road').map(e=>e.id);
    if(repairing)d.repaired=true;
    if(regional)d.linked=true;
    paths.push(...net.paths);
    const map=new Map(world.entities.map(e=>[e.id,e]));
    for(const path of net.paths)for(const leg of path.legs){
     const ps=nwRoadCentreline(map.get(leg.id),map);
     corridors.push(ps);
     if((climb||q.repairPass)&&leg.grade)landings.push(ps[0],ps.at(-1));
    }
   }
   guards.push(...side);
  }
  if(q.repairPass&&d.connected)blocks.push({g,f,l,r,both});
  taken.push(rect);
  const index=districts.length;
  function populate(){
   if(q.fittedFrontage){
    const fit=(flow,shape=0)=>nwShelfFrontage({shape,reclaim:q.reclaimYards,living:q.livingStreets,l,r,n,both,pos,kind,flow,seed:seed+Math.imul(index+1,2654435761),
     ring:bands.find(b=>b.id===g.id).geometry.polygons[0].outer,m});
    // Compare complete rows without mutating the occupied draft.
    const clear=row=>row&&!row.lots.some(c=>corridors.some(ps=>nwGeometryPathHitsPolygons(ps,1.2,c.parcel,m)));
    let winner=null;
    if(q.reclaimYards){
     const profiles=both?[1,-1,2,-2]:[2,1];
     for(const shape of profiles){
      const option=fit(true,shape);
      if(option&&(!winner||option.merit>winner.merit)&&clear(option))winner=option;
     }
     if(winner)d.yardScore=winner.merit;
    }
    const row=winner||(!q.reclaimYards&&q.architectShelves&&(fit(true,1)||fit(true,-1)||fit(true,2)))||
     (q.inhabitedValley&&fit(true))||fit(false);
    if(winner||clear(row)){
     road.geometry.interior=row.points.slice(1,-1);
     d.frontage=row.lots.map(({form,frontage,setback,entry})=>({form,width:frontage,setback,entry}));
     d.bends=road.geometry.interior.length;
     for(const c of row.lots)placeHome(world,{...c,r:road},region,0,null,false,c.design);
     return;
    }
   }
   for(let i=0;i<n;i++){
    const sign=both&&i%2?-1:1,x=l+4.5+9*(both?Math.floor(i/2):i);
    const station={kind:'roadStation',distance:x-l-1.4,side:sign>0?'left':'right'};
    const terminal=nwRoadLocateStation(points,station.distance,station.side,2.4,1e-6,m);
    if(typeof terminal==='string')throw Error('No valid shelf entrance.');
    const entry=pos(x,-4.4+sign*2.8);
    // Use the exact native station projection for an axis-aligned doorway.
    if(v===0)entry.x=terminal.point.x;
    const parcel=box(x-4.2,x+4.2,sign>0?-2.9:-14.4,sign>0?5.6:-5.9);
    const style=(seed+index*7+i)%3;
    const w=3.1+style*.22,h=kind==='summit'?6.5:5.9;
    const corners=[[-w,0],[w,0]];
    if(style===1)corners.push([w,h-2],[w-2,h-2],[w-2,h]);
    else if(style===2)corners.push([w,h],[1,h],[1,h-2],[-1,h-2],[-1,h]);
    else corners.push([w,h]);
    corners.push([-w,h]);
    const design={outer:corners.map(([x,y])=>({x,y})),holes:[],wings:[],height:(kind==='summit'?7:4)+style};
    placeHome(world,{r:road,station,entry,rotation:Math.atan2(v*sign,u*sign)||0,parcel,
     path:[{...entry,z:0},{...terminal.point,z:0}]},region,style,null,false,design);
   }
  }
  if(reserve)build.push(populate);else populate();
  districts.push(d);
  return n;
 }
 const anchors=survey.sites.filter(s=>s.height>0&&s.approach);
 // For the competing terrain, prefer a stack of adjoining benches
 // near the valley network over two isolated, individually easy climbs.
 const compact=q.consolidate&&q.rebuilding;
 const streets=compact?world.entities.filter(e=>e.kind==='junction').map(e=>e.geometry.position):[];
 const close=(p,list)=>list.reduce((d,v)=>Math.min(d,Math.hypot(v.x-p.x,v.y-p.y)),360);
 const ridges=compact?anchors.filter(s=>s.type==='summit').map(s=>s.approach.to):[];
 // Prefer the same inhabited stretch of valley on both tiers when
 // building the second challenger. Keep all route and slope checks.
 const core=compact&&q.reform&&q.gather&&streets.length?{
  x:streets.reduce((n,p)=>n+p.x,0)/streets.length,
  y:streets.reduce((n,p)=>n+p.y,0)/streets.length
 }:null;
 const proximity=p=>close(p,streets)+(needs.summit?close(p,ridges)*.65:0)+
  (core?Math.hypot(core.x-p.x,core.y-p.y)*.85:0);
 // Target adjoining terraces and summits first. Each local survey can
 // also recover neighboring ledges that had no coarse square.
 const queue=[];
 for(const type of ['terrace','summit']){
  if(!needs[type])continue;
  const cost=s=>s.approach.distance+(compact?proximity(s.approach.to)*.75:0);
  const ranked=anchors.filter(s=>s.type===type).sort((a,b)=>cost(a)-cost(b)||b.score-a.score);
  for(const [i,s] of ranked.entries())queue.push({p:s.approach.to,rank:climb&&type==='terrace'&&needs.summit>needs.terrace?i+1:i});
 }
 for(const s of anchors)queue.push({p:s.approach.to,rank:1000+s.approach.distance});
 // Start on an actual summit and follow its parent bands down. The
 // micro survey resolves coarse anchors to the native terrain IDs.
 const royal=q.search?.ascent,parents=new Map(bands.map(e=>[e.id,e.payload.parentId]));
 const spine=new Set();
 if(royal){
  const ground=nwPlanningGround(world);
  const summits=anchors.filter(s=>s.type==='summit'&&s.height>q.rise).map(s=>{
   const p=s.approach.to,chain=[];
   for(let id=ground.at(p).bandId;id;id=parents.get(id))chain.push(id);
   return {p,chain,rank:close(p,streets)+s.approach.distance*.35-chain.length*(royal===1?64:16)-Math.min(20,s.cells.length)};
  }).sort((a,b)=>a.rank-b.rank);
  const top=summits[0];
  if(top){
   for(const id of top.chain)spine.add(id);
   queue.push({p:top.p,rank:-500});
   for(const s of anchors){
    const p=s.approach.to,i=top.chain.indexOf(ground.at(p).bandId);
    if(i>0)queue.push({p,rank:-400+i*25+Math.min(24,Math.hypot(p.x-top.p.x,p.y-top.p.y)/40)});
   }
  }
 }
 queue.sort((a,b)=>a.rank-b.rank);
 for(const {p} of queue){
  if(scanned.length>=(climb?12:8)||!needs.terrace&&!needs.summit)break;
  if(scanned.some(o=>Math.hypot(o.x-p.x,o.y-p.y)<75))continue;
  scanned.push(p);
  const scan=nwMicroSurvey(world,q,p,'after','estate',survey);
  for(const g of scan.sites)if(g.height>0&&needs[g.type]){
   for(const f of g.fits)candidates.push({g,f,score:(spine.has(g.id)?300:0)+f.score+Math.min(g.area,900)/900-(compact?close(f,streets)*.8:0)});
  }
  candidates.sort((a,b)=>reserve?Number(b.g.type==='summit')-Number(a.g.type==='summit')||b.score-a.score:b.score-a.score);
  let rankedAt=-1;
  for(let i=0;i<candidates.length;i++){
   // After each new climb, choose the next footprint by walking distance
   // to its landings. The route search still proves actual connectivity.
   if(climb&&landings.length&&rankedAt!==landings.length){
    rankedAt=landings.length;
    const rest=candidates.splice(i);
    for(const c of rest){
     c.distance=Math.min(...landings.map(p=>Math.hypot(p.x-c.f.x,p.y-c.f.y)));
     if(royal){
      if(spine.has(c.g.id))c.distance-=180;
      if(districts.some(d=>parents.get(d.support)===c.g.id||parents.get(c.g.id)===d.support))c.distance-=240;
      if(districts.some(d=>d.support===c.g.id))c.distance+=160;
     }
     if(compact)c.distance+=.68*close(c.f,districts.map(d=>d.center))+.32*close(c.f,streets);
    }
    rest.sort((a,b)=>Number(b.g.type==='summit')-Number(a.g.type==='summit')||a.distance-b.distance||b.score-a.score);
    candidates.push(...rest);
   }
   const {g,f}=candidates[i];
   if(!needs[g.type])continue;
   if(reserve&&probes<limit&&skipped.some(s=>s.height===g.height&&Math.hypot(s.center.x-f.x,s.center.y-f.y)<24))continue;
   if(q.repairPass&&probes>=limit){pending.push({g,f});continue}
   const spread=royal===1&&g.type==='terrace'&&spine.size>2;
   const count=spread?Math.min(needs.terrace,Math.max(4,Math.ceil(request.terrace/(spine.size-1)))):needs[g.type];
   needs[g.type]-=district(g,f,g.type,count);
  }
  candidates.length=0;
 }
 if(reserve){
  if(q.repairPass&&(needs.summit||needs.terrace)){
   repairing=true;
   const start=probes;
   limit=probes+56;
   const sites=[],seen=[],rejected=new Map();
   const high=new Set(bands.map(e=>e.payload.parentId));
   const level=new Map(),valley=world.entities.slice(0,reserve.base).filter(e=>e.kind==='junction').map(e=>e.geometry.position);
   const dist=(p,q)=>Math.hypot(p.x-q.x,p.y-q.y);
   // Revisit proven supports first. Add leaf bands overlooked by the
   // coarse survey, ranked by climb height and distance to public roads.
   for(const d of districts)if(needs[d.kind])sites.push({p:d.center,rank:-500});
   for(const p of landings)sites.push({p,rank:needs.terrace?-300:520});
   for(const e of bands){
    const h=(level.get(e.payload.parentId)??0)+e.payload.deltaMm/1000;
    level.set(e.id,h);
    const type=high.has(e.id)?'terrace':'summit';
    if(h<=0||!needs[type])continue;
    const ring=e.geometry.polygons[0].outer;
    const p={x:ring.reduce((n,v)=>n+v.x,0)/ring.length,y:ring.reduce((n,v)=>n+v.y,0)/ring.length};
    const near=Math.min(...valley.map(v=>dist(v,p)));
    if(near<560)sites.push({p,rank:near+h*5+(type==='terrace'&&needs.summit?250:0)});
   }
   sites.sort((a,b)=>a.rank-b.rank);
   let unsupported=0,rotations=0,infill=0;
   // Test neighboring strips on proven ground before paying for a
   // distant new climb. Every offset needs the same support and a full
   // envelope test. Each connected block gets at most two route trials.
   const ground=nwPlanningGround(world);
   let cursor=0;
   function neighbors(){
    while(cursor<blocks.length&&probes<limit&&cursor<20){
     const {g,f,l,r,both}=blocks[cursor++];
     if(!needs[g.type])continue;
     const u=Math.cos(f.angle),v=Math.sin(f.angle),mid=(l+r)/2;
     const budget=Math.min(limit,probes+2);
     for(const [x,y,turn] of [[mid,23,.10],[mid,both?-23:-14,-.10],[r+11,0,.08],[l-11,0,-.08],
       [mid,14,Math.PI],[mid,both?-24:-15,Math.PI],[r+14,4,Math.PI/2],[l-14,4,-Math.PI/2]]){
      if(probes>=budget||!needs[g.type])break;
      const p={x:f.x+x*u-y*v||0,y:f.y+x*v+y*u||0};
      const at=ground.at(p);
      if(at.wet||at.bandId!==g.id)continue;
      const before=probes;
      const n=district(g,{...p,angle:f.angle+turn},g.type,needs[g.type]);
      if(probes>before)rotations++;
      needs[g.type]-=n;infill+=n;
     }
    }
   }
   neighbors();
   for(const {p} of sites){
    if(!needs.summit&&!needs.terrace||seen.length>=18||probes>=limit)break;
    if(seen.some(v=>dist(p,v)<46))continue;
    seen.push(p);
    const scan=nwMicroSurvey(world,q,p,'after','estate',survey);
    const options=[];
    for(const g of scan.sites)if(g.height>0&&needs[g.type])for(const f of g.fits){
     const near=Math.min(...landings.map(t=>dist(f,t)),...valley.map(t=>dist(f,t)));
     options.push({g,f,rank:near+g.height*3-Math.min(f.clearance,24)*2});
    }
    if(!options.length)unsupported++;
    options.sort((a,b)=>a.rank-b.rank);
    for(const {g,f} of options){
     if(!needs[g.type]||probes>=limit)continue;
     for(const angle of [f.angle,f.angle+Math.PI,f.angle+Math.PI/2]){
      if((rejected.get(g.id)??0)>=6||probes>=limit)break;
      const prior=probes;
      const placed=district(g,{...f,angle},g.type,needs[g.type]);
      if(probes>prior&&angle!==f.angle)rotations++;
      if(placed){needs[g.type]-=placed;rejected.set(g.id,0);neighbors();break}
      if(probes>prior)rejected.set(g.id,(rejected.get(g.id)??0)+1);
     }
    }
   }
   search={infill,windows:seen.length,unsupported,rotations,tries:probes-start,
    limited:!!(needs.summit||needs.terrace)&&(seen.length>=18||probes>=limit||[...rejected.values()].some(n=>n>=6))};
   if(q.mountainLinks&&(needs.summit||needs.terrace)){
    regional=true;
    const remaining=needs.summit+needs.terrace,prior=probes;
    limit=probes+26;
    // Give the original candidate sites first
    // refusal. Reuse the original orientation and lot envelope.
    for(const list of [pending,deferred.slice()])for(const {g,f} of list){
     if(probes>=prior+6||!needs.summit&&!needs.terrace)break;
     if(needs[g.type])needs[g.type]-=district(g,f,g.type,needs[g.type]);
    }
    const retried=remaining-needs.summit-needs.terrace;
    // Try a complete street across the middle of each usable shelf,
    // then fill parallel streets outwards from a proven approach.
    const centers=[];
    for(const e of bands){
     const height=level.get(e.id),type=high.has(e.id)?'terrace':'summit';
     if(!needs[type]||height<=0)continue;
     const ring=e.geometry.polygons[0].outer;
     const x=ring.reduce((n,v)=>n+v.x,0)/ring.length,y=ring.reduce((n,v)=>n+v.y,0)/ring.length;
     const near=Math.min(...valley.map(v=>dist(v,{x,y})));
     if(near>600)continue;
     const known=districts.some(d=>d.support===e.id);
     centers.push({g:{id:e.id,height,type,coarse:false},x,y,rank:known?-1:near+height*6});
    }
    centers.sort((a,b)=>a.rank-b.rank);
    for(const {g,x,y} of centers){
     if(probes>=limit||!needs.summit&&!needs.terrace)break;
     if(!needs[g.type])continue;
     const begin=probes;
     for(const shift of [0,-22,22,-36,36]){
      if(probes>=limit||!needs[g.type])break;
      if(probes>=begin+2&&!districts.some(d=>d.support===g.id))break;
      for(const angle of [0,Math.PI/2,Math.PI/4,-Math.PI/4]){
       const p={x:x-shift*Math.sin(angle),y:y+shift*Math.cos(angle)};
       if(ground.at(p).bandId!==g.id)continue;
       const prev=probes;
       const n=district(g,{...p,angle},g.type,needs[g.type]);
       needs[g.type]-=n;
       if(probes>prev)break;
      }
     }
    }
    // A broad terrace can pass close to town while its centroid is far
    // outside the allowed reach. Sample parallel to the outer rim on
    // the occupied (left) side, 13 m in for the 12 m starter lane.
    // Use only remaining route trials and the normal full district checks.
    if(reserve.connectedOnly&&reserve.withinReach&&needs.terrace&&probes<limit&&q.search?.rims){
     let samples=2048;
     const strips=[];
     surveyRims:for(const e of bands){
      if(!high.has(e.id))continue;
      const ring=e.geometry.polygons[0].outer;
      for(const [i,a] of ring.entries()){
       const b=ring[(i+1)%ring.length],dx=b.x-a.x,dy=b.y-a.y;
       const length=Math.hypot(dx,dy),steps=Math.ceil(length/24);
       for(let j=0;j<steps;j++){
        if(!samples--)break surveyRims;
        const t=(j+.5)/steps;
        const f={x:a.x+t*dx-13*dy/length||0,y:a.y+t*dy+13*dx/length||0};
        if(!reserve.withinReach(f,[f]))continue;
        const at=ground.at(f);
        if(at.wet||at.bandId!==e.id||at.heightMm<=0)continue;
        const g={id:e.id,height:at.heightMm/1000,type:'terrace',coarse:false};
        f.angle=Math.atan2(dy,dx);
        strips.push({g,f,rank:close(f,valley)+g.height*3});
       }
      }
     }
     strips.sort((a,b)=>a.rank-b.rank);
     for(const {g,f} of strips){
      if(!needs.terrace||probes>=limit)break;
      const n=district(g,f,'terrace',needs.terrace);
      needs.terrace-=n;
      if(n){reserve.usedRim=true;neighbors();}
     }
    }
    search.retriedHomes=retried;
    search.links=remaining-needs.terrace-needs.summit;
    search.linkTrials=probes-prior;
    search.limited=!!(needs.summit||needs.terrace);
   }
   for(const {g,f} of pending)if(needs[g.type])needs[g.type]-=district(g,f,g.type,needs[g.type],true);
  }
  // If the search exhausted its windows, allow previously rejected
  // approaches to host local-only lots after rechecking all reservations.
  for(const {g,f} of deferred)if(needs[g.type])needs[g.type]-=district(g,f,g.type,needs[g.type],true);
  const legs=paths.flatMap(p=>p.legs);
  const routes={paths,attempts,connected:districts.filter(d=>d.connected).length,homes:districts.reduce((n,d)=>n+(d.connected?d.homes:0),0),
   passes:legs.filter(e=>e.pass).length,ramps:legs.filter(e=>e.grade).length,grade:Math.max(0,...legs.map(e=>e.grade)),
   switchbacks:legs.filter(e=>e.switchback).length,bridges:legs.filter(e=>e.bridge).length};
  Object.assign(reserve,{corridors,populate(){for(const fn of build)fn()}});
  return {districts,unmet:needs,scans:scanned.length,routes,...(search?{search}:{}),reservations:{skipped,probes,limit,blocked:0,
   metres:legs.reduce((sum,l)=>sum+l.length,0),records:world.entities.length-reserve.base}};
 }
 return {districts,unmet:needs,scans:scanned.length};
}

// Reuse the terrace parcel, entrance and binding contract for surveyed streets.
export function nwStreetHome(world,lot,owner,style){
 placeHome(world,lot,owner,style);
}
