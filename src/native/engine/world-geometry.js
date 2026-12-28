import {nwCreateTerrainPreparation,nwTerrainDraftKey} from './world-terrain.js';
import {nwValidateWaterPhysical,nwBridgeDecks} from './world-water.js';
import {nwPreparationFrozenSeen} from './acceleration-clock.js';
import {accelerationClock} from './acceleration-clock.js';
import {nwLedgerMeasure} from './world-ledger.js';
import { nwPosePoint } from './world-pose.js';
import { NwDiagnosticError,nwGetDiagnostic,nwIsEngineRefusal } from './world-diagnostic.js';
// NW-01c B: native geometry and flat physical interaction stage.
// Structural validation is mandatory first. No mutation, legacy imports or
// accepted-world authority. Coordinates refer to represented binary64 values.
import { nwLabelCheckScope, nwIsNativeWorkMeter, nwReflexRingScope, NW_LIMITS, nwCreateStructureMeter, nwValidateStructure, nwDraftStructureRows } from './world-structure.js';
import { nwPureFact } from './world-facts.js';

export const nwPrepareTerrainBands=nwCreateTerrainPreparation({nwTerrainRowLocator,nwValidateAreaShape:nwGeoTerrainShape,nwGeometryPointLocation,nwGeometryPolygonsContact,nwSegmentRelation});

export const NW_GEOMETRY_LIMITS=Object.freeze({edge:0.01,area:0.0001,exactSurcharge:8});
const nwGeoBits=new DataView(new ArrayBuffer(8));
function nwGeoFail(message,code='GEOMETRIC_CONFLICT',evidence={}){throw new NwDiagnosticError(code,('Native world geometry: '+message).slice(0,1000),evidence,'geometry');}
function nwGeoPoint(p){
 if(!p||typeof p.x!=='number'||typeof p.y!=='number'||!Number.isFinite(p.x)||!Number.isFinite(p.y)||
    Math.abs(p.x)>NW_LIMITS.coordinate||Math.abs(p.y)>NW_LIMITS.coordinate)nwGeoFail('coordinate outside envelope');
 return p;
}
function nwAccelerationDyadicOriginal(n){
 nwGeoBits.setFloat64(0,n,false);
 const bits=nwGeoBits.getBigUint64(0,false),exp=Number((bits>>52n)&2047n);
 const f=bits&((1n<<52n)-1n);
 const value=exp===0?f:((1n<<52n)|f)<<BigInt(exp-1);
 return (bits>>63n)===1n?-value:value;
}
function nwGeoVec(a,b){return [nwGeoDyadic(b.x)-nwGeoDyadic(a.x),nwGeoDyadic(b.y)-nwGeoDyadic(a.y)];}
function nwGeoCross(u,v){return u[0]*v[1]-u[1]*v[0];}
function nwGeoDot(u,v){return u[0]*v[0]+u[1]*v[1];}
function nwGeoSign(n){return n>0?1:n<0?-1:0;}
function nwGeoSame(a,b){return a.x===b.x&&a.y===b.y;}
function nwGeoOrient(a,b,c,m){
 m.spend();
 // Equal binary64 coordinates make one product exactly zero. Compare
 // signs directly, including zero-length edges and subnormal differences.
 if(a.x===b.x)return -Math.sign(b.y-a.y)*Math.sign(c.x-a.x)||0;
 if(a.y===b.y)return Math.sign(b.x-a.x)*Math.sign(c.y-a.y)||0;
 const x=b.x-a.x,y=b.y-a.y,u=c.x-a.x,v=c.y-a.y;
 const l=x*v,r=y*u,det=l-r,sum=Math.abs(l)+Math.abs(r);
 // Conservative roundoff filter. Tiny/uncertain determinants use exact
 // dyadic arithmetic, including subnormal inputs and exact zero.
 if(sum>1e-280&&Math.abs(det)>8*Number.EPSILON*sum)return nwGeoSign(det);
 m.spend(NW_GEOMETRY_LIMITS.exactSurcharge);
 return nwGeoSign(nwGeoCross(nwGeoVec(a,b),nwGeoVec(a,c)));
}
export function nwOrientation(a,b,c,m=nwCreateStructureMeter()){
 return nwGeoOrient(nwGeoPoint(a),nwGeoPoint(b),nwGeoPoint(c),m);
}
function nwGeoOn(a,b,p){
 return p.x>=Math.min(a.x,b.x)&&p.x<=Math.max(a.x,b.x)&&p.y>=Math.min(a.y,b.y)&&p.y<=Math.max(a.y,b.y);
}
function nwGeoSegment(a,b,c,d,m){
 m.spend();
 if(Math.max(a.x,b.x)<Math.min(c.x,d.x)||Math.max(c.x,d.x)<Math.min(a.x,b.x)||
    Math.max(a.y,b.y)<Math.min(c.y,d.y)||Math.max(c.y,d.y)<Math.min(a.y,b.y))return 'disjoint';
 const o1=nwGeoOrient(a,b,c,m),o2=nwGeoOrient(a,b,d,m),o3=nwGeoOrient(c,d,a,m),o4=nwGeoOrient(c,d,b,m);
 if(o1*o2<0&&o3*o4<0)return 'cross';
 if(o1===0&&o2===0&&o3===0&&o4===0){
  const axis=Math.abs(b.x-a.x)>=Math.abs(b.y-a.y)?'x':'y';
  const lo=Math.max(Math.min(a[axis],b[axis]),Math.min(c[axis],d[axis]));
  const hi=Math.min(Math.max(a[axis],b[axis]),Math.max(c[axis],d[axis]));
  return hi>lo?'overlap':hi===lo?'touch':'disjoint';
 }
 return (o1===0&&nwGeoOn(a,b,c))||(o2===0&&nwGeoOn(a,b,d))||
        (o3===0&&nwGeoOn(c,d,a))||(o4===0&&nwGeoOn(c,d,b))?'touch':'disjoint';
}
export function nwSegmentRelation(a,b,c,d,m=nwCreateStructureMeter()){
 for(const p of [a,b,c,d])nwGeoPoint(p);
 if(nwGeoSame(a,b)||nwGeoSame(c,d))nwGeoFail('degenerate segment');
 return nwGeoSegment(a,b,c,d,m);
}
function nwGeoLengthFloor(a,b,m,filtered=true){
 // Correct rounding is monotone. A component strictly above the
 // represented floor proves the vector length clears it.
 if(filtered){
  m.spend();
  if(Math.max(Math.abs(b.x-a.x),Math.abs(b.y-a.y))>NW_GEOMETRY_LIMITS.edge)return;
 }
 m.spend(NW_GEOMETRY_LIMITS.exactSurcharge);
 const v=nwGeoVec(a,b),floor=nwGeoDyadic(NW_GEOMETRY_LIMITS.edge);
 if(nwGeoDot(v,v)<floor*floor)nwGeoFail('edge below numerical floor');
}
function nwGeoArea2(r,m){
 // Translation to local origin is exact for the represented binary64 values.
 let twice=0n;
 for(let i=1;i<r.length-1;i++){
  m.spend(NW_GEOMETRY_LIMITS.exactSurcharge);
  twice+=nwGeoCross(nwGeoVec(r[0],r[i]),nwGeoVec(r[0],r[i+1]));
 }
 return twice;
}
// A translation of an integer ring preserves every edge, winding, area
// and intersection. Within the coordinate envelope, differences are exact.
// Keep the complete ordered sequence and sign, never a hash or a bounding box.
// This bounded table belongs to one authenticated Apply or replay scope.
const nwReflexRings=new WeakMap();
function nwGeoCheckRing(r,sign,m){
 const token=nwReflexRingScope(m);
 if(token&&r.length===4){
  // Four alternating axis edges with both spans strictly above the
  // length floor imply simplicity and area above the current floor.
  m.spend(4);
  const [a,b,c,d]=r;
  const horizontal=a.y===b.y&&b.x===c.x&&c.y===d.y&&d.x===a.x;
  const vertical=a.x===b.x&&b.y===c.y&&c.x===d.x&&d.y===a.y;
  const x=c.x-a.x,y=c.y-a.y;
  if((horizontal||vertical)&&Math.abs(x)>NW_GEOMETRY_LIMITS.edge&&Math.abs(y)>NW_GEOMETRY_LIMITS.edge&&
     (horizontal?1:-1)*sign*x*y>NW_GEOMETRY_LIMITS.area+1e-12){
   for(const point of r)nwGeoPoint(point);
   return;
  }
 }
 if(!token||r.length<3||r.length>16)return nwGeoCheckRingExact(r,sign,m);
 let key=String(sign);
 for(const p of r){
  m.spend();
  if(!Number.isSafeInteger(p.x)||!Number.isSafeInteger(p.y)||
     Math.abs(p.x)>NW_LIMITS.coordinate||Math.abs(p.y)>NW_LIMITS.coordinate)return nwGeoCheckRingExact(r,sign,m);
  key+='|'+(p.x-r[0].x)+','+(p.y-r[0].y);
 }
 m.spend();
 let seen=nwReflexRings.get(token);
 if(seen?.has(key))return;
 nwGeoCheckRingExact(r,sign,m);
 if(!seen){seen=new Set();nwReflexRings.set(token,seen);}
 if(seen.size<256){m.spend();seen.add(key);}
}
function nwGeoCheckRingExact(r,sign,m,filtered=true){
 for(let i=0;i<r.length;i++){
  nwGeoPoint(r[i]);nwGeoLengthFloor(r[i],r[(i+1)%r.length],m,filtered);
 }
 // A triangle fan has two products of differences per triangle.
 // Bound all differences, products and accumulation errors by a
 // conservative multiple of the unsigned sum (at most 128 vertices).
 // The absolute margin covers underflow. Uncertain cases stay exact.
 let twice=0,magnitude=0;
 if(filtered)for(let i=1;i<r.length-1;i++){
  m.spend();
  const a=r[i],b=r[i+1],o=r[0];
  const l=(a.x-o.x)*(b.y-o.y),v=(a.y-o.y)*(b.x-o.x);
  twice+=l-v;magnitude+=Math.abs(l)+Math.abs(v);
 }
 if(!(r.length<=128&&sign*twice>2*NW_GEOMETRY_LIMITS.area+1e-10*(1+magnitude))){
  const area=nwGeoArea2(r,m),floor=nwGeoDyadic(NW_GEOMETRY_LIMITS.area)<<1075n;
  if(sign===1?area<floor:area>-floor)nwGeoFail('ring winding or area floor');
 }
 for(let i=0;i<r.length;i++)for(let j=i+1;j<r.length;j++){
  m.spend();
  const adjacent=j===i+1||(i===0&&j===r.length-1);
  const rel=adjacent?(j===i+1?nwTwoKAdjacent(r[i],r[j],r[(j+1)%r.length],m):nwTwoKAdjacent(r[j],r[0],r[1],m)):nwGeoSegment(r[i],r[(i+1)%r.length],r[j],r[(j+1)%r.length],m);
  if(adjacent?rel!=='touch':rel!=='disjoint')nwGeoFail('non-simple ring');
 }
}
// Standalone town recipes compare draft layouts by the exact remaining
// work of a synchronous trial edit. Preserve the scan cost for that trial
// only. Real edits, world generation and reopened archives use the index.
let nwTownTrialDepth=0;
export function nwTownTrialScan(){return nwTownTrialDepth>0;}
export function nwWithTownTrialScan(run){
 nwTownTrialDepth++;
 try{return run();}finally{nwTownTrialDepth--;}
}

