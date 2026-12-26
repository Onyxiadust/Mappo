// RU-09. All dimensions are in the principal entrance frame. Site samples
// influence preference only. The normal dry lot and access gates still apply.
import {nwPosePoint} from './engine/world-pose.js';
import {nwGeometryPointLocation,nwClassifyOccupiedArea,nwGeometryWorldPolygons,nwGeometryPolygonsContact} from './engine/world-geometry.js';
import {nwHillPlan} from './hill-lords.js';

const nwEstateStyles={
 farm:['Threshing yard','#b6bd76ff','thatch','gabled'],
 keep:['Castle bailey','#aaa99eff','slate','hipped'],
 abbey:['Cloister garden','#91b484ff','tile','gabled'],
 smithy:['Forge yard','#ab9180ff','stone','gabled'],
 merchant:['Loading court','#d9ba88ff','tile','hipped'],
 manor:['Manor court','#bfbe93ff','slate','hipped'],
 inn:['Coaching yard','#cbb38aff','thatch','gabled'],
 temple:['Chapel close','#afbea4ff','slate','gabled']
};

export function nwEstateSite(c,p,d,terrain,water,m){
 const pose={...c.entry,rotation:c.rotation};
 let drop=0,wet=false,level=0;
 // Probe across each flank and behind the rear boundary, never through the street.
 for(const [x,y] of [[-c.width/2-10,c.depth/2],[c.width/2+10,c.depth/2],[0,c.depth+9]]){
  const pt=nwPosePoint({x,y},pose);
  const h=terrain.surface(pt,m).heightMm/1000;
  drop=Math.max(drop,d.height-h);
  if(water.some(w=>nwGeometryPointLocation(pt,w.geometry.polygons,m)!=='outside'))wet=true;
  else if(h===d.height)level++;
 }
 // The nearest bank can lie between sample points. Measure from the
 // entrance to every shoreline segment, including island boundaries.
 let bank=null;
 for(const e of water)for(const poly of e.geometry.polygons)for(const loop of [poly.outer,...poly.holes]){
  for(let i=0;i<loop.length;i++){
   m.spend();
   const a=loop[i],b=loop[(i+1)%loop.length],dx=b.x-a.x,dy=b.y-a.y;
   const x=c.entry.x-a.x,y=c.entry.y-a.y;
   const t=Math.min(1,Math.max(0,(x*dx+y*dy)/(dx*dx+dy*dy)));
   bank=Math.min(bank??Infinity,Math.hypot(x-t*dx,y-t*dy));
  }
 }
 const shore=bank===null?0:1/(1+bank/32);
 const road=c.r.width,high=d.height/Math.max(1,p.rise*p.levels);
 const edge=Math.min(1,drop/Math.max(1,p.rise));
 const fit={farm:level*11-high*42+c.depth*.8,keep:high*75+edge*50,
  abbey:high*28+level*5-road*4+c.pathLength*.6+(p.travel==='foot'?48:0),merchant:shore*(p.estate==='merchant'?230:75)+road*8-c.pathLength,
  smithy:shore*32+road*4+level*4+(d.quarter==='workshop'?35:0),inn:road*6,manor:high*28,temple:high*35};
 const kind=p.estate==='auto'?['keep','abbey','merchant','smithy','farm'].sort((a,b)=>fit[b]-fit[a])[0]:p.estate;
 c.site={kind,drop,wet,level,road,bank};
 return c.score+c.depth*.65+fit[kind];
}

