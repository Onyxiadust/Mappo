import {worldShoulder} from "../../elevation/render/shoulders.js";

// Sample only the relief captured by the map. Each enclosing terrace adds
// its signed rise. Outside it, only the curved part of its shoulder remains.
export function nwContourField(terraces){
 const lines=[],bands=terraces.map(area=>({area,profile:worldShoulder(area)}));
 let left=Infinity,right=-Infinity,bottom=Infinity,top=-Infinity;
 for(const {profile:p} of bands)if(p){
  left=Math.min(left,p.left);right=Math.max(right,p.right);
  bottom=Math.min(bottom,p.bottom);top=Math.max(top,p.top);
 }
 if(left===Infinity)return {lines};
 // A world-aligned lattice stays fixed across viewports, tiles and zooms.
 // Keep a half-metre step on small hills and bound both axes on large maps.
 let step=.5;
 while(Math.max(right-left,top-bottom)>512*step)step*=2;
 left=Math.floor(left/step)*step;bottom=Math.floor(bottom/step)*step;
 const w=Math.ceil((right-left)/step)+1,h=Math.ceil((top-bottom)/step)+1;
 const z=new Array(w*h).fill(0),cut=new Uint8Array(w*h);
 const distances=new Array(w);
 for(const {area,profile} of bands){
  const ring=area.polygons[0].outer;
  const width=profile?.width??0,wall=(area.slopePercent??100)>70;
  const edges=ring.map((p,i)=>{
   const q=ring[(i+1)%ring.length],u=q.x-p.x,v=q.y-p.y;
   return {p,q,u,v,len:u*u+v*v,min:Math.min(p.y,q.y),max:Math.max(p.y,q.y)};
  });
  // Scanline intersections give the plateau. Only visit points within
  // reach of an edge to measure the exterior distance, including corners.
  for(let j=0;j<h;j++){
   const y=bottom+j*step,offset=j*w,hits=[];
   let first=w,last=-1;
   if(profile)distances.fill(Infinity);
   for(const {p,q,u,v,len,min,max} of edges){
    if(max<y-width||min>y+Math.max(width,step))continue;
    if((p.y>y)!==(q.y>y))hits.push((p.x+(y-p.y)*u/v-left)/step);
    // Never interpolate across a vertical jump, even for a narrow rim
    // that enters and leaves a cell on the same side.
    if(wall&&max>=y&&min<=y+step){
     const a=v?p.x+u*Math.max(0,Math.min(1,(y-p.y)/v)):p.x;
     const b=v?p.x+u*Math.max(0,Math.min(1,(y+step-p.y)/v)):q.x;
     const lo=Math.max(0,Math.ceil((Math.min(a,b)-left)/step)-1);
     const hi=Math.min(w-1,Math.floor((Math.max(a,b)-left)/step));
     if(lo<=hi)cut.fill(1,offset+lo,offset+hi+1);
    }
    if(!profile||min>y+width)continue;
    const lo=Math.max(0,Math.ceil((Math.min(p.x,q.x)-width-left)/step));
    const hi=Math.min(w-1,Math.floor((Math.max(p.x,q.x)+width-left)/step));
    first=Math.min(first,lo);last=Math.max(last,hi);
    const dy=y-p.y;
    for(let i=lo;i<=hi;i++){
     const dx=left+i*step-p.x,t=Math.min(1,Math.max(0,(dx*u+dy*v)/len));
     const d2=(dx-t*u)**2+(dy-t*v)**2;
     if(d2<distances[i])distances[i]=d2;
    }
   }
   hits.sort((a,b)=>a-b);
   for(let k=0;k<hits.length;k+=2){
    const lo=Math.max(0,Math.ceil(hits[k])),hi=Math.min(w,Math.ceil(hits[k+1]));
    for(let i=lo;i<hi;i++){
     z[offset+i]+=area.riseMm;
     if(profile)distances[i]=Infinity;
    }
   }
   if(profile)for(let i=first;i<=last;i++)if(distances[i]<width*width)
    z[offset+i]+=1000*profile.height(Math.sqrt(distances[i]));
  }
 }
 // Use metre contours normally. On extreme height ranges increase the
 // interval for the entire map so work never scales with the raw rise.
 const cells=[];
 let variation=0;
 for(let j=0;j<h-1;j++)for(let i=0;i<w-1;i++){
  const k=j*w+i;
  if(cut[k])continue;
  const a=z[k],b=z[k+1],c=z[k+1+w],d=z[k+w];
  const lo=Math.min(a,b,c,d),hi=Math.max(a,b,c,d);
  if(Math.floor(lo/1000)===Math.floor(hi/1000))continue;
  cells.push(k);variation+=hi-lo;
 }
 const interval=variation<=48000000?1000:5000*Math.ceil(variation/240000000);
 for(const k of cells){
  const x=left+k%w*step,y=bottom+Math.floor(k/w)*step;
  const a=z[k],b=z[k+1],c=z[k+1+w],d=z[k+w];
  const lo=Math.min(a,b,c,d),hi=Math.max(a,b,c,d);
  for(let t=(Math.floor(lo/interval)+1)*interval;t<=hi;t+=interval){
   const pts=[];
   if((a<t)!==(b<t))pts.push([x+step*(t-a)/(b-a),y]);
   if((b<t)!==(c<t))pts.push([x+step,y+step*(t-b)/(c-b)]);
   if((c<t)!==(d<t))pts.push([x+step*(t-d)/(c-d),y+step]);
   if((d<t)!==(a<t))pts.push([x,y+step*(t-a)/(d-a)]);
   // Resolve a saddle by its bilinear determinant.
   if(pts.length===4&&(a-t)*(c-t)<(b-t)*(d-t))pts.push(pts.shift());
   for(let i=0;i<pts.length;i+=2){
    const p=pts[i],q=pts[i+1];
    if(Math.abs(p[0]-q[0])+Math.abs(p[1]-q[1])>1e-8)
     lines.push({level:t/1000,points:[p,q]});
   }
  }
 }
 return {lines};
}
