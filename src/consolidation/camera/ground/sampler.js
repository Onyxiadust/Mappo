// ground · sampler


export const countryPaint=(function countrySampler(background=false){
 const caches=new WeakMap();
 const sat=x=>x<0?0:x>1?1:x,smooth=t=>t*t*(3-2*t),mix=(a,b,t)=>a+(b-a)*t;
 function hash(x,y){let h=Math.imul(x,16379887)^Math.imul(y,2971215073);h=Math.imul(h^(h>>>16),0x7feb352d);h=Math.imul(h^(h>>>15),0x846ca68b);return ((h^(h>>>16))>>>0)/4294967296}
 function noise(x,y,f){x=x/f+91.7;y=y/f+107.94;const X=Math.floor(x),Y=Math.floor(y),u=smooth(x-X),v=smooth(y-Y);return mix(mix(hash(X,Y),hash(X+1,Y),u),mix(hash(X,Y+1),hash(X+1,Y+1),u),v)}
 const colors=[
  ['b7945e','dac38e','e5d7ab','c6c796','a0b780','788e57'],
  ['b49751','dfc16d','d3cc79','afb768','93a758','728848'],
  ['c99358','ddb071','e1c588','d5c693','b6b47b','949960'],
  ['bc9658','d5b477','d2c486','b5b679','98a764','738a56']
 ].map(p=>p.map(c=>[0,2,4].map(i=>parseInt(c.slice(i,i+2),16))))
 function walk(plan,segment){
  for(const road of plan.roads)for(let i=1;i<road.points.length;i++){
   const w=road.width??3;
   segment(road.points[i-1],road.points[i],w/2,Math.min(4,.95+w*.31),false);
  }
  for(const a of plan.areas)if(a.kind==='parcel'||a.kind==='building')for(const {outer} of a.polygons)
   for(let i=0;i<outer.length;i++)segment(outer[i],outer[(i+1)%outer.length],0,11,true);
 }
 function index(plan,packed){
  const bins=new Map(),large=[];
  function segment(a,b,half,span,lot){
   const r=half+span+2;
   const x0=Math.floor((Math.min(a.x,b.x)-r)/128),x1=Math.floor((Math.max(a.x,b.x)+r)/128);
   const y0=Math.floor((Math.min(a.y,b.y)-r)/128),y1=Math.floor((Math.max(a.y,b.y)+r)/128);
   const s={a,b,half,span,lot};
   if((x1-x0+1)*(y1-y0+1)>128){large.push(s);return}
   for(let i=x0;i<=x1;i++)for(let j=y0;j<=y1;j++){
    const key=i+':'+j;if(!bins.has(key))bins.set(key,[]);bins.get(key).push(s)
   }
  }
  if(packed){
   for(let i=0;i<packed.length;i+=7)
    segment({x:packed[i],y:packed[i+1]},{x:packed[i+2],y:packed[i+3]},packed[i+4],packed[i+5],!!packed[i+6]);
  }else walk(plan,segment);
  return {bins,large,tiles:new Map(),capacity:160}
 }
 function makeTile(ctx,cache,X,Y,size,res,crop=null){
  const step=size/res,n=res+2,x0=X*size-step*.5,y0=(Y+1)*size+step*.5;
  const xStart=crop?.x0??0,xEnd=crop?.x1??n,yStart=crop?.y0??0,yEnd=crop?.y1??n;
  let tile,c,pic,rgb;
  if(ctx){
   tile=typeof OffscreenCanvas==='function'?new OffscreenCanvas(n,n):ctx.canvas.ownerDocument.createElement('canvas');
   tile.width=tile.height=n;
   c=tile.getContext('2d');pic=c.createImageData(n,n);rgb=pic.data;
  }else rgb=new Uint8ClampedArray(n*n*4);
  const developed=new Float32Array(n*n),road=new Float32Array(n*n);
  const near=new Set(cache.large);
  for(let u=Math.floor((x0-1)/128);u<=Math.floor((x0+size+step+1)/128);u++)
   for(let v=Math.floor((y0-size-step-1)/128);v<=Math.floor((y0+1)/128);v++){
    const group=cache.bins.get(u+':'+v);if(group)for(const s of group)near.add(s)
   }
  for(const {a,b,span,half,lot} of near){
   const r=half+span,dx=b.x-a.x,dy=b.y-a.y,len=dx*dx+dy*dy||1,target=lot?developed:road;
   const l=Math.max(0,Math.ceil((Math.min(a.x,b.x)-r-x0)/step)),h=Math.min(n-1,Math.floor((Math.max(a.x,b.x)+r-x0)/step));
   const t=Math.max(0,Math.ceil((y0-Math.max(a.y,b.y)-r)/step)),end=Math.min(n-1,Math.floor((y0-Math.min(a.y,b.y)+r)/step));
   for(let j=Math.max(t,yStart);j<=end&&j<yEnd;j++)for(let i=Math.max(l,xStart);i<=h&&i<xEnd;i++){
    const k=j*n+i;if(target[k]===1)continue;
    const u=x0+i*step-a.x,v=y0-j*step-a.y,q=sat((dx*u+dy*v)/len);
    const f=sat((r-Math.sqrt((u-q*dx)**2+(v-q*dy)**2))/span);
    if(f>target[k])target[k]=f;
   }
  }
  // Grid-aligned noise shares lattice values all along a scanline.
  // Keep double precision and the original interpolation order.
  function layer(offset,f){
   const grid=new Float64Array(n),weight=new Float64Array(n);
   for(let i=xStart;i<xEnd;i++){
    const x=(x0+i*step+offset)/f+91.7;
    grid[i]=Math.floor(x);weight[i]=smooth(x-grid[i]);
   }
   const row=new Float64Array(n);
   return y=>{
    const v=y/f+107.94,Y=Math.floor(v),fy=smooth(v-Y);
    let prev=NaN,p,q,r,s;
    for(let i=xStart;i<xEnd;i++){
     const X=grid[i],u=weight[i];
     if(X!==prev){
      if(X===prev+1){p=q;r=s}
      else{p=hash(X,Y);r=hash(X,Y+1)}
      q=hash(X+1,Y);s=hash(X+1,Y+1);prev=X;
     }
     row[i]=mix(mix(p,q,u),mix(r,s,u),fy)-.5;
    }
    return row;
   };
  }
  const broad=layer(0,20),grass=layer(50,8),soil=layer(0,2.6),fine=layer(0,.83);
  const detail=size===64,marks=[];
  for(let j=yStart;j<yEnd;j++){
   const y=y0-j*step,A=broad(y),B=grass(y),D=soil(y),F=fine(y);
   for(let i=xStart;i<xEnd;i++){
   const x=x0+i*step,k=j*n+i;
   const a=A[i],b=B[i],d=D[i],f=F[i];
   const ripple=noise(x+5*b+1.2*d,y+4*a,37)-.5;
   const edge=smooth(sat(road[k]*(1+.4*f+.26*d))),lot=smooth(developed[k]);
   const wet=sat(.55+.86*ripple+.48*a+.32*b+.2*d+.11*f);
   const meadow=smooth(sat((wet-.43)*3.5))*(1-lot)*(1-edge);
   const dry=Math.max(edge,sat((.41-wet)*2.7)*(1-lot));
   const tone=sat((wet-.09-edge*.49)*1.23)*4.9999,l=tone|0,fract=smooth(tone-l);
   const grain=(hash(Math.floor(x*7),Math.floor(y*7))-.5)*12+f*6;
   const p=colors[3],q=colors[1],r=colors[0],sandy=colors[2];
   for(let ch=0;ch<3;ch++){
    let tint=mix(p[l][ch],p[l+1][ch],fract);
    if(meadow)tint=mix(tint,mix(q[l][ch],q[l+1][ch],fract),.73*meadow);
    if(lot)tint=mix(tint,mix(r[l][ch],r[l+1][ch],fract),lot);
    if(dry)tint=mix(tint,mix(sandy[l][ch],sandy[l+1][ch],fract),dry);
    rgb[4*k+ch]=tint+grain;
   }
   rgb[k*4+3]=202-40*lot;
   if(!detail||i===0||j===0||i>res||j>res)continue;
   const pick=hash(x*4+3801,y*4-6701),s=hash(x*4-57,y*4+274);
   if(pick<.042*meadow&&noise(x+18,y-20,4)>.61)marks.push(x,y,s,2);
   else if(edge>.35&&pick<.09)marks.push(x,y,s,3);
   else if(edge<.33&&pick<(.045+.1*meadow)*(1-.67*lot)&&b+d>-.18)marks.push(x,y,s,wet>.44?0:1);
  }
  }
  if(!ctx)return {rgb,marks};
  c.putImageData(pic,0,0);
  return {tile,marks};
 }
 // RV4-10. Share the identical sampler with the embedded worker. Only
 // numeric segment geometry crosses the boundary, never editor objects.
 function materialize(ctx,{rgb,marks},n){
  const tile=typeof OffscreenCanvas==='function'?new OffscreenCanvas(n,n):ctx.canvas.ownerDocument.createElement('canvas');
  if(tile.width!==n)tile.width=n;
  if(tile.height!==n)tile.height=n;
  const c=tile.getContext('2d'),pic=c.createImageData(n,n);
  pic.data.set(rgb);c.putImageData(pic,0,0);
  return {tile,marks};
 }
 if(background){
  let source;
  self.onmessage=({data:{packed,jobs}})=>{
   if(packed)source=index(null,packed);
   // While the map thread is painting, keep sampling without waiting
   // for it to acknowledge every packet. Publish early partial results.
   let rows=[],transfer=[],remaining=jobs.length;
   for(const [key,x,y,size] of jobs){
    const {rgb,marks}=makeTile(null,source,x,y,size,128);
    const detail=new Float64Array(marks);
    rows.push({key,rgb,marks:detail});transfer.push(rgb.buffer,detail.buffer);
    if(!--remaining||rows.length===4){
     self.postMessage({rows,remaining},transfer);
     rows=[];transfer=[];
    }
   }
  };
  return;
 }
 function sizeAt(z,span){
  let size=z>=4?64:z>=1?128:256;
  while(size*z<span/10)size*=2;
  return size;
 }
 let port=null,owner=null,busy=null,pending=null,idle=null,disabled=false;
 function stop(failed){
  clearTimeout(idle);port?.terminate();
  port=owner=busy=pending=null;disabled=failed;
 }
 function dispatch(){
  if(busy||!pending)return;
  try{
   const {cache,plan,jobs}=pending,batch=[];
   while(jobs.length&&batch.length<8){
    const job=jobs.pop();
    if(!cache.tiles.has(job[0]))batch.push(job);
   }
   if(!jobs.length)pending=null;
   if(!batch.length)return;
   if(!port){
    const url=URL.createObjectURL(new Blob(['('+countrySampler.toString()+')(true)'],{type:'text/javascript'}));
    try{port=new Worker(url,{name:'Mappo Ground'})}finally{URL.revokeObjectURL(url)}
    const active=port;
    port.onerror=port.onmessageerror=e=>{
     e.preventDefault?.();if(active===port)stop(true);
    };
    port.onmessage=({data})=>{
     if(active!==port||!busy)return;
     const completed=busy;
     // A new map can replace the queued work during this batch.
     if(!pending||pending.cache===completed)for(const row of data.rows){
      if(completed.tiles.has(row.key))continue;
      completed.tiles.set(row.key,row);
      if(completed.tiles.size>completed.capacity)completed.tiles.delete(completed.tiles.keys().next().value);
     }
     if(!data.remaining){busy=null;dispatch()}
    };
   }
   let packed;
   if(cache!==owner){
    const values=[];
    walk(plan,(a,b,half,span,lot)=>values.push(a.x,a.y,b.x,b.y,half,span,+lot));
    packed=new Float64Array(values);owner=cache;
   }
   busy=cache;
   port.postMessage({packed,jobs:batch},packed?[packed.buffer]:[]);
  }catch{stop(true)}
 }
 function warm(plan,{camera,width,height}){
  if(disabled||typeof Worker!=='function')return;
  const z=camera.zoom;
  if(!(z>0&&Number.isFinite(z+width+height+camera.x+camera.y)))return;
  const size=sizeAt(z,Math.max(width,height)),span=size*z;
  const ox=width/2-camera.x*z,oy=height/2+camera.y*z;
  let cache=caches.get(plan);
  if(!cache){cache=index(plan);caches.set(plan,cache)}
  const jobs=[];
  for(let x=Math.floor(-ox/span);x<Math.ceil((width-ox)/span);x++)
   for(let y=Math.floor((oy-height)/span);y<Math.ceil(oy/span);y++){
    const key=size+':'+x+':'+y;
    if(!cache.tiles.has(key))jobs.push([key,x,y,size]);
   }
  pending=jobs.length?{cache,plan,jobs}:null;
  if(pending||port){
   clearTimeout(idle);idle=setTimeout(()=>stop(false),30000);
   dispatch();
  }
 }
 // Only road widths, road chains and developed outer rings feed makeTile.
 // Inventory changes by id. Invalidate both old and new coverage, with
 // one extra texel for the sampling guard. A tile is immutable after fill.
 const foreground=new WeakMap();
 function inherit(cache,plan,owner){
  const last=foreground.get(owner);
  if(last?.cache===cache)return;
  const shapes=new Map(),dirty=[];
  function add(id,rings,radius){
   const old=last?.shapes.get(id);
   if(old&&old.radius===radius&&old.rings.length===rings.length&&rings.every((ring,i)=>{
    const prior=old.rings[i];
    return prior===ring||ring.length===prior.length&&ring.every((p,j)=>p.x===prior[j].x&&p.y===prior[j].y);
   })){shapes.set(id,old);return}
   let l=Infinity,r=-Infinity,b=Infinity,t=-Infinity;
   for(const ring of rings)for(const p of ring){
    l=Math.min(l,p.x);r=Math.max(r,p.x);b=Math.min(b,p.y);t=Math.max(t,p.y);
   }
   const box={rings,radius,l:l-radius,r:r+radius,b:b-radius,t:t+radius};
   shapes.set(id,box);dirty.push(box);
   if(old)dirty.push(old);
  }
  for(const a of plan.areas)if(a.kind==='building'||a.kind==='parcel')add(a.id,a.polygons.map(p=>p.outer),11);
  for(const road of plan.roads){
   const width=road.width??3;
   add(road.id,[road.points],width/2+Math.min(4,.95+width*.31));
  }
  foreground.set(owner,{shapes,cache});
  if(!last)return;
  for(const [id,box] of last.shapes)if(!shapes.has(id))dirty.push(box);
  if(dirty.length>256)return; // A bulk replacement is cheaper to resample.
  for(const [key,tile] of last.cache.tiles){
   if(cache.tiles.size>=cache.capacity)break;
   if(cache.tiles.has(key)||tile.tile?.getContext('2d')?.isContextLost?.())continue;
   const [size,x,y]=key.split(':').map(Number),pad=size/128;
   if(dirty.some(q=>q.r>=x*size-pad&&q.l<=(x+1)*size+pad&&q.t>=y*size-pad&&q.b<=(y+1)*size+pad))continue;
   cache.tiles.set(key,tile);
  }
 }
 function paint(ctx,plan,camera,w,h,amount,viewportSpan=0,detailSpan=0,timer=null,share=false,motion=null,clip=null){
  if(!amount||!ctx.drawImage||!(camera.zoom>0))return;
  let cache=caches.get(plan);if(!cache){cache=index(plan);caches.set(plan,cache)}
  const z=camera.zoom;
  const size=sizeAt(z,detailSpan||viewportSpan||Math.max(w,h));
  const span=size*z;
  const ox=w/2-camera.x*z,oy=h/2+camera.y*z;
  const png=!viewportSpan&&ctx.canvas?.id==='nw-png-preview'&&ctx.canvas.width===w&&ctx.canvas.height===h;
  if(share&&!background&&!png&&!viewportSpan){
   // Retain viewport neighbours within the original 160-tile ceiling.
   cache.capacity=Math.min(160,Math.max(36,(Math.ceil(w/span)+3)*(Math.ceil(h/span)+3)*2));
   while(cache.tiles.size>cache.capacity)cache.tiles.delete(cache.tiles.keys().next().value);
   inherit(cache,plan,ctx.canvas.ownerDocument??ctx);
  }
  let hits=0,misses=0;
  const alpha=amount/100,detail=Math.min(1,Math.max(0,(z-4)/6)),visible=[];
  ctx.save();ctx.globalAlpha*=alpha;ctx.imageSmoothingEnabled=true;
  for(let X=Math.floor(-ox/span);X<Math.ceil((w-ox)/span);X++)
   for(let Y=Math.floor((oy-h)/span);Y<Math.ceil(oy/span);Y++){
    // Preserve world-space sampling and order when filling an exposed
    // strip. Include the bleed of verge marks across a tile boundary.
    const left=ox+X*span,top=oy-(Y+1)*span,x=Math.round(left),y=Math.round(top);
    if(clip){
     const pad=detail?2+2*z:1;
     if(left+span+pad<clip.l||left-pad>clip.r||top+span+pad<clip.t||top-pad>clip.b)continue;
    }
    const key=size+':'+X+':'+Y;
    // Only the padded navigation pass supplies viewportSpan. Borrow
    // exact tiles first. Lower resolution samples belong exclusively
    // to the calling motion pyramid and never enter the still/PNG cache.
    let chunk=cache.tiles.get(key);
    if(chunk)hits++;else misses++;
    if(chunk?.rgb)chunk=materialize(ctx,chunk,130);
    const preview=viewportSpan&&!chunk;
    const res=preview?(size===64?64:32):128;
    // At 1:1 or larger, only a subrectangle of an edge tile can appear
    // in the PNG. Keep the original sample centers, including the border.
    // Six extra texels cover rounding, filtering and even the finest
    // half-metre marks with their one-metre cull radius and 0.24 m jitter.
    let crop=null;
    if(!chunk&&png&&span>=res){
     const scale=res/span,n=res+2;
     const x0=Math.max(0,Math.floor(-left*scale)-6),x1=Math.min(n,Math.ceil((w-left)*scale)+8);
     const y0=Math.max(0,Math.floor(-top*scale)-6),y1=Math.min(n,Math.ceil((h-top)*scale)+8);
     if(x0||y0||x1<n||y1<n)crop={x0,x1,y0,y1};
    }
    if(preview&&motion){
     const old=motion.get(key);
     if(old&&!old.tile.getContext('2d')?.isContextLost?.()){
      chunk=old;timer?.count('motionGroundHit');
     }else timer?.count('motionGroundMiss');
    }
    if(!chunk)chunk=makeTile(ctx,cache,X,Y,size,res,crop);
    if(preview&&motion){
     // sizeAt covers either axis in at most eleven tiles, including
     // partial edge tiles. Bound storage to a single padded footprint.
     motion.delete(key);motion.set(key,chunk);
     if(motion.size>121)motion.delete(motion.keys().next().value);
    }
    // Partial tiles are valid only for this draw. Never publish them to
    // another resolution, crop or camera, even within the same dialog.
    if(!preview&&!crop){
     cache.tiles.delete(key);
     cache.tiles.set(key,chunk);
     if(cache.tiles.size>cache.capacity)cache.tiles.delete(cache.tiles.keys().next().value);
    }
    // A padded texel on each side lets adjacent tiles share samples.
    const dw=Math.round(left+span)-x,dh=Math.round(top+span)-y;
    ctx.drawImage(chunk.tile,1+(x-left)*res/span,1+(y-top)*res/span,dw*res/span,dh*res/span,x,y,dw,dh);
    if(detail)visible.push(chunk.marks)
   }
  timer?.count('countryHit',hits);timer?.count('countryMiss',misses);
  ctx.globalAlpha*=detail;ctx.lineCap='round';
  const petals=['#fff3c5','#f1bd47','#bd6942','#a899c6','#fff6d7'];
  for(const marks of visible)for(let i=0;i<marks.length;i+=4){
   const s=marks[i+2],kind=marks[i+3],x=ox+(marks[i]+(hash(marks[i]*4+91,marks[i+1]*4)-.5)*.48)*z,y=oy-(marks[i+1]+(hash(marks[i+1]*4-33,marks[i]*4)-.5)*.48)*z;
   if(x< -z||y< -z||x>w+z||y>h+z)continue;
   if(clip&&(x<clip.l-z-2||x>clip.r+z+2||y<clip.t-z-2||y>clip.b+z+2))continue;
   const r=(.07+s*.11)*z*(kind===2?1.25:1);
   if(kind<2){
    ctx.lineWidth=Math.max(.5,z*.061);ctx.strokeStyle=s>.58?'#ffefacaa':kind?'#90602a77':'#52642994';
    ctx.beginPath();for(let j=-1;j<2;j++){ctx.moveTo(x+j*r*.38,y);ctx.lineTo(x+(j+.32)*r,y-r*(1.25-j*s*.46))}ctx.stroke();
   }else{
    ctx.fillStyle=kind===2?'#46552488':'#774b2a66';ctx.beginPath();ctx.ellipse(x,y,r,r*.72,.5,0,7);ctx.fill();
    ctx.fillStyle=kind===2?petals[Math.floor(s*5)]:'#edd6a8b0';ctx.beginPath();ctx.arc(x-.22*r,y-.41*r,r*.68,0,7);ctx.fill()
   }
  }
  ctx.restore();
 }
 paint.warm=warm;
 return paint;
})();
