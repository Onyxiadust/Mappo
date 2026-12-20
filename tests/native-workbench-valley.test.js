import test from 'node:test';
import assert from 'node:assert/strict';
import {nwCreateEditorHost as nwMountainHost} from '../src/native/engine/preview-host.js';
import {nwEncodeNativeDocument as domainBytes} from '../src/native/engine/world-archive.js';
import {nwPlanningGround,nwPlanCapacity,nwReserveProperties,nwPlanningBlocks} from '../src/native/planning-ground.js';
import {NW_LIMITS as ruLimits} from '../src/native/engine/world-structure.js';

test('Inhabited valley | dry lake frontage, occupied approaches and curved mountain streets',async()=>{
 const {nwTownStage:nwStudioTown,nwStudioDefaults,nwInhabitedDefaults,nwCheckStudioPreset}=await import('../src/native/preview-generation.js');
 const p={...nwStudioDefaults(),formatVersion:44,townVersion:1,landscape:{...nwInhabitedDefaults(),seed:48}};
 for(const inhabitedValley of [false,1,undefined])assert.throws(()=>nwCheckStudioPreset({...p,landscape:{...p.landscape,inhabitedValley}}));
 assert.throws(()=>nwCheckStudioPreset({...p,formatVersion:43}));
 const a=nwStudioTown(p),host=nwMountainHost();host.open(a.bytes);
 const again=nwMountainHost();again.open(host.save());
 const w=again.view().document.project.world,es=new Map(w.entities.map(e=>[e.id,e]));
 assert.deepEqual(w,host.view().document.project.world);
 const lakes=w.entities.filter(e=>e.kind==='waterBody'&&e.payload.name.startsWith('Highland lake'));
 assert(lakes.length>0&&lakes.length<=2);
 const {nwPlanningGround}=await import('../src/native/planning-ground.js');
 const ground=nwPlanningGround(w);
 const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
 const doors=w.entities.filter(e=>e.kind==='building'&&e.payload.functionalClass!=='decorative').map(({geometry:{transform:{x,y}}})=>({x,y}));
 assert.equal(doors.length,72);assert(doors.every(p=>!ground.at(p).wet));
 assert(doors.some(p=>ground.at(p).heightMm>0&&lakes.some(e=>e.geometry.polygons[0].outer.some(v=>dist(p,v)<=35))));
 const s=a.settlers;
 assert.equal(s.routes.homes,22);assert.equal(s.repair.isolated,0);
 assert(s.waterfront.contours.some(({line:[a,b,c],homes,kind})=>kind==='foothill'&&homes&&dist(a,b)+dist(b,c)>100));
 assert(s.districts.some(d=>{
  const e=es.get(d.road),a=es.get(e.payload.startId).geometry.position,b=es.get(e.payload.endId).geometry.position;
  return e.geometry.interior.some(v=>Math.abs((b.x-a.x)*(v.y-a.y)-(b.y-a.y)*(v.x-a.x))>2*dist(a,b));
 }));
 // A flared valley parcel formerly blocked the coastal descent after
 // changing the valley inset. Exercise the same settings as the browser.
 const coast=nwStudioTown({...p,landscape:{...nwInhabitedDefaults(),form:'coast',
  civicCenter:'river',roadGrade:18,hillside:25,valleyInset:80}});
 const check=nwMountainHost();check.open(coast.bytes);
 assert.deepEqual(coast.settlers.placed,{valley:47,terrace:18,summit:7});
 assert.equal(coast.settlers.routes.homes,25);
 assert(coast.settlers.routes.grade<=18);
});

test('Living streets | river infill, high street contours and driveway-free courtyard wings',async()=>{
 const {nwTownStage:nwStudioTown,nwStudioDefaults,nwLivingStreetDefaults,nwInhabitedDefaults,nwCheckStudioPreset}=await import('../src/native/preview-generation.js');
 const p={...nwStudioDefaults(),formatVersion:45,townVersion:1,landscape:{...nwLivingStreetDefaults(),form:'alpine',seed:44}};
 for(const livingStreets of [false,1,undefined])assert.throws(()=>nwCheckStudioPreset({...p,landscape:{...p.landscape,livingStreets}}));
 assert.throws(()=>nwCheckStudioPreset({...p,formatVersion:44}));
 function run(recipe){
  const a=nwStudioTown(recipe),h=nwMountainHost();h.open(a.bytes);
  const reopened=nwMountainHost();reopened.open(h.save());
  const w=reopened.view().document.project.world;
  assert.deepEqual(w,h.view().document.project.world);
  const bindings=new Set(w.relations.filter(r=>r.kind==='access-binding').map(r=>r.sourceId));
  const buildings=w.entities.filter(e=>e.kind==='building');
  const wings=buildings.filter(e=>e.payload.functionalClass==='decorative');
  assert.equal(buildings.length-wings.length,72);
  for(const e of buildings)assert.equal(bindings.has(e.id),!wings.includes(e));
  assert.equal(a.settlers.routes.homes,22);
  assert.deepEqual(a.settlers.placed,{valley:50,terrace:15,summit:7});
  const upper=new Set(a.settlers.districts.map(d=>d.road));
  return {land:w.entities.filter(e=>['terrainBand','waterBody'].includes(e.kind)).map(e=>e.geometry),
   bends:w.entities.filter(e=>upper.has(e.id)).map(e=>e.geometry.interior),
   upperWings:a.settlers.architecture.household.properties.length,near:a.settlers.waterfront.doors.length};
 }
 const old=run({...p,formatVersion:44,landscape:{...nwInhabitedDefaults(),form:'alpine',seed:44}});
 const current=run(p);
 assert.deepEqual(current.land,old.land);assert.notDeepEqual(current.bends,old.bends);
 assert(current.upperWings>old.upperWings);assert(current.near>old.near);
});

