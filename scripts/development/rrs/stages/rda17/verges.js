// The country tile supplies the diffuse soil. This higher-resolution skin
// follows the true road edge. It is below roads, water, shadows and roofs.
function r17Edges(c,plan,network,view,amount,get){
 const z=view.camera.zoom;
 if(z<1.5||!plan.roads.length)return;
 const extent=(p,q,r)=>Math.min(p.x,q.x)<view.width+r&&Math.min(p.y,q.y)<view.height+r&&Math.max(p.x,q.x)>-r&&Math.max(p.y,q.y)>-r;
 const weight=amount/100;
 c.save();
 try{
  c.lineCap='round';c.lineJoin='round';
  for(const road of plan.roads){
   if(road.incline||road.footpath||road.width*z<4)continue;
   const pts=road.points,half=road.width/2,pad=z*(half+4);
   if(!pts.some((p,i)=>i&&extent(xy(pts[i-1],view),xy(p,view),pad)))continue;
   const q=network.survey(road);
   const material=get(road.id)??r17Default;
   const salt=Number(road.id.split(':').at(-1))|0;
   for(const [j,f] of q.frame.entries()){
    const p=xy(f.a,view),b=xy(f.b,view);
    if(!extent(p,b,pad))continue;
    const dx=Math.cos(f.angle),dy=-Math.sin(f.angle);
    // Match both sides of a bend at its bisector so translucent
    // shoulders meet without a dark rectangular overlap.
    const miter=angle=>Math.max(-.7,Math.min(.7,Math.tan(angle/2)));
    const head=j?miter(f.angle-q.frame[j-1].angle):0;
    const tail=j+1<q.frame.length?miter(f.angle-q.frame[j+1].angle):0;
    let t0=0,t1=f.length;
    for(const [v,vel,limit] of [[p.x,z*dx,view.width],[p.y,z*dy,view.height]]){
     if(Math.abs(vel)<1e-8)continue;
     const s=(-pad-v)/vel,e=(limit+pad-v)/vel;
     t0=Math.max(t0,Math.min(s,e));t1=Math.min(t1,Math.max(s,e));
    }
    if(t0>=t1)continue;
    const spacing=f.length/Math.max(1,Math.ceil(f.length/Math.max(.37,3/z)));
    const start=Math.floor(t0/spacing),end=Math.ceil(t1/spacing);
    for(const sign of [-1,1]){
     const points=[];
     const phase=(salt%71)*.3+sign*1.98;
     for(let i=start;i<=end;i++){
      const d=i*spacing,s=f.distance+d;
      let urban=0;
      for(const seg of q.spans)urban=Math.max(urban,Math.max(0,Math.min(1,Math.min(s-seg.a,seg.b-s)/5+.52)));
      const a=.48+.25*Math.sin(phase+s*.29)+.19*Math.cos(phase+s*.86)+.07*Math.sin(phase+s*2.7);
      const scatter=nwGroundHash(salt,Math.round(s*6),sign);
      const span=(.32+1.38*a+.25*scatter)*(1-.75*urban)*(.77+.34*weight);
      const outside=sign*(half+span)*z;
      const bend=(i===0?head:i===Math.round(f.length/spacing)?tail:0);
      const run=d*z-bend*outside;
      points.push({x:p.x+run*dx-outside*dy,y:p.y+run*dy+outside*dx,d,bend,span,s,urban,scatter});
     }
     if(points.length<2)continue;
     for(const [ratio,opacity] of [[1,.22],[.78,.31],[.47,.27]]){
      c.beginPath();
      for(const {x,y,span,bend} of points){
       const h=(1-ratio)*sign*span*z;
       c.lineTo(x+(dy+dx*bend)*h,y+(-dx+dy*bend)*h);
      }
      for(const v of [points.at(-1),points[0]]){
       const off=sign*(half-.12)*z;
       const run=v.d*z-v.bend*off;
       c.lineTo(p.x+dx*run-dy*off,p.y+dy*run+dx*off);
      }
      c.closePath();c.fillStyle='rgba(230,198,144,'+opacity*weight+')';c.fill();
     }
     if(material.surface==='auto'||material.surface==='cobbles'||material.surface==='dressed')r17Curb(c,plan,network,q,f,sign,half,salt,view,weight,t0,t1);
     if(z<5)continue;
     for(const v of points){
      if(v.scatter<.65||v.urban>.5)continue;
      const k=sign*v.scatter*11.8;
      const r=z*(.018+.045*v.scatter);
      c.beginPath();c.arc(v.x+dy*sign*z*v.span*.38,v.y-dx*sign*z*v.span*.38,r,0,Math.PI*2);
      c.fillStyle='rgba(137,102,63,'+(.18+.11*Math.cos(k))*weight+')';c.fill();
     }
    }
   }
  }
 }finally{c.restore()}
}
const r17StopCache=new WeakMap();
function r17Dust(ctx,data,items,view){
 const z=view.camera.zoom;if(z<1.25)return;
 let stops=r17StopCache.get(items);
 if(!stops){
  const rows=items===data.items?data.lots.get(freeYard).rows:
   items.filter(o=>o.parcelId===freeYard).sort((a,b)=>a.index-b.index).map(o=>o.r);
  stops=roadsideStops(rows);r17StopCache.set(items,stops);
 }
 for(const p of stops){
  const {x,y}=xy(p,view);
  if(x< -7*z||x>view.width+7*z||y< -7*z||y>view.height+7*z)continue;
  ctx.save();
  ctx.translate(x,y);ctx.rotate(-p.turn*Math.PI/180);ctx.scale(z,z);
  ctx.globalAlpha*=countryCoverage/100;
  for(let layer=0;layer<14;layer++){
   const scale=1-layer*.023;
   ctx.beginPath();
   ctx.moveTo(-6.4*scale,3.55);
   ctx.bezierCurveTo(-4.64*scale,1.5,-6.88*scale,-1.52*scale,-4.58*scale,-2.54*scale);
   ctx.bezierCurveTo(-2.67*scale,-3.52*scale,2.39*scale,-3.23*scale,4.12*scale,-2.28*scale);
   ctx.bezierCurveTo(6.47*scale,-.86,4.69*scale,.83,6.16*scale,3.53);
   ctx.closePath();ctx.fillStyle='rgba(233,202,149,.125)';ctx.fill();
  }
  if(z>5){
   for(let i=0;i<115;i++){
    const u=nwGroundHash(109,i,1)*10-5,v=nwGroundHash(109,i,2)*5.65-2.42;
    if((u/5.48)**2+(v/4.7)**2>1)continue;
    ctx.fillStyle=i%2?'#81674355':'#fff1be80';
    ctx.beginPath();ctx.arc(u,v,.014+.042*nwGroundHash(109,i,3),0,Math.PI*2);ctx.fill();
   }
  }
  ctx.restore();
 }
}
