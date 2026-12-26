import test from 'node:test';
import assert from 'node:assert/strict';
import {nwCreateStructureMeter} from '../src/native/engine/world-structure.js';
import {nwCreateEditorHost as nwMountainHost} from '../src/native/engine/preview-host.js';
import {nwPlanningGround,nwPlanCapacity,nwReserveProperties,nwPlanningBlocks} from '../src/native/planning-ground.js';

test('First Settlers | elevated homes keep local access and dry support under replay',async()=>{
 const {nwTownStage:nwStudioTown,nwStudioDefaults,nwSettlerDefaults}=await import('../src/native/preview-generation.js');
 const {nwGeometryWorldPolygons}=await import('../src/native/engine/world-geometry.js');
 const {nwCreateStructureMeter}=await import('../src/native/engine/world-structure.js');
 const p={...nwStudioDefaults(),formatVersion:27,townVersion:1,landscape:nwSettlerDefaults()};
 function run(){
  const a=nwStudioTown(p),h=nwMountainHost();h.open(a.bytes);
  const w=h.view().document.project.world,g=nwPlanningGround(w);
  assert.deepEqual(a.settlers.placed,{valley:50,terrace:15,summit:7});
  assert.equal(w.relations.filter(e=>e.kind==='access-binding').length,72);
  const raised=w.entities.filter(e=>e.kind==='building').filter(({geometry:{transform:{x,y}}})=>g.at({x,y}).heightMm>0);
  assert.equal(raised.length,22);
  for(const e of raised){
   const {x,y}=e.geometry.transform,t=g.at({x,y});
   for(const point of nwGeometryWorldPolygons(e,nwCreateStructureMeter())[0].outer){
    const r=g.at(point);assert(!r.wet&&r.bandId===t.bandId);
   }
  }
  for(const d of a.settlers.districts){
   assert.equal(g.at(d.center).heightMm,d.height*1000);
   assert(w.relations.some(r=>r.kind==='admin-owner'&&r.sourceId===d.region));
  }
  return raised.map(e=>e.geometry);
 }
 assert.deepEqual(run(),run());
});

test('First Settlers | validate shares and account for the valley core',async()=>{
 const {nwTownStage:nwStudioTown,nwStudioDefaults,nwSettlerDefaults,nwCheckStudioPreset}=await import('../src/native/preview-generation.js');
 const p={...nwStudioDefaults(),formatVersion:27,townVersion:1,landscape:nwSettlerDefaults()};
 for(const hillside of [-1,91,1.5,undefined])assert.throws(()=>nwCheckStudioPreset({...p,landscape:{...p.landscape,hillside}}));
 assert.throws(()=>nwCheckStudioPreset({...p,formatVersion:26}));
 const high=nwStudioTown({...p,landscape:{...p.landscape,seed:42,form:"valley",hillside:40,summit:20}});
 assert.equal(high.settlers.total,72);
 const run=summit=>nwStudioTown({...p,landscape:{...p.landscape,hillside:0,summit}}).settlers;
 assert.deepEqual(run(0).placed,{valley:72,terrace:0,summit:0});
 const a=run(100);
 assert.equal(a.coreExtra,6);
 assert.equal(a.missing.summit,72-a.placed.summit);
 assert.equal(a.total,a.placed.valley+a.placed.summit);
});

test('Mountain Roads | native valley reachability and measured switchback grades',async()=>{
 const {nwTownStage:nwStudioTown,nwStudioDefaults,nwMountainRoadDefaults}=await import('../src/native/preview-generation.js');
 const p={...nwStudioDefaults(),formatVersion:28,townVersion:1,landscape:nwMountainRoadDefaults()};
 const a=nwStudioTown(p),h=nwMountainHost();h.open(a.bytes);
 const w=h.view().document.project.world,g=nwPlanningGround(w);
 const roads=w.entities.filter(e=>e.kind==='road'&&e.payload.rights==='public');
 const js=new Map(w.entities.filter(e=>e.kind==='junction').map(e=>[e.id,e.geometry.position]));
 const {districts,routes}=a.settlers;
 const reachable=new Set([roads[0].payload.startId]);
 for(let n=0;n!==reachable.size;){
  n=reachable.size;
  for(const {payload:{startId:u,endId:v}} of roads)if(reachable.has(u)||reachable.has(v)){reachable.add(u);reachable.add(v)}
 }
 assert.equal(routes.homes,22);assert.equal(routes.connected,4);assert(routes.switchbacks>0);
 for(const d of districts)assert(reachable.has(roads.find(e=>e.id===d.road).payload.startId));
 const grades=roads.filter(e=>e.payload.class==='ramp').map(e=>{
  const u=js.get(e.payload.startId),v=js.get(e.payload.endId),points=[u,...e.geometry.interior,v];
  const run=points.slice(1).reduce((t,b,i)=>t+Math.hypot(b.x-points[i].x,b.y-points[i].y),0);
  const z=({x,y})=>g.at({x,y}).heightMm;
  return Math.abs(z(u)-z(v))/(10*run);
 });
 assert.equal(grades.length,routes.ramps);
 assert(Math.abs(Math.max(...grades)-routes.grade)<1e-8&&routes.grade<=24);
});

