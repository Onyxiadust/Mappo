// RDA-17. Deterministic paint in metres. One tile and one transparent
// ageing layer per finish; sharing these keeps the live slider off the
// texture-building path. All drawing stays inside the physical stroke.
const r17Materials=new Map(),r17Brushes=new WeakMap();
const r17Bases={track:'#dfba85',gravel:'#c9b392',cobbles:'#ab9073',dressed:'#e6c89e',classic:'#bbae97'};
const r17Rims={track:'#d7ae77',gravel:'#b8a183',cobbles:'#81674e',dressed:'#65594e',classic:'#817965'};
function r17Tile(ctx,kind){
 if(r17Materials.has(kind))return r17Materials.get(kind);
 const W=768,H=256,doc=ctx.canvas?.ownerDocument;
 function tile(w,h){
  const t=typeof OffscreenCanvas==='function'?new OffscreenCanvas(w,h):doc?.createElement?.('canvas');
  if(t){t.width=w;t.height=h}
  return t;
 }
 const base=tile(W,H),wear=tile(W,H);
 if(!base||!wear)return null;
 const c=base.getContext('2d'),age=wear.getContext('2d'),tau=Math.PI*2;
 c.lineJoin=age.lineJoin='round';
 let state=0x7f57a2;
 const rnd=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
 const pick=arr=>arr[Math.floor(rnd()*arr.length)];
 const dot=(g,x,y,r,col)=>{
  g.beginPath();g.arc(x,y,r,0,tau);g.fillStyle=col;g.fill();
 };
 function repeat(x,y,pad,paint){
  paint(x,y);
  if(x<pad)paint(x+W,y);
  if(x>W-pad)paint(x-W,y);
 }
 // Tile all four edges of the undirected materials exactly.
 function wrap(x,y,paint){
  repeat(x,y,44,paint);
  if(y<44)repeat(x,y+H,44,paint);
  if(y>H-44)repeat(x,y-H,44,paint);
 }
 // Vary blade sizes and allow a little stubble among the gravel.
 function tuft(g,x,y,h){
  for(let i=-1;i<=1;i++){
   const d=h*(.75+rnd()*.4),u=i*h*.65;
   g.fillStyle=pick(['#83813a','#94933d','#beb64e','#9fa349']);
   g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+u*.48-1.4,y-d*.62,x+u,y-d);
   g.quadraticCurveTo(x+u*.82+1.6,y-d*.6,x,y);g.fill();
  }
 }
 function grain(g,count){
  for(let k=0;k<2;k++){
   g.fillStyle=k?'rgba(96,54,20,.18)':'rgba(255,249,213,.36)';
   for(let i=0;i<count;i+=2)g.fillRect(rnd()*W,rnd()*H,1+rnd()*.9,.6+rnd()*1.2);
  }
 }
 c.fillStyle=r17Bases[kind];c.fillRect(0,0,W,H);
 if(kind==='track'){
  // The soft, winding ruts are longitudinal features, never dashed lines.
  const drift=x=>3*Math.sin(tau*x/W)+2.3*Math.cos(2*tau*x/W)+1.3*Math.sin(4*tau*x/W);
  for(let s of [-1,1]){
   const y=x=>H*.5+s*62+drift(x)+s*1.7*Math.cos(3*x*tau/W);
   function stripe(g,width,color,off=0){
    g.beginPath();for(let x=0;x<=W;x+=4)g.lineTo(x,y(x)+off);
    g.strokeStyle=color;g.lineWidth=width;g.stroke();
   }
   for(let i=1;i<=18;i++)stripe(c,55-i*2.5,'rgba(117,63,24,.034)');
   stripe(c,7,'rgba(114,61,20,.17)',-1.2);stripe(c,2,'rgba(254,226,169,.4)',8);
   stripe(age,21,'rgba(121,73,30,.18)');
   for(let i=0;i<650;i++){
    const x=rnd()*W,d=(rnd()+rnd()-1)*46,w=rnd()*15+2;
    const g=i%3?c:age;
    g.strokeStyle=i%2?'rgba(246,205,140,.31)':'rgba(98,56,19,.18)';
    g.lineWidth=.45+rnd()*1.9;
    repeat(x,0,20,X=>{g.beginPath();g.moveTo(X,y(X)+d);g.lineTo(X+w,y(X+w)+d);g.stroke()});
   }
  }
  for(let p=0;p<9;p++){
   const start=22+p*83;
   const g=p===0||p===4||p===7?c:age;
   const n=10+rnd()*25;
   for(let i=0;i<n;i++){
    const x=start+rnd()*55,y=H*.5+drift(x)+(rnd()+rnd()-1)*21;
    dot(g,x,y,2+rnd()*6,'rgba(135,138,55,.19)');
    if(i%2===0)tuft(g,x,y,3+rnd()*7);
   }
  }
  grain(c,6400);
 }else if(kind==='gravel'){
  // Mixed crushed gravel, finer than the cobbles by an order of magnitude.
  const shades=['#e3d2b1','#d6c5a8','#f3dfbf','#e6cfac','#bba386','#ceb18c','#baa589','#eddbb9'];
  for(let i=0;i<3150;i++){
   const x=rnd()*W,y=rnd()*H,s=1.22+rnd()**2*4.35,a=rnd()*tau;
   const body=pick(shades),dark=i%2?'#755f4c8a':'#81644479';
   const pts=Array.from({length:5},(_,j)=>{const t=a+j*tau/5,r=s*(.75+rnd()*.47);return [Math.cos(t)*r,Math.sin(t)*r]});
   wrap(x,y,(X,Y)=>{
    c.beginPath();for(const [u,v] of pts)c.lineTo(X+u,Y+v);
    c.closePath();c.lineWidth=.76;c.strokeStyle=dark;c.stroke();c.fillStyle=body;c.fill();
    if(s>3)c.fillStyle='#fff5d68c',c.fillRect(X-1.3,Y-s*.48,1.9,1.05);
   });
  }
  grain(c,3200);
 }else if(kind==='cobbles'){
  // A jittered periodic Voronoi mosaic, with a rounded shoulder and
  // individual bevel on each stone. No grid lines through the joints.
  const cols=23,rows=9,pitch=W/cols,rise=H/rows;
  const sites=Array.from({length:cols*rows},()=>[rnd()*.61-.305,rnd()*.56-.28]);
  function site(i,j){
   const [u,v]=sites[((j+rows)%rows)*cols+(i+cols)%cols];
   return [(i+.22+(j%rows+rows)%rows%2*.5+u)*pitch,(j+.5+v)*rise];
  }
  function rounded(g,X,Y,pts,s,offset){
   const half=(p,q,k)=>.5*(p[k]+q[k])*s;
   let p=pts.at(-1),q=pts[0];g.beginPath();
   g.moveTo(X+half(p,q,0)+offset,Y+half(p,q,1)+offset);
   for(let j=0;j<pts.length;j++){
    p=pts[j];q=pts[(j+1)%pts.length];
    g.quadraticCurveTo(X+p[0]*s+offset,Y+p[1]*s+offset,X+half(p,q,0)+offset,Y+half(p,q,1)+offset);
   }
   g.closePath();
  }
  c.fillStyle='#8c7158';c.fillRect(0,0,W,H);
  for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){
   const [x,y]=site(i,j);
   let points=[[-64,-64],[64,-64],[64,64],[-64,64]];
   for(let a=i-2;a<=i+2;a++)for(let b=j-2;b<=j+2;b++){
    if(i===a&&j===b)continue;
    const [u,v]=site(a,b),dx=u-x,dy=v-y,bisect=(dx*dx+dy*dy)/2,next=[];
    let p=points.at(-1),d=p[0]*dx+p[1]*dy-bisect;
    for(const q of points){
     const e=q[0]*dx+q[1]*dy-bisect;
     if((d<=0)!==(e<=0)){const t=d/(d-e);next.push([p[0]+t*(q[0]-p[0]),p[1]+t*(q[1]-p[1])])}
     if(e<=0)next.push(q);p=q;d=e;
    }
    points=next;
   }
   const flat=pick(['#c2a485','#d3b99c','#cbb79c','#bca18b','#d8bea0','#c8b29a','#d5bf9e','#bb9a7c','#b8a48f']);
   const moss=rnd()<.17,chip=rnd()<.16,pt=points[0];
   wrap((x+W)%W,(y+H)%H,(X,Y)=>{
    rounded(c,X,Y,points,.976,.71);c.fillStyle='#73573f';c.fill();
    rounded(c,X,Y,points,.928,0);c.fillStyle=flat;c.fill();
    c.fillStyle='#79512e58';c.fill();
    rounded(c,X,Y,points,.834,-.98);c.fillStyle='#f7dfba';c.fill();
    rounded(c,X,Y,points,.794,-.43);c.fillStyle=flat;c.fill();
    if(moss){
     dot(age,X+pt[0],Y+pt[1],4,'#737133ad');
     dot(age,X+pt[0]*.88,Y+pt[1]*.86,2.8,'#9a9945ac');
    }
    if(chip){
     age.beginPath();age.moveTo(X+pt[0]*.8,Y+pt[1]*.8);age.lineTo(X+pt[0]*.3-2,Y+pt[1]*.4);
     age.lineTo(X+pt[0]*.06,Y+pt[1]*.18);age.strokeStyle='#795738af';age.lineWidth=1.26;age.stroke();
    }
   });
  }
  grain(c,2300);
 }else if(kind==='dressed'){
  // Edge stones occupy a separate, narrow transverse course.
  c.fillStyle='#806751';c.fillRect(0,0,W,H);
  for(let j=0;j<7;j++){
   const edge=j===0||j===6,w=edge?64:96,h=edge?18:44,y=edge?(j===0?0:H-h):18+(j-1)*h;
   for(let i=0;i<W/w;i++){
    const x=w*(i+(j%2)*.5);
    const fill=edge?pick(['#9a9a94','#94938d','#979289','#918c82']):pick(['#eacb9e','#e3c69e','#ebd2a9','#f2d9ad','#e9c596','#e3bf93']);
    const chip=rnd()<.38,X=rnd()*.5+.2,delta=rnd()>.5?1:-1;
    repeat(x,y,w,(a,b)=>{
     c.fillStyle=edge?'#665e54':'#c7a177';c.fillRect(a+1,b+1,w-2,h-2);
     c.fillStyle=edge?'#c8c6bd':'#fff2cf';c.fillRect(a+1,b+1,w-3,h-3);
     c.fillStyle=fill;c.fillRect(a+2.4,b+2.4,w-4.4,h-4.5);
     if(chip){
      const t=a+w*X;
      age.beginPath();age.moveTo(t-3,b+1);age.lineTo(t+1,b+4);age.lineTo(t+3,b+1);
      age.fillStyle='#92704a';age.fill();
      age.beginPath();age.moveTo(t,b+2);age.lineTo(t+4*delta,b+h*.24);age.lineTo(t-1,b+h*.37);age.lineTo(t+2*delta,b+h*.67);
      age.strokeStyle='#795b43b3';age.lineWidth=1.3;age.stroke();
     }
    });
   }
  }
  grain(c,3100);
 }
 // Wear is a separate optical density. Drawing the same mask with changing
 // alpha keeps chips, dust and grass in place throughout slider drags.
 for(let i=0;i<145;i++){
  const x=rnd()*W,y=rnd()*H;
  const radius=2+rnd()**2*12,tone=i%3?'#74491d19':'#f9dfaa29';
  wrap(x,y,(a,b)=>dot(age,a,b,radius,tone));
 }
 if(kind==='gravel'||kind==='track'||kind==='dressed'){
  for(let i=0;i<110;i++){
   const x=7+rnd()*(W-14),y=(i%2?12:H-4)+(rnd()-.5)*7;
   dot(age,x,y,1+rnd()*5,'#8d883955');
   if(i%3===1)tuft(age,x,y,4+rnd()*5);
  }
 }
 grain(age,3900);
 const levels=[base,wear];
 for(const img of [base,wear]){
  const small=tile(W/4,H/4);
  const s=small.getContext('2d');s.imageSmoothingQuality='low';s.drawImage(img,0,0,W/4,H/4);
  levels.push(small);
 }
 r17Materials.set(kind,levels);
 return levels;
}
function r17Brush(ctx,kind,z,width){
 const levels=r17Tile(ctx,kind);if(!levels)return null;
 let pool=r17Brushes.get(ctx);
 if(!pool){pool=new Map();r17Brushes.set(ctx,pool)}
 const detail=Math.min(width,z*6)<55?2:0;
 function get(n){
  const tile=levels[detail+n];
  let p=pool.get(tile);
  if(!p){p=ctx.createPattern(tile,'repeat');if(!p)return null;pool.set(tile,p)}
  return p;
 }
 const surface=get(0),wear=get(1),height=levels[detail].height;
 if(!surface||!wear)return null;
 const longitudinal=kind==='track'||kind==='dressed'||kind==='gravel';
 const scale=longitudinal?width/height:Math.min(z*6,width*2)/height;
 const advance=longitudinal?(.6*scale+.4*z*6/height):scale;
 const cross=scale;
 return {surface,wear,set(x,y,u,v,s=0){
  const t={a:u*advance,b:v*advance,c:-v*cross,d:u*cross,
   e:x-u*s+v*cross*height/2,f:y-v*s-u*cross*height/2};
  surface.setTransform(t);wear.setTransform(t);
 }};
}
function r17Paint(ctx,record,view,worldId,style){
 const kind=style.surface;
 if(!record.points?.length||!Number.isFinite(record.width)||record.width<=0||!Object.hasOwn(r17Bases,kind))return false;
 const z=view.camera.zoom,w=record.width*z,half=w*.5,age=Math.min(1,Math.max(0,(style.weathering??0)/100));
 const simple=w<4.5;
 const edge=Math.min(w*.1,(kind==='classic'?.18:kind==='dressed'?.062:kind==='cobbles'?.092:0)*z);
 const size=w-2*edge;
 const ps=record.points;
 // A split carrier folds along its bisector. Cut the texture itself at the
 // bend rather than layering circles over each other at every map vertex.
 const along=kind!=='classic'&&kind!=='cobbles';
 ctx.save();
 try{
  const brush=simple||kind==='classic'&&!age?null:r17Brush(ctx,kind,z,size);
  ctx.lineJoin=ctx.lineCap='round';
  if(record.flatEnds?.length){corridor(ctx,[record],view);ctx.clip()}
  function stroke(col,width){
   ctx.strokeStyle=col;ctx.lineWidth=width;ctx.stroke();
  }
  function worn(mask,fill){
   const alpha=ctx.globalAlpha;ctx.globalAlpha*=age;
   if(fill){ctx.fillStyle=mask;ctx.fill()}else stroke(mask,size);
   ctx.globalAlpha=alpha;
  }
  function paint(fill=false,material=brush?.surface){
   if(fill){ctx.fillStyle=material;ctx.fill()}else stroke(material,size);
   if(age&&brush)worn(brush.wear,fill);
  }
  trace(ctx,record,view);
  if(edge>.22)stroke(r17Rims[kind],w);
  if(simple){
   stroke(r17Bases[kind],size);if(age)worn('rgba(98,75,45,.20)',false);
   return true;
  }
  const origin=xy({x:0,y:0},view);
  if(!along){
   brush?.set(origin.x,origin.y,1,0);
   const classic=kind==='classic'?pattern(ctx,worldId,'stone',view,{}):null;
   paint(false,classic??brush?.surface??r17Bases[kind]);return true;
  }
  if(!brush){stroke(r17Bases[kind],size);return true}
  const frames=nwRoadTextureFrames(ps,record.textureDistance??0);
  if(!frames.length)return true;
  const f=frames[0],first=xy(f.a,view),u=Math.cos(f.angle),v=-Math.sin(f.angle);
  // Anchor the texture to the first point, then advance by cumulative length.
  // Collinear road splits preserve the same physical material phase.
  const phase=(u*f.a.x-v*f.a.y)*z;
  const axis=u<-.000001||Math.abs(u)<=.000001&&v<0?-1:1;
  brush.set(first.x,first.y,u*axis,v*axis,axis*(phase+f.distance*z));
  if(frames.length===1)paint();
  else{
   stroke(r17Bases[kind],size);
   ctx.lineWidth=size;
   corridor(ctx,[{...record,width:size/z}],view);ctx.clip();
   const radius=size*.5;
   let prev=null;
   for(let i=0;i<frames.length;i++){
    const {a,b,length,distance,angle}=frames[i],next=frames[i+1];
    const p=xy(a,view),q=xy(b,view),dx=Math.cos(angle),dy=-Math.sin(angle);
    const a0=prev||{x:p.x-dx*radius,y:p.y-dy*radius,nx:-dy*radius,ny:dx*radius};
    let a1;
    if(next){
     const ux=Math.cos(next.angle),uy=-Math.sin(next.angle);
     const scale=radius/Math.max(.21,1+dx*ux+dy*uy);
     a1={x:q.x,y:q.y,nx:-(dy+uy)*scale,ny:(dx+ux)*scale};
    }else a1={x:q.x+dx*radius,y:q.y+dy*radius,nx:-dy*radius,ny:dx*radius};
    prev=a1;
    if(Math.max(p.x,q.x)<-w||Math.min(p.x,q.x)>view.width+w||
       Math.max(p.y,q.y)<-w||Math.min(p.y,q.y)>view.height+w)continue;
    brush.set(p.x,p.y,dx*axis,dy*axis,axis*(phase+distance*z));
    const extra=i?.56:0;
    ctx.beginPath();
    ctx.moveTo(a0.x+a0.nx-dx*extra,a0.y+a0.ny-dy*extra);
    ctx.lineTo(a1.x+a1.nx,a1.y+a1.ny);ctx.lineTo(a1.x-a1.nx,a1.y-a1.ny);
    ctx.lineTo(a0.x-a0.nx-dx*extra,a0.y-a0.ny-dy*extra);ctx.closePath();paint(true);
   }
  }
 }finally{ctx.restore()}
 return true;
}
// Extend the actual courses up to each bisector. A disc of arbitrary
// paving here would cut across the troughs, gutters and stone courses.
function r17Join(ctx,record,view,worldId,incident,style){
 if(!incident.length)return false;
 if(!Object.hasOwn(r17Bases,style.surface))return false;
 if(incident.length===1)return true;
 const z=view.camera.zoom;
 const p=xy(record.position,view);
 const radius=incident.reduce((n,r)=>Math.max(n,r.width*.5*z),0);
 if(radius<2.25)return true;
 const arms=[],tau=Math.PI*2;
 for(const road of incident){
  const frames=nwRoadTextureFrames(road.points);
  if(!frames.length)continue;
  const first=frames[0],start=first.a.x===record.position.x&&first.a.y===record.position.y;
  const frame=start?first:frames.at(-1),sign=start?1:-1;
  const u=Math.cos(frame.angle),v=-Math.sin(frame.angle);
  const axis=Math.cos(first.angle)<-.000001||Math.abs(Math.cos(first.angle))<=.000001&&Math.sin(first.angle)>0?-1:1;
  const phase=z*((Math.cos(first.angle)*first.a.x+Math.sin(first.angle)*first.a.y)+frame.distance+(start?0:frame.length));
  const w=road.width*z;
  const info=style.forRoad?.(road)??style;
  const kind=info.surface;
  const thickness=Math.min(w*.1,(kind==='classic'?.18:kind==='dressed'?.062:kind==='cobbles'?.092:0)*z);
  const width=w-2*thickness;
  const theta=Math.atan2(sign*v,sign*u);
  const length=Math.min(frame.length*z,2.6*radius);
  const brush=r17Brush(ctx,kind,z,width);
  if(!brush)return true;
  arms.push({road,kind,phase,theta,u,v,sign,length,brush,width,axis,age:(info.weathering??0)/100});
 }
 if(arms.length<2)return true;
 arms.sort((a,b)=>a.theta-b.theta);
 ctx.save();
 try{
  // Restrict the union to these local segments, including junctions
  // beside narrow bridge approaches and inward-facing street corners.
  ctx.beginPath();
  for(const a of arms){
   const half=a.width*.5,x=a.u*a.sign,y=a.v*a.sign;
   const far=Math.min(a.length,2.15*radius);
   ctx.moveTo(p.x-y*half,p.y+x*half);ctx.lineTo(p.x+y*half,p.y-x*half);
   ctx.lineTo(p.x+x*far+y*half,p.y+y*far-x*half);
   ctx.lineTo(p.x+x*far-y*half,p.y+y*far+x*half);ctx.closePath();
   ctx.moveTo(p.x+half,p.y);ctx.arc(p.x,p.y,half,0,tau);ctx.closePath();
  }
  ctx.clip();
  for(let i=0;i<arms.length;i++){
   const arm=arms[i],left=arms.at(i-1),right=arms[(i+1)%arms.length];
   const {kind,theta,u,v,phase,brush,width,age}=arm;
   // Radius-weighted bisectors meet the actual edges even at a T
   // where a narrow lane terminates in a broader highway.
   const split=(gap,other)=>{
    if(gap>=2.54)return gap*.5;
    return Math.atan2(width*Math.sin(gap),other.width+width*Math.cos(gap));
   };
   const from=theta-split((theta-left.theta+tau)%tau,left);
   const to=theta+split((right.theta-theta+tau)%tau,right);
   if(kind==='classic'||kind==='cobbles'){
    const origin=xy({x:0,y:0},view);
    brush.set(origin.x,origin.y,1,0);
   }else brush.set(p.x,p.y,u*arm.axis,v*arm.axis,phase*arm.axis);
   const r=Math.max(radius+.5,Math.min(arm.length,radius*2));
   ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.arc(p.x,p.y,r,from-.008,to+.008);ctx.closePath();
   ctx.fillStyle=kind==='classic'?pattern(ctx,worldId,'stone',view,{}):brush.surface;ctx.fill();
   if(age){
    const alpha=ctx.globalAlpha;ctx.globalAlpha*=age;
    ctx.fillStyle=brush.wear;ctx.fill();ctx.globalAlpha=alpha;
   }
  }
  // At a dirt-to-gravel crossing the loose stone fans out into the
  // wheel ruts. The feather is anchored to the world, never the camera.
  const gravel=arms.find(a=>a.kind==='gravel');
  if(gravel&&arms.some(a=>a.kind==='track')&&arms.every(a=>a.kind==='track'||a.kind==='gravel')){
   const a=gravel,alpha=ctx.globalAlpha;
   a.brush.set(p.x,p.y,a.u*a.axis,a.v*a.axis,a.phase*a.axis);
   ctx.fillStyle=a.brush.surface;
   const count=radius<12?4:9;
   for(let k=0;k<count;k++){
    const t=k/(count-1),extent=radius*(1.91-1.41*t);
    ctx.beginPath();
    for(let j=0;j<32;j++){
     const angle=j*tau/32,r=extent*(1+.067*Math.cos(angle*7)+.048*Math.sin(angle*13));
     ctx.lineTo(p.x+r*Math.cos(angle),p.y+r*Math.sin(angle));
    }
    ctx.closePath();
    ctx.globalAlpha=alpha*Math.min(1,(.085+t*.39)*8/count);
    ctx.fill();
   }
   ctx.globalAlpha=alpha;
  }
 }finally{ctx.restore()}
 return true;
}
