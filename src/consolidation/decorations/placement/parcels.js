// placement · parcels
import {
  commercialRoles,
} from "./markets.js";
import {
  craftPlans,
} from "./workshops.js";
import {
  estateRole,
} from "./estate.js";
import {
  fitLife,
} from "./legacy-detail.js";
import {
  fitParcelFences,
} from "./fences.js";
import {
  fitParcelGarden,
} from "./gardens.js";
import {
  nwDiversityWord, nwEstateBounds, nwEstateNear, nwGeometryPointLocation,
} from "mappo:native";
import {
  placeHousehold,
} from "./households.js";

export function placeYards({add, bins, clear, context, eligible, fences, gardens, labels, large, life, lots, m, occupy, owners, pathsById, plants, rate, visit}){
 const space={owners,labels,context,rate,occupy,pathsById,clear};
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
  const density=roll('density'),decorate=gardens&&roll('bloom')<.58;
  if(rate&&(owners.get(lot.id)?.saved||roll('populate')>Math.min(1,rate*1.55)))continue;
  if(boundary==='life'?owners.get(lot.id)?.saved:boundary?boundary===true&&roll("enclose")>.68:density<.35&&!decorate)continue;
  const nearby=new Set(large);
  if(!visit(box,key=>{for(const item of bins.get(key)??[])nearby.add(item)}))continue;
  const obstacles=[...nearby].filter(o=>nwEstateNear(box,o.bounds));
  if(!eligible&&!obstacles.some(o=>o.house&&nwGeometryPointLocation(o.ps[0].outer[0],land,m)==='inside'))continue;
  // Sample inward from the actual edges. Vertices and offsets follow
  // the parcel, so translating a lot and home does not reroll the yard.
  const local=[],limit=density<.35?0:density<.7?1:density<.9?3:5;
  const first=Math.floor(roll('edge')*ring.length);
  function vacant(p,radius){
     if(!clear(p,ring,radius+.18,true,true)||land[0].holes.some(h=>!clear(p,h,radius+.18,true)))return false;
     if(local.some(q=>Math.hypot(q.x-p.x,q.y-p.y)<radius+q.radius+.25))return false;
     if(obstacles.some(o=>{
      if(p.x+radius<o.bounds.left||p.x-radius>o.bounds.right||p.y+radius<o.bounds.bottom||p.y-radius>o.bounds.top)return false;
      if(o.center)return Math.hypot(p.x-o.center.x,p.y-o.center.y)<radius+o.pad;
      if(o.line)return !clear(p,o.line,radius+o.pad,false);
      const poly=o.ps[0],r=radius+(o.rim ? .8 : .55);
      return !clear(p,poly.outer,r,true,o.rim?null:false)||poly.holes.some(h=>!clear(p,h,r,true,null));
     }))return false;
   return true;
  }
  if(boundary==='details'){
   const homes=obstacles.filter(o=>o.house&&nwGeometryPointLocation(o.ps[0].outer[0],land,m)==='inside');
   const home=homes[0];
   if(home){
    const profile=context.profile(lot,homes);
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
   local.push(plant);plants.push(plant);occupy(plant);
  }
  if(decorate&&local.length<4){
   const garden=fitParcelGarden(lot,seed,roll,vacant);
   if(garden){
    gardens.push(garden);
    for(const sample of garden.samples)occupy(sample);
   }
  }
 }
 }
}