// Private to this validation pass. Bucket both endpoints inclusively with
// the same monotone mapping used by queries. A horizontal winding ray
// cannot meet edges from any other bucket. Keep the original edge order.
function nwTerrainEdgeIndex(ring,box,m){
 const n=Math.ceil(Math.sqrt(ring.length)),height=box.maxY-box.minY;
 const slot=y=>Math.max(0,Math.min(n-1,Math.floor((y-box.minY)/height*n)));
 const buckets=Array.from({length:n},()=>{m.spend();return [];});
 const edges=ring.map((a,i)=>{
  const b=ring[(i+1)%ring.length],bounds=nwGeoBox([a,b],m);
  for(let j=slot(bounds.minY);j<=slot(bounds.maxY);j++){m.spend();buckets[j].push(i);}
  return bounds;
 });
 function visit(box,pad,fn){
  const low=slot(box.minY-pad-1e-8),high=slot(box.maxY+pad+1e-8);
  for(let j=low;j<=high;j++){
   m.spend();
   for(const i of buckets[j]){
    m.spend();
    // An edge spanning several buckets is needed only on first contact.
    if(j!==low&&slot(edges[i].minY)<j)continue;
    if(nwGeoBoxesMeet(box,edges[i],pad))fn(i);
   }
  }
 }
 return {edges,at:y=>buckets[slot(y)],visit};
}
// Survey-only. Prepared bands have one immutable outer ring and no holes.
// Keep the last horizontal scan line per ring, including horizontal edges
// and both endpoints. Near exhaustion use the original single-charge walk.
function nwTerrainRowLocator(){
 const lines=new WeakMap();
 return (p,polygons,m)=>{
  const r=polygons[0].outer;
  if(r.length<8||!nwIsNativeWorkMeter(m)||m.snapshot().remaining<1+r.length*(2+NW_GEOMETRY_LIMITS.exactSurcharge))
   return nwGeometryPointLocation(p,polygons,m);
  nwGeoPoint(p);m.spend();
  let line=lines.get(r);
  if(!line||line.y!==p.y){
   const ids=[];
   for(let i=0;i<r.length;i++){
    const a=r[i],b=r[(i+1)%r.length];
    if(p.y>=Math.min(a.y,b.y)&&p.y<=Math.max(a.y,b.y))ids.push(i);
   }
   line={y:p.y,ids};lines.set(r,line);
  }
  return nwGeoInRing(p,r,m,null,line.ids);
 };
}
function nwGeoInRing(p,r,m,index=null,scan=null){
 let winding=0;
 const ids=scan??index?.at(p.y);
 for(let j=0;j<(ids?.length??r.length);j++){
  const i=ids?ids[j]:j,a=r[i],b=r[(i+1)%r.length];
  // Retain the exact scan cost through the first boundary hit, including
  // skipped edges. Existing spatial indexes charge only their candidates.
  m.spend(scan?i-(j?ids[j-1]:-1):1);
  if(p.y<Math.min(a.y,b.y)||p.y>Math.max(a.y,b.y))continue;
  const o=nwGeoOrient(a,b,p,m);
  if(o===0&&nwGeoOn(a,b,p))return 'boundary';
  if(a.y<=p.y&&b.y>p.y&&o>0)winding++;
  if(a.y>p.y&&b.y<=p.y&&o<0)winding--;
 }
 if(scan){const tail=r.length-1-(ids.at(-1)??-1);if(tail)m.spend(tail);}
 return winding===0?'outside':'inside';
}
function nwGeoRingsMeet(a,b,m){
 for(let i=0;i<a.length;i++)for(let j=0;j<b.length;j++){
  m.spend();
  if(nwGeoSegment(a[i],a[(i+1)%a.length],b[j],b[(j+1)%b.length],m)!=='disjoint')return true;
 }
 return false;
}
function nwGeoRings(p){return [p.outer,...p.holes];}
function nwGeoInPolygon(point,p,m){
 const outer=nwGeoInRing(point,p.outer,m);
 if(outer!=='inside')return outer;
 for(const hole of p.holes){
  const loc=nwGeoInRing(point,hole,m);
  if(loc==='boundary')return 'boundary';
  if(loc==='inside')return 'outside';
 }
 return 'inside';
}
function nwAccelerationOriginalnwGeoPolygonsMeet(a,b,m){
 for(const r of nwGeoRings(a))for(const s of nwGeoRings(b))if(nwGeoRingsMeet(r,s,m))return true;
 return nwGeoInPolygon(a.outer[0],b,m)!=='outside'||nwGeoInPolygon(b.outer[0],a,m)!=='outside';
}
function nwAccelerationOriginalnwGeoCheckPolygons(ps,m,detached=false){
 // Detached area inputs include scatter masks with fixed work accounting.
 const check=detached?(r,sign,m)=>nwGeoCheckRingExact(r,sign,m,false):nwGeoCheckRing;
 for(const p of ps){
  check(p.outer,1,m);
  for(const h of p.holes){
   check(h,-1,m);
   if(nwGeoInRing(h[0],p.outer,m)!=='inside'||nwGeoRingsMeet(h,p.outer,m))nwGeoFail('hole outside or touching outer ring');
  }
  for(let i=0;i<p.holes.length;i++)for(let j=i+1;j<p.holes.length;j++){
   m.spend();const a=p.holes[i],b=p.holes[j];
   if(nwGeoRingsMeet(a,b,m)||nwGeoInRing(a[0],b,m)!=='outside'||nwGeoInRing(b[0],a,m)!=='outside')nwGeoFail('holes overlap or touch');
  }
 }
 for(let i=0;i<ps.length;i++)for(let j=i+1;j<ps.length;j++){
  m.spend();if(nwGeoPolygonsMeet(ps[i],ps[j],m))nwGeoFail('multipart overlap or touch');
 }
}
// Reuse only the work of a successful polygon predicate, inside the
// normal fact lookup. Structure has already established deep immutability.
// The source polygon list is the key for local/planar checks. The complete
// geometry, including its pose, is the key for freshly projected vertices.
function nwLabelPolygonTables(){
 return {source:new WeakMap(),world:new WeakMap(),terrain:new WeakMap()};
}
const nwLabelPolygons={proposed:nwLabelPolygonTables(),reconstructed:nwLabelPolygonTables(),original:nwLabelPolygonTables()};
function nwLabelPolygonScope(project,m){
 const scope=nwLabelCheckScope(project,m);
 if(!scope||!!nwReflexRingScope(m)!==(scope.role!=='proposed'))return null;
 return nwLabelPolygons[scope.role];
}
// Small integer rings can consult and populate the translation table in
// this Apply. Both the debit and subsequent rings depend on that order.
function nwGeoStatefulRing(r){
 return r.length>=3&&r.length<=16&&r.every(p=>Number.isSafeInteger(p.x)&&Number.isSafeInteger(p.y));
}
function nwGeoLabelPolygons(ps,m,table,key,detached=false){
 if(!table)return nwGeoCheckPolygons(ps,m,detached);
 const prior=table.get(key),start=m.snapshot();
 if(prior&&prior<=start.remaining){m.spend(prior);return;}
 nwGeoCheckPolygons(ps,m,detached);
 if(!detached&&nwReflexRingScope(m)&&ps.some(p=>nwGeoStatefulRing(p.outer)||p.holes.some(nwGeoStatefulRing)))return;
 table.set(key,m.snapshot().spent-start.spent);
}
// Terrain builds a private detached copy. Match every ordered coordinate
// against the checked source band before consulting its separate exact
// (unfiltered) predicate. The terrain provider still checks ancestry,
// containment, contact and the current heights.
const nwLabelTerrainChecks=new WeakMap();
function nwGeoTerrainShape(entity,m){
 const context=nwLabelTerrainChecks.get(m);
 const band=context?.entities.get(entity.id);
 if(band?.kind!=='terrainBand')return nwValidateAreaShape(entity,m);
 const source=band.geometry.polygons,ps=entity.geometry.polygons;
 if(ps.length!==1||ps[0].holes.length||ps[0].outer.length!==source[0].outer.length||
    !ps[0].outer.every((p,i)=>Object.is(p.x,source[0].outer[i].x)&&Object.is(p.y,source[0].outer[i].y)))
  return nwValidateAreaShape(entity,m);
 m.spend();
 nwGeoLabelPolygons(ps,m,context.table,source,true);
}
function nwGeoCheckCached(ps,m,labels=null,exact=null){
 m.spend();const origin=nwTwoKGeometryOrigins.get(ps);return nwPureFact(m,origin?'world-polygon-valid-v1':'polygon-valid-v1',[origin??ps],0,()=>{
  // An area row includes the leading debit already charged above.
  if(exact&&exact.cost>1&&exact.cost-1<=m.snapshot().remaining)m.spend(exact.cost-1);
  else nwGeoLabelPolygons(ps,m,labels?.source,ps);
  return true;
 });
}
function nwGeoPrepared(g,m){
 const ps=nwGeoTransformPolygons(g.polygons,g.transform,m);m.spend();nwTwoKGeometryOrigins.set(ps,g);return ps;
}
function nwAccelerationOriginalnwGeoTransformPolygons(ps,t,m){
 const ring=r=>r.map(p=>{
  m.spend();
  return nwGeoPoint(nwPosePoint(p,t));
 });
 return ps.map(p=>({outer:ring(p.outer),holes:p.holes.map(ring)}));
}
function nwAccelerationOriginalnwGeoCheckPath(points,m){
 for(let i=0;i<points.length-1;i++)nwGeoLengthFloor(points[i],points[i+1],m);
 for(let i=0;i<points.length-1;i++)for(let j=i+1;j<points.length-1;j++){
  m.spend();const rel=nwGeoSegment(points[i],points[i+1],points[j],points[j+1],m);
  if(j===i+1?rel!=='touch':rel!=='disjoint')nwGeoFail('non-simple path');
 }
}
function nwGeoBox(points,m){
 const b={minX:Infinity,minY:Infinity,maxX:-Infinity,maxY:-Infinity};
 for(const p of points){m.spend();b.minX=Math.min(b.minX,p.x);b.minY=Math.min(b.minY,p.y);b.maxX=Math.max(b.maxX,p.x);b.maxY=Math.max(b.maxY,p.y);}
 return b;
}
function nwGeoPolyBox(ps,m){
 const b={minX:Infinity,minY:Infinity,maxX:-Infinity,maxY:-Infinity};
 for(const p of ps){const q=nwGeoBox(p.outer,m);b.minX=Math.min(b.minX,q.minX);b.minY=Math.min(b.minY,q.minY);b.maxX=Math.max(b.maxX,q.maxX);b.maxY=Math.max(b.maxY,q.maxY);}
 return b;
}
function nwGeoBoxesMeet(a,b,pad=0){
 // Broad phase only: deliberately conservative rounding margin. Never
 // used to classify actual contact or grant a clearance exemption.
 const r=pad+1e-8;
 return a.maxX+r>=b.minX&&b.maxX+r>=a.minX&&a.maxY+r>=b.minY&&b.maxY+r>=a.minY;
}
// RC-3B: optional caller-owned, bounded runtime index context. Only cell
// membership and ordered record IDs survive; no validation receipts or geometry.
// Every validation prepares fresh boxes and reconciles membership before use.
// The exact box predicate still runs in the original canonical pair order.
const NW_GEO_INDEX_CONTEXTS=new WeakMap(),NW_GEO_REVIEW_METERS=new WeakMap();
// Root Review and explicitly scoped coordinator candidate construction.
// No implicit propagation through leases; independent Review proofs may
// explicitly open separate fresh contexts. Apply does not attach.
export function nwOpenGeometryReview(m,token,{proofEnabled=false,localBase=null,draft=false,staging=false}={}){
 if(!NW_GEO_INDEX_CONTEXTS.has(token)||NW_GEO_REVIEW_METERS.has(m))nwGeoFail('invalid internal review index scope','INVALID_INPUT');
 const counts={calls:0,completed:0,rebuilt:0,reused:0,updated:0,scan:0,coordinatorCalls:0,coordinatorCompleted:0,obstructionCalls:0,obstructionCompleted:0,obstructionFiltered:0,obstructionSetupWork:0};
 if(proofEnabled)Object.assign(counts,{proofScopes:0,proofCalls:0,proofCompleted:0,proofFiltered:0,proofReused:0});
 if(localBase)Object.assign(counts,{localCalls:0,localPairs:0,localUnchanged:0,localFallbacks:0});
 const scope={token,counts,proofEnabled,localBase,draft,staging};NW_GEO_REVIEW_METERS.set(m,scope);
 return Object.freeze({
  close(){if(NW_GEO_REVIEW_METERS.get(m)===scope)NW_GEO_REVIEW_METERS.delete(m);},
  proof(meter,eligible,run){return proofEnabled&&eligible?nwFreshGeometryProof(meter,counts,run,localBase):run();},
  stats(){return Object.freeze({...counts});}
 });
}
// Each independent proof creates and discards its own index. It retains the
// original meter/lease and never inherits the candidate index or approval.
function nwFreshGeometryProof(m,counts,run,localBase=null){
 const token=nwCreateGeometryIndexContext(),scope=nwOpenGeometryReview(m,token,{localBase});
 counts.proofScopes++;
 try{return run();}
 finally{
  scope.close();nwResetGeometryIndexContext(token);
  const stats=scope.stats();counts.proofCalls+=stats.calls;counts.proofCompleted+=stats.completed;counts.proofFiltered+=stats.obstructionFiltered;counts.proofReused+=stats.reused;
  if(localBase)for(const key of ['localCalls','localPairs','localUnchanged','localFallbacks'])counts[key]+=stats[key];
 }
}
export function nwWithCoordinatorProof(root,m,eligible,run){
 const parent=NW_GEO_REVIEW_METERS.get(root);
 return parent?.proofEnabled&&eligible?nwFreshGeometryProof(m,parent.counts,run):run();
}
// The coordinator borrows the existing review index only for the synchronous
// candidate builder. Both meters still charge the original bounded lease.
// Do not extend this to independent verification or unrelated sub-meters.
export function nwWithGeometryCandidate(root,m,build){
 const parent=NW_GEO_REVIEW_METERS.get(root);
 if(!parent)return build();
 if(root===m||NW_GEO_REVIEW_METERS.has(m))nwGeoFail('invalid internal candidate index scope','INVALID_INPUT');
 const scope={token:parent.token,counts:parent.counts,coordinator:true};
 NW_GEO_REVIEW_METERS.set(m,scope);
 try{return build();}
 finally{NW_GEO_REVIEW_METERS.delete(m);}
}
// Share the same explicit candidate scope; no new meter or budget. The
// default reference validator remains available even inside a scope.
export function nwReviewObstructionMode(m){
 return NW_GEO_REVIEW_METERS.has(m)?'bounds':'scan';
}
export function nwRecordReviewObstructions(m,counts){
 const scope=NW_GEO_REVIEW_METERS.get(m);
 if(!scope)return;
 scope.counts.obstructionCompleted++;
 scope.counts.obstructionFiltered+=counts.filtered;
 scope.counts.obstructionSetupWork+=counts.setupWork;
}
export function nwBeginReviewObstructions(m){
 const scope=NW_GEO_REVIEW_METERS.get(m);
 if(scope)scope.counts.obstructionCalls++;
}
export function nwValidateGeometryForReview(project,m){
 const scope=NW_GEO_REVIEW_METERS.get(m);
 if(!scope)return nwValidateGeometry(project,m);
 scope.counts.calls++;if(scope.coordinator)scope.counts.coordinatorCalls++;
 const evidence=nwValidateGeometry(project,m,{broadPhase:'adaptive',indexContext:scope.token,localBase:scope.localBase??null});
 if(scope.localBase){if(evidence.locality){scope.counts.localCalls++;scope.counts.localPairs+=evidence.locality.pairs;scope.counts.localUnchanged+=evidence.locality.unchanged;}else scope.counts.localFallbacks++;}
 scope.counts.completed++;if(scope.coordinator)scope.counts.coordinatorCompleted++;
 for(const mode of Object.values(evidence.indexLifecycle))scope.counts[mode]++;
 return evidence;
}
export function nwCreateGeometryIndexContext(){
 const token=Object.freeze({});NW_GEO_INDEX_CONTEXTS.set(token,null);return token;
}
export function nwResetGeometryIndexContext(token){
 if(!NW_GEO_INDEX_CONTEXTS.has(token))nwGeoFail('invalid internal index context','INVALID_INPUT');
 NW_GEO_INDEX_CONTEXTS.set(token,null);
}
const NW_GEO_GRID_SIZE=16,NW_GEO_GRID_QUERY_CAP=256,NW_GEO_GRID_MIN_ROWS=32,NW_GEO_GRID_ENTRY_CAP=32768;
// Research cell size is bound to an ephemeral transaction meter, not global state.
const NW_RESEARCH_GRID_SIZES=new WeakMap();
export function nwSetResearchGridSize(m,size){
 if(![8,32].includes(size)||NW_RESEARCH_GRID_SIZES.has(m))nwGeoFail('invalid research grid size','INVALID_INPUT');
 NW_RESEARCH_GRID_SIZES.set(m,size);return m;
}
export function nwInheritResearchGridSize(parent,child){
 const size=NW_RESEARCH_GRID_SIZES.get(parent);return size===undefined?child:nwSetResearchGridSize(child,size);
}
function nwGeoGridRange(b,pad=0,size=NW_GEO_GRID_SIZE){
 return [Math.floor((b.minX-pad)/size),Math.floor((b.maxX+pad)/size),Math.floor((b.minY-pad)/size),Math.floor((b.maxY+pad)/size)];
}
function nwGeoGridCells(r){return (r[1]-r[0]+1)*(r[3]-r[2]+1);}
// Pack the common range into an exact integer. Use a different key type
// outside it so distant cells and coarse levels can never alias local ones.
function nwGeoCellKey(level,x,y){
 return level<=1024&&x>=-512&&x<512&&y>=-512&&y<512
  ?level*1048576+(x+512)*1024+(y+512):level+'|'+x+','+y;
}
function nwGeoGridEach(r,level,fn){
 for(let x=r[0];x<=r[1];x++)for(let y=r[2];y<=r[3];y++)fn(nwGeoCellKey(level,x,y));
}

