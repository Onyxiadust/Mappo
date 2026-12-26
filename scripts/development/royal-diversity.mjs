import {nwGuildStudio,nwStudioContract,nwStudioDefaults,nwStudioTown,nwCheckStudioPreset} from '../../src/native/preview-generation.js';
// RDV-03/04. Test the maintained engine explicitly under either Node loader.
import {nwEvaluateScatter} from '../../src/native/engine/world-scatter.js';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {nwGeometryPointLocation} from '../../src/native/engine/world-geometry.js';
import {nwCompileTownRegistry,NW_TOWN_REGISTRY,NW_CROWN_BUILDINGS,NW_CROWN_SPACES,nwGenerateCrownTown,nwGenerateDistrictTown,NW_DISTRICTS,nwGenerateStampedTown,nwGenerateArchitectTown,NW_HOUSE_FORMS,nwGenerateParcelTown,nwGenerateRoadTown,NW_ROAD_PATTERNS,nwGenerateSettlement,nwGenerateTown,nwGenerateDiverseTown,nwDiversityWord} from '../../src/native/engine/town-generator.js';
import {nwCreateStructureMeter} from '../../src/native/engine/world-structure.js';
import {nwExportAssetPack,nwDecodeAssetPackText,nwCanonicalWorldBytes,nwEncodeNativeDocument,nwDecodeNativeDocument} from '../../src/native/engine/world-archive.js';

const hash=value=>createHash('sha256').update(value).digest('hex');
const generators=[nwGenerateTown,nwGenerateDiverseTown];
const input=(preset,seed,mode)=>({preset,seed,mode,name:'Baseline',
 worldNamespace:'33e89142f98b405ebeab31450966821c',allocationNamespace:'d2e1fdabb32844eaace45408efa31351'});
const time='2026-12-14T00:00:00.000Z';
export function diversityArchive(project,canvas,scatter){
 const es=project.world.entities,domains=[];
 if(es.some(e=>e.kind==='assetDefinition'))domains.push('mappo.assets/1');
 if(es.some(e=>e.payload.assetKind==='functional-building'))domains.push('mappo.functional-assets/1');
 if(es.some(e=>e.kind==='imageResource'))domains.push('mappo.imagery/1','mappo.image-placement/1','mappo.shared-imagery/1');
 if(es.some(e=>e.payload.imagePlacement?.warp))domains.push('mappo.image-warp/1');
 if(scatter)domains.push('mappo.canvas-scatter/1');
 if(canvas)domains.push('mappo.canvas-appearance/1');
 return nwEncodeNativeDocument({format:'mappo-project',formatVersion:canvas?4:domains.length?2:1,...(canvas?{canvas}:{}),...(scatter?{scatter}:{}),...(domains.length?{requiredDomains:domains}:{}),appVersion:'0.4.0-dev',
  documentId:'d:dc69ebaccc0048059efb4e7c669d554a',createdAt:time,savedAt:time,project});
}

export function verifyDiversitySeeds(){
 verifySettlementBounds();
 verifyRoadInputs();
 verifyLotInputs();
 verifyHouseInputs();
 verifyStampInputs();
 verifyDistrictInputs();
 verifyCrownInputs();
 const layers=['roads','parcels','buildings','districts'];
 const vectors=[[0,[2729949092,2210480402,2463181077,958529053]],
  [42,[3912869312,88630470,1459300866,3446707525]],
  [0xffffffff,[573062761,574739985,159177512,4015009544]]];
 for(const [seed,expected] of vectors){
  const draw=layer=>nwDiversityWord(seed,layer,'lot:7','width');
  assert.deepEqual(layers.map(draw),expected);
  for(let j=0;j<48;j++)nwDiversityWord(seed,'buildings','extra:'+j,'height');
  assert.deepEqual([...layers].reverse().map(draw).reverse(),expected);
 }
 for(const args of [[-0,'roads','a','b'],[1,'unknown','a','b'],[0,'roads','a|b','c'],[1,'buildings','',1]]){
  assert.throws(()=>nwDiversityWord(...args));
 }
 const q=Object.freeze(input('small',0xffffffff,'city')),r=nwGenerateDiverseTown(q);
 assert.equal(r.generator.version,2);
 assert.equal(nwGenerateTown(q).generator.version,1);
 for(const gen of generators)assert.throws(()=>gen({...q,version:2}),/input keys/);
 const limit=r.evidence.work.spent;
 assert.deepEqual(nwGenerateDiverseTown(q,nwCreateStructureMeter(limit)).project,r.project);
 assert.throws(()=>nwGenerateDiverseTown(q,nwCreateStructureMeter(limit-1)),/work exhausted/);
 assert.equal(nwGenerateDiverseTown({...q,mode:'roads-only'}).evidence.requiredBindings,0);
}

// SHA-256 of concatenated ordered canonical project digests. Classic values
// captured on 5002695 before the shared assembler was extracted.
const controls=[
 [
  '86a5a88ad433f0642cfb6396f0ae83aedbbef95557039aa29528a57c0c12cc05',
  'c58ec7acf97c1b3f874cee2324eb752fec1857440346c957502b039c2039ee65',
  '83caec2d16a5f28f789930890c1849a5123abe07b7ade244ee6ffdd090fd3d46',
  'e459741d8cccf82f274057b3d9f128610b9374edc7881753bc535b836b49d88f',
  'd65ee6a6676d4dfa92dcd5743697d2a39aa27272b1b6c047dc1f42393ac06fef',
  'eecc0c997766525360a0be72593d08db4c0be57c9863f00cd9c5459cb2757ba9',
 ],
 [
  '459328dbc7a881fddf9325e3e205a1202c977edb300006c90aa3fe0bdcc68244',
  '06d2e85be14192e4e517a0e513f1edea82fbc715fb61966e72737eb51ac4c807',
  '198e8cee2d30f5c096a26b8d056b74d0b1c029ca904b7c2e77f4eb3107944ed5',
  'ce6e09e3c8ecc4d10dc9e1697c4727eec3103d5607114c30862bf48541b29773',
  '4d9b3394c925853951bafeeefe715a0d191269cb7c9ce01691e831840206cf78',
  'e587910c6356132a99d0911b449def6dd1605ab1bde3b49fccbc951d4137bb97',
 ],
];
function inspect(project,expected){
 const {entities,relations}=project.world;
 const of=kind=>entities.filter(e=>e.kind===kind);
 const roads=of('road'),junctions=of('junction'),houses=of('building');
 const neighbors=new Map(junctions.map(e=>[e.id,[]]));
 for(const {payload:{startId:a,endId:b}} of roads){
  neighbors.get(a).push(b);neighbors.get(b).push(a);
 }
 const seen=new Set([junctions[0].id]);
 for(const id of seen)for(const next of neighbors.get(id))seen.add(next);
 assert.equal(seen.size,junctions.length);
 assert.equal(houses.length,expected);
 const targets=kind=>new Map(relations.filter(r=>r.kind===kind).map(r=>[r.sourceId,r.targetId]));
 const paths=targets('access-binding'),streets=targets('connection');
 const pairs=houses.map(h=>{
  const road=roads.find(e=>e.id===streets.get(paths.get(h.id)));
  assert(road&&seen.has(road.payload.startId));
  const xs=h.geometry.polygons[0].outer.map(p=>p.x);
  return (Math.max(...xs)-Math.min(...xs))+'x'+h.payload.height;
 });
 const signature=records=>hash(JSON.stringify(records));
 return {layout:signature([...junctions,...roads,...of('parcel')]),
  connections:signature(roads.map(e=>[e.payload.startId,e.payload.endId])),
  sequence:pairs.join(' '),matches:pairs.slice(4).filter((p,i)=>p===pairs[i]).length};
}

