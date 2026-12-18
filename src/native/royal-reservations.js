import {nwWaterfront} from './waterfront.js';
// RGEO-09A. Plan on a detached street graph before nwStreetSites assigns
// any valley frontage. Rebuild the draft if the graph expands.
import {nwEmptyProject,nwCreateStructureMeter,nwPlanAddresses} from './engine/world-structure.js';
import {nwValidateRelationships} from './engine/world-relationships.js';
import {nwGeometryPathHitsPolygons} from './engine/world-geometry.js';
import {nwSettleShelves} from './terraces.js';

export function nwReserveClimbs(land,input,q,needs,seed,memo=null){
 const {route,dry,expand}=land;
 const key=p=>p.x+','+p.y;
 let network,draft,extend,baseEdges,baseNodes;
 function reserve(){
  if(q.waterfront){network.edges.length=baseEdges;network.nodes.length=baseNodes;}
  const project=nwEmptyProject(input.worldNamespace,input.allocationNamespace,input.name);
  const w=project.world,ns=w.allocation.namespaces[0];
  const emit=(kind,geometry,payload={})=>{
   const id='e:'+ns.namespace+':'+(++ns.highWater);
   w.entities.push({kind,id,geometry,payload,origin:'generated'});return id;
  };
  const xyz=({x,y})=>({x:x||0,y:y||0,z:0});
  // Temporary owner only. The real settlement and junctions retain their IDs.
  const owner=emit('settlement',{kind:'area',z:0,polygons:[{outer:[{x:-1,y:-1},{x:1,y:-1},{x:1,y:1},{x:-1,y:1}],holes:[]}]});
  const ids=new Map(network.nodes.map(p=>[p.key,emit('junction',{kind:'point',position:xyz(p)})]));
  for(const e of network.edges)emit('road',{kind:'path',interior:e.interior.map(xyz)},
   {startId:ids.get(e.a.key),endId:ids.get(e.b.key),width:e.width,class:'ordinary',rights:'public'});
  land.finish(project);
  w.allocation=structuredClone(w.allocation);
  // The competing waterfront strategies can ask for identical upper
  // streets. Compare the entire ordered temporary graph, including the
  // terrain and water, independently of its transient address prefix.
  const identity=memo&&JSON.stringify([w.entities,needs,seed,q.spanX,q.spanY,q.rise,
   q.roadGrade,q.sharedClimbs,q.repairGaps,q.mountainLinks,q.rebuilding,q.gather,
   q.consolidate,q.reform,q.search?.ascent,q.search?.separate,q.reclaimYards,
   q.architectShelves,q.inhabitedValley,q.fittedFrontage,q.livingStreets])
   .replaceAll('e:'+ns.namespace+':','e:');
  const saved=memo?.get(identity);
  if(saved){
   // Restore the pre-frontage proposal. The normal address remapper below
   // binds the detached roads to this draft's actual bands and junctions.
   draft=structuredClone(saved.before);
   const proposal=draft;
   proposal.plan.populate=()=>{
    const {world,districts}=structuredClone(saved.after);
    Object.assign(proposal.w,world);
    proposal.result.districts=districts;
   };
   if(q.waterfront)land.quay=nwWaterfront(draft,network,q,extend);
   return;
  }
  const survey=land.survey.finish(w).after;
  function propose(copy,settings){
   const plan={base:copy.world.entities.length};
   const result=nwSettleShelves(copy,settings,survey,needs,seed,plan);
   return {w:copy.world,plan,owner,result};
  }
  // Rebuilt slopes compete against an already admitted town. Try the
  // shared climbs with in-place repair directly. Do not repeat the same
  // route search in three different drafts of the alternate terrain.
  draft=q.rebuilding?propose(project,{...q,repairPass:true}):
   propose(q.sharedClimbs?structuredClone(project):project,q);
  const primary=draft.result;
  if(q.sharedClimbs){
   // Keep a complete placement ahead of a partial plan. Compare only
   // detached proposals, before the valley has selected any lots.
   const missing=r=>r.unmet.summit+r.unmet.terrace;
   const measure=d=>d.result.climb=traceClimbs(d.w,d.plan.base,d.result.districts,q.mountainLinks);
   const b=draft.result;
   measure(draft);
   if(!q.rebuilding&&(b.routes.homes<needs.summit+needs.terrace||!b.climb.homes&&b.districts.length>1)){
    const alternate=propose(q.repairGaps?structuredClone(project):project,{...q,sharedClimbs:false});
    const a=alternate.result;
    measure(alternate);
    if(missing(a)<missing(b)||missing(a)===missing(b)&&
     (a.routes.homes>b.routes.homes||a.routes.homes===b.routes.homes&&a.climb.homes>b.climb.homes))draft=alternate;
   }
  }
  if(q.repairGaps){
   const first=draft.result,before=first.routes.homes;
   const target=needs.terrace+needs.summit;
   let search=q.rebuilding?first.search:null;
   if(q.rebuilding&&before<target)throw Error('Rebuilt slopes have insufficient connected frontage.');
   if(before<target){
    const candidate=propose(project,{...q,sharedClimbs:first===primary,repairPass:true});
    const next=candidate.result;
    search=next.search;
    // Only accept a complete draft comparison, never trade ground types.
    if(next.unmet.terrace<=first.unmet.terrace&&next.unmet.summit<=first.unmet.summit&&next.routes.homes>before){
     next.climb=traceClimbs(candidate.w,candidate.plan.base,next.districts,q.mountainLinks);
     draft=candidate;
    }
   }
   if(q.waterfront)land.quay=nwWaterfront(draft,network,q,extend);
   const selected=draft.result;
   selected.repair={before,after:selected.routes.homes,gain:selected.routes.homes-before,
    isolated:selected.districts.filter(d=>!d.connected).reduce((s,d)=>s+d.homes,0),
    shortage:selected.unmet.summit+selected.unmet.terrace,search};
   if(memo){
    const {w:world,owner,plan}=draft,{base,corridors,populate}=plan;
    const before=structuredClone({w:world,owner,result:selected,plan:{base,corridors}});
    plan.populate=()=>{
     populate();
     const after=structuredClone({world,districts:selected.districts});
     memo.set(identity,{before,after});
    };
   }
  }
 }
 land.route=(net,b,m)=>{route(net,b,m);network=net;extend=!b;baseNodes=net.nodes.length;baseEdges=net.edges.length;reserve()};
 land.expand=()=>{expand();reserve()};
 // A flared rear yard may reach past the initial 13 m site buffer.
 // Separate only conflicting claims before architecture is fitted. The
 // tangent plane at the closest approach keeps the protected core intact.
 if(q.inhabitedValley)land.trimApproach=(s,clip,m)=>{
  for(const path of draft.plan.corridors)for(let i=1;i<path.length;i++){
   m.spend();
   const a=path[i-1],b=path[i],u=b.x-a.x,v=b.y-a.y;
   const t=Math.max(0,Math.min(1,((s.x-a.x)*u+(s.y-a.y)*v)/(u*u+v*v)));
   const x=a.x+t*u,y=a.y+t*v,dx=x-s.x,dy=y-s.y,d=Math.hypot(dx,dy);
   if(d>22||!nwGeometryPathHitsPolygons([a,b],1.20001,[{outer:s.ring,holes:[]}],m))continue;
   clip(s,dx/d,dy/d,(x*dx+y*dy)/d-1.42);
  }
 };
 land.dry=s=>{
  if(!dry(s))return false;
  // As for the river envelope, protect the complete candidate lot and
  // its entrance. The final exact parcel check below is independent.
  for(const ps of draft.plan.corridors)for(let i=1;i<ps.length;i++){
   const a=ps[i-1],b=ps[i],x=b.x-a.x,y=b.y-a.y;
   const t=Math.max(0,Math.min(1,((s.x-a.x)*x+(s.y-a.y)*y)/(x*x+y*y)));
   if((s.x-a.x-t*x)**2+(s.y-a.y-t*y)**2<=13*13){draft.result.reservations.blocked++;return false}
  }
  return true;
 };
 return project=>{
  const {plan,w,owner,result}=draft,world=project.world;
  if(q.waterfront)result.waterfront=land.quay.report(world);
  plan.populate();
  const extra=w.entities.slice(plan.base),records=extra.concat(w.relations);
  const allocation=nwPlanAddresses(world.allocation,input.allocationNamespace,records.map((_,i)=>'reserved:'+i));
  const ids=new Map(records.map((e,i)=>[e.id,allocation.addresses[i].id]));
  ids.set(owner,world.entities.find(e=>e.kind==='settlement').id);
  const points=new Map(world.entities.filter(e=>e.kind==='junction').map(e=>[key(e.geometry.position),e.id]));
  const bands=world.entities.filter(e=>e.kind==='terrainBand');
  let k=0;
  for(const e of w.entities.slice(0,plan.base)){
   if(e.kind==='junction')ids.set(e.id,points.get(key(e.geometry.position)));
   if(e.kind==='terrainBand')ids.set(e.id,bands[k++].id);
  }
  const remap=x=>JSON.parse(JSON.stringify(x,(_,v)=>typeof v==='string'&&ids.has(v)?ids.get(v):v));
  const trial={...world,entities:world.entities.concat(remap(extra)),relations:world.relations.concat(remap(w.relations)),allocation:allocation.allocation};
  const lots=trial.entities.filter(e=>e.kind==='parcel').map(e=>{
   const ring=e.geometry.polygons[0].outer,x=ring.map(p=>p.x),y=ring.map(p=>p.y);
   return {polys:e.geometry.polygons,l:Math.min(...x)-1.2,h:Math.max(...x)+1.2,b:Math.min(...y)-1.2,t:Math.max(...y)+1.2};
  });
  const m=nwCreateStructureMeter();
  for(const ps of plan.corridors){
   const xs=ps.map(p=>p.x),ys=ps.map(p=>p.y);
   const l=Math.min(...xs),h=Math.max(...xs),b=Math.min(...ys),t=Math.max(...ys);
   for(const lot of lots)if(lot.l<=h&&lot.h>=l&&lot.b<=t&&lot.t>=b&&nwGeometryPathHitsPolygons(ps,1.2,lot.polys,m))
    throw Error('A parcel occupies a reserved mountain approach. Try another site.');
  }
  nwValidateRelationships({...project,world:trial},nwCreateStructureMeter(),{strictConnectivity:true});
  Object.assign(world,trial);
  return remap(result);
 };
}