function nwAccelerationOriginalnwGeoGridBuild(rows,m,prior=null,retain=false){
 if(rows.length<NW_GEO_GRID_MIN_ROWS)return {index:null,mode:'scan'};
 const size=NW_RESEARCH_GRID_SIZES.get(m)??NW_GEO_GRID_SIZE;
 let entries=0,compatible=!!prior&&prior.size===size&&prior.ids?.length===rows.length&&!!prior.levels;
 const ranges=[],levels=[],changed=[],layers=new Set();
 for(let i=0;i<rows.length;i++){
  m.spend();const row=rows[i],box=row.box;
  if(![box.minX,box.maxX,box.minY,box.maxY].every(Number.isFinite)||box.minX>box.maxX||box.minY>box.maxY)return {index:null,mode:'scan'};
  let level=size,r=nwGeoGridRange(box,0,level),n=nwGeoGridCells(r);
  while(n>16){
   m.spend();level*=2;
   if(!Number.isSafeInteger(level))return {index:null,mode:'scan'};
   r=nwGeoGridRange(box,0,level);n=nwGeoGridCells(r);
  }
  if(!r.every(Number.isSafeInteger)||!Number.isSafeInteger(n)||n<1)return {index:null,mode:'scan'};
  entries+=n;if(entries>Math.min(NW_GEO_GRID_ENTRY_CAP,rows.length*16))return {index:null,mode:'scan'};
  ranges.push(r);levels.push(level);layers.add(level);
  if(compatible){
   m.spend();if(prior.ids[i]!==row.id)compatible=false;
   else if(level!==prior.levels[i]||r.some((v,j)=>v!==prior.ranges[i][j]))changed.push(i);
   if(changed.length>8)compatible=false;
  }
 }
 const layerSizes=[...layers].sort((a,b)=>{m.spend();return a-b;});
 function add(index,i,r,level){
  m.spend();nwGeoGridEach(r,level,key=>{m.spend();let bucket=index.buckets.get(key);if(!bucket){bucket=[];index.buckets.set(key,bucket);}bucket.push(i);});
 }
 function removeAt(bucket,i){
  const j=bucket.findIndex(v=>{m.spend();return v===i;});
  if(j<0)nwGeoFail('internal index membership mismatch','INTERNAL_VERIFICATION_DEFECT');
  m.spend(bucket.length-j);bucket.splice(j,1);
 }
 if(compatible){
  if(changed.length)nwLabelReordered.add(prior);
  for(const i of changed){
   m.spend();const old=prior.ranges[i],level=prior.levels[i];
   nwGeoGridEach(old,level,key=>{m.spend();const bucket=prior.buckets.get(key);
    if(!bucket)nwGeoFail('internal index bucket missing','INTERNAL_VERIFICATION_DEFECT');
    removeAt(bucket,i);if(!bucket.length)prior.buckets.delete(key);
   });
  }
  for(const i of changed)add(prior,i,ranges[i],levels[i]);
  prior.ranges=ranges;prior.levels=levels;prior.layerSizes=layerSizes;
  return {index:prior,mode:changed.length?'updated':'reused'};
 }
 const index={size,buckets:new Map(),ranges,levels,layerSizes};
 for(let i=0;i<rows.length;i++)add(index,i,ranges[i],levels[i]);
 if(retain)index.ids=rows.map(row=>{m.spend();return row.id;});
 return {index,mode:'rebuilt'};
}
function nwGeoGridQuery(index,b,pad,min,m){
 if(!index)return null;
 // Validate every layer before visiting buckets, preserving the fallback
 // and the exact order of meter charges. Most queries use just one layer.
 const layers=index.layerSizes,ranges=layers.length>1?[]:null;
 let first,cells=0;
 for(const level of layers){
  m.spend();const r=nwGeoGridRange(b,pad+1e-8+1e-7,level),n=nwGeoGridCells(r);
  if(!r.every(Number.isSafeInteger)||!Number.isSafeInteger(n)||n<1||(cells+=n)>NW_GEO_GRID_QUERY_CAP)return null;
  if(ranges)ranges.push(r);else first=r;
 }
 // Small neighborhoods need only the result array. Switch to a Set for
 // crowded cells, retaining first encounter order for the metered sort.
 const ordered=[];
 let seen=null;
 for(let j=0;j<layers.length;j++){
  const level=layers[j],r=ranges?ranges[j]:first;
  for(let x=r[0];x<=r[1];x++)for(let y=r[2];y<=r[3];y++){
   m.spend();
   const bucket=index.buckets.get(nwGeoCellKey(level,x,y));
   if(!bucket)continue;
   for(const i of bucket){
    m.spend();
    if(i<min||(seen?seen.has(i):ordered.includes(i)))continue;
    ordered.push(i);
    if(seen)seen.add(i);else if(ordered.length===12)seen=new Set(ordered);
   }
  }
 }
 for(let i=0;i<ordered.length;i++)m.spend();
 return ordered.sort((a,b)=>{m.spend();return a-b;});
}

