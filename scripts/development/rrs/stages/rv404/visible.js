// Derived from immutable yard records, never the selection list. World-space
// points already include rotation and scale. Keep long crossing rows even
// when the anchor and every vertex are outside the viewport.
const nwYardBounds=new WeakMap();
function nwVisibleYards(items,{camera,width,height}){
 const z=camera.zoom;
 if(items.length<32||!(z>0))return items;
 let bounds=nwYardBounds.get(items);
 if(!bounds){
  bounds=new Float64Array(items.length*4);
  for(let i=0;i<items.length;i++){
   const {r,x,y,points,line,plant}=items[i],s=r.scale;
   let l=x,h=x,b=y,t=y;
   for(const p of points){
    l=Math.min(l,p.x);h=Math.max(h,p.x);
    b=Math.min(b,p.y);t=Math.max(t,p.y);
   }
   // Include soil, trees, projected shadows and attached line ornaments.
   // Ruin patches can extend beyond the four corners of a foundation.
   const pad=line?(r.kind==='ruins'?18:12)*s:
    Math.max(2,3*(plant?r.size:vergeSizes[r.kind]??0)*s,
     (r.size+2)*Math.max(1,s),(r.depth??0)*s,
     (lifeSizes[r.kind]?.[0]??0)*s,(lifeSizes[r.kind]?.[1]??0)*s);
   const k=i*4;
   bounds[k]=l-pad;bounds[k+1]=h+pad;bounds[k+2]=b-pad;bounds[k+3]=t+pad;
  }
  nwYardBounds.set(items,bounds);
 }
 // Allow for antialiasing and screen-space strokes. Keep the original
 // order and original object identities for drawing and seeded details.
 const dx=(width/2+8)/z,dy=(height/2+8)/z;
 const left=camera.x-dx,right=camera.x+dx,bottom=camera.y-dy,top=camera.y+dy;
 let visible=null;
 for(let i=0,k=0;i<items.length;i++,k+=4){
  if(bounds[k]>right||bounds[k+1]<left||bounds[k+2]>top||bounds[k+3]<bottom){
   if(!visible)visible=items.slice(0,i);
  }else if(visible)visible.push(items[i]);
 }
 return visible??items;
}
