import {nwValleyAxis} from './river-town.js';
// Dry valley extensions and frontage selection use the same physical banks.
import {nwRoadCentreline,nwGeometryPathHitsPolygons} from './engine/world-geometry.js';
import {nwCreateStructureMeter} from './engine/world-structure.js';

const gap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
function distance(p,a,b){
 const x=b.x-a.x,y=b.y-a.y;
 const t=Math.max(0,Math.min(1,((p.x-a.x)*x+(p.y-a.y)*y)/(x*x+y*y||1)));
 return Math.hypot(p.x-a.x-t*x,p.y-a.y-t*y);
}
function station(ps,d){
 for(let i=1;i<ps.length;i++){
  const a=ps[i-1],b=ps[i],n=gap(a,b);
  if(d<=n)return {x:a.x+(b.x-a.x)*d/n,y:a.y+(b.y-a.y)*d/n};
  d-=n;
 }
 return ps.at(-1);
}
export function nwWaterfront({w,plan},network,q,extend){
 const entities=new Map(w.entities.map(e=>[e.id,e])),heads=[],banks=[],blocks=[],lines=[];
 const roads=e=>nwRoadCentreline(e,entities);
 for(const e of w.entities.slice(0,plan.base)){
  if(e.kind==='waterBody'||e.kind==='terrainBand'&&!e.payload.parentId)blocks.push(e.geometry.polygons);
  if(e.kind==='waterBody'){
   const ring=e.geometry.polygons[0].outer;
   for(const [i,p] of ring.entries())banks.push([p,ring[(i+1)%ring.length],e.payload.waterKind]);
  }
  if(e.kind==='road')lines.push(roads(e));
  if(e.kind==='bridgeSpan')for(const span of e.geometry.intervals){
   const ps=roads(entities.get(span.carrierId));
   heads.push(station(ps,span.fromDistance),station(ps,span.toDistance));
  }
 }
 const roots=plan.corridors.flatMap(ps=>[ps[0],ps.at(-1)]).filter(p=>network.nodes.some(n=>gap(n,p)<.01));
 function nearest(p){
  let distanceToBank=Infinity,kind;
  for(const [a,b,k] of banks){
   if(p.x<Math.min(a.x,b.x)-distanceToBank||p.x>Math.max(a.x,b.x)+distanceToBank||
    p.y<Math.min(a.y,b.y)-distanceToBank||p.y>Math.max(a.y,b.y)+distanceToBank)continue;
   const d=distance(p,a,b);
   if(d<distanceToBank){distanceToBank=d;kind=k;}
  }
  return {distance:distanceToBank,kind};
 }
 const near=(p,points)=>points.reduce((d,v)=>Math.min(d,gap(v,p)),Infinity);
 const data={extensions:[],plazas:[],squares:0};
 // Probe short streets from existing junctions. Stay on the same side
 // of the channel and away from every reserved mountain corridor.
 const {nodes,edges}=network;
 if(extend){
  const axis=nwValleyAxis(q),along=axis==='x'?'y':'x';
  const options=[];
  for(const a of nodes.filter(p=>nearest(p).distance<68).slice(0,24)){
   for(const sign of [-1,1])for(const drift of [0,-12,12,-26,26]){
    const point=t=>({[along]:a[along]+sign*t,[axis]:a[axis]+drift*t/64,z:0});
    const b=point(64);
    if(a[axis]*b[axis]<=0||Math.abs(b.x)>q.spanX/2-21||Math.abs(b.y)>q.spanY/2-21)continue;
    const end=nearest(b),mid=nearest(point(32));
    if(end.distance>35||mid.distance>40||Math.min(end.distance,mid.distance)<10)continue;
    const cost=Math.abs(end.distance-26)+Math.abs(mid.distance-26)+Math.min(90,near(a,roots))*.06+(end.kind==='lake'?-12:0);
    options.push({a,b,point,cost});
   }
  }
  for(const {a,b,point} of options.sort((a,b)=>a.cost-b.cost)){
   if(data.extensions.length===2)break;
   const close=(ps,r,start)=>{
    for(let i=1;i<ps.length;i++)for(let t=start;t<=64;t+=4)if(distance(point(t),ps[i-1],ps[i])<r)return true;
    return false;
   };
   if(lines.some(ps=>close(ps,14,16))||plan.corridors.some(ps=>close(ps,13,0)))continue;
   if(blocks.some(ps=>nwGeometryPathHitsPolygons([a,b],6,ps,nwCreateStructureMeter())))continue;
   b.key='j:quay:'+data.extensions.length;
   nodes.push(b);edges.push({key:'r:'+b.key,a,b,width:5,interior:[]});
   lines.push([a,b]);data.extensions.push([a,b].map(({x,y})=>({x,y})));
  }
 }
 return {
  rank(s){
   const {distance:d,kind}=nearest(s);
   s.head=near(s,heads);
   s.bankScore=d>42?0:Math.round((43-d)*880+Math.max(0,55-s.head)*140+Math.max(0,80-near(s,roots))*80+(kind==='lake'?6500:0));
  },
  record(sites){
   data.plazas=sites.filter(s=>s.crown==='plaza'&&s.head<=45).map(({x,y,head})=>({x,y,head}));
   data.squares=data.plazas.length;
  },
  report(world){
   const providers=new Map(world.relations.filter(r=>r.kind==='access-binding'||r.kind==='connection').map(r=>[r.sourceId,r.targetId]));
   const streets=new Set(),doors=[];
   for(const e of world.entities)if(e.kind==='building'){
    const {x,y}=e.geometry.transform,p=nearest({x,y});
    if(p.distance>35)continue;
    streets.add(providers.get(providers.get(e.id)));
    doors.push({x,y,...p});
   }
   return {...data,doors:doors.sort((a,b)=>a.distance-b.distance),streets:streets.size};
  }
 };
}
