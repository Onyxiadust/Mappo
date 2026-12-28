// street parcels · street-parcels.js
import {
  guard, nwAutomaticTown, nwCreateStructureMeter, nwDiversityWord, nwFrontageBox, nwFrontageNear, nwGeoRoadHitsPolygon,
  nwGeometryPathHitsPolygons, nwGeometryPointLocation, nwGeometryPolygonsContact, nwGeometrySegmentsNear,
  nwSegmentRelation,
} from "mappo:native";

export function nwStreetLots(network,p,world,scale,layouts){
 const slopes=world.entities.filter(e=>e.kind==='terrainBand'&&e.payload.deltaMm>0).map(e=>e.geometry.polygons[0].outer);
 function onHill(a,b){
  const m=nwCreateStructureMeter();
  return slopes.some(outer=>nwGeoRoadHitsPolygon({points:[a,b],radius:16},{outer,holes:[]},m));
 }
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
 const automatic=nwAutomaticTown(p.regionPlan.town);
 // Existing properties are checked via the local shortlist below.
 const terrain=automatic&&!network.refill?guard({paths:[],areas:network.plan.areas.filter(a=>
  a.kind==='terrainBand'||a.kind==='waterBody')},p):null;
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
  const compact=c.compact||automatic;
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
    if(hi-lo>=(compact?4:5))spans.push({road,a,k,ux,uy,verge,lo,hi,
     hill:onHill({x:a.x+lo*ux,y:a.y+lo*uy},{x:a.x+hi*ux,y:a.y+hi*uy})});
   }
  }
  const refill=network.refill;
  // Cache just this reserve's frontage. Routes include access paths and
  // bridge decks. Building polygons matter even when only a wing changed.
  const key=layouts&&!refill?JSON.stringify([c,p.regionPlan.parcelSeed,p.regionPlan.town==='auto',
   p.regionPlan.density?.[c.id]??p.regionPlan.density?.[0],compact,automatic,scale,districts,spans,nearby,taken,
   terrain&&network.plan.areas.filter(a=>a.kind==='terrainBand'||a.kind==='waterBody').map(a=>a.polygons)]):null;
  const prior=layouts?.get(c.id);
  if(key&&prior?.key===key){groups[groups.length-1]=prior.lots;continue;}
  // A refill tries many adjacent stations against the same growing row.
  // Keep one window in insertion order. Its padding affects reuse only.
  // Approaches still use the full list, as do later custom expansion sets.
  let windowBox,scanned=0;
  const close=[];
  function contacts(box,occupied){
   if(occupied!==lots||lots.length<32)return occupied;
   if(!windowBox||box.left<windowBox.left||box.right>windowBox.right||
      box.bottom<windowBox.bottom||box.top>windowBox.top){
    windowBox={left:box.left-24,right:box.right+24,bottom:box.bottom-24,top:box.top+24};
    scanned=close.length=0;
   }
   for(;scanned<lots.length;scanned++){
    const lot=lots[scanned];
    if(nwFrontageNear(lot,windowBox))close.push(lot);
   }
   return close;
  }
  const round=x=>Math.round(x*1000)/1000||0;
  for(const infill of (compact?[false,true,'ledge','cottage']:[false,true,'ledge']))for(const [j,{road,a,k:segment,ux,uy,verge,lo,hi,hill}] of spans.entries()){
   // Compact infill is useful on flat streets too. It runs after the
   // varied full-sized properties and the normal gap survey.
   if(infill==='ledge'&&!hill&&!automatic)continue;
   const usable=hi-lo-2*verge;
   for(const side of [1,-1]){
    const key=row.center+':'+j+':'+side;
    const draw=k=>nwDiversityWord(p.regionPlan.parcelSeed,'parcels',key,k)/4294967296;
    const at=(s,t)=>({x:round(a.x+ux*s-uy*t*side),y:round(a.y+uy*s+ux*t*side)});
    // Width and depth retries keep one road station. Cache just its
    // ward lookup, including misses. Replay the work for a successful
    // lookup on each new candidate's meter. Occupancy is always live.
    // Index previously accepted front edges on this exact side of the
    // same straight segment. All are at least 4 m wide and 3.25 m deep.
    // A 5 cm common interval still overlaps inside the lots after 1 mm
    // rounding and rear taper. Near misses use the full contact test.
    const fronts=[];
    let cursor=0;
    function occupiedFront(mid,w){
     for(;cursor<lots.length;cursor++){
      const l=lots[cursor];
      if(l.road!==road||l.segment!==segment||l.side!==side)continue;
      // Accepted lots on one side have disjoint front edges. Keep
      // their center stations ordered across infill passes.
      let i=fronts.length;
      while(i&&fronts[i-1].mid>l.mid)i--;
      fronts.splice(i,0,l);
     }
     let lo=0,hi=fronts.length;
     while(lo<hi){
      const i=(lo+hi)>>>1,l=fronts[i];
      if(Math.abs(l.mid-mid)<l.w+w-.05)return true;
      if(l.mid<mid)lo=i+1;else hi=i;
     }
     return false;
    }
    let station;
    function place(mid,w,h,taper,order,occupied=lots){
     if(occupied===lots&&infill&&occupiedFront(mid,w))return false;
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
     const candidates=contacts(box,occupied);
     for(let i=candidates.length-1;i>=0;i--){
      const lot=candidates[i];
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
     if(terrain?.unsafe(polygons))return false;
     return {...box,entry,approach,polygons,place,w,h,owner:ward.id,center:c.id,order,road,segment,side,mid};
    }
    if(infill==='ledge'){
     // Fill residual gaps only after the ordinary lots have first choice.
     for(let x=lo+2.1;x+2.1<hi;x+=.5){
      const order=draw('ledge'+x);
      const lot=place(x,2,5.5,1,order)||place(x,2,4.5,1,order);
      if(lot){lots.push(lot);x+=3.85;}
     }
     continue;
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
      const target=scale*(hill?7+draw('width'+x)*4:automatic?7.5+draw('width'+x)*5:9+draw('width'+x)*6),depth=10+draw('length'+x)*10;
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
    const count=Math.max(1,Math.round(usable/(scale*(hill?6.8+draw('pitch')*3.4:automatic?7.5+draw('pitch')*5:9+draw('pitch')*6))));
    const step=usable/count;
    let start=lo+verge;
    for(let i=0;i<count;i++){
     const end=lo+verge+step*(i+1+(i+1<count?(draw('split'+i)-.5)*(hill?.52:.32):0));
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
  // Sorting ends the append-only phase. Release the shortlist.
  windowBox=null;scanned=close.length=0;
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
