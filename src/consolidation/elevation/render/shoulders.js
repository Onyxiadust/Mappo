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
 return {...base,get heights(){return base.heights},get grades(){return base.grades},img:canvas,model:{...original,sample,ramp:roadGround(sample).ramp},lines:fixed.concat(original.contours(local))};
}

export let originalSurface=null;

export function rel10dSurface(terraces,draft=false,timer=null,geometryOnly=false){
 slopeSettings.clear();
 for(const a of terraces)if(a.slopePercent<100)slopeSettings.set(a.id,a.slopePercent);
 const token=timer?.begin('elevation-grid');
 try{
  const base=baseSurface(terraces,draft,timer,token,geometryOnly&&!slopeSettings.size);
  if(!base)return rel10dState=null;
  const active=base.bands.filter(b=>slopeSettings.has(b.id));
  if(!active.length)return rel10dState=base;
  const signature=JSON.stringify(active.map(b=>[b.id,slopeSettings.get(b.id)]));
  if(base.shaped?.signature===signature)return rel10dState=base.shaped;
  timer?.step(token,'elevation-slope');
  const profiles=active.map(b=>(b.profile??=shoulder(b))(slopeSettings.get(b.id)));
  base.shaped=null;
  return rel10dState=base.shaped={...slopedSurface(base,profiles),signature};
 }finally{timer?.end(token)}
}