export function nwGreatEstate(c,kind,seed){
 const w=c.width/2-1.2,t=c.depth-2.4;
 const ring=points=>points.map(([x,y])=>({x:x||0,y:y||0}));
 const box=(l,b,r,h)=>ring([[l,b],[r,b],[r,h],[l,h]]);
 // Trim only inside the admitted rectangle. A broader cut opens the
 // forecourt onto the lane while the doorway and path stay on axis.
 const cut={farm:1.8,keep:1.2,abbey:.9,smithy:1.6,merchant:1.9}[kind];
 if(cut){
  const [a,b,z,t]=c.parcel[0].outer;
  const toward=(p,q,n)=>({x:p.x+(q.x-p.x)*n,y:p.y+(q.y-p.y)*n});
  c.parcel[0].outer=[toward(a,b,cut/c.width),toward(b,a,cut/c.width),toward(b,z,cut/c.depth),
   z,t,toward(a,t,cut/c.depth)];
 }
 const wings=[],holes=[];
 let outer,height;
 function add(key,l,b,r,h,rise){
  wings.push({key,outer:box(l,b,r,h),height:rise});
 }
 if(kind==='farm'){
  // Long barn beside a clear threshing lane. The granary sits across the yard.
  const h=Math.min(10,t*.43),a=Math.min(3,w*.4);
  outer=ring([[-w,0],[a,0],[a,h*.6],[-1,h*.6],[-1,h],[-w,h]]);height=5;
  add('barn',w-3.9,Math.max(3,h*.6+1.4),w,t,6);
  add('granary',-w,t-3.3,-w+3.6,t,4);
  if(w>9)add('stable',-w+5,t-3.3,-w+10,t,4);
 }else if(kind==='keep'){
  const b=5.6,h=t-2,a=w-2.8;
  outer=ring([[-2.5,0],[2.5,0],[2.5,1],[w,1],[w,b],[a,b],[a,3.7],[-a,3.7],[-a,b],[-w,b],[-w,1],[-2.5,1]]);
  height=10;
  add('donjon',-w+1,h-3,w-1,t,17);
  add('tower',-w,b+1.1,-w+2.9,b+3.7,13);
  add('tower',w-2.9,b+1.1,w,b+3.7,13);
  for(const v of wings.slice(1)){
   const [a,,b]=v.outer,l=a.x,r=b.x,y=a.y,z=b.y,k=.65;
   v.outer=ring([[l+k,y],[r-k,y],[r,y+k],[r,z-k],[r-k,z],[l+k,z],[l,z-k],[l,y+k]]);
  }
  if(h>20){
   add('quarters',-w,12,-w+3,h-4.4,6);
   add('stable',w-3,12,w,h-4.4,4);
  }
 }else if(kind==='abbey'){
  const h=t-5.8;
  outer=box(-w,0,w,h);holes.push(box(-w+2.8,2.7,w-2.8,h-2.7).reverse());height=8;
  add('chapel',-w,t-4.1,w*.22,t,12);
  const x=w*.22;
  wings[0].outer=ring([[-w,t-4.1],[x-1,t-4.1],[x,t-3.1],[x,t-1],[x-1,t],[-w,t]]);
  add('vestry',w-3.2,t-3.3,w,t,5);
 }else if(kind==='smithy'){
  const h=Math.min(10,t*.47);
  outer=ring([[-w,0],[w*.34,0],[w*.34,h*.55],[-w*.35,h*.55],[-w*.35,h],[-w,h]]);height=5;
  add('forge',w-4.6,t-5,w,t,5);
  add('coal',-w,t-3,-w+3,t,3);
  if(w>9)add('workshop',w-3.6,0,w,6,5);
 }else if(kind==='merchant'){
  const h=Math.min(7,t*.36);
  outer=ring([[-w,0],[w,0],[w,h], [w-3,h],[w-3,h*.65],[-w+3,h*.65],[-w+3,h],[-w,h]]);height=9;
  add('warehouse',-w,h+1.5,-w+3.8,t,6);
  add('warehouse',w-3.8,h+1.5,w,t,6);
  if(w>9)add('office',-2,t-3.2,2,t,5);
 }else return nwHillPlan(c,kind,seed);
 if(seed%2)for(const loop of [outer,...holes,...wings.map(v=>v.outer)]){
  for(const v of loop)v.x=-v.x||0;
  loop.reverse();
 }
 return {outer,holes,height,wings};
}

export function nwEstateGround(world,start,c,m){
 return nwPropertyGround(world.entities.slice(start+1,-1),c.parcel,c.site,m,start);
}
export function nwPropertyGround(buildings,parcel,site,m,start=0){
 const {kind,drop,wet,level,road,bank}=site;
 const [title,color,material,profile]=nwEstateStyles[kind],members=[];
 for(const e of buildings){
  const ps=nwGeometryWorldPolygons(e,m);
  if(nwClassifyOccupiedArea(ps,parcel,m)!=='contained'||members.some(a=>nwGeometryPolygonsContact(a,ps,m)))
   throw Error('Estate wings need more clearance.');
  members.push(ps);
 }
 return {start,title,color,material,profile,drop,wet,level,road,bank};
}
export function nwEstateDescription(e){
 const g=e.grounds;
 if(!g)return '';
 return ' · '+g.title+' · '+e.auxiliaries.join(', ')+' · '+g.road.toFixed(1)+' m street · '+g.level+'/3 level sides'+
  (g.drop?' · '+g.drop+' m drop':'')+(g.bank===null?'':' · bank '+g.bank.toFixed(1)+' m from door');
}