test('Living mountains | rebuild detached terrain, protect access and retain constrained worlds',async()=>{
 const {nwTownStage:nwStudioTown,nwStudioDefaults,nwReconstructionDefaults,nwCheckStudioPreset}=await import('../src/native/preview-generation.js');
 const p={...nwStudioDefaults(),formatVersion:46,townVersion:1,landscape:nwReconstructionDefaults()};
 for(const reconstruct of [false,1,undefined])assert.throws(()=>nwCheckStudioPreset({...p,landscape:{...p.landscape,reconstruct}}));
 assert.throws(()=>nwCheckStudioPreset({...p,formatVersion:45}));
 const snapshot=JSON.stringify(p);
 const a=nwStudioTown(p),r=a.settlers.reconstruction;
 assert.equal(JSON.stringify(p),snapshot);
 assert.equal(r.choice,'Rebuilt slopes');
 assert(r.alternative.both>r.initial.both&&r.alternative.score>r.initial.score);
 assert.equal(a.settlers.routes.homes,22);
 assert.deepEqual(a.settlers.placed,{valley:50,terrace:15,summit:7});
 const host=nwMountainHost();host.open(a.bytes);
 const w=host.view().document.project.world;
 const waters=w.entities.filter(e=>e.kind==='waterBody'&&e.payload.name.startsWith('Terrace lake '));
 assert.equal(waters.length,a.settlers.shore);assert(waters.length>0);
 const served=new Set(w.relations.filter(e=>e.kind==='access-binding').map(e=>e.sourceId));
 for(const e of w.entities)if(e.kind==='building')assert.equal(served.has(e.id),e.payload.functionalClass==='access-required');
 const locked=nwStudioTown({...p,locks:{buildings:p.seed}});
 assert.equal(locked.settlers.reconstruction.attempted,false);
 const other=nwMountainHost();other.open(locked.bytes);
 const bands=world=>world.entities.filter(e=>e.kind==='terrainBand').map(e=>e.geometry);
 assert.notDeepEqual(bands(other.view().document.project.world),bands(w));
 other.open(host.save());assert.deepEqual(other.view().document.project.world,w);
});

test('Mountain architects | occupied rims, short bends and graded shortcuts',async()=>{
 const {nwTownStage:nwStudioTown,nwStudioDefaults,nwMountainArchitectDefaults,nwCheckStudioPreset}=await import('../src/native/preview-generation.js');
 const p={...nwStudioDefaults(),formatVersion:47,townVersion:1,landscape:{...nwMountainArchitectDefaults(),seed:46,form:'coast'}};
 for(const architectShelves of [false,1,undefined])assert.throws(()=>nwCheckStudioPreset({...p,landscape:{...p.landscape,architectShelves}}));
 assert.throws(()=>nwCheckStudioPreset({...p,formatVersion:46}));
 const snapshot=JSON.stringify(p),city=nwStudioTown(p);
 assert.equal(JSON.stringify(p),snapshot);
 const h=nwMountainHost();h.open(city.bytes);
 const w=h.view().document.project.world,E=new Map(w.entities.map(e=>[e.id,e]));
 const s=city.settlers,ds=new Map(s.districts.map(d=>[d.road,d]));
 assert.equal(s.total,72);assert.equal(s.routes.homes,22);
 assert(s.shelves.edges.length>0&&s.shelves.links.length>0);
 for(const r of s.shelves.edges){
  assert.equal(ds.get(r.road).support,r.band);
  const loop=E.get(r.band).geometry.polygons[0].outer;
  for(const v of r.face)assert(loop.some(t=>t.x===v.x&&t.y===v.y));
 }
 for(const l of s.shelves.links){
  const e=E.get(l.id);
  assert.equal(e.payload.class,'ramp');assert.equal(e.payload.rights,'public');
  assert.equal(E.get(ds.get(l.from).support).payload.parentId,ds.get(l.to).support);
  assert(l.length*1.18<=l.old&&l.grade<=p.landscape.roadGrade);
 }
 const other=nwMountainHost();other.open(h.save());assert.deepEqual(other.view().document.project.world,w);
});

