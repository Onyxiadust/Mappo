// IX-C. A roof is a display surface over an accepted plan. All computation
// is in a frame parallel to a wall. No vertices are written back to the map.
const NW_PITCHED_CACHE=new WeakMap();
const NW_PITCH_EPS=1e-8;
function nwRoofSignedArea(points){
 let area=0;
 const origin=points[0];
 for(let i=2;i<points.length;i++){
  const a=points[i-1],b=points[i];
  area+=(a.x-origin.x)*(b.y-origin.y)-(a.y-origin.y)*(b.x-origin.x);
 }
 return area/2;
}
function nwRoofAt(f,p){return f.x*p.x+f.y*p.y+f.c;}
function nwRoofDifference(a,b){return {x:a.x-b.x,y:a.y-b.y,c:a.c-b.c};}
function nwRoofClip(points,plane){
 // Intersect a convex patch with the nonnegative side of a plane.
 const out=[];
 let a=points.at(-1),da=nwRoofAt(plane,a);
 for(const b of points){
  const db=nwRoofAt(plane,b);
  if((da< -NW_PITCH_EPS&&db>NW_PITCH_EPS)||(da>NW_PITCH_EPS&&db< -NW_PITCH_EPS)){
   const t=da/(da-db);
   out.push({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t});
  }
  if(db>=-NW_PITCH_EPS)out.push(b);
  a=b;da=db;
 }
 return out.length>=3&&nwRoofSignedArea(out)>1e-10?out:null;
}
function nwRoofSlice(points,planes){
 // The roof over one wall segment is the maximum of the segment's
 // normal distances and its two end caps. Keep only the nearest wall.
 // Order by distance at the strip center. A nearby wall usually
 // discards remote cones before they generate any temporary fragments.
 const center={x:0,y:0};
 for(const p of points){center.x+=p.x/points.length;center.y+=p.y/points.length;}
 const ordered=planes.map(cone=>({cone,d:Math.max(...cone.map(f=>nwRoofAt(f,center)))})).sort((a,b)=>a.d-b.d);
 let patches=[];
 for(const {cone} of ordered){
  const kept=[],replace=[];
  if(!patches.length)replace.push(points);
  for(const patch of patches){
   const {face,ring}=patch;
   const cuts=[];
   let skip=false;
   for(const p of cone){
    const c=nwRoofDifference(face,p);
    let min=Infinity,max=-Infinity;
    for(const v of ring){const d=nwRoofAt(c,v);min=Math.min(min,d);max=Math.max(max,d);}
    if(max<=NW_PITCH_EPS){skip=true;break;}
    if(min< -NW_PITCH_EPS)cuts.push(c);
   }
   if(skip){kept.push(patch);continue;}
   let piece=ring;
   for(const c of cuts){
    const above=nwRoofClip(piece,{x:-c.x,y:-c.y,c:-c.c});
    if(above)kept.push({face,ring:above});
    piece=nwRoofClip(piece,c);
    if(!piece)break;
   }
   if(piece)replace.push(piece);
  }
  for(const ring of replace)for(const face of cone){
   let piece=ring;
   for(const other of cone)if(other!==face){
    piece=nwRoofClip(piece,nwRoofDifference(face,other));
    if(!piece)break;
   }
   if(piece)kept.push({face,ring:piece});
  }
  patches=kept;
  if(patches.length>256)return null;
 }
 return patches;
}

