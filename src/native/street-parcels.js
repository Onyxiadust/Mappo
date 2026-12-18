// Frontage on the straight local segments added by nwLocalStreets.
// Their districts are convex cells contained in dry, level reserves.
import {nwDiversityWord} from './engine/town-generator.js';
import {nwGeometrySegmentsNear,nwGeometryPointLocation,nwGeometryPathHitsPolygons,nwGeometryPolygonsContact} from './engine/world-geometry.js';
import {nwCreateStructureMeter,NW_LIMITS} from './engine/world-structure.js';
import {nwDiagnosticCodeIs,nwIsCandidateRefusal} from './engine/world-diagnostic.js';
import {nwStartGeneration} from './generation-foundation.js';

function nwFrontageBox(points,r=0){
 const x=points.map(q=>q.x),y=points.map(q=>q.y);
 return {left:Math.min(...x)-r,right:Math.max(...x)+r,bottom:Math.min(...y)-r,top:Math.max(...y)+r};
}
function nwFrontageNear(a,b){
 return a.left<=b.right&&a.right>=b.left&&a.bottom<=b.top&&a.top>=b.bottom;
}
function nwStreetLots(network,p){
 // Archive order is lexical. Recover the allocation order used by the
 // street builder before walking the counts for each settlement.
 const serial=e=>Number(e.id.split(':').at(-1));
 const allocated=(a,b)=>serial(a)-serial(b);
 const roads=[...network.plan.roads].sort(allocated),local=network.summary.local;
 const routes=[...roads,...network.plan.paths.filter(e=>e.kind==='bridgeSpan')].map(r=>({
  ...nwFrontageBox(r.points,r.width/2),points:r.points,radius:r.width/2
 }));
 const wards=network.plan.areas.filter(e=>e.kind==='region').sort(allocated);
 const groups=[];
 let ri=roads.length-local.streets,wi=0;
 for(const row of local.rows){
  const districts=wards.slice(wi,wi+row.districts),lots=[];
  wi+=row.districts;
  groups.push(lots);
  const c=network.summary.regionPlan.centers[row.center-1];
  const nearby=routes.filter(r=>nwFrontageNear(r,nwFrontageBox([c],c.width/2)));
  for(let j=0;j<row.roads;j++){
   const road=roads[ri++],[a,b]=road.points;
   const dx=b.x-a.x,dy=b.y-a.y,len=Math.sqrt(dx*dx+dy*dy),ux=dx/len,uy=dy/len;
   const verge=road.width/2+.65,usable=len-2*verge;
   if(usable<=0)continue;
   const round=x=>Math.round(x*1000)/1000||0;
   for(const side of [1,-1]){
    const key=row.center+':'+j+':'+side;
    const draw=k=>nwDiversityWord(p.regionPlan.parcelSeed,'parcels',key,k)/4294967296;
    const count=Math.max(1,Math.round(usable/(9+draw('pitch')*6)));
    const step=usable/count;
    const at=(s,t)=>({x:round(a.x+ux*s-uy*t*side),y:round(a.y+uy*s+ux*t*side)});
    let start=verge;
    for(let i=0;i<count;i++){
     const end=verge+step*(i+1+(i+1<count?(draw('split'+i)-.5)*.32:0));
     const mid=(start+end)/2,half=(end-start-.35)/2;
     start=end;
     const m=nwCreateStructureMeter(),front=at(mid,verge);
     const ward=districts.find(d=>nwGeometryPointLocation(front,d.polygons,m)==='inside');
     if(!ward)continue;
     // Reduce depth first, then frontage. Keep room for a small future
     // footprint and a clear approach across the narrow verge.
     const depth=10+draw('depth'+i)*10,taper=1-draw('rear'+i)*.22;
     search:for(let w=half;w>=2.5;w*=.8)for(let h=depth;h>=6;h*=.8){
      const outer=[at(mid-side*w,verge),at(mid+side*w,verge),
       at(mid+side*w*taper,verge+h),at(mid-side*w*taper,verge+h)];
      if(!outer.every(q=>nwGeometryPointLocation(q,ward.polygons,m)==='inside'))continue;
      const polygons=[{outer,holes:[]}],box=nwFrontageBox(outer);
      if(nearby.some(r=>nwFrontageNear(r,box)&&nwGeometryPathHitsPolygons(r.points,r.radius,polygons,m)))continue;
      const approach=[at(mid,road.width/2),front],entry=nwFrontageBox(approach,.5);
      if(nearby.some(r=>r.points!==road.points&&nwFrontageNear(r,entry)&&
       r.points.some((q,k)=>k&&nwGeometrySegmentsNear(approach[0],approach[1],r.points[k-1],q,r.radius+.5,m))))continue;
      if(lots.some(l=>nwFrontageNear(l,box)&&nwGeometryPolygonsContact(l.polygons,polygons,m)||
       nwFrontageNear(l,entry)&&nwGeometryPathHitsPolygons(approach,.5,l.polygons,m)||
       nwFrontageNear(l.entry,box)&&nwGeometryPathHitsPolygons(l.approach,.5,polygons,m)))continue;
      lots.push({...box,entry,approach,polygons,owner:ward.id,center:c.id,order:draw('order'+i)});
      break search;
     }
    }
   }
  }
  lots.sort((a,b)=>a.order-b.order);
 }
 // Spread available edit capacity across communities before adding infill.
 const ordered=[],rounds=[0];
 for(let i=0;groups.some(g=>i<g.length);i++){
  for(const group of groups)if(group[i])ordered.push(group[i]);
  rounds.push(ordered.length);
 }
 return {lots:ordered,rounds};
}