test('Architectural reclamation | yard-aware bends and independent upper wings',async()=>{
 const {nwTownStage:nwStudioTown,nwStudioDefaults,nwReclamationDefaults,nwCheckStudioPreset}=await import('../src/native/preview-generation.js');
 const p={...nwStudioDefaults(),formatVersion:48,townVersion:1,landscape:{...nwReclamationDefaults(),seed:44,form:'alpine'}};
 for(const reclaimYards of [false,1,undefined])assert.throws(()=>nwCheckStudioPreset({...p,landscape:{...p.landscape,reclaimYards}}));
 assert.throws(()=>nwCheckStudioPreset({...p,formatVersion:47}));
 const snapshot=JSON.stringify(p),city=nwStudioTown(p),s=city.settlers;
 assert.equal(JSON.stringify(p),snapshot);
 assert.equal(s.total,72);assert.equal(s.routes.homes,22);
 assert(s.districts.some(d=>d.yardScore>0));
 assert(!s.shelves.fallback);
 const h=nwMountainHost();h.open(city.bytes);
 const w=h.view().document.project.world,E=new Map(w.entities.map(e=>[e.id,e]));
 const wings=s.architecture.household.properties;
 // The previous alpine plan fit nine wings across three principal forms.
 assert(wings.length>9&&Object.keys(s.architecture.forms).length>3);
 for(const a of wings){
  assert.equal(E.get(a.id).payload.functionalClass,'decorative');
  assert.equal(a.pathId,null);
  assert(!w.relations.some(r=>r.kind==='access-binding'&&r.sourceId===a.id));
  assert(w.relations.some(r=>r.kind==='access-binding'&&r.sourceId===a.principalId));
 }
 const other=nwMountainHost();other.open(h.save());assert.deepEqual(other.view().document.project.world,w);
});

test('Great consolidation | occupied hillside branch and closer neighborhoods',async()=>{
 const {nwTownStage:nwStudioTown,nwStudioDefaults,nwConsolidationDefaults,nwCheckStudioPreset}=await import('../src/native/preview-generation.js');
 const p={...nwStudioDefaults(),formatVersion:49,townVersion:1,landscape:{...nwConsolidationDefaults(),seed:47,form:'alpine'}};
 for(const consolidate of [false,1,undefined])assert.throws(()=>nwCheckStudioPreset({...p,landscape:{...p.landscape,consolidate}}));
 assert.throws(()=>nwCheckStudioPreset({...p,formatVersion:48}));
 const snapshot=JSON.stringify(p),city=nwStudioTown(p),s=city.settlers;
 assert.equal(snapshot,JSON.stringify(p));assert.equal(s.total,72);assert.equal(s.routes.homes,22);
 const {before,after,moves}=s.waterfront.consolidation;
 assert(moves.length>0&&after.cost<before.cost&&after.groups<=before.groups);
 const branch=s.waterfront.contours.find(c=>c.kind==='hillside'&&c.homes>0);
 assert(branch);
 const h=nwMountainHost();h.open(city.bytes);
 const w=h.view().document.project.world,E=new Map(w.entities.map(e=>[e.id,e]));
 const road=w.entities.find(e=>e.kind==='road'&&e.geometry.interior.some(p=>p.x===branch.line[1].x&&p.y===branch.line[1].y));
 assert.equal(road.payload.rights,'public');
 const ends=new Set(w.relations.filter(r=>r.kind==='connection'&&r.targetId===road.id).map(r=>r.sourceId));
 const doors=w.relations.filter(r=>r.kind==='access-binding');
 assert.equal(doors.length,72);
 assert(doors.some(r=>ends.has(r.targetId)));
 const points=doors.map(r=>E.get(r.sourceId).geometry.transform),seen=new Set([points[0]]);
 for(const a of seen)for(const b of points)if(Math.hypot(a.x-b.x,a.y-b.y)<=70)seen.add(b);
 assert.equal(seen.size,72);
 const other=nwMountainHost();other.open(h.save());assert.deepEqual(other.view().document.project.world,w);
});

