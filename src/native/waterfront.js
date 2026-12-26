import {nwValleyAxis} from './river-town.js';
// Dry valley extensions and frontage selection use the same physical banks.
import {nwRoadCentreline,nwGeometryPathHitsPolygons,nwRoadLocateStation} from './engine/world-geometry.js';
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
// RGEO-09M. Score the whole settlement after a move. A site that fills
// one gap can open another behind it, even if it was a leaf locally.
function nwCloseFrontage(homes,available,open,centers,high,banks,data,m){
 const used=new Set([...homes,...open,...centers]);
 const free=available.filter(s=>!used.has(s)&&!s.crown).slice(0,512);
 const movable=homes.map((s,i)=>i).filter(i=>!centers.has(homes[i])&&!homes[i].crown);
 const sites=homes.concat(high.slice(0,64)),n=sites.length;
 const pos=s=>s.offset?s.offset(5.8):s;
 const locations=sites.map(pos);
 const distances=new Map(),edges=new Float64Array(n*n),best=new Float64Array(n);
 function row(s){
  if(!distances.has(s)){
   const p=pos(s);
   distances.set(s,Float64Array.from(locations,t=>gap(p,t)));
  }
  return distances.get(s);
 }
 for(let i=0;i<n;i++)edges.set(row(sites[i]),i*n);
 function measure(slot=-1,trial=null){
  best.fill(Infinity);best[0]=0;
  let wide=0,groups=1,loss=0;
  for(let k=0;k<n;k++){
   let u=-1,d=Infinity;
   for(let j=0;j<n;j++)if(best[j]>=0&&best[j]<d){u=j;d=best[j]}
   best[u]=-1;wide=Math.max(wide,d);
   if(d>59)groups++;
   loss+=Math.max(0,d-42)**2;
   for(let j=0;j<n;j++)if(best[j]>=0){
    const l=u===slot?trial[j]:j===slot?trial[u]:edges[u*n+j];
    if(l<best[j])best[j]=l;
   }
  }
  return {wide,groups,cost:wide*115+groups*1100+loss};
 }
 const water=s=>banks.get(s)?.distance<=35?(banks.get(s).kind==='river'?1550:740):0;
 let now=measure();
 const report=data.consolidation={before:now,moves:[]};
 const limit=Math.min(14,Math.ceil(homes.length*.32),Math.max(1,Math.floor(85000/n/n)));
 for(let k=0;k<limit&&movable.length&&free.length;k++){
  // Sample a bounded set of underused stretches and crowded donors.
  for(const s of free){
   const ds=row(s);let near=Infinity;
   for(const d of ds)near=Math.min(d,near);
   s.infillRoom=Math.min(53,near)-Math.max(0,near-72)+water(s)/120;
  }
  free.sort((a,b)=>b.infillRoom-a.infillRoom);
  const density=i=>{
   let close=0;
   for(let j=0;j<n;j++)if(i!==j&&edges[i*n+j]<38)close++;
   return close-water(homes[i])/330;
  };
  const choices=movable.map(i=>({i,rank:density(i)})).sort((a,b)=>b.rank-a.rank);
  const donors=choices.length<=14?choices:choices.slice(0,10).concat(choices.slice(-4));
  let winner,score=100;
  for(const s of free.slice(0,32))for(const {i} of donors){
   m.spend();
   const old=homes[i],test=measure(i,row(s));
   if(test.groups>now.groups||test.wide>now.wide+.2)continue;
   const gain=now.cost-test.cost;
   if(gain<100)continue;
   const value=gain+water(s)-water(old)-(s.district===old.district?0:150);
   if(value>score){winner={i,s,test};score=value}
  }
  if(!winner)break;
  const {i,s,test}=winner,old=homes[i];
  report.moves.push({from:pos(old),to:pos(s),district:old.district});
  // The household brings its district quota to the vacant frontage.
  s.district=old.district;homes[i]=sites[i]=s;locations[i]=pos(s);
  free.splice(free.indexOf(s),1);movable.splice(movable.indexOf(i),1);
  distances.clear();
  const ds=row(s);
  for(let j=0;j<n;j++)edges[i*n+j]=edges[j*n+i]=ds[j];
  now=test;
 }
 report.after=now;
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
 const slopes=q.inhabitedValley?w.entities.slice(plan.base).filter(e=>e.kind==='region').map(e=>{
  const r=e.geometry.polygons[0].outer;
  return {x:(r[0].x+r[2].x)/2,y:(r[0].y+r[2].y)/2};
 }):[];
 // Work only with surveyed, dry frontage. Anchor the high streets as
 // well as valley centers so an empty slope landing can attract homes.
 function infill(homes,available,open,centers,m){
  if(homes.length<6)return;
  const fixed=new Set(centers),used=new Set([...homes,...open,...fixed]);
  if(q.confluence)for(const lot of homes)if(organic.quay(lot))fixed.add(lot);
  const banks=new Map(available.map(s=>[s,nearest(s)]));
  const river=s=>banks.get(s)?.kind==='river'&&banks.get(s).distance<=34;
  const local=homes.slice(0,144),anchors=slopes.slice(0,36);
  const vacant=available.filter(s=>!used.has(s)).slice(0,480);
  const limit=Math.min(10,Math.ceil(local.length*.2));
  for(let round=0;round<limit&&vacant.length;round++){
   const points=local.concat(anchors),links=[],degree=new Map();
   const tree=new Set([points[0]]),cost=new Map(),parent=new Map();
   let p=points[0];
   // Prim's tree gives the current gaps and removable leaf lots.
   while(tree.size<points.length){
    let next,min=Infinity;
    for(const v of points)if(!tree.has(v)){
     m.spend();
     const d=gap(p,v);
     if(d<(cost.get(v)??Infinity)){cost.set(v,d);parent.set(v,p);}
     if(cost.get(v)<min){min=cost.get(v);next=v;}
    }
    const a=parent.get(next);
    for(const v of [a,next])degree.set(v,(degree.get(v)??0)+1);
    links.push({a,b:next,d:min});tree.add(next);p=next;
   }
   const leaves=links.flatMap(({a,b,d})=>d<39?[a,b].filter(v=>degree.get(v)===1&&banks.has(v)&&!fixed.has(v)&&!river(v)):[]);
   if(!leaves.length)break;
   const byDistrict=new Map();
   for(const s of leaves)if(!byDistrict.has(s.district))byDistrict.set(s.district,s);
   let best,score=0;
   for(const {a,b,d} of links.sort((a,b)=>b.d-a.d).slice(0,12)){
    if(d<47)break;
    for(const s of vacant){
     m.spend();
     if(!byDistrict.has(s.district))continue;
     const x=gap(s,a),y=gap(s,b),gain=d-Math.max(x,y);
     if(gain<9||x+y>d*1.25)continue;
     const value=gain-.45*(x+y-d)+(river(s)?24:0);
     if(value>score){best=s;score=value;}
    }
   }
   if(!best)break;
   const drop=byDistrict.get(best.district);
   local[local.indexOf(drop)]=best;homes[homes.indexOf(drop)]=best;
   fixed.add(best);vacant.splice(vacant.indexOf(best),1);
  }
  if(q.consolidate){
   const high=[];
   for(const e of w.entities.slice(plan.base))if(e.kind==='road'&&e.payload.class==='ordinary'){
    const line=roads(e);
    const center=slopes.find(p=>distance(p,line[0],line.at(-1))<1);
    if(center)high.push(line[0],center,line.at(-1));
   }
   const protectedLots=new Set(centers);
   if(q.confluence)for(const lot of homes)if(organic.quay(lot))protectedLots.add(lot);
   nwCloseFrontage(homes,available,open,protectedLots,high.length?high:slopes,banks,data,m);
   if(q.confluence)nwConfluence(homes,available,open,protectedLots,high.length?high:slopes,banks,organic.quay,data,m);
   if(q.search?.cells)nwRehouse(homes,available,open,protectedLots,banks,data,q.search,m);
   if(q.search?.riverlands)nwSettleBanks(homes,available,open,protectedLots,nearest,heads,
    w.entities.slice(0,plan.base).filter(e=>e.kind==="waterBody").map(e=>e.geometry.polygons),data,m,q.search.riverlands);
  }
 }
 const organic=q.organicCity?nwContourStreets({network,q,lines,blocks,plan,entities,data,extend,slopes}):null;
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
  ...(q.livingStreets?{infill}:{}),
  rank(s){
   const {distance:d,kind}=nearest(s);
   s.head=near(s,heads);
   s.bankScore=d>42?0:Math.round((43-d)*880+Math.max(0,55-s.head)*140+Math.max(0,80-near(s,roots))*80+(kind==='lake'?6500:0));
   if(organic)s.bankScore+=organic.attract(s);
   if(q.riverKingdom&&d<=35&&organic?.quay(s))s.bankScore+=52000;
   if(q.livingStreets&&kind==='river'&&d<=36)s.bankScore+=28000+Math.round((36-d)*360);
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
function nwContourStreets({network,q,lines,blocks,plan,entities,data,extend,slopes}){
 const {nodes,edges}=network,axis=nwValleyAxis(q);
 // Aim new streets at the low side of occupied slopes. The public
 // descent itself stays reserved and cannot become frontage.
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
 // Index the swept street segments once. The final selection can add
 // bends, so append their segments before screening the next candidate.
 const corridors=[],streets=[];
 function include(list,points,radius){
  const pad=radius+1e-6;
  for(let i=1;i<points.length;i++){
   const a=points[i-1],b=points[i];
   list.push({a,b,l:Math.min(a.x,b.x)-pad,r:Math.max(a.x,b.x)+pad,
    bottom:Math.min(a.y,b.y)-pad,top:Math.max(a.y,b.y)+pad});
  }
 }
 if(extend){
  for(const points of plan.corridors)include(corridors,points,16);
  for(const points of lines)include(streets,points,14);
 }
 function closeTo(p,list,limit){
  for(const edge of list){
   if(p.x<edge.l||p.x>edge.r||p.y<edge.bottom||p.y>edge.top)continue;
   if(distance(p,edge.a,edge.b)<limit)return true;
  }
  return false;
 }
 function clear(line){
  for(let i=1;i<line.length;i++){
   const a=line[i-1],b=line[i];
   for(let j=0;j<=10;j++){
    const p={x:a.x+(b.x-a.x)*j/10,y:a.y+(b.y-a.y)*j/10};
    if(!bounds({x:Math.abs(p.x)+23,y:Math.abs(p.y)+23})||p[axis]*line[0][axis]<=0)return false;
    if(closeTo(p,corridors,16))return false;
    if(i===1&&j<4)continue;
    if(closeTo(p,streets,14))return false;
   }
  }
  return !blocks.some(ps=>nwGeometryPathHitsPolygons(line,7,ps,nwCreateStructureMeter()));
 }
 if(extend){
  const starts=[];
  for(const a of nodes)for(const t of nearby(a,63)){
   const priority=q.riverKingdom&&['lake','river'].includes(t.c.kind)?38:q.watersheds&&t.c.kind==='river'?20:t.c.kind==='lake'?18:t.c.kind==='foothill'?6:0;
   starts.push({...t,a,score:Math.abs(t.d-30)-priority});
  }
  const candidates=[];
  for(const {a,c,angle,score} of starts.sort((a,b)=>a.score-b.score).slice(0,42)){
   for(const sign of [0,Math.PI])for(const offset of [0,-22,22,-43,43]){
    const heading=angle+sign+offset*deg;
    const mid=step(a,heading,41),first=trace(mid,c).d;
    if(first<12||first>52||!clear([a,mid]))continue;
    // A street about 26 m from a bank can serve both sides without
    // putting its near yard inside the 15 m water exclusion.
    const target=q.riverKingdom&&c.kind!=='foothill'?27:q.watersheds&&c.kind==='lake'?25:q.livingStreets&&c.kind==='river'?26:30;
    let best=null;
    for(const turn of [-28,-18,-9,9,18,28]){
     const end=step(mid,heading+turn*deg,41),lastPoint=trace(end,c),last=lastPoint.d;
     if(last<12||last>46)continue;
     const d=trace(step(mid,heading+turn*deg,20),c).d;
     const follow=q.riverKingdom&&['lake','river'].includes(c.kind)?43-16*Math.abs(Math.sin(lastPoint.angle-heading-turn*deg)):q.watersheds&&['river','lake'].includes(c.kind)?11-7*Math.abs(Math.sin(lastPoint.angle-heading-turn*deg)):0;
     const cost=-follow+Math.abs(first-target)+Math.abs(last-target)+Math.abs(d-target)*.6+score*.36;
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
  // Seek short, dry extensions into the gap below each occupied shelf.
  // Keep the existing public ramps clear and trim every unused branch.
  if(q.consolidate&&(q.rebuilding||q.confluence))for(const goal of slopes){
   const starts=nodes.filter(a=>gap(a,goal)>55&&gap(a,goal)<184).sort((a,b)=>gap(a,goal)-gap(b,goal));
   let choice;
   for(const a of starts.slice(0,5))for(const swing of [0,24,-24,48,-48]){
    const d=gap(a,goal),angle=Math.atan2(goal.y-a.y,goal.x-a.x)+swing*deg;
    for(const length of [Math.min(96,d-23),Math.min(67,d-26),44]){
     const mid=step(a,angle,length*.53),heading=Math.atan2(goal.y-mid.y,goal.x-mid.x);
     const end=step(mid,heading+.23*(swing>0?-1:1),length*.47);
     const left=gap(end,goal),cost=left-.34*d;
     if(left>d-26||choice&&choice.cost<=cost)continue;
     const line=[a,mid,end];
     if(!clear(line))continue;
     choice={a,c:{kind:'hillside'},line,cost,turn:Math.abs(swing)};
    }
   }
   if(choice)candidates.push({...choice,cost:choice.cost*.2-32});
  }
  // Prefer several different features before adding a second street
  // along the same one. Recheck against previously accepted bends.
  const used=new Set(),sources=new Set();
  let riverAdded=false;
  for(const repeat of [false,true])for(const v of candidates.sort((a,b)=>a.cost-b.cost)){
   const {line,a,c,turn}=v;
   const budget=Math.min(5,2+Math.ceil(nodes.length/20))+(q.consolidate?2:0);
   if(added.size>=budget){
    if(q.confluence&&added.size<=budget+2){
     if(c.kind!=='hillside'&&(riverAdded||c.kind!=='river'))continue;
    }else{
     if(!q.livingStreets||riverAdded||added.size>budget)break;
     if(c.kind!=='river')continue;
    }
   }
   if(sources.has(a)||(!repeat&&used.has(c))||!clear(line))continue;
   const b=line[2];b.key='j:bend:'+added.size;
   const edge={key:'r:'+b.key,a,b,width:5,interior:[line[1]]};
   nodes.push(b);edges.push(edge);lines.push(line);include(streets,line,14);
   added.set(edge,{kind:c.kind,turn,line:line.map(({x,y})=>({x,y})),homes:0});
   sources.add(a);used.add(c);
   if(c.kind==='river')riverAdded=true;
  }
  if(q.search?.branch){
   // Try a short bend from an existing junction, wholly on one bank.
   // The normal street trim removes proposals without occupied sites.
   const holes=q.search.targets.filter(p=>p.road>=28);
   const ends=[];
   for(const p of holes)for(const a of nodes){
    const d=gap(p,a);
    if(d<47||d>112||sources.has(a))continue;
    const n=holes.filter(t=>gap(p,t)<=24).length;
    ends.push({a,p,d,rank:n*8-d*.22});
   }
   let count=0;
   for(const {a,p,d} of ends.sort((a,b)=>b.rank-a.rank).slice(0,96)){
    if(count>=2)break;
    if(sources.has(a))continue;
    const angle=Math.atan2(p.y-a.y,p.x-a.x);
    for(const swing of [.24,-.24,.46,-.46]){
     const mid=step(a,angle+swing,d*.52);
     const b=step(mid,Math.atan2(p.y-mid.y,p.x-mid.x),d*.55);
     const line=[a,mid,b];
     if(!clear(line))continue;
     b.key='j:bend:'+added.size;
     const edge={key:'r:'+b.key,a,b,width:5,interior:[mid]};
     nodes.push(b);edges.push(edge);lines.push(line);include(streets,line,14);
     added.set(edge,{kind:'infill',turn:Math.abs(swing)*2/deg,line:line.map(({x,y})=>({x,y})),homes:0});
     count++;sources.add(a);break;
    }
   }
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
 return {attract,trim,outline:bounds,quay:s=>['lake','river'].includes(added.get(s.e)?.kind)};
}

// RGEO-09P. Search a graph of surveyed lots between inhabited groups.
// The intermediate moves need not improve spacing separately. Test the
// complete chain with the donor sites removed before moving any home.
function nwConfluence(homes,available,open,centers,upper,banks,quay,data,m){
 const locked=new Set([...open,...centers]),occupied=new Set(homes);
 const anchors=upper.slice(0,64);
 const spare=available.filter(s=>!occupied.has(s)&&!locked.has(s)&&!s.crown).slice(0,320);
 const sites=homes.concat(anchors,spare),n=sites.length,fixed=homes.length+anchors.length;
 const loc=sites.map(s=>s.offset?s.offset(5.8):s);
 const ids=Array.from({length:fixed},(_,i)=>i);
 const near=Array.from({length:n},()=>[]),d=new Float64Array(n*n);
 const wet=i=>banks.get(sites[i])?.distance<=35;
 const record=data.confluence=[];
 if(!spare.length||homes.length<6)return;
 for(let i=0;i<n;i++)for(let j=0;j<i;j++){
  const l=gap(loc[i],loc[j]);
  d[i*n+j]=d[j*n+i]=l;
  if(l<=88){near[i].push(j);near[j].push(i);}
 }
 const active=new Set(ids);
 function measure(points){
  const best=new Float64Array(points.length).fill(Infinity);best[0]=0;
  let groups=1,wide=0,cost=0;
  for(let k=0;k<points.length;k++){
   let u=-1,l=Infinity;
   for(let j=0;j<points.length;j++)if(best[j]>=0&&best[j]<l){l=best[j];u=j;}
   best[u]=-1;
   if(l>56)groups++;
   wide=Math.max(wide,l);cost+=Math.max(0,l-43)**2;
   const r=points[u]*n;
   for(let j=0;j<points.length;j++)best[j]=Math.min(best[j],d[r+points[j]]);
  }
  return {wide,groups,cost:cost+groups*3700+wide*50};
 }
 let now=measure(ids);
 for(let round=0;round<6&&now.groups>1;round++){
  const unseen=new Set(active),groups=[];
  for(const start of active)if(unseen.delete(start)){
   const group=[start];groups.push(group);
   for(const i of group)for(const j of near[i])if(d[i*n+j]<=56&&unseen.delete(j))group.push(j);
  }
  // A donor must have close neighbours. Never release landmarks, bank
  // streets, reserved plots, newly assigned sites or elevated anchors.
  const donors=ids.filter(i=>i<homes.length&&!locked.has(sites[i])&&!sites[i].crown&&!quay(sites[i]))
   .map(i=>({i,rank:near[i].filter(j=>active.has(j)&&d[i*n+j]<36).length-(wet(i)?3:0)}))
   .filter(a=>a.rank>=1).sort((a,b)=>b.rank-a.rank).slice(0,18);
  if(!donors.length)break;
  const options=[];
  for(const group of groups.sort((a,b)=>b.length-a.length).slice(0,10)){
   const source=new Set(group),score=new Float64Array(n).fill(Infinity);
   let queue=group.map(i=>({i,path:[],cost:0}));
   for(let hop=0;hop<=3&&queue.length;hop++){
    const next=[];
    for(const {i,path,cost} of queue)for(const j of near[i]){
     if(source.has(j)||j<fixed&&!active.has(j))continue;
     const l=d[i*n+j],value=cost+Math.max(0,l-44)**2+(l>56?2600:0);
     if(active.has(j)){
      if(path.length)options.push({path,value});
     }else if(hop<3&&value+80<score[j]){
      score[j]=value+80;next.push({i:j,path:path.concat(j),cost:value+80});
     }
    }
    queue=next.sort((a,b)=>a.cost-b.cost).slice(0,40);
   }
  }
  const seen=new Set();
  let winner,worth=120,tries=0;
  for(const {path} of options.sort((a,b)=>a.value-b.value)){
   const key=path.slice().sort((a,b)=>a-b).join(',');
   if(seen.has(key)||path.length>donors.length)continue;
   seen.add(key);
   if(seen.size>24)break;
   for(let j=0;j<Math.min(9,donors.length);j++){
    m.spend();if(++tries>160)break;
    const drop=path.map((_,k)=>donors[(j+k)%donors.length].i);
    const trial=ids.slice();
    drop.forEach((i,k)=>{trial[i]=path[k];});
    const test=measure(trial);
    if(test.groups>now.groups||test.wide>now.wide+.25||test.cost>=now.cost)continue;
    const gain=now.cost-test.cost+450*(path.filter(wet).length-drop.filter(wet).length)-path.length*60;
    if(gain>worth){winner={drop,path,test};worth=gain;}
   }
   if(tries>160)break;
  }
  if(!winner)break;
  const {path,drop,test}=winner;
  record.push({from:drop.map(i=>loc[i]),to:path.map(i=>loc[i]),before:now,after:test});
  drop.forEach((i,k)=>{
   const j=path[k];sites[j].district=homes[i].district;homes[i]=sites[j];
   active.delete(i);active.add(j);ids[i]=j;
  });
  now=test;
 }
}

// Slide ordinary households onto unused, surveyed plots in blocks.
// Account for lost coverage at the donors as well as at the new sites.
function nwRehouse(homes,available,open,protectedLots,banks,data,search,m){
 const locked=new Set([...protectedLots,...open]),used=new Set(homes);
 const vacant=available.filter(s=>!locked.has(s)&&!used.has(s)&&!s.crown);
 const pos=s=>s.offset(5.8),sites=homes.map(pos),record=data.rehoused=[];
 const cells=search.cells,cover=p=>cells.flatMap((t,i)=>(t.x-p.x)**2+(t.y-p.y)**2<=32**2?[i]:[]);
 const hits=new Uint16Array(cells.length);
 for(const p of sites.concat(search.upper))for(const i of cover(p))hits[i]++;
 const rows=vacant.map(s=>({s,p:pos(s)})).filter(r=>search.targets.some(t=>gap(t,r.p)<31));
 for(const r of rows)r.cells=cover(r.p);
 const donors=homes.map((s,i)=>({i,s,p:sites[i],cells:cover(sites[i])})).filter(r=>!locked.has(r.s)&&!r.s.crown);
 const wet=s=>banks.get(s)?.distance<=35;
 const near=(p,q)=>gap(p,q)<54;
 const limit=Math.min(10,Math.ceil(homes.length*.22));
 for(let pass=0;pass<limit;pass++){
  let top=24,pick;
  for(const r of rows){
   if(used.has(r.s))continue;
   const gain=r.cells.filter(i=>!hits[i]).length;
   if(!gain)continue;
   const links=sites.filter(p=>near(p,r.p)).length;
   const high=search.upper.some(p=>near(p,r.p));
   if(!links&&!high)continue;
   for(const a of donors){
    if(!used.has(a.s)||gap(a.p,r.p)<18)continue;
    m.spend();
    const neighbors=sites.filter(p=>p!==a.p&&near(p,a.p));
    if(neighbors.length<2)continue;
    const loss=a.cells.filter(i=>hits[i]===1&&!r.cells.includes(i)).length;
    const net=gain-loss;
    if(net<1)continue;
    const merit=net*25+Math.min(6,neighbors.length)*3+(wet(r.s)?22:0)-(wet(a.s)?30:0)+
     (high?22:0)+(record.some(t=>gap(t.to,r.p)<30)?17:0)+(a.s.district===r.s.district?9:0);
    if(merit>top){top=merit;pick={a,r};}
   }
  }
  if(!pick)break;
  const {a,r}=pick;
  used.delete(a.s);used.add(r.s);
  for(const i of a.cells)hits[i]--;
  for(const i of r.cells)hits[i]++;
  r.s.district=a.s.district;sites[a.i]=r.p;homes[a.i]=r.s;
  record.push({from:a.p,to:r.p});
 }
}

// RGEO-09U. A row needs neighbours along dry land. Distance alone
// would pair buildings on opposite sides of a narrow channel.
function nwSettleBanks(homes,available,open,protectedLots,nearest,heads,water,data,m,baseline){
 const used=new Set([...homes,...open,...protectedLots]),moves=data.bankMoves=[];
 const describe=s=>{
  const p=s.offset(5.8),bank=nearest(p);
  return {s,p,...bank,head:heads.some(h=>gap(p,h)<=45)};
 };
 const sites=homes.map(describe);
 // Include lakes and streams that were fitted after the street survey.
 const donors=sites.filter(a=>!a.s.crown&&!protectedLots.has(a.s)&&!a.head&&a.distance>35&&
  !baseline.wet.some(p=>gap(a.p,p)<9));
 const cover=p=>baseline.cells.flatMap((c,i)=>gap(p,c)<=32?[i]:[]);
 const hits=new Uint16Array(baseline.cells.length);
 for(const p of sites.map(a=>a.p).concat(baseline.upper))for(const i of cover(p))hits[i]++;
 for(const a of donors){
  a.cells=cover(a.p);
  // Use admitted positions as well as frontage estimates. A few metres
  // of setback can turn the apparent spare site into a vital connection.
  const origin=baseline.doors.reduce((p,t)=>gap(a.p,t)<gap(a.p,p)?t:p);
  const near=baseline.doors.filter(t=>t!==origin&&gap(t,origin)<=60);
  const connected=new Set(near.slice(0,1));
  for(const u of connected)for(const t of near)if(gap(u,t)<=60)connected.add(t);
  a.cut=connected.size<near.length;
 }
 const free=available.filter(s=>!used.has(s)&&!s.crown).map(describe)
  .filter(a=>a.distance<=35).sort((a,b)=>a.distance-b.distance).slice(0,64);
 for(const r of free)r.cells=new Set(cover(r.p));
 const meter=nwCreateStructureMeter(),links=new Map();
 function dry(a,b){
  if(gap(a.p,b.p)>44||a.kind!==b.kind||b.distance>35)return false;
  if(!links.has(a))links.set(a,new Map());
  const row=links.get(a);
  if(!row.has(b))row.set(b,!water.some(ps=>nwGeometryPathHitsPolygons([a.p,b.p],0,ps,meter)));
  return row.get(b);
 }
 // Retain all nearby connections through another home when a donor
 // leaves. Never take the last house on a street or a civic parcel.
 let budget=6;
 for(let turn=0;turn<Math.min(8,Math.ceil(homes.length/6));turn++){
  const choices=[];
  for(const a of donors){
   const i=sites.indexOf(a);
   if(i<0||a.cut||!sites.some(t=>t!==a&&t.s.e===a.s.e))continue;
   const close=sites.filter(t=>t!==a&&gap(a.p,t.p)<=60);
   if(!close.some(t=>gap(a.p,t.p)<32&&close.every(u=>gap(t.p,u.p)<=60)))continue;
   choices.push({a,i,count:close.length});
  }
  if(!choices.length)break;
  let best;
  for(const r of free){
   if(used.has(r.s))continue;
   const row=sites.filter(t=>dry(r,t));
   if(!row.length)continue;
   const value=(row.length>=2?95:0)+(r.head?45:0)+(r.kind==='lake'?35:0)+
    (row.some(t=>t.s.e===r.s.e)?30:0)+Math.min(3,row.length)*12-r.distance;
   for(const {a,i,count} of choices){
    m.spend();
    const loss=a.cells.filter(i=>hits[i]===1&&!r.cells.has(i)).length;
    const net=loss-[...r.cells].filter(i=>!hits[i]).length;
    if(net>budget)continue;
    const score=value-net*15+Math.min(8,count)*3+(r.s.district===a.s.district?8:0)-gap(a.p,r.p)*.08;
    if(!best||score>best.score)best={a,i,r,score,net};
   }
  }
  if(!best)break;
  const {a,i,r}=best;budget-=best.net;
  for(const j of a.cells)hits[j]--;
  for(const j of r.cells)hits[j]++;
  used.add(r.s);r.s.district=a.s.district;homes[i]=r.s;sites[i]=r;
  moves.push({from:a.p,to:r.p,kind:r.kind,bridgehead:r.head});
 }
}

// Count main properties in the admitted world, including hillside lakes.
// Group by water body, not just water type. Never count decorative wings.
export function nwBankCensus(w){
 const entities=new Map(w.entities.map(e=>[e.id,e])),heads=[],water=[],homes=[];
 for(const e of w.entities){
  if(e.kind==='waterBody'){
   const ring=e.geometry.polygons[0].outer;
   water.push({e,edges:ring.map((p,i)=>[p,ring[(i+1)%ring.length]])});
  }
  if(e.kind==='bridgeSpan')for(const span of e.geometry.intervals){
   const line=nwRoadCentreline(entities.get(span.carrierId),entities);
   heads.push(station(line,span.fromDistance),station(line,span.toDistance));
  }
 }
 for(const e of w.entities){
  if(e.kind!=='building'||e.payload.functionalClass!=='access-required')continue;
  const {x,y}=e.geometry.transform,p={x,y};
  let best=Infinity,bank;
  for(const f of water)for(const [a,b] of f.edges){
   const d=distance(p,a,b);
   if(d<best){best=d;bank=f.e;}
  }
  if(best<=35)homes.push({x,y,bank,head:heads.some(h=>gap(h,p)<=45)});
 }
 homes.sort((a,b)=>a.x-b.x||a.y-b.y);
 const districts=[],unused=new Set(homes),meter=nwCreateStructureMeter();
 for(const start of homes)if(unused.delete(start)){
  const row=[start];
  for(const a of row)for(const b of unused){
   if(a.bank!==b.bank||gap(a,b)>44)continue;
   if(water.some(({e})=>nwGeometryPathHitsPolygons([a,b],0,e.geometry.polygons,meter)))continue;
   row.push(b);unused.delete(b);
  }
  if(row.length<3)continue;
  const {name,waterKind}=start.bank.payload;
  districts.push({name,kind:waterKind,homes:row.length,heads:row.filter(p=>p.head).length,
   points:row.map(({x,y})=>({x,y}))});
 }
 const joined=districts.reduce((n,d)=>n+d.homes,0);
 return {wet:homes.length,joined,heads:homes.filter(p=>p.head).length,
  lakes:homes.filter(p=>p.bank.payload.waterKind==='lake').length,districts};
}

// RGEO-09V. A center serves doors within walking distance, including
// their private approach. Never jump across a waterway or up a cliff.
export function nwMetropolis(w,settings,widen=true,landmarks=new Set()){
 const es=new Map(w.entities.map(e=>[e.id,e])),graph=new Map(),streets=new Map();
 const length=ps=>ps.slice(1).reduce((n,b,i)=>n+gap(ps[i],b),0);
 for(const e of es.values()){
  if(e.kind!=='road'||e.payload.rights!=='public')continue;
  const {startId:a,endId:b}=e.payload,metres=length(nwRoadCentreline(e,es));
  streets.set(e.id,{a,b,metres});
  for(const [from,to] of [[a,b],[b,a]]){
   if(!graph.has(from))graph.set(from,[]);
   graph.get(from).push({to,metres,id:e.id});
  }
 }
 const links=new Map(w.relations.filter(r=>r.kind==='connection'||r.kind==='access-binding').map(r=>[r.sourceId,r]));
 const doors=[];
 for(const e of es.values()){
  if(e.kind!=='building'||e.payload.functionalClass!=='access-required'||e.origin!=='generated')continue;
  const path=es.get(links.get(e.id)?.targetId),r=links.get(path?.id),street=streets.get(r?.targetId);
  if(street&&path.kind==='accessPath'&&r.payload.targetPort.kind==='roadStation')
   doors.push({e,street,station:r.payload.targetPort.distance,walk:length(path.geometry.points),road:r.targetId});
 }
 function survey(id){
  const pending=new Set([id]),dist=new Map([[id,0]]),routes=new Map([[id,[]]]);
  while(pending.size){
   let u;
   for(const k of pending)if(u===undefined||dist.get(k)<dist.get(u))u=k;
   pending.delete(u);
   for(const edge of graph.get(u)){
    const n=dist.get(u)+edge.metres;
    if(n>=(dist.get(edge.to)??Infinity))continue;
    dist.set(edge.to,n);routes.set(edge.to,[...routes.get(u),edge.id]);pending.add(edge.to);
   }
  }
  const near=[];
  for(const d of doors){
   const {a,b,metres}=d.street;
   const walk=d.walk+Math.min((dist.get(a)??Infinity)+d.station,(dist.get(b)??Infinity)+metres-d.station);
   if(walk<=95)near.push({...d,walk});
  }
  return {id,near,dist,routes,point:es.get(id).geometry.position};
 }
 const candidates=[];
 for(const [id,edges] of graph)if(edges.length>=3)candidates.push(survey(id));
 const centers=[],covered=new Set(),trunk=new Set(),local=new Set();
 while(centers.length<Math.min(4,settings.centers)){
  let best,score=0;
  for(const c of candidates){
   if(centers.some(h=>!h.dist.has(c.id)||h.dist.get(c.id)<130||gap(h.point,c.point)<85))continue;
   const fresh=c.near.filter(d=>!covered.has(d.e.id));
   if(fresh.length<4)continue;
   const value=fresh.reduce((n,d)=>n+1-d.walk/150,0);
   if(value>score){score=value;best=c;}
  }
  if(!best)break;
  for(const d of best.near)covered.add(d.e.id);
  for(const id of centers[0]?.routes.get(best.id)??[])trunk.add(id);
  centers.push(best);
 }
 const districts=centers.map((c,i)=>({point:c.point,route:centers[0].routes.get(c.id),homes:0,growth:[]}));
 // One extra storey near a center, two at the heart of a dense town.
 // Leave the skyline of existing tall buildings and landmarks intact.
 for(const id of covered){
  let owner,home;
  centers.forEach((c,i)=>{
   const d=c.near.find(x=>x.e.id===id);
   if(d&&(!home||d.walk<home.walk)){home=d;owner=i;}
  });
  const district=districts[owner],e=home.e,before=e.payload.height;
  district.homes++;local.add(home.road);
  if(landmarks.has(id)||home.walk>35+settings.density*.55||before>10)continue;
  const after=Math.min(owner?12:15,before+(!owner&&settings.density>=65&&home.walk<=50?6:3));
  e.payload.height=after;
  district.growth.push({id,point:e.geometry.transform,before,after});
 }
 const spans=new Set(w.entities.filter(e=>e.kind==='bridgeSpan').flatMap(e=>e.geometry.intervals.map(i=>i.carrierId)));
 const widened=[],m=nwCreateStructureMeter();
 if(widen)for(const id of trunk){
  const road=es.get(id),before=road.payload.width;
  if(before<3||before>=9||spans.has(id)||road.origin!=='generated')continue;
  const after=before+1,ps=nwRoadCentreline(road,es);
  const edits=[];
  for(const r of links.values()){
   if(r.kind!=='connection'||r.targetId!==id)continue;
   const {distance,side}=r.payload.targetPort;
   const end=nwRoadLocateStation(ps,distance,side,after,.001,m).point;
   const path=es.get(r.sourceId).geometry.points;
   if(path.length===2){const [a,b]=path;path.splice(1,0,{x:(a.x+b.x)/2,y:(a.y+b.y)/2,z:a.z});}
   edits.push([path[r.payload.sourcePort.end==='start'?0:path.length-1],end]);
  }
  road.payload.width=after;
  for(const [p,end] of edits)Object.assign(p,end);
  widened.push({id,before,after});
 }
 return {districts,widened,trunk:[...trunk],feeders:[...local].filter(id=>!trunk.has(id))};
}
