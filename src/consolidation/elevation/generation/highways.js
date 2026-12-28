// highways · regional-highways.js
import {
  NW_LIMITS, highwayForest, nwAppearanceDocumentCapabilities, nwCreateStructureMeter, nwDiagnosticCodeIs,
  nwGeoBox, nwGeoFail, nwGeometrySegmentsNear, nwGreatSurvey, nwHighwayDistance, nwHighwayPoint,
  nwHighwayWidth, nwIsCandidateRefusal, nwKingdomCenters, nwKingdomLinks, nwSegmentRelation, nwReadGenerationDocument, nwStartGeneration,
} from "mappo:native";
import {
  climbOptions,
} from "../roads/climb-draft.js";
import {
  continuousRoadBand, verifyClimb,
} from "../validation/terrain-occupancy.js";
import {
  nwAutoBridgeExtent,
} from "../bridges/refit.js";
import {
  planningRelief,
} from "../render/plan.js";
import {
  planningSteps,
} from "./topography.js";

export function worldClimbs(){
 const cache=new Map();
 return function(a,b,rise,width,grade,m){
  const x=b.x-a.x,y=b.y-a.y,L=Math.hypot(x,y),need=rise*100/Math.min(25,grade);
  if(L<=width||!rise)return [];
  const key=[L.toFixed(7),need,width].join('/');
  let shapes=cache.get(key);
  if(!shapes){
   const choices=climbOptions({x:0,y:0},{x:L,y:0},Math.max(need,L*1.04),width,m);
   shapes=choices.map(c=>c.interior.map(p=>({t:p.x/L,h:p.y})));
   cache.set(key,shapes);
  }
  return shapes;
 };
}

export function worldBends(a,b,shape){
 const x=b.x-a.x,y=b.y-a.y,L=Math.hypot(x,y);
 return shape.map(({t,h})=>({x:a.x+x*t-y*h/L||0,y:a.y+y*t+x*h/L||0,z:0}));
}

export function acceptsWorldClimb(points,rise,width,grade,band,m){
 try{
  verifyClimb(points,width/2,{bandId:band.id},[band],rise,Math.min(grade,25)/100,reason=>nwGeoFail(reason,'GEOMETRIC_CONFLICT'),m);
  return true;
 }catch(e){
  if(!nwDiagnosticCodeIs(e,'GEOMETRIC_CONFLICT'))throw e;
  return false;
 }
}