test('Reformation | geography rolls, held seeds and earlier portable recipes',async()=>{
 const {nwRollWorld,nwStudioDefaults,nwStudioLayers,nwCheckStudioPreset,nwRiverlandsDefaults}=await import('../src/native/preview-generation.js');
 const {nwRiverDefaults}=await import('../src/native/river-town.js');
 for(const [i,form] of ['valley','coast','alpine'].entries()){
  const values=[i,41,71,12],p=nwRollWorld(nwStudioDefaults(),{},true,()=>values.shift());
  assert.equal(p.landscape.form,form);assert.equal(p.formatVersion,58);
  assert.deepEqual([p.landscape.seed,p.landscape.waterSeed,p.seed],[41,71,12]);
  nwCheckStudioPreset(JSON.parse(JSON.stringify(p)));
  const before=structuredClone(p);
  nwRollWorld(p,{land:true,water:true,town:true},true,()=>assert.fail('Locked seed changed'));
  assert.deepEqual(p,before);
  for(const key of ['land','water','town']){
   const next=structuredClone(before),expected=structuredClone(before);
   if(key==='town')expected.seed=123;
   else expected.landscape[key==='land'?'seed':'waterSeed']=123;
   nwRollWorld(next,{land:key!=='land',water:key!=='water',town:key!=='town'},false,()=>123);
   assert.deepEqual(next,expected);
  }
  p.locks=Object.fromEntries(nwStudioLayers.map(k=>[k,12]));
  nwRollWorld(p,{land:true},true,()=>456);
  assert.equal(p.seed,12);assert.equal(p.landscape.waterSeed,456);assert.deepEqual(p.locks,Object.fromEntries(nwStudioLayers.map(k=>[k,12])));
 }
 for(const [version,landscape] of [[19,nwRiverDefaults()],[57,nwRiverlandsDefaults()]]){
  const p={...nwStudioDefaults(),formatVersion:version,townVersion:1,landscape};
  const keys=Object.keys(landscape);
  nwRollWorld(p,{},true,()=>44);
  assert.equal(p.formatVersion,version);assert.deepEqual(Object.keys(p.landscape),keys);
  nwCheckStudioPreset(p);
 }
});

test('Formation of Earth | land-only profiles, bounds, replay and editable height history',async()=>{
 const {nwEarthPreset,nwEarthTypes}=await import('../src/native/earth.js');
 const {nwMountainWorld,nwMountainBands,nwMountainRecipe,nwRollLandscape}=await import('../src/native/mountains.js');
 const base=nwEarthPreset();
 for(const form of Object.keys(nwEarthTypes)){
  const p={...base,form},a=nwMountainWorld(p);
  assert.deepEqual(nwMountainBands(JSON.parse(JSON.stringify(p))),a.bands);
  assert.equal(a.bands.length===0,form==='flat');
  assert.equal(a.summary.seeds.water,null);assert.equal(a.summary.seeds.civilization,null);
  assert.equal(a.planning.counts.buildings+a.planning.counts.roads+a.planning.counts.waters,0);
  assert(a.bands.every(b=>b.outer.every(v=>Math.abs(v.x)<=p.width/2&&Math.abs(v.y)<=p.height/2)));
  const host=nwMountainHost();host.open(a.bytes);
  const w=host.view().document.project.world;
  assert(w.entities.every(e=>e.kind==='terrainBand'));
  if(form==='mountains'){
   assert(a.bands.filter(b=>b.parent===null).length>=2);
   const leaf=a.plan.areas.at(-1),height=h=>h.view().plan.areas.find(e=>e.id===leaf.id).heightMm;
   const edit=host.previewLand({operation:'terrain-height',targetId:leaf.id,deltaMm:13000});
   host.applyMove(edit,edit.effects.map(e=>e.id));
   assert.equal(height(host),leaf.heightMm+3000);
   host.undo();assert.equal(height(host),leaf.heightMm);host.redo();
   const fresh=nwMountainHost();fresh.open(host.save());assert.equal(height(fresh),leaf.heightMm+3000);
  }
 }
 const p={...base,form:'mixed',seed:17,roughness:100,width:6000,height:240};
 const a=nwMountainBands(p),b=nwMountainBands({...p,intensity:'high'});
 assert(a.some(v=>v.deltaMm<0));assert.deepEqual(a.map(v=>v.outer),b.map(v=>v.outer));
 assert(a.every((v,i)=>b[i].deltaMm===2*v.deltaMm));
 assert.throws(()=>nwRollLandscape({...base,locked:true}));
 assert.notEqual(nwRollLandscape(base).seed,base.seed);
 for(const bad of [{width:1},{height:6001},{roughness:101},{seed:-1},{form:'river'},{intensity:3},{target:20},{locked:1}]){
  assert.throws(()=>nwMountainRecipe({...base,...bad}));
 }
});

test('Royal Cartographers | terrain preferences preserve neutral contours and integral elevations',async()=>{
 const {nwEarthPreset,nwEarthTypes}=await import('../src/native/earth.js');
 const {nwMountainBands}=await import('../src/native/mountains.js');
 for(const form of Object.keys(nwEarthTypes)){
  const p={...nwEarthPreset(),form};
  assert.deepEqual(nwMountainBands(p,{height:0,cluster:0,steepness:0,peaks:0}),nwMountainBands(p));
  for(const v of [-100,100]){
   const bands=nwMountainBands(p,{height:v,cluster:v,steepness:v,peaks:v});
   assert.equal(bands.length===0,form==='flat',form);
   assert(bands.every(b=>Number.isInteger(b.deltaMm)));
  }
 }
});

