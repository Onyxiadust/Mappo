// terrace homes · world-relationships.js
import {
  continuousRoadBand,
} from "./terrain-occupancy.js";
import {
  nwClassifyOccupiedArea, nwCreateStructureMeter, nwGeoBox, nwGeoBoxesMeet, nwGeoFail, nwGeoPolyBox,
  nwGeoSegmentsNear, nwGeometryPathHitsPolygons, nwGeometryPointLocation, nwGeometryWorldPolygons,
  nwCheckSettlementChange, nwRoadLocateStation, nwWorldWing,
} from "mappo:native";

export function terraceGuard(rows,m,pad=.5,generated=false){
 const rims=[];
 for(const e of rows)if(e.kind==='terrainBand'&&(generated||e.payload.deltaMm>0||!continuousRoadBand(e))){
  const ring=e.geometry.polygons[0].outer;
  const edges=ring.map((p,i)=>{
   const q=ring[(i+1)%ring.length];
   return {box:nwGeoBox([p,q],m),points:[p,q]};
  });
  // Keep contiguous edge runs in ring order. Their union bounds
  // include both endpoints of every edge, including the closing edge.
  if(generated&&edges.length>=16)for(let i=0;i<edges.length;i+=8){
   const end=Math.min(i+8,edges.length),bounds={...edges[i].box};
   for(let j=i+1;j<end;j++){
    const q=edges[j].box;
    bounds.minX=Math.min(bounds.minX,q.minX);bounds.maxX=Math.max(bounds.maxX,q.maxX);
    bounds.minY=Math.min(bounds.minY,q.minY);bounds.maxY=Math.max(bounds.maxY,q.maxY);
   }
   edges[i].run={bounds,end};
  }
  rims.push({id:e.id,edges,box:nwGeoBox(ring,m)});
 }
 // A skipped edge costs one debit. Near exhaustion visit each edge
 // individually so the exact failure boundary stays the same.
 function skip(run,i,box,pad,m){
  if(nwGeoBoxesMeet(box,run.bounds,pad)||run.end-i>m.snapshot().remaining)return false;
  m.spend(run.end-i);
  return true;
 }
 const guard=(e,only=null,meter=m,repeated=null,capture=null)=>{
  const m=meter;
  if(!rims.length)return null;
  let ps;
  if(repeated&&repeated.work<=m.snapshot().remaining){
   m.spend(repeated.work);
   ps=repeated.ps;
  }else{
   const start=capture&&m.snapshot().spent;
   ps=nwGeometryWorldPolygons(e,m);
   if(capture){capture.ps=ps;capture.work=m.snapshot().spent-start;}
  }
  const box=nwGeoPolyBox(ps,m);
  for(const r of rims){
   m.spend();
   if(only&&!only.has(r.id)||!nwGeoBoxesMeet(box,r.box,pad))continue;
   for(let i=0;i<r.edges.length;i++){
    const edge=r.edges[i];
    if(edge.run&&skip(edge.run,i,box,pad,m)){i=edge.run.end-1;continue;}
    m.spend();
    if(nwGeoBoxesMeet(box,edge.box,pad)&&nwGeometryPathHitsPolygons(edge.points,pad,ps,m))return r.id;
   }
  }
  return null;
 };

 if(generated)guard.drive=(points,width=1,meter=m)=>{
  const m=meter;
  if(!rims.length)return false;
  const radius=width/2+.15,box=nwGeoBox(points,m);
  for(const rim of rims){
   m.spend();
   if(!nwGeoBoxesMeet(box,rim.box,radius))continue;
   for(let j=0;j<rim.edges.length;j++){
    const edge=rim.edges[j];
    if(edge.run&&skip(edge.run,j,box,radius,m)){j=edge.run.end-1;continue;}
    m.spend();
    if(!nwGeoBoxesMeet(box,edge.box,radius))continue;
    for(let i=1;i<points.length;i++){
     if(nwGeoSegmentsNear(points[i-1],points[i],edge.points[0],edge.points[1],radius,m))return true;
    }
   }
  }
  return false;
 };
 return guard;
}

export function generatedTerraces(rows){
 return terraceGuard(rows,nwCreateStructureMeter(),3.03,true);
}

export function checkGeneratedHomes(world){
 const guard=generatedTerraces(world.entities);
 for(const e of world.entities){
  if(e.kind==='building'&&guard(e)||e.kind==='accessPath'&&guard.drive(e.geometry.points,e.payload.width))
   nwGeoFail('A house or its path is too close to a cliff.','GEOMETRIC_CONFLICT',{affectedRecordIds:[e.id]});
 }
}

