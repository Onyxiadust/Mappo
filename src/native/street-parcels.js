// Survey local streets first, then ordinary through roads inside the reserve.
// Their districts are cells contained in dry, level reserves.
import {nwWorldBuildings} from './world-buildings.js';
import {nwDiversityWord} from './engine/town-generator.js';
import {nwSegmentRelation,nwGeometrySegmentsNear,nwGeometryPointLocation,nwGeometryPathHitsPolygons,nwGeometryPolygonsContact} from './engine/world-geometry.js';
import {nwCreateStructureMeter,NW_LIMITS} from './engine/world-structure.js';
import {nwDiagnosticCodeIs,nwIsCandidateRefusal} from './engine/world-diagnostic.js';
import {nwAutomaticTown,nwStartGeneration} from './generation-foundation.js';

// One seeded order per settlement, independent of the requested percentage.
// Start near the middle, then favor sites far from the nearest occupied
// frontage. A small fixed bias breaks symmetry without using a square grid.
export function nwSpreadSites(sites,count,seed,ordered=false){
 // The density overlay needs all prefixes, including the last site.
 if(!ordered&&count>=sites.length)return sites;
 if(!count)return [];
 let x=0,y=0;
 for(const p of sites){x+=p.x;y+=p.y;}
 x/=sites.length;y/=sites.length;
 const rows=sites.map((p,i)=>({p,near:Infinity,bias:.8+.4*nwDiversityWord(seed,'parcels','spread',String(i))/4294967296}));
 const result=[];
 while(result.length<count){
  let best=-Infinity,pick;
  for(const r of rows){
   if(r.used)continue;
   const d=(r.p.x-x)**2+(r.p.y-y)**2;
   const score=result.length?Math.min(r.near,d)*r.bias:-d;
   if(result.length)r.near=Math.min(r.near,d);
   if(score>best){best=score;pick=r;}
  }
  pick.used=true;result.push(pick.p);x=pick.p.x;y=pick.p.y;
 }
 return result;
}

