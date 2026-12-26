// RGEO-09C. Fit a street and its properties together inside a cleared
// shelf. Junctions stay fixed so the selected descent remains usable.
import {nwHillPlan} from './hill-lords.js';
import {nwGeometryPointLocation,nwGeometryPathHitsPolygons,nwRoadLocateStation} from './engine/world-geometry.js';
import {nwPosePoint} from './engine/world-pose.js';

export function nwShelfFrontage({l,r,n,both,pos,seed,ring,kind,m,flow=false,living=false,shape=0,reclaim=false}){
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
  if(shape){
   // The doorway normal and the rear line of every lot follow the
   // proposed street. Keep both ramp junctions at their original sites.
   const side=reclaim?(both&&shape<0?-1:1):(both&&bow<0?-1:1)*(both&&shape<0?-1:1);
   const peak=reclaim&&Math.abs(shape)===2?2.20:count===2?2.19:shape===2?2.52:Math.min(4.65,2.62+.38*count);
   const wave=Math.sin(Math.PI*t);
   const contour=Math.max(-.85,Math.min(.85,bend*.21));
   return side*Math.min(4.25,wave*(peak+contour*.55+bias*Math.sin(t*2*Math.PI)));
  }
  if(flow&&count>=3){
   // Stay in the reserved envelope. The rim's chord residual bends
   // the lane toward or away from the hill without moving the ramps.
   const arc=Math.sin(t*Math.PI);
   if(living){
    // The tangent budget near the two junctions limits how far the
    // middle may move. Bias the crest toward the local contour.
    const crest=Math.max(-1.8,Math.min(1.8,bend*.54));
    const skew=bias*2.2*Math.sin(2*Math.PI*t);
    const height=2.32+Math.abs(bow)*.65;
    const side=both&&Math.abs(left-right)<12?Math.sign(bow):1;
    return Math.max(both?-3.55:.24,Math.min(3.55,arc*(side*height+crest+skew)));
   }
   const sweep=Math.sign(bow)*(2.6+.55*Math.abs(bow)+bias*(2*t-1));
   return Math.max(both?-3.6:.24,Math.min(3.6,arc*(sweep+Math.max(-4,Math.min(4,bend*.82)))));
  }
  return Math.max(both?-1.65:.32,Math.min(1.8,Math.sin(t*Math.PI)*(bow+bias*(2*t-1))+Math.max(-.85,Math.min(.85,bend*.48))));
 });
 // Bound the tangent change beside each door, including very short ends.
 for(const dir of [1,-1])for(let k=1;k<count;k++){
  const i=dir>0?k:count-k,j=i-dir,limit=Math.abs(xs[i]-xs[j])*(shape?.375:flow?.34:.205);
  ys[i]=Math.max(ys[j]-limit,Math.min(ys[j]+limit,ys[i]));
 }
 if(shape&&Math.max(...ys.map(Math.abs))<2.04){
  const k=ys.indexOf(Math.max(...ys));
  const mid=k&&k<count?k:Math.floor(count/2);
  ys[mid]=(ys[mid]<0?-1:1)*2.06;
 }
 const points=xs.map((x,i)=>({...pos(x,ys[i]-4.4),z:0}));
 let merit=0;
 const lots=[],lengths=[0];
 for(let i=1;i<points.length;i++)lengths.push(lengths[i-1]+Math.hypot(xs[i]-xs[i-1],ys[i]-ys[i-1]));
 const forms=['farm','merchant','smithy','inn','manor','temple','abbey','cottage'];
 for(let i=0;i<n;i++){
  const j=both?Math.floor(i/2):i,sign=both&&i%2?-1:1;
  const a=cuts[j]+.39,b=cuts[j+1]-.39,dx=xs[j+1]-xs[j],slope=(ys[j+1]-ys[j])/dx;
  const front=x=>ys[j]+(x-xs[j])*slope+sign*1.64;
  const back=sign*(9.98-rand()*.24);
  const corners=[[a,front(a)],[b,front(b)],[rear[j+1]-.39,back],[rear[j]+.39,back-sign*rand()*.28]];
  const outer=corners.map(([x,y])=>pos(x,y-4.4));
  const parcel=[{outer:sign>0?outer:outer.reverse(),holes:[]}];
  if(nwGeometryPathHitsPolygons(points,1.2,parcel,m))return null;
  // Offset the door toward the middle of the rear yard on a skewed lot.
  const drift=(rear[j]+rear[j+1]-a-b)/2+sign*slope*8;
  const x=(a+b)/2+Math.max(-.89,Math.min(.89,drift*.55))+(rand()-.5)*.30;
  const station={kind:'roadStation',side:sign>0?'left':'right',distance:lengths[j]+(x-xs[j])/dx*(lengths[j+1]-lengths[j])};
  const dock=nwRoadLocateStation(points,station.distance,station.side,2.4,1e-6,m);
  if(typeof dock==='string')return null;
  const setback=reclaim?1.02+rand()*.53:1.02+rand()*1.16;
  const entry={x:dock.point.x+dock.normal.x*setback||0,y:dock.point.y+dock.normal.y*setback||0};
  const rotation=Math.atan2(-dock.normal.x,dock.normal.y)||0;
  const form=forms[Math.floor(rand()*forms.length)];
  const design=nwHillPlan({width:24,depth:28},form==='cottage'?'merchant':form,rand()<.5?1:0);
  if(form==='cottage')design.outer=[{x:-10.6,y:0},{x:10.6,y:0},{x:10.6,y:19},{x:-10.6,y:19}];
  design.wings=[];
  design.height=(kind==='summit'?6:4)+Math.floor(rand()*4);
  // Project the convex lot edges into the door frame. For each candidate
  // width solve the edge inequalities for maximum depth. This keeps a
  // tight rear corner from shrinking both dimensions of the building.
  const edges=outer.map((a,k)=>{
   const b=outer[(k+1)%outer.length],dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy);
   return {space:(dx*(entry.y-a.y)-dy*(entry.x-a.x))/len-.16,
    x:(dy*dock.normal.y+dx*dock.normal.x)/len,y:(dy*dock.normal.x-dx*dock.normal.y)/len};
  });
  const maxWidth=(b-a)*(.91+.067*rand()),maxDepth=(sign*(back-front(x))-setback+.44)*(.94+.06*rand());
  let width=0,depth=0;
  for(let w=maxWidth;w>=maxWidth*.48;w-=.16){
   let h=maxDepth;
   for(const edge of edges)for(const p of design.outer){
    const space=edge.space-edge.x*p.x*w/21.2,t=edge.y*p.y/19;
    if(t>1e-9)h=Math.min(h,space/t);
    else if(space<0)h=0;
   }
   if(w*h>width*depth){width=w;depth=h}
  }
  if(depth<2)return null;
  for(const loop of [design.outer,...design.holes])for(const p of loop){
   p.x=p.x*width/21.2||0;p.y=p.y*depth/19||0;
  }
  if(reclaim){
   // Measure the usable rear across both shoulders in the local door
   // frame. A deep corner alone cannot accommodate a second building.
   let clear=12;
   for(const edge of edges)if(edge.y>1e-9)clear=Math.min(clear,(edge.space-1.68*Math.abs(edge.x))/edge.y);
   merit+=Math.min(7,clear)+Math.min(40,width*depth)*.07+(clear>5.2?3:0);
  }
  const pose={...entry,rotation};
  if(!design.outer.every(p=>nwGeometryPointLocation(nwPosePoint(p,pose),parcel,m)==='inside'))return null;
  lots.push({parcel,station,entry,rotation,design,form,setback,frontage:(b-a)*Math.hypot(1,slope),
   path:[{...entry,z:0},{...dock.point,z:0}]});
 }
 return {points,lots,merit};
}
