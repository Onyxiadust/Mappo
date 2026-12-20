// Generation only. Never retrofit an opened map or expand a hand-drawn outline.
import {nwBridgeDecks} from './engine/world-water.js';
import {nwGeometrySegmentsNear,nwGeometryWorldPolygons,nwClassifyOccupiedArea,nwRoadCentreline,nwOrientation,nwValidateAreaShape} from './engine/world-geometry.js';
import {nwCreateStructureMeter,NW_LIMITS} from './engine/world-structure.js';
import {NwDiagnosticError} from './engine/world-diagnostic.js';

function outside(kind){
 throw new NwDiagnosticError('GEOMETRIC_CONFLICT','Generated '+kind+' crosses the world boundary.');
}
export function nwOnMap(p,v,r=0){
 return Math.abs(v.x)+r<=p.width/2&&Math.abs(v.y)+r<=p.height/2;
}
// Banks are offsets of a centerline. Cut the bank at the actual outlet,
// including diagonal crossings. Refuse degenerate or split rings.
export function nwBoundRiver(geometry,p,m){
 const polygon=geometry.polygons[0];
 let ring=polygon.outer;
 if(ring.every(v=>nwOnMap(p,v)))return geometry;
 for(const axis of ['x','y'])for(const sign of [-1,1]){
  const limit=(axis==='x'?p.width:p.height)/2,other=axis==='x'?'y':'x';
  let a=ring.at(-1),cuts=0;
  const next=[];
  for(const b of ring){
   const inside=sign*b[axis]<=limit;
   if((sign*a[axis]<=limit)!==inside){
    const edge=sign*limit,t=(edge-a[axis])/(b[axis]-a[axis]);
    if(t>0&&t<1)next.push({[axis]:edge,[other]:a[other]+t*(b[other]-a[other])||0});
    cuts++;
   }
   if(inside)next.push(b);
   a=b;
  }
  if(cuts>2||next.length<3||next.length>NW_LIMITS.vertices)outside('river');
  ring=next;
 }
 const clipped={...geometry,polygons:[{...polygon,outer:ring}]};
 nwValidateAreaShape({geometry:clipped},m);
 return clipped;
}

export function nwCheckWorldBox(world,p,start=0){
 const es=new Map(world.entities.map(e=>[e.id,e])),m=nwCreateStructureMeter();
 for(let i=start;i<world.entities.length;i++){
  const e=world.entities[i],g=e.geometry;
  if(g.kind==='area'||g.kind==='localArea'){
   for(const part of nwGeometryWorldPolygons(e,m))if(part.outer.some(v=>!nwOnMap(p,v)))outside(e.kind);
  }else if(e.kind==='road'||e.kind==='accessPath'){
   const points=e.kind==='road'?nwRoadCentreline(e,es):g.points;
   if(points.some(v=>!nwOnMap(p,v,e.payload.width/2)))outside(e.kind);
  }else if(e.kind==='bridgeSpan'){
   for(const deck of nwBridgeDecks(e,es,m))if(deck.points.some(v=>!nwOnMap(p,v,deck.width/2)))outside('bridge');
  }else if(e.kind==='junction'&&!nwOnMap(p,g.position))outside(e.kind);
 }
}

// A grid rounded outwards leaves breathing room and avoids tiny edges.
// The hull contains every input cell, including rotated building corners.
function envelope(points,p){
 for(let step=.5;step<=8192;step*=2){
  const vertices=[],m=nwCreateStructureMeter();
  for(const {x,y,r} of points){
   const l=Math.max(-p.width/2,Math.floor((x-r)/step)*step);
   const h=Math.min(p.width/2,Math.ceil((x+r)/step)*step);
   const b=Math.max(-p.height/2,Math.floor((y-r)/step)*step);
   const t=Math.min(p.height/2,Math.ceil((y+r)/step)*step);
   vertices.push({x:l,y:b},{x:h,y:t},{x:l,y:t},{x:h,y:b});
  }
  vertices.sort((a,b)=>a.x-b.x||a.y-b.y);
  function chain(rows){
   const side=[];
   for(const q of rows){
    if(side.at(-1)?.x===q.x&&side.at(-1).y===q.y)continue;
    while(side.length>1&&nwOrientation(side.at(-2),side.at(-1),q,m)<=0)side.pop();
    side.push(q);
   }
   side.pop();return side;
  }
  const outer=chain(vertices).concat(chain(vertices.reverse()));
  if(outer.length<=NW_LIMITS.vertices)return [{outer,holes:[]}];
 }
 outside('settlement');
}

