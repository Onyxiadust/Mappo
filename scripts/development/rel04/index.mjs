// Detached REL-04 spatial filters. Exact membership and all overlap checks
// remain in the original evaluators. Closed boxes include shared edges.
function bounds(points){
 let l=Infinity,r=-Infinity,b=Infinity,t=-Infinity;
 for(const [x,y] of points){
  l=Math.min(l,x);r=Math.max(r,x);b=Math.min(b,y);t=Math.max(t,y);
 }
 return {l,r,b,t};
}
const hits=(a,b)=>a.l<=b.r&&a.r>=b.l&&a.b<=b.t&&a.t>=b.b;
const contains=(a,x,y)=>a.l<=x&&a.r>=x&&a.b<=y&&a.t>=y;
function tree(items){
 const box=bounds(items.flatMap(a=>[[a.l,a.b],[a.r,a.t]]));
 if(items.length<=6)return {...box,items};
 const x=box.r-box.l>=box.t-box.b;
 items.sort((a,b)=>x?(a.l+a.r)-(b.l+b.r):(a.b+a.t)-(b.b+b.t));
 const mid=items.length>>1;
 return {...box,left:tree(items.slice(0,mid)),right:tree(items.slice(mid))};
}
function spatial(boxes,values){
 const root=tree(boxes.map((box,i)=>({...box,i})));
 function query(box,before=Infinity){
  const ids=[];
  function visit(node){
   if(!hits(node,box))return;
   if(node.items){
    for(const row of node.items)if(row.i<before&&hits(row,box))ids.push(row.i);
   }else{visit(node.left);visit(node.right);}
  }
  visit(root);
  // Preserve the reference tie order for crease sides and grade witnesses.
  return ids.sort((a,b)=>a-b).map(i=>values[i]);
 }
 return {at:([x,y])=>query({l:x,r:x,b:y,t:y}),over:p=>query(bounds(p)),
  prior:i=>query(boxes[i],i)};
}
export function triangleIndex(planes,eps){
 const boxes=planes.map(({v})=>{
  const [a,b,c]=v;
  const det=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
  const {l,r,b:low,t}=bounds(v);
  // Each barycentric weight may be as low as -eps/det. Two weights
  // can extend beyond an axis extreme. Include a roundoff allowance.
  const span=Math.max(r-l,t-low),scale=Math.max(1,Math.abs(l),Math.abs(r),Math.abs(low),Math.abs(t));
  const pad=2*span*(eps+32*Number.EPSILON*span*span)/det+32*Number.EPSILON*scale;
  return {l:l-pad,r:r+pad,b:low-pad,t:t+pad};
 });
 return spatial(boxes,planes);
}
const bandBox=row=>bounds(row[3].map(p=>[p.x,p.y]));
export const options={localPlane:true,index:triangleIndex,select(patches,rows){
 const index=spatial(rows.map(bandBox),patches);
 return p=>index.at([p.x,p.y]);
}};
export {bandBox,contains};
