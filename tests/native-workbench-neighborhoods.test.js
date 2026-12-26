import test from 'node:test';
import assert from 'node:assert/strict';
import {nwCreateEditorHost as nwMountainHost} from '../src/native/engine/preview-host.js';

test('Living neighborhood | mixed street layouts, access and replay',async()=>{
 const {nwTownStage:nwStudioTown,nwStudioDefaults,nwNeighborhoodDefaults,nwCheckStudioPreset}=await import('../src/native/preview-generation.js');
 const p={...nwStudioDefaults(),seed:42,formatVersion:40,townVersion:1,landscape:{...nwNeighborhoodDefaults(),seed:42,form:'valley'}};
 for(const neighborhood of [0,false,null,undefined])assert.throws(()=>nwCheckStudioPreset({...p,landscape:{...p.landscape,neighborhood}}));
 assert.throws(()=>nwCheckStudioPreset({...p,formatVersion:39}));
 const run=recipe=>{
  const a=nwStudioTown(recipe),h=nwMountainHost();h.open(a.bytes);
  const w=h.view().document.project.world,es=new Map(w.entities.map(e=>[e.id,e]));
  const links=new Map(w.relations.map(r=>[r.kind+r.sourceId,r]));
  const path=id=>es.get(links.get('access-binding'+id).targetId);
  const street=id=>links.get('connection'+path(id).id);
  const rows=[...a.settlers.valley.household.neighbors,...a.settlers.architecture.household.neighbors];
  assert.equal(rows.length,a.settlement.charter.length);
  for(const n of rows){
   const id=n.principalId,{x,y}=es.get(id).geometry.transform,points=path(id).geometry.points;
   assert.equal(points[0].x,x);assert.equal(points[0].y,y);
   if(n.turn)assert.equal(points.length,3);
   if(n.garden)assert.equal(n.layout,'single');
   if(n.adjacent){
    const l=street(id),r=street(n.adjacent);
    assert.equal(l.targetId,r.targetId);assert.equal(l.payload.targetPort.side,r.payload.targetPort.side);
    const gap=l.payload.targetPort.distance-r.payload.targetPort.distance;
    assert(gap>=0&&gap<36);
   }
  }
  return rows.map(({layout,chosen,garden,turn,principalId})=>[layout,chosen,garden,turn,es.get(principalId).geometry]);
 };
 const first=run(p);
 assert.equal(first.filter(b=>b[1]).length,39);
 assert(first.some(b=>b[2])&&first.some(b=>b[3]));
 assert(new Set(first.map(b=>b[0])).size>=4);
 assert.deepEqual(first,run(p));
});

test('Organic city | occupied contour streets and replay',async()=>{
 const {nwTownStage:nwStudioTown,nwStudioDefaults,nwOrganicCityDefaults,nwCheckStudioPreset}=await import('../src/native/preview-generation.js');
 const p={...nwStudioDefaults(),seed:42,formatVersion:41,townVersion:1,landscape:{...nwOrganicCityDefaults(),seed:42,form:'valley'}};
 for(const organicCity of [false,1,undefined])assert.throws(()=>nwCheckStudioPreset({...p,landscape:{...p.landscape,organicCity}}));
 assert.throws(()=>nwCheckStudioPreset({...p,formatVersion:40}));
 const a=nwStudioTown(p),h=nwMountainHost();h.open(a.bytes);
 const w=h.view().document.project.world,curves=a.settlers.waterfront.contours;
 const access=new Map(w.relations.filter(r=>['access-binding','connection'].includes(r.kind)).map(r=>[r.sourceId,r.targetId]));
 assert(curves.some(c=>c.kind==='foothill')&&curves.some(c=>c.kind==='river'));
 for(const {line,homes,commons,turn} of curves){
  const [u,v,t]=line;
  const road=w.entities.find(e=>e.kind==='road'&&e.geometry.interior.some(q=>Math.hypot(q.x-v.x,q.y-v.y)<1e-6));
  assert(road&&homes+commons>0);
  assert.equal(a.settlement.charter.filter(s=>access.get(access.get(s.principalId))===road.id).length,homes);
  const dot=(v.x-u.x)*(t.x-v.x)+(v.y-u.y)*(t.y-v.y);
  assert.equal(Math.round(Math.acos(dot/(41*41))*180/Math.PI),turn);
 }
 assert.deepEqual(nwStudioTown(p).settlers.waterfront.contours,curves);
});

