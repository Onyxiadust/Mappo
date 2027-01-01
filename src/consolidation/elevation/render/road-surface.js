import {nwRenderBuffer} from 'mappo:native';
// road surface · preview-renderer.js


export function fit(source,bands,lakes,buildings,junctions=[],prior=null){
 const {nx,ny,dx,dy,width,height}=source;
 function ring(points){
  const edges=points.map((a,i)=>{
   const b=points[(i+1)%points.length],u=b.x-a.x,v=b.y-a.y;
   return {a,b,u,v,len2:u*u+v*v,left:Math.min(a.x,b.x),right:Math.max(a.x,b.x),
    low:Math.min(a.y,b.y),high:Math.max(a.y,b.y)};
  });
  return (x,y)=>{
   let inside=false,d=Infinity;
   for(const {a,b,u,v,len2,left,right,low,high} of edges){
    if((a.y>y)!==(b.y>y)&&x<a.x+u*(y-a.y)/v)inside=!inside;
    // Every edge still participates in the crossing test. Only skip
    // projection when its bounding box is strictly farther away.
    const ex=x<left?left-x:x>right?x-right:0,ey=y<low?low-y:y>high?y-high:0;
    if(ex*ex+ey*ey>d+1e-8)continue;
    const p=x-a.x,q=y-a.y,t=Math.min(1,Math.max(0,(p*u+q*v)/len2));
    d=Math.min(d,(p-t*u)**2+(q-t*v)**2);
   }
   return Math.sqrt(d)*(inside?-1:1);
  };
 }
 // Survey inputs stay fixed for High Pass. Reuse their constraints and
 // unchanged signed distances, then relax the whole grid so edits can
 // propagate beyond the old and new mountain bounds.
 const count=(nx+1)*(ny+1),distances=new Map();
 const shelves=bands.map(b=>{
  const key=JSON.stringify(b.ring),saved=prior?.distances.get(key);
  const field=saved??(distances.size<64?new Float64Array(count):null);
  if(field)distances.set(key,field);
  return {test:ring(b.ring),p:b.ring[0],rise:b.rise,field,saved};
 });
 for(const a of shelves)a.depth=shelves.filter(b=>a!==b&&b.test(a.p.x,a.p.y)<0).length;
 // Outside 37 m the ramp is capped at 32 m and the lowland
 // contribution is zero. Keep both signs separate. Re-evaluate all
 // nodes when nesting changes and always relax the entire new plane.
 const fields=shelves.map(s=>s.field),depths=shelves.map(s=>s.depth);
 const initial=new Float64Array(count);
 const comparable=prior?.initial?.length===count&&prior.depths.length===depths.length&&
  depths.every((d,i)=>d===prior.depths[i]&&fields[i]&&prior.fields[i]);
 const changed=[];
 if(comparable)for(let i=0;i<fields.length;i++){
  if(fields[i]!==prior.fields[i])changed.push({s:shelves[i],old:prior.fields[i]});
 }
 let reused=0;
 const basins=lakes.map(ring);
 const raw=[],caps=[],limits=prior?.limits??new Float64Array(count*2);
 for(let j=0;j<=ny;j++){
  const row=[],cap=[];raw.push(row);caps.push(cap);
  for(let i=0;i<=nx;i++){
   const x=i*dx-width/2,y=j*dy-height/2;
   const k=j*(nx+1)+i;
   if(!prior){
    const distance=Math.min(...buildings.map(p=>Math.hypot(x-p.x,y-p.y)));
    const landing=junctions.some(p=>Math.hypot(p.x-x,p.y-y)<16);
    limits[2*k]=distance<24||landing ? .042 : distance<34 ? .078 : .135;
    limits[2*k+1]=Math.min(...basins.map(distance=>distance(x,y)))-Math.hypot(dx,dy);
   }
   cap.push(limits[2*k]);
   let same=comparable;
   for(const {s,old} of changed){
    const d=s.saved?s.saved[k]:(s.field[k]=s.test(x,y)),v=old[k];
    if(d!==v&&!(d>=37&&v>=37)&&!(d<=-37&&v<=-37))same=false;
   }
   if(same){row.push(initial[k]=prior.initial[k]);reused++;continue}
   let depth=-1,inner=Infinity,outer=Infinity;
   for(const s of shelves){
    s.d=comparable?s.field[k]:s.saved?s.saved[k]:s.test(x,y);
    if(s.field&&!s.saved)s.field[k]=s.d;
    if(s.d<=0&&s.depth>depth){outer=-s.d;depth=s.depth}
   }
   for(const s of shelves)if(s.depth===depth+1&&s.d>=0)inner=Math.min(inner,s.d);
   const run=d=>Math.min(32,Math.max(.01,d-5));
   const start=run(outer),end=run(inner);
   const rise=depth<0?Math.max(0,2.5-Math.max(0,inner-4)*.078):2.5+depth*2+2*start/(start+end);
   const clearance=limits[2*k+1];
   row.push(initial[k]=Math.min(rise,Math.max(0,clearance*.145)));
  }
 }
 // Relax only high samples, leaving the lake beds intact. Bound
 // the grade across narrow shelves instead of inventing new cliffs.
 for(const step of [1,-1,1,-1])for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
  const a=step>0?i:nx-i,b=step>0?j:ny-j;
  raw[b][a]=Math.min(raw[b][a],(raw[b][a-step]??Infinity)+dx*caps[b][a],(raw[b-step]?.[a]??Infinity)+dy*caps[b][a]);
 }
 return {...source,z:raw,limits,distances,fields,depths,initial,reused};
}