// Trace the new tree back to its valley roots by junction identity.
// Each accepted chain attaches to the live network at exactly one end.
function traceClimbs(w,base,districts,trace){
 const map=new Map(w.entities.map(e=>[e.id,e])),links=new Map(),parent=new Map();
 const queue=[];
 for(const e of w.entities.slice(0,base))if(e.kind==='junction'){
  queue.push(e.id);parent.set(e.id,null);
 }
 for(const e of w.entities.slice(base))if(e.kind==='road'&&e.payload.rights==='public'){
  const {startId:a,endId:b}=e.payload;
  for(const [u,v] of [[a,b],[b,a]]){
   if(!links.has(u))links.set(u,[]);
   links.get(u).push({to:v,road:e});
  }
 }
 for(const u of queue)for(const {to,road} of links.get(u)??[])if(!parent.has(to)){
  parent.set(to,{u,road});queue.push(to);
 }
 const usage=new Map(),forks=[];
 let homes=0;
 for(const j of queue)if(parent.get(j)&&links.get(j)?.length>=3)forks.push(map.get(j).geometry.position);
 for(const d of districts){
  const {startId,endId}=map.get(d.road).payload;
  let j=parent.get(startId)?.road.id===d.road?endId:startId;
  if(d.connected!==parent.has(j))throw Error('Unverified mountain branch');
  d.climbs=[];
  if(trace&&d.connected)d.descent=[d.road];
  while(parent.get(j)){
   const {u,road}=parent.get(j);
   if(trace)d.descent.push(road.id);
   if(road.payload.class==='ramp'){
    d.climbs.push(road.id);
    if(!usage.has(road.id))usage.set(road.id,{id:road.id,point:map.get(j).geometry.position,streets:0,homes:0});
    const item=usage.get(road.id);item.streets++;item.homes+=d.homes;
   }
   j=u;
  }
 }
 const shared=[...usage.values()].filter(r=>r.streets>1);
 for(const d of districts)if(d.climbs.some(id=>usage.get(id).streets>1))homes+=d.homes;
 return {shared,homes,forks};
}
