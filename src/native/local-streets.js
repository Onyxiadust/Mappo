import {nwGrowEdges,nwServedStreets} from './settlement-expansion.js';
// Reformation VII. Settlement outlines follow the clear survey cells.
// Keep the full local road inside that surface. Never split a highway or
// borrow a bridge landing without checking its actual corridor.
import {nwDiversityWord} from './engine/town-generator.js';
import {nwGeometrySegmentsNear,nwGeometryPointLocation,nwRoadCentreline,nwValidateRoadCorridorContact} from './engine/world-geometry.js';
import {nwCreateStructureMeter,NW_LIMITS} from './engine/world-structure.js';
import {nwDiagnosticCodeIs,nwIsCandidateRefusal} from './engine/world-diagnostic.js';
import {nwStartGeneration} from './generation-foundation.js';

function nwBlockDistance(a,b){
 const x=a.x-b.x,y=a.y-b.y;
 return Math.sqrt(x*x+y*y);
}

// Clip a service area to all closer hubs. The center and every additional
// hub are reachable junctions, so every district contains a street.
function nwWardOutline(ring,hub,hubs){
 for(const other of hubs){
  if(other===hub)continue;
  const side=p=>(other.x-hub.x)*(p.x-(other.x+hub.x)/2)+(other.y-hub.y)*(p.y-(other.y+hub.y)/2);
  const next=[];let crossings=0;
  for(const [i,a] of ring.entries()){
   const b=ring[(i+1)%ring.length],u=side(a),v=side(b);
   if(u<=0)next.push(a);
   if((u<=0)!==(v<=0))crossings++;
   if(u*v<0)next.push({x:(a.x+(b.x-a.x)*(u/(u-v)))||0,y:(a.y+(b.y-a.y)*(u/(u-v)))||0});
  }
  // More than two crossings may disconnect a concave district.
  if(crossings>2)return null;
  ring=next;
 }
 return ring.some((a,i)=>nwBlockDistance(a,ring[(i+1)%ring.length])<=.012)?null:ring;
}

