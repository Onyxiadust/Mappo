// Generation only. Never retrofit an opened map or expand a hand-drawn outline.
import {nwBridgeDecks} from './engine/world-water.js';
import {nwGeometryPointLocation,nwGeometrySegmentsNear,nwGeometryWorldPolygons,nwClassifyOccupiedArea,nwRoadCentreline,nwOrientation,nwValidateAreaShape} from './engine/world-geometry.js';
import {nwCreateStructureMeter,NW_LIMITS} from './engine/world-structure.js';
import {NwDiagnosticError,nwIsCandidateRefusal} from './engine/world-diagnostic.js';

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
   const h=Math.min(p.width/2,Math.ceil((x+r)/step)*step)||0;
   const b=Math.max(-p.height/2,Math.floor((y-r)/step)*step);
   const t=Math.min(p.height/2,Math.ceil((y+r)/step)*step)||0;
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

// Keep handles sparse. Replace a short hull edge with the intersection
// of its neighboring support lines, minimizing the added area each time.
const nwOutlineLimit=16;
const nwOutlineCross=(a,b,c)=>(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);
const nwOutlineArea=ring=>ring.reduce((s,a,i)=>s+nwOutlineCross(ring[0],a,ring[(i+1)%ring.length]),0)/2;
function nwSimplifyOutline(ring,p,target){
 while(ring.length>target){
  let best=Infinity,chosen;
  const n=ring.length;
  for(let i=0;i<n;i++){
   const a=ring[(i+n-1)%n],b=ring[i],c=ring[(i+1)%n],d=ring[(i+2)%n];
   const u=nwOutlineCross(c,d,a),v=nwOutlineCross(c,d,b);
   if(u<=v||v<0)continue;
   const t=v/(u-v),q={x:b.x+t*(b.x-a.x)||0,y:b.y+t*(b.y-a.y)||0};
   const cost=nwOutlineCross(b,q,c);
   if(cost>=0&&cost<best&&nwOnMap(p,q)){
    best=cost;chosen=[q,...ring.slice(i+2),...ring.slice(i===n-1?1:0,i)];
   }
  }
  if(!chosen)break;
  ring=chosen;
 }
 return ring;
}

// Cut only broad unoccupied wedges. In edge coordinates the proposed
// V is linear on each half. Check both endpoints of each protected
// segment and its crossing of the middle, where the slope changes.
function nwOutlineBend(a,b,segments){
 const length=Math.hypot(b.x-a.x,b.y-a.y);
 if(length<36)return;
 const u=(b.x-a.x)/length,v=(b.y-a.y)/length,h=length/2;
 let depth=h*.88;
 for(const [s,t,r] of segments){
  const x=(s.x-a.x)*u+(s.y-a.y)*v-h,y=(s.y-a.y)*u-(s.x-a.x)*v;
  const X=(t.x-a.x)*u+(t.y-a.y)*v-h,Y=(t.y-a.y)*u-(t.x-a.x)*v;
  // The slope is below one, so sqrt(2) covers the normal clearance.
  const gap=(r+2)*Math.SQRT2;
  if(Math.abs(x)<h)depth=Math.min(depth,(y-gap)/(1-Math.abs(x)/h));
  if(Math.abs(X)<h)depth=Math.min(depth,(Y-gap)/(1-Math.abs(X)/h));
  if(x*X<0)depth=Math.min(depth,y+(Y-y)*x/(x-X)-gap);
  if(depth<10)return;
 }
 return {a,point:{x:(a.x+b.x)/2-v*depth||0,y:(a.y+b.y)/2+u*depth||0},saved:h*depth};
}
// At a clipped world edge a street can be exactly tangent to the frame.
// Both endpoints must still clear the edge by the full half-width.
function nwOutlineClear(a,b,c,d,r,p,m){
 if(c.x===d.x&&Math.abs(c.x)===p.width/2&&Math.max(Math.abs(a.x),Math.abs(b.x))+r<=p.width/2)return true;
 if(c.y===d.y&&Math.abs(c.y)===p.height/2&&Math.max(Math.abs(a.y),Math.abs(b.y))+r<=p.height/2)return true;
 return !nwGeometrySegmentsNear(a,b,c,d,r,m);
}
function nwSculptSettlement(group,p,groups){
 const {points,segments,e}=group;
 const old=e.geometry.polygons[0].outer;
 for(const pad of [3,1,0]){
  const hull=envelope(points.map(v=>({...v,r:v.r+pad})),p)[0].outer;
  let outer=nwSimplifyOutline(hull,p,pad===3?10:nwOutlineLimit);
  if(outer.length>nwOutlineLimit)continue;
  const valid=ring=>{
   const polygons=[{outer:ring,holes:[]}],m=nwCreateStructureMeter();
   try{nwValidateAreaShape({geometry:{kind:'area',polygons}},m);}
   catch(error){if(nwIsCandidateRefusal(error))return false;throw error;}
   for(const other of groups.values())if(other!==group){
    const state=nwClassifyOccupiedArea(polygons,other.e.geometry.polygons,m);
    if(state!=='disjoint'&&state!=='boundary-contact')return false;
   }
   return true;
  };
  if(!valid(outer))continue;
  const cuts=outer.map((a,i)=>nwOutlineBend(a,outer[(i+1)%outer.length],segments)).filter(Boolean).sort((a,b)=>b.saved-a.saved);
  for(const {a,point} of cuts.slice(0,4)){
   if(outer.length>=nwOutlineLimit)break;
   const trial=outer.slice();
   trial.splice(outer.indexOf(a)+1,0,point);
   if(valid(trial))outer=trial;
  }
  if((pad||old.length<=nwOutlineLimit)&&nwOutlineArea(outer)>=nwOutlineArea(old))continue;
  const polygons=[{outer,holes:[]}],m=nwCreateStructureMeter();
  if(group.parts.some(parts=>nwClassifyOccupiedArea(parts,polygons,m)!=='contained'))continue;
  if(group.lines.some(({route,r})=>nwGeometryPointLocation(route[0],polygons,m)!=='inside'||
   route.slice(1).some((b,j)=>outer.some((a,i)=>!nwOutlineClear(route[j],b,a,outer[(i+1)%outer.length],r,p,m)))))continue;
  return polygons;
 }
}