export function measureDiversity(){
 const result=[];
 for(const [index,generate] of generators.entries()){
  let group=0;
  for(const mode of ['city','roads-only'])for(const [preset,count] of Object.entries({small:8,medium:24,large:48})){
   const rows=[],homes=mode==='city'?count:0;
   for(let seed=0;seed<32;seed++){
    const q=input(preset,seed,mode),{project,evidence,generator}=generate(q);
    assert.equal(generator.version,index+1);
    assert.equal(evidence.requiredBindings,homes);
    const bytes=nwCanonicalWorldBytes(project);
    assert.deepEqual(nwCanonicalWorldBytes(generate(q).project),bytes);
    const reopened=nwDecodeNativeDocument(diversityArchive(project)).document;
    assert.deepEqual(nwCanonicalWorldBytes(reopened.project),bytes);
    rows.push({seed,digest:hash(bytes),work:evidence.work.spent,...inspect(project,homes)});
   }
   const unique=field=>new Set(rows.map(r=>r[field])).size;
   const matches=rows.reduce((s,r)=>s+r.matches,0),comparisons=32*Math.max(0,homes-4);
   assert.equal(hash(rows.map(r=>r.digest).join('')),controls[index][group++]);
   if(homes){
    assert.equal(unique('sequence'),index?32:4);
    if(index)assert(matches<comparisons/4);
    else assert.equal(matches,comparisons);
   }
   result.push({version:index+1,mode,preset,projects:unique('digest'),layouts:unique('layout'),
    connections:unique('connections'),sequences:homes?unique('sequence'):null,matches,comparisons,
    homes:32*homes,peakWork:Math.max(...rows.map(r=>r.work))});
  }
 }
 return result;
}
const settlementSettings={target:24,centers:2,density:65,direction:'balanced',openPercent:20};
function verifySettlementBounds(){
 const q=input('small',0xffffffff,'city'),s=settlementSettings;
 for(const change of [{target:0},{target:193},{target:1},{target:1.5},{density:-1},{direction:'up'},{centers:4},{openPercent:41},{unrecognized:1}]){
  assert.throws(()=>nwGenerateSettlement(q,{...s,...change}),/settlement/);
 }
 assert.throws(()=>nwGenerateSettlement({...q,mode:'roads-only'},s),/city mode/);
 const trap={...s,get target(){throw Error('read user getter');}};
 assert.throws(()=>nwGenerateSettlement(q,trap),/settlement field/);
 const r=nwGenerateSettlement(q,s);
 assert.equal(r.evidence.requiredBindings,s.target);
 assert.equal(r.settlement.open.length,6);
 assert.throws(()=>nwGenerateSettlement(q,s,nwCreateStructureMeter(r.evidence.work.spent-1)),/work exhausted/);
}

export function measureSettlementPlans(){
 let homes=0,open=0,peak=0,cases=0;
 const silhouettes=new Set();
 function verify(seed,s){
  const q=input('large',seed,'city');
  const r=nwGenerateSettlement(q,s),plan=r.settlement;
  const {project}=r;
  assert.deepEqual(r,nwGenerateSettlement(q,s));
  assert.equal(r.evidence.requiredBindings,s.target);
  inspect(project,s.target);
  const restored=nwDecodeNativeDocument(diversityArchive(project)).document;
  assert.deepEqual(nwCanonicalWorldBytes(project),nwCanonicalWorldBytes(restored.project));
  const parcels=project.world.entities.filter(e=>e.kind==='parcel');
  const points=new Set(parcels.map(e=>{
   const [a,,b]=e.geometry.polygons[0].outer;
   return [(a.x+b.x)/2,(a.y+b.y)/2].join(',');
  }));
  assert.equal(points.size,s.target);
  assert.equal(plan.centers.length,s.centers);
  assert.equal(plan.sites.length,s.target);
  assert.equal(plan.open.length,Math.ceil(s.target*s.openPercent/(100-s.openPercent)));
  const boundary=project.world.entities.find(e=>e.kind==='settlement').geometry.polygons;
  const meter=nwCreateStructureMeter();
  for(const site of [...plan.sites,...plan.open]){
   const {x,y}=site;
   assert.equal(nwGeometryPointLocation({x,y},boundary,meter),'inside');
   assert.equal(points.has([x,y].join(',')),!plan.open.includes(site));
  }
  for(const [i,c] of plan.centers.entries()){
   assert.equal(c.center,i);
   assert(points.has([c.x,c.y].join(',')));
  }
  assert.equal(new Set([...plan.open,...plan.sites].map(p=>p.key)).size,s.target+plan.open.length);
  peak=Math.max(peak,r.evidence.work.spent);homes+=s.target;open+=plan.open.length;cases++;
  return plan;
 }
 for(let seed=0;seed<32;seed++){
  const plan=verify(seed,{...settlementSettings,target:48});
  silhouettes.add(hash(JSON.stringify(plan.outer)));
 }
 assert.equal(silhouettes.size,32);
 for(const seed of [0,1,42,0xffffffff]){
  for(const target of [1,3,8,96,192]){
   verify(seed,{target,centers:Math.min(3,target),density:seed%2?100:0,direction:seed%2?'north':'west',openPercent:seed%2?40:0});
  }
 }
 const plans=['east','west','north','south'].map(direction=>verify(42,{...settlementSettings,direction}));
 const sum=(plan,k)=>plan.sites.reduce((v,p)=>v+p[k],0);
 assert(sum(plans[0],'x')>sum(plans[1],'x'));
 assert(sum(plans[2],'y')>sum(plans[3],'y'));
 const areas=[0,100].map(density=>{
  const {outer}=verify(42,{...settlementSettings,density});
  return Math.abs(outer.reduce((v,p,i)=>{const q=outer[(i+1)%outer.length];return v+p.x*q.y-q.x*p.y;},0));
 });
 assert(areas[0]>areas[1]);
 return {cases,homes,open,peak,distinct:silhouettes.size};
}
// RDV-09–14. A different sorted distance/degree profile proves that two
// graphs cannot be isomorphic. Equal profiles may undercount variety.
function roadProfile(world){
 const graph=new Map(world.entities.filter(e=>e.kind==='junction').map(e=>[e.id,[]]));
 for(const e of world.entities)if(e.kind==='road'){
  const {startId:a,endId:b}=e.payload;
  graph.get(a).push(b);graph.get(b).push(a);
 }
 return JSON.stringify([...graph.keys()].map(start=>{
  const distance=new Map([[start,0]]);
  for(const [v,d] of distance)for(const w of graph.get(v))if(!distance.has(w))distance.set(w,d+1);
  assert.equal(distance.size,graph.size);
  return [...distance].map(([id,d])=>d+'/'+graph.get(id).length).sort().join(',');
 }).sort());
}
const roadOptions={pattern:'organic',loops:55,curvature:85};
function verifyRoadInputs(){
 const q=input('small',42,'city'),s={...settlementSettings,target:8};
 for(const change of [{pattern:'unknown'},{loops:101},{curvature:NaN},{other:true}]){
  assert.throws(()=>nwGenerateRoadTown(q,s,{...roadOptions,...change}),/road settings/);
 }
 const r=nwGenerateRoadTown(q,s,roadOptions);
 inspect(r.project,s.target);
 assert.throws(()=>nwGenerateRoadTown(q,s,roadOptions,nwCreateStructureMeter(r.evidence.work.spent-1)),/work exhausted/);
}