export function nwNeighborhood(c,ns,nearby,baseNodes,entities,seed,scale,compact,refill){
 const draw=(key,part)=>nwDiversityWord(seed,'districts',c.id+':'+key,part)/4294967296;
 const half=c.width/2,space=c.reach,shape=[{outer:c.outer,holes:[]}];
 const inside=a=>nwGeometryPointLocation(a,shape,nwCreateStructureMeter())==='inside';

 const center={x:c.x,y:c.y,id:baseNodes.get(c.x+','+c.y)};
 const gates=[];
 for(const r of nearby){
  if(r.road.payload.startId===center.id)gates.push(r.points[1]);
  if(r.road.payload.endId===center.id)gates.push(r.points.at(-2));
 }
 // Follow the principal approach. With no approach, choose a seeded
 // compass direction. A smaller pitch gives central districts more streets.
 const axis=c.follow&&c.axis;
 const v=gates[0]??(axis?{x:c.x+Math.cos(axis.angle),y:c.y+Math.sin(axis.angle)}:
  {x:c.x+draw('free','x')-.5,y:c.y+draw('free','y')-.5});
 const len=nwBlockDistance(v,c)||1,ux=(v.x-c.x)/len,uy=(v.y-c.y)/len;
 const spacing=c.hub===undefined?(c.role==='Regional center'?34:c.height?43:39):
  c.role==='Capital'?30:c.hub||c.town?34:c.satellite?38:c.height?43:41;
 // A density edit surveys the available infill once. The slider chooses
 // connected branches from that survey, never a second, rescaled grid.
 // An explicit reroll has no previous street prefix to extend.
 // Use the same clearance survey for non-default intensity there too.
 const reroll=refill?.settings&&refill.settings.roads!==50;
 const grow=refill?.grow||reroll;
 const pitch=grow?scale*Math.min(spacing*.60,Math.max(10,half*.54)):Math.min(half*.78,scale*spacing);
 const extent=refill?.expansion?0:Math.ceil(1.42*space/pitch);
 const nodes=[center],pairs=[],chosen=[],seen=new Set([center]);
 // When protected streets already occupy the hub, also grow branches
 // from their connected junctions. Never replace an existing junction.
 if(refill)for(const entry of refill.anchors){
  if(entry.id===center.id)continue;
  nodes.push(entry);seen.add(entry);
 }
 const round=x=>Math.round(x*1000)/1000||0;
 for(let j=-extent;j<=extent;j++)for(let i=-extent;i<=extent;i++){
  if(!i&&!j)continue;
  const key=i+':'+j;
  const x=pitch*(i+(draw(key,'x')-.5)*.43),y=pitch*(j+(draw(key,'y')-.5)*.43);
  // Wind outer lanes around the old center. Ports and satellite
  // villages stretch along the approach, leaving shorter side streets.
  const radius=Math.hypot(x,y)/half;
  const bend=c.identity?Math.min(1,radius)*(.26+draw('core','bend')*.32):0;
  const stretch=c.identity&&(c.satellite||c.identity==='Fishing village')?1.24:1;
  const u=(x*Math.cos(bend)-y*Math.sin(bend))*stretch;
  const w=(y*Math.cos(bend)+x*Math.sin(bend))/stretch;
  const a={x:round(c.x+u*ux-w*uy),y:round(c.y+u*uy+w*ux)};
  if(Math.max(Math.abs(a.x-c.x),Math.abs(a.y-c.y))<=space&&inside(a))nodes.push(a);
 }
 // Fallback rays fill small or obstructed settlements where a complete
 // block cannot fit. Clip their length to the inside of the reserve.
 const width=refill?.expansion?2.5:compact&&half<=6?1.5:Math.min(3.6,half*.46);
 const lookup=new Map();
 if(refill)for(const a of seen)if(a.id)lookup.set(a.id,entities.get(a.id));
 for(const {road} of nearby)for(const k of [road.payload.startId,road.payload.endId])lookup.set(k,entities.get(k));
 // Query nearby streets only. The margin accounts for both swept widths.
 const blocks=new Map();
 function visit(a,b,fn){
  const cell=t=>Math.floor(t/pitch);
  for(let x=cell(Math.min(a.x,b.x)-width);x<=cell(Math.max(a.x,b.x)+width);x++)
   for(let y=cell(Math.min(a.y,b.y)-width);y<=cell(Math.max(a.y,b.y)+width);y++)fn(x+','+y);
 }
 let next=ns.highWater;
 const provisional=()=> 'e:'+ns.namespace+':'+(++next);
 function node(a){
  if(a.id)return a.id;
  a.id=provisional();
  lookup.set(a.id,{kind:'junction',id:a.id,geometry:{kind:'point',position:{x:a.x,y:a.y,z:0}}});
  return a.id;
 }
 function join(a,b,ramp=false){
  const length=nwBlockDistance(a,b);
  if(refill&&(length<4||a.id&&b.id&&entities.has(a.id)&&entities.has(b.id)))return false;
  const clearance=nwCreateStructureMeter();
  if(c.outer.some((q,i)=>nwGeometrySegmentsNear(a,b,q,c.outer[(i+1)%c.outer.length],width/2,clearance)))return false;
  if(refill?.blocked(a,b,width))return false;
  const road={id:provisional(),kind:'road',geometry:{kind:'path',interior:[]},
   payload:{startId:node(a),endId:node(b),width,class:ramp?'ramp':'ordinary',rights:'public'}};
  const m=nwCreateStructureMeter();
  const candidates=new Set(nearby);
  visit(a,b,key=>{for(const row of blocks.get(key)??[])candidates.add(row);});
  for(const row of candidates){
   for(const [u,w] of [[a,b],[b,a]]){
    const q=row.road.payload.startId===u.id?row.points[1]:row.road.payload.endId===u.id?row.points.at(-2):null;
    if(q&&(w.x-u.x)*(q.x-u.x)+(w.y-u.y)*(q.y-u.y)>.65*length*nwBlockDistance(u,q))return false;
   }
   try{nwValidateRoadCorridorContact(road,row.road,lookup,m);}
   catch(e){if(!nwDiagnosticCodeIs(e,'GEOMETRIC_CONFLICT'))throw e;return false;}
  }
  const row={road,points:[a,b]};
  visit(a,b,key=>{if(!blocks.has(key))blocks.set(key,[]);blocks.get(key).push(row);});
  chosen.push({a,b,width,length,...(ramp?{ramp:true}:{})});
  seen.add(a);seen.add(b);return true;
 }
 if(refill?.expansion){
  nwGrowEdges(refill,nearby,join,width,inside,refill.vary?draw:null);
  return {chosen:nwServedStreets(chosen),wards:[]};
 }
 // On a one-cell core use one lane along the longest clear axis.
 // Extra parallel branches would consume the only strip for homes.
 if(compact&&!grow){
  const [a,,b]=c.outer;
  const ends=[{x:b.x,y:c.y},{x:a.x,y:c.y},{x:c.x,y:b.y},{x:c.x,y:a.y}];
  ends.sort((a,b)=>nwBlockDistance(c,b)-nwBlockDistance(c,a));
  for(const q of ends){
   const d=nwBlockDistance(c,q),f=1-(width/2+.05)/d;
   if(d*f<4.1)continue;
   if(join(center,{x:round(c.x+(q.x-c.x)*f),y:round(c.y+(q.y-c.y)*f)}))break;
  }
  if(chosen.length||center.id)return {chosen,wards:[c.outer]};
 }
 // In an isolated reserve too narrow for two rows of lots between
 // parallel streets, a diagonal grid can consume all viable frontage.
 // Run a single seeded axis through the center instead.
 if(!grow&&!nearby.length&&half<2*(width/2+.65+6)&&half>width/2+.65+6){
  const horizontal=draw('free','axis')<.5;
  for(const side of [-1,1]){
   for(let length=half-width/2-.1;length>width/2;length*=.9){
    const d=side*length;
    if(join(center,{x:round(c.x+(horizontal?d:0)),y:round(c.y+(horizontal?0:d))}))break;
   }
  }
  if(chosen.length)return {chosen,wards:[c.outer]};
 }
 // Near neighbors only. Sort the edges once, then grow a connected
 // tree outward. Add useful alternate routes after reachability.
 const buckets=new Map(),span=1.65*pitch;
 for(const a of nodes){
  const x=Math.floor(a.x/span),y=Math.floor(a.y/span);
  for(let i=x-1;i<=x+1;i++)for(let j=y-1;j<=y+1;j++)for(const b of buckets.get(i+','+j)??[]){
   const d=nwBlockDistance(a,b);
   if(d<=span)pairs.push({a,b,d});
  }
  const key=x+','+y;
  if(!buckets.has(key))buckets.set(key,[]);
  buckets.get(key).push(a);
 }
 pairs.sort((a,b)=>a.d-b.d);
 let changed=true;
 while(changed){
  changed=false;
  for(const e of pairs)if(!e.tried&&seen.has(e.a)!==seen.has(e.b)){
   e.tried=true;
   if(join(e.a,e.b))changed=true;
  }
 }
 for(const [index,e] of pairs.entries())if(!e.tried&&seen.has(e.a)&&seen.has(e.b)&&e.d<pitch*1.23&&draw(index,'loop')<.65)join(e.a,e.b);
 // Narrow pockets can have no grid node on the open side of a
 // junction. Probe each clear direction, leaving room for frontage.
 if(grow&&half<2*pitch){
  for(const a of [...seen])if(entities.has(a.id)){
   for(let i=0;i<8;i++){
    const angle=Math.atan2(uy,ux)+i*Math.PI/4;
    for(let d=Math.min(pitch*1.2,space);d>=Math.max(6,width*2);d*=.8){
     const b={x:round(a.x+d*Math.cos(angle)),y:round(a.y+d*Math.sin(angle))};
     if(inside(b)&&join(a,b))break;
    }
   }
  }
 }
 if(!chosen.length&&!grow){
  // Try the longest clear reach first, shortening to clear the rim.
  const directions=[...c.outer].sort((a,b)=>nwBlockDistance(c,b)-nwBlockDistance(c,a));
  rays:for(const q of directions){
   for(let f=.9;f*nwBlockDistance(q,c)>width/2;f*=.8){
    const b={x:round(c.x+(q.x-c.x)*f),y:round(c.y+(q.y-c.y)*f)};
    if(join(center,b))break rays;
   }
  }
 }
 if(reroll&&chosen.length){
  // Retain the first feeder on a fresh layout for frontage.
  const count=Math.max(1,Math.round(chosen.length*refill.settings.roads/100));
  chosen.length=count;
 }
 if(refill)return {chosen,wards:[]};
 const hubs=[center];
 const gap=scale*(c.role==='Capital'?70:c.role==='Regional center'||c.hub?80:100);
 let wards=[c.outer];
 for(const a of seen)if(hubs.every(b=>nwBlockDistance(a,b)>gap)){
  // Existing districts only need the new bisector.
  const cells=hubs.map((h,i)=>nwWardOutline(wards[i],h,[a]));
  cells.push(nwWardOutline(c.outer,a,hubs));
  if(cells.every(r=>r&&r.length>=3)){hubs.push(a);wards=cells;}
 }
 return {chosen,wards};
}