// Cartography II: fresh detached candidate index, no cache or proof authority.
// Null build/query means the caller must retain the complete reference inventory.
export function nwBuildObstructionGrid(rows,m){return nwGeoGridBuild(rows,m).index;}
export function nwQueryObstructionGrid(index,box,pad,m){return nwGeoGridQuery(index,box,pad,0,m);}
function nwGeoPointNearSegment(p,a,b,r,m){
 m.spend();
 if(r>=0&&(p.x-Math.max(a.x,b.x)>r||Math.min(a.x,b.x)-p.x>r||
    p.y-Math.max(a.y,b.y)>r||Math.min(a.y,b.y)-p.y>r))return false;
 m.spend(NW_GEOMETRY_LIMITS.exactSurcharge);
 // A point farther than r from the infinite line also misses the segment.
 // Retain the original work charge. Both cross products use two rounded
 // differences and one product. Bound cancellation by their unsigned sum,
 // with room for the subtraction, length and radius rounding. Only reject
 // strict separation at ordinary scales. Tangency, tiny products and
 // degenerate lines fall through to the exact endpoint/projection test.
 const dx=b.x-a.x,dy=b.y-a.y;
 const left=dx*(p.y-a.y),right=dy*(p.x-a.x);
 const lengthSquared=dx*dx+dy*dy,bound=r*Math.sqrt(lengthSquared);
 const scale=Math.abs(left)+Math.abs(right)+bound;
 if(r>=0&&lengthSquared>1e-240&&scale>1e-100&&scale<1e100&&Math.abs(left-right)>bound+64*Number.EPSILON*scale)return false;
 const v=nwGeoVec(a,b),w=nwGeoVec(a,p),length=nwGeoDot(v,v),dot=nwGeoDot(v,w);
 const radius=nwGeoDyadic(r),r2=radius*radius;
 if(dot<=0n)return nwGeoDot(w,w)<=r2;
 if(dot>=length){const u=nwGeoVec(b,p);return nwGeoDot(u,u)<=r2;}
 const cross=nwGeoCross(v,w);return cross*cross<=r2*length;
}
function nwGeoSegmentsNear(a,b,c,d,r,m){
 // A strict gap on either axis also rejects all four endpoint tests.
 // Use the same subtraction as nwGeoPointNearSegment and keep each
 // individual charge so even exhaustion at the work limit is unchanged.
 if(r>=0&&(Math.min(a.x,b.x)-Math.max(c.x,d.x)>r||Math.min(c.x,d.x)-Math.max(a.x,b.x)>r||
    Math.min(a.y,b.y)-Math.max(c.y,d.y)>r||Math.min(c.y,d.y)-Math.max(a.y,b.y)>r)){
  m.spend();m.spend();m.spend();m.spend();m.spend();
  return false;
 }
 if(nwGeoSegment(a,b,c,d,m)!=='disjoint')return true;
 return nwGeoPointNearSegment(a,c,d,r,m)||nwGeoPointNearSegment(b,c,d,r,m)||
        nwGeoPointNearSegment(c,a,b,r,m)||nwGeoPointNearSegment(d,a,b,r,m);
}
function nwAccelerationOriginalnwGeoRoadHitsPolygon(road,p,m){
 for(let i=0;i<road.points.length-1;i++){
  m.spend();const a=road.points[i],b=road.points[i+1];
  // A connected path starting outside can enter only across a ring.
  if(i===0&&nwGeoInPolygon(a,p,m)!=='outside')return true;
  const box=nwGeoBox([a,b],m);
  for(const ring of nwGeoRings(p))for(let j=0;j<ring.length;j++){
   m.spend();const c=ring[j],d=ring[(j+1)%ring.length];
   const r=road.radius;
   if(Math.min(c.x,d.x)-box.maxX>r||box.minX-Math.max(c.x,d.x)>r||
      Math.min(c.y,d.y)-box.maxY>r||box.minY-Math.max(c.y,d.y)>r)continue;
   if(nwGeoSegmentsNear(a,b,c,d,r,m))return true;
  }
 }
 return false;
}
function nwGeoEndpointId(road,index){return index===0?road.startId:index===road.points.length-1?road.endId:null;}
function nwAccelerationOriginalnwGeoRoadsMeet(a,b,m){
 for(let i=0;i<a.points.length-1;i++)for(let j=0;j<b.points.length-1;j++){
  m.spend();
  const rel=nwGeoSegment(a.points[i],a.points[i+1],b.points[j],b.points[j+1],m);
  if(rel==='disjoint')continue;
  let shared=false;
  if(rel==='touch')for(const u of [i,i+1])for(const v of [j,j+1]){
   m.spend();const id=nwGeoEndpointId(a,u);
   if(id&&id===nwGeoEndpointId(b,v)&&nwGeoSame(a.points[u],b.points[v]))shared=true;
  }
  if(!shared)nwGeoFail('road intersection lacks compatible shared junction','GEOMETRIC_CONFLICT',{affectedRecordIds:[a.id,b.id]});
 }
}
// CW-1: conservative, pair-local physical corridor contract for width edits.
// Call only with distinct structurally/centreline-validated road records and
// their authoritative junction map. No accepted-state mutation or new geometry.
// A shared terminal grants contact only on the two incident segments and only
// if both far vertices have escaped the combined-radius neighbourhood. The
// near set along each straight segment is convex, contains the shared terminal,
// and ends before its far vertex: there is no disconnected recontact there.
// Every other segment pair must be strictly separated, including at equality.
// Short/acute/closely bent cases without this witness refuse conservatively.
// Derive road incidence from the actual candidate network once, not from
// caller-selected roads. A dead-end terminal is not an interior control
// or another junction at which a different corridor must be reconciled.
export function nwRoadTerminalDegrees(entities,m){
 const degrees=new Map();
 for(const e of entities.values()){
  m.spend();if(e.kind!=='road')continue;
  for(const id of [e.payload.startId,e.payload.endId]){m.spend();degrees.set(id,(degrees.get(id)||0)+1);}
 }
 return degrees;
}
// Short straight dead-end caps may legitimately lie in the junction's
// local contact disc. Both rays must open by at least 45 degrees;
// compare exact dyadic dot products without an angular epsilon. The
// other endpoint and all nonterminal segment pairs still require the
// ordinary separation witness. This does not exempt whole bent roads.
function nwGeoLocalDeadEndCap(road,far,junction,otherFar,radius,degrees,m){
 if(!degrees||road.points.length!==2||degrees.get(nwGeoEndpointId(road,far))!==1)return false;
 m.spend(2*NW_GEOMETRY_LIMITS.exactSurcharge);
 const u=nwGeoVec(junction,road.points[far]),v=nwGeoVec(junction,otherFar),r=nwGeoDyadic(radius);
 const uu=nwGeoDot(u,u),vv=nwGeoDot(v,v),dot=nwGeoDot(u,v);
 return uu<=r*r&&(dot<=0n||2n*dot*dot<=uu*vv);
}
// For an actual shared junction near an interior control, prove contact
// continuity in the product of the two directed polylines. Each segment
// pair's distance-sublevel set is convex. Adjacent cells are connected
// only where the shared vertex actually meets the other corridor, never
// just because their boxes or indices are adjacent. Every touching
// interior vertex must be in the local combined-radius disc, and far
// junctions retain the straight degree-one cap restriction.
function nwGeoLocalPolylineContact(a,b,radius,degrees,m){
 if(!degrees||a.points.length===2&&b.points.length===2)return false;
 const shared=[a.startId,a.endId].filter(id=>id===b.startId||id===b.endId);
 if(shared.length!==1)return false;
 const directed=r=>r.startId===shared[0]?r:{...r,startId:r.endId,endId:r.startId,points:[...r.points].reverse()};
 const aa=directed(a),bb=directed(b),ap=aa.points,bp=bb.points,junction=ap[0];
 if(!nwGeoSame(junction,bp[0]))return false;
 const r=nwGeoDyadic(radius),r2=r*r,local=p=>{m.spend(NW_GEOMETRY_LIMITS.exactSurcharge);const u=nwGeoVec(junction,p);return nwGeoDot(u,u)<=r2;};
 // Retain the existing 45-degree opening witness for this extension.
 m.spend(2*NW_GEOMETRY_LIMITS.exactSurcharge);
 const u=nwGeoVec(junction,ap[1]),v=nwGeoVec(junction,bp[1]),dot=nwGeoDot(u,v);
 if(dot>0n&&2n*dot*dot>nwGeoDot(u,u)*nwGeoDot(v,v))return false;
 const vertexAllowed=(road,k,otherFar)=>{
  if(k===0)return true;
  if(k===road.points.length-1)return nwGeoLocalDeadEndCap(road,k,junction,otherFar,radius,degrees,m);
  return local(road.points[k]);
 };
 const cells=new Map(),key=(i,j)=>i*bp.length+j;
 for(let i=0;i<ap.length-1;i++)for(let j=0;j<bp.length-1;j++){
  m.spend();
  if(!nwGeoBoxesMeet(nwGeoBox([ap[i],ap[i+1]],m),nwGeoBox([bp[j],bp[j+1]],m),radius))continue;
  const rel=nwGeoSegment(ap[i],ap[i+1],bp[j],bp[j+1],m);
  if(rel!=='disjoint'&&!(i===0&&j===0&&rel==='touch'))return false;
  const near=[nwGeoPointNearSegment(ap[i],bp[j],bp[j+1],radius,m),nwGeoPointNearSegment(ap[i+1],bp[j],bp[j+1],radius,m),nwGeoPointNearSegment(bp[j],ap[i],ap[i+1],radius,m),nwGeoPointNearSegment(bp[j+1],ap[i],ap[i+1],radius,m)];
  if(!near.some(Boolean)&&rel==='disjoint')continue;
  if(near[0]&&!vertexAllowed(aa,i,bp[1])||near[1]&&!vertexAllowed(aa,i+1,bp[1])||near[2]&&!vertexAllowed(bb,j,ap[1])||near[3]&&!vertexAllowed(bb,j+1,ap[1]))return false;
  cells.set(key(i,j),{i,j,near});
 }
 if(!cells.has(0))return false;
 const visited=new Set([0]),queue=[cells.get(0)];
 for(let k=0;k<queue.length;k++){
  m.spend();const {i,j,near}=queue[k];
  for(const [x,y,connected] of [[i-1,j,near[0]],[i+1,j,near[1]],[i,j-1,near[2]],[i,j+1,near[3]]]){
   m.spend();if(!connected||x<0||y<0||x>=ap.length-1||y>=bp.length-1)continue;
   const id=key(x,y);if(cells.has(id)&&!visited.has(id)){visited.add(id);queue.push(cells.get(id));}
  }
 }
 return visited.size===cells.size;
}
export function nwValidateRoadCorridorContact(a,b,entities,m=nwCreateStructureMeter(),degrees=null){
 const prepare=r=>{
  m.spend(r.geometry.interior.length+2);
  const points=nwRoadCentreline(r,entities),segments=[];
  for(let i=0;i<points.length-1;i++){
   m.spend();segments.push({i,box:nwGeoBox([points[i],points[i+1]],m)});
  }
  return {id:r.id,startId:r.payload.startId,endId:r.payload.endId,points,segments,box:nwGeoBox(points,m)};
 };
 const aa=prepare(a),bb=prepare(b),radius=(a.payload.width+b.payload.width)/2;
 const evidence={affectedRecordIds:[a.id,b.id]};
 if(!nwGeoBoxesMeet(aa.box,bb.box,radius))return;
 for(const sa of aa.segments)for(const sb of bb.segments){
  m.spend();if(!nwGeoBoxesMeet(sa.box,sb.box,radius))continue;
  const i=sa.i,j=sb.i,ap=aa.points,bp=bb.points;
  const rel=nwGeoSegment(ap[i],ap[i+1],bp[j],bp[j+1],m);
  if(rel==='touch'){
   let terminal=null;
   for(const u of [i,i+1])for(const v of [j,j+1]){
    m.spend();const id=nwGeoEndpointId(aa,u);
    if(id&&id===nwGeoEndpointId(bb,v)&&nwGeoSame(ap[u],bp[v]))terminal=[u,v];
   }
   if(terminal){
    const [u,v]=terminal,af=u===i?i+1:i,bf=v===j?j+1:j;
    if(nwGeoPointNearSegment(ap[af],bp[j],bp[j+1],radius,m)&&!nwGeoLocalDeadEndCap(aa,af,ap[u],bp[bf],radius,degrees,m)||
       nwGeoPointNearSegment(bp[bf],ap[i],ap[i+1],radius,m)&&!nwGeoLocalDeadEndCap(bb,bf,bp[v],ap[af],radius,degrees,m))
     {if(nwGeoLocalPolylineContact(aa,bb,radius,degrees,m))return;
      nwGeoFail('junction corridor contact reaches a non-shared vertex outside permitted local junction contact', 'GEOMETRIC_CONFLICT',evidence);}
    continue;
   }
  }
  if(rel!=='disjoint'||nwGeoSegmentsNear(ap[i],ap[i+1],bp[j],bp[j+1],radius,m)){
   if(nwGeoLocalPolylineContact(aa,bb,radius,degrees,m))return;
   nwGeoFail('road corridor contact outside permitted shared junction','GEOMETRIC_CONFLICT',evidence);
  }
 }
}
// Shared read-only road centreline assembly. Call on structurally validated
// records; junction positions remain the authoritative terminal coordinates.
export function nwRoadCentreline(road,entities){
 return [entities.get(road.payload.startId).geometry.position,...road.geometry.interior,entities.get(road.payload.endId).geometry.position];
}
// Segment distances use the same represented binary64 hypot arithmetic as
// the relationship validator. These helpers are for validated road geometry,
// not admission or a replacement for exact orientation/clearance predicates.
export function nwRoadSegmentLength(a,b){return Math.hypot(a.x-b.x,a.y-b.y);}
// Operation-local construction budget, not a global intersection tolerance.
// Exact dyadic projection and cross products prevent cancellation at large coordinates.
export const NW_ROAD_CONSTRUCTION_DEVIATION=1e-9;
export function nwBoundedStraightInterior(a,b,p,m=nwCreateStructureMeter()){
 for(const v of [a,b,p])nwGeoPoint(v);
 m.spend(2*NW_GEOMETRY_LIMITS.exactSurcharge);
 const u=nwGeoVec(a,b),v=nwGeoVec(a,p),length2=nwGeoDot(u,u),along=nwGeoDot(u,v);
 if(along<=0n||along>=length2)return false;
 const cross=nwGeoCross(u,v),bound=nwGeoDyadic(NW_ROAD_CONSTRUCTION_DEVIATION);
 return cross*cross<=bound*bound*length2;
}
export function nwConstructRoadSplitPoint(a,b,d,m=nwCreateStructureMeter()){
 const len=nwRoadSegmentLength(a,b);
 if(!Number.isFinite(d)||d<=0||d>=len)return null;
 const t=d/len,normalize=x=>x===0?0:x;
 const p={x:normalize(a.x+(b.x-a.x)*t),y:normalize(a.y+(b.y-a.y)*t),z:0};
 if(!nwBoundedStraightInterior(a,b,p,m))return null;
 const cut=nwRoadSegmentLength(a,p),tail=nwRoadSegmentLength(p,b),bound=NW_ROAD_CONSTRUCTION_DEVIATION;
 if(Math.abs(cut-d)>bound||Math.abs(tail-(len-d))>bound)return null;
 return {p,cut};
}
export function nwRoadSegmentMetrics(points,index,prefix=0){
 const a=points[index],b=points[index+1],length=nwRoadSegmentLength(a,b);
 return {a,b,index,length,prefix,end:prefix+length};
}
// Resolve distance along an ordered centreline, then offset to the requested
// side. Keep sequential subtraction (rather than distance-prefix) to retain
// existing binary64 behavior near bends. Charge once per visited segment;
// stop at the first matching segment, including ambiguous boundaries.
export function nwRoadLocateStation(points,distance,side,width,tolerance,m){
 let remaining=distance;
 for(let i=0;i<points.length-1;i++){
  m.spend();const a=points[i],b=points[i+1],len=nwRoadSegmentLength(a,b);
  if(remaining<=len){
   if(remaining<=tolerance||len-remaining<=tolerance)return 'ambiguous';
   const ux=(b.x-a.x)/len,uy=(b.y-a.y)/len,s=side==='left'?1:-1,r=width/2;
   return {point:{x:a.x+ux*remaining-uy*r*s,y:a.y+uy*remaining+ux*r*s},normal:{x:-uy*s,y:ux*s},segment:i,points};
  }
  remaining-=len;
 }
 return 'outside';
}
// Checks structure + geometry. Relationship meaning, route continuity,
// permissions and host transition authorization remain distinct stages.
// Optional research counters: actual outer pair visits and narrow-phase dispatches.
// Default callers retain the same evidence shape, work charges and exact predicates.
// Research-only induction from a host-owned, fully validated, recursively
// frozen accepted base. Full structure precedes this boundary. Distinct
// records are changed, regardless of reported effects. Pure decorative
// worlds have only building/building cross-record geometric law.
// Both full and local pair validation enforce the same mutation-tested guard.
function nwGeoRequireBuildingSeparation(a,b,p,q,m){
 if(nwGeoPolygonsMeet(p,q,m))nwGeoFail('building overlap or touch','GEOMETRIC_CONFLICT',{affectedRecordIds:[a.id,b.id]});
}
function nwGeoLocalBoundary(base,project,m){
 if(!base||!Object.isFrozen(base)||!Object.isFrozen(base.world)||!Object.isFrozen(base.world.entities)||base.world.id!==project.world.id||base.world.relations.length||project.world.relations.length)return null;
 const prior=new Map();
 for(const e of base.world.entities){
  m.spend();
  if(!Object.isFrozen(e)||e.kind!=='building'||e.payload.functionalClass!=='decorative'||e.geometry.kind!=='localArea')return null;
  prior.set(e.id,e);
 }
 const changed=[],unchanged=new Set();
 for(const [i,e] of project.world.entities.entries()){
  m.spend();
  if(e.kind!=='building'||e.payload.functionalClass!=='decorative'||e.geometry.kind!=='localArea')return null;
  if(prior.get(e.id)===e)unchanged.add(i);else changed.push(i);
 }
 // Optimization crossover only; no admission or selection restriction.
 if(changed.length*4>project.world.entities.length)return null;
 return {changed,unchanged};
}
function nwGeoLocalBuildings(project,boundary,structure,m,counts,indexContext){
 const {changed,unchanged}=boundary,es=project.world.entities,rows=[];
 let pairs=0;
 if(changed.length)for(const [i,e] of es.entries()){
  m.spend();const g=e.geometry;if(e.kind==='bridgeSpan')bridgePresent=true;
  try{
   const ps=nwGeoPrepared(g,m);
   if(!unchanged.has(i)){
    nwGeoCheckCached(g.polygons,m);nwGeoCheckCached(ps,m);
    if(e.payload.height<NW_GEOMETRY_LIMITS.edge)nwGeoFail('height below numerical floor');
   }
   rows.push({id:e.id,polygons:ps,box:nwGeoPolyBox(ps,m)});
  }catch(error){
   const d=nwGetDiagnostic(error);if(nwIsEngineRefusal(error,'geometry')&&d.code==='GEOMETRIC_CONFLICT'&&!d.affectedRecordIds.length)throw new NwDiagnosticError(d.code,d.message,{affectedRecordIds:[e.id]},'geometry');
   throw error;
  }
 }
 // Every changed record against all unchanged and every later changed
 // record. No trusted effect list or spatial membership excludes a pair.
 for(const i of changed)for(let j=0;j<rows.length;j++){
  m.spend();if(i===j||j<i&&!unchanged.has(j))continue;
  pairs++;if(counts)counts.buildingBuilding++;
  const a=rows[Math.min(i,j)],b=rows[Math.max(i,j)];
  if(nwGeoBoxesMeet(a.box,b.box))for(const p of a.polygons)for(const q of b.polygons){
   m.spend();if(counts)counts.buildingBuildingNarrow++;
   nwGeoRequireBuildingSeparation(a,b,p,q,m);
  }
 }
 return Object.freeze({stage:'geometry',entityCount:structure.entityCount,relationCount:structure.relationCount,roads:0,buildings:es.length,work:m.snapshot(),locality:Object.freeze({pairs,unchanged:unchanged.size,changed:changed.length}),...(counts?{pairTelemetry:Object.freeze(counts)}:{}),...(indexContext!==null?{indexLifecycle:Object.freeze({roads:'scan',buildings:'scan'})}:{})});
}
// RV3-10. Private numeric snapshots for generation only. A row's identity
// changes on any change to the inputs of its geometric predicates. No
// project, meter, transformed polygon or validation result leaves the job.
const nwDraftGeometry=new WeakMap();
export function nwActiveDraftGeometry(m){
 return NW_GEO_REVIEW_METERS.get(m)?.draft&&nwIsNativeWorkMeter(m)&&!nwReflexRingScope(m)?nwTerrainDraftKey():null;
}
function nwGeoDraftCache(m){
 const key=nwActiveDraftGeometry(m);
 if(!key)return null;
 let cache=nwDraftGeometry.get(key);
 if(!cache){
  cache={rows:new Map(),vertices:0,pairs:0,supports:0};
  nwDraftGeometry.set(key,cache);
 }
 return cache;
}
function nwGeoDraftMatch(row,e,points){
 const t=e.geometry.transform,p=e.payload;
 if(row.kind!==e.kind||row.geometry!==e.geometry.kind||row.xy.length!==points.length*2||
    row.x!==t?.x||row.y!==t?.y||row.rotation!==t?.rotation||
    row.width!==p.width||row.start!==p.startId||row.end!==p.endId)return false;
 for(let i=0;i<points.length;i++){
  if(!Object.is(points[i].x,row.xy[2*i])||!Object.is(points[i].y,row.xy[2*i+1]))return false;
 }
 return true;
}
// Expose only an opaque version for the single-ring building just checked.
// The row and its numeric evidence stay private to geometry.
export function nwDraftBuildingVersion(e,m){
 const row=nwGeoDraftCache(m)?.rows.get(e.id);
 if(!row||e.kind!=='building')return null;
 const ps=e.geometry.polygons;
 if(ps.length!==1||ps[0].holes.length||!nwGeoDraftMatch(row,e,ps[0].outer))return null;
 return row.version??=Object.freeze({});
}
function nwGeoDraftShape(cache,e,points,m){
 const old=cache.rows.get(e.id);
 if(old&&nwGeoDraftMatch(old,e,points)&&m.snapshot().remaining>=old.cost){
  // The detached projection depends only on the exact vertex sequence
  // and transform just compared. Its original cost includes every point.
  m.spend(old.cost);
  if(old.projected)nwTwoKGeometryOrigins.set(old.projected,e.geometry);
  return {row:old,projected:old.projected};
 }
 // This private generator meter has no editor fact scope. Record only
 // the pure shape work. Rebuild boxes, water and terrain support each time.
 const g=e.geometry,t=g.transform,p=e.payload,before=m.snapshot().spent;
 let projected;
 if(g.kind==='area'){m.spend();nwGeoCheckPolygons(g.polygons,m);}
 else if(g.kind==='localArea'){
  nwGeoCheckPolygons(g.polygons,m);
  projected=nwGeoPrepared(g,m);
  nwGeoCheckPolygons(projected,m);
 }else nwGeoCheckPath(points,m);
 const cost=m.snapshot().spent-before;
 // Never store a partially checked shape. Fall back to ordinary checks
 // for new entries once the job has filled its table.
 const total=cache.vertices+points.length-(old?old.xy.length/2:0);
 if((old||cache.rows.size<4096)&&total<=65536){
  const xy=new Float64Array(points.length*2);
  for(let i=0;i<points.length;i++){xy[2*i]=points[i].x;xy[2*i+1]=points[i].y;}
  const row={kind:e.kind,geometry:g.kind,xy,cost,projected,x:t?.x,y:t?.y,rotation:t?.rotation,
   width:p.width,start:p.startId,end:p.endId};
  cache.rows.set(e.id,row);cache.vertices=total;
  return {row,projected};
 }
 cache.rows.delete(e.id);
 if(old)cache.vertices-=old.xy.length/2;
 return {projected};
}
// Only ordered pairs that passed a narrow test can be reused. The broad
// phase, candidate order and current boxes always come from this world.
function nwGeoDraftPair(cache,a,b,m,check){
 const left=a.version,right=b.version;
 if(!left||!right)return check();
 const cost=left.clear?.get(right),before=m.snapshot();
 if(cost&&before.remaining>=cost){m.spend(cost);return;}
 check();
 if(!cost&&cache.pairs<8192){
  (left.clear??=new WeakMap()).set(right,m.snapshot().spent-before.spent);
  cache.pairs++;
 }
}
function nwGeoRoadBuilding(road,building,p,m){
 if(nwGeoRoadHitsPolygon(road,p,m))nwGeoFail('road intersects building footprint','GEOMETRIC_CONFLICT',{affectedRecordIds:[road.id,building.id]});
}
// Two pure computations depend on the same ordered physical inputs. The
// full structure pass must first establish ownership of this exact project.
// Weak keys keep no previous world alive. Retain one projection per live
// relationship roster and role. Neither IDs alone nor declared effects suffice.
const nwLabelSpatial={proposed:new WeakMap(),reconstructed:new WeakMap(),original:new WeakMap()};
function nwLabelSpatialInputs(project,m){
 const scope=nwLabelCheckScope(project,m);
 if(!scope)return null;
 const {entities,relations}=project.world;
 const table=nwLabelSpatial[scope.role],prior=table.get(relations);
 const target=entities.find(e=>e.id===scope.targetId);
 if(target?.kind!=='building')return null;
 // Ignore only the label. All other payload fields, including nested
 // objects, must match exactly. The target geometry is a weak key too.
 const fields=Object.keys(target.payload).filter(k=>k!=='label');
 if(prior&&prior.count===entities.length&&prior.id===target.id&&prior.origin===target.origin&&
    prior.fields.size===fields.length&&fields.every(k=>prior.fields.has(k)&&Object.is(prior.fields.get(k),target.payload[k]))&&
    entities.every((e,i)=>prior.rows.get(e===target?e.geometry:e)===i))return prior;
 const rows=new WeakMap();
 entities.forEach((e,i)=>rows.set(e===target?e.geometry:e,i));
 const entry={rows,count:entities.length,id:target.id,origin:target.origin,
  fields:new Map(fields.map(k=>[k,target.payload[k]]))};
 table.set(relations,entry);
 return entry;
}
// Query sorting has a metered comparison count. A grid patched in place
// can have a different bucket order, even after returning to old coordinates.
// Only freshly built order (including unmodified reuse) is deterministic.
const nwLabelReordered=new WeakSet();
function nwLabelPairs(entry,ri,bi,m,check){
 if(!entry||nwLabelReordered.has(ri)||nwLabelReordered.has(bi))return check();
 const previous=entry.pairs,start=m.snapshot();
 if(previous?.work&&previous.roadSize===ri?.size&&previous.buildingSize===bi?.size&&previous.work<=start.remaining){
  m.spend(previous.work);
  return;
 }
 check();
 entry.pairs={work:m.snapshot().spent-start.spent,roadSize:ri?.size,buildingSize:bi?.size};
}
function nwAccelerationOriginalnwValidateGeometry(project,m=nwCreateStructureMeter(),{pairTelemetry=false,broadPhase='scan',indexContext=null,localBase=null}={}){
 return nwLedgerMeasure(m,'geometry',()=>{
 if(broadPhase!=='scan'&&broadPhase!=='adaptive')nwGeoFail('unsupported internal broad phase','INVALID_INPUT');
 // Detach the previous state before any validation or mutation. A refusal,
 // exhaustion or unexpected throw leaves an empty context, never partial state.
 let previous=null;
 if(indexContext!==null){
  if(broadPhase!=='adaptive'||!NW_GEO_INDEX_CONTEXTS.has(indexContext))nwGeoFail('invalid internal index context','INVALID_INPUT');
  previous=NW_GEO_INDEX_CONTEXTS.get(indexContext);NW_GEO_INDEX_CONTEXTS.set(indexContext,null);
 }
 const counts=pairTelemetry?{roadRoad:0,buildingBuilding:0,roadBuilding:0,roadRoadNarrow:0,buildingBuildingNarrow:0,roadBuildingNarrow:0}:null;
 const job=nwTerrainDraftKey();
 const structure=job?nwDraftStructureRows(project,m,job,!!nwActiveDraftGeometry(m)):nwValidateStructure(project,m);
 const entities=new Map(),roads=[],buildings=[],waters=[];let bridgePresent=false,terrainPresent=false,inclinePresent=false;
 const cache=nwGeoDraftCache(m);
 // Detached staging can compare exact coordinates against the job's pure
 // shape calculations. Keep the ordinary host fact path and its debits.
 const staged=job&&NW_GEO_REVIEW_METERS.get(m)?.staging&&nwIsNativeWorkMeter(m)&&!nwReflexRingScope(m)?
  nwDraftGeometry.get(job)?.rows:null;
 const boundary=localBase?nwGeoLocalBoundary(localBase,project,m):null;
 if(boundary)return nwGeoLocalBuildings(project,boundary,structure,m,counts,indexContext);
 const labels=counts||cache||localBase||nwTownTrialScan()?null:nwLabelPolygonScope(project,m);
 for(const e of project.world.entities){m.spend();entities.set(e.id,e);}
 for(const e of entities.values()){
  m.spend();const g=e.geometry;if(e.kind==='bridgeSpan')bridgePresent=true;if(e.kind==='road'&&e.payload.class!=='ordinary')inclinePresent=true;
  try{
  const ring=(cache||staged)&&(g.kind==='area'||g.kind==='localArea')&&g.polygons.length===1&&!g.polygons[0].holes.length?g.polygons[0].outer:null;
  const prior=ring&&staged?.get(e.id);
  const exact=prior&&nwGeoDraftMatch(prior,e,ring)?prior:null;
  if(g.kind==='area'){
   if(ring&&cache)nwGeoDraftShape(cache,e,ring,m);else nwGeoCheckCached(g.polygons,m,labels,exact);
   if(e.kind==='waterBody')waters.push(e);else if(e.kind==='terrainBand')terrainPresent=true;}
  else if(g.kind==='localArea'){
   const shape=ring&&cache?nwGeoDraftShape(cache,e,ring,m):null;
   const ps=shape?shape.projected??nwGeoPrepared(g,m):nwTwoKPreparedShape(g,m,labels,exact);
   if(e.payload.height<NW_GEOMETRY_LIMITS.edge)nwGeoFail('height below numerical floor');
   if(e.kind==='assetDefinition'&&e.payload.assetKind==='functional-building'){const port=e.payload.ports[0];let faces=0;for(const polygon of g.polygons)for(let k=0;k<polygon.outer.length;k++){m.spend();if(nwEntranceFacePosition(polygon.outer[k],polygon.outer[(k+1)%polygon.outer.length],port.point,m))faces++;}if(faces!==1)nwGeoFail('functional stamp entrance must lie inside one exterior edge','GEOMETRIC_CONFLICT',{affectedRecordIds:[e.id]});}
   if(e.kind!=='assetDefinition')buildings.push({id:e.id,version:shape?.row,polygons:ps,box:nwGeoPolyBox(ps,m)});
  }else if(g.kind==='path'||g.kind==='freePath'){
   if(e.payload.width<NW_GEOMETRY_LIMITS.edge)nwGeoFail('width below numerical floor');
   const points=g.kind==='path'?nwRoadCentreline(e,entities):g.points;
   const path=cache&&e.kind==='road'?nwGeoDraftShape(cache,e,points,m):null;
   if(!path)nwGeoCheckPath(points,m);
   if(e.kind==='road')roads.push({id:e.id,version:path?.row,startId:e.payload.startId,endId:e.payload.endId,points,radius:e.payload.width/2,box:nwGeoBox(points,m)});
  }
  }catch(error){
   const d=nwGetDiagnostic(error);if(nwIsEngineRefusal(error,'geometry')&&d.code==='GEOMETRIC_CONFLICT'&&!d.affectedRecordIds.length)throw new NwDiagnosticError(d.code,d.message,{affectedRecordIds:[e.id]},'geometry');
   throw error;
  }
 }
 const rState=broadPhase==='adaptive'?nwGeoGridBuild(roads,m,previous?.roads,indexContext!==null):{index:null,mode:'scan'};
 const bState=broadPhase==='adaptive'?nwGeoGridBuild(buildings,m,previous?.buildings,indexContext!==null):{index:null,mode:'scan'};
 const ri=rState.index,bi=bState.index;
 const incremental=counts||cache||localBase||nwTownTrialScan()?null:nwLabelSpatialInputs(project,m);
 nwLabelPairs(incremental,ri,bi,m,()=>{
  for(let i=0;i<roads.length;i++){
   const js=nwGeoGridQuery(ri,roads[i].box,0,i+1,m);
   for(let k=0,j=js?js[0]:i+1;js?k<js.length:j<roads.length;k++,j=js?js[k]:j+1){
    m.spend();if(counts)counts.roadRoad++;
    if(nwGeoBoxesMeet(roads[i].box,roads[j].box)){
     if(counts)counts.roadRoadNarrow++;
     if(cache)nwGeoDraftPair(cache,roads[i],roads[j],m,()=>nwGeoRoadsMeet(roads[i],roads[j],m));
     else nwGeoRoadsMeet(roads[i],roads[j],m);
    }
   }
  }
  for(let i=0;i<buildings.length;i++){
   const a=buildings[i],js=nwGeoGridQuery(bi,a.box,0,i+1,m);
   for(let k=0,j=js?js[0]:i+1;js?k<js.length:j<buildings.length;k++,j=js?js[k]:j+1){
    m.spend();if(counts)counts.buildingBuilding++;const b=buildings[j];
    if(nwGeoBoxesMeet(a.box,b.box))for(const p of a.polygons)for(const q of b.polygons){
     m.spend();if(counts)counts.buildingBuildingNarrow++;
     if(cache)nwGeoDraftPair(cache,a,b,m,()=>nwGeoRequireBuildingSeparation(a,b,p,q,m));
     else nwGeoRequireBuildingSeparation(a,b,p,q,m);
    }
   }
  }
  for(const road of roads){
   const js=nwGeoGridQuery(bi,road.box,road.radius,0,m);
   for(let k=0,j=js?js[0]:0;js?k<js.length:j<buildings.length;k++,j=js?js[k]:j+1){
    const building=buildings[j];
    m.spend();if(counts)counts.roadBuilding++;if(nwGeoBoxesMeet(road.box,building.box,road.radius))for(const p of building.polygons){
     m.spend();if(counts)counts.roadBuildingNarrow++;
     if(cache)nwGeoDraftPair(cache,road,building,m,()=>nwGeoRoadBuilding(road,building,p,m));
     else nwGeoRoadBuilding(road,building,p,m);
    }
   }
  }
 });
 if(waters.length||bridgePresent){
  // Only this invocation owns these transformed rows and the reconciled grid.
  // Never let a caller supply a candidate list as evidence of separation.
  const token={};
  nwWaterGeometryScopes.set(token,{project,m,entities,buildings,index:bi});
  try{nwValidateWaterPhysical(project,m,token);}
  finally{nwWaterGeometryScopes.delete(token);}
 }
 if(inclinePresent&&!terrainPresent)nwGeoFail('Ramps require terrain');
 if(terrainPresent){
  const rows=[];
  for(const e of entities.values()){m.spend();if(e.kind==='terrainBand')rows.push(e);}
  let model;
  if(labels&&!nwLabelTerrainChecks.has(m)){
   nwLabelTerrainChecks.set(m,{entities,table:labels.terrain});
   try{model=nwPrepareTerrainBands(rows,m);}finally{nwLabelTerrainChecks.delete(m);}
  }else model=nwPrepareTerrainBands(rows,m);
  const cost=incremental?.support;
  if(cost&&cost<=m.snapshot().remaining)m.spend(cost);
  else{
   const start=incremental?m.snapshot().spent:0;
   // Only the exact narrow predicate is reusable. The current hierarchy,
   // support surface IDs, cell visits and relation checks run every time.
   function narrow(e,band,probe,conflict){
    if(!band.index)return probe(band,conflict);
    if(e.kind==='road'){
     if(e.payload.class!=='ordinary')return probe(band,conflict);
    }else{
     if(e.kind!=='building'&&e.kind!=='parcel')return probe(band,conflict);
     const ps=e.geometry.polygons;
     if(ps.length!==1||ps[0].holes.length)return probe(band,conflict);
    }
    // Every eligible row was just matched or replaced by nwGeoDraftShape
    // in this invocation. A band has exactly one ring and no holes.
    const shape=cache.rows.get(e.id),rim=cache.rows.get(band.id);
    if(!shape||!rim)return probe(band,conflict);
    const saved=shape.support?.get(rim),before=m.snapshot();
    if(saved&&saved.work<=before.remaining){m.spend(saved.work);return saved.inside;}
    const inside=probe(band,conflict);
    if(!saved&&cache.supports<8192){
     (shape.support??=new WeakMap()).set(rim,{inside,work:m.snapshot().spent-before.spent});
     cache.supports++;
    }
    return inside;
   }
   nwTerrainSupports(entities,project.world.relations,model,m,buildings,cache?narrow:null);
   if(incremental)incremental.support=m.snapshot().spent-start;
  }
 }
 if(indexContext!==null)NW_GEO_INDEX_CONTEXTS.set(indexContext,{roads:ri,buildings:bi});
 return Object.freeze({stage:'geometry',entityCount:structure.entityCount,relationCount:structure.relationCount,roads:roads.length,buildings:buildings.length,work:m.snapshot(),...(counts?{pairTelemetry:Object.freeze(counts)}:{}),...(indexContext!==null?{indexLifecycle:Object.freeze({roads:rState.mode,buildings:bState.mode})}:{})});
 });
}