export function measureRoadTowns(){
 const profiles=new Set(),shapes=new Set();
 let cases=0,homes=0,peak=0;
 function check(seed,s,o){
  const q=input('large',seed,'city');
  const {project,settlement:p,evidence}=nwGenerateRoadTown(q,s,o);
  const bytes=nwCanonicalWorldBytes(project);
  assert.deepEqual(bytes,nwCanonicalWorldBytes(nwGenerateRoadTown(q,s,o).project));
  const reopened=nwDecodeNativeDocument(diversityArchive(project)).document;
  assert.deepEqual(bytes,nwCanonicalWorldBytes(reopened.project));
  inspect(project,s.target);
  const es=project.world.entities,roads=es.filter(e=>e.kind==='road');
  assert.equal(p.centers.length,s.centers);
  assert.equal(p.sites.length,s.target);
  assert.equal(evidence.requiredBindings,s.target);
  assert.equal(p.open.length,Math.ceil(s.target*s.openPercent/(100-s.openPercent)));
  const parcels=es.filter(e=>e.kind==='parcel');
  assert.equal(parcels.length,s.target);
  const meter=nwCreateStructureMeter();
  for(const site of [...p.open,...p.sites]){
   const point={x:site.x,y:site.y};
   assert.equal(nwGeometryPointLocation(point,es[0].geometry.polygons,meter),'inside');
   assert.equal(parcels.some(e=>nwGeometryPointLocation(point,e.geometry.polygons,meter)==='inside'),!p.open.includes(site));
  }
  for(const c of p.centers)assert(p.sites.some(h=>h.key===c.key));
  assert.equal(p.cycles,roads.length-es.filter(e=>e.kind==='junction').length+1);
  if(o.pattern==='branching')assert.equal(p.cycles,0);
  if(o.pattern==='concentric')assert(p.cycles>0);
  if(o.pattern==='grid')assert(roads.every(e=>!e.geometry.interior.length));
  peak=Math.max(peak,evidence.work.spent);cases++;homes+=s.target;
  return project.world;
 }
 const town={...settlementSettings,target:72,density:72,openPercent:18};
 for(let seed=0;seed<32;seed++){
  const w=check(seed,town,roadOptions);
  profiles.add(roadProfile(w));
  shapes.add(hash(JSON.stringify(w.entities.filter(e=>e.kind==='road'||e.kind==='junction').map(e=>e.geometry))));
 }
 assert.equal(shapes.size,32);assert(profiles.size>=24);
 for(const pattern of NW_ROAD_PATTERNS){
  check(42,town,{...roadOptions,pattern});
  check(0xffffffff,{...town,target:192,centers:3,density:100,direction:'south',openPercent:40},{pattern,loops:0,curvature:100});
 }
 for(const [pattern,seed,target,openPercent,direction] of [
  ['organic',5,72,40,'north'],['branching',2710938419,192,40,'north'],['branching',3724842645,48,40,'west']
 ])check(seed,{...town,centers:3,target,openPercent,density:100,direction},{pattern,loops:pattern==='organic'?10:0,curvature:100});
 return {cases,homes,peak,shapes:shapes.size,profiles:profiles.size};
}
const lotOptions={frontage:80,depth:85,variation:90};
function verifyLotInputs(){
 const q=input('small',42,'city'),s={...settlementSettings,target:8};
 for(const bad of [null,{},...[-1,101,1.5,-0,NaN].map(depth=>({...lotOptions,depth})),{...lotOptions,extra:1}]){
  assert.throws(()=>nwGenerateParcelTown(q,s,roadOptions,bad),/parcel settings/);
 }
 const r=nwGenerateParcelTown(q,s,roadOptions,lotOptions);
 inspect(r.project,s.target);
 assert.throws(()=>nwGenerateParcelTown(q,s,roadOptions,lotOptions,nwCreateStructureMeter(r.evidence.work.spent-1)),/work exhausted/);
}

export function measureParcelTowns(){
 let cases=0,homes=0,peak=0,many=0;
 for(const pattern of NW_ROAD_PATTERNS)for(const target of [72,192,12]){
  const q=input('large',target===72?42:0xffffffff,'city');
  const s={...settlementSettings,target,density:target===72?72:100,openPercent:target===72?18:40};
  const o={...roadOptions,pattern};
  const lots=target===72?lotOptions:target===192?{frontage:100,depth:100,variation:100}:{frontage:0,depth:0,variation:0};
  const run=()=>nwGenerateParcelTown(q,s,o,lots);
  const {project,settlement:p,evidence}=run(),es=project.world.entities;
  const old=nwGenerateRoadTown(q,s,o);
  const fixed=w=>w.entities.filter(e=>e.kind!=='parcel');
  assert.deepEqual(fixed(project.world),fixed(old.project.world));
  assert.deepEqual(project.world.relations,old.project.world.relations);
  assert.deepEqual(p.open,old.settlement.open);
  const bytes=nwCanonicalWorldBytes(project);
  assert.deepEqual(bytes,nwCanonicalWorldBytes(run().project));
  assert.deepEqual(bytes,nwCanonicalWorldBytes(nwDecodeNativeDocument(diversityArchive(project)).document.project));
  inspect(project,target);
  assert.equal(evidence.requiredBindings,target);
  const cells=es.filter(e=>e.kind==='parcel').map(e=>e.geometry.polygons[0].outer);
  assert.equal(cells.length,target);
  const inside=(r,p)=>r.every((a,i)=>{
   const b=r[(i+1)%r.length];
   return (b.x-a.x)*(p.y-a.y)>(b.y-a.y)*(p.x-a.x);
  });
  for(const {geometry:g} of es.filter(e=>e.kind==='building')){
   const {x,y,rotation:t}=g.transform,c=Math.cos(t),d=Math.sin(t);
   const corners=g.polygons[0].outer.map(p=>({x:x+p.x*c-p.y*d,y:y+p.x*d+p.y*c}));
   assert.equal(cells.filter(r=>corners.every(p=>inside(r,p))).length,1);
  }
  for(const pnt of p.open)assert(!cells.some(r=>inside(r,pnt)));
  // Convex separating axes, independent of generation and the land validator.
  const apart=(r,t)=>r.some((a,i)=>{
   const b=r[(i+1)%r.length];
   return t.every(p=>(b.x-a.x)*(p.y-a.y)<(b.y-a.y)*(p.x-a.x));
  });
  for(const [i,r] of cells.entries()){
   assert(r.every(v=>inside(p.outer,v)));
   for(let j=0;j<i;j++)assert(apart(r,cells[j])||apart(cells[j],r));
   if(r.length>4)many++;
  }
  if(target===72)assert(new Set(cells.map(r=>Math.round(r.reduce((sum,a,i)=>{
   const b=r[(i+1)%r.length];return sum+a.x*b.y-a.y*b.x;
  },0)/2))).size>25);
  cases++;homes+=target;peak=Math.max(peak,evidence.work.spent);
 }
 assert(many>0);
 return {cases,homes,peak,many};
}