test('Royal Cartographers | each hydrology preference changes a fixed survey and replays',async()=>{
 const {nwEarthPreset}=await import('../src/native/earth.js');
 const {nwWaterways}=await import('../src/native/waterways.js');
 const p={...nwEarthPreset(),form:'flat',formatVersion:17,water:{mode:'mixed',width:8,density:'exact',count:4,
  lakes:4,coasts:0,seed:42,locked:false,shore:'natural'}};
 for(const key of ['length','winding','branching','lakeSize','lakePosition']){
  const read=value=>nwWaterways(p,[],{[key]:value}).waters;
  assert.deepEqual(read(0),nwWaterways(p,[]).waters);
  assert.notDeepEqual(read(-100),read(100),key);
  assert.deepEqual(read(65),read(65));
 }
});

test('Royal Cartographers | v30 replays an adjusted regional plan without changing its base',async()=>{
 const {nwEarthPreset}=await import('../src/native/earth.js');
 const {nwWorldPreset,nwMountainWorld,nwRollLandscape,nwMountainBands}=await import('../src/native/mountains.js');
 const base={...nwEarthPreset(),formatVersion:28,baseVersion:15,wildBase:26,stage:20,
  regionPlan:{count:3,pin:null,seed:42,locked:false},wild:{seed:42,cover:75,farms:48}};
 const adjustments={height:20,steepness:10,cluster:30,peaks:60,treeDensity:-30,groveSize:40,joining:55,
  spacing:35,sizes:10,links:40,crossings:25};
 const tuned={...base,formatVersion:30,tuningBase:28,adjustments};
 assert.deepEqual(nwWorldPreset(base),base);
 assert.deepEqual(nwWorldPreset(tuned),tuned);
 assert.deepEqual(nwRollLandscape(tuned,'civilization').adjustments,adjustments);
 assert.throws(()=>nwWorldPreset({...base,adjustments}));
 for(const invalid of [{},{bad:10},{height:101},{spacing:'5'},{height:0},{links:3},null]){
  assert.throws(()=>nwWorldPreset({...tuned,adjustments:invalid}));
 }
 for(const tuningBase of [14,30,1e9])assert.throws(()=>nwWorldPreset({...tuned,tuningBase}));
 const a=nwMountainWorld(tuned),b=nwMountainWorld(JSON.parse(JSON.stringify(a.recipe)));
 assert.deepEqual(a.recipe,tuned);
 assert.deepEqual(nwMountainBands(tuned),a.bands);
 assert.deepEqual(a.summary.regionPlan,b.summary.regionPlan);
 assert.deepEqual(a.summary.highways,b.summary.highways);
 assert.deepEqual(a.summary.wild,b.summary.wild);
});

test('RV3-09 | full frontage survives a density change and cannot be mutated through the returned archive',async()=>{
 const {nwEarthPreset}=await import('../src/native/earth.js');
 const {nwMountainWorld}=await import('../src/native/mountains.js');
 const {nwStreetParcels}=await import('../src/native/street-parcels.js');
 const regionPlan={count:3,pin:null,seed:42,locked:false,streetSeed:42};
 const network=nwMountainWorld({...nwEarthPreset(),formatVersion:21,baseVersion:15,regionPlan});
 const cache={};
 const build=density=>nwStreetParcels(network,{...network.recipe,formatVersion:23,
  regionPlan:{...regionPlan,parcelSeed:42,density:{0:density}}},cache);
 const first=build(100),counts=first.summary.parcels.counts.slice(),bytes=first.bytes.slice();
 assert(counts.every(n=>n>0));
 assert.equal(first.planning,cache.full.planning);
 first.bytes.fill(0);first.summary.parcels.counts.fill(0);first.summary.parcels.eligible.fill(0);
 const partial=build(50);
 assert.notEqual(partial.planning,cache.full.planning);
 assert.deepEqual(partial.summary.parcels.counts,counts.map(n=>Math.round(n/2)));
 assert.deepEqual(partial.summary.parcels.eligible,counts);
 const restored=build(100);
 assert.equal(restored.planning,cache.full.planning);
 assert.deepEqual(restored.bytes,bytes);
 assert.deepEqual(restored.summary.parcels.counts,counts);
});

test('RV3-13 | hillside route groups validate the completed network and expire on return or error',async()=>{
 const {nwTryMountainNetwork}=await import('../src/native/mountain-roads.js');
 const {nwEmptyProject}=await import('../src/native/engine/world-structure.js');
 const ns='1'.repeat(32),id=n=>'e:'+ns+':'+n;
 const fixture=()=>{
  const project=nwEmptyProject('2'.repeat(32),ns,'Road trial'),w=project.world;
  w.allocation.namespaces[0].highWater=6;
  w.entities=[0,20,40,60].map((x,i)=>({id:id(i+1),kind:'junction',origin:'generated',geometry:{kind:'point',position:{x,y:0,z:0}},payload:{}}));
  for(const n of [1,3])w.entities.push({id:id(n===1?5:6),kind:'road',origin:'generated',geometry:{kind:'path',interior:[]},payload:{startId:id(n),endId:id(n+1),class:'ordinary',rights:'public',width:3}});
  return project;
 };
 for(const conflict of [false,true]){
  const project=fixture(),w=project.world;
  let expired;
  const run=connect=>connect(project,{districts:[{road:id(6),center:{x:50,y:0},height:0,homes:1}]},10,[],false,false,false,{regionalWorld:true,support:new Map(),fixedCount:6});
  const result=nwTryMountainNetwork(project,connect=>{
   expired=connect;
   const routes=run(connect);
   assert.equal(routes.paths.length,1);
   if(conflict){
    const road=structuredClone(w.entities.at(-1));
    road.id=id(++w.allocation.namespaces[0].highWater);
    w.entities.push(road);
   }
   return routes;
  });
  assert.equal(result===null,conflict);
  assert.throws(()=>run(expired),/Invalid regional road trial/);
  assert.throws(()=>nwTryMountainNetwork(project,connect=>{expired=connect;throw Error('cancelled');}),/cancelled/);
  assert.throws(()=>run(expired),/Invalid regional road trial/);
 }
});