test('Decorative accessories | independent wings and functional main buildings',async()=>{
 const {nwTownStage:nwStudioTown,nwStudioDefaults,nwDecorativeCityDefaults,nwCheckStudioPreset}=await import('../src/native/preview-generation.js');
 const p={...nwStudioDefaults(),seed:42,formatVersion:42,townVersion:1,landscape:{...nwDecorativeCityDefaults(),seed:42,form:'valley'}};
 for(const decorativeAccessories of [false,1,undefined])assert.throws(()=>nwCheckStudioPreset({...p,landscape:{...p.landscape,decorativeAccessories}}));
 assert.throws(()=>nwCheckStudioPreset({...p,formatVersion:41}));
 const a=nwStudioTown(p),h=nwMountainHost();h.open(a.bytes);
 const probe=host=>{
  const w=host.view().document.project.world,es=new Map(w.entities.map(e=>[e.id,e]));
  const bindings=new Map(w.relations.filter(r=>r.kind==='access-binding').map(r=>[r.sourceId,r.targetId]));
  assert.equal(bindings.size,a.settlers.total);
  assert.equal(w.entities.filter(e=>e.kind==='accessPath').length,bindings.size);
  for(const group of [a.settlers.valley,a.settlers.architecture]){
   assert(group.household.properties.length>0);
   for(const {id,pathId,principalId} of group.household.properties){
    assert.equal(es.get(id).payload.functionalClass,'decorative');
    assert.deepEqual(es.get(id).payload.ports,[]);
    assert.equal(pathId,null);assert(!bindings.has(id));
    assert.equal(es.get(principalId).payload.functionalClass,'access-required');
    assert.equal(es.get(bindings.get(principalId)).kind,'accessPath');
   }
  }
 };
 probe(h);
 const world=()=>h.view().document.project.world;
 const paths=()=>world().entities.filter(e=>e.kind==='accessPath');
 const before=paths();
 for(const group of [a.settlers.valley,a.settlers.architecture]){
  const {id}=group.household.properties[0];
  const building=()=>world().entities.find(e=>e.id===id);
  const original=building(),t=original.geometry.transform;
  const op=h.previewMove({targetId:id,dx:-.1*Math.sin(t.rotation)||0,dy:.1*Math.cos(t.rotation)||0});
  h.applyMove(op,op.effects.map(e=>e.id));
  const moved=building();
  assert.notDeepEqual(moved.geometry,original.geometry);assert.deepEqual(paths(),before);
  h.undo();assert.deepEqual(building(),original);h.redo();assert.deepEqual(building(),moved);
 }
 const next=nwMountainHost();next.open(h.save());probe(next);
});