function verifyHouseInputs(){
 const q=input('small',42,'city'),s={...settlementSettings,target:8};
 const run=(form,m)=>nwGenerateArchitectTown(q,s,roadOptions,lotOptions,form,m);
 for(const bad of [null,{},'unknown',''])assert.throws(()=>run(bad),/building form/);
 const r=run('mixed');
 inspect(r.project,s.target);
 assert.throws(()=>run('mixed',nwCreateStructureMeter(r.evidence.work.spent-1)),/work exhausted/);
}

export function measureHouseTowns(){
 let cases=0,homes=0,peak=0;
 const counts={L:0,T:0,U:0,courtyard:0,irregular:0};
 for(const pattern of NW_ROAD_PATTERNS)for(const form of ['mixed',...NW_HOUSE_FORMS]){
  const target=form==='mixed'?72:pattern==='organic'?192:12;
  const q=input('large',target===72?42:0xffffffff,'city');
  const s={...settlementSettings,target,density:target===72?72:100,openPercent:target===72?18:40};
  const o={...roadOptions,pattern};
  const lots=target===72?lotOptions:target===192?{frontage:100,depth:100,variation:100}:{frontage:0,depth:0,variation:0};
  const run=()=>nwGenerateArchitectTown(q,s,o,lots,form);
  const {project,evidence}=run(),es=project.world.entities;
  const old=nwGenerateParcelTown(q,s,o,lots);
  // Preserve every address, entrance, pose, lot and connecting street.
  const fixed=w=>w.entities.map(e=>e.kind==='building'?{...e,geometry:e.geometry.transform}:e);
  assert.deepEqual(fixed(project.world),fixed(old.project.world));
  assert.deepEqual(project.world.relations,old.project.world.relations);
  const bytes=nwCanonicalWorldBytes(project);
  assert.deepEqual(bytes,nwCanonicalWorldBytes(run().project));
  assert.deepEqual(bytes,nwCanonicalWorldBytes(nwDecodeNativeDocument(diversityArchive(project)).document.project));
  inspect(project,target);
  assert.equal(evidence.requiredBindings,target);
  const cells=es.filter(e=>e.kind==='parcel').map(e=>e.geometry.polygons[0].outer);
  const kinds=new Set();
  for(const {geometry:g} of es.filter(e=>e.kind==='building')){
   const {x,y,rotation:t}=g.transform,c=Math.cos(t),d=Math.sin(t);
   const {outer:r,holes}=g.polygons[0];
   assert.equal(r[0].y,0);assert.equal(r[1].y,0);
   assert(r[0].x<0&&r[1].x>0&&r.slice(2).every(p=>p.y>0));
   const kind=({4:'courtyard',6:'L',8:r.length===8&&r[2].y===r[3].y&&r[3].y<r[4].y?'T':'U',9:'irregular'})[r.length];
   assert(kind);
   assert.equal(holes.length,kind==='courtyard'?1:0);
   if(kind==='courtyard'){
    const h=holes[0];
    assert.equal(h.length,4);
    assert.equal(nwGeometryPointLocation({x:(h[0].x+h[2].x)/2,y:(h[0].y+h[2].y)/2},g.polygons,nwCreateStructureMeter()),'outside');
   }
   if(form!=='mixed')assert.equal(kind,form);
   kinds.add(kind);counts[kind]++;
   const corners=r.map(p=>({x:x+p.x*c-p.y*d,y:y+p.x*d+p.y*c}));
   assert.equal(cells.filter(cell=>cell.every((a,i)=>{
    const b=cell[(i+1)%cell.length],dx=b.x-a.x,dy=b.y-a.y;
    return corners.every(p=>dx*(p.y-a.y)-dy*(p.x-a.x)>=.59*Math.hypot(dx,dy));
   })).length,1);
  }
  if(form==='mixed')assert.equal(kinds.size,5);
  cases++;homes+=target;peak=Math.max(peak,evidence.work.spent);
 }
 return {cases,homes,peak,counts};
}