// Detached Royal Guardians research. No host integration and no externally
// supplied validation receipt. A successful full baseline geometry check is
// required before the closure can validate a narrow staged change.
function nwAccelerationOriginalnwCreateResearchLocalGeometry(base,m=nwCreateStructureMeter()){
 const baseline=nwValidateGeometry(base,m,{broadPhase:'adaptive'});
 const seen=nwPreparationFrozenSeen(m),todo=[base];
 while(todo.length){
  const v=todo.pop();m.spend();
  if(!v||typeof v!=='object'||seen.has(v))continue;
  if(!Object.isFrozen(v))nwGeoFail('local geometry baseline must be deeply immutable','INVALID_INPUT');
  seen.add(v);
  for(const x of Object.values(v)){m.spend();todo.push(x);}
 }
 const w=base.world,es=new Map(),buildings=[],roads=[],ordinals=new Map(),wetBounds=[],deckCarriers=new Set();let hasTerrain=false;
 for(const e of w.entities){m.spend();es.set(e.id,e);}
 for(const e of es.values()){
  m.spend();
  if(e.kind==='terrainBand')hasTerrain=true;
  if(e.kind==='waterBody'){
   for(const p of e.geometry.polygons){m.spend();wetBounds.push({box:nwGeoBox(p.outer,m),radius:0});}
  }else if(e.kind==='bridgeSpan'){
   for(const interval of e.geometry.intervals){m.spend();deckCarriers.add(interval.carrierId);}
   for(const deck of nwBridgeDecks(e,es,m)){m.spend();wetBounds.push({box:nwGeoBox(deck.points,m),radius:deck.width/2});}
  }else if(e.kind==='building'){
   const polygons=nwGeoPrepared(e.geometry,m);
   ordinals.set(e.id,buildings.length);buildings.push({id:e.id,polygons,box:nwGeoPolyBox(polygons,m)});
  }else if(e.kind==='road'){
   const points=nwRoadCentreline(e,es),radius=e.payload.width/2,box=nwGeoBox(points,m);
   const pad=radius+1e-7;
   roads.push({id:e.id,points,radius,box,indexBox:{minX:box.minX-pad,minY:box.minY-pad,maxX:box.maxX+pad,maxY:box.maxY+pad}});
  }
 }
 const buildingGrid=nwGeoGridBuild(buildings,m).index;
 const roadGrid=nwGeoGridBuild(roads.map(r=>{m.spend();return {id:r.id,box:r.indexBox};}),m).index;
 return Object.freeze({
  baselineCounts:Object.freeze({entityCount:baseline.entityCount,relationCount:baseline.relationCount}),
  // No changes are written to the baseline, index, or accepted world.
  // Null is a deliberate unsupported-scope refusal, not successful proof.
  validate(project,q=nwCreateStructureMeter(),capture=null){
   if(hasTerrain)return null;
   const n=project.world;
   if(project.schemaVersion!==base.schemaVersion||n.id!==w.id||n.name!==w.name||n.units!==w.units||n.coordinateSystem!==w.coordinateSystem||n.policies!==w.policies)return null;
   let building=null,path=null,changedConnection=null,copy=false,copyStructure=null;const bindings=[];
   if(n.entities.length===w.entities.length+2&&n.relations.length===w.relations.length+3){
    if(wetBounds.length)return null; // Water-aware restriction here is for movement only.
    copyStructure=nwValidateStructure(project,q);copy=true;
    for(let i=0;i<w.entities.length;i++){q.spend();if(n.entities[i]!==w.entities[i])return null;}
    for(let i=0;i<w.relations.length;i++){q.spend();if(n.relations[i]!==w.relations[i])return null;}
    for(let i=w.entities.length;i<n.entities.length;i++){q.spend();const e=n.entities[i];if(e.kind==='building'&&e.payload.functionalClass==='access-required'&&e.geometry.kind==='localArea'&&!building)building=e;else if(e.kind==='accessPath'&&e.geometry.kind==='freePath'&&!path)path=e;else return null;}
    if(!building||!path)return null;
    for(let i=w.relations.length;i<n.relations.length;i++){q.spend();const r=n.relations[i];if(r.kind==='access-binding'&&r.sourceId===building.id&&r.targetId===path.id)bindings.push(r);}
    if(bindings.length!==1)return null;
   }else{
    if(n.allocation!==w.allocation||n.entities.length!==w.entities.length||n.relations.length!==w.relations.length)return null;
    for(let i=0;i<w.entities.length;i++){
     q.spend();const old=w.entities[i],next=n.entities[i];if(old===next)continue;
     if(old.id!==next.id||old.kind!==next.kind||old.origin!==next.origin||old.payload!==next.payload)return null;
     if(old.kind==='building'&&!building&&old.geometry.kind==='localArea'&&next.geometry.kind==='localArea'){
      if(old.geometry.polygons!==next.geometry.polygons||old.geometry.transform.rotation!==next.geometry.transform.rotation)return null;building=next;
     }else if(old.kind==='accessPath'&&!path&&old.geometry.kind==='freePath'&&next.geometry.kind==='freePath')path=next;else return null;
    }
    if(!building)return null;
    for(const r of w.relations){q.spend();if(r.kind==='access-binding'&&r.sourceId===building.id)bindings.push(r);}
    if(building.payload.functionalClass==='decorative'){
     // A standalone translation cannot alter any relationship or carrier.
     if(path||bindings.length||wetBounds.length||n.relations!==w.relations&&n.relations.some((r,i)=>{q.spend();return r!==w.relations[i];}))return null;
    }else{
    if(bindings.length!==1||es.get(bindings[0].targetId)?.kind!=='accessPath'||path&&path.id!==bindings[0].targetId)return null;
    for(let i=0;i<w.relations.length;i++){q.spend();const old=w.relations[i],next=n.relations[i];if(old!==next&&(old.id!==next.id||old.kind!=='connection'||next.kind!==old.kind||old.sourceId!==bindings[0].targetId||next.sourceId!==old.sourceId))return null;if(old!==next)changedConnection=next;}
    }
   }
   // Full structural law still runs, including every entity, relation,
   // allocator and policy. Only unchanged GEOMETRY checks are inherited.
   const structure=copyStructure??nwValidateStructure(project,q);
   let polygons;
   try{
    polygons=nwTwoKPreparedShape(building.geometry,q);
    if(building.payload.height<NW_GEOMETRY_LIMITS.edge)nwGeoFail('height below numerical floor');
   }catch(error){
    const e=nwGetDiagnostic(error);if(nwIsEngineRefusal(error,'geometry')&&e.code==='GEOMETRIC_CONFLICT'&&!e.affectedRecordIds.length)throw new NwDiagnosticError(e.code,e.message,{affectedRecordIds:[building.id]},'geometry');throw error;
   }
   if(path)try{
    if(path.payload.width<NW_GEOMETRY_LIMITS.edge)nwGeoFail('width below numerical floor');
    nwGeoCheckPath(path.geometry.points,q);
   }catch(error){
    const e=nwGetDiagnostic(error);if(nwIsEngineRefusal(error,'geometry')&&e.code==='GEOMETRIC_CONFLICT'&&!e.affectedRecordIds.length)throw new NwDiagnosticError(e.code,e.message,{affectedRecordIds:[path.id]},'geometry');throw error;
   }
   const moved={id:building.id,polygons,box:nwGeoPolyBox(polygons,q)},ordinal=copy?buildings.length:ordinals.get(building.id);
   // Full validation established this frozen base. Identity checks above
   // exclude changes to water, bridges, road endpoints and other carriers.
   // Prove separation on the *candidate*, including a retained path whose
   // connection changed. Any possible contact requires the full water law.
   if(wetBounds.length){
    q.spend();const route=path??es.get(bindings[0].targetId);
    if(deckCarriers.has(route.id))return null;
    const corridor=nwGeoBox(route.geometry.points,q);
    for(const {box,radius} of wetBounds){
     q.spend(2);
     if(nwGeoBoxesMeet(moved.box,box,radius)||nwGeoBoxesMeet(corridor,box,radius+route.payload.width/2))return null;
    }
   }
   const bh=nwGeoGridQuery(buildingGrid,moved.box,0,0,q),rh=nwGeoGridQuery(roadGrid,moved.box,0,0,q);
   let buildingVisits=0,roadVisits=0;
   for(const i of bh??buildings.keys()){
    q.spend();if(i===ordinal)continue;buildingVisits++;
    const other=buildings[i];if(!nwGeoBoxesMeet(moved.box,other.box))continue;
    const [a,b]=i<ordinal?[other,moved]:[moved,other];
    for(const p of a.polygons)for(const r of b.polygons){q.spend();nwGeoRequireBuildingSeparation(a,b,p,r,q);}
   }
   for(const i of rh??roads.keys()){
    q.spend();roadVisits++;const road=roads[i];
    if(nwGeoBoxesMeet(road.box,moved.box,road.radius))for(const p of moved.polygons){
     q.spend();if(nwGeoRoadHitsPolygon(road,p,q))nwGeoFail('road intersects building footprint','GEOMETRIC_CONFLICT',{affectedRecordIds:[road.id,moved.id]});
    }
   }
   if(capture!==null){q.spend();capture({building,path,connection:changedConnection});}
   return Object.freeze({stage:'research-local-geometry',entityCount:structure.entityCount,relationCount:structure.relationCount,baselineEntities:baseline.entityCount,copy,buildingId:building.id,pathId:bindings[0]?.targetId??null,buildingVisits,roadVisits,fallbacks:Number(bh===null)+Number(rh===null),work:q.snapshot()});
  }
 });
}

