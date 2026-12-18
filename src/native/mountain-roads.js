// RGEO-08. Search on the true rims of each occupied band's ancestors.
// Only native roads with shared junction IDs extend the reachable network.
import {nwTownAdmission} from './engine/town-generator.js';
import {nwRoadCentreline,nwSegmentRelation,nwGeometryWorldPolygons} from './engine/world-geometry.js';
import {nwCreateStructureMeter} from './engine/world-structure.js';
import {nwValidateRelationships} from './engine/world-relationships.js';
import {nwPlanningGround,nwPlanCapacity} from './planning-ground.js';
import {nwRoadDeck} from './kings-roads.js';

export function nwMountainRoads(project,settlers,grade,guards=[],climb=false,repair=false,regional=false,cache=null){
 const {world}=project,entities=new Map(world.entities.map(e=>[e.id,e]));
 const ground=cache?.ground??nwPlanningGround(world),width=2.4,r=width/2;
 const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
 const point=(x,y)=>({x:x||0,y:y||0,z:0});
 const districts=settlers.districts,upper=new Set(districts.map(d=>d.road));
 // Cheap conservative filter for candidate corridors. Every accepted
 // chain is separately checked by native exact geometry and relationships.
 function close(a,b,c,d,pad){
  const cross=(a,b,c)=>(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);
  if(cross(a,b,c)*cross(a,b,d)<=0&&cross(c,d,a)*cross(c,d,b)<=0)return true;
  function touch(p,u,v){
   const x=v.x-u.x,y=v.y-u.y;
   const t=Math.max(0,Math.min(1,((p.x-u.x)*x+(p.y-u.y)*y)/(x*x+y*y)));
   return (p.x-u.x-t*x)**2+(p.y-u.y-t*y)**2<=pad*pad;
  }
  return touch(a,c,d)||touch(b,c,d)||touch(c,a,b)||touch(d,a,b);
 }
 function surface(p){
  if(!cache)return ground.at({x:p.x,y:p.y});
  const key=p.x+','+p.y;
  if(!cache.support.has(key))cache.support.set(key,ground.at({x:p.x,y:p.y}));
  return cache.support.get(key);
 }
 const paths=[],network=new Map(),links=new Map(),segments=[],rims=[];
 const pos=id=>entities.get(id).geometry.position;
 function addPath(ps,radius,kind,band=null,ends=[]){
  for(let i=1;i<ps.length;i++){
   const a=ps[i-1],b=ps[i],pad=r+radius+.12;
   const edge={a,b,ax:a.x,ay:a.y,bx:b.x,by:b.y,kind,band,pad,first:i===1?ends[0]:null,last:i===ps.length-1?ends[1]:null,
    l:Math.min(a.x,b.x)-pad,h:Math.max(a.x,b.x)+pad,bottom:Math.min(a.y,b.y)-pad,top:Math.max(a.y,b.y)+pad};
   segments.push(edge);if(kind==='rim')rims.push(edge);
  }
 }
 const ends=e=>[e.payload.startId,e.payload.endId];
 function road(e){
  const [a,b]=ends(e);
  addPath(nwRoadCentreline(e,entities),e.payload.width/2,'road',null,[a,b]);
  if(e.payload.rights!=='public')return;
  for(const [u,v] of [[a,b],[b,a]]){
   if(!links.has(u))links.set(u,[]);
   links.get(u).push(v);
  }
 }
 for(const e of world.entities){
  if(e.kind==='road')road(e);
  if(e.kind==='accessPath')addPath(e.geometry.points,e.payload.width/2,'path');
  if(['waterBody','building','terrainBand','parcel'].includes(e.kind)){
   const kind=e.kind==='terrainBand'?'rim':e.kind==='waterBody'?'water':'lot';
   const polygons=e.kind==='building'?nwGeometryWorldPolygons(e,nwCreateStructureMeter()):e.geometry.polygons;
   for(const p of polygons)for(const ring of [p.outer,...p.holes])addPath([...ring,ring[0]],0,kind,e.id);
  }
 }
 for(const ring of guards)if(ring.length===2)addPath(ring,.5,'path');else addPath([...ring,ring[0]],0,'lot');
 const first=world.entities.find(e=>e.kind==='road'&&!upper.has(e.id)&&e.payload.rights==='public');
 function reach(id){
  const stack=[id];
  while(stack.length){
   const j=stack.pop();if(network.has(j))continue;
   network.set(j,{...pos(j),id:j});stack.push(...links.get(j)??[]);
  }
 }
 if(first)reach(first.payload.startId);
 // Look for low passes between positive sibling ridges. Their facing
 // edges share a parent shelf. Confirm the gap is dry and on that shelf.
 const saddles=[];
 const middle=e=>point((e.a.x+e.b.x)/2,(e.a.y+e.b.y)/2);
 const candidates=rims.filter(e=>entities.get(e.band).payload.deltaMm>0&&dist(e.a,e.b)>5);
 for(let i=0;i<candidates.length&&saddles.length<96;i+=2){
  const a=candidates[i],u=middle(a),parent=entities.get(a.band).payload.parentId;
  let best=null,gap=90;
  for(let j=i+1;j<candidates.length;j++){
   const b=candidates[j];
   if(b.band===a.band||b.l>u.x+gap||b.h<u.x-gap||b.bottom>u.y+gap||b.top<u.y-gap||entities.get(b.band).payload.parentId!==parent)continue;
   const v=middle(b),len=dist(u,v);
   if(len<10||len>=gap)continue;
   const facing=(e,x,y)=>((e.b.y-e.a.y)*(y.x-x.x)-(e.b.x-e.a.x)*(y.y-x.y))>.72*len*dist(e.a,e.b);
   if(facing(a,u,v)&&facing(b,v,u)){best=point((u.x+v.x)/2,(u.y+v.y)/2);gap=len}
  }
  if(!best||saddles.some(s=>dist(s,best)<20)||!districts.some(d=>dist(d.center,best)<330))continue;
  const support=surface(best);
  if(!support.wet&&support.kind==='surface'&&support.bandId===parent)saddles.push(best);
 }
 const initial=network.size;
 function search(d,pass){
  const m=nwCreateStructureMeter(),near=p=>dist(p,d.center),range=regional?650:repair?pass?550:440:pass?355:255;
  const targets=[...network.values()].sort((a,b)=>near(a)-near(b));
  // Keep earlier upper junctions eligible even behind a dense valley grid.
  if(climb){
   const forks=targets.filter(t=>t.id&&near(t)<range&&surface(t).heightMm>0).slice(0,18);
   targets.splice(0,targets.length,...new Set([...forks,...targets.slice(0,36)]));
  }else targets.length=Math.min(36,targets.length);
  const start=ends(entities.get(d.road)).map(id=>({...pos(id),id}));
  const lineage=new Set();
  for(let id=d.support;id;id=entities.get(id).payload.parentId)lineage.add(id);
  const obstacles=segments.filter(e=>e.l<d.center.x+range+200&&e.h>d.center.x-range-200&&e.bottom<d.center.y+range+200&&e.top>d.center.y-range-200);
  const cells=new Map(),cell=n=>Math.floor(n/34);
  for(const e of obstacles){
   for(let i=cell(e.l);i<=cell(e.h);i++)for(let j=cell(e.bottom);j<=cell(e.top);j++){
    const k=i*100000+j;if(!cells.has(k))cells.set(k,[]);cells.get(k).push(e);
   }
  }
  for(const e of obstacles)e.seen=0;
  let stamp=0;
  // A dry approach cannot enter a wet polygon without crossing its bank.
  // Junctions, ridge samples and portal feet have different object
  // shapes. Read their coordinates once per corridor, outside the
  // obstacle loop. Endpoint exemptions still depend on junction identity.
  function clear(a,b,rim=null,bridge=false){
   const ax=a.x,ay=a.y,bx=b.x,by=b.y,from=a.id,to=b.id;
   const l=Math.min(ax,bx),h=Math.max(ax,bx),lo=Math.min(ay,by),hi=Math.max(ay,by);
   // The bounding box of a diagonal road can cover many unrelated
   // rims. Reject edges lying wholly outside its padded strip. Keep
   // borderline pairs for the original segment and endpoint tests.
   const dx=bx-ax,dy=by-ay,len2=dx*dx+dy*dy;
   let wet=false;
   stamp++;
   for(let i=cell(l);i<=cell(h);i++)for(let j=cell(lo);j<=cell(hi);j++)for(const e of cells.get(i*100000+j)??[]){
    if(e.seen===stamp)continue;
    e.seen=stamp;
    if(e.l>h||e.h<l||e.bottom>hi||e.top<lo)continue;
    if(e===rim){
     if(nwSegmentRelation(a,b,e.a,e.b,m)!=='cross')return false;
     continue;
    }
    if(from&&(from===e.first||from===e.last)||to&&(to===e.first||to===e.last))continue;
    const u=dx*(e.ay-ay)-dy*(e.ax-ax),v=dx*(e.by-ay)-dy*(e.bx-ax);
    if(u*v>0&&Math.min(u*u,v*v)>len2*(e.pad+1e-7)**2)continue;
    if(close(a,b,e.a,e.b,e.pad)){
     if(bridge&&e.kind==='water')wet=true;
     else return false;
    }
   }
   if(wet){
    if(guards.length)return {deck:true};
    const deck=nwRoadDeck(a,b,width,ground.water,nwCreateStructureMeter());
    return deck?{deck}:false;
   }
   return {};
  }
  const nodes=saddles.filter(s=>near(s)<range),portals=new Map();
  // Additional dry approaches outside the town let a road traverse
  // long valley floors without cutting through the closest houses.
  for(const t of targets.slice(0,6))for(const offset of [-55,0,55]){
   const x=t.x-d.center.x,y=t.y-d.center.y,l=Math.hypot(x,y);
   if(l>85)nodes.push(point(t.x-.32*x-offset*y/l,t.y-.32*y+offset*x/l));
  }
  const contour=rims.filter(e=>lineage.has(e.band)&&e.l<d.center.x+range&&e.h>d.center.x-range&&e.bottom<d.center.y+range&&e.top>d.center.y-range)
   .sort((a,b)=>near(a.a)-near(b.a));
  // In a deep range the nearest rim alone can use the entire node
  // budget. Give each ancestor its own share of ramp approaches.
  const quota=Math.floor(920/lineage.size),used=new Map(),shelf=new Map();
  for(const edge of contour){
   if(!regional&&nodes.length>=480)break;
   const {a,b,band}=edge,len=dist(a,b);
   if(len<3)continue;
   const ux=(b.x-a.x)/len,uy=(b.y-a.y)/len;
   const rise=Math.abs(entities.get(band).payload.deltaMm)/1000;
   const steps=Math.min(12,Math.ceil(len/(pass?12:20)));
   for(let i=0;i<steps;i++){
    if(regional&&(used.get(band)??0)>=quota)break;
    const offset=len*(i+(repair?pass?.72:.26:pass?.38:.5))/steps;
    const p=(x,y)=>point(a.x+ux*(x+offset)-uy*y,a.y+uy*(x+offset)+ux*y);
    if(near(p(0,0))>range)continue;
    const gap=regional?pass?2.15:3.2:repair?pass?2.25:3.85:pass?(climb?2.6:3.4):5;
    const u=p(0,gap),v=p(0,-gap);
    if(!clear(u,v,edge))continue;
    // Native outer rings run counterclockwise. Follow both sides of the contour.
    const lower=entities.get(band).payload.parentId;
    if(regional){
     shelf.set(u,band);shelf.set(v,lower);
     used.set(band,(used.get(band)??0)+2);
    }
    nodes.push(u,v);
    const run=Math.max(6,(rise*100/grade-2*gap)/2+.4);
    // Shift the turn along a tight shelf while preserving the required run.
    for(const shift of regional?[0]:climb&&pass?[0,run*.62,-run*.62]:[0])for(const sign of [-1,1]){
     const top=p(sign*(run+shift),gap+1.6);
     if(!clear(top,u))continue;
     for(const turn of [-1,1]){
      const foot=p(turn*sign*(run-shift),-gap-1.6);
      if(!clear(v,foot))continue;
      const length=dist(top,u)+dist(u,v)+dist(v,foot);
      const entry={...top};
      if(regional){
       shelf.set(entry,band);shelf.set(foot,lower);
       used.set(band,used.get(band)+2);
      }
      nodes.push(entry,foot);
      portals.set(entry,{to:foot,bends:[u,v],rise,length,switchback:turn===1});
     }
    }
   }
  }
  // A bounded shortest path search. Edges along a shelf can join a
  // landing on either side. Only downward ramp arcs are traversable.
  const costs=new Map(),previous=new Map(),open=new Set(),done=new Set();
  function offer(a,b,c,edge){
   if(done.has(b)||c>1000||c>=(costs.get(b)??Infinity))return;
   // Avoid crossing the route we are constructing, including either
   // leg of a hairpin. Exempt only the immediately shared vertex.
   const next=[a,...edge.bends??[],b];
   for(let it=a;previous.has(it);){
    const back=previous.get(it),line=[back.a,...back.bends??[],it];
    for(let i=1;i<next.length;i++)for(let j=1;j<line.length;j++){
     if(i===1&&line[j]===a){
      const q=line[j-1],p=next[i];
      if((p.x-a.x)*(q.x-a.x)+(p.y-a.y)*(q.y-a.y)>.89*dist(a,p)*dist(a,q))return;
     }else if(close(next[i-1],next[i],line[j-1],line[j],width))return;
    }
    it=back.a;
   }
   costs.set(b,c);previous.set(b,{a,b,...edge});open.add(b);
  }
  for(const a of start){costs.set(a,0);open.add(a)}
  if(regional)for(const p of start)shelf.set(p,d.support);
  const goals=new Set(targets);
  // Build the nearby list lazily in the original tie order. The cell
  // covers every possible source in it. Targets have a longer reach.
  const radius=repair?130:pass?85:65,nearby=new Map(),passes=new Set(saddles);
  function local(a){
   if(!cache)return options;
   const i=cell(a.x),j=cell(a.y),key=i*100000+j;
   if(!nearby.has(key)){
    const x=i*34,y=j*34;
    nearby.set(key,options.filter(b=>b.id||b.x>=x-radius-1&&b.x<=x+35+radius&&b.y>=y-radius-1&&b.y<=y+35+radius));
   }
   return nearby.get(key);
  }
  // Multiple switchbacks share the same takeoff or landing. Keep
  // distinct graph nodes and route costs, but test each directed dry
  // corridor only once within this immutable obstacle survey. Junctions
  // and bridges are never interchangeable with unbound survey points.
  const positions=new Map(),groups=new Map();
  for(const n of nodes){
   const key=n.x+','+n.y;
   if(!positions.has(key))positions.set(key,{index:positions.size});
   groups.set(n,positions.get(key));
  }
  const options=[...targets,...nodes].map(b=>({b,x:b.x,y:b.y,id:b.id,group:groups.get(b),penalty:passes.has(b)?0:5}));
  while(open.size&&done.size<(regional?960:360)){
   let a,best=Infinity;
   for(const n of open)if(costs.get(n)<best){a=n;best=costs.get(n)}
   open.delete(a);done.add(a);
   if(goals.has(a)){
    const chain=[];
    while(previous.has(a)){const e=previous.get(a);chain.unshift(e);a=e.a}
    // Only the last approach to an existing junction can bridge.
    // Measure the exact deck only for shortlisted terminal edges.
    const last=chain.at(-1);
    if(last.deck===true){
     last.deck=nwRoadDeck(last.a,last.b,width,ground.water,nwCreateStructureMeter());
     if(!last.deck)continue;
    }
    return chain;
   }
   const portal=portals.get(a);
   if(portal)offer(a,portal.to,best+portal.length+10,portal);
   const layer=regional?shelf.get(a):null;
   const source=groups.get(a);
   // A signed length records clear (+) or blocked (-). Zero is
   // untested. Eligible spans are at least three metres long.
   const tests=source?(source.tests??=new Float64Array(positions.size)):new Float64Array(positions.size);
   const ax=a.x,ay=a.y;
   for(const option of local(a)){
    const {b,id,group,penalty}=option;
    const dx=option.x-ax,dy=option.y-ay;
    if(!id&&(Math.abs(dx)>radius+1||Math.abs(dy)>radius+1))continue;
    if(done.has(b))continue;
    if(regional&&layer!==undefined&&shelf.has(b)&&layer!==shelf.get(b))continue;
    const previousCost=costs.get(b)??Infinity;
    if(best>=previousCost)continue;
    const test=group?tests[group.index]:0;
    if(test<0)continue;
    const length=test||Math.hypot(dx,dy),cost=best+length+penalty;
    if(length<3||length>(id?repair?500:pass?310:200:radius)||cost>=previousCost)continue;
    const edge=test?{}:clear(a,b,null,!!id);
    if(group&&!test)tests[group.index]=edge?length:-length;
    if(edge)offer(a,b,cost+(edge.deck?32:0),{length,...edge});
   }
  }
 }
 function commit(d,chain){
  const ns=world.allocation.namespaces[0],added=[],legs=[];
  function add(kind,geometry,payload){
   const id='e:'+ns.namespace+':'+(ns.highWater+added.length+1);
   added.push({id,kind,geometry,payload,origin:'generated'});return id;
  }
  let startId=chain[0].a.id;
  // Provide a real branch point on long dry contour traverses. Never
  // subdivide a grade or a carrier with a measured deck interval.
  const links=climb?chain.flatMap(e=>{
   if(e.rise||e.deck||e.length<32)return [e];
   const mid=point((e.a.x+e.b.x)/2,(e.a.y+e.b.y)/2);
   if(surface(mid).heightMm<=0)return [e];
   return [{a:e.a,b:mid,length:e.length/2},{a:mid,b:e.b,length:e.length/2}];
  }):chain;
  for(const e of links){
   const endId=e.b.id??add('junction',{kind:'point',position:point(e.b.x,e.b.y)},{});
   const id=add('road',{kind:'path',interior:e.bends??[]},{startId,endId,class:e.rise?'ramp':'ordinary',rights:'public',width});
   if(e.deck)add('bridgeSpan',{kind:'carrierIntervals',intervals:[{carrierId:id,...e.deck}]},{name:'Mountain crossing',deckWidth:width});
   legs.push({id,pass:saddles.includes(e.b),length:e.length,grade:e.rise?100*e.rise/e.length:0,switchback:!!e.switchback,bridge:!!e.deck});
   startId=endId;
  }
  if(nwPlanCapacity(world).freeEntities<added.length)return false;
  const trial={...world,entities:world.entities.concat(added),allocation:{...world.allocation,namespaces:[{...ns,highWater:ns.highWater+added.length}]}};
  const meter=nwCreateStructureMeter();
  const validate=()=>nwValidateRelationships({...project,world:trial},meter,{strictConnectivity:true});
  // Use the same indexed full checks as the regional archive. A fresh
  // scope per proposed route prevents any stale geometry reuse.
  if(cache?.regionalWorld)nwTownAdmission(meter,validate);else validate();
  world.entities=trial.entities;ns.highWater+=added.length;
  for(const e of added)entities.set(e.id,e);
  for(const e of added)if(e.kind==='road')road(e);
  reach(chain[0].a.id);
  paths.push({street:d.road,legs});return true;
 }
 let attempts=0;
 for(const pass of [0,1])for(const d of [...districts].sort((a,b)=>a.height-b.height)){
  if(!initial||network.has(entities.get(d.road).payload.startId)||attempts>=32)continue;
  attempts++;
  try{
   const path=search(d,pass);
   if(path)commit(d,path);
  }catch(e){
   if(!e.diagnostic)throw e;
  }
 }
 const legs=paths.flatMap(p=>p.legs);
 for(const d of districts)d.connected=network.has(entities.get(d.road).payload.startId);
 return {paths,attempts,connected:districts.filter(d=>d.connected).length,homes:districts.reduce((n,d)=>n+(d.connected?d.homes:0),0),
  passes:legs.filter(e=>e.pass).length,ramps:legs.filter(e=>e.grade).length,grade:Math.max(0,...legs.map(e=>e.grade)),
  switchbacks:legs.filter(e=>e.switchback).length,bridges:legs.filter(e=>e.bridge).length};
}