function sampleStamps(painted=false){
 const shape=(key,ring,ports)=>({key,name:key,assetKind:ports?'functional-building':'decorative-building',
  ...(ports?{ports}:{}),height:5,polygons:[{outer:ring.map(([x,y])=>({x,y})),holes:[]}]});
 const definitions=[shape('north',[[0,0],[7,0],[7,6],[0,6]],[{key:'gate',point:{x:3,y:6},role:'entrance'}]),
  shape('mill',[[0,0],[8,0],[8,3],[6,3],[6,6],[2,6],[2,3],[0,3]])];
 const requiredDomains=['mappo.assets/1','mappo.functional-assets/1'];
 const pack={format:'mappo-asset-pack',formatVersion:painted?2:1,requiredDomains,definitions};
 if(painted){
  requiredDomains.push('mappo.imagery/1','mappo.image-placement/1','mappo.shared-imagery/1');
  pack.resources=[{key:'roof',imagery:{format:'rgba8',width:1,height:1,rgba:['/wAA/w==']}}];
  for(const d of definitions){
   d.imageKey='roof';d.imagePlacement={x:3,y:3,ux:7,uy:0,vx:0,vy:6,clip:true,opacity:1};
  }
 }
 return pack;
}
function verifyStampInputs(){
 const q=input('small',42,'city'),s={...settlementSettings,target:6};
 const run=(text,p,m)=>nwGenerateStampedTown(q,s,roadOptions,lotOptions,'mixed',text,p,m);
 const text=JSON.stringify(sampleStamps());
 for(const p of [101,-1,1.5,NaN])assert.throws(()=>run(text,p),/stamp percentage/);
 assert.throws(()=>run('{}',50),/archive/i);
 const r=run(text,100);
 assert.equal(r.settlement.stamps.placed,s.target);
 inspect(r.project,s.target);
 assert.throws(()=>run(text,100,nwCreateStructureMeter(r.evidence.work.spent-1)),/work exhausted/);
}
export function measureStampTowns(){
 const q=input('large',42,'city'),s={...settlementSettings,target:72,density:72,openPercent:18};
 let homes=0,placed=0,peak=0;
 for(const pattern of NW_ROAD_PATTERNS){
  const roads={...roadOptions,pattern},bytes=JSON.stringify(sampleStamps(pattern==='grid'));
  const run=(text,p)=>nwGenerateStampedTown(q,s,roads,lotOptions,'mixed',text,p);
  const base=nwGenerateArchitectTown(q,s,roads,lotOptions,'mixed').project;
  const fixed=w=>w.entities.filter(e=>!['building','assetDefinition','imageResource'].includes(e.kind));
  const shapes=w=>w.entities.filter(e=>e.kind==='building').map(e=>[e.id,e.geometry.transform]);
  for(const p of [65,100]){
   const {project,settlement:{stamps},evidence}=run(bytes,p);
   const w=project.world,es=w.entities;
   assert.deepEqual(fixed(w),fixed(base.world));
   assert.deepEqual(shapes(w),shapes(base.world));
   assert.deepEqual(w.relations.filter(r=>r.kind!=='access-binding'),base.world.relations.filter(r=>r.kind!=='access-binding'));
   inspect(project,s.target);assert.equal(evidence.requiredBindings,s.target);
   const count=es.filter(e=>e.payload.assetDefinitionId).length;
   assert.equal(count,stamps.placed);assert.equal(stamps.fallback,0);
   assert(p===100?count===s.target:count>0&&count<s.target);
   const ids=es.filter(e=>e.kind==='assetDefinition').map(e=>e.id);
   assert.equal(ids.length,2);
   const cells=es.filter(e=>e.kind==='parcel').map(e=>e.geometry.polygons[0].outer);
   for(const e of es.filter(e=>e.payload.assetDefinitionId)){
    const def=es.find(t=>t.id===e.payload.assetDefinitionId);
    assert.notEqual(e.geometry.polygons,def.geometry.polygons);
    assert.deepEqual(e.geometry.polygons,def.geometry.polygons);
    const {x,y,rotation:t}=e.geometry.transform,c=Math.cos(t),d=Math.sin(t);
    const pts=e.geometry.polygons.flatMap(poly=>poly.outer.map(v=>({x:x+c*v.x-d*v.y,y:y+d*v.x+c*v.y})));
    assert.equal(cells.filter(r=>r.every((a,i)=>{
     const b=r[(i+1)%r.length],dx=b.x-a.x,dy=b.y-a.y;
     return pts.every(p=>dx*(p.y-a.y)-dy*(p.x-a.x)>=.59*Math.hypot(dx,dy));
    })).length,1);
   }
   const pack=nwDecodeAssetPackText(nwExportAssetPack(project,ids));
   assert.equal(pack.definitions.length,2);
   assert(pack.definitions.every(d=>d.assetKind==='functional-building'));
   if(pattern==='grid'){
    assert.equal(pack.resources.length,1);
    const north=pack.definitions.find(d=>d.name==='north');
    assert.equal(north.imagePlacement.ux,-7);assert.equal(north.imagePlacement.y,3);
    assert.equal(north.ports[0].key,'gate');
   }
   assert.deepEqual(nwCanonicalWorldBytes(project),nwCanonicalWorldBytes(run(bytes,p).project));
   const d=nwDecodeNativeDocument(diversityArchive(project)).document;
   assert.equal(d.formatVersion,2);assert.deepEqual(nwCanonicalWorldBytes(d.project),nwCanonicalWorldBytes(project));
   homes+=s.target;placed+=count;peak=Math.max(peak,evidence.work.spent);
  }
  if(pattern==='organic'){
   assert.deepEqual(run(bytes,0).project,base);
   const big=sampleStamps();
   big.definitions.length=1;
   for(const v of big.definitions[0].polygons[0].outer)v.x*=20;
   const miss=run(JSON.stringify(big),100);
   assert.equal(miss.settlement.stamps.fallback,s.target);
   assert.deepEqual(miss.project,base);
   assert.equal(nwDecodeNativeDocument(diversityArchive(miss.project)).document.formatVersion,1);
  }
 }
 return {homes,placed,peak};
}

function verifyDistrictInputs(){
 const q=input('small',42,'city'),s={...settlementSettings,target:8};
 const run=(mode,packs={},m)=>nwGenerateDistrictTown(q,s,roadOptions,lotOptions,'mixed',mode,packs,m);
 for(const bad of [null,'unknown',{}])assert.throws(()=>run(bad),/district mode/);
 for(const packs of [{other:{}},{artisan:{text:'',percent:102}},null])assert.throws(()=>run('mixed',packs),/district/);
 const r=run('mixed');
 inspect(r.project,s.target);
 assert.equal(r.settlement.districts.length,5);
 assert.throws(()=>run('mixed',{},nwCreateStructureMeter(r.evidence.work.spent-1)),/work exhausted/);
}