export function highwayGraph(grid,world,p,lanes,preference=0,angled=true){
 const shoulders=planningRelief(world.entities);
 const templates=worldClimbs(),faces=new Map(),meter=nwCreateStructureMeter();
 for(const e of world.entities)if(e.kind==='terrainBand'){
  const ring=e.geometry.polygons[0].outer;
  faces.set(e.id,{id:e.id,ring,box:nwGeoBox(ring,meter)});
 }
 const {cols,rows,sites,cells,size}=grid,graph=cells.map(()=>[]),bands=new Map(),edges=[];
 for(const e of planningSteps(world.entities.filter(e=>e.kind==='terrainBand')))bands.set(e.id,e.payload.parentId);
 for(const e of world.entities){
  if(continuousRoadBand(e)||!['terrainBand','waterBody'].includes(e.kind))continue;
  for(const poly of e.geometry.polygons)for(const ring of [poly.outer,...poly.holes]){
   for(const [i,a] of ring.entries()){
    const b=ring[(i+1)%ring.length];
    edges.push({a,b,id:e.id,water:e.kind==='waterBody',l:Math.min(a.x,b.x)-nwHighwayWidth/2,r:Math.max(a.x,b.x)+nwHighwayWidth/2,
     low:Math.min(a.y,b.y)-nwHighwayWidth/2,high:Math.max(a.y,b.y)+nwHighwayWidth/2});
   }
  }
 }
 // A crossing may need both a climb and a deck. Keep the normal
 // single-rim rule, then fit any water independently at full width.
 const waters=world.entities.filter(e=>e.kind==='waterBody');
 function check(points,child){
  const m=nwCreateStructureMeter();
  let cuts=0,wet=false;
  for(let k=1;k<points.length;k++){
   const u=points[k-1],v=points[k];
   for(const e of edges){
    if(e.l>Math.max(u.x,v.x)||e.r<Math.min(u.x,v.x)||e.low>Math.max(u.y,v.y)||e.high<Math.min(u.y,v.y))continue;
    if(!nwGeometrySegmentsNear(u,v,e.a,e.b,nwHighwayWidth/2,m))continue;
    if(e.water){wet=true;continue;}
    if(child!==e.id||nwSegmentRelation(u,v,e.a,e.b,m)!=='cross'||++cuts>1)return false;
   }
  }
  if(child&&cuts!==1)return false;
  return wet?'wet':child?'dry':false;
 }
 function add(i,j,kind,bends=[],rise=0,deck=null){
  const points=[sites[i],...bends,sites[j]];
  const length=points.slice(1).reduce((n,v,k)=>n+nwHighwayDistance(points[k],v),0);
  // The ramp's run already pays for elevation. Avoid charging another
  // whole grid cell for a dry climb when a long contour detour competes.
  const usual=deck?length*3.6+size:kind==='bridge'?length*3+size:
   kind==='ramp'?(angled?length+rise:length*1.6+size):length;
  const cost=preference?length+(usual-length)*(1-preference/100):usual;
  const edge={i,j,kind,bends,length,cost,rise,deck};
  graph[i].push(edge);graph[j].push(edge);return edge;
 }
 function crossing(i,j,dryOnly=false){
  const a=sites[i],b=sites[j],u=cells[i].bandId,v=cells[j].bandId;
  if(u===v){
   if(check([a,b],null))add(i,j,'bridge');
   return;
  }
  const child=bands.get(u)===v?u:bands.get(v)===u?v:null;
  if(!child)return;
  const step=a.height-b.height;
  const rise=shoulders?Math.max(Math.abs(step),Math.abs(step+shoulders(a)-shoulders(b))):Math.abs(step),run=nwHighwayDistance(a,b);
  const radius=nwHighwayWidth/2,face=faces.get(child);
  const options=[];
  function viable(bends){
   if(bends.some(q=>Math.abs(q.x)+radius>p.width/2||Math.abs(q.y)+radius>p.height/2))return;
   const points=[a,...bends,b];
   const surface=check(points,child);
   if(!surface||dryOnly&&surface==='wet'||!acceptsWorldClimb(points,rise,nwHighwayWidth,25,face,meter))return;
   const length=points.slice(1).reduce((sum,q,k)=>sum+nwHighwayDistance(points[k],q),0);
   let deck=null;
   if(surface==='wet'){
    const m=nwCreateStructureMeter();
    try{deck=nwAutoBridgeExtent(points,nwHighwayWidth,waters,m)}
    catch(error){if(nwIsCandidateRefusal(error))return;throw error}
    if(!deck)return;
    // A switchback belongs on a dry approach, never on the span.
    let at=0;
    for(let k=1;k<points.length-1;k++){
     at+=nwHighwayDistance(points[k-1],points[k]);
     if(at>=deck.fromDistance&&at<=deck.toDistance)return;
    }
   }
   options.push({bends,length,deck});
  }
  if(rise<=run*.25)viable([]);
  if(options.length){add(i,j,'ramp',[],rise,options[0].deck);return}
  if(dryOnly)return;
  // Retain the two original contour traverses as fallbacks when a narrower
  // switchback conflicts with another approach at a shared landing.
  const extra=Math.max(size/2,(rise*4-run)/2+1);
  for(const sign of [-1,1]){
   const shift=q=>nwHighwayPoint({x:q.x-sign*(b.y-a.y)*extra/run,y:q.y+sign*(b.x-a.x)*extra/run});
   viable([shift(a),shift(b)]);
  }
  const sides=new Set();
  for(const shape of templates(a,b,rise,nwHighwayWidth,25,meter)){
   const k=Math.sign(shape[0].h)+','+Math.sign(shape[1].h);
   if(sides.has(k))continue;
   const n=options.length;
   viable(worldBends(a,b,shape));
   if(options.length>n)sides.add(k);
   if(sides.size===4)break;
  }
  options.sort((a,b)=>a.length-b.length);
  if(options.length){
   const edge=add(i,j,'ramp',options[0].bends,rise,options[0].deck);
   if(options.length>1)edge.alternative=options.slice(1);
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
   }else if(angled){
    // Try straight climbs normal to oblique rims. Never skip an available
    // landing, wrap a row, or turn a diagonal into a new water crossing.
    let col=x+dx;
    while(!sites[j]&&cells[j].rim&&!cells[j].water&&col+dx>=0&&col+dx<cols&&j+step<cells.length){
     col+=dx;j+=step;
    }
    if(sites[j]&&cells[i].bandId!==cells[j].bandId)crossing(i,j,true);
   }
  }
 }
 return graph;
}

export function highwayStreets(grid,centers,routes,smooth){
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
  let best=e,n=conflicts(e.bends);
  for(const option of e.alternative){
   if(!n)break;
   const count=conflicts(option.bends);
   if(count<n){best={...e,...option};n=count}
  }
  fixed.push(best);
 }
 return fixed;
}

export function nwRegionalHighways(terrain,region,p,lanes=false,tune={},angled=true){
 const grid=nwGreatSurvey(terrain),{centers,links}=region.summary.regionPlan;
 const source=nwReadGenerationDocument(region),world=source.project.world;
 const alternatives=p.formatVersion>=26?[]:null;
 const routes=centers.length>1?highwayForest(highwayGraph(grid,world,p,lanes,tune.crossings,angled),centers,alternatives):[];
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
   if(e.kind==='bridge'||e.deck){
    const span=e.deck??nwAutoBridgeExtent(points,nwHighwayWidth,world.entities.filter(x=>x.kind==='waterBody'),nwCreateStructureMeter(),road);
    if(!span)return null;
    bridges++;
    add('bridgeSpan',{kind:'carrierIntervals',intervals:[{carrierId:road,fromDistance:span.fromDistance,toDistance:span.toDistance}]},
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
 // The root is the first attempt. Split a refused list without
 // rebuilding the same world, retaining successful branches in order.
 let accepted=[];
 let fit;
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
 const primary=accepted.length;
 if(alternatives?.length&&!limited){
  const extra=nwKingdomLinks(centers,accepted,alternatives,tune.links);
  if(extra.length){
   const joined=accepted.concat(extra),trial=attempt(joined);
   if(trial){fit=trial;accepted=joined;}
   else if(!limited&&extra.length>1)for(const r of extra){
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
 if(angled&&disconnected.length&&!limited&&routes.length!==primary){
  // Individually valid climbs can compete for one landing. Retain a
  // more connected axial layout if the full network rejects the trial.
  const axial=nwRegionalHighways(terrain,region,p,lanes,tune,false);
  if(axial.summary.highways.disconnected.length<disconnected.length)return axial;
 }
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