test('RV3-14 | private regional drafts reject broken road endpoints before editor admission',async()=>{
 const {nwCheckRegionalDraft}=await import('../src/native/generation-foundation.js');
 const {nwEmptyProject}=await import('../src/native/engine/world-structure.js');
 const ns='1'.repeat(32),id=n=>'e:'+ns+':'+n;
 const project=nwEmptyProject('2'.repeat(32),ns,'Regional trial'),w=project.world;
 w.allocation.namespaces[0].highWater=4;
 w.entities=[0,20].map((x,i)=>({id:id(i+1),kind:'junction',origin:'generated',geometry:{kind:'point',position:{x,y:0,z:0}},payload:{}}));
 const road={id:id(3),kind:'road',origin:'generated',geometry:{kind:'path',interior:[]},payload:{startId:id(1),endId:id(2),class:'ordinary',rights:'public',width:3}};
 w.entities.unshift(road);
 for(const formatVersion of [28,30]){
  const check=()=>nwCheckRegionalDraft(project,{formatVersion});
  const before=structuredClone(project);
  check();
  assert.deepEqual(project,before);
  road.payload.endId=id(4);
  assert.throws(check);
  road.payload.endId=id(2);
  check();
 }
});

test('RV3-15 | roadside and hillside finishing publishes one coherent editable world',async()=>{
 const {nwEarthPreset}=await import('../src/native/earth.js');
 const {nwMountainWorld}=await import('../src/native/mountains.js');
 const {NW_ARCHITECT_DEFAULTS}=await import('../src/native/architecture-rules.js');
 const {rv2Recipe}=await import('../scripts/development/rv2-recipes.mjs');
 const {wild,wildBase,...recipe}=rv2Recipe('medium',nwEarthPreset,NW_ARCHITECT_DEFAULTS);
 const city=nwMountainWorld({...recipe,formatVersion:wildBase});
 assert(city.summary.towns.infill.count>0);
 const host=nwMountainHost();
 host.open(city.bytes);
 const {document,plan}=host.view(),world=document.project.world;
 assert.deepEqual(plan,city.plan);
 assert.deepEqual(document.canvas,city.propertyCanvas);
 assert.equal(world.id,city.worldId);
 const buildings=world.entities.filter(e=>e.kind==='building');
 assert.equal(buildings.length,city.planning.counts.buildings);
 assert.deepEqual(new Map(buildings.filter(e=>e.payload.label).map(e=>[e.id,e.payload.label])),city.propertyLabels);
 const reopened=nwMountainHost();reopened.open(host.save());
 assert.deepEqual(reopened.view().document.project,document.project);
});