export function measureDistrictTowns(){
 const stats=Object.fromEntries(NW_DISTRICTS.map(n=>[n,{count:0,area:0,spacing:0,height:0}]));
 let cases=0,homes=0,peak=0;
 for(const pattern of NW_ROAD_PATTERNS)for(const target of [72,192,1]){
  const q=input('large',target===72?42:0xffffffff,'city');
  const s={...settlementSettings,target,centers:target===1?1:target===72?2:3,density:target===72?72:100,openPercent:target===72?18:40};
  const run=(packs={},mode='mixed')=>nwGenerateDistrictTown(q,s,{...roadOptions,pattern},lotOptions,'mixed',mode,packs);
  const {project,settlement:p,evidence}=run(),w=project.world;
  const bytes=nwCanonicalWorldBytes(project);
  assert.deepEqual(bytes,nwCanonicalWorldBytes(run().project));
  assert.deepEqual(bytes,nwCanonicalWorldBytes(nwDecodeNativeDocument(diversityArchive(project)).document.project));
  inspect(project,target);assert.equal(evidence.requiredBindings,target);
  assert.equal(p.districts.length,Math.min(5,target));
  assert.equal(p.open.length,Math.ceil(target*s.openPercent/(100-s.openPercent)));
  for(const c of p.centers)assert(p.sites.some(v=>v.key===c.key));
  const owned=new Map(w.relations.filter(r=>r.kind==='admin-owner').map(r=>[r.sourceId,r.targetId]));
  const of=k=>w.entities.filter(e=>e.kind===k),regions=of('region'),cells=of('parcel'),houses=of('building');
  assert.equal(regions.length,p.districts.length);
  for(const r of regions)assert.equal(owned.get(r.id),of('settlement')[0].id);
  for(const [i,v] of p.sites.entries()){
   const id=regions[p.districts.findIndex(d=>d.name===v.district)].id;
   assert.equal(owned.get(cells[i].id),id);assert.equal(owned.get(houses[i].id),id);
   const r=cells[i].geometry.polygons[0].outer;
   const {transform:t,polygons}=houses[i].geometry,c=Math.cos(t.rotation),d=Math.sin(t.rotation);
   for(const part of polygons)for(const pt of part.outer){
    const x=t.x+c*pt.x-d*pt.y,y=t.y+d*pt.x+c*pt.y;
    assert(r.every((a,k)=>{const b=r[(k+1)%r.length];return (b.x-a.x)*(y-a.y)>(b.y-a.y)*(x-a.x);}));
   }
   if(target===72){
    const row=stats[v.district];row.count++;row.height+=houses[i].payload.height;
    row.area+=r.reduce((sum,a,k)=>{const b=r[(k+1)%r.length];return sum+a.x*b.y-b.x*a.y;},0)/2;
    row.spacing+=Math.min(...p.sites.filter(o=>o!==v).map(o=>Math.hypot(v.x-o.x,v.y-o.y)));
   }
  }
  if(target===72){
   const pack={text:JSON.stringify(sampleStamps()),percent:100};
   const stamped=run({artisan:pack,noble:pack});
   const buildings=stamped.project.world.entities.filter(e=>e.kind==='building');
   for(const [i,v] of p.sites.entries())assert.equal(!!buildings[i].payload.assetDefinitionId,['artisan','noble'].includes(v.district));
   assert.deepEqual(stamped.settlement.sites,p.sites);
   assert.deepEqual(nwCanonicalWorldBytes(stamped.project),nwCanonicalWorldBytes(nwDecodeNativeDocument(diversityArchive(stamped.project)).document.project));
   if(pattern==='organic')for(const mode of NW_DISTRICTS){
    const one=run({},mode);assert(one.settlement.sites.every(v=>v.district===mode));
    inspect(one.project,target);
   }
  }
  cases++;homes+=target;peak=Math.max(peak,evidence.work.spent);
 }
 for(const row of Object.values(stats))for(const k of ['area','spacing','height'])row[k]=Math.round(10*row[k]/row.count)/10;
 assert(stats.noble.area>stats.merchant.area);
 assert(stats.outskirts.spacing>stats.merchant.spacing);
 assert(stats.merchant.height>stats.outskirts.height);
 return {cases,homes,peak,stats};
}

const crownKinds=[...NW_CROWN_BUILDINGS,...NW_CROWN_SPACES];
function verifyCrownInputs(){
 const q=input('small',42,'city'),s={...settlementSettings,target:8};
 const run=(list,custom={},m)=>nwGenerateCrownTown(q,s,roadOptions,lotOptions,'mixed','mixed',{},list,custom,m);
 for(const list of [null,['road'],['castle','castle']])assert.throws(()=>run(list),/landmark/);
 assert.throws(()=>run(['market'],{market:'x'}),/landmark pack/);
 const r=run(crownKinds);
 inspect(r.project,8);
 assert.equal(r.settlement.landmarks.length,9);
 assert.throws(()=>run(crownKinds,{},nwCreateStructureMeter(r.evidence.work.spent-1)),/work exhausted/);
}

export function measureCrownTowns(){
 let cases=0,buildings=0,spaces=0,peak=0,maxMarket=0,maxPlaza=0;
 for(const pattern of NW_ROAD_PATTERNS)for(const target of [72,192,1]){
  const q=input('large',target===72?42:0xffffffff,'city');
  const s={...settlementSettings,target,centers:target===1?1:target===72?2:3,density:target===72?72:100,openPercent:target===72?18:40};
  const o={...roadOptions,pattern},list=[...NW_CROWN_BUILDINGS.slice(0,target),...NW_CROWN_SPACES];
  const run=(kinds,custom={})=>nwGenerateCrownTown(q,s,o,lotOptions,'mixed','mixed',{},kinds,custom);
  const {project,settlement:p,evidence,canvas,scatter}=run(list),w=project.world;
  const bytes=diversityArchive(project,canvas,scatter),again=run([...list].reverse());
  assert.deepEqual(bytes,diversityArchive(again.project,again.canvas,again.scatter));
  const doc=nwDecodeNativeDocument(bytes).document;
  assert.equal(doc.formatVersion,4);
  assert.deepEqual(nwCanonicalWorldBytes(doc.project),nwCanonicalWorldBytes(project));
  assert.equal(doc.canvas.objects.length,list.length);
  const placed=nwEvaluateScatter(doc.scatter,doc.project).instances;
  assert.equal(placed.filter(p=>p.sourceKey==='civic-plaza').length,1);
  if(target===72)for(const k of NW_CROWN_SPACES)assert(placed.some(p=>p.sourceKey==='civic-'+k));
  inspect(project,target);assert.equal(evidence.requiredBindings,target);
  assert.equal(p.sites.length,target);
  assert.equal(p.open.length,Math.ceil(target*s.openPercent/(100-s.openPercent)));
  for(const c of p.centers)assert(p.sites.some(v=>v.key===c.key));
  const es=new Map(w.entities.map(e=>[e.id,e]));
  const owner=new Map(w.relations.filter(r=>r.kind==='admin-owner').map(r=>[r.sourceId,r.targetId]));
  const cells=w.entities.filter(e=>e.kind==='parcel'),houses=w.entities.filter(e=>e.kind==='building');
  assert.equal(cells.length,target+4);
  assert.deepEqual(new Set(p.landmarks.map(l=>l.kind)),new Set(list));
  for(const l of p.landmarks){
   const e=es.get(l.id);assert.equal(es.get(owner.get(l.id)).kind,'region');
   assert.equal(e.kind,l.space?'parcel':'building');
   if(['market','plaza','hall','castle'].includes(l.kind))assert.equal(l.approach,8);
   if(l.space){
    spaces++;assert(!p.sites.some(v=>v.key===l.key));
    assert(!p.open.some(v=>v.key===l.key));
    assert.equal(nwGeometryPointLocation({x:l.x,y:l.y},e.geometry.polygons,nwCreateStructureMeter()),'inside');
   }else{
    const cell=cells[houses.indexOf(e)],t=e.geometry.transform,c=Math.cos(t.rotation),d=Math.sin(t.rotation);
    assert.equal(owner.get(e.id),owner.get(cell.id));
    if(l.kind==='castle')assert.equal(e.geometry.polygons[0].holes.length,1);
    for(const v of e.geometry.polygons[0].outer){
     const pt={x:t.x+c*v.x-d*v.y,y:t.y+d*v.x+c*v.y};
     assert.equal(nwGeometryPointLocation(pt,cell.geometry.polygons,nwCreateStructureMeter()),'inside');
    }
   }
  }
  if(target===72){
   const find=k=>p.landmarks.find(l=>l.kind===k),hall=find('hall');
   const dist=k=>Math.hypot(find(k).x-hall.x,find(k).y-hall.y);
   maxMarket=Math.max(maxMarket,dist('market'));maxPlaza=Math.max(maxPlaza,dist('plaza'));
   assert.equal(find('market').district,'merchant');assert.equal(find('castle').district,'noble');
   const custom=run(list,{hall:JSON.stringify(sampleStamps())});
   assert(custom.settlement.landmarks.find(l=>l.kind==='hall').custom);
   assert.equal(custom.project.world.entities.filter(e=>e.payload.assetDefinitionId).length,1);
   assert.equal(nwDecodeNativeDocument(diversityArchive(custom.project,custom.canvas,custom.scatter)).document.canvas.objects.length,8);
   assert.deepEqual(run([]),nwGenerateDistrictTown(q,s,o,lotOptions,'mixed','mixed'));
  }
  if(target===1)assert.throws(()=>run(crownKinds),/more landmarks/);
  peak=Math.max(peak,evidence.work.spent);cases++;buildings+=target;
 }
 assert(maxMarket<25&&maxPlaza<30);
 return {cases,buildings,spaces,peak,maxMarket,maxPlaza};
}