export function terraceRule(before,after){
 const old=new Map(before?.entities.map(e=>[e.id,e]));
 const changed=new Set(),homes=[],bands=[];
 for(const e of after.entities){
  if(e.kind==='building')homes.push(e);
  if(e.kind!=='terrainBand')continue;
  bands.push(e);
  const was=old.get(e.id);
  // A previously walkable depression can regain a cliff with no ring edit.
  if(!was||was.payload.deltaMm<=0&&(e.payload.deltaMm>0||continuousRoadBand(was)&&!continuousRoadBand(e))||
    was.geometry!==e.geometry&&JSON.stringify(was.geometry)!==JSON.stringify(e.geometry))changed.add(e.id);
 }
 if(!bands.length||!homes.length)return;
 let guard;
 for(const e of homes){
  const was=old.get(e.id);
  const same=was&&(was.geometry===e.geometry||JSON.stringify(was.geometry)===JSON.stringify(e.geometry));
  if(same&&!changed.size)continue;
  guard??=terraceGuard(bands,nwCreateStructureMeter());
  const rim=guard(e,same?changed:null);
  if(rim)nwGeoFail('Building too close to a terrace edge.','GEOMETRIC_CONFLICT',{affectedRecordIds:[e.id,rim]});
 }
}

export function balancedHome(outline){
 const {outer,holes=[]}=outline;
 const span=k=>Math.max(...outer.map(p=>p[k]))-Math.min(...outer.map(p=>p[k]));
 const a=span('x'),b=span('y'),short=Math.min(a,b),long=Math.max(a,b);
 if(short<3.5-1e-8||long>2.5*short+1e-8)return false;
 // A narrow extension can hide inside a well-proportioned bounding box.
 // Only test outward tips flanked by long walls, leaving recesses alone.
 const n=outer.length;
 const turn=(a,b,c)=>(b.x-a.x)*(c.y-b.y)-(b.y-a.y)*(c.x-b.x);
 for(let i=0;i<n;i++){
  const p=outer[(i+n-1)%n],a=outer[i],b=outer[(i+1)%n],q=outer[(i+2)%n];
  const width=Math.hypot(b.x-a.x,b.y-a.y);
  if(width>=2.5||width<1e-8)continue;
  if(Math.min(turn(p,a,b),turn(a,b,q))>width*Math.max(2.5,1.5*width))return false;
 }
 const area=r=>Math.abs(r.reduce((s,p,i)=>{const q=r[(i+1)%r.length];return s+p.x*q.y-p.y*q.x},0))/2;
 return area(outer)-holes.reduce((s,r)=>s+area(r),0)>=16-1e-8;
}

export function cottageForm(width,depth,height,corner=0){
 const w=width/2,points=[[-w,0],[w,0]];
 if(corner>0)points.push([w,depth-1.3],[w-1.4,depth-1.3],[w-1.4,depth]);
 else points.push([w,depth]);
 if(corner<0)points.push([1.4-w,depth],[1.4-w,depth-1.3],[-w,depth-1.3]);
 else points.push([-w,depth]);
 return {height,outer:points.map(([x,y])=>({x,y}))};
}

export function recoverLedge(s,shape,fits,run,rims,m){
 if(!s.owner||!s.plot||!rims.length)return null;
 const pose=s.transform;
 let nearest=Infinity,angle=0;
 for(const ring of rims)for(const [i,a] of ring.entries()){
  const b=ring[(i+1)%ring.length],dx=b.x-a.x,dy=b.y-a.y;
  const t=Math.max(0,Math.min(1,((pose.x-a.x)*dx+(pose.y-a.y)*dy)/(dx*dx+dy*dy)));
  const dist=Math.hypot(a.x+t*dx-pose.x,a.y+t*dy-pose.y);
  if(dist>=nearest)continue;
  nearest=dist;
  const v=Math.atan2(dy,dx)-pose.rotation;
  angle=v-Math.round(v/(Math.PI/2))*Math.PI/2;
 }
 const turns=Math.abs(angle)>.04?[angle,0]:[0];
 const forms=[[4.6,4.6,1],[4.6,4.6,-1],[4,4],[3.6,4.5],[4.5,3.6]]
  .map(([w,d,corner])=>cottageForm(w,d,shape.height,corner));
 for(const dx of [0,.6,-.6,1.25,-1.25,2,-2,3,-3,4,-4]){
  const station={...s.station,distance:s.station.distance+dx};
  const at=nwRoadLocateStation(s.road.points,station.distance,station.side,s.road.width,1e-6,m);
  if(typeof at==='string'||at.segment!==s.segment-1)continue;
  const foot={x:at.point.x||0,y:at.point.y||0,z:0};
  for(const offset of [run,1.45,2.5,3.5,5,6.5,8.5,10.5,12.5]){
   const center={x:foot.x+at.normal.x*offset,y:foot.y+at.normal.y*offset};
   if(nwGeometryPointLocation(center,s.plot,m)!=='inside')continue;
   for(const turn of turns){
    const raw=pose.rotation+turn,rotation=Math.atan2(Math.sin(raw),Math.cos(raw))||0;
    const bend=turn?{x:foot.x+at.normal.x*(offset-1),y:foot.y+at.normal.y*(offset-1),z:0}:null;
    if(bend&&offset<1.8)continue;
    const t={...pose,rotation,x:(bend?bend.x-Math.sin(rotation):center.x)||0,y:(bend?bend.y+Math.cos(rotation):center.y)||0};
    for(const alt of forms)if(fits(alt,t,true,foot,bend))return {shape:alt,pose:t,station,foot,bend};
   }
  }
 }
 return null;
}