test('Mountain Roads | grade limits and partial links survive preset replay',async()=>{
 const {nwTownStage:nwStudioTown,nwStudioDefaults,nwMountainRoadDefaults,nwCheckStudioPreset}=await import('../src/native/preview-generation.js');
 const p={...nwStudioDefaults(),formatVersion:28,townVersion:1,landscape:{...nwMountainRoadDefaults(),form:'coast',roadGrade:18}};
 for(const roadGrade of [4,26,15.1,undefined])assert.throws(()=>nwCheckStudioPreset({...p,landscape:{...p.landscape,roadGrade}}));
 assert.throws(()=>nwCheckStudioPreset({...p,formatVersion:27}));
 const a=nwStudioTown(p),r=a.settlers.routes;
 assert(r.grade>0&&r.grade<=18);
 assert.deepEqual(nwStudioTown(JSON.parse(JSON.stringify(p))).settlers.routes.paths.map(p=>p.legs.map(l=>l.length)),r.paths.map(p=>p.legs.map(l=>l.length)));
 const s=nwStudioTown({...p,landscape:{...p.landscape,form:'alpine',seed:44,hillside:0,summit:100,roadGrade:24}}).settlers;
 assert(s.routes.connected<s.districts.length&&s.routes.homes<s.placed.summit);
 assert.equal(s.routes.homes,s.districts.filter(d=>d.connected).reduce((n,d)=>n+d.homes,0));
});

test('Royal Reservations | approaches precede lots and preserve terrain and water',async()=>{
 const {nwTownStage:nwStudioTown,nwStudioDefaults,nwReservationDefaults}=await import('../src/native/preview-generation.js');
 const {nwGeometryPathHitsPolygons}=await import('../src/native/engine/world-geometry.js');
 const {nwCreateStructureMeter}=await import('../src/native/engine/world-structure.js');
 const p={...nwStudioDefaults(),formatVersion:29,townVersion:1,landscape:{...nwReservationDefaults(),seed:46,form:'coast'}};
 const a=nwStudioTown(p),s=a.settlers;
 const host=nwMountainHost();host.open(a.bytes);
 const w=host.view().document.project.world;
 const before=structuredClone(p);delete before.landscape.reserveClimbs;before.formatVersion=28;
 const land=w=>w.entities.filter(e=>['terrainBand','waterBody'].includes(e.kind)).map(e=>e.geometry);
 assert.deepEqual(land(w),land(JSON.parse(new TextDecoder().decode(nwStudioTown(before).bytes)).project.world));
 assert(s.reservations.blocked>0&&s.reservations.metres>0&&s.routes.homes>0);
 assert.equal(s.total,72);
 const links=new Set(s.routes.paths.flatMap(p=>p.legs.map(e=>e.id)));
 for(const r of a.plan.roads.filter(r=>links.has(r.id))){
  const m=nwCreateStructureMeter();
  for(const parcel of w.entities.filter(e=>e.kind==='parcel'))assert(!nwGeometryPathHitsPolygons(r.points,r.width/2,parcel.geometry.polygons,m));
 }
});

test('Royal Reservations | reject invalid flags and replay reserved approaches',async()=>{
 const {nwTownStage:nwStudioTown,nwStudioDefaults,nwReservationDefaults,nwCheckStudioPreset}=await import('../src/native/preview-generation.js');
 const p={...nwStudioDefaults(),formatVersion:29,townVersion:1,landscape:{...nwReservationDefaults(),seed:55,form:'coast'}};
 for(const reserveClimbs of [false,1,undefined])assert.throws(()=>nwCheckStudioPreset({...p,landscape:{...p.landscape,reserveClimbs}}));
 assert.throws(()=>nwCheckStudioPreset({...p,formatVersion:28}));
 const a=nwStudioTown(p),b=nwStudioTown(JSON.parse(JSON.stringify(p)));
 assert.deepEqual(a.settlers.reservations,b.settlers.reservations);
 assert.deepEqual(a.plan.roads.map(r=>r.points),b.plan.roads.map(r=>r.points));
 assert.equal(a.settlers.routes.homes,22);
});

