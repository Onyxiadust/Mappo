// Detached REL-02 experiment. Coordinates and input heights in metres.
// Input is a conforming triangulation with duplicated vertices at sharp drops.
// Output heights round once to mm. Grades are signed rise/run.
const eps=1e-9;
const cross=([x,y],[u,v],[a,b])=>(u-x)*(b-y)-(v-y)*(a-x);
const cmp=([x,y],[u,v])=>x-u||y-v;
const edges=p=>p.map((a,i)=>[a,p[(i+1)%p.length]]);
const area=p=>edges(p).reduce((s,[a,b])=>s+cross(p[0],a,b),0)/2;
const first=p=>p.reduce((a,b)=>cmp(a,b)<0?a:b);
// Stabilize half-mm ties across equivalent plane evaluations. Round ties
// toward positive infinity. Suppress numerical noise only at the output.
function mm(z){
 const value=z*1000,half=Math.floor(value)+0.5;
 return Math.round(Math.abs(value-half)<1e-7?half:value)||0;
}
const gradient=value=>Math.round(value*1e12)/1e12||0;
function ring(points,n){
 if(!Array.isArray(points)||points.length<3||points.some(p=>p.length!==n||!p.every(Number.isFinite)))throw Error('invalid polygon');
 const p=points.map(v=>v.slice());
 if(area(p)<0)p.reverse();
 const i=p.indexOf(first(p));
 const q=p.slice(i).concat(p.slice(0,i));
 if(edges(q).some(([a,b])=>q.some(v=>v!==a&&v!==b&&cross(a,b,v)<=eps)))throw Error('expected strictly convex ring');
 return q;
}
function plane({support,vertices}){
 if(typeof support!=='string'||!support||vertices.length!==3)throw Error('invalid patch');
 const v=ring(vertices,3),[a,b,c]=v,d=cross(a,b,c);
 const gx=((b[2]-a[2])*(c[1]-a[1])-(c[2]-a[2])*(b[1]-a[1]))/d;
 const gy=((c[2]-a[2])*(b[0]-a[0])-(b[2]-a[2])*(c[0]-a[0]))/d;
 return {key:JSON.stringify([support,v]),support,v,gx,gy,
  z:([x,y])=>a[2]+gx*(x-a[0])+gy*(y-a[1])};
}
// Clip the footprint against each planar piece. Linear extrema are at
// intersection vertices, including vertices entirely inside the footprint.
function clip(poly,triangle){
 for(const [a,b] of edges(triangle)){
  const next=[];
  for(const [s,t] of edges(poly)){
   const u=cross(a,b,s),v=cross(a,b,t);
   if(u>=-eps)next.push(s);
   if((u>eps&&v< -eps)||(u< -eps&&v>eps)){
    const f=u/(u-v);
    next.push([s[0]+f*(t[0]-s[0]),s[1]+f*(t[1]-s[1])]);
   }
  }
  poly=next;
 }
 return poly;
}
export function prepare(input,makeIndex=null){
 const planes=input.map(plane).sort((a,b)=>a.key<b.key?-1:a.key>b.key?1:0);
 const index=makeIndex?.(planes,eps);
 for(const [i,t] of planes.entries())for(const u of index?index.prior(i):planes.slice(0,i)){
  if(area(clip(t.v,u.v))>eps)throw Error('overlapping patch interiors');
 }
 function point(p){
  if(p.length!==2||!p.every(Number.isFinite))throw Error('invalid point');
  const sides=new Map();
  for(const t of index?index.at(p):planes)if(edges(t.v).every(([a,b])=>cross(a,b,p)>=-eps)){
   const side={support:t.support,heightMm:mm(t.z(p)),dx:gradient(t.gx),dy:gradient(t.gy)};
   sides.set(JSON.stringify(side),side);
  }
  const all=[...sides.values()];
  const kind=!all.length?'outside':new Set(all.map(s=>s.heightMm)).size>1?'cliff':
   new Set(all.map(s=>JSON.stringify([s.dx,s.dy]))).size>1?'crease':'surface';
  return {kind,sides:all};
 }
 function footprint(outline,direction){
  const poly=ring(outline,2),supports=new Set();
  let min=Infinity,max=-Infinity,covered=0,cliff=false,grade=null,bank=null;
  for(const t of index?index.over(poly):planes){
   const part=clip(poly,t.v);
   if(!part.length)continue;
   const size=area(part);
   for(const [x,y] of part)if(point([x,y]).kind==='cliff')cliff=true;
   if(size<=eps)continue; // edge-only contact has no supporting area
   covered+=size;
   supports.add(t.support);
   for(const p of part){
    min=Math.min(min,t.z(p));max=Math.max(max,t.z(p));
   }
   if(direction){
    const [x,y]=direction,at=first(part).slice(0,2);
    grade=steeper(grade,{rise:gradient(t.gx*x+t.gy*y),at});
    bank=steeper(bank,{rise:gradient(t.gy*x-t.gx*y),at});
   }
  }
  if(!supports.size||Math.abs(area(poly)-covered)>eps*Math.max(1,area(poly)))throw Error('incomplete terrain');
  return {minMm:mm(min),maxMm:mm(max),supports:[...supports].sort(),cliff,...(direction?{grade,bank}:{})};
 }
 function steeper(a,b){return !a||Math.abs(b.rise)>Math.abs(a.rise)?b:a;}
 function route(line,width){
  if(!(width>0&&Number.isFinite(width))||line.length<2)throw Error('invalid route');
  let grade=null,bank=null;
  const sections=[];
  function inspect(poly,dir,index){
   const info=footprint(poly,dir);
   sections.push(info);
   grade=steeper(grade,{...info.grade,index});
   bank=steeper(bank,{...info.bank,index});
  }
  let prev;
  for(let i=0;i<line.length-1;i++){
   const a=line[i],b=line[i+1],dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy);
   if(!Number.isFinite(len)||len<=eps)throw Error('invalid segment');
   const dir=[dx/len,dy/len],r=width/2;
   const offset=(p,s)=>[p[0]-s*r*dir[1],p[1]+s*r*dir[0]];
   inspect([offset(a,1),offset(a,-1),offset(b,-1),offset(b,1)],dir,i);
   if(prev){
    const turn=cross([0,0],prev.dir,dir);
    if(Math.abs(turn)>eps){
     const side=-Math.sign(turn),join=[a,prev.offset(a,side),offset(a,side)];
     inspect(join,prev.dir,i-1);inspect(join,dir,i);
    }else if(prev.dir[0]*dir[0]+prev.dir[1]*dir[1]<0)throw Error('reversal');
   }
   prev={dir,offset};
  }
  return {grade,bank,cliff:sections.some(s=>s.cliff),sections};
 }
 return Object.freeze({point,footprint,route});
}
