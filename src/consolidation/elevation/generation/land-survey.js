// land survey · land-survey.js
import {
  NW_LIMITS, NW_MICRO_LOTS, nwCreateStructureMeter, nwGeometryPathHitsPolygons, nwGeometryPointLocation,
  nwGeometryPolygonsContact, nwGeometryWorldPolygons, nwRoadCentreline,
} from "mappo:native";
import {
  continuousRoadBand,
} from "../validation/terrain-occupancy.js";

export function nwMicroSurvey(world,land,center,phase='after',kind='cottage',coarse=null){
 if(!Object.hasOwn(NW_MICRO_LOTS,kind)||!['before','after'].includes(phase)||
    ![center.x,center.y].every(v=>Number.isFinite(v)&&Math.abs(v)<NW_LIMITS.coordinate-200))throw Error('Invalid local survey.');
 const m=nwCreateStructureMeter(),[length,width]=NW_MICRO_LOTS[kind];
 const size=160,x0=Math.round(center.x)-80,y0=Math.round(center.y)-80;
 const entities=new Map(world.entities.map(e=>[e.id,e])),areas=[],lines=[],edges=[];
 const children=new Set(world.entities.filter(e=>e.kind==='terrainBand'&&!continuousRoadBand(e)).map(e=>e.payload.parentId));
 const valley={id:null,height:0,type:'valley',name:'Valley floor',depth:0};
 const overlaps=(b,x,y,r)=>b.left<=x+r&&b.right>=x-r&&b.low<=y+r&&b.high>=y-r;
 function segment(a,b,r,tag){
  // Shared by every candidate center in this survey. Keep division
  // (including the zero-length junction case) and tie order unchanged.
  const dx=b.x-a.x,dy=b.y-a.y;
  const category=tag==='terrainBand'?1:tag==='road'?2:tag==='waterBody'?3:0;
  const edge={a,b,r,tag,category,ax:a.x,ay:a.y,dx,dy,squared:dx*dx+dy*dy||1,left:Math.min(a.x,b.x)-r,right:Math.max(a.x,b.x)+r,low:Math.min(a.y,b.y)-r,high:Math.max(a.y,b.y)+r};
  if(overlaps(edge,x0+80,y0+80,180))edges.push(edge);
  return edge;
 }
 for(const e of world.entities){
  m.spend();
  if(continuousRoadBand(e))continue;
  const band=e.kind==='terrainBand',water=e.kind==='waterBody';
  if(phase==='before'&&!band&&!water)continue;
  if(e.kind==='road'||e.kind==='accessPath'||e.kind==='junction'){
   const points=e.kind==='road'?nwRoadCentreline(e,entities):e.kind==='junction'?[e.geometry.position,e.geometry.position]:e.geometry.points;
   for(let i=1;i<points.length;i++){
    const edge=segment(points[i-1],points[i],e.kind==='junction'?0:e.payload.width/2,e.kind);
    if(overlaps(edge,x0+80,y0+80,80))lines.push(edge);
   }
  }else if(band||water||e.kind==='building'||e.kind==='parcel'){
   let support=null;
   if(band){
    let height=0,depth=0;
    for(let b=e;b;b=entities.get(b.payload.parentId)){m.spend();height+=b.payload.deltaMm/1000;depth++;}
    support={id:e.id,height,depth,name:e.payload.name,type:height<0?'depression':children.has(e.id)?'terrace':'summit'};
   }
   for(const p of nwGeometryWorldPolygons(e,m)){
    const rings=[p.outer,...p.holes],xs=p.outer.map(t=>t.x),ys=p.outer.map(t=>t.y);
    const area={support,rings,crossings:new Map(),shape:[p],left:Math.min(...xs),right:Math.max(...xs),low:Math.min(...ys),high:Math.max(...ys)};
    if(!overlaps(area,x0+80,y0+80,180))continue;
    for(const ring of rings)for(let i=0;i<ring.length;i++)segment(ring[i],ring[(i+1)%ring.length],0,e.kind);
    if(overlaps(area,x0+80,y0+80,80))areas.push(area);
   }
  }
 }
 // Clip against a square expanded by corridor radius. Conservative at
 // corners. A boundary entirely inside a cell also forces refinement.
 function touches(e,x,y,r){
  if(!overlaps(e,x,y,r))return false;
  let lo=0,hi=1;
  for(const [v,start,d] of [[x,e.a.x,e.b.x-e.a.x],[y,e.a.y,e.b.y-e.a.y]]){
   if(!d)continue;
   const t=(v-start)/d,k=(r+e.r+1e-8)/Math.abs(d);
   lo=Math.max(lo,t-k);hi=Math.min(hi,t+k);
  }
  return lo<=hi;
 }
 const cells=[],labels=new Int32Array(size*size).fill(-1),counts={20:0,10:0,5:0,2:0};
 let samples=0;
 function visit(x,y,n,near,local){
  samples++;
  const v={x:x+n/2,y:y+n/2},r=n/2;
  const border=near.filter(e=>touches(e,v.x,v.y,r+4));
  const hit=border.some(e=>touches(e,v.x,v.y,r));
  const outside=Math.abs(v.x)+r>land.spanX/2||Math.abs(v.y)+r>land.spanY/2;
  let support=valley,blocked=false;
  if(!hit){
   for(const b of local){
    if(!overlaps(b,v.x,v.y,0))continue;
    // No boundary crosses this tile. Scan the center for parity.
    let inside=false;
    for(const ring of b.rings)m.spend(ring.length);
    // Cells on one scanline use the same crossing coordinates. Retain
    // strict comparisons at vertices, hole parity and the full ring charge.
    let xs=b.crossings.get(v.y);
    if(!xs){
     xs=[];
     for(const ring of b.rings)for(let i=0,j=ring.length-1;i<ring.length;j=i++){
      const a=ring[j],p=ring[i];
      if((a.y>v.y)!==(p.y>v.y))xs.push(a.x+(v.y-a.y)*(p.x-a.x)/(p.y-a.y));
     }
     b.crossings.set(v.y,xs);
    }
    for(const x of xs)if(v.x<x)inside=!inside;
    if(!inside)continue;
    if(!b.support){blocked=true;break;}
    if(b.support.depth>support.depth)support=b.support;
   }
   if(blocked)return;
  }
  const cut=outside&&!support.depth;
  if(!hit&&cut&&(Math.abs(v.x)-r>=land.spanX/2||Math.abs(v.y)-r>=land.spanY/2))return;
  if(n>=10&&(border.length||cut)){
   const step=n===20?10:hit||cut?2:5;
   for(let i=0;i<n;i+=step)for(let j=0;j<n;j+=step)visit(x+i,y+j,step,border,local);
   return;
  }
  if(hit||cut)return;
  const id=cells.length;
  cells.push({...v,n,support});counts[n]++;
  for(let j=y-y0;j<y-y0+n;j++)labels.fill(id,j*size+x-x0,j*size+x-x0+n);
 }
 for(let y=y0;y<y0+size;y+=20)for(let x=x0;x<x0+size;x+=20)
  visit(x,y,20,edges,areas.filter(b=>overlaps(b,x+10,y+10,10)));
 // A one-metre ownership index joins unlike resolutions by shared
 // edge length. No diagonal joins or merging unrelated level surfaces.
 const groups=[],seen=new Set(),anchors=new Set();
 // Compare against actual coarse sample centers, including the wider
 // pitch used for large maps. This is local evidence, never a global count.
 if(coarse)for(const site of coarse.sites)for(const p of site.cells){
  const u=Math.floor(p.x-x0),v=Math.floor(p.y-y0);
  if(u<0||v<0||u>=size||v>=size)continue;
  const k=labels[v*size+u];
  if(k>=0&&cells[k].support.height===site.height)anchors.add(k);
 }
 for(let id=0;id<cells.length;id++){
  if(seen.has(id))continue;
  const component=[id],support=cells[id].support;
  seen.add(id);
  function join(x,y){
   if(x<0||y<0||x>=size||y>=size)return;
   const k=labels[y*size+x];
   if(k>=0&&!seen.has(k)&&cells[k].support===support){seen.add(k);component.push(k);}
  }
  let area=0;
  for(const k of component){
   const {x,y,n}=cells[k],u=x-x0-n/2,v=y-y0-n/2;
   area+=n*n;
   for(let i=0;i<n;i++){join(u-1,v+i);join(u+n,v+i);join(u+i,v-1);join(u+i,v+n);}
  }
  if(area>=width*length)groups.push({...support,area,coarse:coarse?component.some(k=>anchors.has(k)):null,cells:component.map(k=>cells[k]),fits:[]});
 }
 function exact(p,ring,id){
  const shape=[{outer:ring,holes:[]}],r=Math.hypot(length,width)/2+1e-6;
  if(ring.some(v=>v.x<x0||v.x>x0+size||v.y<y0||v.y>y0+size||
   (id===null&&(Math.abs(v.x)>land.spanX/2||Math.abs(v.y)>land.spanY/2))))return false;
  let found=valley;
  for(const b of areas){
   if(!overlaps(b,p.x,p.y,r))continue;
   if(!b.support){if(nwGeometryPolygonsContact(shape,b.shape,m))return false;continue;}
   if(nwGeometryPointLocation(p,b.shape,m)==='inside'&&b.support.depth>found.depth)found=b.support;
   for(const rim of b.rings)if(nwGeometryPathHitsPolygons([...rim,rim[0]],0,shape,m))return false;
  }
  if(found.id!==id)return false;
  for(const e of lines)if(overlaps(e,p.x,p.y,r)){
   if(e.tag==='junction'?nwGeometryPointLocation(e.a,shape,m)!=='outside':nwGeometryPathHitsPolygons([e.a,e.b],e.r,shape,m))return false;
  }
  return true;
 }
 // Favor centers with space for the short dimension. Use the actual
 // nearby rim tangent so curved ledges can yield several orientations.
 let attempts=0;
 const sites=[],accepted=[];
 // Nearness scores saturate at 80 m. Distant buildings cannot affect a
 // probe with a half diagonal under 11 m. Cache local edge lists.
 const bins=new Map();
 function distance(e,px,py){
  const x=px-e.ax,y=py-e.ay;
  const t=Math.max(0,Math.min(1,(x*e.dx+y*e.dy)/e.squared));
  return Math.sqrt((x-t*e.dx)**2+(y-t*e.dy)**2)-e.r;
 }
 function search(p){
  const x=Math.floor(p.x/20)*20+10,y=Math.floor(p.y/20)*20+10,key=x+','+y;
  let bin=bins.get(key);
  if(!bin){
   m.spend(edges.length+1);
   const list=edges.filter(e=>overlaps(e,x,y,e.category?90:28));
   // Distance to a segment changes by at most the displacement. Across
   // this bin the gap to the nearest edge of the same kind can shrink
   // by at most 2 * hypot(10,10). Preserve ties and original scan order.
   const nearest=[Infinity,Infinity,Infinity,Infinity];
   const distances=list.map(e=>{
    const d=distance(e,x,y);
    nearest[e.category]=Math.min(nearest[e.category],d);
    return d;
   });
   bin={charge:list.length+1,edges:list.filter((e,i)=>distances[i]<=nearest[e.category]+29)};
   bins.set(key,bin);
  }
  return bin;
 }
 for(const g of groups){
  const choices=[];
  const centers=g.cells.slice();
  // Also probe shared seams. Two 2 m cells can straddle the only usable
  // centerline of a 14 m ledge with a 12 m wide footprint.
  if(width>=9)for(const p of g.cells){
   if(p.n!==2)continue;
   const k=(p.y-y0)*size+p.x-x0;
   for(const i of [k+1,k+size]){
    const q=cells[labels[i]];
    if(q?.support===p.support&&q.n===2&&Math.abs(q.x-p.x)+Math.abs(q.y-p.y)===2)
     centers.push({x:(p.x+q.x)/2,y:(p.y+q.y)/2});
   }
  }
  for(const p of centers){
   let clearance=Infinity,road=Infinity,water=Infinity,cliff=Infinity,tangent=0,streetAngle=0;
   const nearby=search(p);m.spend(nearby.charge);
   for(const e of nearby.edges){
    const d=distance(e,p.x,p.y),dx=e.dx,dy=e.dy;
    if(d<=width/2){clearance=d;break;}
    if(d<clearance){clearance=d;tangent=Math.atan2(dy,dx);}
    if(e.category===1)cliff=Math.min(d,cliff);
    if(e.category===3)water=Math.min(d,water);
    if(e.category===2&&d<road){road=d;streetAngle=Math.atan2(dy,dx);}
   }
   if(clearance<=width/2)continue;
   const near=d=>Math.max(0,1-d/80);
   const score=near(road)*3+near(water)*2+near(cliff)*2+Math.min(1,clearance/length);
   const radius=Math.min(18,clearance,80-Math.abs(p.x-x0-80),80-Math.abs(p.y-y0-80),
    g.id===null?Math.min(land.spanX/2-Math.abs(p.x),land.spanY/2-Math.abs(p.y)):Infinity);
   choices.push({x:p.x,y:p.y,score,clearance,radius,tangent,road,water,cliff,streetAngle});
  }
  choices.sort((a,b)=>b.score-a.score);
  let probes=0;
  for(const p of choices){
   if(g.fits.length>=8||probes>=32||attempts>=512)break;
   if(g.fits.some(f=>Math.hypot(f.x-p.x,f.y-p.y)<width))continue;
   for(const angle of new Set([p.tangent,0,Math.PI/2,p.tangent+Math.PI/2])){
    if(probes>=32||attempts>=512)break;
    attempts++;probes++;
    const c=Math.cos(angle),s=Math.sin(angle);
    const ring=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>({
     x:p.x+(u*length*c-v*width*s)/2||0,y:p.y+(u*length*s+v*width*c)/2||0}));
    const box=[{outer:ring,holes:[]}];
    if(accepted.some(f=>Math.abs(p.x-f.x)<=length+width&&Math.abs(p.y-f.y)<=length+width&&
       nwGeometryPolygonsContact(box,[{outer:f.ring,holes:[]}],m)))continue;
    if(!exact(p,ring,g.id))continue;
    // Facing length is only a projection parallel to the nearest road.
    const t=angle-p.streetAngle;
    const frontage=p.road<=80?length*Math.abs(Math.cos(t))+width*Math.abs(Math.sin(t)):null;
    const fit={...p,ring,angle,frontage};
    accepted.push(fit);g.fits.push(fit);break;
   }
  }
  if(!g.fits.length)continue;
  g.score=g.fits[0].score+Math.min(1,g.fits.length/6);
  g.cells=g.cells.map(({x,y,n})=>({x,y,n}));
  sites.push(g);
 }
 sites.sort((a,b)=>b.score-a.score);
 return {x:x0+80,y:y0+80,size,phase,kind,counts,samples,attempts,limited:attempts===512,sites,work:m.snapshot().spent};
}
