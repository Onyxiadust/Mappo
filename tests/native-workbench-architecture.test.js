import test from 'node:test';
import assert from 'node:assert/strict';
import {nwCreateStructureMeter} from '../src/native/engine/world-structure.js';
import {nwCreateEditorHost as nwMountainHost} from '../src/native/engine/preview-host.js';
import {NW_ARCHITECT_DEFAULTS,nwDefaultCharter} from '../src/native/architecture-rules.js';

test('Upper architecture | selected footprints reach terraces and preserve civic sites',async()=>{
 const {nwTownStage:nwStudioTown,nwStudioDefaults,nwUpperDefaults,nwCheckStudioPreset}=await import('../src/native/preview-generation.js');
 const p={...nwStudioDefaults(),seed:42,formatVersion:35,townVersion:1,landscape:{...nwUpperDefaults(),seed:42,form:'valley',civicCenter:'river'}};
 for(const upperArchitecture of [false,1,undefined])assert.throws(()=>nwCheckStudioPreset({...p,landscape:{...p.landscape,upperArchitecture}}));
 assert.throws(()=>nwCheckStudioPreset({...p,formatVersion:34}));
 function run(form,civicCenter='river'){
  const a=nwStudioTown({...p,settings:{...p.settings,form},landscape:{...p.landscape,civicCenter}});
  const h=nwMountainHost();h.open(a.bytes);
  const {entities}=h.view().document.project.world;
  const {architecture:r,civic,districts}=a.settlers;
  const keys=new Set(districts.flatMap(d=>d.frontage.map(f=>[f.entry.x,f.entry.y].join(','))));
  const fixed=[],upper=[];
  for(const e of entities){
   if(e.kind!=='building'||civic.places.some(v=>v.id===e.id)){fixed.push(e.geometry);continue;}
   const {x,y}=e.geometry.transform;
   if(keys.has([x,y].join(',')))upper.push(e.geometry.polygons[0]);
  }
  assert.equal(upper.length,r.count);
  assert.ok(r.count>0);
  assert.equal(r.forms[form],r.count);
  assert.equal(r.landmarks,civic.places.filter(v=>v.height).length);
  for(const poly of upper){
   assert.equal(poly.holes.length,+(form==='courtyard'));
   assert.equal(poly.outer.length,form==='U'?8:4);
  }
  return JSON.parse(JSON.stringify(fixed).replace(/e:[0-9a-f]{32}:/g,"e:"));
 }
 assert.deepEqual(run('U'),run('courtyard'));
 assert.deepEqual(run('U','summit'),run('courtyard','summit'));
});

test('Highland masons | controls, district preferences and upper entrance preservation',async()=>{
 const {nwTownStage:nwStudioTown,nwStudioDefaults,nwHeightMasonDefaults,nwCheckStudioPreset}=await import('../src/native/preview-generation.js');
 const {nwDefaultCharter}=await import('../src/native/architecture-rules.js');
 const p={...nwStudioDefaults(),seed:42,formatVersion:36,townVersion:11,generator:3,
  hearts:['market','green'].map(kind=>({kind,strength:100,position:null})),
  advanced:{shape:'natural',outline:[],compactness:50,scale:100,districts:{},forms:{},streets:null},
  masons:{complexity:0,variety:100,family:'auto'},
  landscape:{...nwHeightMasonDefaults(),seed:42,form:'valley',civicCenter:'summit'}};
 for(const upperMasons of [undefined,1,false])assert.throws(()=>nwCheckStudioPreset({...p,landscape:{...p.landscape,upperMasons}}));
 assert.throws(()=>nwCheckStudioPreset({...p,formatVersion:35}));
 function run(recipe){
  const a=nwStudioTown(recipe),r=a.settlers.architecture;
  const h=nwMountainHost();h.open(a.bytes);
  const es=new Map(h.view().document.project.world.entities.map(e=>[e.id,e]));
  assert.equal(r.landmarks,recipe.hearts?0:3);
  assert.equal(a.settlers.civic.pinned,!!recipe.hearts);
  for(const v of r.masons){
   assert(a.settlement.masons.some(b=>b.id===v.id));
   assert(!a.settlers.civic.places.some(b=>b.id===v.id));
   const {transform:t,polygons:[poly]}=es.get(v.id).geometry;
   assert.equal(t.x,v.x);assert.equal(t.y,v.y);
   assert.equal(poly.holes.length,v.family==='twin'?2:+(v.family==='court'));
   if(v.family==='rectangle')assert.equal(poly.outer.length,4);
  }
  return r;
 }
 const fresh=run({...nwStudioDefaults(),seed:42,formatVersion:36,townVersion:1,landscape:p.landscape});
 assert.equal(fresh.masons.length,fresh.count);
 const simple=run(p);
 assert.equal(simple.forms.rectangle,simple.count);
 const complex=run({...p,masons:{...p.masons,complexity:100}});
 assert.equal(complex.masons.length,simple.count);
 assert(Object.keys(complex.forms).length>1);
 assert.deepEqual(simple.masons.map(b=>[b.x,b.y]),complex.masons.map(b=>[b.x,b.y]));
 const charter=nwDefaultCharter();
 for(const rule of Object.values(charter))Object.assign(rule,{family:'court',weight:100});
 const courts=run({...p,townVersion:17,charter});
 assert(courts.forms.court>0);
 assert(courts.masons.every(b=>b.family==='court'||b.simplified));
 const fixed=run({...p,settings:{...p.settings,form:'U'}});
 assert.equal(fixed.masons.length,0);assert.equal(fixed.forms.U,fixed.count);
});

