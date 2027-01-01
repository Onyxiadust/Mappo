// RR-01–05. Offline survey of Studio output. No imports from the shipping app into this script's callers.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {nwStudioDefaults,nwStudioTown} from '../../src/native/preview-generation.js';
import {nwGeometryWorldPolygons} from '../../src/native/engine/world-geometry.js';
import {nwCreateStructureMeter} from '../../src/native/engine/world-structure.js';
import {NW_ROAD_PATTERNS} from '../../src/native/engine/town-generator.js';

const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const sum=a=>a.reduce((s,v)=>s+v,0);
const mean=a=>sum(a)/a.length;
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const pairs=a=>a.map((p,i)=>[p,a[(i+1)%a.length]]);
const area=a=>Math.abs(sum(pairs(a).map(([p,q])=>p.x*q.y-p.y*q.x)))/2;
const compact=a=>4*Math.PI*area(a)/sum(pairs(a).map(([p,q])=>distance(p,q)))**2;
const cv=a=>Math.sqrt(mean(a.map(v=>(v-mean(a))**2)))/mean(a);
const round=n=>{assert(Number.isFinite(n));return Number(n.toFixed(5));};
const by=(arr,key)=>Map.groupBy(arr,key);

export function coverage(length,intervals){
 let end=0,total=0;
 for(const [a,b] of [...intervals].sort((x,y)=>x[0]-y[0])){
  const hi=Math.min(length,b);
  total+=Math.max(0,hi-Math.max(end,a));
  end=Math.max(end,hi);
 }
 return total;
}
export function survey({world,centers}){
 const {entities,relations}=world;
 const of=k=>entities.filter(e=>e.kind===k);
 const lookup=new Map(entities.map(e=>[e.id,e]));
 const links=k=>new Map(relations.filter(r=>r.kind===k).map(r=>[r.sourceId,r]));
 const access=links('access-binding'),joins=links('connection'),owners=links('admin-owner');
 const houses=of('building'),parcels=of('parcel'),roads=new Map(),angles=new Map();
 const bearing=(id,p,q)=>{
  if(!angles.has(id))angles.set(id,[]);
  angles.get(id).push(Math.atan2(q.y-p.y,q.x-p.x));
 };
 for(const {id,geometry,payload:{startId:a,endId:b}} of of('road')){
  const pts=[lookup.get(a).geometry.position,...geometry.interior,lookup.get(b).geometry.position];
  bearing(a,pts[0],pts[1]);bearing(b,pts.at(-1),pts.at(-2));
  let length=0;
  const segments=pts.slice(1).map((q,i)=>{
   const p=pts[i],d=distance(p,q);assert(d>0);
   const s={p,at:length,end:length+d,x:(q.x-p.x)/d,y:(q.y-p.y)/d};
   length+=d;return s;
  });
  roads.set(id,{a,b,length,segments,left:[],right:[],stations:[]});
 }
 const gaps=[];
 for(const dirs of angles.values())if(dirs.length>=3){
  dirs.sort((a,b)=>a-b);
  for(const [a,b] of pairs(dirs))gaps.push(((b-a+2*Math.PI)%(2*Math.PI))*180/Math.PI);
 }
 const setback=[],turn=[],shapes=[],origins=[],facades=[],rotations=[],meter=nwCreateStructureMeter();
 for(const h of houses){
  const path=access.get(h.id).targetId,join=joins.get(path),road=roads.get(join.targetId);
  const {side,distance:d}=join.payload.targetPort;
  assert(d>=0&&d<=road.length+1e-6);
  const s=road.segments.find(t=>d<=t.end)??road.segments.at(-1);
  const poly=nwGeometryWorldPolygons(h,meter);
  const offsets=poly.flatMap(g=>g.outer.map(v=>s.at+(v.x-s.p.x)*s.x+(v.y-s.p.y)*s.y));
  road[side].push([Math.min(...offsets),Math.max(...offsets)]);
  road.stations.push(d);
  const points=lookup.get(path).geometry.points;
  setback.push(sum(points.slice(1).map((p,i)=>distance(points[i],p))));
  const t=h.geometry.transform;origins.push(t);
  turn.push(Math.acos(Math.min(1,Math.abs(Math.cos(t.rotation)*s.x+Math.sin(t.rotation)*s.y)))*180/Math.PI);
  rotations.push(t.rotation);
  const ring=h.geometry.polygons[0].outer;
  const axis=k=>{
   const values=ring.map(v=>v[k]),lo=Math.min(...values),span=Math.max(...values)-lo;
   return v=>Math.round(8*(v[k]-lo)/span);
  };
  const x=axis('x'),y=axis('y');
  facades.push({key:join.targetId+'/'+side,d,form:hash(h.geometry.polygons.map(g=>[g.outer,...g.holes].map(r=>r.map(v=>[x(v),y(v)]))))});
  shapes.push(h.geometry.polygons.map(g=>[g.outer,...g.holes].map(r=>r.map(v=>[Math.round(v.x*2),Math.round(v.y*2)]))));
 }
 const all=[...roads.values()],length=sum(all.map(r=>r.length));
 const used=sum(all.map(r=>coverage(r.length,r.left)+coverage(r.length,r.right)));
 let tail=0;
 for(const r of all){
  const a=angles.get(r.a).length===1,b=angles.get(r.b).length===1;
  if(!r.stations.length){if(a||b)tail+=r.length;continue;}
  if(a)tail+=Math.min(...r.stations);
  if(b)tail+=r.length-Math.max(...r.stations);
 }
 const nearest=origins.map(p=>Math.min(...origins.filter(q=>p!==q).map(q=>distance(p,q))));
 const radial=origins.map(p=>Math.min(...centers.map(c=>distance(p,c))));
 const districts=by(houses,h=>owners.get(h.id).targetId);
 const density=[...districts].map(([id,list])=>{
  const a=sum(parcels.filter(e=>owners.get(e.id).targetId===id).map(e=>area(e.geometry.polygons[0].outer)));
  return {radius:mean(list.map(h=>radial[houses.indexOf(h)])),rate:10000*list.length/a};
 }).sort((a,b)=>a.radius-b.radius);
 let adjacent=0,same=0;
 for(const row of by(facades,f=>f.key).values()){
  row.sort((a,b)=>a.d-b.d);
  for(let i=1;i<row.length;i++){adjacent++;if(row[i].form===row[i-1].form)same++;}
 }
 const axial=1-Math.hypot(mean(rotations.map(v=>Math.sin(2*v))),mean(rotations.map(v=>Math.cos(2*v))));
 const land=of('settlement')[0].geometry.polygons[0].outer;
 const metrics={adjacent,same,axialVariance:axial,frontagePct:50*used/length,unoccupiedM:2*length-used,roadPerBuildingM:length/houses.length,
  terminalPct:100*tail/length,terminalM:tail,spacingM:mean(nearest),accessM:mean(setback),accessSD:cv(setback)*mean(setback),
  compactness:compact(land),parcelAreaCV:cv(parcels.map(e=>area(e.geometry.polygons[0].outer))),
  parcelCompactness:mean(parcels.map(e=>compact(e.geometry.polygons[0].outer))),
  misalignmentDeg:mean(turn),repeatPct:100*(1-new Set(shapes.map(hash)).size/houses.length),
  centerM:mean(radial),districtDelta:density.at(-1).rate-density[0].rate,
  angleCount:gaps.length,acuteCount:gaps.filter(v=>v<60).length,nearRightCount:gaps.filter(v=>Math.abs(v-90)<=10).length};
 return Object.fromEntries(Object.entries(metrics).map(([k,v])=>[k,round(v)]));
}
export function collect(pattern,target,seed){
 const p=nwStudioDefaults();p.seed=seed;Object.assign(p.settings,{pattern,target});
 const t=nwStudioTown(p);
 const {project,canvas,scatter,formatVersion,requiredDomains}=JSON.parse(new TextDecoder().decode(t.bytes));
 const replay=hash(JSON.stringify({project,canvas,scatter,formatVersion,requiredDomains}).replace(/[a-f0-9]{32}/g,'namespace'));
 return {pattern,target,seed,replay,...survey({world:project.world,centers:t.settlement.centers})};
}
export function summarize(rows){
 const result=[];
 for(const pattern of NW_ROAD_PATTERNS)for(const target of pattern==='organic'?[72,18,160]:[72]){
  const part=rows.filter(r=>r.pattern===pattern&&r.target===target).sort((a,b)=>a.seed-b.seed);
  assert.deepEqual(part.map(r=>r.seed),Array.from({length:32},(_,i)=>i));
  const metrics=Object.keys(part[0]).slice(4);
  for(const row of part){
   assert.match(row.replay,/^[0-9a-f]{64}$/);
   assert.deepEqual(Object.keys(row).slice(4),metrics);
  }
  result.push({pattern,target,replays:hash(part.map(r=>r.replay)),measurements:hash(part),
   means:Object.fromEntries(metrics.map(k=>[k,round(mean(part.map(r=>r[k])))]))});
 }
 assert.equal(rows.length,288);
 return result;
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 const [cmd,...args]=process.argv.slice(2);
 if(cmd==='sample'){
  for(const pattern of args.length?args:NW_ROAD_PATTERNS)for(const n of pattern==='organic'?[72,18,160]:[72])
   for(let seed=0;seed<32;seed++)console.log(JSON.stringify(collect(pattern,n,seed)));
 }else if(cmd==='check'||cmd==='summary'){
  const groups=summarize(args.flatMap(file=>readFileSync(file,'utf8').trim().split('\n').map(s=>JSON.parse(s))));
  if(cmd==='check')assert.deepEqual(groups,JSON.parse(readFileSync(new URL('../../docs/development/metrics/royal-realism.json',import.meta.url))));
  console.log(JSON.stringify(groups,null,2));
 }else throw Error('Use sample [layouts], summary files or check files');
}
