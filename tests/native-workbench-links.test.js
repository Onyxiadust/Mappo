import test from 'node:test';
import assert from 'node:assert/strict';
import {nwCreateStructureMeter} from '../src/native/engine/world-structure.js';
import {nwCreateEditorHost as nwMountainHost} from '../src/native/engine/preview-host.js';

test('Missing Links | provisional repairs preserve requested levels and reopen on public roads',async()=>{
 const {nwTownStage:nwStudioTown,nwStudioDefaults,nwRepairDefaults,nwCheckStudioPreset}=await import('../src/native/preview-generation.js');
 const p={...nwStudioDefaults(),formatVersion:32,townVersion:1,landscape:{...nwRepairDefaults(),seed:51,form:'valley'}};
 for(const repairGaps of [false,1,undefined])assert.throws(()=>nwCheckStudioPreset({...p,landscape:{...p.landscape,repairGaps}}));
 assert.throws(()=>nwCheckStudioPreset({...p,formatVersion:31}));
 const prior=structuredClone(p);prior.formatVersion=31;delete prior.landscape.repairGaps;
 const old=nwStudioTown(prior),a=nwStudioTown(p),s=a.settlers;
 assert.deepEqual(s.placed,old.settlers.placed);
 assert.equal(s.repair.before,old.settlers.routes.homes);
 assert.equal(s.repair.gain,7);assert.equal(s.repair.isolated,0);
 assert(s.repair.search.tries<=56&&s.repair.search.windows<=18);
 assert.equal(s.districts.filter(d=>d.repaired).reduce((n,d)=>n+d.homes,0),s.repair.gain);
 const open=t=>{const h=nwMountainHost();h.open(t.bytes);return h.view().document.project.world.entities};
 const land=es=>es.filter(e=>['terrainBand','waterBody'].includes(e.kind)).map(e=>e.geometry);
 const es=open(a);
 assert.deepEqual(land(es),land(open(old)));
 const roads=es.filter(e=>e.kind==='road'&&e.payload.rights==='public');
 const added=new Set([...s.districts.map(d=>d.road),...s.routes.paths.flatMap(p=>p.legs.map(l=>l.id))]);
 const reached=new Set([roads.find(e=>!added.has(e.id)).payload.startId]);
 for(const id of reached)for(const {payload:{startId:u,endId:v}} of roads){
  if(id===u)reached.add(v);
  if(id===v)reached.add(u);
 }
 for(const d of s.districts)assert(reached.has(roads.find(r=>r.id===d.road).payload.startId));
 const replay=nwStudioTown(JSON.parse(JSON.stringify(p)));
 assert.deepEqual(replay.settlers.repair,s.repair);
 assert.deepEqual(replay.plan.roads.map(r=>r.points),a.plan.roads.map(r=>r.points));
});

test('Waterfront | dry extensions and bridgehead frontage preserve climbs and water',async()=>{
 const {nwTownStage:nwStudioTown,nwStudioDefaults,nwWaterfrontDefaults,nwCheckStudioPreset}=await import('../src/native/preview-generation.js');
 const {nwGeometryPathHitsPolygons}=await import('../src/native/engine/world-geometry.js');
 const {nwCreateStructureMeter}=await import('../src/native/engine/world-structure.js');
 const p={...nwStudioDefaults(),formatVersion:33,townVersion:1,landscape:{...nwWaterfrontDefaults(),seed:42,form:'valley'}};
 for(const waterfront of [false,1,undefined])assert.throws(()=>nwCheckStudioPreset({...p,landscape:{...p.landscape,waterfront}}));
 assert.throws(()=>nwCheckStudioPreset({...p,formatVersion:32}));
 const prior=structuredClone(p);prior.formatVersion=32;delete prior.landscape.waterfront;
 const old=nwStudioTown(prior),a=nwStudioTown(p),f=a.settlers.waterfront;
 assert.deepEqual(a.settlers.placed,old.settlers.placed);
 assert.equal(a.settlers.routes.homes,old.settlers.routes.homes);
 assert.deepEqual(nwStudioTown(p).settlers.waterfront,f);
 const open=t=>{const h=nwMountainHost();h.open(t.bytes);return h.view().document.project.world.entities};
 const land=es=>es.filter(e=>['terrainBand','waterBody'].includes(e.kind)).map(e=>e.geometry);
 const es=open(a),water=es.filter(e=>e.kind==='waterBody');
 assert.deepEqual(land(es),land(open(old)));
 assert.equal(f.doors.length,16);assert(f.streets>=2);
 assert.equal(f.squares,1);assert(f.plazas[0].head<=45);
 assert.equal(f.extensions.length,2);
 for(const line of f.extensions)for(const body of water)
  assert(!nwGeometryPathHitsPolygons(line,4,body.geometry.polygons,nwCreateStructureMeter()));
 for(const d of f.doors){
  assert(d.distance>0&&d.distance<=35);
  assert(es.some(e=>e.kind==='building'&&e.geometry.transform.x===d.x&&e.geometry.transform.y===d.y));
 }
});

test('Civic centers | summit, river and pass assignments survive reopening',async()=>{
 const {nwTownStage:nwStudioTown,nwStudioDefaults,nwCivicDefaults,nwCheckStudioPreset}=await import('../src/native/preview-generation.js');
 const p={...nwStudioDefaults(),formatVersion:34,townVersion:1,labels:true,landscape:{...nwCivicDefaults(),seed:42,form:'valley'}};
 for(const civicCenter of [undefined,true,'ridge',0])assert.throws(()=>nwCheckStudioPreset({...p,landscape:{...p.landscape,civicCenter}}));
 assert.throws(()=>nwCheckStudioPreset({...p,formatVersion:33}));
 const run=(civicCenter,seed=42)=>{
  const a=nwStudioTown({...p,landscape:{...p.landscape,civicCenter,seed,form:seed===44?'alpine':'valley'}});
  const h=nwMountainHost();h.open(a.bytes);
  const w=h.view().document.project.world,c=a.settlers.civic;
  const byId=new Map(w.entities.map(e=>[e.id,e]));
  const provider=new Map(w.relations.filter(r=>['access-binding','connection'].includes(r.kind)).map(r=>[r.sourceId,r.targetId]));
  assert.equal(c.places.length,7);
  for(const v of c.places.filter(v=>v.road)){
   assert(byId.get(v.id).payload.label);
   assert.equal(provider.get(provider.get(v.id)),v.road);
   assert.equal(byId.get(v.road).payload.rights,'public');
   if(v.height)assert.equal(v.road,c.roads[0]);
  }
  return {c,a,geometry:w.entities.filter(e=>['waterBody','terrainBand','road','parcel','accessPath'].includes(e.kind)).map(e=>e.geometry)};
 };
 const summit=run('summit'),river=run('river'),pass=run('pass',44);
 assert.equal(summit.c.mode,'summit');
 assert.equal(summit.c.places.filter(v=>v.height).length,3);
 assert.equal(river.c.mode,'river');assert(river.c.places.every(v=>!v.height));
 assert.deepEqual(summit.geometry,river.geometry);
 assert.equal(pass.c.mode,'pass');assert(pass.c.saddle);
 assert(pass.a.settlers.routes.paths.some(p=>p.legs.some(l=>l.pass&&pass.c.roads.includes(l.id))));
 assert.equal(run('pass').c.mode,'river');
});