// Native relationship-stage helpers. Call only on structurally validated records.
export function nwGeometryPointLocation(point,polygons,m){
 nwGeoPoint(point);
 let boundary=false;
 for(const p of polygons){m.spend();const loc=nwGeoInPolygon(point,p,m);
  if(loc==='inside')return loc;if(loc==='boundary')boundary=true;}
 return boundary?'boundary':'outside';
}
// Single use, synchronous handoff. A standalone water check prepares its own rows.
const nwWaterGeometryScopes=new WeakMap();
export function nwTakeWaterGeometry(token,project,m){
 const scope=nwWaterGeometryScopes.get(token);
 if(!scope||scope.project!==project||scope.m!==m)return null;
 nwWaterGeometryScopes.delete(token);
 return scope;
}
export function nwGeometryWorldPolygons(entity,m){
 return entity.geometry.kind==='localArea'?nwGeoPrepared(entity.geometry,m):entity.geometry.polygons;
}
export function nwGeometryPathHitsPolygons(points,radius,polygons,m){
 m.spend();return nwPureFact(m,'corridor-contact-v1',[points,nwTwoKGeometryOrigins.get(polygons)??polygons],radius,()=>{
  for(const p of polygons){m.spend();if(nwGeoRoadHitsPolygon({points,radius},p,m))return true;}
  return false;
 });
}
export function nwGeometrySegmentsNear(a,b,c,d,radius,m){
 return nwGeoSegmentsNear(a,b,c,d,radius,m);
}

// Exact occupied polygon contact, including boundaries; no bbox-only demolition.
export function nwGeometryPolygonsContact(a,b,m){
 if(!nwGeoBoxesMeet(nwGeoPolyBox(a,m),nwGeoPolyBox(b,m)))return false;
 for(const p of a)for(const q of b){m.spend();if(nwGeoPolygonsMeet(p,q,m))return true;}
 return false;
}

// Intrinsic area validation for detached staging; no world admission.
// Reuse the exact ring checks and projection used by full geometry validation.
export function nwValidateAreaShape(entity,m){
 if(!['area','localArea'].includes(entity.geometry.kind))nwGeoFail('area shape required');
 if(entity.geometry.kind==='localArea')nwTwoKPreparedShape(entity.geometry,m);else{m.spend();nwGeoCheckPolygons(entity.geometry.polygons,m,true);}
}


// Entrance interpolation can round off an oblique local face by a few
// binary64 ulps. Only this named-face witness has a roundoff allowance;
// polygon topology and unrelated collision predicates remain exact.
export function nwEntranceFacePosition(a,b,p,m){
 m.spend();const dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy);
 if(!(len>0))return null;
 const ux=dx/len,uy=dy/len,x=p.x-a.x,y=p.y-a.y;
 const along=x*ux+y*uy,perp=x*uy-y*ux;
 const roundoff=32*Number.EPSILON*Math.max(1,Math.abs(a.x),Math.abs(a.y),Math.abs(b.x),Math.abs(b.y),Math.abs(p.x),Math.abs(p.y));
 if(dx===0||dy===0){
  if(nwOrientation(a,b,p,m)!==0||p.x<Math.min(a.x,b.x)||p.x>Math.max(a.x,b.x)||p.y<Math.min(a.y,b.y)||p.y>Math.max(a.y,b.y))return null;
 }else if(Math.abs(perp)>roundoff||along< -roundoff||along>len+roundoff)return null;
 const axis=Math.abs(dx)>=Math.abs(dy)?'x':'y';
 return {fraction:(p[axis]-a[axis])/(b[axis]-a[axis]),along,len,roundoff};
}


// RS-B correction: construct the representable interpolation of a strict
// interior split. A tiny interpolation rounding displacement is permitted
// only at construction; all downstream topology, width and collision
// checks operate on the actual represented points, not an idealized line.
export function nwInteriorSplitPoint(a,b,fraction,m){
 m.spend();
 if(!Number.isFinite(fraction)||fraction<=0||fraction>=1)return null;
 const p={x:a.x+(b.x-a.x)*fraction||0,y:a.y+(b.y-a.y)*fraction||0};
 const witness=nwEntranceFacePosition(a,b,p,m);
 if(!witness||witness.fraction<=0||witness.fraction>=1||witness.along<=0||witness.along>=witness.len)return null;
 return p;
}

// Detached access candidate geometry uses the exact full-world path law.
export function nwValidateCandidatePath(points,m){nwGeoCheckPath(points,m);}

