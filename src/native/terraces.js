import {nwEstateSite,nwEstateGround,nwGreatEstate} from './great-estates.js';
import {nwArchitectureSummary,nwArchitectHouse,nwRecordProperty} from './grand-architects.js';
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
