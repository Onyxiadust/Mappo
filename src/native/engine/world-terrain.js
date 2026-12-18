// RE-01. Shared metered hierarchy for native admission and surface queries.
import {NW_NATIVE_LIMITS,NW_NATIVE_ADDRESS_PATTERN} from './world-primitives.js';
import {NwDiagnosticError} from './world-diagnostic.js';
import {nwCreateStructureMeter} from './world-structure.js';
// Private helpers stay scoped in the flat offline bundle.
const nwTerrainModel=(()=>{
const ELEVATION_MAX_MM=NW_NATIVE_LIMITS.coordinate*1000;
const ELEVATION_DEPTH=16;
const fail=(message,code='INVALID_INPUT')=>{throw new NwDiagnosticError(code,'Native terrain: '+message,{},'terrain');};
function record(value,keys,m){
 m.spend(1+keys.length);
 if(!value||![Object.prototype,null].includes(Object.getPrototypeOf(value)))fail('expected plain record');
 const own=Reflect.ownKeys(value);if(own.length!==keys.length)fail('record fields');
 const out={};for(const key of keys){const d=Object.getOwnPropertyDescriptor(value,key);if(!d||!d.enumerable||!Object.hasOwn(d,'value'))fail('record field '+key);out[key]=d.value;}return out;
}
function array(value,min,max,m){
 m.spend();if(!Array.isArray(value)||Object.getPrototypeOf(value)!==Array.prototype||value.length<min||value.length>max)fail('array limit');
 m.spend(1+value.length);if(Reflect.ownKeys(value).length!==value.length+1)fail('array fields');
 const out=[];for(let i=0;i<value.length;i++){const d=Object.getOwnPropertyDescriptor(value,String(i));if(!d||!d.enumerable||!Object.hasOwn(d,'value'))fail('array entry');out.push(d.value);}return out;
}
function address(value){const match=typeof value==='string'&&value.length<=51&&NW_NATIVE_ADDRESS_PATTERN.exec(value);if(!match||!Number.isSafeInteger(Number(match[2])))fail('invalid terrain address');return value;}
function height(value){if(!Number.isSafeInteger(value)||Math.abs(value)>ELEVATION_MAX_MM||Object.is(value,-0))fail('height outside millimetre bounds');return value;}
function nwTerrainMetres(text){
 if(typeof text!=='string'||text.length>20||!/^[-+]?\d+(?:\.\d{1,3})?$/.test(text))fail('enter metres with at most three decimal places');
 const sign=text[0]==='-'?-1:1;const [whole,fraction='']=text.replace(/^[-+]/,'').split('.');
 const n=Number(whole)*1000+Number(fraction.padEnd(3,'0'));return height(n===0?0:sign*n);
}
function nwTerrainRelativeMm(absoluteMm,parentMm){return height(height(absoluteMm)-height(parentMm));}
function point(value,m){const p=record(value,['x','y'],m);for(const k of ['x','y'])if(typeof p[k]!=='number'||!Number.isFinite(p[k])||Math.abs(p[k])>NW_NATIVE_LIMITS.coordinate)fail('coordinate outside envelope');return Object.freeze(p);}
// Geometry binds its predicates once, keeping terrain independent of its caller.
function nwCreateTerrainPreparation({nwValidateAreaShape,nwGeometryPointLocation,nwGeometryPolygonsContact,nwSegmentRelation}){
function band(value,m){
 const r=record(value,['id','kind','origin','geometry','payload'],m),g=record(r.geometry,['kind','z','polygons'],m),p=record(r.payload,['name','parentId','deltaMm'],m);
 address(r.id);if(r.kind!=='terrainBand'||!['generated','authored','imported','duplicated','reconstructed'].includes(r.origin))fail('terrain kind or origin');
 if(g.kind!=='area'||g.z!==0)fail('planar area required');if(typeof p.name!=='string'||!p.name.trim()||p.name.length>256)fail('terrain name');if(p.parentId!==null)address(p.parentId);height(p.deltaMm);if(p.deltaMm===0)fail('nonzero rise required');
 const poly=record(array(g.polygons,1,1,m)[0],['outer','holes'],m);array(poly.holes,0,0,m);
 const outer=Object.freeze(array(poly.outer,3,NW_NATIVE_LIMITS.vertices,m).map(v=>point(v,m)));
 const geometry=Object.freeze({kind:'area',z:0,polygons:Object.freeze([Object.freeze({outer,holes:Object.freeze([])})])});
 const entity=Object.freeze({id:r.id,kind:r.kind,origin:r.origin,geometry,payload:Object.freeze(p)});
 nwValidateAreaShape(entity,m);return entity;
}
function bounds(row,m){
 let left=Infinity,right=-Infinity,bottom=Infinity,top=-Infinity;
 for(const p of row.geometry.polygons[0].outer){
  m.spend();left=Math.min(left,p.x);right=Math.max(right,p.x);bottom=Math.min(bottom,p.y);top=Math.max(top,p.y);
 }
 return {left,right,bottom,top};
}
function separate(a,b){
 return a.right<b.left||a.left>b.right||a.top<b.bottom||a.bottom>b.top;
}
function boundaryContact(a,b,m){
 const edges=b.map((p,j)=>{
  m.spend();const q=b[(j+1)%b.length];
  return {p,q,left:Math.min(p.x,q.x),right:Math.max(p.x,q.x),bottom:Math.min(p.y,q.y),top:Math.max(p.y,q.y)};
 });
 for(let i=0;i<a.length;i++){
  m.spend();const p=a[i],q=a[(i+1)%a.length];
  const box={left:Math.min(p.x,q.x),right:Math.max(p.x,q.x),bottom:Math.min(p.y,q.y),top:Math.max(p.y,q.y)};
  for(const edge of edges){
   m.spend();if(!separate(box,edge)&&nwSegmentRelation(p,q,edge.p,edge.q,m)!=='disjoint')return true;
  }
 }
 return false;
}
function nwPrepareTerrainBands(values,m=nwCreateStructureMeter()){
 const rows=array(values,0,NW_NATIVE_LIMITS.entities,m).map(v=>band(v,m));
 const byId=new Map(),info=new Map();for(const row of rows){m.spend();if(byId.has(row.id))fail('duplicate terrain ID');byId.set(row.id,row);}
 // Iterative bounded parent walk, no unbounded recursion or hidden meter.
 for(const row of rows){
  m.spend();const ancestors=new Set([row.id]);let cursor=row,depth=1,absolute=row.payload.deltaMm;
  while(cursor.payload.parentId!==null){m.spend();const id=cursor.payload.parentId;if(ancestors.has(id))fail('terrain parent cycle');cursor=byId.get(id);if(!cursor)fail('missing terrain parent');ancestors.add(id);if(++depth>ELEVATION_DEPTH)fail('terrain nesting depth');absolute+=cursor.payload.deltaMm;}
  height(absolute);ancestors.delete(row.id);info.set(row.id,{depth,absolute,ancestors,box:bounds(row,m)});
 }
 // Exact boundaries plus an interior witness prove strict containment for simple rings.
 // All ancestor pairs are checked; unrelated polygons may not touch or contain one another.
 for(let i=0;i<rows.length;i++)for(let j=i+1;j<rows.length;j++){
  m.spend();const a=rows[i],b=rows[j];const ai=info.get(a.id),bi=info.get(b.id);
  const parent=ai.ancestors.has(b.id)?b:bi.ancestors.has(a.id)?a:null;
  if(parent){const child=parent===a?b:a,pr=parent.geometry.polygons[0].outer,cr=child.geometry.polygons[0].outer;
   if(boundaryContact(pr,cr,m)||nwGeometryPointLocation(cr[0],parent.geometry.polygons,m)!=='inside')fail('child must be strictly contained','GEOMETRIC_CONFLICT');
  }else if(!separate(ai.box,bi.box)&&nwGeometryPolygonsContact(a.geometry.polygons,b.geometry.polygons,m))fail('unrelated bands must be disjoint','GEOMETRIC_CONFLICT');
 }
 rows.sort((a,b)=>{m.spend();return a.id<b.id?-1:a.id>b.id?1:0;});
 return Object.freeze({bands:Object.freeze(rows),surface(value,queryMeter=nwCreateStructureMeter()){
  const p=point(value,queryMeter);let deepest=null;
  for(const row of rows){
   queryMeter.spend();const i=info.get(row.id),b=i.box;
   if(p.x<b.left||p.x>b.right||p.y<b.bottom||p.y>b.top)continue;
   const loc=nwGeometryPointLocation(p,row.geometry.polygons,queryMeter);
   if(loc==='boundary'){const parent=row.payload.parentId;return Object.freeze({kind:'cliff',bandId:row.id,parentId:parent,parentHeightMm:parent===null?0:info.get(parent).absolute,bandHeightMm:i.absolute});}
   if(loc==='inside'&&(!deepest||i.depth>info.get(deepest.id).depth))deepest=row;
  }
  return Object.freeze({kind:'surface',bandId:deepest?.id??null,heightMm:deepest?info.get(deepest.id).absolute:0});
 }});
}
 return nwPrepareTerrainBands;
}
 return Object.freeze({nwCreateTerrainPreparation,nwTerrainRelativeMm,nwTerrainMetres});
})();
export const nwCreateTerrainPreparation=nwTerrainModel.nwCreateTerrainPreparation;
export const nwTerrainRelativeMm=nwTerrainModel.nwTerrainRelativeMm;
export const nwTerrainMetres=nwTerrainModel.nwTerrainMetres;