export function verifyGenerationStudio(){
 const defaults=nwStudioDefaults(),normalize=o=>hash(JSON.stringify(o).replace(/[0-9a-f]{32}/g,'namespace'));
 const run=p=>{
  const {bytes}=nwStudioTown(nwCheckStudioPreset(JSON.parse(JSON.stringify(p))));
  return nwDecodeNativeDocument(bytes).document;
 };
 for(const bad of [{formatVersion:2},{seed:4294967296},{locks:{roads:-1}},{settings:{...defaults.settings,pattern:'bogus'}},{places:['hall','hall']},{stamps:{hall:{text:'{}',percent:50}}}]){
  assert.throws(()=>nwCheckStudioPreset({...defaults,...bad}));
 }
 for(const pattern of NW_ROAD_PATTERNS){
  const p=nwStudioDefaults();p.settings.pattern=pattern;
  const base=run(p);
  assert.equal(base.formatVersion,4);
  p.locks={settlement:42,roads:42,buildings:42,parcels:42,districts:42,landmarks:42};
  p.seed=4294967295;
  const locked=run(p);
  assert.equal(normalize(locked.project),normalize(base.project));
  assert.equal(normalize(locked.scatter),normalize(base.scatter));
  delete p.locks.buildings;
  const rebuilt=run(p),rows=(d,kind)=>normalize(d.project.world.entities.filter(e=>e.kind===kind));
  for(const k of ['road','junction','parcel'])assert.equal(rows(rebuilt,k),rows(base,k));
  assert.notEqual(rows(rebuilt,'building'),rows(base,'building'));
 }
 const p=nwStudioDefaults();p.labels=true;p.stamps.hall={text:JSON.stringify(sampleStamps()),percent:100,choice:1};
 const named=run(p);assert.equal(named.formatVersion,11);
 assert.equal(named.project.world.entities.filter(e=>e.payload.label).length,5);
 assert.equal(normalize(named.project),normalize(run(p).project));
 p.places=[];p.stamps={};assert.equal(run(p).formatVersion,1);
 return {patterns:7,rejected:6,labels:5};
}

// VIII-B. A frozen VIII-A contract and 46 towns, excluding fresh namespace IDs.
export function verifyFoundry(){
 const keys=['roads','forms','districts','places'];
 const source=structuredClone(Object.fromEntries(keys.map(k=>[k,Object.values(NW_TOWN_REGISTRY[k])])));
 for(const road of source.roads){delete road.links;delete road.winding;}
 assert.deepEqual(nwCompileTownRegistry(source),NW_TOWN_REGISTRY);
 assert.ok(Object.isFrozen(NW_TOWN_REGISTRY.places.hall.outline[0]));
 for(const mutate of [
  s=>s.forms.push({...s.forms[0]}),
  s=>s.districts[0].forms=['absent'],
  s=>s.places[0].district='absent',
  s=>s.roads[0].strategy='absent',
  s=>s.places[0].outline[1][0]=1.2,
  s=>s.forms[0].id='constructor'
 ]){
  const bad=structuredClone(source);mutate(bad);
  assert.throws(()=>nwCompileTownRegistry(bad),/Town registry/);
 }
 const digest=o=>hash(JSON.stringify(o).replace(/[a-f0-9]{32}/g,'namespace'));
 const c=nwStudioContract(),lines=['contract '+digest(c)];
 function sample(p){
  const {project,canvas,scatter,formatVersion,requiredDomains}=JSON.parse(new TextDecoder().decode(nwStudioTown(p).bytes));
  lines.push([p.settings.pattern,p.settings.mode,p.settings.form,p.seed,p.settings.target,
   digest({project,canvas,scatter,formatVersion,requiredDomains})].join(' '));
 }
 for(const p of Object.values(c.presets))sample(p);
 for(const pattern of c.fields.roads.pattern)for(const [i,mode] of c.fields.districts.mode.entries()){
  const p=nwStudioDefaults();
  Object.assign(p.settings,{pattern,mode,form:c.fields.buildings.form[i],target:[72,12,44,92,120,192][i]});
  p.seed=[42,0,4294967295,7,85,301][i];p.labels=!!(i%2);p.locks={roads:12,buildings:23};
  if(i===1)p.places=[];
  sample(p);
 }
 assert.equal(hash(lines.join('\n')+'\n'),'d53043abc2e757eb58fae8750e4fc3fa30e0389536da3a6cf46faf536146482a');
 return {referenceTowns:lines.length-1,contract:true};
}

