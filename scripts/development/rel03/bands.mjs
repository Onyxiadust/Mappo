// Compatibility adapter for validated native bands. No new archive fields.
// Use native exact orientation only as a geometric primitive. Membership is
// computed by triangle coverage, independently of native ring winding.
import {nwOrientation} from '../../../src/native/engine/world-geometry.js';
import {prepare} from '../rel02/ground.mjs';
const turn=nwOrientation;
const inTriangle=([a,b,c],p)=>turn(a,b,p)>=0&&turn(b,c,p)>=0&&turn(c,a,p)>=0;
const order=(a,b)=>a.x-b.x||a.y-b.y;
export function triangulate(points){
 const r=points.slice(),out=[];
 const at=i=>r[(i+r.length)%r.length];
 const start=r.indexOf(r.reduce((a,b)=>order(a,b)<0?a:b));
 r.push(...r.splice(0,start));
 if(turn(at(-1),at(0),at(1))<0)r.reverse();
 while(r.length>2){
  let found=false;
  for(let i=0;i<r.length;i++){
   const t=[at(i-1),at(i),at(i+1)],sign=turn(...t);
   if(sign<0)continue;
   if(sign){
    if(r.some(p=>!t.includes(p)&&inTriangle(t,p)))continue;
    out.push(t);
   }
   r.splice(i,1);found=true;break;
  }
  if(!found)throw Error('no valid ear');
 }
 if(!out.length)throw Error('empty patch');
 return out;
}
function build(r,height,options){
 const triangles=triangulate(r);
 const mesh=prepare(triangles.map(t=>({support:'flat',vertices:t.map(p=>[p.x,p.y,height/1000])})),options?.index);
 const xs=r.map(p=>p.x),ys=r.map(p=>p.y);
 const xmin=Math.min(...xs),xmax=Math.max(...xs),ymin=Math.min(...ys),ymax=Math.max(...ys);
 function query(p){
  if(p.x<xmin||p.x>xmax||p.y<ymin||p.y>ymax)return null;
  // Only original perimeter edges are cliffs. Internal diagonals are invisible.
  let near=false;
  for(let i=0;i<r.length;i++){
   const a=r[i],b=r[(i+1)%r.length];
   const u=(b.x-a.x)*(p.y-a.y),v=(b.y-a.y)*(p.x-a.x);
   if(Math.abs(u-v)>1e-9+16*Number.EPSILON*(Math.abs(u)+Math.abs(v)))continue;
   near=true;
   if(p.x>=Math.min(a.x,b.x)&&p.x<=Math.max(a.x,b.x)&&
      p.y>=Math.min(a.y,b.y)&&p.y<=Math.max(a.y,b.y)&&!turn(a,b,p))return {rim:true};
  }
  const hit=mesh.point([p.x,p.y]).sides[0];
  if(near){
   const inside=triangles.some(t=>inTriangle(t,p));
   if(!inside)return null;
   if(!hit)throw Error('lost interior coverage');
  }
  return hit?{heightMm:hit.heightMm}:null;
 }
 return {query,count:triangles.length};
}
export function terrain(rows,cache=new Map(),options=null){
 const byId=new Map(rows.map(r=>[r[0],r]));
 let count=0;
 const patches=rows.map(([id,parentId,delta,ring])=>{
  let parentHeightMm=0,depth=1;
  for(let key=parentId;key!==null;){
   const parent=byId.get(key);
   if(!parent)throw Error('missing parent');
   if(++depth>rows.length)throw Error("parent cycle");
   parentHeightMm+=parent[2];key=parent[1];
  }
  const bandHeightMm=parentHeightMm+delta;
  // For level bands the outline can be prepared in a local zero plane.
  // Resolve absolute height in the current hierarchy on every revision.
  const offset=options?.localPlane?bandHeightMm:0;
  const key=JSON.stringify([ring,bandHeightMm-offset]);
  if(!cache.has(key))cache.set(key,build(ring,bandHeightMm-offset,options));
  const patch=cache.get(key);
  count+=patch.count;
  return {id,parentId,parentHeightMm,bandHeightMm,depth,patch,offset};
 });
 const select=options?.select?.(patches,rows);
 function surface(p){
  let depth=0,bandId=null,heightMm=0;
  for(const t of select?select(p):patches){
   const hit=t.patch.query(p);
   if(!hit)continue;
   if(hit.rim)return {kind:'cliff',bandId:t.id,parentId:t.parentId,parentHeightMm:t.parentHeightMm,bandHeightMm:t.bandHeightMm};
   if(t.depth>depth){depth=t.depth;bandId=t.id;heightMm=hit.heightMm+t.offset;}
  }
  return {kind:'surface',bandId,heightMm};
 }
 return {surface,count};
}