export function absolute(grid,bands){
 const {nx,ny,dx,dy,width,height,z}=grid;
 const x0=-width/2,y0=-height/2;
 const cells=Array.from({length:nx*ny},()=>[]);
 const edges=[];
 for(const {ring} of bands)for(let n=0;n<ring.length;n++){
  const a=ring[n],b=ring[(n+1)%ring.length],u=b.x-a.x,v=b.y-a.y;
  if(!u&&!v)throw Error('Empty rim');
  const e={a,b,u,v};edges.push(e);
  const x1=Math.floor((Math.min(a.x,b.x)-x0)/dx),x2=Math.floor((Math.max(a.x,b.x)-x0)/dx);
  const y1=Math.floor((Math.min(a.y,b.y)-y0)/dy),y2=Math.floor((Math.max(a.y,b.y)-y0)/dy);
  for(let j=Math.max(0,y1);j<=Math.min(ny-1,y2);j++)
   for(let i=Math.max(0,x1);i<=Math.min(nx-1,x2);i++)cells[j*nx+i].push(e);
 }
 const masks=bands.map(b=>{
  const xs=b.ring.map(p=>p.x),ys=b.ring.map(p=>p.y);
  return {...b,l:Math.min(...xs),r:Math.max(...xs),bottom:Math.min(...ys),top:Math.max(...ys)};
 });
 function steps(x,y){
  let base=0,support='ground',rim=null;
  for(const {ring,rise,id,l,r,bottom,top} of masks){
   if(x<l||x>r||y<bottom||y>top)continue;
   let inside=false,on=false;
   for(let i=0,j=ring.length-1;i<ring.length;j=i++){
    const a=ring[i],b=ring[j];
    if((a.y>y)!==(b.y>y)&&x<(b.x-a.x)*(y-a.y)/(b.y-a.y)+a.x)inside=!inside;
    if(x>=Math.min(a.x,b.x)&&x<=Math.max(a.x,b.x)&&y>=Math.min(a.y,b.y)&&y<=Math.max(a.y,b.y)
      &&Math.abs((b.x-a.x)*(y-a.y)-(b.y-a.y)*(x-a.x))<1e-9)on=true;
   }
   if(on)rim=rise;
   else if(inside){base+=rise;support+='|'+id}
  }
  return {base,support,rim};
 }
 function sample(x,y){
  const p=(x-x0)/dx,q=(y-y0)/dy;
  if(p<0||q<0||p>nx||q>ny)return null;
  const i=Math.min(nx-1,Math.floor(p)),j=Math.min(ny-1,Math.floor(q)),f=p-i,g=q-j;
  const a=z[j][i],b=z[j][i+1],c=z[j+1][i+1],d=z[j+1][i];
  const slope=a+(f>=g?f*(b-a)+g*(c-b):g*(d-a)+f*(c-d));
  const {base,rim,support}=steps(x,y);
  return {height:base+slope,slope,base,support,other:rim===null?null:base+slope+rim};
 }
 function divide(poly,{a,u,v}){
  const left=[],right=[];
  const side=([x,y])=>(x-a.x)*v-(y-a.y)*u;
  for(let n=0;n<poly.length;n++){
   const p=poly[n],q=poly[(n+1)%poly.length],s=side(p),t=side(q);
   if(s>=-1e-10)left.push(p);
   if(s<=1e-10)right.push(p);
   if(s>1e-10&&t< -1e-10||s< -1e-10&&t>1e-10){
    const hit=p.map((x,i)=>x+(q[i]-x)*s/(s-t));
    left.push(hit);right.push(hit);
   }
  }
  return left.length>=3&&right.length>=3?[left,right]:[poly];
 }
 function faces(reuse=null){
  const out=[];
  for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
   const index=j*nx+i;
   if(reuse&&!reuse.dirty[index]){
    const row=reuse.previous[index];
    reuse.current[index]=row;
    for(const face of row)out.push(face);
    continue;
   }
   // An uncut cell has just two triangles. Use the same centroids,
   // winding and heights without allocating split polygons or reductions.
   if(!cells[index].length&&dx*dy>1e-9){
    const l=x0+i*dx,r=x0+(i+1)*dx,b=y0+j*dy,t=y0+(j+1)*dy;
    const first=steps((l+r+r)/3,(b+b+t)/3),second=steps((l+r+l)/3,(b+t+t)/3);
    const a=z[j][i],v=z[j][i+1],c=z[j+1][i+1],d=z[j+1][i];
    const f={support:first.support,vertices:[[l,b,a+first.base],[r,b,v+first.base],[r,t,c+first.base]]};
    const g={support:second.support,vertices:[[l,b,a+second.base],[r,t,c+second.base],[l,t,d+second.base]]};
    out.push(f,g);
    if(reuse)reuse.current[index]=[f,g];
    continue;
   }
   const offset=out.length;
   const p=(a,b)=>[x0+a*dx,y0+b*dy,z[b][a]];
   const a=p(i,j),b=p(i+1,j),c=p(i+1,j+1),d=p(i,j+1);
   let parts=[[a,b,c],[a,c,d]];
   for(const e of cells[j*nx+i])parts=parts.flatMap(piece=>divide(piece,e));
   for(const poly of parts){
    const mean=k=>poly.reduce((sum,p)=>sum+p[k],0)/poly.length;
    const {base,support}=steps(mean(0),mean(1));
    const ring=poly.map(([x,y,h])=>[x,y,h+base]);
    for(let k=2;k<ring.length;k++){
     const [a,b,c]=[ring[0],ring[k-1],ring[k]];
     const det=(b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1]);
     if(det>1e-9)out.push({support,vertices:[a,b,c]});
    }
   }
   if(reuse)reuse.current[index]=out.slice(offset);
  }
  return out;
 }
 function contours(tris,interval=1){
  if(!(interval>0&&Number.isFinite(interval)))throw Error('Invalid interval');
  const segments=[];
  for(const {vertices:t} of tris){
   const elevations=t.map(p=>p[2]),hi=Math.max(...elevations);
   for(let level=(Math.floor(Math.min(...elevations)/interval)+1)*interval;level<=hi;level+=interval){
    const points=[];
    for(let n=0;n<3;n++){
     const [x,y,a]=t[n],[u,v,b]=t[(n+1)%3];
     if((a<level)===(b<level))continue;
     const f=(level-a)/(b-a);
     points.push([x+f*(u-x),y+f*(v-y)]);
    }
    if(points.length===2&&Math.hypot(points[0][0]-points[1][0],points[0][1]-points[1][1])>1e-8)
     segments.push({level,points});
   }
  }
  return segments;
 }
 function ramp(r){
  const at=p=>sample(p.x,p.y);
  const a=at(r.points[0]),b=at(r.points.at(-1));
  if(!a||!b)return null;
  const run=r.points.slice(1).reduce((n,p,j)=>n+Math.hypot(p.x-r.points[j].x,p.y-r.points[j].y),0);
  const riseMm=Math.round((b.height-a.height)*1000);
  return {riseMm,grade:Math.abs(riseMm)/(10*run)};
 }
 return {sample,faces,contours,edges,ramp:roadGround(sample).ramp};
}

