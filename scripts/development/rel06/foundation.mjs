// Detached REL-06. Evaluate candidates before placement. No map or archive writes.
import {nwStreetHome} from '../../../src/native/terraces.js';
import {nwPosePoint} from '../../../src/native/engine/world-pose.js';
import {nwGeometryWorldPolygons,nwGeometryPathHitsPolygons,nwGeometryPointLocation,nwSegmentRelation} from '../../../src/native/engine/world-geometry.js';
import {nwCreateStructureMeter} from '../../../src/native/engine/world-structure.js';
import {triangulate} from '../rel03/bands.mjs';
const xy=p=>[p.x,p.y];
const edges=r=>r.map((a,i)=>[a,r[(i+1)%r.length]]);
const refuse=(reason,details={})=>({kind:'refused',reason,...details});
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
function fits(r,parcel,m){
 const boundaries=edges(parcel.outer);
 return r.every(p=>nwGeometryPointLocation(p,[parcel],m)==='inside')&&
  edges(r).every(([a,b])=>boundaries.every(([c,d])=>nwSegmentRelation(a,b,c,d,m)==='disjoint'));
}
function doorFits(building,ring,points,width,m){
 const port=building.payload.ports.find(p=>p.role==='entrance');
 if(!port||points.length<2||!Number.isFinite(width)||width<=0)return false;
 const door=nwPosePoint(port.point,building.geometry.transform),[a,b]=points,len=distance(a,b);
 if(distance(door,a)>1e-8||!len)return false;
 // A flush, straight threshold at full path width. Reject re-entry.
 const normal={x:-(b.y-a.y)/len,y:(b.x-a.x)/len};
 const wall=edges(ring).some(([u,v])=>{
  const length=distance(u,v);
  if(length<width)return false;
  const along=((door.x-u.x)*(v.x-u.x)+(door.y-u.y)*(v.y-u.y))/length;
  return Math.abs(distance(u,door)+distance(door,v)-length)<1e-8&&
   Math.abs(Math.abs(normal.x*(v.x-u.x)+normal.y*(v.y-u.y))-length)<1e-8&&
   along>=width/2-1e-8&&along<=length-width/2+1e-8;
 });
 const outside={x:a.x+(b.x-a.x)*0.01,y:a.y+(b.y-a.y)*0.01};
 const polygons=[{outer:ring,holes:[]}];
 if(!wall||nwGeometryPointLocation(outside,polygons,m)!=='outside')return false;
 if(points.length>2&&nwGeometryPathHitsPolygons(points.slice(1),width/2,polygons,m))return false;
 return !edges(ring).some(([u,v])=>nwSegmentRelation(a,b,u,v,m)==='cross');
}
// Resolve the vertical section of a proposal at any supported location.
export function padSection(plan,mesh,x,y){
 if(plan.kind==='refused')throw Error('No approved footprint');
 const outer=plan.outline.map(([x,y])=>({x,y}));
 if(nwGeometryPointLocation({x,y},[{outer,holes:[]}],nwCreateStructureMeter())==='outside')return null;
 const groundMm=mesh.point([x,y]).sides[0].heightMm;
 return {groundMm,topMm:plan.floor,cutMm:Math.max(0,groundMm-plan.floor),fillMm:Math.max(0,plan.floor-groundMm)};
}
function assess(mesh,site,limits){
 const {building,parcel,path}=site,m=nwCreateStructureMeter();
 const polygons=nwGeometryWorldPolygons(building,m);
 const plots=parcel.geometry.polygons;
 if(polygons.length!==1||plots.length!==1||plots[0].holes.length||polygons[0].holes.length)return refuse('unsupported-outline');
 const ring=polygons[0].outer;
 if(!fits(ring,plots[0],m))return refuse('outside-parcel');
 const parts=triangulate(ring).map(t=>mesh.footprint(t.map(xy)));
 const supports=new Set(parts.flatMap(p=>p.supports));
 if(parts.some(p=>p.cliff)||supports.size!==1)return refuse('split-ground');
 const low=Math.min(...parts.map(p=>p.minMm)),high=Math.max(...parts.map(p=>p.maxMm));
 const decorative=building.payload.functionalClass==='decorative';
 let floor=high,access=null;
 if(!decorative||path){
  if(!path)return refuse('missing-access');
  const {points}=path.geometry,{width}=path.payload;
  if(!doorFits(building,ring,points,width,m))return refuse('entrance');
  const at=mesh.point(xy(points[0]));
  if(at.kind==='cliff'||!at.sides.length)return refuse('entrance-ground');
  floor=at.sides[0].heightMm;
  const route=mesh.route(points.map(xy),width);
  access={grade:Math.abs(route.grade.rise),bank:Math.abs(route.bank.rise),width};
  if(route.cliff)return refuse('access-cliff',{access});
  if(access.grade>limits.grade||access.bank>limits.bank)return refuse('access-slope',{access});
 }
 const cutMm=high-floor,fillMm=floor-low;
 const plan={low,high,floor,cutMm,fillMm,access,support:[...supports][0]};
 if(cutMm<0||fillMm<0)return refuse('entrance-ground');
 if(cutMm>limits.cutMm||fillMm>limits.fillMm)return refuse('earthwork',plan);
 // The proposed pad spans the exact footprint. Its top is horizontal.
 // At any point below grade, cut to the pad. Above grade, fill to it.
 return {...plan,kind:cutMm?'terrace':fillMm?'foundation':'level',outline:ring.map(xy)};
}
export function foundation(mesh,site,limits){
 if(!['grade','bank','cutMm','fillMm'].every(k=>Number.isFinite(limits?.[k])&&limits[k]>=0))
  throw Error('Supply nonnegative foundation and approach tolerances');
 try{return assess(mesh,site,limits);}
 catch(e){if(e.message==='incomplete terrain')return refuse('missing-terrain');throw e;}
}
// Use the actual World street-home constructor on a disposable candidate.
// Preserve lot order, original IDs, style choices and the caller's allocator.
export function chooseSite(mesh,world,candidates,limits){
 const rejected=[];
 for(const {lot,owner,style} of candidates){
  const draft=structuredClone(world),start=draft.entities.length;
  nwStreetHome(draft,structuredClone(lot),structuredClone(owner),style);
  const additions=draft.entities.slice(start);
  const find=kind=>additions.find(e=>e.kind===kind);
  const site={building:find('building'),parcel:find('parcel'),path:find('accessPath')};
  const plan=foundation(mesh,site,limits);
  if(plan.kind!=='refused')return {plan,site,rejected,style};
  rejected.push(plan);
 }
 return {plan:refuse('no-suitable-site'),rejected};
}