export function baseSurface(terraces,draft=false,timer=null,token=null,geometryOnly=false){
 if(!terraces.some(a=>a.id.startsWith(rel10dPrefix)))return null;
 const bands=terraces.map(a=>({id:a.id,rise:a.riseMm/1000,ring:a.polygons[0].outer}));
 const key=JSON.stringify(bands);
 // The accepted surface stays pinned while previews replace only the
 // second slot. Promote an exact geometry match only on a committed draw.
 if(originalSurface?.key===key&&(geometryOnly||originalSurface.img)){
  timer?.count('elevationHit');return originalSurface;
 }
 if(baseSurface.alternate?.key===key&&(geometryOnly||baseSurface.alternate.img)){
  const match=baseSurface.alternate;
  if(!draft){
   baseSurface.alternate=originalSurface;originalSurface=match;
   timer?.count('elevationPromoted');
  }
  timer?.count('elevationHit');return match;
 }
 // For successive drafts the most recent review usually differs by a
 // single step. Never mutate that review or the independently pinned base.
 let previous=draft&&originalSurface&&baseSurface.alternate?.draft?baseSurface.alternate:originalSurface;
 // The relaxed ground depends on ring positions and nesting. The
 // separate absolute surface supplies the actual vertical steps.
 const fixed=previous&&previous.bands.length===bands.length&&bands.every((b,i)=>{
  const a=previous.bands[i];
  return a.id===b.id&&a.ring.length===b.ring.length&&a.ring.every((p,j)=>p.x===b.ring[j].x&&p.y===b.ring[j].y);
 });
 const grid=fixed?previous.grid:fit(layout10d,bands,lowlandLakes10d,homes10d,junctions10d,previous?.grid);
 if(fixed)timer?.count('gridReused');
 else if(grid.initial){
  timer?.count('gridNodeReuse',grid.reused);
  timer?.count('gridNodeFit',grid.initial.length-grid.reused);
 }
 const model=absolute(grid,bands);
 const {width:w,height:h,nx,ny,dx,dy,z}=grid;
 const img=geometryOnly?null:nwRenderBuffer(typeof document==='undefined'?null:document);
 const W=w*2,H=h*2,sx=dx*2,sy=dy*2;
 const dirty=new Uint8Array(nx*ny),shade=new Uint8Array(nx*ny);
 function mark(mask,l,b,r,t){
  const start=Math.max(0,l),end=Math.min(nx,r+1);
  if(start<end)for(let j=Math.max(0,b);j<=Math.min(ny-1,t);j++)mask.fill(1,j*nx+start,j*nx+end);
 }
 function bounds(band){
  if(!band)return;
  const xs=band.ring.map(p=>p.x),ys=band.ring.map(p=>p.y);
  mark(dirty,Math.floor((Math.min(...xs)+w/2)/dx)-1,Math.floor((Math.min(...ys)+h/2)/dy)-1,
   Math.floor((Math.max(...xs)+w/2)/dx)+1,Math.floor((Math.max(...ys)+h/2)/dy)+1);
 }
 function rims(ring){
  // Match every edge bucket used by absolute.faces, including both
  // sides of a lattice boundary and all possible supporting line cuts.
  let a=ring.at(-1);
  for(const b of ring){
   mark(dirty,Math.ceil((Math.min(a.x,b.x)+w/2)/dx)-1,Math.ceil((Math.min(a.y,b.y)+h/2)/dy)-1,
    Math.floor((Math.max(a.x,b.x)+w/2)/dx),Math.floor((Math.max(a.y,b.y)+h/2)/dy));
   a=b;
  }
 }
 if(!previous){dirty.fill(1);shade.fill(1)}
 else{
  const old=previous.bands;
  for(let i=0;i<Math.max(old.length,bands.length);i++){
   const a=old[i],b=bands[i];
   if(!a||!b||a.id!==b.id||a.rise!==b.rise){bounds(a);bounds(b);continue}
   const left=JSON.stringify(a.ring),right=JSON.stringify(b.ring);
   if(left===right){if(a.profile)b.profile=a.profile;continue}
   const before=previous.grid.distances.get(left),after=grid.distances.get(right);
   if(!before||!after){bounds(a);bounds(b);continue}
   rims(a.ring);rims(b.ring);
   // Away from either boundary containment is constant throughout
   // the cell. Mark islands swept by large moves as well as their rims.
   for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
    const k=j*(nx+1)+i;
    if((before[k]<0)!==(after[k]<0)||before[k]===0||after[k]===0)dirty[j*nx+i]=1;
   }
  }
  shade.set(dirty);
  // Check every relaxed node, even outside the edited polygon. Mesh
  // vertices use four cells. Grades add a 2.5 m axial stencil only.
  for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++)if(z[j][i]!==previous.grid.z[j][i]){
   mark(dirty,i-1,j-1,i,j);
   mark(shade,i-2,j-1,i+1,j);
   mark(shade,i-1,j-2,i,j+1);
  }
 }
 // Textured relief draws terrace faces and contours directly. Only
 // the other display modes and slope profiles consume this bitmap.
 // Never treat a geometry-only hit as a full raster on a mode switch.
 let changed=0;
 for(const value of dirty)changed+=value;
 timer?.count('elevationCells',changed);timer?.count('elevationReused',nx*ny-changed);
 const blocks=img?paintBlocks():null;
 if(!img)timer?.count('reliefSkipped');
 function paintBlocks(){
  if(!previous?.blocks)shade.fill(1);
  timer?.step(token,'elevation-shade');
  img.width=W;img.height=H;
  const brush=img.getContext('2d');
  // Persistent blocks own all three planes. A draft detaches affected
  // blocks only. There are no back pointers to earlier revisions.
  const bw=sx*8,bh=sy*4,cols=Math.ceil(W/bw),blocks=[];
  let shared=0;
  for(let y=0;y<H;y+=bh)for(let x=0;x<W;x+=bw){
   const width=Math.min(W-x,bw),height=Math.min(H-y,bh);
   const old=previous?.blocks?.[blocks.length];
   let changed=!old;
   for(let j=y/sy;!changed&&j<(y+height)/sy;j++)
    for(let i=x/sx;i<(x+width)/sx;i++)if(shade[j*nx+i]){changed=true;break}
   if(!changed){blocks.push(old);shared++;continue}
   const ink=brush.createImageData(width,height);
   if(old)ink.data.set(old.ink.data);
   blocks.push({x,y,width,height,ink,
    heights:old?old.heights.slice():new Float32Array(width*height),
    grades:old?old.grades.slice():new Float32Array(width*height)});
  }
  // Evaluate each half-metre slope once for the centre and four
  // neighbours. Keep the original double precision and operation order.
  const stride=W+10,windowRows=new Float64Array(stride*11);
  function sampleRow(y,l,r){
   const v=Math.max(0,Math.min(ny,(y+.5)/sy)),j=Math.min(ny-1,Math.floor(v)),g=v-j;
   const lower=z[j],upper=z[j+1],offset=((y+5)%11)*stride+5;
   for(let x=l;x<r;x++){
    const u=Math.max(0,Math.min(nx,(x+.5)/sx)),i=Math.min(nx-1,Math.floor(u)),f=u-i;
    const a=lower[i],b=lower[i+1],c=upper[i+1],d=upper[i];
    windowRows[offset+x]=a+(f>=g?f*(b-a)+g*(c-b):g*(d-a)+f*(c-d));
   }
  }
  // Scan each band once per affected row. Use the same crossing test,
  // rim exclusion and double-precision accumulation as absolute.sample.
  const steps=new Float64Array(W),rim=new Uint8Array(W);
  function scan(y,start,end){
   steps.fill(0);
   for(const {ring,rise} of bands){
    const crosses=[];rim.fill(0);
    for(let i=0,j=ring.length-1;i<ring.length;j=i++){
     const a=ring[i],b=ring[j];
     if(y<Math.min(a.y,b.y)||y>Math.max(a.y,b.y))continue;
     if((a.y>y)!==(b.y>y))crosses.push((b.x-a.x)*(y-a.y)/(b.y-a.y)+a.x);
     const lo=Math.max(start,Math.floor(Math.min(a.x,b.x)*2+W/2-.5)-1);
     const hi=Math.min(end-1,Math.ceil(Math.max(a.x,b.x)*2+W/2-.5)+1);
     for(let k=lo;k<=hi;k++){
      const x=(k+.5)/2-w/2;
      if(x>=Math.min(a.x,b.x)&&x<=Math.max(a.x,b.x)&&
         Math.abs((b.x-a.x)*(y-a.y)-(b.y-a.y)*(x-a.x))<1e-9)rim[k]=1;
     }
    }
    crosses.sort((a,b)=>a-b);
    for(let n=0;n<crosses.length;n+=2){
     const lo=Math.max(start,Math.floor(crosses[n]*2+W/2-.5)-1);
     const hi=Math.min(end,Math.ceil(crosses[n+1]*2+W/2-.5)+1);
     for(let k=lo;k<hi;k++){
      const x=(k+.5)/2-w/2;
      if(!rim[k]&&x>=crosses[n]&&x<crosses[n+1])steps[k]+=rise;
     }
    }
   }
  }
  let shaded=0;
  for(let j=0;j<ny;j++){
   const runs=[];
   for(let i=0;i<nx;){
    if(!shade[j*nx+i]){i++;continue}
    const start=i;
    while(i<nx&&shade[j*nx+i]&&i<start+8-start%8)i++;
    shaded+=i-start;
    runs.push({l:start*sx,r:i*sx,block:blocks[Math.floor(j/4)*cols+Math.floor(start/8)]});
   }
   if(!runs.length)continue;
   const left=runs[0].l,right=runs.at(-1).r;
   for(let y=j*sy-5;y<j*sy+5;y++)sampleRow(y,left-5,right+5);
   for(let y=j*sy;y<(j+1)*sy;y++){
    sampleRow(y+5,left-5,right+5);
    const mid=((y+5)%11)*stride+5,above=((y+10)%11)*stride+5,below=(y%11)*stride+5;
    scan((y+.5)/2-h/2,left,right);
    for(const {l,r,block} of runs){
     const {width,height,heights,grades,ink}=block,dy=y-block.y;
     const line=dy*width-block.x,flip=(height-1-dy)*width-block.x;
     for(let x=l;x<r;x++){
      const Z=steps[x]+windowRows[mid+x];
      const grade=(windowRows[mid+x+5]-windowRows[mid+x-5]-windowRows[above+x]+windowRows[below+x])/5;
      heights[line+x]=Z;grades[line+x]=grade;
      const light=39*Math.tanh(grade*7);
      const at=4*(flip+x),t=Math.min(1,Math.max(0,Z/20));
      ink.data[at]=153+65*t+light;ink.data[at+1]=166+16*t+light;ink.data[at+2]=108+30*t+light;
      ink.data[at+3]=Math.min(92,Math.abs(Z)*5+Math.abs(light)*.85);
     }
    }
   }
  }
  for(const block of blocks)brush.putImageData(block.ink,block.x,H-block.y-block.height);
  timer?.count('shadeCells',shaded);timer?.count('reliefShared',shared);
  return blocks;
 }
 timer?.step(token,'elevation-mesh');
 const cells=[],faces=model.faces({previous:previous?.cells,current:cells,dirty});
 timer?.step(token,'elevation-contours');
 const parts=[],lines=[];
 for(let k=0;k<cells.length;k++){
  const segments=dirty[k]?model.contours(cells[k]):previous.parts[k];
  parts.push(segments);
  for(const segment of segments)lines.push(segment);
 }
 const next={key,blocks,draft,faces,model,img,bands,grid,cells,parts,
  ink:nwRenderBuffer(typeof document==='undefined'?null:document),lines};
 // Flatten only on explicit access. Use just the target's own data.
 // Keep earlier surfaces out of the reader closure.
 if(blocks){
  const readers=Object.fromEntries(['heights','grades'].map(name=>[name,{
   configurable:true,get(){
    const result=new Float32Array(this.img.width*this.img.height);
    for(const b of this.blocks)for(let y=0;y<b.height;y++)
     result.set(b[name].subarray(y*b.width,(y+1)*b.width),(b.y+y)*this.img.width+b.x);
    Object.defineProperty(this,name,{value:result});
    return result;
   }
  }]));
  Object.defineProperties(next,readers);
 }
 if(draft)baseSurface.alternate=next;
 else{baseSurface.alternate=previous;originalSurface=next}
 previous=null;timer=null;token=null;
 return next;
}
