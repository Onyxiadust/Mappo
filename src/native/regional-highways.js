import {nwAppearanceDocumentCapabilities} from './engine/preview-host.js';
// Reformation VI. Trace full-width public approaches on the unchanged
// regional survey. Keep the planning chords out of the native road graph.
import {nwKingdomLinks,nwKingdomCenters} from './regional-centers.js';
import {nwGreatSurvey} from './great-survey.js';
import {nwStartGeneration} from './generation-foundation.js';
import {nwGeometrySegmentsNear,nwSegmentRelation} from './engine/world-geometry.js';
import {NW_LIMITS,nwCreateStructureMeter} from './engine/world-structure.js';
import {nwDiagnosticCodeIs,nwIsCandidateRefusal} from './engine/world-diagnostic.js';

const nwHighwayWidth=5;
const nwHighwayPoint=p=>({x:p.x||0,y:p.y||0,z:0});
// Use the same arithmetic on every engine. A last-bit difference in
// hypot can reorder otherwise tied branches in the route search.
const nwHighwayDistance=(a,b)=>{const x=a.x-b.x,y=a.y-b.y;return Math.sqrt(x*x+y*y);};

function highwayGraph(grid,world,p,lanes,preference=0){
 const {cols,rows,sites,cells,size}=grid,graph=cells.map(()=>[]),bands=new Map(),edges=[];
 for(const e of world.entities){
  if(e.kind==='terrainBand')bands.set(e.id,e.payload.parentId);
  else if(e.kind!=='waterBody')continue;
  for(const poly of e.geometry.polygons)for(const ring of [poly.outer,...poly.holes]){
   for(const [i,a] of ring.entries()){
    const b=ring[(i+1)%ring.length];
    edges.push({a,b,id:e.id,water:e.kind==='waterBody',l:Math.min(a.x,b.x)-nwHighwayWidth/2,r:Math.max(a.x,b.x)+nwHighwayWidth/2,
     low:Math.min(a.y,b.y)-nwHighwayWidth/2,high:Math.max(a.y,b.y)+nwHighwayWidth/2});
   }
  }
 }
 // A ramp crosses exactly its own parent rim once. A bridge must
 // actually meet water and stay on one support for its entire length.
 function check(points,child){
  const m=nwCreateStructureMeter();
  let cuts=0,wet=false;
  for(let k=1;k<points.length;k++){
   const u=points[k-1],v=points[k];
   for(const e of edges){
    if(e.l>Math.max(u.x,v.x)||e.r<Math.min(u.x,v.x)||e.low>Math.max(u.y,v.y)||e.high<Math.min(u.y,v.y))continue;
    if(!nwGeometrySegmentsNear(u,v,e.a,e.b,nwHighwayWidth/2,m))continue;
    if(!child&&e.water){wet=true;continue;}
    if(child!==e.id||nwSegmentRelation(u,v,e.a,e.b,m)!=='cross'||++cuts>1)return false;
   }
  }
  return child?cuts===1:wet;
 }
 function add(i,j,kind,bends=[],rise=0){
  const points=[sites[i],...bends,sites[j]];
  const length=points.slice(1).reduce((n,v,k)=>n+nwHighwayDistance(points[k],v),0);
  const usual=length*(kind==='bridge'?3:kind==='ramp'?1.6:1)+(kind==='road'?0:size);
  const cost=preference?length+(usual-length)*(1-preference/100):usual;
  const edge={i,j,kind,bends,length,cost,rise};
  graph[i].push(edge);graph[j].push(edge);return edge;
 }
 function crossing(i,j){
  const a=sites[i],b=sites[j],u=cells[i].bandId,v=cells[j].bandId;
  if(u===v){
   if(check([a,b],null))add(i,j,'bridge');
   return;
  }
  const child=bands.get(u)===v?u:bands.get(v)===u?v:null;
  if(!child)return;
  const rise=Math.abs(a.height-b.height),run=nwHighwayDistance(a,b);
  if(rise<=run*.25&&check([a,b],child)){add(i,j,'ramp',[],rise);return;}
  // Add the missing run along the contour, crossing on the returning
  // leg of a hairpin. Test both sides and keep both viable alternatives.
  const extra=Math.max(size/2,(rise*4-run)/2+1);
  let ramp;
  for(const sign of [-1,1]){
   const shift=q=>nwHighwayPoint({x:q.x-sign*(b.y-a.y)*extra/run,y:q.y+sign*(b.x-a.x)*extra/run});
   const bends=[shift(a),shift(b)];
   if(bends.some(q=>Math.abs(q.x)+nwHighwayWidth/2>p.width/2||Math.abs(q.y)+nwHighwayWidth/2>p.height/2))continue;
   if(!check([a,...bends,b],child))continue;
   if(!ramp)ramp=add(i,j,'ramp',bends,rise);
   else ramp.alternative=bends;
  }
 }
 for(const a of sites){
  if(!a)continue;
  const i=a.i,x=i%cols,y=Math.floor(i/cols);
  for(const [dx,dy] of [[1,0],[0,1],[1,1],[-1,1]]){
   if(x+dx<0||x+dx>=cols||y+dy>=rows)continue;
   const step=dy*cols+dx;
   let j=i+step;
   if(sites[j]){
    if(!dx||!dy||!lanes&&sites[i+dx]&&sites[i+cols])add(i,j,'road');
   }else if(!dx||!dy){
    while(!sites[j]&&(dx?j%cols<cols-1:j+cols<cells.length))j+=step;
    if(sites[j])crossing(i,j);
   }
  }
 }
 return graph;
}