export function nwStreetParcels(network,p,cache){
 const source=JSON.parse(new TextDecoder().decode(network.bytes)),world=source.project.world;
 const layout=cache?.layout??nwStreetLots(network,p);
 if(cache)cache.layout=layout;
 const {lots,rounds}=layout,pipeline=nwStartGeneration('landscape',p);
 function build(n,eligible){
  const ns={...world.allocation.namespaces[0]},entities=world.entities.slice(),relations=world.relations.slice();
  const id=()=>'e:'+ns.namespace+':'+(++ns.highWater);
  const counts=network.summary.local.rows.map(()=>0);
  const density=p.regionPlan.density;
  const targets=eligible?.map((total,i)=>Math.round(total*(density[i+1]??density[0])/100));
  for(const lot of lots.slice(0,n)){
   // Reserve the same pair of IDs even when skipping a site. Changing
   // one settlement must not renumber the other settlements' records.
   const sourceId=id(),ownerId=id();
   if(targets&&counts[lot.center-1]>=targets[lot.center-1])continue;
   entities.push({id:sourceId,kind:'parcel',origin:'generated',geometry:{kind:'area',z:0,polygons:lot.polygons},payload:{role:'independent'}});
   relations.push({id:ownerId,kind:'admin-owner',sourceId,targetId:lot.owner,payload:{}});
   counts[lot.center-1]++;
  }
  const next={...world,entities,relations,allocation:{...world.allocation,namespaces:[ns]}};
  const parcels={count:entities.length-world.entities.length,available:lots.length,counts,...(eligible?{eligible}:{})};
  const result={...network,recipe:p,summary:{...network.summary,parcels}};
  if(!parcels.count)return result;
  const {bytes,planning,view}=pipeline.admit({...source,project:{...source.project,world:next}},host=>{
   const parcel=entities[world.entities.length],outer=parcel.geometry.polygons[0].outer;
   const x=outer.reduce((s,q)=>s+q.x,0)/4,y=outer.reduce((s,q)=>s+q.y,0)/4;
   host.previewLand({operation:'reshape',targetId:parcel.id,polygons:[{holes:[],outer:outer.map(q=>({x:q.x+.02*(x-q.x),y:q.y+.02*(y-q.y)}))}]});
   const road=world.entities.filter(e=>e.kind==='road').at(-1);
   host.previewRoad({operation:'road-width',targetId:road.id,width:road.payload.width*.95});
  });
  return {...result,bytes,planning,plan:view.plan};
 }
 // Search complete rounds first, so capacity is distributed evenly.
 // If even a single round cannot fit, retain as many sites as possible.
 const capacity=Math.min(NW_LIMITS.entities-world.entities.length,NW_LIMITS.relations-world.relations.length);
 function fit(sizes){
  let lo=0,hi=sizes.length-1,best=null;
  for(let i=hi;lo<hi;i=Math.ceil((lo+hi)/2)){
   try{best=build(sizes[i]);lo=i;}
   catch(e){if(!nwDiagnosticCodeIs(e,'RESOURCE_EXHAUSTED')&&!nwIsCandidateRefusal(e))throw e;hi=i-1;}
  }
  return best;
 }
 const first=Math.min(capacity,rounds[1]??0);
 // Determine capacity before applying density so unused frontage never
 // spills into another settlement. Reuse it while dragging the slider.
 const full=cache?.full??fit(rounds.filter(n=>n<=capacity))??fit(Array.from({length:first+1},(_,i)=>i))??build(0);
 if(cache)cache.full=full;
 const {count,counts}=full.summary.parcels;
 return p.regionPlan.density?build(count,counts):{...full,recipe:p};
}
