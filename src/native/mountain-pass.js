// RT-05. Search only fresh terrain candidates. Every chosen network must
// separately pass native admission before it can replace the open map.
import {nwValidateGeometry,nwValidateRoadCorridorContact,nwRoadTerminalDegrees,nwGeometryPointLocation} from './engine/world-geometry.js';
import {nwCreateStructureMeter} from './engine/world-structure.js';

export function nwMountainPass(project,p){
 const m=nwCreateStructureMeter();
 // A longer traverse moves the turn away from a tight junction. Share
 // the same work budget and never exceed the player's grade ceiling.
 if(nwSearchMountainPass(project,p,p.grade,m))return;
 if(p.grade>5&&nwSearchMountainPass(project,p,p.grade-1,m))return;
 throw Error('No safe route found across every requested level. Try a smaller step, higher grade limit, larger landscape or another seed.');
}

function nwSearchMountainPass(project,p,grade,m){
 const foot=p.travel==='foot',width=foot?1.6:3.6,limit=grade/100;
 const through=p.journey==='pass',bands=project.world.entities.filter(e=>e.kind==='terrainBand');
 const water=project.world.entities.filter(e=>e.kind==='waterBody');
 const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
 const move=(a,v,d)=>({x:(a.x+v.x*d)||0,y:(a.y+v.y*d)||0});
 const direction=(a,b)=>({x:(b.x-a.x)/dist(a,b),y:(b.y-a.y)/dist(a,b)});
 const dot=(a,b)=>a.x*b.x+a.y*b.y;
 const length=ps=>ps.slice(1).reduce((sum,b,i)=>sum+dist(ps[i],b),0);
 const ring=e=>e.geometry.polygons[0].outer;
 const angle=p.bearing*Math.PI/180,axis={x:-Math.sin(angle),y:Math.cos(angle)};
 const along={x:axis.y,y:-axis.x};
 const longitudes=ring(bands[0]).map(v=>dot(v,along)),center=(Math.min(...longitudes)+Math.max(...longitudes))/2;
 const grid=new Map(),pitch=p.span/22;
 function visit(a,b,pad,fn){
  const x0=Math.floor((Math.min(a.x,b.x)-pad)/pitch),y0=Math.floor((Math.min(a.y,b.y)-pad)/pitch);
  const x1=Math.floor((Math.max(a.x,b.x)+pad)/pitch),y1=Math.floor((Math.max(a.y,b.y)+pad)/pitch);
  for(let i=x0;i<=x1;i++)for(let j=y0;j<=y1;j++){m.spend();if(fn(i*10000+j))return true;}
  return false;
 }
 for(const e of [...bands,...water]){
  const r=ring(e);
  r.forEach((a,i)=>{
   const b=r[(i+1)%r.length],edge={a,b,e,i};
   visit(a,b,0,key=>{if(!grid.has(key))grid.set(key,[]);grid.get(key).push(edge);});
  });
 }
 // Cheap candidate distances only. The native validator repeats all
 // contact, support and grade proofs on the shortlisted network.
 function nearPoint(a,b,p,r){
  const x=b.x-a.x,y=b.y-a.y;
  const t=Math.min(1,Math.max(0,((p.x-a.x)*x+(p.y-a.y)*y)/(x*x+y*y)));
  const dx=p.x-a.x-t*x,dy=p.y-a.y-t*y;
  return dx*dx+dy*dy<=r*r;
 }
 function orient(a,b,p){return (b.x-a.x)*(p.y-a.y)-(b.y-a.y)*(p.x-a.x);}
 function near(a,b,c,d,r){
  if(Math.max(a.x,b.x)+r<Math.min(c.x,d.x)||Math.min(a.x,b.x)-r>Math.max(c.x,d.x)||
     Math.max(a.y,b.y)+r<Math.min(c.y,d.y)||Math.min(a.y,b.y)-r>Math.max(c.y,d.y))return false;
  return (orient(a,b,c)*orient(a,b,d)<0&&orient(c,d,a)*orient(c,d,b)<0)||
   nearPoint(a,b,c,r)||nearPoint(a,b,d,r)||nearPoint(c,d,a,r)||nearPoint(c,d,b,r);
 }
 let stamp=0;
 function obstruction(a,b,skip,index){
  const radius=width*.51;stamp++;
  return visit(a,b,radius,key=>{
   for(const edge of grid.get(key)??[]){
    m.spend();
    if(edge.stamp===stamp||edge.e===skip&&edge.i===index)continue;edge.stamp=stamp;
    if(near(a,b,edge.a,edge.b,radius))return true;
   }
  });
 }
 const dry=v=>water.every(e=>nwGeometryPointLocation(v,e.geometry.polygons,m)==='outside');
 const cache=new Map();
 function options(e){
  if(cache.has(e))return cache.get(e);
  const r=ring(e),n=r.length,out=[],run=Math.abs(e.payload.deltaMm)/1000/limit;
  const normals=r.map((a,i)=>{const v=direction(a,r[(i+1)%n]);return {x:v.y,y:-v.x};});
  const lateral=width*1.22;
  const rim=r.map((a,i)=>{
   const v=normals[i],u=normals[(i+n-1)%n],sum={x:v.x+u.x,y:v.y+u.y};
   return move(a,sum,lateral/Math.max(.4,1+dot(v,u)));
  });
  function add(ps,i,turn){
   const last=ps.length-1;
   if(last<1||length(ps)<run)return;
   for(let j=last;j>0;j--){
    if(obstruction(ps[j-1],ps[j],j===last?e:null,i))return;
   }
   const start=ps[0],end=ps[last];if(!dry(end))return;
   out.push({ps,start,end,turn,normal:normals[i],cost:length(ps)+width*(last-1)*.56});
  }
  // Walk the parallel contour to obtain the required run, crossing the
  // target edge on its inward normal. Reject bends with pinched shoulders.
  for(let i=0;i<n;i++){
   const a=r[i],b=r[(i+1)%n],span=dist(a,b),v=normals[i];
   if(span<width*1.6)continue;
   for(const fraction of span>p.span*.1?[.27,.5,.73]:[.5]){
    const cross=move(a,direction(a,b),span*fraction),landing=move(cross,v,-lateral);
    const runIn=Math.max(lateral,run*1.02-lateral);
    if(runIn<p.span*1.6)add([move(cross,v,runIn),landing],i,0);
    if(runIn<=lateral)continue;
    for(const step of [-1,1]){
     const ps=[landing,move(cross,v,lateral)];
     let need=run*1.035-2*lateral;
     for(let j=0;j<Math.min(n-1,18)&&need>0;j++){
      m.spend();const end=rim[(i+(step===1?1:0)+j*step+n)%n],here=ps.at(-1);
      const d=dist(here,end);
      if(d<width*1.1)break;
      const part=Math.min(d,Math.max(need,width*1.1));
      ps.push(move(here,direction(here,end),part));need-=part;
     }
     if(need<=0)add(ps.reverse(),i,step);
    }
   }
  }
  cache.set(e,out);return out;
 }
 function link(a,b,incoming,outgoing){
  const d=dist(a,b);
  if(d<width*1.3||d>p.span*.65)return Infinity;
  const v=direction(a,b),u=dot(incoming,v),w=dot(outgoing,v);
  if(u<-.5||w<-.5||obstruction(a,b))return Infinity;
  return d+width*(2-u-w);
 }
 const first=q=>direction(q.start,q.ps[1]),last=q=>direction(q.ps.at(-2),q.end);
 const flip=v=>({x:-v.x,y:-v.y});
 function search(chain,side){
  let frontier=[];
  for(const [level,e] of chain.entries()){
   const next=[];
   for(const q of options(e)){
    const alignment=side*dot(q.normal,axis);
    if(side&&alignment<.1)continue;
    if(!level){
     const approach=move(q.start,first(q),-Math.max(3*width,p.span*.034));
     if(!obstruction(approach,q.start))next.push({cost:q.cost,parts:[q],approach});
     continue;
    }
    let best=null;
    for(const prior of frontier){
     m.spend();
     const prev=prior.parts.at(-1);
     if(prior.cost+q.cost+dist(prev.end,q.start)>=(best?.cost??Infinity))continue;
     const flat=link(prev.end,q.start,last(prev),first(q));
     // Prefer alternating traverses where the ledges permit a hairpin.
     const repeat=q.turn&&prev.turn===q.turn?width*3:0;
     const cost=prior.cost+q.cost+flat+repeat;
     if(cost<(best?.cost??Infinity))best={cost,parts:prior.parts.concat(q),approach:prior.approach};
    }
    if(best)next.push(best);
   }
   frontier=next.sort((a,b)=>a.cost-b.cost).slice(0,64);
   if(!frontier.length)break;
  }
  return frontier;
 }
 function pieces(row){
  const out=[];let start=row.approach;
  for(const q of row.parts){out.push([start,q.start],q.ps);start=q.end;}
  return out;
 }
 const children=e=>bands.filter(b=>b.payload.parentId===e.id);
 const routes=[];
 function explore(chain){
  const more=children(chain.at(-1));
  // A pass through a range reaches the saddle below its summit branches.
  if(more.length&&(!through||more.length===1)){
   for(const child of more)explore([...chain,child]);
   return;
  }
  const up=search(chain,through?1:0);
  if(!through){
   for(const a of up)routes.push({cost:a.cost,parts:pieces(a)});
   return;
  }
  const down=search(chain,-1);
  for(const a of up)for(const b of down){
   m.spend();const u=a.parts.at(-1),v=b.parts.at(-1);
   const across=link(u.end,v.end,last(u),flip(last(v)));
   if(!Number.isFinite(across))continue;
   // Prefer a saddle near the middle over a cheaper skirt around a tip.
   const offset=Math.abs((dot(u.end,along)+dot(v.end,along))/2-center);
   const span=dot(a.approach,axis)-dot(b.approach,axis);
   if(span<width*4)continue;
   const cost=a.cost+b.cost+across+offset*1.6-.64*span;
   if(routes.length>=24&&cost>=routes.at(-1).cost)continue;
   routes.push({cost,parts:[...pieces(a),[u.end,v.end],...pieces(b).reverse().map(ps=>ps.slice().reverse())]});
   routes.sort((x,y)=>x.cost-y.cost);if(routes.length>24)routes.pop();
  }
 }
 explore([bands[0]]);
 const allocation=project.world.allocation.namespaces[0],base=allocation.highWater;
 for(const route of routes.sort((a,b)=>a.cost-b.cost).slice(0,12)){
  const added=[];
  function record(kind,geometry,payload){
   const id='e:'+allocation.namespace+':'+(base+added.length+1);
   added.push({id,kind,origin:'generated',geometry,payload});return id;
  }
  const node=v=>record('junction',{kind:'point',position:{...v,z:0}},{});
  let startId=node(route.parts[0][0]);
  for(const [i,ps] of route.parts.entries()){
   const endId=node(ps.at(-1));
   record('road',{kind:'path',interior:ps.slice(1,-1).map(v=>({...v,z:0}))},{startId,endId,width,rights:'public',class:i%2?(foot?'footRamp':'ramp'):'ordinary'});
   startId=endId;
  }
  const world=project.world,trial={...project,world:{...world,entities:world.entities.concat(added),allocation:{...world.allocation,namespaces:[{...allocation,highWater:base+added.length}]}}};
  try{
   const nodes=new Map(added.map(e=>[e.id,e])),roads=added.filter(e=>e.kind==='road');
   const degrees=nwRoadTerminalDegrees(nodes,m);
   for(let i=0;i<roads.length;i++)for(let j=i+1;j<roads.length;j++)
    nwValidateRoadCorridorContact(roads[i],roads[j],nodes,m,degrees);
   nwValidateGeometry(trial,m);
  }
  catch(error){if(error.diagnostic?.code==='GEOMETRIC_CONFLICT')continue;throw error;}
  project.world=trial.world;
  return true;
 }
 return false;
}