// A dry patch alone may not have room for all the hamlets. Group
// patches only across candidate crossings that pass the road survey.
// Final routes still require full native admission.
export function nwReachableSites(terrain,p){
 const grid=nwGreatSurvey(terrain);
 const world=JSON.parse(new TextDecoder().decode(terrain.bytes)).project.world;
 const graph=highwayGraph(grid,world,p,true),seen=new Set();
 let largest=new Set();
 for(const s of grid.sites){
  if(!s||seen.has(s.i))continue;
  const group=new Set([s.i]);
  for(const i of group){
   seen.add(i);
   for(const e of graph[i])group.add(e.i===i?e.j:e.i);
  }
  if(group.size>largest.size)largest=group;
 }
 return largest;
}

// Simultaneous shortest paths from every center. Join the least-cost
// neighboring trees and share their approaches all the way to a fork.
function highwayForest(graph,centers,alternatives){
 const owner=[],cost=[],prev=[],open=[],done=new Set(),meet=[];
 function offer(i,d,id,via){
  if(d>=(cost[i]??Infinity))return;
  owner[i]=id;cost[i]=d;prev[i]=via;
  let k=open.length;
  while(k&&open[(k-1)>>1].d>d){open[k]=open[(k-1)>>1];k=(k-1)>>1;}
  open[k]={i,d};
 }
 for(const c of centers)offer(c.i,0,c.id,null);
 while(open.length){
  const {i,d}=open[0],tail=open.pop();
  if(open.length){
   let k=0;
   while(2*k+1<open.length){
    let j=2*k+1;
    if(j+1<open.length&&open[j+1].d<open[j].d)j++;
    if(open[j].d>=tail.d)break;
    open[k]=open[j];k=j;
   }
   open[k]=tail;
  }
  if(done.has(i))continue;
  done.add(i);
  for(const edge of graph[i]){
   const j=edge.i===i?edge.j:edge.i;
   if(!done.has(j))offer(j,d+edge.cost,owner[i],{i,edge});
   else if(owner[i]!==owner[j])meet.push({edge,cost:d+edge.cost+cost[j]});
  }
 }
 const parent=new Map();
 function root(i){while(parent.has(i)){const j=parent.get(i);if(parent.has(j))parent.set(i,parent.get(j));i=j;}return i;}
 const routes=[],pairs=new Set();
 for(const {edge,cost} of meet.sort((a,b)=>a.cost-b.cost)){
  const from=owner[edge.i],to=owner[edge.j],a=root(from),b=root(to);
  const key=Math.min(from,to)+'/'+Math.max(from,to);
  if(a===b&&(!alternatives||pairs.has(key)))continue;
  pairs.add(key);
  if(a!==b)parent.set(b,a);
  const path=[edge];
  for(let i of [edge.i,edge.j])while(prev[i]){path.push(prev[i].edge);i=prev[i].i;}
  (a===b?alternatives:routes).push({from,to,path,cost});
 }
 return routes;
}