export function roadGround(sample){
 function ramp(r){
  const a=r.points[0],b=r.points.at(-1);
  const start=sample(a.x,a.y),end=sample(b.x,b.y);
  if(!start||!end)return null;
  let run=0;
  for(let i=1;i<r.points.length;i++){
   const p=r.points[i-1],q=r.points[i];run+=Math.hypot(q.x-p.x,q.y-p.y);
  }
  if(!run)return null;
  const riseMm=Math.round((end.height-start.height)*1000);
  return {riseMm,grade:Math.abs(riseMm)/(10*run)};
 }
 return {ramp};
}

export function roadGrades(sections){
 const nodes=new Map(),key=p=>p.x+','+p.y;
 function node(p,h){
  if(!nodes.has(key(p)))nodes.set(key(p),{h,links:[],count:0});
  return nodes.get(key(p));
 }
 for(const r of sections){
  const a=node(r.a,r.low),b=node(r.b,r.high);
  a.count++;b.count++;
  if(!r.ramp)continue;
  const budget=r.run*r.limit;
  const cost=Math.abs(a.h-b.h)>budget?budget*.98:budget;
  a.links.push({to:b,cost,run:r.run});b.links.push({to:a,cost,run:r.run});
 }
 // Bound a shared junction from both directions. Feasible networks stay unchanged.
 for(const sign of [1,-1]){
  const queue=[];
  for(const n of nodes.values())if(n.links.length){n.bound=n.h*sign;n.pending=true;queue.push(n)}
  for(let i=0;i<queue.length;i++){
   const n=queue[i];n.pending=false;
   for(const {to,cost} of n.links)if(to.bound>n.bound+cost){
    to.bound=n.bound+cost;
    if(!to.pending){queue.push(to);to.pending=true}
   }
  }
  for(const n of nodes.values())if(n.links.length)n.z=sign===1?n.bound:(n.z-n.bound)/2;
 }
 function tangent(n,g){
  if(n.count!==2||n.links.length!==2)return 0;
  const [l,r]=n.links;
  if((l.to.z-n.z)*(r.to.z-n.z)>=0)return 0;
  return Math.sign(g)*Math.min(...n.links.map(e=>Math.abs(e.to.z-n.z)/e.run));
 }

 for(const r of sections)if(r.ramp){
  const a=nodes.get(key(r.a)),b=nodes.get(key(r.b)),L=r.run;
  const g=(b.z-a.z)/L,u=tangent(a,g),v=tangent(b,g);
  // Integrate two linear grade transitions. Reserve enough run for the middle grade.
  const d=Math.min(.24*L,1.4*r.width,.99*L*Math.max(0,1-Math.abs(g)/r.limit));
  const mid=(b.z-a.z-d*(u+v)/2)/(L-d);
  function height(s){
   if(s<=0)return a.z;
   if(s>=L)return b.z;
   if(s<d)return a.z+u*s+(mid-u)*s*s/(2*d);
   const t=L-s;
   if(t<d)return b.z-v*t-(mid-v)*t*t/(2*d);
   return a.z+d*(u-mid)/2+mid*s;
  }
  r.profile={height,d,run:L,stats:{riseMm:Math.round((b.z-a.z)*1000),grade:Math.abs(g)*100,peak:100*Math.max(Math.abs(mid),Math.abs(u),Math.abs(v))}};
 }
 return nodes;
}