export function terraceFit(s,shape,guard,m,rims){
 const pose=s.transform;
 // Survey each station once for this road, doorway and parcel. Reuse
 // the exact same drive across alternate cottage widths, replaying the
 // work charge. A failing budget always takes the original path.
 const stations=new Map();
 const capture={};
 let lastPose,blocked;
 function fits(outline,t,inside,foot=null,bend=null,drive=null){
  const door={x:t.x,y:t.y,z:t.z};
  if(t!==lastPose){
   lastPose=t;
   if(drive&&drive.cost&&m.snapshot().remaining>=drive.cost){
    m.spend(drive.cost);blocked=drive.blocked;
   }else{
    const start=drive&&m.snapshot().spent;
    blocked=guard.drive(foot?(bend?[door,bend,foot]:[door,foot]):s.path,1,m);
    if(drive){drive.blocked=blocked;drive.cost=m.snapshot().spent-start;}
   }
  }
  if(blocked)return false;
  const e={kind:'building',geometry:{kind:'localArea',transform:t,polygons:[{outer:outline.outer,holes:outline.holes??[]}]}};
  capture.ps=null;
  if(guard(e,null,m,null,inside?capture:null))return false;
  if(inside){
   let ps;
   if(capture.ps&&capture.work<=m.snapshot().remaining){
    m.spend(capture.work);
    ps=capture.ps;
   }else ps=nwGeometryWorldPolygons(e,m);
   if(nwClassifyOccupiedArea(ps,s.plot,m)!=='contained')return false;
  }
  return !(outline.wings??[]).some(w=>guard(nwWorldWing(w,'trial',t,false),null,m));
 }
 const original=balancedHome(shape);
 if(original&&fits(shape,pose,false))return {shape,pose};
 if(!s.plot)return null;
 const width=Math.max(...shape.outer.map(p=>p.x))-Math.min(...shape.outer.map(p=>p.x));
 const deep=Math.max(...shape.outer.map(p=>p.y));
 const run=Math.hypot(pose.x-s.path[1].x,pose.y-s.path[1].y);
 // Retain as much usable floor area as the frontage allows. Try a
 // shorter rear wall or a wider front before moving down the street.
 const candidates=[];
 for(const k of [1,.8,.6]){
  const w=Math.max(3.6,Math.min(8,width*k)),d=Math.max(3.6,Math.min(9,deep*k));
  const a=Math.min(w,2.2*d),b=Math.min(d,2.2*w);
  const alt=cottageForm(a,b,shape.height);
  if(balancedHome(alt))candidates.push(alt);
 }
 candidates.push(cottageForm(4.5,5,shape.height),cottageForm(4,4,shape.height));
 for(const [index,alt] of candidates.entries()){
  for(const dx of [0,1,-1,2,-2,3,-3]){
   if(dx&&!s.owner)break;
   let row=stations.get(dx);
   if(row&&row.work&&m.snapshot().remaining>=row.work)m.spend(row.work);
   else{
    const station={...s.station,distance:s.station.distance+dx},start=m.snapshot().spent;
    const at=nwRoadLocateStation(s.road.points,station.distance,station.side,s.road.width,1e-6,m);
    row={station,at,work:m.snapshot().spent-start,drives:new Map()};
    stations.set(dx,row);
   }
   const {station,at}=row;
   if(typeof at==='string'||at.segment!==s.segment-1)continue;
   const foot={x:at.point.x||0,y:at.point.y||0,z:0};
   for(const delta of [0,-.5,.5,1,2,3,4,6,8]){
    if(run+delta<1)continue;
    const t={...pose,x:foot.x+at.normal.x*(run+delta)||0,y:foot.y+at.normal.y*(run+delta)||0};
    if(!row.drives.has(delta))row.drives.set(delta,{});
    const drive=row.drives.get(delta);
    if(index===0&&original&&!shape.wings?.length&&fits(shape,t,true,foot,null,drive))return {shape,pose:t,station,foot};
    if(fits(alt,t,true,foot,null,drive))return {shape:alt,pose:t,station,foot};
   }
  }
 }
 return recoverLedge(s,shape,fits,run,rims,m);
}

export function nwKeepSettlementHomes(before,after,effects,m){
 terraceRule(before,after);
 nwCheckSettlementChange(before,after,effects,m);
}