test('Upper households | native wings share access and preserve civic lots',async()=>{
 const {nwTownStage:nwStudioTown,nwStudioDefaults,nwLivingHouseDefaults,nwCheckStudioPreset}=await import('../src/native/preview-generation.js');
 const {nwGeometryWorldPolygons,nwClassifyOccupiedArea,nwGeometryPolygonsContact}=await import('../src/native/engine/world-geometry.js');
 const {nwCreateStructureMeter}=await import('../src/native/engine/world-structure.js');
 const p={...nwStudioDefaults(),seed:42,formatVersion:37,townVersion:1,landscape:{...nwLivingHouseDefaults(),seed:42,form:'valley',upperHouseholds:100,civicCenter:'summit'}};
 for(const upperHouseholds of [undefined,true,-1,101,0.5])assert.throws(()=>nwCheckStudioPreset({...p,landscape:{...p.landscape,upperHouseholds}}));
 assert.throws(()=>nwCheckStudioPreset({...p,formatVersion:36}));
 const run=recipe=>{
  const a=nwStudioTown(recipe),h=nwMountainHost();h.open(a.bytes);
  const w=h.view().document.project.world,m=nwCreateStructureMeter();
  const es=new Map(w.entities.map(e=>[e.id,e]));
  const rel=(kind,id)=>w.relations.find(r=>r.kind===kind&&r.sourceId===id);
  const summary=a.settlers.architecture.household;
  for(const b of summary.properties){
   assert(!a.settlers.civic.places.some(c=>c.id===b.principalId));
   const parcel=es.get(b.parcelId).geometry.polygons;
   const main=nwGeometryWorldPolygons(es.get(b.principalId),m),wing=nwGeometryWorldPolygons(es.get(b.id),m);
   assert.equal(nwClassifyOccupiedArea(main,parcel,m),'contained');
   assert.equal(nwClassifyOccupiedArea(wing,parcel,m),'contained');
   assert(!nwGeometryPolygonsContact(main,wing,m));
   assert.equal(rel('admin-owner',b.id).targetId,rel('admin-owner',b.principalId).targetId);
   const binding=rel('access-binding',b.id);
   if(!summary.routed){assert(!binding);assert.equal(b.pathId,null);continue;}
   assert.equal(binding.targetId,b.pathId);
   const road=rel('connection',rel('access-binding',b.principalId).targetId);
   const branch=rel('connection',b.pathId);
   assert.equal(road.targetId,branch.targetId);assert.deepEqual(road.payload,branch.payload);
  }
  return {summary,fixed:w.entities.filter(e=>['road','waterBody','terrainBand','parcel'].includes(e.kind)||a.settlers.civic.places.some(c=>c.id===e.id)).map(e=>e.geometry)};
 };
 const full=run(p),off=run({...p,landscape:{...p.landscape,upperHouseholds:0}});
 assert(full.summary.courts.length>0&&full.summary.guilds.length>0);
 assert(full.summary.routed);assert.equal(off.summary.properties.length,0);
 assert.deepEqual(full.fixed,off.fixed);
 const plain=run({...p,generator:3,townVersion:13,hearts:['market','green'].map(kind=>({kind,strength:100,position:null})),
  advanced:{shape:'natural',outline:[],compactness:50,scale:100,districts:{},forms:{},streets:null},
  household:{kind:'shed',driveway:false,share:100,labels:false}});
 assert(plain.summary.properties.length>0&&!plain.summary.routed);
});

