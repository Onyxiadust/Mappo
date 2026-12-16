// RGEO-09C. Fit a street and its properties together inside a cleared
// shelf. Junctions stay fixed so the selected descent remains usable.
import {nwHillPlan} from './hill-lords.js';
import {nwGeometryPointLocation,nwGeometryPathHitsPolygons,nwRoadLocateStation} from './engine/world-geometry.js';
import {nwPosePoint} from './engine/world-pose.js';

export function nwShelfFrontage({l,r,n,both,pos,seed,ring,kind,m}){
 let state=seed>>>0;
 const rand=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
 const count=(r-l)/9,origin=pos(0,-4.4),axis=pos(1,-4.4);
 const u=axis.x-origin.x,v=axis.y-origin.y;
 // Sample the closest edge of the actual supporting contour in street
 // coordinates. Subtract the chord to preserve both end positions.
 const rim=ring.map(p=>({x:(p.x-origin.x)*u+(p.y-origin.y)*v,y:(p.y-origin.y)*u-(p.x-origin.x)*v}));
 function nearest(x){
  let best=Infinity,y=0;
  for(let i=0;i<rim.length;i++){
   const a=rim[i],b=rim[(i+1)%rim.length],dx=b.x-a.x,dy=b.y-a.y;
   const t=Math.max(0,Math.min(1,((x-a.x)*dx-a.y*dy)/(dx*dx+dy*dy)));
   const d=(x-a.x-t*dx)**2+(a.y+t*dy)**2;
   if(d<best){best=d;y=a.y+t*dy}
  }
  return y;
 }
 const left=nearest(l+1.4),right=nearest(r-1.4);
 const bow=(both&&rand()<.5?-1:1)*(.82+rand()*.92);
 const bias=rand()-.5;
 const cuts=Array.from({length:count+1},(_,i)=>i===0?l:i===count?r:l+i*9+(rand()-.5)*2.25);
 const rear=cuts.map((x,i)=>i&&i<count?x+rand()*1.3-.65:x);
 const xs=cuts.slice();xs[0]+=1.4;xs[count]-=1.4;
 const ys=xs.map((x,i)=>{
  if(!i||i===count)return 0;
  const t=(x-xs[0])/(xs[count]-xs[0]);
  const bend=nearest(x)-left*(1-t)-right*t;
  return Math.max(both?-1.65:.32,Math.min(1.8,Math.sin(t*Math.PI)*(bow+bias*(2*t-1))+Math.max(-.85,Math.min(.85,bend*.48))));
 });
 // Bound the tangent change beside each door, including very short ends.
 for(const dir of [1,-1])for(let k=1;k<count;k++){
  const i=dir>0?k:count-k,j=i-dir,limit=Math.abs(xs[i]-xs[j])*.205;
  ys[i]=Math.max(ys[j]-limit,Math.min(ys[j]+limit,ys[i]));
 }
 const points=xs.map((x,i)=>({...pos(x,ys[i]-4.4),z:0}));
 const lots=[],lengths=[0];
 for(let i=1;i<points.length;i++)lengths.push(lengths[i-1]+Math.hypot(xs[i]-xs[i-1],ys[i]-ys[i-1]));
 const forms=['farm','merchant','smithy','inn','manor','temple','abbey','cottage'];
 for(let i=0;i<n;i++){
  const j=both?Math.floor(i/2):i,sign=both&&i%2?-1:1;
  const a=cuts[j]+.39,b=cuts[j+1]-.39,dx=xs[j+1]-xs[j],slope=(ys[j+1]-ys[j])/dx;
  const front=x=>ys[j]+(x-xs[j])*slope+sign*1.64;
  const back=sign*(9.92-rand()*.65);
  const corners=[[a,front(a)],[b,front(b)],[rear[j+1]-.39,back],[rear[j]+.39,back-sign*rand()*.65]];
  const outer=corners.map(([x,y])=>pos(x,y-4.4));
  const parcel=[{outer:sign>0?outer:outer.reverse(),holes:[]}];
  if(nwGeometryPathHitsPolygons(points,1.2,parcel,m))return null;
  const x=(a+b)/2+(rand()-.5)*.62;
  const station={kind:'roadStation',side:sign>0?'left':'right',distance:lengths[j]+(x-xs[j])/dx*(lengths[j+1]-lengths[j])};
  const dock=nwRoadLocateStation(points,station.distance,station.side,2.4,1e-6,m);
  if(typeof dock==='string')return null;
  const setback=1.14+rand()*1.28;
  const entry={x:dock.point.x+dock.normal.x*setback||0,y:dock.point.y+dock.normal.y*setback||0};
  const rotation=Math.atan2(-dock.normal.x,dock.normal.y)||0;
  const form=forms[Math.floor(rand()*forms.length)];
  const design=nwHillPlan({width:24,depth:28},form==='cottage'?'merchant':form,rand()<.5?1:0);
  if(form==='cottage')design.outer=[{x:-10.6,y:0},{x:10.6,y:0},{x:10.6,y:19},{x:-10.6,y:19}];
  design.wings=[];
  design.height=(kind==='summit'?6:4)+Math.floor(rand()*4);
  const width=(b-a)*(.78+.14*rand()),depth=(sign*(back-front(x))-setback+.44)*(.84+.12*rand());
  // A convex lot contains the whole footprint iff it contains every
  // outer vertex. Fit the holes with the same door-centered transform.
  let scale=1;
  const pose={...entry,rotation};
  while(!design.outer.every(p=>nwGeometryPointLocation(nwPosePoint({x:p.x*width/21.2*scale,y:p.y*depth/19*scale},pose),parcel,m)==='inside')){
   scale*=.93;if(scale<.44)return null;
  }
  for(const loop of [design.outer,...design.holes])for(const p of loop){
   p.x=p.x*width/21.2*scale||0;p.y=p.y*depth/19*scale||0;
  }
  lots.push({parcel,station,entry,rotation,design,form,setback,frontage:(b-a)*Math.hypot(1,slope),
   path:[{...entry,z:0},{...dock.point,z:0}]});
 }
 return {points,lots};
}