export function groundRoads(field,roads,junctions,wallShare){
 const {model,bands}=field;
 const key=JSON.stringify([roads.map(r=>[r.id,r.width,r.incline,r.points]),junctions]);
 if(field.drape?.model===model&&field.drape.key===key)return field.drape;
 function crossesStep(a,b){
  const u=b.x-a.x,v=b.y-a.y;
  for(const band of bands){
   if(!band.rise||!wallShare(band.id))continue;
   for(let i=0;i<band.ring.length;i++){
    const p=band.ring[i],q=band.ring[(i+1)%band.ring.length];
    const dx=q.x-p.x,dy=q.y-p.y,d=u*dy-v*dx;
    if(Math.abs(d)<1e-10)continue;
    const x=p.x-a.x,y=p.y-a.y,t=(x*dy-y*dx)/d,k=(x*v-y*u)/d;
    if(t>0&&t<1&&k>=0&&k<=1)return true;
   }
  }
  return false;
 }
 // Half-metre sections with an explicit centreline and both verges.
 function ribbon(a,b,width,deck){
  const len=Math.hypot(b.x-a.x,b.y-a.y);
  if(!len||!(width>0))return null;
  const u=(b.x-a.x)/len,v=(b.y-a.y)/len;
  const n=Math.max(1,Math.ceil(len*2)),m=2*Math.ceil(width);
  const heights=new Float64Array((n+1)*(m+1));
  const step=len/n,across=width/m;
  for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
   const w=j*across-width/2,x=a.x+i*step*u-w*v,y=a.y+i*step*v+w*u;
   const z=deck?deck(i*step,x,y):model.sample(x,y)?.height;
   if(!Number.isFinite(z))return null;
   heights[j*(n+1)+i]=z;
  }
  return {a,b,u,v,len,width,n,m,step,across,heights,deck};
 }
 const pieces=[],records=new Map(),nodes=[],widths=new Map();
 const coord=p=>p.x+','+p.y;
 const routes=roads.map(r=>{
  const frames=[],start=r.points[0],end=r.points.at(-1);
  let run=0;
  for(let i=1;i<r.points.length;i++){
   const a=r.points[i-1],b=r.points[i];
   frames.push({a,b,station:run});run+=Math.hypot(b.x-a.x,b.y-a.y);
  }
  const low=model.sample(start.x,start.y)?.height,high=model.sample(end.x,end.y)?.height;
  const ramp=!!r.incline&&run>0&&Number.isFinite(low+high)&&frames.some(({a,b})=>crossesStep(a,b));
  return {r,frames,a:start,b:end,run,low,high,ramp,width:r.width,limit:r.incline==='footRamp'?.5:.25};
 });
 const graph=roadGrades(routes);
 for(const {r,frames,a:start,b:end,run,ramp,profile} of routes){
  const z0=graph.get(coord(start)).z,z1=graph.get(coord(end)).z;
  function approach(s,x,y){
   const z=model.sample(x,y)?.height;
   const t=Math.min(1,(s<run/2?s:run-s)/Math.min(run/2,r.width));
   const target=s<run/2?z0:z1;
   return target==null?z:target+(z-target)*t*t*(3-2*t);
  }
  const segments=[];
  for(const {a,b,station} of frames){
   const piece=ribbon(a,b,r.width,ramp?d=>profile.height(station+d):
    z0!=null||z1!=null?(d,x,y)=>approach(station+d,x,y):null);
   if(piece){segments.push(piece);pieces.push(piece)}
  }
  for(const p of [start,end])widths.set(coord(p),Math.max(widths.get(coord(p))||0,r.width));
  records.set(r.id,{ramp,segments,profile});
 }
 for(const j of junctions){
  const p=j.position,w=widths.get(coord(p));if(!w)continue;
  const z=graph.get(coord(p)).z;
  const tile=ribbon({x:p.x-w/2,y:p.y},{x:p.x+w/2,y:p.y},w,z==null?null:(_,x,y)=>onRoad({x,y})??z);
  if(tile)nodes.push({p,tile});
 }
 function at(p){
  const z=onRoad(p);
  if(z!=null)return z;
  for(const {p:q,tile} of nodes)if(Math.hypot(q.x-p.x,q.y-p.y)<=tile.width/2)return graph.get(coord(q)).z??model.sample(p.x,p.y)?.height;
 }
 function onRoad(p){
  let nearest=Infinity,height;
  for(const s of pieces){
   const x=p.x-s.a.x,y=p.y-s.a.y,d=x*s.u+y*s.v,w=Math.abs(y*s.u-x*s.v);
   if(w>s.width/2||d<0||d>s.len||w>=nearest)continue;
   nearest=w;height=s.deck?s.deck(d,p.x,p.y):model.sample(p.x,p.y)?.height;
  }
  return height;
 }
 return field.drape={key,model,records,nodes,at};
}

