import {nwRenderBuffer} from 'mappo:native';
// shoulders · preview-renderer.js
import {
  absolute, fit, roadGround,
} from "./road-surface.js";
import {
  homes10d, junctions10d, layout10d, rel10dPrefix, rel10dState, lowlandLakes10d,
} from "../terrain/contours.js";

export const slopeSettings=new Map();

export function wallShare(id){return Math.max(0,((slopeSettings.get(id)??100)-70)/30)}

export function shoulder(b,raster=true){
 const {ring,rise}=b, xs=ring.map(p=>p.x),ys=ring.map(p=>p.y);
 const reach=Math.min(60,Math.max(12,Math.abs(rise)*9));
 const left=Math.floor(Math.min(...xs)-reach-2),right=Math.ceil(Math.max(...xs)+reach+2);
 const bottom=Math.floor(Math.min(...ys)-reach-2),top=Math.ceil(Math.max(...ys)+reach+2);
 const edges=ring.map((a,i)=>{
  const end=ring[(i+1)%ring.length],u=end.x-a.x,v=end.y-a.y;
  return {a,end,u,v,len:u*u+v*v};
 });
 function distance(x,y){
  let inside=false,d2=Infinity;
  for(const {a,end,u,v,len} of edges){
   const dx=x-a.x,dy=y-a.y;
   if((a.y>y)!==(end.y>y)&&dx<u*dy/v)inside=!inside;
   const t=Math.max(0,Math.min(1,(dx*u+dy*v)/len));
   d2=Math.min(d2,(dx-t*u)**2+(dy-t*v)**2);
  }
  return inside&&d2>1e-16?-1:Math.sqrt(d2);
 }
 // Cache distances on a half-metre lattice, shared by texture and lighting.
 const stride=(right-left)*2+1;
 const field=new Float32Array(raster?stride*((top-bottom)*2+1):0);
 for(let k=0;k<field.length;k++)
  field[k]=distance(left+(k%stride)*.5+.25,bottom+Math.floor(k/stride)*.5+.25);
 function profile(value,wall=wallShare(b.id)){
  const width=reach*(1-.91*value/100)**1.45+1;
  const amount=rise*(1-wall);
  function height(d){
   if(d>=width)return 0;
   if(d<=0)return amount;
   const t=d/width;return amount*(1-t)*(1-t)*(1+2*t);
  }
  return {left,right,bottom,top,id:b.id,amount,width,height,distance,
   pixel(x,y){return field[(y-bottom*2)*stride+x-left*2]},
   at(x,y){if(x<left||x>right||y<bottom||y>top)return 0;
    const d=distance(x,y);return d<0?0:height(d)}};
 }
 return profile;
}

export const worldRims=new WeakMap();

export function worldShoulder(area){
 const {id,riseMm,slopePercent,polygons}=area;
 if(!(slopePercent<100)||!riseMm)return null;
 const ring=polygons[0].outer;
 let profile=worldRims.get(ring);
 if(!profile||profile.rise!==riseMm){
  profile={rise:riseMm,make:shoulder({id,ring,rise:riseMm/1000},false)};
  worldRims.set(ring,profile);
 }
 return profile.make(slopePercent,Math.max(0,(slopePercent-70)/30));
}

export function paintShoulder(ctx,outer,ring,surface,profile,zoom,w,h,opacity){
 const radius=profile.width*zoom;
 if(radius<.25)return;
 const steps=Math.min(48,Math.max(4,Math.ceil(radius)));
 ctx.save();ctx.beginPath();ring(outer);ctx.rect(-1,-1,w+2,h+2);ctx.clip('evenodd');
 ctx.beginPath();ring(outer);ctx.strokeStyle=surface;ctx.lineJoin='round';
 let last=0;
 const alpha=ctx.globalAlpha;
 for(let i=steps;i>0;i--){
  const fraction=profile.height(profile.width*(i-.5)/steps)/profile.amount;
  const target=opacity*fraction;
  ctx.globalAlpha=alpha*(target-last)/(1-last);
  ctx.lineWidth=2*radius*i/steps;ctx.stroke();last=target;
 }
 ctx.restore();
}

