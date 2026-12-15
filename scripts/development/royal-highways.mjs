// Royal Realism III. Exercise the actual archived road graph independently of the overlay.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {nwStudioTown,nwStudioDefaults,nwGuildStudio} from '../../src/native/preview-generation.js';
import {NW_ROAD_PATTERNS} from '../../src/native/engine/town-generator.js';
import {nwGeometryPointLocation} from '../../src/native/engine/world-geometry.js';
import {nwCreateStructureMeter} from '../../src/native/engine/world-structure.js';

// Optional fourth batch modes reuse the same independent archive checks.
const variant=process.argv[3];
assert([undefined,'streets','local','frontier','rim'].includes(variant));
const sides=['north','east','south','west'];
const hearts=[['market',[16,25]],['temple',[70,72]],['castle',[90,15]]].map(([kind,position])=>({kind,position,strength:100}));
function prove(pattern,target,seed,alignment,exits,shape='natural',p=nwStudioDefaults()){
 const outline=shape==='drawn'?[[5,5],[95,5],[95,50],[65,50],[65,95],[5,95]]:[];
 const streets=seed%2?{main:7,local:5,alley:2,intersections:60,deadEnds:50}:null;
 const centers=Math.min(target,3);
 Object.assign(p.settings,{pattern,target,centers});
 if(target<6)p.places=[];
 Object.assign(p,{formatVersion:5,generator:3,seed,hearts:hearts.slice(0,centers),
  advanced:{shape,outline,compactness:50,scale:100,districts:{},forms:{},streets},
  highways:{alignment,exits}});
 let reference;
 const frontier=variant==='frontier'||variant==='rim';
 if(frontier){
  if(variant==='rim')delete p.highways;
  if(seed%2===0)p.forgotten={circulation:50,trim:true,alleys:true,footpaths:true};
  p.frontier={taper:alignment,clusters:4,gaps:100};
  p.formatVersion=7;
 }else if(variant){
  if(variant==='local'){delete p.highways;p.formatVersion=4;}
  reference=nwStudioTown(p).settlement;
  p.formatVersion=6;
  p.forgotten={circulation:alignment,trim:true,alleys:true,footpaths:seed%2===0};
 }
 const {bytes,settlement:t}=nwStudioTown(p),plan=t.highways;
 const doc=JSON.parse(new TextDecoder().decode(bytes)),{entities,relations}=doc.project.world;
 const of=kind=>entities.filter(e=>e.kind===kind);
 const graph=new Map(of('junction').map(j=>[j.id,[]]));
 const pos=new Map(of('junction').map(j=>[j.id,j.geometry.position]));
 const key=points=>JSON.stringify(points.map(q=>[q.x,q.y]));
 const byPath=new Map(),roads=new Set();
 for(const road of of('road')){
  const {startId:a,endId:b}=road.payload;
  graph.get(a).push(b);graph.get(b).push(a);
  roads.add(road.id);byPath.set(key([pos.get(a),...road.geometry.interior,pos.get(b)]),road);
 }
 const seen=new Set([graph.keys().next().value]);
 for(const v of seen)for(const next of graph.get(v))seen.add(next);
 assert.equal(seen.size,graph.size);
 const links=kind=>new Map(relations.filter(r=>r.kind===kind).map(r=>[r.sourceId,r.targetId]));
 const access=links('access-binding'),joins=links('connection');
 assert.equal(of('building').length,target);
 for(const b of of('building'))assert(roads.has(joins.get(access.get(b.id))));
 if(frontier){
  const land=of('settlement')[0].geometry.polygons;
  assert.deepEqual(land[0].outer,t.frontier.boundary);
  assert.equal(t.frontier.commons.reduce((n,g)=>n+g.sites,0),t.open.length);
  assert.equal(t.open.length,Math.ceil(target*p.settings.openPercent/(100-p.settings.openPercent)));
  const meter=nwCreateStructureMeter();
  for(const e of of('parcel'))for(const point of e.geometry.polygons[0].outer)
   assert.equal(nwGeometryPointLocation(point,land,meter),'inside');
  for(const group of t.frontier.outposts){
   assert(group.buildings>=3);
   assert(t.sites.some(s=>s.x===group.x&&s.y===group.y));
  }
  assert(t.frontier.outposts.length<=p.frontier.clusters);
 }else if(variant){
  const f=t.forgotten;
  assert.equal(t.roads+f.removed,reference.roads);
  assert.deepEqual(t.highways,reference.highways);
  assert.deepEqual(t.sites,reference.sites);
  assert.equal(f.lines.length,f.alleys+f.shortcuts);
  if(!alignment)assert.equal(f.shortcuts,0);
  const optional=new Set();
  for(const line of f.lines){
   const r=byPath.get(key(line.points));assert(r);
   assert.equal(r.payload.width,line.width);
   if(line.kind==='alley'){assert(line.width<=3);continue;}
   assert.equal(line.kind,p.forgotten.footpaths?'footpath':'loop');
   if(p.forgotten.footpaths)assert.equal(line.width,1.5);
   optional.add(r.id);
  }
  const core=new Map([...graph.keys()].map(id=>[id,[]]));
  for(const r of of('road'))if(!optional.has(r.id)){
   const {startId:a,endId:b}=r.payload;
   core.get(a).push(b);core.get(b).push(a);
  }
  const connected=new Set([core.keys().next().value]);
  for(const v of connected)for(const next of core.get(v))connected.add(next);
  assert.equal(connected.size,core.size);
 }
 if(plan){
 const lines=plan.lines.map(line=>{
  const road=byPath.get(key(line.points));
  assert(road);assert.equal(road.payload.width,line.width);assert(line.width>=(streets?.main??8));
  return road.payload;
 });
 assert.equal(plan.centers.length,centers);
 assert.deepEqual(plan.exits.map(e=>e.direction).sort(),[...exits].sort());
 // Anchor site coordinates lie 9 m off their particular supporting segment.
 for(const [i,c] of t.centers.entries()){
  const points=plan.lines[plan.centers[i].at(-1)].points;
  assert(points.slice(1).some((q,j)=>{
   const a=points[j],u=q.x-a.x,v=q.y-a.y;
   const along=((c.x-a.x)*u+(c.y-a.y)*v)/(u*u+v*v);
   return along>=0&&along<=1&&Math.abs(Math.hypot(c.x-a.x-along*u,c.y-a.y-along*v)-9)<1e-5;
  }));
 }
 const used=new Set();
 for(const route of [...plan.centers,...plan.exits.map(e=>e.path)]){
  assert.equal(route[0],plan.centers[0][0]);
  const first=lines[route[0]];
  let ends=[first.startId,first.endId];
  for(const [i,id] of route.entries()){
   used.add(id);if(!i)continue;
   const r=lines[id];
   assert(ends.includes(r.startId)||ends.includes(r.endId));
   ends=[ends.includes(r.startId)?r.endId:r.startId];
  }
 }
 assert.equal(used.size,lines.length);
 for(const e of plan.exits){
  const index=e.path.at(-1),line=plan.lines[index],end=line.points.at(-1);
  const delta={north:end.y-line.points[0].y,east:end.x-line.points[0].x,south:line.points[0].y-end.y,west:line.points[0].x-end.x};
  assert(delta[e.direction]>0);
  assert.equal(line.exit,e.direction);assert.equal(graph.get(lines[index].endId).length,1);
  assert(![...joins.values()].includes(byPath.get(key(line.points)).id));
  const land=of('settlement')[0].geometry.polygons;
  if(shape!=='natural')for(const pt of line.points)assert.equal(nwGeometryPointLocation(pt,land,nwCreateStructureMeter()),'inside');
  else assert.equal(nwGeometryPointLocation(end,land,nwCreateStructureMeter()),'outside');
 }
 }
 const digest=createHash('sha256').update(JSON.stringify(doc.project).replace(/[a-f0-9]{32}/g,'ID')).digest('hex');
 console.log(JSON.stringify({pattern,target,seed,alignment,exits,shape,roads:roads.size,primary:plan?.lines.length??0,...(frontier?{outposts:t.frontier.outposts.length,open:t.open.length,vertices:t.outer.length}:variant?{forgotten:{...t.forgotten,lines:undefined}}:{}),digest}));
}
const mode=process.argv[2];
if(mode==='large'){
 for(const pattern of NW_ROAD_PATTERNS)prove(pattern,2048,42,60,sides);
}else{
 assert(!mode);
 for(const pattern of NW_ROAD_PATTERNS){
  for(const [i,n] of [1,2,18,72,192,193].entries())prove(pattern,n,i,100,sides.slice(0,i%5));
  for(const seed of [0,17,42,4294967295])for(const alignment of [0,100])prove(pattern,72,seed,alignment,sides);
 }
 for(const shape of ['circle','long','clusters','drawn','sprawl','crescent'])prove('organic',100,17,60,sides,shape);
 const pack=JSON.parse(readFileSync(new URL('../../docs/plans/0.4x/Weavers.generation-pack.json',import.meta.url)));
 const p=nwGuildStudio(pack).defaults();
 prove(p.settings.pattern,72,42,60,sides,'natural',p);
}