export function shadeRoad(ctx,s,xy,zoom){
 // Orthographic projection keeps x/y fixed. Light the actual road cross
 // section from its two tangents, keeping the authored pavement visible.
 const {n,m,heights:h,step,across,u,v}=s;
 if(!s.light){
  const tile=nwRenderBuffer(typeof document==='undefined'?null:document);tile.width=n;tile.height=m;
  const brush=tile.getContext('2d'),image=brush.createImageData(n,m);
  for(let j=0;j<m;j++)for(let i=0;i<n;i++){
   const k=j*(n+1)+i,a=h[k],b=h[k+1],c=h[k+n+1],d=h[k+n+2];
   const along=(b+d-a-c)/(2*step),cross=(c+d-a-b)/(2*across);
   const grade=(u-v)*along-(v+u)*cross;
   const tint=Math.tanh(grade*5),idx=4*((m-1-j)*n+i);
   image.data[idx]=tint>0?255:57;image.data[idx+1]=tint>0?244:43;
   image.data[idx+2]=tint>0?211:29;image.data[idx+3]=Math.abs(tint)*64;
  }
  brush.putImageData(image,0,0);s.light=tile;
 }
 const p=xy(s.a);
 ctx.save();ctx.translate(p.x,p.y);ctx.rotate(-Math.atan2(v,u));
 ctx.drawImage(s.light,0,-s.width*zoom/2,s.len*zoom,s.width*zoom);ctx.restore();
}