function highwayStreets(grid,centers,routes,smooth){
 const {sites,cols,size}=grid,terminals=new Set(centers.map(c=>c.i));
 const selected=new Set(),adj=new Map(),streets=[];
 function connect(i,j){if(!adj.has(i))adj.set(i,[]);adj.get(i).push(j);}
 for(const route of routes)for(const e of route.path){
  if(selected.has(e))continue;
  selected.add(e);
  if(e.kind==='road'){connect(e.i,e.j);connect(e.j,e.i);}
  else{streets.push(e);terminals.add(e.i);terminals.add(e.j);}
 }
 for(const [i,list] of adj)if(list.length!==2)terminals.add(i);
 // Keep shortcuts within a continuous strip of clear survey cells.
 // The native editor rechecks all actual bends, widths and contacts.
 function visible(i,j){
  const a=sites[i],b=sites[j],n=Math.ceil(nwHighwayDistance(a,b)/(size/4));
  for(let k=0;k<=n;k++){
   const x=(a.x+(b.x-a.x)*k/n-grid.x)/size,y=(a.y+(b.y-a.y)*k/n-grid.y)/size;
   const margin=nwHighwayWidth/(2*size)+.125;
   for(const u of [Math.floor(x-margin),Math.floor(x+margin)])
    for(const v of [Math.floor(y-margin),Math.floor(y+margin)])if(sites[u+cols*v]?.patch!==a.patch)return false;
  }
  return true;
 }
 for(const start of terminals)for(const first of adj.get(start)??[]){
  const chain=[start,first];
  while(!terminals.has(chain.at(-1)))chain.push(adj.get(chain.at(-1)).find(i=>i!==chain.at(-2)));
  if(start>chain.at(-1))continue;
  const points=[start];
  for(let k=0;k<chain.length-1;){
   let end=k+1;
   if(smooth){
    while(end+1<chain.length&&visible(chain[k],chain[end+1]))end++;
   }else while(end+1<chain.length&&chain[end+1]-chain[end]===chain[k+1]-chain[k])end++;
   points.push(chain[end]);k=end;
  }
  for(let k=0;k<points.length-1;k+=NW_LIMITS.path-1){
   const ids=points.slice(k,k+NW_LIMITS.path);
   streets.push({i:ids[0],j:ids.at(-1),kind:'road',bends:ids.slice(1,-1).map(i=>nwHighwayPoint(sites[i]))});
  }
 }
 // A shared landing must not send successive hairpins back along
 // the same leg. Choose the side with fewer conflicts against the
 // actual approach geometry before native admission.
 const line=e=>[sites[e.i],...e.bends,sites[e.j]];
 const fixed=streets.filter(e=>!e.alternative);
 for(const e of streets.filter(e=>e.alternative)){
  function conflicts(bends){
   const next=line({...e,bends}),m=nwCreateStructureMeter();
   let n=0;
   for(const prior of fixed){
    const old=line(prior);
    for(let i=1;i<next.length;i++)for(let j=1;j<old.length;j++){
     const a=next[i-1],b=next[i],c=old[j-1],d=old[j];
     if(a===c||a===d||b===c||b===d){
      const u=a===c||a===d?a:b,v=u===a?b:a,w=u===c?d:c;
      if((v.x-u.x)*(w.x-u.x)+(v.y-u.y)*(w.y-u.y)>.88*nwHighwayDistance(u,v)*nwHighwayDistance(u,w))n++;
     }else if(nwGeometrySegmentsNear(a,b,c,d,nwHighwayWidth,m))n++;
    }
   }
   return n;
  }
  const n=conflicts(e.bends);
  fixed.push(n&&conflicts(e.alternative)<n?{...e,bends:e.alternative}:e);
 }
 return fixed;
}