// RL-2B read-only occupied-area classification, for accepted native polygons.
// No clipping or sampled floating-point midpoint: evaluate exact doubled
// dyadic midpoint coordinates on boundary pieces between contact vertices.
function nwCensusEdges(ps,m){
 const edges=[];for(const p of ps)for(const ring of nwGeoRings(p))for(let i=0;i<ring.length;i++){m.spend();edges.push([ring[i],ring[(i+1)%ring.length]]);}
 return edges;
}
function nwCensusMidpoint(a,b,edges,m){
 const low=Math.min(a.y,b.y),high=Math.max(a.y,b.y);
 const left=Math.min(a.x,b.x),right=Math.max(a.x,b.x);
 let winding=0,x,y;
 for(const [c,d] of edges){
  m.spend(NW_GEOMETRY_LIMITS.exactSurcharge);
  // The exact midpoint is inside the closed box of a and b. Its
  // rightward ray cannot meet an edge strictly to the left of that box.
  if(low>Math.max(c.y,d.y)||high<Math.min(c.y,d.y)||left>Math.max(c.x,d.x))continue;
  y??=nwGeoDyadic(a.y)+nwGeoDyadic(b.y);
  const cy=2n*nwGeoDyadic(c.y),dy=2n*nwGeoDyadic(d.y);
  if(y<cy&&y<dy||y>cy&&y>dy)continue;
  // Entirely to the right, only the half-open vertical crossing matters.
  // Equality at either horizontal bound still needs exact contact testing.
  if(right<Math.min(c.x,d.x)){
   if(cy<=y&&dy>y)winding++;
   if(cy>y&&dy<=y)winding--;
   continue;
  }
  x??=nwGeoDyadic(a.x)+nwGeoDyadic(b.x);
  const cx=2n*nwGeoDyadic(c.x),dx=2n*nwGeoDyadic(d.x);
  const sign=nwGeoSign((dx-cx)*(y-cy)-(dy-cy)*(x-cx));
  if(!sign&&(x>=cx&&x<=dx||x>=dx&&x<=cx)){
   return nwGeoDot(nwGeoVec(a,b),nwGeoVec(c,d))>0n?'same':'opposite';
  }
  if(cy<=y&&dy>y&&sign>0)winding++;
  if(cy>y&&dy<=y&&sign<0)winding--;
 }
 return winding?'inside':'outside';
}
function nwCensusBoundary(a,b,m,visit){
 for(const [u,v] of a){
  m.spend();const cuts=[u,v],axis=u.x!==v.x?'x':'y',ascending=u[axis]<v[axis];
  for(const [c,d] of b){
   const relation=nwGeoSegment(u,v,c,d,m);
   if(relation==='cross')return true;
   if(relation==='disjoint')continue;
   visit('contact');
   for(const p of [c,d])if(nwGeoOn(u,v,p)&&nwGeoOrient(u,v,p,m)===0)cuts.push(p);
  }
  cuts.sort((p,q)=>{m.spend();return ascending?p[axis]-q[axis]:q[axis]-p[axis];});
  for(let i=1;i<cuts.length;i++){m.spend();if(!nwGeoSame(cuts[i-1],cuts[i]))visit(nwCensusMidpoint(cuts[i-1],cuts[i],b,m));}
 }
 return false;
}
export function nwClassifyOccupiedArea(subject,land,m=nwCreateStructureMeter()){
 if(!nwGeoBoxesMeet(nwGeoPolyBox(subject,m),nwGeoPolyBox(land,m)))return 'disjoint';
 const a=nwCensusEdges(subject,m),b=nwCensusEdges(land,m);let overlap=false,outside=false,contact=false;
 // All accepted outer and hole rings have occupied material to their left.
 // Proper crossings imply positive overlap and subject material outside.
 // Otherwise exact open edge pieces determine side; reverse pass detects
 // land holes or islands wholly enclosed by the subject.
 if(nwCensusBoundary(a,b,m,loc=>{
  if(loc==='contact')contact=true;
  else if(loc==='inside'||loc==='same')overlap=true;
  else if(loc==='outside'||loc==='opposite')outside=true;
 }))return 'partial-overlap';
 if(!overlap||!outside){
  if(nwCensusBoundary(b,a,m,loc=>{
   if(loc==='contact')contact=true;
   else if(loc==='inside'){overlap=true;outside=true;}
   else if(loc==='same')overlap=true;
  }))return 'partial-overlap';
 }
 return overlap?(outside?'partial-overlap':'contained'):contact?'boundary-contact':'disjoint';
}
export function nwLandCensus(project,containerId,revision){
 const budget=2000000,m=nwCreateStructureMeter(budget),es=new Map();
 for(const e of project.world.entities){m.spend();es.set(e.id,e);}
 const target=es.get(containerId);
 if(!target||!['parcel','region','settlement'].includes(target.kind))nwGeoFail('census requires an accepted land container','INVALID_INPUT');
 const land=nwGeometryWorldPolygons(target,m),box=nwGeoPolyBox(land,m),buildings=[],roads=[];
 const counts={contained:0,partialOverlap:0,boundaryContact:0,disjoint:0,occupied:0,roadCenterlineContact:0,roadCorridorContact:0};
 for(const e of es.values()){
  m.spend();
  if(e.kind==='building'){
   const classification=nwClassifyOccupiedArea(nwGeometryWorldPolygons(e,m),land,m);
   buildings.push({id:e.id,classification});
   if(classification==='contained')counts.contained++;
   else if(classification==='partial-overlap')counts.partialOverlap++;
   else if(classification==='boundary-contact')counts.boundaryContact++;
   else counts.disjoint++;
  }else if(e.kind==='road'){
   const points=nwRoadCentreline(e,es),radius=e.payload.width/2;
   const near=nwGeoBoxesMeet(nwGeoBox(points,m),box,radius);
   const centerlineContact=near&&nwGeometryPathHitsPolygons(points,0,land,m);
   const corridorContact=centerlineContact||near&&nwGeometryPathHitsPolygons(points,radius,land,m);
   roads.push({id:e.id,centerlineContact,corridorContact});
   if(centerlineContact)counts.roadCenterlineContact++;
   if(corridorContact)counts.roadCorridorContact++;
  }
 }
 counts.occupied=counts.contained+counts.partialOverlap;
 const order=(a,b)=>{m.spend();return a.id<b.id?-1:a.id>b.id?1:0;};
 buildings.sort(order);roads.sort(order);
 return {containerId,revision,buildings,roads,counts,work:{...m.snapshot(),budget}};
}


export function nwAccelerationGridBuild(rows,m,prior=null,retain=false){return nwGeoGridBuild(rows,m,prior,retain); }

export function nwValidateGeometry(...args){return nwAccelerationNumbers("geometry",()=>accelerationClock("full-geometry",args[1],()=>nwAccelerationOriginalnwValidateGeometry(...args)));}

function nwGeoCheckPolygons(...args){return accelerationClock("polygon-check",args[1],()=>nwAccelerationOriginalnwGeoCheckPolygons(...args));}

function nwGeoTransformPolygons(...args){return accelerationClock("world-transform",args[2],()=>nwAccelerationOriginalnwGeoTransformPolygons(...args));}

function nwGeoCheckPath(...args){return accelerationClock("path-check",args[1],()=>nwAccelerationOriginalnwGeoCheckPath(...args));}

function nwGeoGridBuild(...args){return accelerationClock("grid-build",args[1],()=>nwAccelerationOriginalnwGeoGridBuild(...args));}

function nwGeoRoadsMeet(...args){return accelerationClock("road-pair",args[2],()=>nwAccelerationOriginalnwGeoRoadsMeet(...args));}

function nwGeoRoadHitsPolygon(...args){return accelerationClock("road-building-pair",args[2],()=>nwAccelerationOriginalnwGeoRoadHitsPolygon(...args));}

function nwGeoPolygonsMeet(...args){return accelerationClock("building-pair",args[2],()=>nwAccelerationOriginalnwGeoPolygonsMeet(...args));}

const nwTwoKGeometryOrigins=new WeakMap();
export function nwTwoKPolygonsOrigin(ps){return nwTwoKGeometryOrigins.get(ps); }

function nwTwoKPreparedShape(g,m,labels=null,exact=null){
 let ps;
 nwPureFact(m,'local-world-shape-v1',[g],0,()=>{
  if(exact?.projected&&exact.cost<=m.snapshot().remaining){
   // The prior cost includes the projection. Materialize fresh points for
   // the new host, so no array or mutable index is shared across proofs.
   const projection=1+g.polygons[0].outer.length;
   m.spend(exact.cost-projection);
   ps=nwGeoPrepared(g,m);
   return true;
  }
  nwGeoLabelPolygons(g.polygons,m,labels?.source,g.polygons);
  ps=nwGeoPrepared(g,m);
  nwGeoLabelPolygons(ps,m,labels?.world,g);
  return true;
 });
 return ps??nwGeoPrepared(g,m);
}

function nwTwoKAdjacent(a,b,c,m){m.spend();if(nwGeoOrient(a,b,c,m)!==0)return 'touch';return nwGeoOn(a,b,c)||nwGeoOn(b,c,a)?'overlap':'touch'; }

export function nwCreateResearchLocalGeometry(...args){return accelerationClock("preparation-geometry-guardian",args[1],()=>nwAccelerationOriginalnwCreateResearchLocalGeometry(...args));}

let accelerationNumbers=null,accelerationNumberRows=[],accelerationNumberDrops=0;
export function nwAccelerationNumbers(kind,run){const prior=accelerationNumbers,row={kind,calls:0,hits:0,misses:0,overflow:0,maxSize:0,capacity:2048},scope={row,cache:new Map()};accelerationNumbers=scope;try{return run();}finally{accelerationNumbers=prior;if(accelerationNumberRows.length<64)accelerationNumberRows.push({...row});else accelerationNumberDrops++;}}
function nwGeoDyadic(n){const s=accelerationNumbers;if(!s)return nwAccelerationDyadicOriginal(n);s.row.calls++;if(s.cache?.has(n)){s.row.hits++;return s.cache.get(n);}const value=nwAccelerationDyadicOriginal(n);s.row.misses++;if(s.cache){if(s.cache.size<s.row.capacity){s.cache.set(n,value);s.row.maxSize=Math.max(s.row.maxSize,s.cache.size);}else s.row.overflow++;}return value;}
export function nwAccelerationExactNumber(n){return nwGeoDyadic(n);}
export function nwAccelerationRing(r,sign,m){return nwGeoCheckRing(r,sign,m);}
export function nwAccelerationNumberStats(reset=false){const result={rows:accelerationNumberRows.map(r=>({...r})),dropped:accelerationNumberDrops,active:accelerationNumbers!==null};if(reset){accelerationNumberRows=[];accelerationNumberDrops=0;}return result;}

// Read-only bounded closure for tiny free dead ends at moving bridge junctions.
// Eligibility uses the existing exact local-cap witness, not a new length cap.
// Policy is checked separately on every resulting automated write.
export function nwBridgeJunctionFollowers(world,moved,selected,m=nwCreateStructureMeter(),entities=null){
 if(!moved.size)return [];
 const es=entities??new Map(world.entities.map(e=>{m.spend();return [e.id,e];})),carriers=new Set();
 for(const e of es.values()){m.spend();if(e.kind==='bridgeSpan')for(const a of e.geometry.intervals){m.spend();carriers.add(a.carrierId);}}
 if(!carriers.size)return [];
 const degrees=nwRoadTerminalDegrees(es,m),incident=new Map(),blocked=new Set(),result=[];
 for(const e of es.values()){m.spend();if(e.kind==='road')for(const id of [e.payload.startId,e.payload.endId]){m.spend();const rows=incident.get(id)||[];rows.push(e);incident.set(id,rows);}}
 for(const r of world.relations){m.spend();if(!['admin-owner','member-of'].includes(r.kind)){blocked.add(r.sourceId);blocked.add(r.targetId);}}
 for(const road of es.values()){
  m.spend();if(road.kind!=='road'||selected.has(road.id)||road.geometry.interior.length||road.payload.rights!=='public'||blocked.has(road.id))continue;
  const start=moved.has(road.payload.startId),end=moved.has(road.payload.endId);if(start===end)continue;
  const sharedId=start?road.payload.startId:road.payload.endId,junctionId=start?road.payload.endId:road.payload.startId;
  if(degrees.get(junctionId)!==1||blocked.has(junctionId))continue;
  const points=nwRoadCentreline(road,es),prepared={points,startId:road.payload.startId,endId:road.payload.endId};let eligible=false;
  for(const other of incident.get(sharedId)||[]){
   m.spend();if(other.id===road.id||!carriers.has(other.id))continue;
   const p=nwRoadCentreline(other,es),far=other.payload.startId===sharedId?p[1]:p.at(-2);
   if(nwGeoLocalDeadEndCap(prepared,start?1:0,es.get(sharedId).geometry.position,far,(road.payload.width+other.payload.width)/2,degrees,m))eligible=true;
  }
  if(eligible)result.push({roadId:road.id,junctionId,sharedId});
 }
 return result;
}

// RE-01B. Independent check of the complete candidate after structure, shape
// and water validation. No dependence on edit direction, selection or caches
// supplied by the caller. Used for proposed changes to the terrain itself.
export function nwCheckTerrainOccupancy(entities,m,carried=null){
 const bands=[];
 for(const e of entities.values()){
  m.spend();
  if(e.kind==='terrainBand'){
   const polygons=e.geometry.polygons;
   bands.push({id:e.id,polygons,box:nwGeoPolyBox(polygons,m)});
  }
 }
 if(!bands.length)return;
 function check(e,box,radius,contact){
  for(const band of bands){
   m.spend();
   if(nwGeoBoxesMeet(box,band.box,radius)&&contact(band.polygons)){
    nwGeoFail('terrain requires unoccupied ground','GEOMETRIC_CONFLICT',{affectedRecordIds:[band.id,e.id]});
   }
  }
 }
 function corridor(e,points,width){
  const radius=width/2;
  check(e,nwGeoBox(points,m),radius,ps=>nwGeometryPathHitsPolygons(points,radius,ps,m));
 }
 for(const e of entities.values()){
  m.spend();
  if(carried?.has(e.id))continue;
  switch(e.kind){
   case 'settlement':case 'region':case 'assetDefinition':case 'imageResource':case 'terrainBand':break;
   case 'junction':{
    const p=e.geometry.position;
    check(e,nwGeoBox([p],m),0,ps=>nwGeometryPointLocation(p,ps,m)!=='outside');
    break;
   }
   case 'building':case 'parcel':case 'waterBody':{
    const shape=nwGeometryWorldPolygons(e,m);
    check(e,nwGeoPolyBox(shape,m),0,ps=>nwGeometryPolygonsContact(shape,ps,m));
    break;
   }
   case 'road':corridor(e,nwRoadCentreline(e,entities),e.payload.width);break;
   case 'accessPath':corridor(e,e.geometry.points,e.payload.width);break;
   case 'bridgeSpan':
    for(const deck of nwBridgeDecks(e,entities,m)){m.spend();corridor(e,deck.points,deck.width);}
    break;
   default:nwGeoFail('unclassified terrain occupancy','UNSUPPORTED_CAPABILITY');
  }
 }
}