function nwFrontageBox(points,r=0){
 let left=Infinity,right=-Infinity,bottom=Infinity,top=-Infinity;
 for(const {x,y} of points){
  left=Math.min(left,x);right=Math.max(right,x);
  bottom=Math.min(bottom,y);top=Math.max(top,y);
 }
 return {left:left-r,right:right+r,bottom:bottom-r,top:top+r};
}
function nwFrontageNear(a,b){
 return a.left<=b.right&&a.right>=b.left&&a.bottom<=b.top&&a.top>=b.bottom;
}
function nwStreetLots(network,p,world,scale,layouts){
 const decks=new Set(world.entities.filter(e=>e.kind==='bridgeSpan').flatMap(e=>e.geometry.intervals.map(v=>v.carrierId)));
 // Archive order is lexical. Recover the allocation order used by the
 // street builder before walking the counts for each settlement.
 const serial=e=>Number(e.id.split(':').at(-1));
 const allocated=(a,b)=>serial(a)-serial(b);
 const roads=[...network.plan.roads].sort(allocated),local=network.summary.local;
 const routes=[...roads,...network.plan.paths.filter(e=>e.kind==='bridgeSpan'||e.kind==='accessPath')].map(r=>({
  ...nwFrontageBox(r.points,r.width/2),points:r.points,radius:r.width/2
 }));
 const through=roads.slice(0,roads.length-local.streets).filter(r=>!r.incline&&!decks.has(r.id));
 const owned=new Set(world.relations.filter(r=>r.kind==='admin-owner').map(r=>r.sourceId));
 const wards=network.refill?[network.refill.area]:network.plan.areas.filter(e=>e.kind==='region'&&owned.has(e.id)).filter(a=>!network.summary.towns?.wards.includes(a.id)).sort(allocated);
 const existing=network.plan.areas.filter(a=>a.kind==='building'||a.kind==='parcel').map(a=>({
  ...nwFrontageBox(a.polygons.flatMap(p=>p.outer)),polygons:a.polygons
 }));
 const groups=[];
 let ri=roads.length-local.streets,wi=0;
 for(const row of local.rows){
  const districts=wards.slice(wi,wi+row.districts),lots=[];
  wi+=row.districts;
  groups.push(lots);
  const c=network.summary.regionPlan.centers[row.center-1];
  const reserve=nwFrontageBox(c.outer);
  const taken=existing.filter(a=>nwFrontageNear(a,reserve));
  const nearby=routes.filter(r=>nwFrontageNear(r,reserve));
  const streets=roads.slice(ri,ri+row.roads);
  ri+=row.roads;
  if(!districts.length)continue;
  const wardsHere=districts.map(d=>{
   const ring=d.polygons[0].outer;
   const edges=ring.map((a,i)=>{
    const b=ring[(i+1)%ring.length];
    return {...nwFrontageBox([a,b]),a,b};
   });
   return {...nwFrontageBox(d.polygons.flatMap(p=>p.outer)),edges,ward:d};
  });
  const compact=c.compact||nwAutomaticTown(p.regionPlan.town);
  const spans=[];
  for(const road of [...streets,...through]){
   if(road.incline)continue; // A ramp connects streets but cannot serve driveways.
   for(let k=1;k<road.points.length;k++){
    const a=road.points[k-1],b=road.points[k];
    if(!nwFrontageNear(reserve,nwFrontageBox([a,b])))continue;
    const dx=b.x-a.x,dy=b.y-a.y,len=Math.sqrt(dx*dx+dy*dy);
    if(!len)continue;
    const ux=dx/len,uy=dy/len,verge=road.width/2+.65;
    // Clip the centerline against both axes before subdividing. A long
    // highway can serve multiple settlements, each with its own frontage.
    let lo=0,hi=len;
    for(const [origin,u,min,max] of [[a.x,ux,reserve.left,reserve.right],[a.y,uy,reserve.bottom,reserve.top]]){
     if(!u)continue;
     const t=(min-origin)/u,v=(max-origin)/u;
     lo=Math.max(lo,Math.min(t,v));hi=Math.min(hi,Math.max(t,v));
    }
    if(hi-lo>=(compact?4:5))spans.push({road,a,k,ux,uy,verge,lo,hi});
   }
  }
  const refill=network.refill;
  // Cache just this reserve's frontage. Routes include access paths and
  // bridge decks. Building polygons matter even when only a wing changed.
  const key=layouts&&!refill?JSON.stringify([c,p.regionPlan.parcelSeed,p.regionPlan.town==='auto',
   p.regionPlan.density?.[c.id]??p.regionPlan.density?.[0],compact,scale,districts,spans,nearby,taken]):null;
  const prior=layouts?.get(c.id);
  if(key&&prior?.key===key){groups[groups.length-1]=prior.lots;continue;}
  const round=x=>Math.round(x*1000)/1000||0;
  for(const infill of (compact?[false,true,'cottage']:[false,true]))for(const [j,{road,a,k:segment,ux,uy,verge,lo,hi}] of spans.entries()){
   const usable=hi-lo-2*verge;
   for(const side of [1,-1]){
    const key=row.center+':'+j+':'+side;
    const draw=k=>nwDiversityWord(p.regionPlan.parcelSeed,'parcels',key,k)/4294967296;
    const at=(s,t)=>({x:round(a.x+ux*s-uy*t*side),y:round(a.y+uy*s+ux*t*side)});
    // Width and depth retries keep one road station. Cache just its
    // ward lookup, including misses. Replay the work for a successful
    // lookup on each new candidate's meter. Occupancy is always live.
    let station;
    function place(mid,w,h,taper,order,occupied=lots){
     if(station?.mid===mid&&!station.district)return false;
     const m=nwCreateStructureMeter();
     if(station?.mid!==mid){
      const front=at(mid,verge);
      const district=wardsHere.find(d=>front.x>=d.left&&front.x<=d.right&&front.y>=d.bottom&&front.y<=d.top&&
       nwGeometryPointLocation(front,d.ward.polygons,m)==='inside');
      station={mid,front,district,work:district?m.snapshot().spent:0};
      if(!district)return false;
     }else m.spend(station.work);
     const {front,district}=station;
     const ward=district.ward;
     const outer=[at(mid-side*w,verge),at(mid+side*w,verge),
      at(mid+side*w*taper,verge+h),at(mid-side*w*taper,verge+h)];
     const box=nwFrontageBox(outer);
     if(refill?.edit?.zones&&!refill.edit.zones.some(b=>
      b.l<=box.right&&b.r>=box.left&&b.t>=box.bottom&&b.b<=box.top))return false;
     if(box.left<district.left||box.right>district.right||box.bottom<district.bottom||box.top>district.top)return false;
     // Reject crowded frontage before tracing the ward. Keep exact contact
     // tests even for very thin tapered lots and touching plot corners.
     const polygons=[{outer,holes:[]}];
     for(let i=occupied.length-1;i>=0;i--){
      const lot=occupied[i];
      if(nwFrontageNear(lot,box)&&nwGeometryPolygonsContact(lot.polygons,polygons,m))return false;
     }
     if(!outer.every(q=>nwGeometryPointLocation(q,ward.polygons,m)==='inside'))return false;
     // Four inside corners alone cannot exclude an inlet cutting a lot.
     for(const edge of district.edges){
      if(!nwFrontageNear(edge,box))continue;
      for(let k=0;k<4;k++)if(nwSegmentRelation(edge.a,edge.b,outer[k],outer[(k+1)%4],m)!=='disjoint')return false;
     }
     if(refill?.unsafe(polygons))return false;
     if(nearby.some(r=>nwFrontageNear(r,box)&&nwGeometryPathHitsPolygons(r.points,r.radius,polygons,m)))return false;
     const approach=[at(mid,road.width/2),front],entry=nwFrontageBox(approach,.5);
     if(nearby.some(r=>nwFrontageNear(r,entry)&&
      r.points.some((q,k)=>k&&(r.points!==road.points||k!==segment)&&nwGeometrySegmentsNear(approach[0],approach[1],r.points[k-1],q,r.radius+.5,m))))return false;
     if(taken.some(l=>nwFrontageNear(l,box)&&nwGeometryPolygonsContact(l.polygons,polygons,m)||
      nwFrontageNear(l,entry)&&nwGeometryPathHitsPolygons(approach,.5,l.polygons,m)))return false;
     if(occupied.some(l=>nwFrontageNear(l,entry)&&nwGeometryPathHitsPolygons(approach,.5,l.polygons,m)||
      nwFrontageNear(l.entry,box)&&nwGeometryPathHitsPolygons(l.approach,.5,polygons,m)))return false;
     return {...box,entry,approach,polygons,place,w,h,owner:ward.id,center:c.id,order,road,segment,side,mid};
    }
    if(infill==='cottage'){
     // Keep ordinary frontage first. A final 4 × 4.5 m parcel fits a
     // small dwelling with a real road station and its own access path.
     for(let x=lo+2.05;!lots.length&&x+2<hi;x+=.25){
      const lot=place(x,2,4.5,1,draw('cottage'));
      if(lot)lots.push(lot);
     }
     // At a highway edge a full cottage garden can exceed the
     // remaining depth. Keep the same access and a shorter rear yard.
     if(c.compact&&nwAutomaticTown(p.regionPlan.town)){
      for(let x=lo+2.05;!lots.length&&x+2<hi;x+=.25){
       const lot=place(x,2,3.25,1,draw('short-yard'));
       if(lot)lots.push(lot);
      }
     }
     continue;
    }
    if(infill){
     // Slide a minimum 5 by 6 m footprint along gaps, including the
     // unused ends of short streets. Expand it only where clearance holds.
     for(let x=lo+.05;x+5<hi;x+=1){
      let lot=place(x+2.5,2.5,6,1,undefined);
      if(!lot)continue;
      const order=draw('gap'+x);lot.order=order;
      let width=5;
      const target=scale*(9+draw('width'+x)*6),depth=10+draw('length'+x)*10;
      while(width+1<=target&&x+width+1<hi){
       const half=(width+1)/2,next=place(x+half,half,6,1,order);
       if(!next)break;
       lot=next;width++;
      }
      for(let h=7;h<=depth;h++){
       const next=place(x+width/2,width/2,h,1,order);
       if(!next)break;
       lot=next;
      }
      lots.push(lot);x+=width+.35-1;
     }
     continue;
    }
    if(usable<=0)continue;
    const count=Math.max(1,Math.round(usable/(scale*(9+draw('pitch')*6))));
    const step=usable/count;
    let start=lo+verge;
    for(let i=0;i<count;i++){
     const end=lo+verge+step*(i+1+(i+1<count?(draw('split'+i)-.5)*.32:0));
     const mid=(start+end)/2,half=(end-start-.35)/2;
     start=end;
     const depth=10+draw('depth'+i)*10,taper=1-draw('rear'+i)*.22,order=draw('order'+i);
     search:for(let w=half;w>=2.5;w*=.8)for(let h=depth;h>=6;h*=.8){
      const lot=place(mid,w,h,taper,order);
      if(lot){lots.push(lot);break search;}
     }
    }
   }
  }
  if(c.identity){
   const distance=l=>Math.hypot(l.approach[1].x-c.x,l.approach[1].y-c.y)+l.order*c.width*.2;
   lots.sort((a,b)=>distance(a)-distance(b));
  }else lots.sort((a,b)=>a.order-b.order);
  if(key&&key.length<=131072)layouts.set(c.id,{key,lots});
 }
 // Spread available edit capacity across communities before adding infill.
 const ordered=[],rounds=[0];
 for(let i=0;groups.some(g=>i<g.length);i++){
  for(const group of groups)if(group[i])ordered.push(group[i]);
  rounds.push(ordered.length);
 }
 return {lots:ordered,rounds};
}