export function nwRegionalHighways(terrain,region,p,lanes=false,tune={}){
 const grid=nwGreatSurvey(terrain),{centers,links}=region.summary.regionPlan;
 const source=JSON.parse(new TextDecoder().decode(region.bytes)),world=source.project.world;
 const alternatives=p.formatVersion>=26?[]:null;
 const routes=centers.length>1?highwayForest(highwayGraph(grid,world,p,lanes,tune.crossings),centers,alternatives):[];
 const pipeline=nwStartGeneration('landscape',p);
 function build(routes,smooth){
  const streets=highwayStreets(grid,centers,routes,smooth);
  // On narrow shelves retain orthogonal approaches and enough depth
  // for a cottage beside the road. Crossings retain full deck width.
  const hamlets=new Set(centers.filter(c=>c.compact).map(c=>c.i));
  const ns={...world.allocation.namespaces[0]},entities=world.entities.slice(),nodes=new Map();
  function add(kind,geometry,payload){
   const id='e:'+ns.namespace+':'+(++ns.highWater);
   entities.push({id,kind,geometry,payload,origin:'generated'});return id;
  }
  function node(i){
   if(!nodes.has(i))nodes.set(i,add('junction',{kind:'point',position:nwHighwayPoint(grid.sites[i])},{}));
   return nodes.get(i);
  }
  let approaches=0,bridges=0,ramps=0,switchbacks=0,maxGrade=0,length=0;
  for(const e of streets){
   const startId=node(e.i),endId=node(e.j),points=[grid.sites[e.i],...e.bends,grid.sites[e.j]];
   const narrow=lanes&&e.kind==='road'&&(hamlets.has(e.i)||hamlets.has(e.j));
   if(narrow)approaches++;
   const road=add('road',{kind:'path',interior:e.bends},{startId,endId,width:narrow?2.4:nwHighwayWidth,rights:'public',class:e.kind==='ramp'?'ramp':'ordinary'});
   for(let i=1;i<points.length;i++)length+=nwHighwayDistance(points[i-1],points[i]);
   if(e.kind==='ramp'){
    ramps++;if(e.bends.length)switchbacks++;
    maxGrade=Math.max(maxGrade,100*e.rise/e.length);
   }
   if(e.kind==='bridge'){
    bridges++;
    add('bridgeSpan',{kind:'carrierIntervals',intervals:[{carrierId:road,fromDistance:0,toDistance:e.length}]},
     {name:'Regional crossing',deckWidth:nwHighwayWidth});
   }
  }
  if(entities.length>NW_LIMITS.entities)return null;
  const trial={...world,entities,allocation:{...world.allocation,namespaces:[ns]}};
  const {bytes,view,planning}=pipeline.admit(nwAppearanceDocumentCapabilities({...source,project:{...source.project,world:trial}},nwCreateStructureMeter()));
  return {bytes,plan:view.plan,planning,streets,metrics:{roads:streets.length,...(lanes?{approaches}:{}),bridges,ramps,switchbacks,maxGrade,length}};
 }
 let limited=false;
 function attempt(list){
  for(const smooth of (lanes?[false]:[true,false])){
   try{const result=build(list,smooth);if(result)return result;limited=true;}
   catch(e){
    if(nwDiagnosticCodeIs(e,'RESOURCE_EXHAUSTED'))limited=true;
    else if(!nwIsCandidateRefusal(e))throw e;
   }
  }
 }
 let accepted=routes,fit=routes.length&&attempt(routes);
 if(!fit){
  accepted=[];
  // Retain valid branches even if one approach conflicts. Stop on a
  // native capacity failure rather than repeatedly retrying a full map.
  function recover(list){
   if(!list.length)return;
   limited=false;
   const result=attempt(accepted.concat(list));
   if(result){accepted.push(...list);fit=result;return;}
   if(list.length===1)return;
   const k=list.length>>1;
   recover(list.slice(0,k));if(!limited)recover(list.slice(k));
  }
  recover(routes);
 }
 const primary=accepted.length;
 if(alternatives?.length&&!limited){
  const extra=nwKingdomLinks(centers,accepted,alternatives,tune.links);
  if(extra.length){
   const joined=accepted.concat(extra),trial=attempt(joined);
   if(trial){fit=trial;accepted=joined;}
   else if(!limited)for(const r of extra){
    const list=accepted.concat(r),branch=attempt(list);
    if(branch){fit=branch;accepted=list;}
    if(limited)break;
   }
  }
 }
 const graph=centers.map(()=>[]);
 for(const {from,to} of accepted){graph[from-1].push(to);graph[to-1].push(from);}
 const group=[];
 for(const c of centers)if(!group[c.id]){
  const q=new Set([c.id]);
  for(const i of q){group[i]=c.id;for(const j of graph[i-1])q.add(j);}
 }
 const disconnected=centers.filter(c=>group[c.id]!==1).map(c=>c.id);
 const unresolved=links.filter(l=>group[l.from]!==group[l.to]).map(l=>[l.from,l.to]);
 const reason=!disconnected.length?'':limited?'Native capacity reached.':routes.length!==primary?
  'Some approaches failed native clearance checks.':'No viable surveyed crossing or climb for every group.';
 const metrics=fit?.metrics??{roads:0,bridges:0,ramps:0,switchbacks:0,maxGrade:0,length:0};
 const regional=alternatives?{regionPlan:{...region.summary.regionPlan,centers:nwKingdomCenters(centers,fit?.streets??[],grid,group)}}:{};
 if(regional.regionPlan&&p.regionPlan.town==='living'){
  for(const c of regional.regionPlan.centers){
   c.identity=c.height>0?'Mountain fortress':c.purpose==='Waterfront'?'Fishing village':
    c.purpose==='Crossroads'||c.purpose==='Market'||c.role==='Capital'?'Trading city':'Farming village';
  }
 }
 const highways={...metrics,...(alternatives?{additional:accepted.length-primary,components:new Set(group.slice(1)).size}:{}),connected:centers.length-disconnected.length,disconnected,unresolved,reason};
 return {...region,...(fit?{bytes:fit.bytes,plan:fit.plan,planning:fit.planning}:{}),recipe:p,summary:{...region.summary,...regional,routeMetres:metrics.length,ramps:metrics.ramps,bridges:metrics.bridges,highways}};
}