// VIII-C. Exercise pack import, self-contained presets, host replay and isolation.
export async function verifyGuilds(){
 const {readFile}=await import('node:fs/promises');
 const {nwCreatePlaygroundSession}=await import('../../src/native/preview-api-playground.js');
 const pack=JSON.parse(await readFile(new URL('../../docs/plans/0.4x/Weavers.generation-pack.json',import.meta.url),'utf8'));
 const base=nwStudioContract(),guild=nwGuildStudio(pack),world=nwCreatePlaygroundSession().api.world;
 const largePack=structuredClone(pack);largePack.presets[0].settings.target=999;
 assert.equal(nwGuildStudio(largePack).defaults().formatVersion,3);
 const old=nwStudioDefaults();old.settings.target=193;assert.throws(()=>nwCheckStudioPreset(old));
 world.generate({name:'Baseline',preset:'small',seed:3,replace:true});
 const normalized=p=>hash(JSON.stringify(p).replace(/[a-f0-9]{32}/g,'namespace'));
 for(const [i,n] of [72,36].entries()){
  const p=guild.start('guild'+i);p.locks.roads=p.seed;
  const text=JSON.stringify(p),before=world.getSnapshot().project;
  assert.equal(p.formatVersion,2);
  assert.deepEqual(world.inspectGenerationPreset({text}).preset.pack,pack);
  assert.equal(world.randomizeGenerationPreset({text,action:'reroll',layer:'all'}).effectiveSeeds.roads,p.seed);
  const preview=world.previewGeneration({text}),archive=JSON.parse(preview.archive);
  assert.deepEqual(world.getSnapshot().project,before);
  assert.equal(preview.summary.buildings,n);
  assert.equal(preview.archive.includes('mappo-generation-pack'),false);
  const houses=archive.project.world.entities.filter(e=>e.kind==='building');
  assert.equal(houses.length,n);
  assert.equal(houses.filter(e=>e.payload.label==='Weavers’ Hall').length,1);
  assert.equal(houses.filter(e=>(i?[8]:[5,8]).includes(e.geometry.polygons[0].outer.length)).length,n-1);
  world.applyGeneration({previewId:preview.previewId,replace:true});
  assert.deepEqual(world.getSnapshot().project,archive.project);
  assert.deepEqual(JSON.parse(world.getGenerationPreset()),p);
  world.reset({replace:true});
  assert.equal(normalized(world.getSnapshot().project),normalized(archive.project));
 }
 const invalid=[
  p=>p.formatVersion=3,p=>p.script='ignored',p=>p.forms[0].id='courtyard',
  p=>p.forms[0].outline=[[0,0],[1,0],[0,1],[1,1],[0,.5]],
  p=>p.forms[0].holes=[[[.1,.95],[.1,.99],[.2,.95]]],
  p=>p.districts[0].forms=['unknown'],p=>p.places[0].district='unknown',
  p=>p.presets[0].settings.target=2049,p=>p.presets[1].places=['unknown'],
  p=>p.forms[0].id='constructor',p=>p.places[0].color='url(fake)',
  p=>p.roads=[{id:'bad',title:'Bad',hint:'Bad',strategy:'missing'}],
  p=>p.forms=Array(9).fill(p.forms[0]),p=>p.presets[0].settings.onClick='noop'
 ];
 for(const mutate of invalid){
  const p=structuredClone(guild.defaults());mutate(p.pack);
  assert.throws(()=>nwCheckStudioPreset(p));
  assert.throws(()=>world.previewGeneration({text:JSON.stringify(p)}));
 }
 const stripped=structuredClone(guild.defaults());delete stripped.pack;
 assert.throws(()=>nwCheckStudioPreset(stripped));
 stripped.formatVersion=1;assert.throws(()=>nwCheckStudioPreset(stripped));
 assert.deepEqual(nwStudioContract(),base);
 assert.equal(nwStudioDefaults().formatVersion,1);
 return {guildTowns:2,invalid:invalid.length+2};
}

if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 verifyDiversitySeeds();
 console.table(measureDiversity());
 console.log(measureSettlementPlans());
 console.log(measureRoadTowns());
 console.log(measureParcelTowns());
 console.log(measureHouseTowns());
 console.log(measureStampTowns());
 console.log(measureDistrictTowns());
 console.log(measureCrownTowns());
 console.log(verifyGenerationStudio());
 console.log(verifyFoundry());
 console.log(await verifyGuilds());
}

// VIII-D–G. Keep the large cases off ordinary pushes. Run one layout per process if desired.
export function verifyMetropolis(patterns=NW_ROAD_PATTERNS){
 const preset=()=>{
  const p=nwStudioDefaults();
  p.formatVersion=3;
  p.advanced={shape:'natural',compactness:50,outline:[],districts:{},forms:{},scale:100,streets:null};
  return p;
 };
 const run=p=>{
  const start=performance.now(),town=nwStudioTown(p),ms=Math.round(performance.now()-start);
  const doc=JSON.parse(new TextDecoder().decode(town.bytes));
  inspect(doc.project,p.settings.target);
  assert.equal('advanced' in doc,false);
  return {ms,world:doc.project.world,plan:town.settlement};
 };
 const times={};
 for(const pattern of patterns){
  const p=preset();Object.assign(p.settings,{target:2048,pattern});
  times[pattern]=run(p).ms;
 }
 const shapes=['circle','long','crescent','sprawl','clusters','drawn'];
 const outline=[[5,5],[95,5],[95,50],[65,50],[65,95],[5,95]];
 for(const shape of shapes){
  const p=preset();p.places=[];
  Object.assign(p.advanced,{shape,outline:shape==='drawn'?outline:[],scale:85,
   districts:{merchant:1,residential:3},forms:{L:1,T:2},
   streets:{main:7,local:5,alley:2,intersections:85,deadEnds:20}});
  const {world,plan}=run(p);
  assert.deepEqual(plan.districts.map(d=>[d.name,d.count]),[['merchant',18],['residential',54]]);
  const of=k=>world.entities.filter(e=>e.kind===k);
  assert.equal(of('building').filter(b=>b.geometry.polygons[0].outer.length===6).length,24);
  const meter=nwCreateStructureMeter(),boundary=of('settlement')[0].geometry.polygons;
  for(const parcel of of('parcel'))for(const pt of parcel.geometry.polygons[0].outer)
   assert.equal(nwGeometryPointLocation(pt,boundary,meter),'inside');
  assert(of('road').every(e=>[7,5,2].includes(e.payload.width)));
  assert(plan.junctionMix.intersections>=0);
 }
 const invalid=[p=>p.settings.target=2049,p=>p.advanced.scale=0,p=>p.advanced.forms={bad:4},
  p=>p.advanced.districts={merchant:101},p=>p.advanced.shape='unknown',
  p=>Object.assign(p.advanced,{shape:'drawn',outline:[[0,0],[90,90],[0,90],[90,0]]})];
 for(const mutate of invalid){const p=preset();mutate(p);assert.throws(()=>nwCheckStudioPreset(p));}
 return {times,shapes:shapes.length,rejections:invalid.length};
}
export async function verifyAdvancedPresets(){
 const {readFile}=await import('node:fs/promises');
 const {nwCreatePlaygroundSession}=await import('../../src/native/preview-api-playground.js');
 const pack=JSON.parse(await readFile(new URL('../../docs/plans/0.4x/Weavers.generation-pack.json',import.meta.url),'utf8'));
 const world=nwCreatePlaygroundSession().api.world;
 world.generate({name:'First',preset:'small',seed:1,replace:true});
 for(const p of [nwStudioDefaults(),nwGuildStudio(pack).defaults()]){
  const prior=p.formatVersion;
  p.formatVersion=3;
  p.advanced={shape:'crescent',outline:[],compactness:80,scale:90,districts:{},forms:{},streets:null};
  p.locks.roads=42;
  const text=JSON.stringify(p);
  const preview=world.previewGeneration({text});
  world.applyGeneration({previewId:preview.previewId,replace:true});
  assert.deepEqual(JSON.parse(world.getGenerationPreset()),p);
  assert.equal(world.randomizeGenerationPreset({text,action:'reroll',layer:'all'}).effectiveSeeds.roads,42);
  const replay=()=>hash(JSON.stringify(world.getSnapshot().project).replace(/[a-f0-9]{32}/g,'namespace'));
  const baseline=replay();world.reset({replace:true});assert.equal(replay(),baseline);
  Object.assign(p.advanced,{shape:'natural',compactness:50,scale:100});
  assert.equal(world.randomizeGenerationPreset({text:JSON.stringify(p),action:'reroll',layer:'all'}).preset.formatVersion,prior);
 }
 return {advancedPresets:2};
}