test('Climbing City | shared ramps serve reopened public streets',async()=>{
 const {nwTownStage:nwStudioTown,nwStudioDefaults,nwClimbingDefaults,nwCheckStudioPreset}=await import('../src/native/preview-generation.js');
 const p={...nwStudioDefaults(),formatVersion:30,townVersion:1,landscape:{...nwClimbingDefaults(),seed:44,form:'alpine'}};
 for(const sharedClimbs of [false,1,undefined])assert.throws(()=>nwCheckStudioPreset({...p,landscape:{...p.landscape,sharedClimbs}}));
 assert.throws(()=>nwCheckStudioPreset({...p,formatVersion:29}));
 const a=nwStudioTown(p),s=a.settlers;
 const host=nwMountainHost();host.open(a.bytes);
 const es=host.view().document.project.world.entities;
 const roads=es.filter(e=>e.kind==='road'&&e.payload.rights==='public');
 assert(s.routes.grade>0&&s.routes.grade<=p.landscape.roadGrade);
 assert(s.climb.shared.length&&s.climb.forks.length);
 assert.equal(s.climb.homes,15);assert.equal(s.routes.homes,22);assert.equal(s.reservations.limit,26);
 for(const r of s.climb.shared){
  assert.equal(roads.find(e=>e.id===r.id).payload.class,'ramp');
  const seen=new Set([roads[0].payload.startId]);
  for(const id of seen)for(const e of roads)if(e.id!==r.id){
   const {startId,endId}=e.payload;
   if(id===startId)seen.add(endId);
   if(id===endId)seen.add(startId);
  }
  const cut=s.districts.filter(d=>d.connected&&!seen.has(roads.find(e=>e.id===d.road).payload.startId));
  assert.equal(cut.length,r.streets);
  assert.equal(cut.reduce((n,d)=>n+d.homes,0),r.homes);
 }
 const b=nwStudioTown(JSON.parse(JSON.stringify(p)));
 assert.deepEqual(b.plan.roads.map(e=>e.points),a.plan.roads.map(e=>e.points));
});

test('Contour Streets | fitted lots retain access and valley junctions',async()=>{
 const {nwTownStage:nwStudioTown,nwStudioDefaults,nwFrontageDefaults,nwCheckStudioPreset}=await import('../src/native/preview-generation.js');
 const {nwGeometryWorldPolygons,nwGeometryPointLocation,nwRoadLocateStation,nwRoadCentreline}=await import('../src/native/engine/world-geometry.js');
 const {nwCreateStructureMeter}=await import('../src/native/engine/world-structure.js');
 const p={...nwStudioDefaults(),formatVersion:31,townVersion:1,landscape:{...nwFrontageDefaults(),seed:42,form:'valley'}};
 for(const fittedFrontage of [false,1,undefined])assert.throws(()=>nwCheckStudioPreset({...p,landscape:{...p.landscape,fittedFrontage}}));
 assert.throws(()=>nwCheckStudioPreset({...p,formatVersion:30}));
 const a=nwStudioTown(p),ds=a.settlers.districts;
 const before=structuredClone(p);before.formatVersion=30;delete before.landscape.fittedFrontage;
 const old=nwStudioTown(before);
 assert.equal(a.settlers.routes.homes,old.settlers.routes.homes);
 assert.deepEqual(a.settlers.placed,old.settlers.placed);
 const ends=t=>t.plan.roads.map(r=>[r.points[0],r.points.at(-1)]);
 assert.deepEqual(ends(a),ends(old));
 const host=nwMountainHost();host.open(a.bytes);
 const w=host.view().document.project.world,es=new Map(w.entities.map(e=>[e.id,e])),m=nwCreateStructureMeter();
 const lots=ds.flatMap(d=>d.frontage);
 assert.equal(lots.length,22);
 assert(new Set(lots.map(l=>l.form)).size>=6);
 assert(Math.max(...lots.map(l=>l.width))-Math.min(...lots.map(l=>l.width))>2);
 const target=(id,k)=>w.relations.find(r=>r.sourceId===id&&r.kind===k);
 for(const d of ds){
  const line=nwRoadCentreline(es.get(d.road),es);
  assert(line.length>2);
  const group=w.entities.filter(e=>target(e.id,'admin-owner')?.targetId===d.region);
  const parcels=group.filter(e=>e.kind==='parcel');
  assert.equal(parcels.length,d.homes);
  for(const h of group.filter(e=>e.kind==='building')){
   const path=es.get(target(h.id,'access-binding').targetId),link=target(path.id,'connection');
   assert.equal(link.targetId,d.road);
   const {distance,side}=link.payload.targetPort;
   const dock=nwRoadLocateStation(line,distance,side,2.4,1e-6,m);
   const [a,b]=path.geometry.points;
   assert(Math.hypot(b.x-dock.point.x,b.y-dock.point.y)<1e-6);
   assert(Math.abs((a.x-b.x)*dock.normal.y-(a.y-b.y)*dock.normal.x)<1e-6);
   const ring=nwGeometryWorldPolygons(h,m)[0].outer;
   assert.equal(parcels.filter(e=>ring.every(v=>nwGeometryPointLocation(v,e.geometry.polygons,m)==='inside')).length,1);
  }
 }
});
