// placement · parcels
import {
  commercialRoles,
} from "../../decorations/placement/markets.js";
import {
  craftPlans,
} from "../../decorations/placement/workshops.js";
import {
  estateRole,
} from "../../decorations/placement/estate.js";
import {
  fitLife,
} from "../../decorations/placement/legacy-detail.js";
import {
  fitParcelFences,
} from "../../decorations/placement/fences.js";
import {
  fitParcelGarden,
} from "../../decorations/placement/gardens.js";
import {
  nwDiversityWord, nwEstateBounds, nwEstateNear, nwGeometryPointLocation,
} from "mappo:native";
import {
  placeHousehold,
} from "./households.js";

export function placeYards({add, appearance, bins, clear, context, eligible, fences, gardens, labels, large, life, lots, m, occupy, owners, pathsById, plants, rate, visit}){
 // Replay one pass at a time, in the original lot order. Insert its
 // reservations before evaluating the next lot, including on a hit.
 const cache=rate&&owners.replay;
 let capture=null;
 function reserve(p){
  if(capture)capture.points.push(p);
  occupy(p);
 }
 const space={owners,labels,context,rate,occupy:reserve,pathsById,clear};
 // Read ordinary parcel finishes so Studio and a reopened archive agree.
 const courts=new Map();
 for(const o of appearance?.objects??[]){
  const surface=o.settings.surfaces?.['ground.parcel'];
  if(surface?.color==='#bfbe93ff'&&surface.variation===1)courts.set(o.targetId,1);
  if(surface?.color==='#bba478ff'&&surface.variation===.38)courts.set(o.targetId,-1);
 }
 function sameLine(a,b){
  if(a===b)return true;
  if(!a||!b||a.length!==b.length)return false;
  for(let i=0;i<a.length;i++)if(a[i].x!==b[i].x||a[i].y!==b[i].y)return false;
  return true;
 }
 function sameShape(a,b){
  return sameLine(a.outer,b.outer)&&a.holes.length===b.holes.length&&a.holes.every((h,i)=>sameLine(h,b.holes[i]));
 }
 function sameObstacle(a,b){
  const x=a.bounds,y=b.bounds;
  if(x.left!==y.left||x.right!==y.right||x.top!==y.top||x.bottom!==y.bottom||
     a.pad!==b.pad||a.rim!==b.rim)return false;
  if(a.center||b.center)return a.center&&b.center&&a.center.x===b.center.x&&a.center.y===b.center.y;
  if(a.line||b.line)return sameLine(a.line,b.line);
  return sameShape(a.ps[0],b.ps[0]);
 }
 // A long river can span hundreds of parcels. Only reuse across an
 // edit if all changed edges (both poses, including the closing edge)
 // are on one side of the lot plus the 18 m shore test. The enclosed
 // difference then cannot change containment, clearance or shore status.
 function distantBank(a,b,box){
  if(!a.water||!b.water||a.buildingId!==b.buildingId)return false;
  const from=a.ps[0],to=b.ps[0],x=from.outer,y=to.outer;
  if(x.length!==y.length||from.holes.length!==to.holes.length||
     !from.holes.every((h,i)=>sameLine(h,to.holes[i])))return false;
  let left=Infinity,right=-Infinity,bottom=Infinity,top=-Infinity;
  for(let i=0;i<x.length;i++){
   if(x[i].x===y[i].x&&x[i].y===y[i].y)continue;
   for(const ring of [x,y])for(let j=i-1;j<=i+1;j++){
    const p=ring[(j+x.length)%x.length];
    left=Math.min(left,p.x);right=Math.max(right,p.x);
    bottom=Math.min(bottom,p.y);top=Math.max(top,p.y);
   }
  }
  return left>box.right+18||right<box.left-18||bottom>box.top+18||top<box.bottom-18;
 }
 function equivalent(a,b,box){
  return a.house===b.house&&a.water===b.water&&a.street===b.street&&a.access===b.access&&
   a.buildingId===b.buildingId&&a.center?.appearance?.key===b.center?.appearance?.key&&
   (sameObstacle(a,b)||distantBank(a,b,box));
 }
 function restore(record,owner){
  for(const plant of record.plants)plants.push(plant);
  for(const garden of record.gardens)gardens.push(garden);
  for(const run of record.fences){
   fences.push(run);
   add(nwEstateBounds([run.a,run.b],m),.66,{line:[run.a,run.b],pad:.66});
  }
  for(const row of record.rows)owner.rows.push(row);
  for(const point of record.points)occupy(point);
 }
 for(const boundary of rate?[false,true,'details']:life?[false,true,'life']:fences?[false,true]:[false]){
 if(boundary==='life'||boundary==='details'){
  for(const f of fences)for(const p of f.leaves??[])occupy({...p,radius:.33});
  // Saved rows replace their own parcel after the deterministic survey.
 }
 for(const lot of lots){
  const land=lot.polygons;
  if(land.length!==1)continue;
  const ring=land[0].outer,box=nwEstateBounds(ring,m);
  const seed=Number(lot.id.split(':').at(-1))>>>0;
  const roll=k=>nwDiversityWord(seed,'parcels','yard',String(k))/4294967296;
  const quality=courts.get(lot.id)??0;
  const density=roll('density')+.12*quality,decorate=gardens&&roll('bloom')<.58+.27*quality;
  if(rate&&(owners.get(lot.id)?.saved||roll('populate')>Math.min(1,rate*1.55)))continue;
  if(boundary==='life'?owners.get(lot.id)?.saved:boundary?boundary===true&&roll("enclose")>.68+.2*quality:density<.35&&!decorate)continue;
  const nearby=new Set(large);
  if(!visit(box,key=>{for(const item of bins.get(key)??[])nearby.add(item)}))continue;
  const obstacles=[...nearby].filter(o=>nwEstateNear(box,o.bounds));
  if(!eligible&&!obstacles.some(o=>o.house&&nwGeometryPointLocation(o.ps[0].outer[0],land,m)==='inside'))continue;
  // Geometry alone cannot identify a yard. A style, role, district mix,
  // access route or neighbouring reservation may change its choices.
  const owner=owners?.get(lot.id);
  let homes,profile;
  if(boundary==='details'){
   homes=obstacles.filter(o=>o.house&&nwGeometryPointLocation(o.ps[0].outer[0],land,m)==='inside');
   if(homes.length)profile=context.profile(lot,homes);
  }
  const start=cache&&[plants.length,gardens.length,fences.length,owner.rows.length];
  if(cache&&cache.remaining>=1+obstacles.length){
   cache.remaining-=1+obstacles.length;
   const slot=boundary+':'+lot.id,prior=cache.previous?.get(slot);
   const roles=obstacles.filter(o=>o.house).map(o=>[o.buildingId,context.role(o.buildingId),labels.get(o.buildingId)]);
   const signature=JSON.stringify([quality,rate,roles,profile&&[profile.home.buildingId,profile.purpose,
    profile.weights,profile.layers,profile.access,pathsById.get(profile.access)?.points]]);
   if(prior&&signature===prior.signature&&sameShape(land[0],prior.shape)&&
      obstacles.length===prior.obstacles.length&&obstacles.every((o,i)=>equivalent(o,prior.obstacles[i],box))){
    restore(prior,owner);
    cache.next.set(slot,{...prior,shape:land[0],obstacles});cache.hits++;
    continue;
   }
   capture={signature,shape:land[0],obstacles,points:[]};
   cache.next.set(slot,capture);cache.misses++;
  }else if(cache)cache.skipped++;
  try{
  // Sample inward from the actual edges. Vertices and offsets follow
  // the parcel, so translating a lot and home does not reroll the yard.
  const local=[],limit=density<.35?0:density<.7?1:density<.9?3:5;
  const first=Math.floor(roll('edge')*ring.length);
  // Only companion and final detail passes within the same synchronous
  // overview can share point tests. The layout, free space reservations
  // and all choices are still built separately. Compare the entire local
  // collision input before replay. A changed pose is always tested.
  let writing=null,reading=null,cursor=0;
  const probes=boundary==='details'&&owners.probes;
  if(probes){
   const previous=probes.lots.get(lot.id);
   if(previous){
    if(previous.obstacles.length===obstacles.length&&sameShape(land[0],previous.shape)&&
       obstacles.every((o,i)=>sameObstacle(o,previous.obstacles[i])))reading=previous.calls;
   }else if(probes.record&&probes.remaining>0){
    writing=[];
    probes.lots.set(lot.id,{shape:land[0],obstacles,calls:writing});
   }
  }
  // Only ordinary household proposal centers can supply a batch result.
  // Advance/replay the same probe slot as the scalar path, including on
  // negative answers. All samples and other passes still use test().
  function vacant(p,radius,primary){
   if(reading){
    const i=cursor;cursor+=4;
    if(reading[i]===p.x&&reading[i+1]===p.y&&reading[i+2]===radius){
     const answer=reading[i+3]===1;
     if(primary!==undefined&&answer!==primary)throw new Error('ROX household probe mismatch');
     return answer;
    }
   }
   const result=primary===undefined?test(p,radius):primary;
   if(writing&&probes.remaining>0){
    writing.push(p.x,p.y,radius,result?1:0);probes.remaining--;
   }
   return result;
  }
  function test(p,radius){
     if(!clear(p,ring,radius+.18,true,true)||land[0].holes.some(h=>!clear(p,h,radius+.18,true)))return false;
     if(local.some(q=>Math.hypot(q.x-p.x,q.y-p.y)<radius+q.radius+.25))return false;
     for(const o of obstacles){
      if(p.x+radius<o.bounds.left||p.x-radius>o.bounds.right||p.y+radius<o.bounds.bottom||p.y-radius>o.bounds.top)continue;
      if(o.center){if(Math.hypot(p.x-o.center.x,p.y-o.center.y)<radius+o.pad)return false;continue;}
      if(o.line){if(!clear(p,o.line,radius+o.pad,false))return false;continue;}
      const poly=o.ps[0],r=radius+(o.rim ? .8 : .55);
      if(!clear(p,poly.outer,r,true,o.rim?null:false))return false;
      for(const h of poly.holes)if(!clear(p,h,r,true,null))return false;
     }
   return true;
  }
  if(boundary==='details'){
   if(profile){
    if(roll('enclose')<=.68||profile.purpose==='castle'||estateRole(profile.purpose)||profile.purpose==='temple'||commercialRoles.has(profile.purpose)||craftPlans.has(profile.purpose))placeHousehold(space,lot,homes,roll,vacant,obstacles,profile);
   }
   continue;
  }
  if(boundary==='life'){
   const home=obstacles.find(o=>o.house&&nwGeometryPointLocation(o.ps[0].outer[0],land,m)==='inside');
   if(home){
    const detail=fitLife(lot,home,labels.get(home.buildingId)??'',roll,vacant);
    if(detail){life.push(detail);for(const p of detail.samples)occupy(p);}
   }
   continue;
  }
  if(boundary){
   if(!obstacles.some(o=>o.house&&nwGeometryPointLocation(o.ps[0].outer[0],land,m)==='inside'))continue;
   if(rate&&obstacles.some(o=>o.house&&context.role(o.buildingId)==='castle'&&nwGeometryPointLocation(o.ps[0].outer[0],land,m)==='inside'))continue;
   const runs=fitParcelFences(ring,lot.id,roll,obstacles,vacant,clear);
   for(const run of runs){
    fences.push(run);
    add(nwEstateBounds([run.a,run.b],m),.66,{line:[run.a,run.b],pad:.66});
   }
   continue;
  }
  // Leave loading and selling space open before planting ornamental gardens.
  if(rate&&obstacles.some(o=>o.house&&(context.role(o.buildingId)==='castle'||estateRole(context.role(o.buildingId))||context.role(o.buildingId)==='temple'||craftPlans.has(context.role(o.buildingId))||['warehouse','merchant','fisher','bakery'].includes(context.role(o.buildingId)))&&nwGeometryPointLocation(o.ps[0].outer[0],land,m)==='inside'))continue;
  for(let j=0;j<limit;j++){
   const tree=j===0&&roll('canopy')<.77;
   const sizes=tree?[1.42+roll('size')*.5,1.12,.76]:[.52+roll('bush'+j)*.28];
   let best=null;
   for(const radius of sizes){
    for(let k=0;k<ring.length*3;k++){
     const i=(first+k)%ring.length,a=ring[i],b=ring[(i+1)%ring.length];
     const dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy);
     if(len<.01)continue;
     const t=.1+.8*roll('along'+j+'-'+k),offset=radius+.24+roll('depth'+j+'-'+k)*Math.min(2,len*.24);
     const p={x:a.x+dx*t-dy/len*offset,y:a.y+dy*t+dx/len*offset};
     if(!vacant(p,radius))continue;
     // Place smaller shrubs in loose groups, preserving open yard space.
     const score=local.length?-Math.abs(Math.hypot(p.x-local[0].x,p.y-local[0].y)-radius-local[0].radius-.6):Math.abs(t-.5);
     if(!best||score>best.score)best={...p,score,radius};
    }
    if(best)break;
   }
   if(!best)continue;
   const key=tree&&best.radius>=1?'oak':'shrub';
   const plant={parcelId:lot.id,x:best.x,y:best.y,radius:best.radius,appearance:{kind:'builtin',key},rotationDegrees:360*roll('turn'+j)};
   local.push(plant);plants.push(plant);reserve(plant);
  }
  if(decorate&&local.length<4){
   const garden=fitParcelGarden(lot,seed,roll,vacant);
   if(garden){
    gardens.push(garden);
    for(const sample of garden.samples)reserve(sample);
   }
  }
  }finally{
   if(capture){
    capture.plants=plants.slice(start[0]);
    capture.gardens=gardens.slice(start[1]);
    capture.fences=fences.slice(start[2]);
    capture.rows=owner.rows.slice(start[3]);
    capture=null;
   }
  }
 }
 }
}