export function nwLocalStreets(network,p,layouts=null){
 const source=network.refill?.document??JSON.parse(new TextDecoder().decode(network.bytes)),world=source.project.world;
 const entities=new Map(world.entities.map(e=>[e.id,e])),roads=[],baseNodes=new Map();
 // The seed point need not coincide with the polygon's centroid.
 const owners=world.entities.filter(e=>e.kind==='settlement')
  .sort((a,b)=>Number(a.id.split(':').at(-1))-Number(b.id.split(':').at(-1)));
 for(const e of entities.values()){
  if(e.kind==='junction'){
   const {x,y}=e.geometry.position;baseNodes.set(x+','+y,e.id);
  }
  if(e.kind!=='road')continue;
  const points=nwRoadCentreline(e,entities),x=points.map(v=>v.x),y=points.map(v=>v.y),pad=e.payload.width/2;
  roads.push({road:e,points,minX:Math.min(...x)-pad,maxX:Math.max(...x)+pad,minY:Math.min(...y)-pad,maxY:Math.max(...y)+pad});
 }
 const centers=network.summary.regionPlan.centers,pipeline=nwStartGeneration('landscape',p);
 function build(scale,limit=centers.length){
  const ns={...world.allocation.namespaces[0]},items=world.entities.slice(),relations=world.relations.slice();
  const id=()=> 'e:'+ns.namespace+':'+(++ns.highWater);
  function add(kind,geometry,payload){
   const row={id:id(),kind,geometry,payload,origin:'generated'};items.push(row);return row.id;
  }
  const rows=[],streetGroups=new Map();let length=0,streets=0,districts=0;
  for(const c of centers){
   const owner=owners[c.id-1]?.id;
   if(!owner)throw Error('Missing settlement reserve.');
   const row={center:c.id,roads:0,districts:0};
   rows.push(row);
   if(network.refill&&network.refill.center!==c.id)continue;
   const core=network.refill?null:network.summary.towns?.cores.find(t=>t.center===c.id);
   if(core){
    row.town=true;
    // A smaller Town core can leave safe frontage on the regional
    // streets. Survey that remainder without replacing the core's wards.
    if((c.identity||core.target<core.requested)&&rows.length<=limit){
     const sourceId=add('region',{kind:'area',z:0,polygons:[{outer:c.outer,holes:[]}]},{role:'conceptual'});
     relations.push({id:id(),kind:'admin-owner',sourceId,targetId:owner,payload:{}});
     row.districts++;districts++;
    }
    continue;
   }
   if(rows.length>limit)continue;
   const seed=p.regionPlan.streetSeed;
   const nearby=roads.filter(r=>r.minX<c.x+c.reach&&r.maxX>c.x-c.reach&&r.minY<c.y+c.reach&&r.maxY>c.y-c.reach);
   const key=layouts&&!network.refill?JSON.stringify([c,seed,scale,baseNodes.get(c.x+','+c.y),nearby]):null;
   const prior=layouts?.get(c.id);
   let block;
   if(key&&prior?.key===key)block=prior.block;
   else{
    block=network.refill?.edit?{chosen:network.refill.edit.add,wards:[]}:nwNeighborhood(c,ns,nearby,baseNodes,entities,seed,scale,c.compact,network.refill);
    if(key){
     // Provisional addresses are private to this search. A different
     // number of houses in another town may consume them next time.
     for(const {a,b} of block.chosen)for(const v of [a,b])if(!entities.has(v.id))delete v.id;
     layouts.set(c.id,{key,block});
    }
   }
   const ids=new Map();
   function node(a){
    if(entities.has(a.id))return a.id;
    if(!ids.has(a))ids.set(a,add('junction',{kind:'point',position:{x:a.x,y:a.y,z:0}},{}));
    return ids.get(a);
   }
   // A regional junction can serve lots even when no branch fits.
   if(!network.refill?.edit&&!block.chosen.length&&!baseNodes.has(c.x+','+c.y))continue;
   const group=[];streetGroups.set(c.id,group);
   for(const e of block.chosen){
    const startId=node(e.a),endId=node(e.b);
    group.push(add('road',{kind:'path',interior:[]},{startId,endId,width:e.width,class:e.ramp?'ramp':'ordinary',rights:'public'}));
    streets++;row.roads++;length+=e.length;
   }
   if(items.length+block.wards.length>NW_LIMITS.entities)return null;
   if(network.refill){row.districts=1;continue;}
   for(const outer of block.wards){
    const sourceId=add('region',{kind:'area',z:0,polygons:[{outer,holes:[]}]},{role:'conceptual'});
    relations.push({id:id(),kind:'admin-owner',sourceId,targetId:owner,payload:{}});
    districts++;row.districts++;
   }
  }
  const next={...world,entities:items,relations,allocation:{...world.allocation,namespaces:[ns]}};
  const {bytes,planning,view}=pipeline.admit({...source,project:{...source.project,world:next}},host=>{
   // Opening an archive costs less than reviewing an edit. Probe both
   // tools on the detached host before accepting this spacing.
   if(!streets)return;
   const added=items.slice(world.entities.length);
   const road=added.find(e=>e.kind==='road'),ward=added.find(e=>e.kind==='region');
   host.previewRoad({operation:'road-width',targetId:road.id,width:road.payload.width*.95});
   if(!ward)return;
   const polygons=ward.geometry.polygons.map(({outer})=>{
    const x=outer.reduce((n,q)=>n+q.x,0)/outer.length,y=outer.reduce((n,q)=>n+q.y,0)/outer.length;
    return {holes:[],outer:outer.map(q=>({x:q.x+.01*(x-q.x),y:q.y+.01*(y-q.y)}))};
   });
   host.previewLand({operation:'container-reshape',targetId:ward.id,polygons});
  });
  const local={rows,streets,districts,length,scale,missing:rows.filter(r=>!r.roads&&!r.town).map(r=>r.center)};
  return {...network,streetGroups,bytes,planning,plan:view.plan,recipe:p,summary:{...network.summary,districts,local}};
 }
 const span=Math.max(...centers.map(c=>c.width));
 // Increase pitch only to fit actual engine budgets or recover a
 // refused layout. Once pitch covers the reserve, coarsening is spent.
 const area=centers.reduce((n,c)=>n+c.width*c.width,0);
 let scale=Math.max(1,Math.sqrt(area/(NW_LIMITS.entities-world.entities.length||1))/34);
 function attempt(limit){
  try{return build(scale,limit);}
  catch(e){if(!nwDiagnosticCodeIs(e,'RESOURCE_EXHAUSTED')&&!nwIsCandidateRefusal(e))throw e;}
 }
 // A surveyed prefix has a fixed topology. Never silently drop its
 // branches on an admission failure or retry it with the same pitch.
 if(network.refill?.edit){
  const result=build(scale);
  if(!result)throw Error('Not enough record capacity for these streets.');
  return result;
 }
 for(;;scale*=1.5){
  const fit=attempt(centers.length);
  if(fit)return fit;
  if(scale*34>=span)break;
 }
 let lo=1,hi=centers.length-1,best;
 while(lo<=hi){
  const n=Math.floor((lo+hi)/2),fit=attempt(n);
  if(fit){best=fit;lo=n+1;}else hi=n-1;
 }
 return best??build(scale,0);
}