test('RGEO-22B | generated homes, parcels, roads, vegetation and river banks respect the frame',async()=>{
 const {nwMountainWorld}=await import('../src/native/mountains.js');
 const {nwEarthPreset}=await import('../src/native/earth.js');
 const {NW_ARCHITECT_DEFAULTS}=await import('../src/native/architecture-rules.js');
 const {rv2Recipe}=await import('../scripts/development/rv2-recipes.mjs');
 const {nwClassifyOccupiedArea}=await import('../src/native/engine/world-geometry.js');
 const recipe=rv2Recipe('small',nwEarthPreset,NW_ARCHITECT_DEFAULTS);
 const city=nwMountainWorld(recipe);
 const {plan,document}=nwMountainHost().open(city.bytes);
 const inside=(q,r=0)=>Math.abs(q.x)+r<=recipe.width/2&&Math.abs(q.y)+r<=recipe.height/2;
 const land=plan.areas.find(a=>a.kind==='settlement');
 const links=new Map(document.project.world.relations.filter(r=>r.kind==='admin-owner').map(r=>[r.sourceId,r.targetId]));
 const homes=new Set(document.project.world.entities.filter(e=>e.kind==='building'&&e.payload.functionalClass==='access-required').map(e=>e.id));
 let owned=0;
 for(const area of plan.areas){
  for(const part of area.polygons)assert(part.outer.every(q=>inside(q)));
  if(!['building','parcel'].includes(area.kind))continue;
  let id=area.id;
  while(links.has(id))id=links.get(id);
  if(id!==land.id)continue;
  if(homes.has(area.id))owned++;
  assert.equal(nwClassifyOccupiedArea(area.polygons,land.polygons),'contained');
 }
 assert(owned>0);
 for(const line of [...plan.roads,...plan.paths])assert(line.points.every(q=>inside(q,line.width/2)));
 for(const tree of city.wilderness.instances)assert(inside(tree,tree.radius));
 // RGEO-24E · Stage one segment against the same generated world, then
 // verify both its portable palette binding and the surrounding network.
 const {nwStudioEditRoad}=await import('../src/native/mountains.js');
 const road=plan.roads.find(r=>!r.incline&&r.points.length===2);
 const settings={width:2.2,curve:10,type:'ordinary',surface:'earth'};
 const original=city.bytes.slice(),edited=nwStudioEditRoad(city,road.id,settings);
 const opened=nwMountainHost().open(edited.bytes);
 const changed=opened.plan.roads.find(r=>r.id===road.id);
 assert.equal(changed.width,settings.width);
 assert.equal(changed.points.length,5);
 assert.deepEqual([changed.points[0],changed.points.at(-1)],road.points);
 const other=p=>p.roads.filter(r=>r.id!==road.id);
 assert.deepEqual(other(opened.plan),other(plan));
 assert.deepEqual(opened.plan.junctions,plan.junctions);
 assert.deepEqual(opened.plan.areas,plan.areas);
 const linksOf=d=>d.project.world.relations.map(r=>[r.id,r.sourceId,r.targetId]);
 assert.deepEqual(linksOf(opened.document),linksOf(document));
 const tone=d=>d.palette.objects.find(o=>o.targetId===road.id)?.bindings[0];
 assert.equal(tone(opened.document).recipeKey,'earth');
 assert.deepEqual(edited.wilderness.palette,opened.document.palette);
 const reset=nwStudioEditRoad(edited,road.id,{...settings,width:road.width,curve:0,surface:'auto'});
 const restored=nwMountainHost().open(reset.bytes);
 assert.deepEqual(restored.plan.roads,plan.roads);
 assert.deepEqual(restored.document.palette,document.palette);
 assert.equal(reset.roadSettings.size,0);
 assert.throws(()=>nwStudioEditRoad(city,road.id,{...settings,type:'ramp'}),/Invalid road/);
 assert.throws(()=>nwStudioEditRoad(city,road.id,{...settings,width:0}),/Invalid road/);
 assert.deepEqual(city.bytes,original);
 const ramp=plan.roads.find(r=>r.incline==='ramp');
 const foot=nwStudioEditRoad(city,ramp.id,{width:ramp.width,curve:50,type:'footRamp',surface:'auto'});
 assert.equal(foot.plan.roads.find(r=>r.id===ramp.id).incline,'footRamp');
});

test('RGEO-22B | diagonal outlet terminates at the edge and road width counts',async()=>{
 const {nwBoundRiver,nwCheckWorldBox}=await import('../src/native/world-bounds.js');
 const {nwConstructRiverBanks}=await import('../src/native/engine/world-water.js');
 const {nwCreateStructureMeter}=await import('../src/native/engine/world-structure.js');
 const p={width:240,height:240};
 const river=nwConstructRiverBanks([{x:0,y:0},{x:120,y:60}],12);
 const bank=nwBoundRiver(river,p,nwCreateStructureMeter());
 assert(river.polygons[0].outer.some(v=>v.x>120));
 assert.equal(Math.max(...bank.polygons[0].outer.map(v=>v.x)),120);
 const path={kind:'accessPath',geometry:{kind:'freePath',points:[{x:100,y:0},{x:119.9,y:0}]},payload:{width:1}};
 assert.throws(()=>nwCheckWorldBox({entities:[path]},p),/boundary/);
 path.geometry.points[1].x=119.5;
 nwCheckWorldBox({entities:[path]},p);
});