export function slopedSurface(base,profiles){
 const original=base.model;
 function sample(x,y){
  const point=original.sample(x,y);
  if(!point)return null;
  for(const p of profiles){
   const delta=p.at(x,y);
   point.height+=delta;
   if(point.other!==null&&(!delta||p.distance(x,y)>1e-8))point.other+=delta;
  }
  if(point.other!==null&&Math.abs(point.height-point.other)<1e-8)point.other=null;
  return point;
 }
 // Split only triangles within reach of edited rims. The original faces
 // already stop at cliff boundaries, so contours never bridge a step.
 const key=profiles.map(p=>p.id).join('|');
 if(base.mesh?.key!==key){
  const fixed=[],local=[];
  function split(face,depth){
   const {vertices:v,support}=face;
   const relevant=profiles.filter(p=>!support.split('|').includes(p.id)&&
    !v.every(a=>a[0]<p.left)&&!v.every(a=>a[0]>p.right)&&
    !v.every(a=>a[1]<p.bottom)&&!v.every(a=>a[1]>p.top));
   if(!relevant.length){fixed.push(face);return}
   if(depth){
    const [a,b,c]=v,[d,e,f]=v.map((a,i)=>a.map((n,j)=>(n+v[(i+1)%3][j])/2));
    for(const vertices of [[a,d,f],[b,e,d],[c,f,e],[d,e,f]])split({support,vertices},depth-1);
   }else{
    const distances=relevant.map(p=>({index:profiles.indexOf(p),ds:v.map(([x,y])=>Math.max(0,p.distance(x,y)))}));
    local.push({v,distances,vertices:v.map(a=>a.slice())});
   }
  }
  for(const face of base.faces)split(face,2);
  base.mesh={key,fixed:original.contours(fixed),local};
 }
 const {fixed,local}=base.mesh;
 for(const {v,distances,vertices} of local){
  for(let i=0;i<3;i++){
   let z=v[i][2];
   for(const {index,ds} of distances)z+=profiles[index].height(ds[i]);
   vertices[i][2]=z;
  }
 }
 const {img,heights,grades}=base,W=img.width,H=img.height;
 const canvas=base.work??=nwRenderBuffer(typeof document==='undefined'?null:document);
 if(canvas.width!==W||canvas.height!==H){canvas.width=W;canvas.height=H}
 const ctx=canvas.getContext('2d');
 ctx.clearRect(0,0,W,H);ctx.drawImage(img,0,0);
 const modified=base.edits??=new Float32Array(W*H);
 modified.fill(0);
 const boxes=[];
 for(const p of profiles){
  const l=Math.max(-W/2,p.left*2),r=Math.min(W/2,p.right*2),b=Math.max(-H/2,p.bottom*2),t=Math.min(H/2,p.top*2);
  if(l>=r||b>=t)continue;
  boxes.push({l,r,b,t});
  for(let y=b;y<t;y++)for(let x=l;x<r;x++){
   const d=p.pixel(x,y);
   if(d>=0)modified[(y+H/2)*W+x+W/2]+=p.height(d);
  }
 }
 for(const {l,r,b,t} of boxes){
  const tile=ctx.createImageData(r-l,t-b);
  for(let y=b;y<t;y++)for(let x=l;x<r;x++){
   const k=(y+H/2)*W+x+W/2,Z=heights[k]+modified[k];
   let grade=grades[k];
   for(const p of profiles){
    if(x<p.left*2+2||x>=p.right*2-2||y<p.bottom*2+2||y>=p.top*2-2)continue;
    grade+=(p.height(p.pixel(x+2,y))-p.height(p.pixel(x-2,y))-p.height(p.pixel(x,y+2))+p.height(p.pixel(x,y-2)))/2;
   }
   const light=39*Math.tanh(grade*7),a=4*((t-1-y)*(r-l)+x-l),s=Math.min(1,Math.max(0,Z/20));
   tile.data[a]=153+65*s+light;tile.data[a+1]=166+16*s+light;tile.data[a+2]=108+30*s+light;
   tile.data[a+3]=Math.min(92,Math.abs(Z)*5+Math.abs(light)*.85);
  }
  ctx.putImageData(tile,l+W/2,H/2-t);
 }
 return {...base,img:canvas,model:{...original,sample,ramp:roadGround(sample).ramp},lines:fixed.concat(original.contours(local))};
}