// A validated band has one simple exterior. Disjoint boundaries plus
// containment classify the entire filled footprint, including its holes.
// A point alone cannot rule out a cliff enclosed by a large footprint.
function nwTerrainAreaInside(polygons,band,m,conflict){
 const ring=band.ring;
 let inside;
 for(const polygon of polygons){
  m.spend();
  if(!band.index){
   for(const edge of nwGeoRings(polygon))if(nwGeoRingsMeet(edge,ring,m))conflict();
  }else{
   // Reject only disjoint boxes here. Test every possible contact
   // exactly, including holes and a cliff wholly enclosed by the area.
   const box=nwGeoBox(polygon.outer,m);
   band.index.visit(box,0,j=>{
    for(const edge of nwGeoRings(polygon))for(let i=0;i<edge.length;i++){
     m.spend();
     if(nwGeoSegment(edge[i],edge[(i+1)%edge.length],ring[j],ring[(j+1)%ring.length],m)!=='disjoint')conflict();
    }
   });
  }
  if(nwGeoInPolygon(ring[0],polygon,m)!=='outside')conflict();
  const here=nwGeoInRing(polygon.outer[0],ring,m,band.index)==='inside';
  if(inside!==undefined&&inside!==here)conflict();
  inside=here;
 }
 return inside;
}
function nwTerrainLineInside(points,radius,band,m,conflict){
 const ring=band.ring;
 for(let i=1;i<points.length;i++){
  const a=points[i-1],b=points[i],box=nwGeoBox([a,b],m);
  if(!band.index){
   for(let j=0;j<ring.length;j++){
    m.spend();const c=ring[j],d=ring[(j+1)%ring.length];
    if(nwGeoBoxesMeet(box,nwGeoBox([c,d],m),radius)&&nwGeoSegmentsNear(a,b,c,d,radius,m))conflict();
   }
  }else band.index.visit(box,radius,j=>{
   if(nwGeoSegmentsNear(a,b,ring[j],ring[(j+1)%ring.length],radius,m))conflict();
  });
 }
 return nwGeoInRing(points[0],ring,m,band.index)==='inside';
}
// An incline is one continuous grade between two level junctions.
// Require exactly one transverse crossing of their common rim. The rest
// of the corridor, including each landing, must clear every other edge.
function nwValidateIncline(e,entities,model,bands,m){
 const points=nwRoadCentreline(e,entities),radius=e.payload.width/2;
 const fail=reason=>nwGeoFail('Ramp: '+reason,'GEOMETRIC_CONFLICT',{affectedRecordIds:[e.id,e.payload.startId,e.payload.endId]});
 const at=p=>model.surface({x:p.x,y:p.y},m);
 const a=at(points[0]),b=at(points.at(-1));
 if(a.kind!=='surface'||b.kind!=='surface'||a.bandId===b.bandId)fail('choose junctions on two adjacent levels');
 const child=[a,b].find(s=>s.bandId&&entities.get(s.bandId).payload.parentId===(s===a?b:a).bandId);
 if(!child)fail('connect only one step at a time');
 let length=0,crossings=0;
 for(let i=1;i<points.length;i++){
  m.spend();const p=points[i-1],q=points[i],box=nwGeoBox([p,q],m);
  length+=nwRoadSegmentLength(p,q);
  for(const band of bands){
   m.spend();if(!nwGeoBoxesMeet(box,band.box,radius))continue;
   const ring=band.ring;
   for(let j=0;j<ring.length;j++){
    m.spend();const c=ring[j],d=ring[(j+1)%ring.length];
    if(!nwGeoBoxesMeet(box,band.index?.edges[j]??nwGeoBox([c,d],m),radius))continue;
    if(band.id===child.bandId&&nwGeoSegment(p,q,c,d,m)==='cross'){
     crossings++;
     if(nwGeoPointNearSegment(p,c,d,radius,m)||nwGeoPointNearSegment(q,c,d,radius,m))fail('move the landing or bend clear of the rim');
    }else if(nwGeoSegmentsNear(p,q,c,d,radius,m))fail('keep the full width clear of other cliffs and corners');
   }
  }
  for(let k=1;k<i-1;k++){
   m.spend();
   if(nwGeoSegmentsNear(p,q,points[k-1],points[k],2*radius,m))fail('separate switchback legs by more than the ramp width');
  }
 }
 if(crossings!==1)fail('cross one cliff exactly once, away from its corners');
 const rise=Math.abs(b.heightMm-a.heightMm)/1000,limit=e.payload.class==='footRamp'?.5:.25;
 if(rise>length*limit)fail('grade '+(100*rise/length).toFixed(1)+'% exceeds '+limit*100+'%. Use at least '+(rise/limit).toFixed(3)+' m of run');
}
// A drop is derived from the wet portion of a rim. Exact segment relations
// decide admission. Interpolated points are only used for presentation.
export function nwRiverLip(polygons,ring,m){
 const fail=()=>nwGeoFail('River must cross each cliff once with both banks clear of vertices. Use a single channel without holes.');
 const hits=[];
 if(!nwGeoBoxesMeet(nwGeoPolyBox(polygons,m),nwGeoBox(ring,m)))return null;
 for(const polygon of polygons)for(const bank of nwGeoRings(polygon)){
  const bankBox=nwGeoBox(bank,m);
  for(let i=0;i<ring.length;i++){
   const a=ring[i],b=ring[(i+1)%ring.length],box=nwGeoBox([a,b],m);
   if(!nwGeoBoxesMeet(box,bankBox))continue;
   for(let j=0;j<bank.length;j++){
    m.spend();const c=bank[j],d=bank[(j+1)%bank.length],kind=nwGeoSegment(a,b,c,d,m);
    if(kind==='disjoint')continue;
    if(kind!=='cross'||hits.length===2||polygons.length!==1||polygon.holes.length)fail();
    const dx=b.x-a.x,dy=b.y-a.y,u=d.x-c.x,v=d.y-c.y;
    const t=((c.x-a.x)*v-(c.y-a.y)*u)/(dx*v-dy*u);
    if(!(t>0&&t<1))fail();
    // Tangential travel per unit of downhill travel along this bank.
    const shear=Math.max(-2,Math.min(2,(u*dx+v*dy)/(u*dy-v*dx)));
    hits.push({i,t,shear,p:{x:a.x+t*dx,y:a.y+t*dy}});
   }
  }
 }
 if(!hits.length)return null;
 if(hits.length!==2)fail();
 hits.sort((a,b)=>a.i-b.i||a.t-b.t);
 const wet=nwGeoInRing(ring[0],polygons[0].outer,m)==='inside';
 const [start,end]=wet?hits.reverse():hits,lip=[start.p];
 for(let k=start.i+1;k<=end.i+(wet?ring.length:0);k++){m.spend();lip.push(ring[k%ring.length]);}
 lip.push(end.p);
 return {lip,shear:start.i===end.i&&!wet?(start.shear+end.shear)/2:0};
}
function nwTerrainSupports(entities,relations,model,m,buildings,narrow){
 let buildingIndex=0;
 const bands=model.bands.map(e=>{
  m.spend();
  const ring=e.geometry.polygons[0].outer,box=nwGeoBox(ring,m);
  // Only four validated axis-aligned edges can certify a rectangular interior.
  const rect=ring.length===4&&ring.every((p,i)=>{m.spend();const q=ring[(i+1)%4];return p.x===q.x||p.y===q.y;});
  let depth=1,parent=e.payload.parentId;
  while(parent!==null){m.spend();parent=entities.get(parent).payload.parentId;depth++;}
  return {id:e.id,ring,box,rect,depth,cells:new Map(),index:nwTownTrialScan()?null:nwTerrainEdgeIndex(ring,box,m)};
 });
 const supports=new Map();
 function check(e,box,radius,probe){
  let deepest=null;
  for(const band of bands){
   m.spend();
   const b=band.box;
   if(!nwGeoBoxesMeet(box,b,radius))continue;
   function conflict(){nwGeoFail(e.kind+' touches or crosses a cliff. Keep the entire footprint on one surface.','GEOMETRIC_CONFLICT',{affectedRecordIds:[band.id,e.id]});}
   const pad=radius+1e-8;
   const within=band.rect&&box.minX>b.minX+pad&&box.minY>b.minY+pad&&box.maxX<b.maxX-pad&&box.maxY<b.maxY-pad;
   // Nearby lots, houses and paths can share a containment proof. Only
   // reuse a cell if no cliff edge can intersect its entire padded box.
   // Ambiguous cells and larger objects still take the exact path.
   let inside=within;
   if(!within&&band.index&&!band.rect){
    const x=64*Math.floor((box.minX+box.maxX)/128),y=64*Math.floor((box.minY+box.maxY)/128);
    const cell={minX:x-16,minY:y-16,maxX:x+80,maxY:y+80};
    if(box.minX>cell.minX+pad&&box.maxX<cell.maxX-pad&&box.minY>cell.minY+pad&&box.maxY<cell.maxY-pad){
     const key=x+','+y;
     m.spend();
     if(!band.cells.has(key)){
      let edge=false;
      band.index.visit(cell,1e-8,()=>{edge=true;});
      band.cells.set(key,edge?null:nwGeoInRing({x,y},band.ring,m,band.index)==='inside');
     }
     const proof=band.cells.get(key);
     if(proof===false)continue;
     inside=proof===true;
    }
   }
   if(!inside&&!(narrow?narrow(e,band,probe,conflict):probe(band,conflict)))continue;
   if(e.kind==='waterBody'&&e.payload.waterKind==='ocean')nwGeoFail('Oceans require ground outside terrain','GEOMETRIC_CONFLICT',{affectedRecordIds:[band.id,e.id]});
   if(!deepest||band.depth>deepest.depth)deepest=band;
  }
  supports.set(e.id,deepest?.id??null);
 }
 function line(e,points,width){
  const r=width/2;
  check(e,nwGeoBox(points,m),r,(band,fail)=>nwTerrainLineInside(points,r,band,m,fail));
 }
 for(const e of entities.values()){
  m.spend();
  switch(e.kind){
   case 'settlement':case 'region':case 'assetDefinition':case 'imageResource':case 'terrainBand':break;
   case 'junction':{
    const point=e.geometry.position;
    check(e,nwGeoBox([point],m),0,(band,fail)=>{
     const where=nwGeoInRing(point,band.ring,m,band.index);
     if(where==='boundary')fail();
     return where==='inside';
    });break;
   }
   case 'building':case 'parcel':case 'waterBody':{
    // The geometry pass just projected these buildings in entity order.
    // Reuse only this invocation's private rows. Replay each projection and
    // outer-box charge, including holes, so tight budgets fail identically.
    const row=e.kind==='building'?buildings[buildingIndex++]:null;
    let polygons,box;
    if(row&&row.id===e.id&&nwIsNativeWorkMeter(m)){
     polygons=row.polygons;box=row.box;
     for(const p of polygons){
      for(let i=0;i<p.outer.length;i++)m.spend();
      for(const hole of p.holes)for(let i=0;i<hole.length;i++)m.spend();
     }
     m.spend();
     for(const p of polygons)for(let i=0;i<p.outer.length;i++)m.spend();
    }else{
     polygons=nwGeometryWorldPolygons(e,m);box=nwGeoPolyBox(polygons,m);
    }
    const drops=[];
    check(e,box,0,(band,fail)=>{
     if(e.kind==='waterBody'&&e.payload.waterKind==='river'&&nwRiverLip(polygons,band.ring,m)){
      drops.push(band);return false;
     }
     return nwTerrainAreaInside(polygons,band,m,fail);
    });
    // A continuous descent may cross successive rims in a single valley
    // or range. Refuse an ambiguous climb back over a ridge.
    drops.sort((a,b)=>a.depth-b.depth);
    for(let i=1;i<drops.length;i++){
     m.spend();const child=entities.get(drops[i].id).payload,parent=entities.get(drops[i-1].id);
     if(child.parentId!==parent.id||Math.sign(child.deltaMm)!==Math.sign(parent.payload.deltaMm))
      nwGeoFail('River drops must follow consecutive cliffs in one downhill direction');
    }
    break;
   }
   case 'road':
    if(e.payload.class==='ordinary')line(e,nwRoadCentreline(e,entities),e.payload.width);
    else{nwValidateIncline(e,entities,model,bands,m);supports.set(e.id,e.id);}
    break;
   case 'accessPath':line(e,e.geometry.points,e.payload.width);break;
   case 'bridgeSpan':
    for(const span of e.geometry.intervals){m.spend();const carrier=entities.get(span.carrierId);if(carrier?.kind==='road'&&carrier.payload.class!=='ordinary')nwGeoFail('A ramp cannot carry a bridge');}
    for(const deck of nwBridgeDecks(e,entities,m)){m.spend();line(e,deck.points,deck.width);}break;
   default:nwGeoFail('unclassified terrain support','UNSUPPORTED_CAPABILITY');
  }
 }
 // Identity matters even when two disjoint terraces have the same height.
 for(const r of relations){
  m.spend();
  if((r.kind==='access-binding'||r.kind==='connection')&&supports.get(r.sourceId)!==supports.get(r.targetId))
   nwGeoFail('access endpoints require the same supporting surface','GEOMETRIC_CONFLICT',{affectedRecordIds:[r.sourceId,r.targetId]});
 }
}

// Only terrain editing retains the old exclusion. Check both the original
// and proposed extents so no edit can silently lift or drop an occupant.
export function nwRequireEmptyTerrainEdit(world,ids,m,carried=null){
 const entities=new Map();
 for(const e of world.entities){
  m.spend();
  if(e.kind!=='terrainBand'||ids.has(e.id))entities.set(e.id,e);
 }
 nwCheckTerrainOccupancy(entities,m,carried);
}