export function nwStreetParcels(network,p,cache,scale=1,layouts=null){
 const source=JSON.parse(new TextDecoder().decode(network.bytes)),world=source.project.world;
 const layout=cache?.layout??nwStreetLots(network,p,world,scale,layouts);
 if(cache)cache.layout=layout;
 const {lots,rounds}=layout,pipeline=nwStartGeneration('landscape',p);
 function build(n,eligible,selected,admitted){
  const density=p.regionPlan.density;
  const targets=eligible?.map((total,i)=>{
   const limit=network.refill?.settings?.limit||total;
   const chosen=Math.min(limit,Math.round(total*(density[i+1]??density[0])/100));
   if(chosen||!total||(p.stage??p.formatVersion)<24)return chosen;
   // A successful Town core can already supply the founding household.
   return !network.refill&&network.summary.towns?.cores.some(c=>c.center===i+1&&c.homes)?0:1;
  });
  // Rounded density may retain every eligible lot. The full prefix
  // already passed both editor probes. Preserve the density metadata
  // and expansion behavior without constructing that prefix twice.
  if(admitted&&targets.every((total,i)=>total===eligible[i])){
   if(selected)for(let i=0;i<n;i++)selected.push({lot:lots[i],index:i+1});
   const parcels={...admitted.summary.parcels,counts:eligible.slice(),eligible:eligible.slice()};
   return {...admitted,bytes:admitted.bytes.slice(),recipe:p,summary:{...admitted.summary,parcels}};
  }
  const ns={...world.allocation.namespaces[0]},entities=world.entities.slice(),relations=world.relations.slice();
  const id=()=>'e:'+ns.namespace+':'+(++ns.highWater);
  const counts=network.summary.local.rows.map(()=>0);
  const skip=new Set();
  if(targets){
   const sites=counts.map(()=>[]);
   for(const lot of lots.slice(0,n))sites[lot.center-1].push({...lot.approach[1],lot});
   sites.forEach((group,i)=>{
    const keep=new Set(nwSpreadSites(group,targets[i],p.regionPlan.parcelSeed));
    for(const site of group)if(!keep.has(site))skip.add(site.lot);
   });
  }
  for(const lot of lots.slice(0,n)){
   // Reserve the same pair of IDs even when skipping a site. Changing
   // one settlement must not renumber the other settlements' records.
   const sourceId=id(),ownerId=id();
   if(skip.has(lot))continue;
   if(selected)selected.push({lot,index:(ns.highWater-world.allocation.namespaces[0].highWater)/2});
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
   const probe=r=>host.previewRoad({operation:'road-width',targetId:r.id,width:r.payload.width*.95});
   try{probe(road);}
   catch(error){
    // Narrowing an unrelated junction can invalidate its shared
    // corridor. Verify an actual frontage road before dropping lots.
    if(!p.regionPlan.town||!nwDiagnosticCodeIs(error,'GEOMETRIC_CONFLICT'))throw error;
    const approach=world.entities.find(e=>e.id===lots[0].road.id);
    if(approach===road)throw error;
    probe(approach);
   }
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
 if((p.stage??p.formatVersion)<24)return p.regionPlan.density?build(count,counts,null,full):{...full,recipe:p};
 const selected=[];
 const all=!(network.refill?.settings?.limit&&network.refill.settings.limit<count)&&counts.every((n,i)=>(p.regionPlan.density[i+1]??p.regionPlan.density[0])===100);
 const city=all?{...full,recipe:p}:build(count,counts,selected,full);
 if(all)for(let i=0;i<count;i++)selected.push({lot:lots[i],index:i+1});
 // A density gap may supply a service yard. Recheck the combined
 // frontage, including the strip between lots, with the original survey.
 const neighbors=new Map();
 if(!all&&p.regionPlan.architecture){
  const spans=new Map(),taken=new Set(selected.map(r=>r.lot));
  for(const lot of lots.slice(0,count)){
   const key=[lot.owner,lot.road.id,lot.segment,lot.side].join('/');
   if(!spans.has(key))spans.set(key,[]);
   spans.get(key).push(lot);
  }
  for(const group of spans.values()){
   group.sort((a,b)=>a.mid-b.mid);
   group.forEach((lot,i)=>{
    if(taken.has(lot))neighbors.set(lot,[group[i-1],group[i+1]].filter(l=>l&&!taken.has(l)));
   });
  }
  const occupied=selected.map(r=>r.lot);
  for(const [i,r] of selected.entries())r.expand=accept=>{
   const a=r.lot;
   for(const b of neighbors.get(a)){
    if(taken.has(b))continue;
    const left=Math.min(a.mid-a.w,b.mid-b.w),right=Math.max(a.mid+a.w,b.mid+b.w);
    const wide=a.place((left+right)/2,(right-left)/2,Math.min(a.h,b.h),1,a.order,occupied.filter(l=>l!==a&&l.center===a.center));
    if(wide&&wide.owner===a.owner&&accept(wide)){
     taken.add(b);occupied[i]=wide;break;
    }
   }
  };
 }
 // At full density a rejected edit can leave an entire final round
 // vacant. Repartition the same frontage into wider properties once.
 // Only accept a fully occupied, independently admitted alternative.
 const replan=scale===1&&nwAutomaticTown(p.regionPlan.town)&&all?()=>{
  const next=nwStreetParcels(network,p,null,1.85);
  const {buildings:b,parcels:a}=next.summary;
  if(b.count-b.rural!==a.count||b.count!==b.available||a.count!==a.available||
     counts.some((n,i)=>n&&!b.counts[i]))return null;
  a.replannedFrom=count;
  return next;
 }:null;
 return nwWorldBuildings(city,p,selected,count,replan);
}