test('Great estates | shared charters, growth and stamps at both heights',async()=>{
 const {nwTownStage:nwStudioTown,nwStudioDefaults,nwGreatHeightDefaults,nwCheckStudioPreset}=await import('../src/native/preview-generation.js');
 const p={...nwStudioDefaults(),seed:42,formatVersion:38,townVersion:1,landscape:{...nwGreatHeightDefaults(),seed:42,form:'valley',upperHouseholds:100,civicCenter:'river'}};
 for(const estateStage of [null,4,-1,1.1])assert.throws(()=>nwCheckStudioPreset({...p,landscape:{...p.landscape,estateStage}}));
 assert.throws(()=>nwCheckStudioPreset({...p,formatVersion:37}));
 const run=recipe=>{
  const a=nwStudioTown(recipe),h=nwMountainHost();h.open(a.bytes);
  const {project,canvas}=h.view().document;
  const roofs=new Set(canvas.objects.filter(o=>o.settings.roof).map(o=>o.targetId));
  const civic=new Set(a.settlers.civic.places.map(b=>b.id));
  for(const row of a.settlement.charter){
   assert(!civic.has(row.principalId));
   for(const id of [row.principalId,...row.memberIds])assert(roofs.has(id));
  }
  for(const e of project.world.entities)if(e.kind==='building'&&!e.payload.assetDefinitionId)assert(roofs.has(e.id));
  assert.equal(project.world.relations.filter(r=>r.kind==='access-binding').length,a.settlers.total+a.settlement.household.properties.length);
  return a.settlers;
 };
 const start=run({...p,landscape:{...p.landscape,estateStage:0}}),end=run(p);
 for(const zone of ['valley','architecture']){
  const a=start[zone].household,b=end[zone].household;
  assert(b.growth.length>0&&b.properties.length>0);
  assert.equal(a.growth?.length??0,0);
  assert.deepEqual(a.properties.map(v=>[v.x,v.y,v.kind]),b.properties.map(v=>[v.x,v.y,v.kind]));
 }
 const pack={format:'mappo-asset-pack',formatVersion:1,requiredDomains:['mappo.assets/1','mappo.functional-assets/1'],
  definitions:[{key:'gate',name:'High gate',assetKind:'functional-building',ports:[{key:'gate',point:{x:0,y:0},role:'entrance'}],
   height:6,polygons:[{outer:[[-2,0],[2,0],[2,3],[-2,3]].map(([x,y])=>({x,y})),holes:[]}]}]};
 const stamps=run({...p,settings:{...p.settings,mode:'residential'},stamps:{residential:{text:JSON.stringify(pack),choice:0,percent:100}}});
 assert(stamps.valley.stamps>0&&stamps.architecture.stamps.length>0);
});

test('Universal architect | one household fitter across all elevations',async()=>{
 const {nwTownStage:nwStudioTown,nwStudioDefaults,nwUniversalDefaults,nwCheckStudioPreset}=await import('../src/native/preview-generation.js');
 const {nwGeometryWorldPolygons,nwClassifyOccupiedArea}=await import('../src/native/engine/world-geometry.js');
 const {nwCreateStructureMeter}=await import('../src/native/engine/world-structure.js');
 const p={...nwStudioDefaults(),seed:42,formatVersion:39,townVersion:1,landscape:{...nwUniversalDefaults(),seed:42,form:'valley',upperHouseholds:100,civicCenter:'river'}};
 for(const universal of [null,false,1,undefined])assert.throws(()=>nwCheckStudioPreset({...p,landscape:{...p.landscape,universal}}));
 assert.throws(()=>nwCheckStudioPreset({...p,formatVersion:38}));
 const a=nwStudioTown(p),h=nwMountainHost();h.open(a.bytes);
 const {project,canvas}=h.view().document,w=project.world,es=new Map(w.entities.map(e=>[e.id,e]));
 const roofs=new Set(canvas.objects.filter(o=>o.settings.roof).map(o=>o.targetId));
 const {valley,architecture,districts,civic}=a.settlers,owners=new Map(w.relations.filter(r=>r.kind==='admin-owner').map(r=>[r.sourceId,r.targetId]));
 const zone=id=>districts.find(d=>d.region===owners.get(id))?.kind??'valley';
 assert.equal(valley.household.attempted,45);
 assert.equal(architecture.household.attempted,22);
 assert.equal(a.settlement.charter.length,67);
 for(const kind of ['valley','terrace','summit']){
  const homes=a.settlement.household;
  assert(homes.courts.some(c=>zone(c.principalId)===kind));
  assert(homes.growth.some(g=>zone(g.principalId)===kind));
  assert(homes.guilds.some(g=>zone(g.principalId)===kind));
 }
 const m=nwCreateStructureMeter();
 for(const b of a.settlement.household.properties){
  assert(!civic.places.some(c=>c.id===b.principalId));
  assert(roofs.has(b.id)&&roofs.has(b.principalId));
  assert.equal(owners.get(b.id),owners.get(b.principalId));
  assert.equal(nwClassifyOccupiedArea(nwGeometryWorldPolygons(es.get(b.id),m),es.get(b.parcelId).geometry.polygons,m),'contained');
  assert(w.relations.some(r=>r.kind==='access-binding'&&r.sourceId===b.id&&r.targetId===b.pathId));
 }
 const off=nwStudioTown({...p,landscape:{...p.landscape,upperHouseholds:0}});
 assert.equal(off.settlement.household.properties.length,0);
 assert.equal(off.settlers.total,a.settlers.total);
});