export function nwFitWorldOutlines(world,p,city,only=null,finish=false){
 const owners=new Map(),groups=new Map(),m=nwCreateStructureMeter();
 for(const r of world.relations)if(r.kind==='admin-owner')owners.set(r.sourceId,r.targetId);
 for(const e of world.entities)if(e.kind==='settlement')groups.set(e.id,{e,points:[],expand:false,segments:[],parts:[],lines:[]});
 const ids=[...groups.keys()].sort((a,b)=>Number(a.split(':').at(-1))-Number(b.split(':').at(-1)));
 const streets=new Map(finish?city.shelfStreets:undefined);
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
   if(finish){
    group.lines.push({route,r});
    for(let k=1;k<route.length;k++)group.segments.push([route[k-1],route[k],r]);
   }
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
   if(finish){
    group.parts.push(parts);
    for(const {outer} of parts)outer.forEach((v,i)=>group.segments.push([v,outer[(i+1)%outer.length],0]));
   }
   if(!group.expand&&nwClassifyOccupiedArea(parts,land,nwCreateStructureMeter())!=='contained')group.expand=true;
   for(const part of parts)for(const v of part.outer)group.points.push({...v,r:1});
  }
 }
 let changed=false;
 for(const {e,points,expand} of groups.values())if(expand){
  const original=e.geometry.polygons.flatMap(part=>part.outer.map(v=>({...v,r:0})));
  let polygons=envelope(points.concat(original),p);
  function overlapsNeighbor(){
   for(const other of groups.values())if(other.e!==e){
    const state=nwClassifyOccupiedArea(polygons,other.e.geometry.polygons,nwCreateStructureMeter());
    if(state==='contained'||state==='partial-overlap')return true;
   }
   return false;
  }
  if(overlapsNeighbor()){
   // In the final fit the full road and property footprint is known.
   // Keep 5 cm of the 1 m margin and drop unused reserve land on a tight fit.
   if(finish){
    const center=city.summary.regionPlan.centers.find(c=>ids[c.id-1]===e.id);
    polygons=envelope([...points.map(v=>({...v,r:v.r-.95})),{x:center.x,y:center.y,r:1}],p);
   }
   if(!finish||overlapsNeighbor())throw new NwDiagnosticError('GEOMETRIC_CONFLICT','Settlement expansion would overlap another settlement.');
  }
  es.set(e.id,{...e,geometry:{...e.geometry,polygons}});
  groups.get(e.id).e=es.get(e.id);
  changed=true;
 }
 if(finish)for(const c of city.summary.regionPlan.centers){
  const group=groups.get(ids[c.id-1]);
  if(!group?.parts.length)continue;
  const center={x:c.x,y:c.y};
  group.points.push({...center,r:5});
  group.segments.push([center,center,3]);
  group.lines.push({route:[center],r:0});
  const polygons=nwSculptSettlement(group,p,groups);
  if(!polygons){
   if(group.e.geometry.polygons[0].outer.length>nwOutlineLimit)
    throw new NwDiagnosticError('GEOMETRIC_CONFLICT','No safe settlement outline fits the vertex limit.');
   continue;
  }
  group.e={...group.e,geometry:{...group.e.geometry,polygons}};
  es.set(group.e.id,group.e);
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
 // Clipping an exit can strand an otherwise valid spur. Never retain a
 // detached component or discard a route needed by an occupied property.
 if(remove.size&&hub){
  const neighbors=new Map();
  for(const {id,payload:{startId:a,endId:b}} of roads)if(!remove.has(id)){
   if(!neighbors.has(a))neighbors.set(a,[]);
   if(!neighbors.has(b))neighbors.set(b,[]);
   neighbors.get(a).push(b);neighbors.get(b).push(a);
  }
  const connected=new Set([hub.id]);
  for(const id of connected)for(const next of neighbors.get(id)??[])connected.add(next);
  for(const road of roads)if(!remove.has(road.id)&&!connected.has(road.payload.startId)){
   if(relations.some(link=>link.targetId===road.id||link.sourceId===road.id))outside('street');
   remove.add(road.id);remove.add(road.payload.startId);remove.add(road.payload.endId);
  }
 }
 for(const [id,v] of caps){
  if(keep.has(id))outside('shared junction');
  byId.get(id).geometry.position=v;
 }
 for(const e of byId.values())if(e.kind==='junction'&&!keep.has(e.id)&&!caps.has(e.id)&&(cutNodes.has(e.id)||!nwOnMap(p,e.geometry.position)))remove.add(e.id);
 if(relations.some(link=>remove.has(link.sourceId)||remove.has(link.targetId)))outside("referenced street");
 for(const [original,row] of streets)if(remove.has(row.id))streets.delete(original);
 return remove;
}
