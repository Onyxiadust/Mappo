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
 const organic=q.organicCity?nwContourStreets({network,q,lines,blocks,plan,entities,data,extend}):null;
 if(extend&&!organic){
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
  ...organic,
  rank(s){
   const {distance:d,kind}=nearest(s);
   s.head=near(s,heads);
   s.bankScore=d>42?0:Math.round((43-d)*880+Math.max(0,55-s.head)*140+Math.max(0,80-near(s,roots))*80+(kind==='lake'?6500:0));
   if(organic)s.bankScore+=organic.attract(s);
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

// V41. Build short dry streets along an actual shore or basal contour.
// Each bend is chosen in the local tangent frame, with hard exclusions
// for the river crossing axis, other streets and reserved climbs.
function nwContourStreets({network,q,lines,blocks,plan,entities,data,extend}){
 const {nodes,edges}=network,axis=nwValleyAxis(q);
 // Aim new streets at the low side of occupied slopes. The public
 // descent itself stays reserved and cannot become frontage.
 const slopes=q.inhabitedValley?[...entities.values()].slice(plan.base).filter(e=>e.kind==='region').map(e=>{
  const ring=e.geometry.polygons[0].outer;
  return {x:(ring[0].x+ring[2].x)/2,y:(ring[0].y+ring[2].y)/2};
 }):[];
 const reach=p=>slopes.reduce((d,s)=>Math.min(d,gap(p,s)),300);
 const contours=[],added=new Map(),bounds=p=>Math.abs(p.x)<=q.spanX/2&&Math.abs(p.y)<=q.spanY/2;
 data.contours=[];
 for(const e of entities.values()){
  const kind=e.kind==='terrainBand'&&!e.payload.parentId?'foothill':e.kind==='waterBody'?e.payload.waterKind:null;
  if(!kind)continue;
  const ring=e.geometry.polygons[0].outer;
  const x=ring.map(p=>p.x),y=ring.map(p=>p.y);
  contours.push({kind,ring,l:Math.min(...x),r:Math.max(...x),b:Math.min(...y),t:Math.max(...y)});
 }
 function trace(p,c){
  let d=Infinity,angle=0;
  for(let i=0;i<c.ring.length;i++){
   const a=c.ring[i],b=c.ring[(i+1)%c.ring.length],k=distance(p,a,b);
   if(k<d){d=k;angle=Math.atan2(b.y-a.y,b.x-a.x);}
  }
  return {d,angle};
 }
 function nearby(p,limit){
  const out=[];
  for(const c of contours){
   if(p.x<c.l-limit||p.x>c.r+limit||p.y<c.b-limit||p.y>c.t+limit)continue;
   const {d,angle}=trace(p,c);
   if(d<=limit)out.push({c,d,angle});
  }
  return out;
 }
 const step=(a,angle,n)=>({x:a.x+Math.cos(angle)*n||0,y:a.y+Math.sin(angle)*n||0,z:0});
 const deg=Math.PI/180;
 function clear(line){
  for(let i=1;i<line.length;i++){
   const a=line[i-1],b=line[i];
   for(let j=0;j<=10;j++){
    const p={x:a.x+(b.x-a.x)*j/10,y:a.y+(b.y-a.y)*j/10};
    if(!bounds({x:Math.abs(p.x)+23,y:Math.abs(p.y)+23})||p[axis]*line[0][axis]<=0)return false;
    for(const ps of plan.corridors)for(let k=1;k<ps.length;k++)if(distance(p,ps[k-1],ps[k])<16)return false;
    if(i===1&&j<4)continue;
    for(const ps of lines)for(let k=1;k<ps.length;k++)if(distance(p,ps[k-1],ps[k])<14)return false;
   }
  }
  return !blocks.some(ps=>nwGeometryPathHitsPolygons(line,7,ps,nwCreateStructureMeter()));
 }
 if(extend){
  const starts=[];
  for(const a of nodes)for(const t of nearby(a,63)){
   const priority=t.c.kind==='lake'?18:t.c.kind==='foothill'?6:0;
   starts.push({...t,a,score:Math.abs(t.d-30)-priority});
  }
  const candidates=[];
  for(const {a,c,angle,score} of starts.sort((a,b)=>a.score-b.score).slice(0,42)){
   for(const sign of [0,Math.PI])for(const offset of [0,-22,22,-43,43]){
    const heading=angle+sign+offset*deg;
    const mid=step(a,heading,41),first=trace(mid,c).d;
    if(first<12||first>52||!clear([a,mid]))continue;
    let best=null;
    for(const turn of [-28,-18,-9,9,18,28]){
     const end=step(mid,heading+turn*deg,41),last=trace(end,c).d;
     if(last<12||last>46)continue;
     const d=trace(step(mid,heading+turn*deg,20),c).d;
     const cost=Math.abs(first-30)+Math.abs(last-30)+Math.abs(d-30)*.6+score*.36;
     if(best&&cost>=best.cost)continue;
     const line=[a,mid,end];
     if(clear(line))best={a,c,line,cost,turn:Math.abs(turn)};
    }
    if(best)candidates.push(best);
   }
  }
  if(slopes.length){
   // Try a longer approach with a final bend parallel to the foot.
   // Score the gain in distance to housing, avoiding isolated spurs.
   for(const a of nodes.slice(0,48)){
    const d=reach(a);
    if(d<66)continue;
    const goal=slopes.reduce((p,s)=>gap(a,s)<gap(a,p)?s:p);
    for(const offset of [0,-23,23,-44,44]){
     const heading=Math.atan2(goal.y-a.y,goal.x-a.x)+offset*deg;
     const mid=step(a,heading,Math.min(68,d*.48));
     if(!clear([a,mid]))continue;
     for(const turn of [-42,42,-26,26,-12,12]){
      const end=step(mid,heading+turn*deg,Math.min(63,d*.39));
      const gain=d-reach(end);
      if(gain<34)continue;
      const line=[a,mid,end];
      const foot=nearby(end,56).filter(t=>t.c.kind==='foothill').sort((a,b)=>a.d-b.d)[0];
      if(!foot||foot.d<12||!clear(line))continue;
      const bank=nearby(end,42).some(t=>t.c.kind!=='foothill');
      const cost=Math.abs(foot.d-25)+reach(end)*.16-gain*.35-(bank?20:0);
      candidates.push({a,c:foot.c,line,cost,turn:Math.abs(turn)});
     }
    }
   }
  }
  // Prefer several different features before adding a second street
  // along the same one. Recheck against previously accepted bends.
  const used=new Set(),sources=new Set();
  for(const repeat of [false,true])for(const v of candidates.sort((a,b)=>a.cost-b.cost)){
   const {line,a,c,turn}=v;
   if(added.size>=Math.min(5,2+Math.ceil(nodes.length/20)))break;
   if(sources.has(a)||(!repeat&&used.has(c))||!clear(line))continue;
   const b=line[2];b.key='j:bend:'+added.size;
   const edge={key:'r:'+b.key,a,b,width:5,interior:[line[1]]};
   nodes.push(b);edges.push(edge);lines.push(line);
   added.set(edge,{kind:c.kind,turn,line:line.map(({x,y})=>({x,y})),homes:0});
   sources.add(a);used.add(c);
  }
 }
 function attract(s){
  if(s.contourScore!==undefined)return s.contourScore;
  let water=0,hill=0;
  for(const {c,d} of nearby(s,47)){
   if(c.kind==='foothill')hill=Math.max(hill,(47-d)*590);
   else water=Math.max(water,(47-d)*(c.kind==='lake'?860:370));
  }
  if(q.inhabitedValley){
   const approach=Math.max(0,145-reach(s));
   const confluence=water&&hill?26000:0;
   return s.contourScore=Math.round(water*1.55+hill+confluence+approach*340+(added.has(s.e)?16500:0));
  }
  return s.contourScore=Math.round(water+hill+(added.has(s.e)?22500:0));
 }
 function trim(sites,spaces){
  const homes=sites.homes,occupied=new Set(homes.map(s=>s.e));
  for(const [e,row] of added){
   if(!occupied.has(e)){
    edges.splice(edges.indexOf(e),1);nodes.splice(nodes.indexOf(e.b),1);
    sites.open=sites.open.filter(s=>s.e!==e);
    continue;
   }
   row.homes=homes.filter(s=>s.e===e&&!spaces.includes(s.crown)).length;
   row.commons=homes.filter(s=>s.e===e&&spaces.includes(s.crown)).length;
   data.extensions.push(row.line);data.contours.push(row);
  }
 }
 return {attract,trim,outline:bounds};
}
