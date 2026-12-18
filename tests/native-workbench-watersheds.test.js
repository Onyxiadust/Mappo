import test from 'node:test';
import assert from 'node:assert/strict';
import {nwCreateStructureMeter} from '../src/native/engine/world-structure.js';
import {nwCreateEditorHost as nwMountainHost} from '../src/native/engine/preview-host.js';
import {nwPlanningGround,nwPlanCapacity,nwReserveProperties,nwPlanningBlocks} from '../src/native/planning-ground.js';

test('Great consolidation | replay near history work limit preserves terrain',async()=>{
 const {nwTownStage:nwStudioTown,nwStudioDefaults,nwConsolidationDefaults}=await import('../src/native/preview-generation.js');
 const p={...nwStudioDefaults(),formatVersion:49,townVersion:1,landscape:{...nwConsolidationDefaults(),seed:44,form:'alpine'}};
 function run(){
  const a=nwStudioTown(p),h=nwMountainHost();h.open(a.bytes);
  const doc=h.view().document;
  const content=JSON.stringify([doc.project,doc.canvas]).replace(/[0-9a-f]{32}/g,'id');
  return {content,world:doc.project.world.id,document:doc.documentId,choice:a.settlers.reconstruction.choice};
 }
 const a=run(),b=run();
 assert.notEqual(a.world,b.world);assert.notEqual(a.document,b.document);
 assert.equal(a.choice,b.choice);assert(a.content===b.content);
});

test('Living watersheds | occupied coves and native downhill flow survive reopening',async()=>{
 const {nwTownStage:nwStudioTown,nwStudioDefaults,nwWatershedCityDefaults,nwCheckStudioPreset}=await import('../src/native/preview-generation.js');
 const p={...nwStudioDefaults(),formatVersion:50,townVersion:1,landscape:{...nwWatershedCityDefaults(),seed:44,form:'alpine'}};
 for(const watersheds of [undefined,0,false])assert.throws(()=>nwCheckStudioPreset({...p,landscape:{...p.landscape,watersheds}}));
 assert.throws(()=>nwCheckStudioPreset({...p,formatVersion:49}));
 const snapshot=JSON.stringify(p),city=nwStudioTown(p),s=city.settlers;
 assert.equal(snapshot,JSON.stringify(p));assert.equal(s.total,72);
 assert.equal(s.watersheds.basins.length,2);
 assert(s.watersheds.basins.every(b=>b.homes>=3));
 const brook=city.watershed.rivers.find(r=>r.name==='Mill Falls');
 assert.equal(brook.falls.length,1);assert(brook.falls[0].riseMm>0);
 const h=nwMountainHost();h.open(city.bytes);
 const w=h.view().document.project.world;
 assert.equal(w.entities.filter(e=>e.kind==='waterBody'&&e.payload.name.startsWith('Cove ')).length,2);
 assert.equal(w.relations.filter(r=>r.kind==='access-binding').length,72);
 const other=nwMountainHost();other.open(h.save());assert.deepEqual(other.view().document.project.world,w);
});

test('River kingdom | continuous spring to river and occupied shoreline streets',async()=>{
 const {nwTownStage:nwStudioTown,nwStudioDefaults,nwRiverKingdomDefaults,nwCheckStudioPreset}=await import('../src/native/preview-generation.js');
 const {nwGeometryPointLocation}=await import('../src/native/engine/world-geometry.js');
 const {nwPlanningGround}=await import('../src/native/planning-ground.js');
 const p={...nwStudioDefaults(),formatVersion:51,townVersion:1,landscape:{...nwRiverKingdomDefaults(),form:'alpine',seed:59}};
 for(const riverKingdom of [false,1,undefined])assert.throws(()=>nwCheckStudioPreset({...p,landscape:{...p.landscape,riverKingdom}}));
 assert.throws(()=>nwCheckStudioPreset({...p,formatVersion:50}));
 const snapshot=JSON.stringify(p),city=nwStudioTown(p),s=city.settlers;
 assert.equal(snapshot,JSON.stringify(p));assert.equal(s.total,72);assert.equal(s.routes.homes,22);
 const h=nwMountainHost();h.open(city.bytes);
 const w=h.view().document.project.world,g=nwPlanningGround(w);
 const polygons=name=>w.entities.find(e=>e.kind==='waterBody'&&e.payload.name===name).geometry.polygons;
 const brook=city.watershed.rivers.find(e=>e.name==='Crown Brook');
 assert(brook.falls.length>0);
 const inside=(point,name)=>nwGeometryPointLocation(point,polygons(name),nwCreateStructureMeter())==='inside';
 assert(inside(brook.source,'Crown Spring'));assert(inside(brook.mouth,'Kingswater'));
 const river=polygons('Valley river')[0].outer;
 assert(river.some(p=>inside(p,'Kingswater')));
 assert(g.at(brook.source).heightMm>g.at(brook.mouth).heightMm);
 assert(s.waterfront.contours.filter(c=>['river','lake'].includes(c.kind)).reduce((n,c)=>n+c.homes,0)>=10);
 assert.equal(w.relations.filter(r=>r.kind==='access-binding').length,72);
 const other=nwMountainHost();other.open(h.save());assert.deepEqual(other.view().document.project.world,w);
});

test('Great confluence | joint infill preserves occupied banks and functional access',async()=>{
 const {nwTownStage:nwStudioTown,nwStudioDefaults,nwConfluenceDefaults,nwCheckStudioPreset}=await import('../src/native/preview-generation.js');
 const p={...nwStudioDefaults(),formatVersion:52,townVersion:1,landscape:{...nwConfluenceDefaults(),form:'valley',seed:48}};
 for(const confluence of [false,1,undefined])assert.throws(()=>nwCheckStudioPreset({...p,landscape:{...p.landscape,confluence}}));
 assert.throws(()=>nwCheckStudioPreset({...p,formatVersion:51}));
 const snapshot=JSON.stringify(p),city=nwStudioTown(p),s=city.settlers;
 assert.equal(snapshot,JSON.stringify(p));assert.equal(s.total,72);assert.equal(s.routes.homes,22);
 assert(s.waterfront.confluence.some(c=>c.to.length===3&&c.from.length===3&&c.after.cost<c.before.cost));
 assert(s.waterfront.contours.some(c=>['river','lake'].includes(c.kind)&&c.homes));
 const h=nwMountainHost();h.open(city.bytes);
 const w=h.view().document.project.world;
 assert.equal(w.relations.filter(r=>r.kind==='access-binding').length,72);
 const other=nwMountainHost();other.open(h.save());assert.deepEqual(other.view().document.project.world,w);
});