export function nwFitWorldOutlines(world,p,city,only=null){
 const owners=new Map(),groups=new Map(),m=nwCreateStructureMeter();
 for(const r of world.relations)if(r.kind==='admin-owner')owners.set(r.sourceId,r.targetId);
 for(const e of world.entities)if(e.kind==='settlement')groups.set(e.id,{e,points:[],expand:false});
 const ids=[...groups.keys()].sort((a,b)=>Number(a.split(':').at(-1))-Number(b.split(':').at(-1)));
 const streets=new Map();
 for(const [center,roads] of city.streetGroups??[])for(const road of roads)streets.set(road,ids[center-1]);
 let i=0;
 for(const c of city.summary.towns?.cores??[])for(let j=0;j<c.streets;j++)streets.set(city.summary.towns.roads[i++],ids[c.center-1]);
 const es=new Map(world.entities.map(e=>[e.id,e]));
 for(const e of world.entities){
  const road=streets.has(e.id);
  if(!road&&e.kind!=='building'&&e.kind!=='parcel')continue;
  let id=road?streets.get(e.id):owners.get(e.id);
  while(owners.has(id)){m.spend();id=owners.get(id);}
  const group=groups.get(id);
  if(!group||only&&id!==only)continue;
  const land=group.e.geometry.polygons;
  if(road){
   const r=e.payload.width/2;
   const route=nwRoadCentreline(e,es);
   for(let k=1;k<route.length&&!group.expand;k++){
    for(const polygon of land)for(const ring of [polygon.outer,...polygon.holes]){
     if(ring.some((v,i)=>nwGeometrySegmentsNear(route[k-1],route[k],v,ring[(i+1)%ring.length],r,m)))group.expand=true;
    }
   }
   for(const v of route){
    group.points.push({...v,r:r+1});
    const square=[{outer:[{x:v.x-r,y:v.y-r},{x:v.x+r,y:v.y-r},{x:v.x+r,y:v.y+r},{x:v.x-r,y:v.y+r}],holes:[]}];
    if(!group.expand&&nwClassifyOccupiedArea(square,land,nwCreateStructureMeter())!=='contained')group.expand=true;
   }
  }else{
   const parts=nwGeometryWorldPolygons(e,m);
   if(!group.expand&&nwClassifyOccupiedArea(parts,land,nwCreateStructureMeter())!=='contained')group.expand=true;
   for(const part of parts)for(const v of part.outer)group.points.push({...v,r:1});
  }
 }
 let changed=false;
 for(const {e,points,expand} of groups.values())if(expand){
  for(const part of e.geometry.polygons)for(const v of part.outer)points.push({...v,r:0});
  const polygons=envelope(points,p);
  for(const other of groups.values())if(other.e!==e){
   const state=nwClassifyOccupiedArea(polygons,other.e.geometry.polygons,nwCreateStructureMeter());
   if(state==='contained'||state==='partial-overlap')
    throw new NwDiagnosticError('GEOMETRIC_CONFLICT','Settlement expansion would overlap another settlement.');
  }
  es.set(e.id,{...e,geometry:{...e.geometry,polygons}});
  groups.get(e.id).e=es.get(e.id);
  changed=true;
 }
 if(changed)world.entities=world.entities.map(e=>es.get(e.id));
 return changed;
}

export function nwCheckPaint(doc,p){
 for(const layer of [...(doc.scatter?.sources??[]),...(doc.palette?.paintLayers??[])]){
  for(const {shape} of layer.operations){
   if(shape.kind==='stroke'){
    if(shape.points.some(v=>!nwOnMap(p,v,shape.radius)))outside('stroke');
   }else if(shape.polygons.some(part=>part.outer.some(v=>!nwOnMap(p,v))))outside('land cover');
  }
 }
}

// Only operate on unpublished local streets. Preserve every referenced
// station and the existing regional junction. Unusable layouts still
// go through the normal alternate-anchor and smaller-layout retries.
export function nwTrimLocalStreets(streets,hub,relations,p){
 const byId=new Map([...streets.values()].map(e=>[e.id,e]));
 const roads=[...byId.values()].filter(e=>e.kind==='road');
 const keep=new Set(),remove=new Set(),caps=new Map(),cutNodes=new Set();
 const position=id=>id===hub?.id?hub.geometry.position:byId.get(id).geometry.position;
 for(const road of roads){
  const {startId,endId,width}=road.payload,r=width/2;
  const a=position(startId),b=position(endId);
  if(nwOnMap(p,a,r)&&nwOnMap(p,b,r)&&road.geometry.interior.every(v=>nwOnMap(p,v,r))){
   keep.add(startId);keep.add(endId);continue;
  }
  cutNodes.add(startId);cutNodes.add(endId);
  if(!relations.some(link=>link.targetId===road.id||link.sourceId===road.id)){
   remove.add(road.id);continue;
  }
  // A straight exit can end at the inset edge without relocating any
  // access station. A shared or curved exit needs another layout.
  if(!nwOnMap(p,a,r)||road.geometry.interior.length||endId===hub?.id||caps.has(endId))outside('street');
  let t=1;
  for(const k of ['x','y']){
   const edge=(k==='x'?p.width:p.height)/2-r-.001;
   if(Math.abs(b[k])>edge)t=Math.min(t,(Math.sign(b[k])*edge-a[k])/(b[k]-a[k]));
  }
  if(!(t>0&&t<1))outside('street');
  caps.set(endId,{x:a.x+t*(b.x-a.x)||0,y:a.y+t*(b.y-a.y)||0,z:b.z});
  keep.add(startId);
 }
 for(const [id,v] of caps){
  if(keep.has(id))outside('shared junction');
  byId.get(id).geometry.position=v;
 }
 for(const e of byId.values())if(e.kind==='junction'&&!keep.has(e.id)&&!caps.has(e.id)&&(cutNodes.has(e.id)||!nwOnMap(p,e.geometry.position)))remove.add(e.id);
 for(const [original,row] of streets)if(remove.has(row.id))streets.delete(original);
 return remove;
}