test('Mountain links | connected summit routes preserve decorative wings',async()=>{
 const {nwTownStage:nwStudioTown,nwStudioDefaults,nwLinkedCityDefaults,nwFitWildValley,nwCheckStudioPreset}=await import('../src/native/preview-generation.js');
 const p={...nwStudioDefaults(),seed:75,formatVersion:43,townVersion:1,landscape:{...nwLinkedCityDefaults(),seed:75,form:'valley',hillside:40,summit:20}};
 Object.assign(p.landscape,nwFitWildValley(p));
 for(const mountainLinks of [1,false,undefined])assert.throws(()=>nwCheckStudioPreset({...p,landscape:{...p.landscape,mountainLinks}}));
 assert.throws(()=>nwCheckStudioPreset({...p,formatVersion:42}));
 const a=nwStudioTown(p),h=nwMountainHost();h.open(a.bytes);
 const w=h.view().document.project.world,es=new Map(w.entities.map(e=>[e.id,e])),s=a.settlers;
 assert.equal(s.placed.summit,14);assert.equal(s.placed.terrace,29);
 assert.equal(s.routes.homes,43);assert.equal(s.repair.isolated,0);
 assert(s.districts.some(d=>d.linked));assert(s.routes.grade<=p.landscape.roadGrade);
 const links=new Map(w.relations.filter(r=>r.kind==='connection'||r.kind==='access-binding').map(r=>[r.sourceId,r.targetId]));
 const valley=new Set(),zones=new Set(s.districts.map(d=>d.region));
 for(const r of w.relations)if(r.kind==='admin-owner'&&!zones.has(r.targetId)&&es.get(r.sourceId).kind==='building'){
  const street=es.get(links.get(links.get(r.sourceId)));
  if(street)for(const j of [street.payload.startId,street.payload.endId])valley.add(j);
 }
 // A landing can join a bend or an unoccupied connector before reaching
 // a street with doors. Flood only public valley roads, excluding climbs.
 const mountain=new Set(s.routes.paths.flatMap(r=>[r.street,...r.legs.map(l=>l.id)]));
 const streets=w.entities.filter(e=>e.kind==='road'&&e.payload.rights==='public'&&!mountain.has(e.id));
 for(const j of valley)for(const {payload:{startId:u,endId:v}} of streets){
  if(u===j)valley.add(v);
  if(v===j)valley.add(u);
 }
 for(const d of s.districts){
  assert.equal(d.descent[0],d.road);
  let ends;
  for(const id of d.descent){
   const {startId:u,endId:v,rights}=es.get(id).payload;
   assert.equal(rights,'public');
   if(!ends)ends=[u,v];
   else{assert(ends.includes(u)||ends.includes(v));ends=[ends.includes(u)?v:u];}
  }
  assert(ends.some(j=>valley.has(j)));
 }
 for(const b of a.settlement.household.properties){
  assert.equal(es.get(b.id).payload.functionalClass,'decorative');assert(!links.has(b.id));
 }
});

test('Metropolis | connected centers, street hierarchy and vertical growth survive replay',async()=>{
 const {nwStudioTown,nwStudioDefaults,nwMetropolisDefaults,nwCheckStudioPreset}=await import('../src/native/preview-generation.js');
 const {nwBankCensus}=await import('../src/native/waterfront.js');
 const p={...nwStudioDefaults(),formatVersion:58,townVersion:1,landscape:nwMetropolisDefaults()};
 for(const metropolis of [false,1,undefined])assert.throws(()=>nwCheckStudioPreset({...p,landscape:{...p.landscape,metropolis}}));
 assert.throws(()=>nwCheckStudioPreset({...p,formatVersion:57}));
 assert.throws(()=>nwCheckStudioPreset({...p,landscape:{...p.landscape,riverlands:false}}));
 const snapshot=JSON.stringify(p),city=nwStudioTown(p),s=city.settlers;
 assert.equal(JSON.stringify(p),snapshot);
 const h=nwMountainHost();h.open(city.bytes);
 const w=h.view().document.project.world,es=new Map(w.entities.map(e=>[e.id,e]));
 const {districts,widened,trunk,feeders}=s.metropolis;
 assert.equal(districts.length,2);
 assert(districts[0].growth.length&&widened.length&&feeders.length);
 assert.deepEqual(trunk,districts[1].route);
 let point=districts[0].point;
 for(const id of trunk){
  const {startId,endId,rights}=es.get(id).payload;
  assert.equal(rights,'public');
  const a=es.get(startId).geometry.position,b=es.get(endId).geometry.position;
  if(a.x===point.x&&a.y===point.y)point=b;
  else{assert.deepEqual(b,point);point=a;}
 }
 assert.deepEqual(point,districts[1].point);
 const bridges=w.entities.filter(e=>e.kind==='bridgeSpan').flatMap(e=>e.geometry.intervals.map(i=>i.carrierId));
 for(const {id,before} of widened){
  assert(trunk.includes(id)&&!bridges.includes(id));
  assert.equal(es.get(id).payload.width,before+1);
 }
 for(const {id,before,after} of districts.flatMap(d=>d.growth)){
  assert(!s.civic.places.some(p=>p.id===id));
  assert.equal(es.get(id).payload.height,after);
  assert(after>before&&after<=15);
 }
 assert.deepEqual(nwBankCensus(w),s.riverlands.after);
 assert.equal(w.relations.filter(r=>r.kind==='access-binding').length,72);
 const other=nwMountainHost();other.open(h.save());assert.deepEqual(other.view().document.project.world,w);
});