// Record only shared edges where the two slopes actually differ. A long
// edge can meet several shorter pieces across a slab or wing junction.
function nwRoofCreases(patches){
 const lines=new Map(),seams=[];
 for(const {face,ring} of patches)for(let i=0;i<ring.length;i++){
  const p=ring[i],q=ring[(i+1)%ring.length],length=Math.hypot(q.x-p.x,q.y-p.y);
  if(length<1e-6)continue;
  let x=(q.x-p.x)/length,y=(q.y-p.y)/length;
  const sign=(Math.abs(x)<1e-7?y:x)<0?-1:1;
  x*=sign;y*=sign;
  const offset=x*p.y-y*p.x,first=x*p.x+y*p.y,last=x*q.x+y*q.y;
  const key=[x,y,offset].map(v=>Math.round(v*1e6)).join('/');
  if(!lines.has(key))lines.set(key,[]);
  const list=lines.get(key),lo=Math.min(first,last),hi=Math.max(first,last);
  for(const e of list){
   if(e.sign===sign)continue;
   const l=Math.max(lo,e.lo),r=Math.min(hi,e.hi);
   if(r-l<1e-5)continue;
   const delta=nwRoofDifference(face,e.face);
   const slope=sign*(delta.y*x-delta.x*y);
   if(Math.abs(slope)<1e-5)continue;
   const point=t=>({x:t*x-y*offset,y:t*y+x*offset});
   const a=point(l),b=point(r);
   const kind=slope>0?'valley':Math.abs(nwRoofAt(face,a)-nwRoofAt(face,b))<1e-6?'ridge':'hip';
   seams.push({kind,a,b});
  }
  list.push({lo,hi,face,sign});
 }
 return seams;
}
function nwPitchPart(poly,profile){
 const rings=[poly.outer,...poly.holes],edges=[];
 let length=0,origin,u,v;
 for(let i=0;i<poly.outer.length;i++){
  const a=poly.outer[i],b=poly.outer[(i+1)%poly.outer.length],d=Math.hypot(b.x-a.x,b.y-a.y);
  if(d>length+1e-7){origin=a;length=d;u=(b.x-a.x)/d;v=(b.y-a.y)/d;}
 }
 const local=p=>({x:u*(p.x-origin.x)+v*(p.y-origin.y),y:u*(p.y-origin.y)-v*(p.x-origin.x)});
 const world=p=>({x:origin.x+u*p.x-v*p.y,y:origin.y+v*p.x+u*p.y});
 let left=Infinity,right=-Infinity,bottom=Infinity,top=-Infinity;
 const outline=poly.outer.map(local);
 for(const p of outline){
  left=Math.min(left,p.x);right=Math.max(right,p.x);
  bottom=Math.min(bottom,p.y);top=Math.max(top,p.y);
 }
 // Extreme or numerically unstable drawings still get a pitched pair
 // of planes. The renderer clips these to the original rings and holes.
 function fallback(){
  const mid=(bottom+top)/2;
  const rect=(a,b)=>[{x:left,y:a},{x:right,y:a},{x:right,y:b},{x:left,y:b}].map(world);
  return {fallback:true,faces:[{ring:rect(bottom,mid),nx:v,ny:-u},{ring:rect(mid,top),nx:-v,ny:u}],
   seams:[{kind:'ridge',a:world({x:left,y:mid}),b:world({x:right,y:mid})}]};
 }
 if(rings.reduce((n,r)=>n+r.length,0)>48)return fallback();
 const ys=[];
 for(const ring of rings){
  const points=ring.map(local);
  for(let i=0;i<points.length;i++){
   const a=points[i],b=points[(i+1)%points.length];
   const len=Math.hypot(b.x-a.x,b.y-a.y);
   if(len<1e-7)return fallback();
   edges.push({a,b,x:(b.x-a.x)/len,y:(b.y-a.y)/len,len,outer:ring===poly.outer});
   ys.push(a.y);
  }
 }
 const parallel=edges.every(e=>Math.abs(e.x)<1e-8||Math.abs(e.y)<1e-8);
 const planes=[];
 for(const [i,e] of edges.entries()){
  const {a,b,x,y,outer}=e;
  // Open short convex end walls for a gable. A courtyard or re-entrant
  // corner always keeps its eave. Angled walls use the hipped solution.
  if(profile==='gabled'&&parallel&&outer&&Math.abs(x)<1e-8){
   const n=outline.length,prev=edges[(i+n-1)%n],next=edges[(i+1)%n];
   if(prev.x*y>0&&next.x*y<0)continue;
  }
  const c=y*a.x-x*a.y;
  planes.push([{x:-y,y:x,c},{x:y,y:-x,c:-c},{x:-x,y:-y,c:x*a.x+y*a.y},{x,y,c:-x*b.x-y*b.y}]);
 }
 // Even-odd horizontal slices give convex trapezoids, including the
 // strips either side of an open court. No bridge across a hole is needed.
 ys.sort((a,b)=>a-b);
 const patches=[];
 const convex=rings.length===1&&edges.every(({x,y},i)=>{
  const b=edges[(i+1)%edges.length];return x*b.y-y*b.x>=-1e-9;
 });
 if(convex){
  // For a convex outline the nearest supporting plane is exact. This
  // avoids artificial valleys at the clipped corners of polygonal towers.
  const faces=[];
  for(const [face] of planes)if(!faces.some(f=>Math.abs(face.x-f.x)+Math.abs(face.y-f.y)<1e-10))faces.push(face);
  for(const face of faces){
   let ring=outline;
   for(const other of faces)if(other!==face){
    ring=nwRoofClip(ring,nwRoofDifference(other,face));
    if(!ring)break;
   }
   if(ring)patches.push({face,ring});
  }
 }else for(let i=1;i<ys.length;i++){
  const lo=ys[i-1],hi=ys[i],mid=(lo+hi)/2;
  if(hi-lo<1e-8)continue;
  const at=(e,y)=>e.a.x+(y-e.a.y)*e.x/e.y;
  const walls=edges.filter(e=>(e.a.y>mid)!==(e.b.y>mid)).sort((a,b)=>at(a,mid)-at(b,mid));
  if(walls.length%2)return fallback();
  for(let j=0;j<walls.length;j+=2){
   const a=walls[j],b=walls[j+1];
   const strip=[{x:at(a,lo),y:lo},{x:at(b,lo),y:lo},{x:at(b,hi),y:hi},{x:at(a,hi),y:hi}];
   const pieces=nwRoofSlice(strip,planes);
   if(!pieces||patches.length+pieces.length>600)return fallback();
   patches.push(...pieces);
  }
 }
 const goal=Math.abs(nwRoofSignedArea(outline))-poly.holes.reduce((n,h)=>n+Math.abs(nwRoofSignedArea(h)),0);
 const area=patches.reduce((n,p)=>n+nwRoofSignedArea(p.ring),0);
 if(!patches.length||!Number.isFinite(area)||Math.abs(area-goal)>Math.max(1e-6,goal*1e-6))return fallback();
 const faces=patches.map(({face,ring})=>({nx:-u*face.x+v*face.y,ny:-v*face.x-u*face.y,
  ring:ring.map(p=>({...world(p),z:Math.max(0,nwRoofAt(face,p))}))}));
 const seams=nwRoofCreases(patches).map(({a,b,kind})=>({kind,a:world(a),b:world(b)}));
 return {faces,seams,fallback:false};
}
// A new editor plan can replace all area objects after a single edit.
// Reuse only an exact coordinate match. Weak references do not retain a
// closed city or old revisions. Limit the index even during long sessions.
const NW_RECENT_PITCHES=new Map();
export function nwPitchedRoof(area,profile='hipped'){
 let cache=NW_PITCHED_CACHE.get(area);
 if(!cache){cache=new Map();NW_PITCHED_CACHE.set(area,cache);}
 if(cache.has(profile))return cache.get(profile);
 const share=typeof WeakRef==='function'&&area.id&&area.polygons.length<=4;
 const key=share?profile+':'+area.id:null;
 const signature=share?JSON.stringify(area.polygons):null;
 const prior=share&&NW_RECENT_PITCHES.get(key);
 const match=prior&&prior.signature===signature&&prior.roof.deref();
 const roof=match||area.polygons.map(p=>{
  const part=nwPitchPart(p,profile),groups=new Map();
  for(const {nx,ny,ring} of part.faces){
   const key=Math.round(nx*1e7)+'/'+Math.round(ny*1e7);
   if(!groups.has(key))groups.set(key,{nx,ny,rings:[]});
   groups.get(key).rings.push(ring);
  }
  return {...part,groups:[...groups.values()]};
 });
 cache.set(profile,roof);
 if(share&&signature.length<=4096){
  NW_RECENT_PITCHES.delete(key);
  if(NW_RECENT_PITCHES.size>=4096)NW_RECENT_PITCHES.delete(NW_RECENT_PITCHES.keys().next().value);
  NW_RECENT_PITCHES.set(key,{signature,roof:new WeakRef(roof)});
 }
 return roof;
}