test('RGEO-22C/D | Stress keeps roadside architecture and connects the full hillside request',async()=>{
 const {nwEarthPreset}=await import('../src/native/earth.js');
 const {nwMountainWorld}=await import('../src/native/mountains.js');
 const {NW_ARCHITECT_DEFAULTS}=await import('../src/native/architecture-rules.js');
 const {rv2Recipe}=await import('../scripts/development/rv2-recipes.mjs');
 const city=nwMountainWorld(rv2Recipe('stress',nwEarthPreset,NW_ARCHITECT_DEFAULTS));
 const {infill}=city.summary.towns;
 assert.equal(infill.reason,undefined);
 assert(infill.count>0&&infill.wings>0);
 const host=nwMountainHost(),{document}=host.open(city.bytes);
 const {entities}=document.project.world;
 const buildings=entities.filter(e=>e.kind==='building');
 assert.equal(entities.filter(e=>e.kind==='settlement').length,20);
 assert(buildings.length>=1139);
 assert(city.summary.buildings.count>=716);
 assert.equal(buildings.length,city.summary.buildings.count+city.summary.buildings.wings);
 const {upper}=city.summary.towns;
 for(const town of entities.filter(e=>e.kind==="settlement"))assert(town.geometry.polygons[0].outer.length<=16);
 assert.deepEqual(upper.request,{terrace:60,summit:28});
 assert.deepEqual(upper.unmet,{terrace:0,summit:0});
 assert.equal(upper.counts.reduce((sum,n)=>sum+n,0),88);
 assert(city.summary.buildings.count>=734+60);
 const ground=nwPlanningGround(document.project.world);
 const parents=new Set(ground.bands.map(b=>b.payload.parentId));
 const access=new Set(document.project.world.relations.filter(r=>r.kind==='access-binding').map(r=>r.sourceId));
 let terraces=0;
 for(const b of buildings){
  if(b.payload.functionalClass!=='access-required')continue;
  const {x,y}=b.geometry.transform,site=ground.at({x,y});
  if(site.heightMm>0&&parents.has(site.bandId)){
   assert(!site.wet&&access.has(b.id));
   terraces++;
  }
 }
 assert(terraces>=60);
 assert.deepEqual(nwMountainHost().open(host.save()).document.project,document.project);
});

test('RGEO-23 | a generated L-shaped settlement keeps a broad inward bend and few handles',async()=>{
 const {nwCreateStructureMeter}=await import("../src/native/engine/world-structure.js");
 const {nwFitWorldOutlines}=await import('../src/native/world-bounds.js');
 const {nwGeometryPointLocation,nwClassifyOccupiedArea}=await import('../src/native/engine/world-geometry.js');
 const box=(l,b,r,t)=>({kind:'area',z:0,polygons:[{outer:[{x:l,y:b},{x:r,y:b},{x:r,y:t},{x:l,y:t}],holes:[]}]});
 const town={id:'s:1',kind:'settlement',geometry:box(-10,-10,130,130)};
 const lots=[box(0,0,120,20),box(0,21,20,120)].map((geometry,i)=>({geometry,id:'lot:'+i,kind:'parcel'}));
 const world={entities:[town,...lots],relations:lots.map(e=>({kind:'admin-owner',sourceId:e.id,targetId:town.id}))};
 const city={summary:{regionPlan:{centers:[{id:1,x:10,y:10}]}}};
 const p={width:300,height:300};
 assert(nwFitWorldOutlines(world,p,city,null,true));
 const land=world.entities[0].geometry.polygons;
 assert(land[0].outer.length<=16);
 assert.equal(nwGeometryPointLocation({x:65,y:65},land,nwCreateStructureMeter()),'outside');
 for(const lot of lots)assert.equal(nwClassifyOccupiedArea(lot.geometry.polygons,land),'contained');
});

test('RGEO-29A | clipping a street removes its detached spur only when unoccupied',async()=>{
 const {nwTrimLocalStreets}=await import('../src/native/world-bounds.js');
 const node=(id,x)=>({id,kind:'junction',geometry:{position:{x,y:0,z:0}}});
 const road=(id,startId,endId,interior=[])=>({id,kind:'road',payload:{startId,endId,width:4},geometry:{interior}});
 const hub=node('hub',0);
 const rows=[node('a',5),node('b',20),node('c',30),road('main','hub','a'),
  road('exit','a','b',[{x:60,y:0,z:0}]),road('spur','b','c')];
 const streets=new Map(rows.map(e=>[e.id,e])),p={width:100,height:100};
 for(const targetId of ['spur','c']){
  assert.throws(()=>nwTrimLocalStreets(streets,hub,[{sourceId:'home',targetId}],p),/boundary/);
  assert.equal(streets.size,rows.length);
 }
 nwTrimLocalStreets(streets,hub,[],p);
 assert.deepEqual([...streets.keys()],['a','main']);
});

test('RGEO-29B | terrain pruning preserves exact tangent and crossing checks',async()=>{
 const {nwPrepareTerrainBands}=await import('../src/native/engine/world-geometry.js');
 const {nwTerrainDraftSteps}=await import('../src/native/engine/world-terrain.js');
 const prepare=rows=>nwTerrainDraftSteps((function*(){return nwPrepareTerrainBands(rows);})()).next().value;
 const band=(id,r,x,parentId=null)=>({
  id:'e:'+'a'.repeat(32)+':'+id,kind:'terrainBand',origin:'generated',
  payload:{name:'Tier',deltaMm:1000,parentId},
  geometry:{kind:'area',z:0,polygons:[{holes:[],outer:Array.from({length:32},(_,i)=>{
   const angle=i*Math.PI/16;
   return {x:x+r*Math.cos(angle),y:r*Math.sin(angle)};
  })}]}
 });
 const parent=band(1,100,0);
 for(const x of [0,79])prepare([parent,band(2,20,x,parent.id)]);
 for(const x of [80,81,130])assert.throws(()=>prepare([parent,band(2,20,x,parent.id)]),/strictly contained/);
});
