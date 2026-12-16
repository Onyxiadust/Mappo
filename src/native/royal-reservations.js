// RGEO-09A. Plan on a detached street graph before nwStreetSites assigns
// any valley frontage. Rebuild the draft if the graph expands.
import {nwEmptyProject,nwCreateStructureMeter,nwPlanAddresses} from './engine/world-structure.js';
import {nwValidateRelationships} from './engine/world-relationships.js';
import {nwGeometryPathHitsPolygons} from './engine/world-geometry.js';
import {nwSettleShelves} from './terraces.js';

export function nwReserveClimbs(land,input,q,needs,seed){
 const {route,dry,expand}=land;
 const key=p=>p.x+','+p.y;
 let network,draft;
 function reserve(){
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
  const plan={base:w.entities.length};
  const result=nwSettleShelves(project,q,land.survey.finish(w).after,needs,seed,plan);
  draft={w,plan,owner,result};
 }
 land.route=(net,b,m)=>{route(net,b,m);network=net;reserve()};
 land.expand=()=>{expand();reserve()};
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
