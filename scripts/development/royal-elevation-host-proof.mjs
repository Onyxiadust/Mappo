// Test-only copy of the maintained engine. No runtime opt-in or host override.

import assert from 'node:assert/strict';
import {mkdir,mkdtemp,readFile,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';


export async function verifyTerrainHost(){
 const source=new URL('../../src/native/engine/',import.meta.url);
 const dir=await mkdtemp(join(tmpdir(),'mappo-terrain-'));
 try{
  const closed=join(dir,'closed');await mkdir(closed);
  const inventory=JSON.parse(await readFile(new URL('manifest.json',source),'utf8'));
  await writeFile(join(dir,'package.json'),'{"type":"module"}');
  for(const {name,sha256} of inventory.modules){
   assert.match(name,/^[a-z0-9-]+\.js$/);
   let body=await readFile(new URL(name,source),'utf8');
   assert.equal(createHash('sha256').update(body).digest('hex'),sha256);
   await writeFile(join(dir,name),body);
   if(name==='world-structure.js'){
    assert.match(body,/export const NW_TERRAIN_ADMISSION=true;/);
    body=body.replace('NW_TERRAIN_ADMISSION=true;', 'NW_TERRAIN_ADMISSION=false;');
   }
   await writeFile(join(closed,name),body);
  }
  const previous=name=>import(pathToFileURL(join(closed,name)).href);
  const {nwDecodeNativeDocument:oldDecode,nwEncodeNativeDocument:oldEncode}=await previous('world-archive.js');
  const load=name=>import(pathToFileURL(join(dir,name)).href);
  const {nwEmptyProject,nwCreateStructureMeter}=await load('world-structure.js');
  const {nwEncodeNativeDocument:encode,nwDecodeNativeDocument:decode,NW_ARCHIVE_LIMITS}=await load('world-archive.js');
  const {nwAppearanceDocumentCapabilities:wrap,nwCreateEditorHost}=await load('preview-host.js');
  const {nwValidateGeometry}=await load('world-geometry.js');
  const w='a'.repeat(32),ns='b'.repeat(32),id=n=>'e:'+ns+':'+n;
  const project=nwEmptyProject(w,ns,'Terraces'),entities=project.world.entities;
  const d={format:'mappo-project',formatVersion:1,documentId:'d:'+'c'.repeat(32),appVersion:'0.4.0-dev',createdAt:'2026-11-30T00:00:00.000Z',savedAt:'2026-11-30T00:01:00.000Z',project};
  const flat=oldEncode(d);assert.deepEqual(encode(d),flat);
  for(const [i,deltaMm] of [25000,35000,-20000].entries()){
   const n=i+1,a=i*10,b=100-a;
   entities.push({id:id(n),kind:'terrainBand',origin:'authored',geometry:{kind:'area',z:0,polygons:[{outer:[{x:a,y:a},{x:b,y:a},{x:b,y:b},{x:a,y:b}],holes:[]}]},payload:{name:'Plateau '+n,parentId:i?id(i):null,deltaMm}});
   project.world.allocation.namespaces[0].highWater=n;
  }
  const doc=wrap(d,nwCreateStructureMeter());assert.equal(doc.formatVersion,9);assert.deepEqual(doc.requiredDomains,['mappo.terrain/1']);
  const bytes=encode(doc);assert.deepEqual(encode(decode(bytes).document),bytes);
  assert.throws(()=>oldDecode(bytes),/unsupported portable format/);
  for(const invalid of [d,{...doc,formatVersion:8},{...doc,requiredDomains:[]},{...doc,requiredDomains:['mappo.terrain/2']},{...doc,requiredDomains:['mappo.terrain/1','mappo.terrain/1']},{...doc,requiredDomains:['mappo.terrain/1','mappo.waters/1']}]){
   assert.throws(()=>encode(invalid));assert.throws(()=>decode(new TextEncoder().encode(JSON.stringify(invalid))));
  }
  for(const edit of [p=>p.world.allocation.namespaces[0].highWater=2,p=>p.world.entities[1].payload.parentId=id(3),p=>p.world.entities[2].payload.parentId=null,p=>p.world.entities[0].geometry.z=1,p=>p.world.entities[0].payload.deltaMm=0]){
   const bad=structuredClone(doc);edit(bad.project);assert.throws(()=>encode(bad));
  }
  entities.push({id:id(4),kind:'junction',origin:'authored',geometry:{kind:'point',position:{x:80,y:80,z:0}},payload:{}});
  project.world.allocation.namespaces[0].highWater=4;
  assert.throws(()=>nwValidateGeometry(project),/cliff|unoccupied/);assert.throws(()=>encode(doc),/cliff|unoccupied/);
  assert.throws(()=>decode(new TextEncoder().encode(JSON.stringify(doc))),/cliff|unoccupied/);
  entities[3].geometry.position.x=110;encode(doc);
  entities.splice(0,3);assert.throws(()=>encode(doc));const back=wrap(doc,nwCreateStructureMeter());assert.equal(back.formatVersion,1);assert.deepEqual(encode(back),oldEncode(back));
  const host=nwCreateEditorHost();host.open(flat);
  function edit(i){
   const review=host.previewLand(i);
   const effects=review.effects.map(e=>e.id);
   host.applyMove(review,effects);return effects;
  }
  const beforeOversize=host.view(),historyBeforeOversize=host.history();
  assert.equal(NW_ARCHIVE_LIMITS.bytes,20*1024*1024);
  const oversized=new Uint8Array(NW_ARCHIVE_LIMITS.bytes+1);
  oversized.fill(32);oversized.set(bytes);
  assert.throws(()=>host.open(oversized),e=>e.diagnostic?.code==='INVALID_INPUT'&&e.message.includes('file byte limit'));
  assert.equal(host.view(),beforeOversize);assert.deepEqual(host.history(),historyBeforeOversize);
  const bands=decode(bytes).document.project.world.entities;
  for(const b of bands)edit({operation:'terrain-create',...b.payload,polygons:b.geometry.polygons});
  const rows=()=>host.view().document.project.world.entities;
  const height={operation:'terrain-height',targetId:id(1),deltaMm:30000};
  const review=host.previewLand(height);assert.throws(()=>host.applyMove(review,[id(1)]),/consent/i);
  assert.deepEqual(edit(height),[id(1),id(2),id(3)]);
  host.undo();assert.equal(rows()[0].payload.deltaMm,25000);host.redo();assert.equal(rows()[0].payload.deltaMm,30000);
  const move={operation:'terrain-transform',targetId:id(1),pivotX:50,pivotY:50,dx:10,dy:10,angleDegrees:90,scaleX:2,scaleY:1};
  const originalTree=rows();
  assert.deepEqual(edit(move),[id(1),id(2),id(3)]);
  const moved=rows();
  for(const [index,entity] of moved.entries()){
   const prior=originalTree[index];
   assert.deepEqual(entity.payload,prior.payload);
   for(const [k,{x,y}] of prior.geometry.polygons[0].outer.entries()){
    const point=entity.geometry.polygons[0].outer[k];
    assert(Math.abs(point.x-(110-y))<1e-10&&Math.abs(point.y-(2*x-40))<1e-10);
   }
  }
  host.undo();assert.deepEqual(rows(),originalTree);
  host.redo();assert.deepEqual(rows(),moved);
  assert.throws(()=>edit({operation:'terrain-copy',targetId:id(1),parentId:null,dx:150,dy:0}),/leaf/);
  assert.throws(()=>edit({operation:'terrain-retire',targetId:id(1)}),/leaf/);
  edit({operation:'terrain-retire',targetId:id(3)});host.undo();host.redo();
  const reopened=nwCreateEditorHost();reopened.open(host.save());assert.equal(reopened.view().document.project.world.entities.length,2);
  const second=rows()[1];
  const shape=(x,y,size)=>[{outer:[{x,y},{x:x+size,y},{x:x+size,y:y+size},{x,y:y+size}],holes:[]}];
  edit({operation:'terrain-reshape',targetId:second.id,polygons:shape(35,35,10)});
  const copied=edit({operation:'terrain-copy',targetId:second.id,parentId:id(1),dx:25,dy:0});
  assert.deepEqual(copied,[id(4)]);host.undo();host.redo();
  const out=edit({operation:'terrain-copy',targetId:second.id,parentId:null,dx:300,dy:0});
  assert.equal(rows().find(e=>e.id===out[0]).payload.parentId,null);
  host.undo();
  const copyReview=host.previewLand({...height,deltaMm:40000});
  assert.throws(()=>host.applyMove({...copyReview},copyReview.effects.map(e=>e.id)),/stale/i);
  assert.throws(()=>host.applyMove(copyReview,copyReview.effects.map(e=>e.id)),/stale/i);
  const locked=decode(host.save()).document;
  locked.project.world.policies.locks.push({targetId:id(2),aspect:'geometry'});
  const guard=nwCreateEditorHost();guard.open(encode(locked));
  const before=guard.view();
  assert.throws(()=>guard.previewLand({...height,deltaMm:10}),e=>e.diagnostic.code==='AUTHORITY_RESTRICTION');
  assert.equal(guard.view(),before);
  await writeFile(join(dir,'preview-intelligence.js'),await readFile(new URL('../preview-intelligence.js',source)));
  const {nwCreateRecoverySlot}=await load('preview-intelligence.js');
  const store=new Map(),slot=nwCreateRecoverySlot(()=>({getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)}));
  slot.write(bytes);slot.write(host.save());assert.equal(slot.inspect().valid,2);
  const restored=nwCreateEditorHost();restored.open(slot.read());assert.deepEqual(restored.view().document.project,decode(slot.read()).document.project);
  const fixed=restored.view();
  for(const op of [()=>restored.previewLand({operation:'building-create',minX:30,minY:30,maxX:50,maxY:50,height:5}),()=>restored.previewLand({operation:'create',minX:30,minY:30,maxX:50,maxY:50}),()=>restored.previewRoad({operation:'junction-create',x:60,y:40}),()=>restored.previewLand({operation:'container-create',containerKind:'waterBody',waterKind:'lake',name:'Wet',polygons:shape(33,33,4)})]){
   assert.throws(op,/cliff|unoccupied/);assert.equal(restored.view(),fixed);assert.equal(restored.history().undo,0);
  }
  const far=restored.previewLand({operation:'building-create',minX:300,minY:300,maxX:310,maxY:310,height:3});restored.applyMove(far,far.effects.map(e=>e.id));
  const current=restored.view(),bId=far.effects[0].id;
  assert.throws(()=>restored.previewMove({targetId:bId,dx:-245,dy:-265}),/cliff|unoccupied/);assert.equal(restored.view(),current);
  assert.throws(()=>restored.previewLand({operation:'terrain-create',name:'Under',parentId:null,deltaMm:-2500,polygons:shape(305,305,20)}),/cliff|unoccupied/);assert.equal(restored.view(),current);
  // Real physical commands in the opposite direction, including a deck
  // wider than its carrier. The protected city must survive every refusal.
  {
   const h=nwCreateEditorHost();h.open(flat);
   function commit(r){h.applyMove(r,r.effects.map(e=>e.id));return r.effects[0].id}
   function reject(run){
    const v=h.view(),hist=h.history();
    assert.throws(run,e=>e.diagnostic?.code==='GEOMETRIC_CONFLICT'&&/cliff|unoccupied/.test(e.message));
    assert.equal(h.view(),v);assert.deepEqual(h.history(),hist);
   }
   const rectangle=(x,y,w,h)=>[{outer:[{x,y},{x:x+w,y},{x:x+w,y:y+h},{x,y:y+h}],holes:[]}];
   const terrain=(x,y,w,t)=>h.previewLand({operation:'terrain-create',name:'Plateau',parentId:null,deltaMm:10000,polygons:rectangle(x,y,w,t)});
   h.open(flat);
   const hollow=commit(h.previewLand({operation:'terrain-create',name:'Quarry',parentId:null,deltaMm:-12000,polygons:rectangle(-10,-20,60,60)}));
   commit(h.previewRoad({operation:'road-draw',nodes:[{x:0,y:0},{x:40,y:0}],width:6}));
   const served=h.previewLand({operation:'building-create',minX:15,minY:10,maxX:25,maxY:20,height:3,frontage:'auto'});
   assert.deepEqual(served.effects.map(e=>e.kind).sort(),['access-binding','accessPath','building','connection']);
   commit(served);
   const built=h.view().document.project;
   assert.equal(built.world.entities.find(e=>e.id===hollow).payload.deltaMm,-12000);
   const reopened=nwCreateEditorHost();reopened.open(h.save());assert.deepEqual(reopened.view().document.project,built);
   reject(()=>h.previewLand({operation:'terrain-reshape',targetId:hollow,polygons:rectangle(-50,-50,120,120)}));
   reject(()=>h.previewLand({operation:'container-create',containerKind:'waterBody',waterKind:'lake',name:'Reservoir',polygons:rectangle(-12,8,4,4)}));
   console.log('Kingdom Above functional frontage and depression passed');
   // The same road records feed picking and painting. Verify both material
   // families and the uphill overlay independently of canvas rasterization.
   const {nwDrawNative}=await load('preview-renderer.js');
   function drawRamp(mode,selection=null,hover=null){
    const surfaces=[],arrows=[],walls=[],lights=[];
    const ctx=new Proxy({
     createLinearGradient(x,y,endX,endY){
      const stops=[];lights.push({x,endX,stops});
      return {addColorStop(t,color){stops.push([t,color]);}};
     },
     beginPath(){this.vertices=[];},
     moveTo(x,y){this.vertices.push([x,y]);},
     lineTo(x,y){this.vertices.push([x,y]);},
     stroke(){
      if(this.lineCap==='butt'&&this.vertices.length>2)walls.push(this.vertices);
      if(this.lineCap==='round'&&this.vertices.length>=3&&arrows.at(-1)!==this.vertices)arrows.push(this.vertices);
     }
    },{get:(o,key)=>o[key]??(()=>{})});
    const road={id:'ascent',width:3,points:[{x:-20,y:0},{x:20,y:0}],incline:'ramp',riseMm:5000,grade:12.5};
    const foot={...road,id:'descent',incline:'footRamp',riseMm:-5000};
    const bend={...road,id:'switchback',points:[{x:-20,y:0},{x:10,y:0},{x:10,y:10},{x:-20,y:10}]};
    const plan={roads:mode==='relief'?[road,foot,bend]:[road,foot],paths:[],areas:[],junctions:[],images:[]};
    const carrier=(_ctx,row,kind)=>{surfaces.push([row.id,kind]);return true;};
    nwDrawNative(ctx,plan,{x:0,y:0,zoom:3},200,120,selection,null,hover,null,null,[],null,null,null,null,carrier,false,mode);
    assert(walls.length>0);
    if(mode==='relief'){
     assert(walls[0][3][1]>walls[0][1][1]);
     assert.equal(walls[0][0][1],walls[0].at(-1)[1]);
     assert.deepEqual(lights.slice(0,2).map(l=>Math.sign(l.endX-l.x)),[1,-1]);
     assert.deepEqual(lights[0].stops,lights[1].stops);
     assert(lights[0].stops.length>2);
     // Both turns leave room for a single shaded corner and the return
     // segment continues uphill even as its screen direction reverses.
     const [lower,turn,upper]=lights.slice(2);
     assert(lower.endX<turn.x&&upper.x<turn.x&&upper.endX<upper.x);
     assert.notEqual(lower.stops[1][1],upper.stops[1][1]);
    }else assert.equal(lights.length,0);
    assert(surfaces.length>=2);
    for(const [id,kind] of surfaces)assert.equal(kind,id==='descent'?'path':'road');
    return arrows.map(points=>Math.sign(points[1][0]-points[0][0]));
   }
   assert.deepEqual(drawRamp('relief'),[]);
   assert.deepEqual(drawRamp('cartographic',null,'descent'),[]);
   assert.deepEqual(drawRamp('relief','descent'),[-1]);
   assert.deepEqual(drawRamp('cartographic','ascent'),[1]);
   assert.deepEqual(drawRamp('elevation','ascent'),[1,-1]);
   const shift={operation:'terrain-transform',targetId:hollow,dx:10,dy:-5,pivotX:0,pivotY:0,angleDegrees:0,scaleX:1,scaleY:1};
   const protectedTown=decode(h.save()).document;
   protectedTown.project.world.policies.locks.push({targetId:built.world.entities.find(e=>e.kind==='building').id,aspect:'geometry'});
   const restricted=nwCreateEditorHost();restricted.open(encode(protectedTown));
   const originalView=restricted.view();
   for(const command of [shift,{operation:'terrain-height',targetId:hollow,deltaMm:12000}]){
    assert.throws(()=>restricted.previewLand(command),e=>e.diagnostic.code==='AUTHORITY_RESTRICTION');
    assert.equal(restricted.view(),originalView);
   }
   const lift=h.previewLand(shift);
   assert.deepEqual(lift.effects.map(e=>e.kind).sort(),['accessPath','building','junction','junction','road','terrainBand']);
   commit(lift);
   assert.deepEqual(h.view().document.project.world.relations,built.world.relations);
   h.undo();assert.deepEqual(h.view().document.project,built);

   h.open(flat);
   const terrace=commit(terrain(0,0,100,100));
   const node=(x,y)=>commit(h.previewRoad({operation:'junction-create',x,y}));
   const startId=node(-15,50),endId=node(15,50),otherId=node(-50,50);
   const q={operation:'terrain-ramp',startId,endId,width:2,mode:'road',interior:[]};
   const frozen=h.view(),history=h.history();
   assert.throws(()=>h.previewLand(q),/grade/);
   assert.throws(()=>h.previewLand({...q,endId:otherId}),/adjacent/);
   assert.throws(()=>h.previewLand({...q,mode:'foot',width:32}),/landing|cliff/);
   assert.equal(h.view(),frozen);assert.deepEqual(h.history(),history);
   const limited=decode(h.save()).document;
   limited.project.world.policies.rules.push({targetId:startId,actor:'manual',action:'connect',decision:'deny'});
   const protectedNode=nwCreateEditorHost();protectedNode.open(encode(limited));
   assert.throws(()=>protectedNode.previewLand({...q,mode:'foot'}),e=>e.diagnostic.code==='AUTHORITY_RESTRICTION');
   const walk=commit(h.previewLand({...q,mode:'foot'}));
   assert.equal(h.view().document.project.world.entities.find(e=>e.id===walk).payload.class,'footRamp');
   h.undo();assert.equal(decode(h.save()).document.formatVersion,9);
   const ramp=commit(h.previewLand({...q,interior:[{x:-15,y:70},{x:15,y:70}]}));
   const linked=h.save(),doc=decode(linked).document;
   assert.equal(doc.formatVersion,10);assert.deepEqual(doc.requiredDomains,['mappo.terrain/1','mappo.ramps/1']);
   assert.throws(()=>oldDecode(linked));
   const reader=nwCreateEditorHost();reader.open(linked);assert.deepEqual(reader.view().document.project,doc.project);
   for(const bad of [{...doc,formatVersion:9,requiredDomains:['mappo.terrain/1']},{...doc,requiredDomains:['mappo.terrain/1']},
    {...doc,requiredDomains:doc.requiredDomains.slice().reverse()}]){
    const before=reader.view();assert.throws(()=>reader.open(new TextEncoder().encode(JSON.stringify(bad))));assert.equal(reader.view(),before);
   }
   commit(h.previewLand({operation:'terrain-height',targetId:terrace,deltaMm:17500}));
   h.undo();
   assert.throws(()=>h.previewLand({operation:'terrain-height',targetId:terrace,deltaMm:17501}),/grade/);
   assert.throws(()=>h.previewRoad({operation:'road-reshape',targetId:ramp,interior:[]}),/grade/);
   commit(h.previewRoad({operation:'road-reshape',targetId:ramp,interior:[{x:-15,y:80},{x:15,y:80}]}));
   commit(h.previewLand({...shift,targetId:terrace,dx:1,dy:0}));
   assert.equal(h.view().document.project.world.entities.find(e=>e.id===endId).geometry.position.x,16);
   h.undo();h.undo();assert.deepEqual(h.view().document.project,doc.project);
   commit(h.previewRoad({operation:'road-retire',targetId:ramp}));
   assert.equal(decode(h.save()).document.formatVersion,9);
   h.undo();assert.deepEqual(h.view().document.project,doc.project);
   h.open(flat);
   commit(terrain(0,0,20,20));
   const road={operation:'road-draw',nodes:[{x:-30,y:-2},{x:30,y:-2}],width:4};
   reject(()=>h.previewRoad(road));
   const path={operation:'automatic-crossing',edit:{operation:'path-create',points:road.nodes,width:4}};
   reject(()=>h.previewLand(path));
   const building=commit(h.previewLand({operation:'building-create',minX:100,minY:100,maxX:110,maxY:110,height:3}));
   reject(()=>h.previewReplication({operation:'replicate',mode:'copy',targetIds:[building],dx:-100,dy:-95}));
   reject(()=>h.previewMove({targetId:building,dx:-100,dy:-95}));
   const onShelf=commit(h.previewReplication({operation:'replicate',mode:'copy',targetIds:[building],dx:-95,dy:-95}));
   const accepted=h.view().document.project;
   h.undo();h.redo();assert.deepEqual(h.view().document.project,accepted);
   const shelfId=accepted.world.entities.find(e=>e.kind==='terrainBand').id;
   for(const q of [{operation:'terrain-height',targetId:shelfId,deltaMm:20000},
    {operation:'terrain-transform',targetId:shelfId,dx:50,dy:0,pivotX:0,pivotY:0,angleDegrees:0,scaleX:1,scaleY:1}]){
    const r=h.previewLand(q);
    assert(r.effects.some(e=>e.id===onShelf));
    assert.throws(()=>h.applyMove(r,[shelfId]));
    assert.deepEqual(h.view().document.project,accepted);
    commit(h.previewLand(q));
    const edited=h.view().document.project;
    h.undo();assert.deepEqual(h.view().document.project,accepted);h.redo();assert.deepEqual(h.view().document.project,edited);h.undo();
   }
   reject(()=>h.previewLand({operation:'terrain-retire',targetId:shelfId}));
   assert.throws(()=>h.previewLand({operation:'terrain-transform',targetId:shelfId,dx:0,dy:0,pivotX:0,pivotY:0,angleDegrees:30,scaleX:1,scaleY:1}),/translation only/);
   reject(()=>h.previewLand({operation:'terrain-create',parentId:shelfId,deltaMm:2000,name:'Below',polygons:rectangle(2,2,16,16)}));
   commit(h.previewMove({targetId:onShelf,dx:1,dy:1}));
   h.undo();h.undo();
   commit(h.previewMove({targetId:building,dx:-95,dy:-95}));h.undo();
   commit(h.previewReplication({operation:'replicate',mode:'copy',targetIds:[building],dx:50,dy:50}));
   h.open(flat);
   commit(h.previewLand({operation:'container-create',containerKind:'waterBody',waterKind:'lake',name:'Lake',polygons:rectangle(-5,-5,10,10)}));
   commit(h.previewLand({operation:'automatic-crossing',edit:{operation:'road-draw',nodes:[{x:-30,y:0},{x:30,y:0}],width:2}}));
   const bridge=h.view().document.project.world.entities.find(e=>e.kind==='bridgeSpan');
   const x=bridge.geometry.intervals[0].toDistance-30;
   commit(terrain(x-0.2,2,1,2));
   reject(()=>h.previewLand({operation:'bridge-customize',targetId:bridge.id,deckWidth:4}));
   // Reverse placement: make a physical record first and try to raise
   // ground through it. Then exercise both admission paths and Open on
   // the same malformed document independently of the original preview.
   const {nwCreateResearchLocalGeometry,nwCreateGeometryIndexContext}=await load('world-geometry.js');
   function overlap(x,y,width,depth){
    reject(()=>terrain(x,y,width,depth));
    const before=h.view(),history=h.history(),base=before.document.project;
    const local=nwCreateResearchLocalGeometry(base);
    const doc=structuredClone(before.document),world=doc.project.world;
    const ns=world.allocation.namespaces[0];
    world.entities.push({id:'e:'+ns.namespace+':'+(++ns.highWater),origin:'authored',kind:'terrainBand',
     geometry:{kind:'area',z:0,polygons:rectangle(x,y,width,depth)},payload:{name:'Conflict',parentId:null,deltaMm:1}});
    const input=wrap(doc,nwCreateStructureMeter());
    assert.equal(local.validate(doc.project),null);
    for(const options of [{broadPhase:'scan'},{broadPhase:'adaptive',localBase:base,indexContext:nwCreateGeometryIndexContext()}]){
     reject(()=>nwValidateGeometry(doc.project,nwCreateStructureMeter(),options));
    }
    reject(()=>h.open(new TextEncoder().encode(JSON.stringify(input))));
    assert.equal(h.view(),before);assert.deepEqual(h.history(),history);
    commit(terrain(-400,-400,20,20));
    const valid=h.view().document.project;
    assert.equal(nwCreateResearchLocalGeometry(valid).validate(valid),null);
    const proof=nwValidateGeometry(valid,nwCreateStructureMeter(),{broadPhase:'adaptive',localBase:valid});
    assert.equal(proof.locality,undefined);
    h.undo();assert.deepEqual(h.view().document.project.world.entities,base.world.entities);
    h.redo();assert.deepEqual(h.view().document.project,valid);
   }
   h.undo();
   commit(h.previewLand({operation:'bridge-customize',targetId:bridge.id,deckWidth:4}));
   overlap(x-0.2,2,1,2);
   for(const make of [
    ()=>h.previewRoad(road),()=>h.previewLand(path),
    ()=>h.previewRoad({operation:'junction-create',x:0,y:0}),
    ()=>h.previewLand({operation:'create',minX:5,minY:5,maxX:25,maxY:25}),
    ()=>h.previewLand({operation:'building-create',minX:5,minY:5,maxX:25,maxY:25,height:5}),
    ()=>h.previewLand({operation:'container-create',containerKind:'waterBody',waterKind:'lake',name:'Lake',polygons:rectangle(5,5,20,20)})
   ]){
    h.open(flat);commit(make());overlap(0,0,10,10);
   }
   console.log('EL07 reverse placement, full and scoped admission, atomic Open and replay passed for seven physical kinds');
   h.open(flat);
   const ledge=commit(terrain(0,0,160,120));
   const water=(waterKind,polygons)=>({operation:'container-create',containerKind:'waterBody',waterKind,name:'Mountain water',polygons});
   const wet=commit(h.previewLand(water('lake',rectangle(40,30,25,25))));
   commit(h.previewLand({operation:'automatic-crossing',edit:{operation:'road-draw',nodes:[{x:12,y:40},{x:99,y:40}],width:3}}));
   const mountain=h.view().document.project;
   const deck=mountain.world.entities.find(e=>e.kind==='bridgeSpan');
   assert(deck);
   const carryLake={...shift,targetId:ledge};
   for(const targetId of [wet,deck.id]){
    const restricted=decode(h.save()).document;
    restricted.project.world.policies.locks.push({targetId,aspect:'geometry'});
    const guarded=nwCreateEditorHost();guarded.open(encode(restricted));
    const fixed=guarded.view();
    assert.throws(()=>guarded.previewLand(carryLake),e=>e.diagnostic.code==='AUTHORITY_RESTRICTION');
    assert.equal(guarded.view(),fixed);
   }
   for(const q of [carryLake,{operation:'terrain-height',targetId:ledge,deltaMm:30000}]){
    const preview=h.previewLand(q);
    for(const id of [wet,deck.id])assert(preview.effects.some(e=>e.id===id));
    assert.throws(()=>h.applyMove(preview,[ledge]),/consent/i);
    commit(h.previewLand(q));
    const saved=h.save(),fresh=nwCreateEditorHost();fresh.open(saved);
    assert.equal(fresh.view().document.formatVersion,9);
    assert.deepEqual(fresh.view().document.project,h.view().document.project);
    h.undo();assert.deepEqual(h.view().document.project,mountain);
    h.redo();assert.deepEqual(h.view().document.project,fresh.view().document.project);h.undo();
   }
   reject(()=>h.previewLand(water('lake',rectangle(-5,65,15,15))));
   assert.throws(()=>h.previewLand(water('ocean',rectangle(70,68,10,10))),/Oceans/);
   reject(()=>h.previewLand(water('river',rectangle(-10,65,180,5))));
   reject(()=>h.previewLand(water('river',rectangle(0,65,50,5))));
   const upper=commit(h.previewLand({operation:'terrain-create',name:'Headwaters',parentId:ledge,deltaMm:20000,polygons:rectangle(50,65,90,45)}));
   const stream=commit(h.previewLand({operation:'automatic-crossing',edit:water('river',rectangle(-20,75,100,10))}));
   const drops=()=>h.view().plan.areas.find(a=>a.id===stream)?.falls?.map(f=>f.riseMm);
   assert.deepEqual(drops(),[20000,10000]);
   const stable=h.view();
   assert.throws(()=>h.previewLand({...carryLake,targetId:upper}),/river crosses/);
   assert.throws(()=>h.previewLand({operation:'terrain-height',targetId:upper,deltaMm:-3000}),/downhill/);
   assert.equal(h.view(),stable);
   const raised=h.previewLand({operation:'terrain-height',targetId:upper,deltaMm:23000});
   assert(raised.effects.some(e=>e.id===stream));
   commit(raised);assert.deepEqual(drops(),[23000,10000]);h.undo();
   assert.deepEqual(drops(),[20000,10000]);
   const reroute={operation:'automatic-crossing',edit:{operation:'container-reshape',targetId:stream,polygons:rectangle(63,76,40,8)}};
   commit(h.previewLand(reroute));assert.equal(drops(),undefined);h.undo();assert.deepEqual(drops(),[20000,10000]);
   const invalid=decode(h.save()).document;
   invalid.project.world.entities.find(e=>e.id===stream).payload.waterKind='lake';
   const currentView=h.view();
   assert.throws(()=>h.open(new TextEncoder().encode(JSON.stringify(invalid))),/cliff/);
   assert.equal(h.view(),currentView);
   h.open(flat);
   commit(h.previewLand({operation:'terrain-create',name:'Cut',parentId:null,deltaMm:-12000,polygons:rectangle(0,0,60,60)}));
   const sink=commit(h.previewLand(water('river',rectangle(-20,20,50,10))));
   const [drop]=h.view().plan.areas.find(e=>e.id===sink).falls;
   assert.equal(drop.riseMm,-12000);assert.equal(drop.lip.length,2);
   assert.deepEqual(drop.lip.map(p=>p.x),[0,0]);
   console.log('Royal Landscape passed elevated bridge, lake, river cascade, consent, reroute and replay');

  }
  // EL01: the same namespaces, seed and timestamp must yield identical
  // generation and archive bytes on both sides of the admission switch.
  const {nwCreateEditorHost:standardHost}=await previous('preview-host.js');
  function generated(create){
   let n=0;
   const h=create({entropy:()=>String(++n).padStart(32,'0'),now:()=>d.savedAt});
   h.generate({preset:'small',seed:42,name:'Level control'});
   return h.save();
  }
  assert.deepEqual(generated(nwCreateEditorHost),generated(standardHost));
  // EL03 and EL09: exact negative and zero surfaces, retained allocation,
  // and history eviction on the existing entry and byte limits.
  {
   const h=nwCreateEditorHost({now:()=>d.savedAt});h.open(flat);
   const apply=q=>{
    const r=h.previewLand(q);h.applyMove(r,r.effects.map(e=>e.id));
    return r.effects[0].id;
   };
   const {nwPrepareTerrainBands:prepare}=await load('world-geometry.js');
   const current=()=>h.view().document.project.world;
   const surface=()=>prepare(current().entities).surface({x:50,y:50}).heightMm;
   const add=(parentId,deltaMm,x,size)=>apply({operation:'terrain-create',parentId,deltaMm,name:'Contour',polygons:shape(x,x,size)});
   const low=add(null,-10000,0,100);assert.equal(surface(),-10000);
   const mid=add(low,5000,10,80);assert.equal(surface(),-5000);
   const top=add(mid,5000,20,60);assert.equal(surface(),0);
   const highWater=()=>current().allocation.namespaces[0].highWater;
   const copy={operation:'terrain-copy',targetId:top,parentId:null,dx:150,dy:0};
   const first=apply(copy),copiedBytes=h.save(),mark=highWater();
   h.undo();assert.equal(highWater(),mark);assert(!current().entities.some(e=>e.id===first));
   h.redo();assert.deepEqual(h.save(),copiedBytes);
   h.undo();const next=apply(copy);assert.notEqual(next,first);assert(highWater()>mark);
   assert.equal(h.history().redo,0);
   apply({operation:'terrain-retire',targetId:next});
   h.undo();assert(current().entities.some(e=>e.id===next));h.redo();
   assert(!current().entities.some(e=>e.id===next));
   for(let n=1;n<=33;n++)apply({operation:'terrain-height',targetId:top,deltaMm:5000+n});
   assert.equal(h.history().undo,32);assert(h.history().bytes<=16*1024*1024);
   const end=h.save();
   for(let n=32;n>=1;n--){h.undo();assert.equal(surface(),n);}
   assert.throws(()=>h.undo());assert.equal(surface(),1);
   for(let n=2;n<=33;n++){h.redo();assert.equal(surface(),n);}
   assert.deepEqual(h.save(),end);
  }
  // EL06: independent verification must reject a plausible but substituted
  // subtree, an incomplete effect list and a fabricated reservation.
  {
   const {nwNormalizeLandIntent,nwReserveLand,nwBuildLand,nwVerifyLandDelta}=await load('world-land.js');
   const h=nwCreateEditorHost();h.open(bytes);
   const base=h.view().document.project,intent=nwNormalizeLandIntent(height);
   const res=nwReserveLand(base,intent,nwCreateStructureMeter());
   const change=nwBuildLand(base,intent,res);
   const verify=(project=change.project,effects=change.effects,allocation=res)=>nwVerifyLandDelta(base,project,intent,allocation,effects);
   verify();
   const wrong=change.project.world.entities.slice();
   wrong[1]={...wrong[1],payload:{...wrong[1].payload,deltaMm:35001}};
   for(const attempt of [
    ()=>verify({...change.project,world:{...change.project.world,entities:wrong}}),
    ()=>verify(undefined,change.effects.slice(1)),
    ()=>verify(undefined,undefined,{...res,addresses:[id(42)]})
   ])assert.throws(attempt,e=>e.diagnostic?.code==='INTERNAL_VERIFICATION_DEFECT');
   const before=h.view(),hist=h.history();
   for(const invalid of [{...height,deltaMm:100000000},{operation:'terrain-reshape',targetId:id(1),polygons:shape(0,0,9)}]){
    assert.throws(()=>h.previewLand(invalid));assert.equal(h.view(),before);assert.deepEqual(h.history(),hist);
   }
  }
  // Exercise the prior envelopes through their original host operations.
  const {rcv07Fixture}=await import('./royal-canvas-rcv07.mjs');
  const {rcv08dFixture}=await import('./royal-canvas-rcv08d.mjs');
  const {rcv09c1Preset}=await import('./royal-canvas-rcv09c1.mjs');
  const {rcv09c2Pack}=await import('./royal-canvas-rcv09c2.mjs');
  const {nwEmptyCanvas}=await load('world-canvas.js');
  const {nwPresetUpdateRows}=await load('world-preset-updates.js');
  const {nwArtworkUpdateRows}=await load('world-artwork-updates.js');
  const vhost=nwCreateEditorHost({now:()=>d.savedAt});
  const {base,state}=rcv07Fixture();
  function roundtrip(version){
   const original=vhost.save(),source=oldDecode(original).document;
   assert.equal(source.formatVersion,version);assert.deepEqual(oldEncode(source),original);
   const branch=nwCreateEditorHost({now:()=>d.savedAt});branch.open(original);
   assert.deepEqual(branch.save(),original);
   const r=branch.previewLand({operation:'terrain-create',name:'Remote',deltaMm:-500,parentId:null,polygons:shape(-5000,-5000,30)});
   branch.applyMove(r,r.effects.map(e=>e.id));
   const file=branch.save(),withTerrain=decode(file).document;
   assert.equal(withTerrain.formatVersion,9);assert.deepEqual(withTerrain.requiredDomains,[...source.requiredDomains??[],'mappo.terrain/1']);
   for(const k of ['palette','scatter','canvas','artwork','matching','presetUpdates','artworkUpdates'])assert.deepEqual(withTerrain[k],source[k]);
   assert.throws(()=>oldDecode(file));
   const open=nwCreateEditorHost({now:()=>d.savedAt});open.open(file);assert.deepEqual(open.save(),file);
   const del=open.previewLand({operation:'terrain-retire',targetId:r.effects[0].id});
   open.applyMove(del,del.effects.map(e=>e.id));
   assert.equal(oldDecode(open.save()).document.formatVersion,version);
  }
  function visual(method,value,extra={}){
   const r=vhost[method]({text:JSON.stringify(value),expectedRevision:vhost.view().revision,...extra});
   vhost.applyMove(r,r.effects.map(e=>e.id));
  }
  vhost.open(flat);roundtrip(1);
  vhost.open(oldEncode(base));roundtrip(2);
  visual('previewScatter',state);roundtrip(3);
  visual('previewCanvasAppearance',{...nwEmptyCanvas(),defaults:rcv09c1Preset().defaults});roundtrip(4);
  const artworkBase=vhost.generate({preset:'small',seed:42,name:'Artwork'}).document;
  const {artwork,matching}=rcv08dFixture(artworkBase);
  visual('previewArtworkCatalogue',artwork);roundtrip(5);
  visual('previewArtworkMatching',matching);roundtrip(6);
  vhost.open(flat);
  const preset=rcv09c1Preset(),pack=rcv09c2Pack();
  const paths=nwPresetUpdateRows(vhost.view().document,preset,'install',nwCreateStructureMeter()).rows;
  visual('previewCanvasPresetUpdate',preset,{action:'install',choices:paths.map(r=>({path:r.path,decision:r.defaultDecision}))});roundtrip(7);
  const entries=nwArtworkUpdateRows(vhost.view().document,pack,'install',nwCreateStructureMeter()).rows;
  visual('previewArtworkUpdate',pack,{action:'install',choices:entries.map(r=>({sourceEntryKey:r.sourceEntryKey,decision:r.defaultDecision})),cleanupResourceKeys:[]});roundtrip(8);
  // Archive parsing changes property order. Non-allocating edits must keep
  // the exact allocator even when a fresh reservation would reorder keys.
  const reloaded=nwCreateEditorHost();reloaded.open(bytes);
  const change=reloaded.previewLand(height);
  reloaded.applyMove(change,change.effects.map(e=>e.id));
  assert.equal(reloaded.view().document.project.world.entities[0].payload.deltaMm,30000);
  reloaded.undo();reloaded.redo();
  const blocked=decode(bytes).document;
  blocked.project.world.policies.rules.push({targetId:id(2),actor:'manual',action:'reshape',decision:'deny'});
  const denied=nwCreateEditorHost();denied.open(encode(blocked));
  const unchanged=denied.view();
  assert.throws(()=>denied.previewLand(height),e=>e.diagnostic.code==='AUTHORITY_RESTRICTION');
  assert.equal(denied.view(),unchanged);
  const {nwValidateStructure}=await load('world-structure.js');
  const {nwPrepareTerrainBands}=await load('world-geometry.js');
  function band(n,v=4){
   const x=n%128*5,y=Math.floor(n/128)*5,outer=Array.from({length:v},(_,i)=>({x:x+Math.cos(i*2*Math.PI/v),y:y+Math.sin(i*2*Math.PI/v)}));
   return {id:id(n),kind:'terrainBand',origin:'authored',geometry:{kind:'area',z:0,polygons:[{outer,holes:[]}]},payload:{name:'Band '+n,deltaMm:1,parentId:null}};
  }
  const stress=nwEmptyProject(w,ns,'Stress'),many=stress.world.entities;
  for(let i=1;i<=9216;i++)many.push(band(i));stress.world.allocation.namespaces[0].highWater=9217;
  assert.equal(nwValidateStructure(stress).entityCount,9216);
  many.push(band(9217));assert.throws(()=>nwValidateStructure(stress));many.pop();
  assert.equal(nwPrepareTerrainBands([band(1,128)]).bands.length,1);
  assert.throws(()=>nwPrepareTerrainBands([band(1,129)]));
  for(const limit of [2000000,4000000,6000000]){
   const meter=nwCreateStructureMeter(limit);
   assert.throws(()=>nwPrepareTerrainBands(many,meter),e=>e.diagnostic.code==='RESOURCE_EXHAUSTED');
   assert(meter.snapshot().spent<=limit);
  }
  many.length=700;
  const crowded=nwCreateEditorHost();crowded.open(encode({...doc,project:stress}));
  const same=crowded.view();
  assert.throws(()=>crowded.previewLand(height),e=>e.diagnostic.code==='RESOURCE_EXHAUSTED');
  assert.equal(crowded.view(),same);assert.equal(crowded.history().undo,0);
  // Use a real connected 2K world. Keep the new root clear of every
  // footprint and verify the post-replay document in a fresh host.
  const {buildUnitedCityDocument}=await import('./royal-connected-fixture.mjs');
  const city=buildUnitedCityDocument(256,{columns:16,capacityAudit:true});
  assert.equal(city.counts.buildings,2048);
  const large=nwCreateEditorHost({now:()=>city.document.savedAt});
  large.open(Buffer.from(JSON.stringify(city.document)));
  const ahead=large.previewLand({operation:'terrain-create',name:'Distant',parentId:null,deltaMm:25000,polygons:shape(-900,-900,100)});
  large.applyMove(ahead,ahead.effects.map(e=>e.id));
  const work=large.attemptWork();assert(work.review.spent<=2000000&&work.apply.spent<=4000000);
  const snapshot=large.save();large.undo();large.redo();assert.deepEqual(large.save(),snapshot);
  const fresh=nwCreateEditorHost({now:()=>city.document.savedAt});fresh.open(snapshot);
  assert.equal(fresh.view().document.project.world.entities.length,city.counts.entities+1);
  console.log('Royal Elevation 2K fixture',JSON.stringify({counts:city.counts,review:work.review.spent,apply:work.apply.spent,bytes:snapshot.length,history:large.history().bytes}));
  // Kingdom Above: occupied city on one supporting shelf, no terrain mutation.
  const shelf=structuredClone(city.document),world=shelf.project.world,alloc=world.allocation.namespaces[0];
  const summitId='e:'+alloc.namespace+':'+(++alloc.highWater);
  world.entities.push({id:summitId,kind:'terrainBand',origin:'authored',geometry:{kind:'area',z:0,polygons:shape(-500,-500,4200)},payload:{name:'Highlands',deltaMm:80000,parentId:null}});
  const elevated=wrap(shelf,nwCreateStructureMeter()),town=nwCreateEditorHost({now:()=>shelf.savedAt});
  town.open(Buffer.from(JSON.stringify(elevated)));
  assert.equal(town.view().document.project.world.entities.filter(e=>e.kind==='building').length,2048);
  const construction=town.previewLand({operation:'building-create',minX:-200,minY:-200,maxX:-190,maxY:-190,height:8});
  town.applyMove(construction,construction.effects.map(e=>e.id));
  const cost=town.attemptWork(),summitSave=town.save();
  assert(cost.review.spent<=2000000&&cost.apply.spent<=4000000);
  const digest=b=>createHash('sha256').update(b).digest('hex');
  town.undo();town.redo();assert.equal(digest(town.save()),digest(summitSave));
  fresh.open(summitSave);assert.equal(digest(fresh.save()),digest(summitSave));
  console.log('Kingdom Above occupied 2K',JSON.stringify({review:cost.review.spent,apply:cost.apply.spent,bytes:summitSave.length,history:town.history().bytes}));
 }finally{await rm(dir,{recursive:true,force:true});}
}