export let originalSurface=null;

export function rel10dSurface(terraces){
 slopeSettings.clear();
 for(const a of terraces)if(a.slopePercent<100)slopeSettings.set(a.id,a.slopePercent);
 const base=baseSurface(terraces);
 if(!base)return rel10dState=null;
 const active=base.bands.filter(b=>slopeSettings.has(b.id));
 if(!active.length)return rel10dState=base;
 const signature=JSON.stringify(active.map(b=>[b.id,slopeSettings.get(b.id)]));
 if(rel10dState?.key===base.key&&rel10dState.signature===signature)return rel10dState;
 const profiles=active.map(b=>(b.profile??=shoulder(b))(slopeSettings.get(b.id)));
 return rel10dState={...slopedSurface(base,profiles),signature};
}

export function baseSurface(terraces){
 if(!terraces.some(a=>a.id.startsWith(rel10dPrefix)))return null;
 const bands=terraces.map(a=>({id:a.id,rise:a.riseMm/1000,ring:a.polygons[0].outer}));
 const key=JSON.stringify(bands);
 if(originalSurface?.key===key)return originalSurface;
 const rel10dGrid=fit(layout10d,bands,lowlandLakes10d,homes10d,junctions10d);
 const model=absolute(rel10dGrid,bands);
 const {width:w,height:h,nx,ny,dx,dy,z}=rel10dGrid;
 const img=nwRenderBuffer(typeof document==='undefined'?null:document);
 // Two texels per metre. Keep the relief texture independent of zoom.
 const density=2,W=w*density,H=h*density;
 const heights=new Float32Array(W*H),grades=new Float32Array(W*H);
 img.width=W;img.height=H;
 const brush=img.getContext('2d'),data=brush.createImageData(W,H);
 // Use the ground triangle's height, without the vertical cliff step.
 // Native cliff faces have their own lighting. Differencing the continuous
 // field over 5 m keeps ridges more local than the old 16 m stencil.
 function slope(x,y){
  const u=Math.max(0,Math.min(nx,x/dx)),v=Math.max(0,Math.min(ny,y/dy));
  const i=Math.min(nx-1,Math.floor(u)),j=Math.min(ny-1,Math.floor(v)),f=u-i,g=v-j;
  const a=z[j][i],b=z[j][i+1],c=z[j+1][i+1],d=z[j+1][i];
  return a+(f>=g?f*(b-a)+g*(c-b):g*(d-a)+f*(c-d));
 }
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){
  const X=(x+.5)/density,Y=(y+.5)/density;
  const Z=model.sample(X-w/2,Y-h/2).height;
  const grade=(slope(X+2.5,Y)-slope(X-2.5,Y)-slope(X,Y+2.5)+slope(X,Y-2.5))/5;
  // Cap directional contrast and keep steep shadows from becoming opaque.
  heights[y*W+x]=Z;grades[y*W+x]=grade;
  const light=39*Math.tanh(grade*7);
  const at=4*((H-y-1)*W+x),t=Math.min(1,Math.max(0,Z/20));
  data.data[at]=153+65*t+light;data.data[at+1]=166+16*t+light;data.data[at+2]=108+30*t+light;
  data.data[at+3]=Math.min(92,Math.abs(Z)*5+Math.abs(light)*.85);
 }
 brush.putImageData(data,0,0);
 const faces=model.faces();
 originalSurface={key,heights,grades,faces,model,img,bands,ink:nwRenderBuffer(typeof document==='undefined'?null:document),lines:model.contours(faces)};
 return originalSurface;
}
