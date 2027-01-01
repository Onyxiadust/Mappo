// Derived planting is owned by the parcel. No independently saved objects,
// world allocations or project edits. A changed plan replaces its survey.
const parcelYardCache=new WeakMap();
function drawParcelYards(ctx,plan,project,source,existing,view){
 let data=parcelYardCache.get(plan);
 if(!data||data.source!==source||data.project!==project){
  data={source,project,plants:surveyParcelYards(plan,project,existing)};
  parcelYardCache.set(plan,data);
 }
 if(data.plants.length)nwDrawScatterInstances(ctx,data.plants,project,view);
}
function surveyParcelYards(plan,project,existing=[]){
 const plants=[],eligible=project?.world?.entities?new Set(project.world.entities.filter(e=>e.kind==='parcel'&&e.origin==='generated').map(e=>e.id)):null;
 const lots=plan.areas.filter(e=>e.kind==='parcel'&&(!eligible||eligible.has(e.id)));
 if(!lots.length||!plan.areas.some(e=>e.kind==='building'))return plants;
 // Bucket nearby geometry once per plan. Keep regional obstacles out of
 // the grid when their bounds span a large part of the map.
 const bins=new Map(),large=[],cell=x=>Math.floor(x/24);
 function visit(box,fn){
  const l=cell(box.left),r=cell(box.right),b=cell(box.bottom),t=cell(box.top);
  if((r-l+1)*(t-b+1)>256)return false;
  for(let x=l;x<=r;x++)for(let y=b;y<=t;y++)fn(x+','+y);
  return true;
 }
 function add(box,margin,data){
  const bounds={left:box.left-margin,right:box.right+margin,bottom:box.bottom-margin,top:box.top+margin};
  const item={bounds,...data};
  if(!visit(bounds,key=>{
   if(!bins.has(key))bins.set(key,[]);
   bins.get(key).push(item);
  }))large.push(item);
 }
 // Circle clearance and containment in a single pass over each edge.
 // Test the full canopy, including holes and the closing segment.
 function clear(p,points,r,closed,inside=false){
  let hit=false;
  for(let i=closed?0:1;i<points.length;i++){
   const a=points[i?i-1:points.length-1],b=points[i];
   const x=b.x-a.x,y=b.y-a.y,u=p.x-a.x,v=p.y-a.y;
   if(closed&&(a.y>p.y)!==(b.y>p.y)&&u<x*v/y)hit=!hit;
   if(p.x<Math.min(a.x,b.x)-r||p.x>Math.max(a.x,b.x)+r||p.y<Math.min(a.y,b.y)-r||p.y>Math.max(a.y,b.y)+r)continue;
   const t=Math.max(0,Math.min(1,(u*x+v*y)/(x*x+y*y||1)));
   if((u-t*x)**2+(v-t*y)**2<=r*r)return false;
  }
  return !closed||inside===null||hit===inside;
 }
 const m=nwCreateStructureMeter();
 for(const e of plan.areas){
  if(!['building','terrainBand','waterBody'].includes(e.kind))continue;
  for(const poly of e.polygons){
   const rim=e.kind==='terrainBand';
   add(nwEstateBounds(poly.outer,m),1,{ps:[poly],rim,house:e.kind==='building'});
  }
 }
 for(const e of [...plan.roads,...plan.paths]){
  if(!e.points?.length)continue;
  const pad=(e.width??1)/2+.45;
  add(nwEstateBounds(e.points,m),pad,{line:e.points,pad});
 }
 function occupy(p){
  const r=p.radius+.22;
  add({left:p.x,right:p.x,bottom:p.y,top:p.y},r,{center:p,pad:r});
 }
 for(const p of existing)occupy(p);
 for(const lot of lots){
  const land=lot.polygons;
  if(land.length!==1)continue;
  const ring=land[0].outer,box=nwEstateBounds(ring,m);
  const seed=Number(lot.id.split(':').at(-1))>>>0;
  const roll=k=>nwDiversityWord(seed,'parcels','yard',String(k))/4294967296;
  const density=roll('density');
  if(density<.35)continue;
  const nearby=new Set(large);
  if(!visit(box,key=>{for(const item of bins.get(key)??[])nearby.add(item)}))continue;
  const obstacles=[...nearby].filter(o=>nwEstateNear(box,o.bounds));
  if(!eligible&&!obstacles.some(o=>o.house&&nwGeometryPointLocation(o.ps[0].outer[0],land,m)==='inside'))continue;
  // Sample inward from the actual edges. Vertices and offsets follow
  // the parcel, so translating a lot and home does not reroll the yard.
  const local=[],limit=density<.7?1:density<.9?3:5;
  const first=Math.floor(roll('edge')*ring.length);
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
     if(!clear(p,ring,radius+.18,true,true)||land[0].holes.some(h=>!clear(p,h,radius+.18,true)))continue;
     if(local.some(q=>Math.hypot(q.x-p.x,q.y-p.y)<radius+q.radius+.25))continue;
     if(obstacles.some(o=>{
      if(p.x+radius<o.bounds.left||p.x-radius>o.bounds.right||p.y+radius<o.bounds.bottom||p.y-radius>o.bounds.top)return false;
      if(o.center)return Math.hypot(p.x-o.center.x,p.y-o.center.y)<radius+o.pad;
      if(o.line)return !clear(p,o.line,radius+o.pad,false);
      const poly=o.ps[0],r=radius+(o.rim ? .8 : .55);
      return !clear(p,poly.outer,r,true,o.rim?null:false)||poly.holes.some(h=>!clear(p,h,r,true,null));
     }))continue;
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
 }
 return plants;
}
