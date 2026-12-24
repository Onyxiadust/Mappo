// Lay the colour down in the actual footprint's coordinate frame, so
// rotated lots do not acquire a horizontal strip or four hard corners.
function r19Bed(ring){
 let angle=0,best=0;
 for(let i=0,p=ring.at(-1);i<ring.length;p=ring[i++]){
  const dx=ring[i].x-p.x,dy=ring[i].y-p.y,d=dx*dx+dy*dy;
  if(d>best){angle=Math.atan2(dy,dx);best=d}
 }
 const u=Math.cos(angle),v=Math.sin(angle);
 let l=Infinity,r=-Infinity,b=Infinity,t=-Infinity;
 for(const p of ring){
  const x=p.x*u+p.y*v,y=p.y*u-p.x*v;
  l=Math.min(l,x);r=Math.max(r,x);b=Math.min(b,y);t=Math.max(t,y);
 }
 const x=(l+r)/2,y=(b+t)/2;
 return {x:u*x-v*y,y:v*x+u*y,w:(r-l)/2,h:(t-b)/2,u,v,angle};
}
function r19Clip(c,lot){
 c.beginPath();
 for(const p of lot.polygons)for(const ring of [p.outer,...p.holes]){
  c.moveTo(ring[0].x,ring[0].y);
  for(let i=1;i<ring.length;i++)c.lineTo(ring[i].x,ring[i].y);
  c.closePath();
 }
 c.clip('evenodd');
}
function r19Soil(c,yard,pens,strength,detail){
 const {z,mark,grains,visible}=pens,{lot,type,seed}=yard;
 if(yard.custom||!visible(yard.b))return;
 const business=type==='market',rough=type==='forge',estate=type==='manor',farm=type==='farm';
 const green=type==='green',lawn=estate||green;
 const dye=business?'dust':rough?'yard':lawn?'lawn':farm?'stubble':'grass';
 const rand=k=>nwGroundHash(seed,154,k);
 c.save();r19Clip(c,lot);
 for(const {x,y,w,h,u,v,angle} of yard.beds){
  if(!w||!h)continue;
  // Work areas are broadest where there is traffic. Quiet grass
  // breaks up the back and sides, rather than filling a cadastral box.
  const power=green&&!yard.hint ? .21 : business||rough ? .98 : estate ? .82 : .56;
  mark(x,y,w,h,angle,dye,power*strength);
  if(z<1.8)continue;
  const count=lawn?10:9;
  // A fringe of short meadow grass breaks up the light gap between homes.
  // Grass tips here are pigment and have no separate hit geometry.
  if(!green||yard.hint)for(let i=0;i<14;i++){
   const a=i*2.399+rand(134);
   const px=Math.cos(a),py=Math.sin(a),k=(.67+.22*rand(417+i))/Math.max(Math.abs(px),Math.abs(py));
   const su=w*k*px,sv=h*k*py,ex=x+u*su-v*sv,ey=y+v*su+u*sv;
   const size=Math.min(w-Math.abs(su),h-Math.abs(sv),2.5);
   const dark=rand(12+i);
   if(i%3===0||!(business||rough))mark(ex,ey,size,size*.96,a,'grass',strength*(.12+.16*dark));
   if((!estate||i%4===1)&&z>3){
    grains(ex,ey,a,size*.92,size*.74,seed+i*53,'grass',5+Math.floor(7*dark),detail*.95);
    if((farm||type==='cottage')&&dark>.79)grains(ex,ey,a,.42,.36,seed+i*90,'bloom',7,detail);
   }
  }
  for(let i=0;i<count;i++){
   const a=(i+.5*rand(11))*6.283/count;
   const pu=w*.58*Math.cos(a),pv=h*.57*Math.sin(a),dx=x+u*pu-v*pv,dy=y+v*pu+u*pv;
   const radius=Math.min(5,w-Math.abs(pu),h-Math.abs(pv));
   const light=rand(i+41)<.4;
   const pigment=light?(rough?'soil':business?'sand':'stubble'):dye;
   mark(dx,dy,radius,radius*.85,angle+a,pigment,power*strength*(.56+.31*rand(i)));
   if(estate||green&&!yard.hint)continue;
   const kind=rough?'coal':business?'earth':'grass';
   grains(dx,dy,a,radius*.8,radius*.52,seed+i,kind,rough||business?13:7,detail*.51);
  }
 }
 c.restore();
}
// Follow the authored route in metres, including every bend. There is
// no inferred connection across a fence or between neighbouring lots.
function r19Approach(route,pens,strength,detail){
 const {z,mark,grains,visible}=pens;
 const {type,path,seed,b}=route;
 const farm=type==='farm',formal=type==='manor',work=type==='forge';
 const roadWidth=Math.max(.22,path.width);
 if(!visible(b,roadWidth*2.5))return;
 if(z<1.8){
  const c=pens.ctx;
  c.save();c.globalAlpha*=strength;c.lineCap=c.lineJoin='round';
  c.strokeStyle=formal?'#ead8ac':farm?'#ad7c4a':'#cca673';
  c.lineWidth=Math.max(.62/z,roadWidth);c.beginPath();
  for(const [i,p] of path.points.entries())i?c.lineTo(p.x,p.y):c.moveTo(p.x,p.y);
  c.stroke();c.restore();return;
 }
 const pts=path.points;
 const pigment=formal?'lime':work?'clay':farm?'soil':'walk';
 const half=roadWidth*.5;
 for(let j=1;j<pts.length;j++){
  const p=pts[j-1],q=pts[j],len=lineDistance(p,q);
  if(!len)continue;
  const u=(q.x-p.x)/len,v=(q.y-p.y)/len,theta=Math.atan2(v,u);
  const n=Math.ceil(len/Math.max(.43,half*.81,2/z)),ds=len/n;
  const length=Math.max(ds*1.65,half*1.35);
  const rand=(i,s)=>nwGroundHash(seed+j,i,s);
  const ext=half*3+length;
  const range=(a,d,l,h)=>Math.abs(d)<1e-10?[-Infinity,Infinity]:d>0?[(l-ext-a)/d,(h+ext-a)/d]:[(h+ext-a)/d,(l-ext-a)/d];
  const xr=range(p.x,u,pens.x0,pens.x1),yr=range(p.y,v,pens.y0,pens.y1);
  const first=Math.max(0,Math.floor(Math.max(xr[0],yr[0])/ds)),last=Math.min(n,Math.ceil(Math.min(xr[1],yr[1])/ds));
  for(let i=first;i<last;i++){
   const d=(i+.5)*ds;
   const end=Math.max(0,1-Math.min(j===1?d:Infinity,j===pts.length-1?len-d:Infinity)/roadWidth);
   const side=formal?0:half*((rand(i,0)-.5)*.28+(farm?0:.17*Math.sin(d*1.18+seed)));
   const x=p.x+u*d-v*side,y=p.y+v*d+u*side;
   const scale=half*(formal?1:1+.39*end+.23*rand(i,1));
   if(farm){
    mark(x,y,length,half*1.74,theta,'stubble',strength*.43);
    for(const k of [-1,1]){
     const shift=k*half*.59;
     const a=x-v*shift,b=y+u*shift;
     mark(a,b,length,scale*.56,theta,'clay',strength*.73);
     mark(a,b,length*.89,scale*(.22+.15*rand(i,4+k)),theta,'loam',strength*(.16+.48*rand(i,9+k)));
     grains(a,b,theta,ds*.72,scale*.41,seed+i+k*71,'earth',5,detail*.87);
    }
   }else{
    mark(x,y,length*1.2,scale*(formal?1.55:2.13),theta,'soil',strength*(formal?.32:.36));
    mark(x,y,length,scale*1.31,theta,pigment,strength);
    if(formal)mark(x,y,length,scale*1.18,theta,'lime',strength*.91);
    grains(x,y,theta,ds*.85,scale*(formal?1:1.34),seed+i+j*718,formal?'lime':'earth',formal?34:10,detail*(formal?.92:.64));
    if(!formal){
     const edge=(i%2?-1:1)*scale*(1.13+.54*rand(i,27));
     mark(x+v*edge,y-u*edge,.57,.42,theta,'grass',strength*.24);
     grains(x+v*edge,y-u*edge,theta,.44,.29,seed*3+i,'grass',5,detail*.87);
    }
   }
  }
 }
}
function r19Paint(ctx,land,view,items,coverage){
 const pens=r19Pens(ctx,view),strength=coverage/100,detail=strength*vergeDensity/100;
 pens.enter();
 try{
  // Shared meadow between unpainted lots helps each yard blend into
  // its neighbours. Never carry that wash across raised cliff faces.
  if(land.flat)for(const lot of land.lots.values()){
   if(lot.custom||!pens.visible(lot.b,7))continue;
   for(const t of lot.beds){
    const radius=Math.min(5,t.w*.67,t.h*.8);
    pens.mark(t.x,t.y,t.w+radius,t.h+radius,t.angle,'grass',strength*.41);
   }
  }
  for(const lot of land.lots.values())r19Soil(ctx,lot,pens,strength,detail);
  if(items?.length)r19Activity(ctx,items,view,pens,land,strength);
 }finally{ctx.restore()}
}
// Keep authored paint above soil, and access routes above the paint.
// Minimum contrast keeps entries legible at 1% coverage.
function r19Entries(ctx,land,view,coverage,styled){
 const pens=r19Pens(ctx,view),strength=coverage/100;
 pens.enter();
 try{
  for(const path of land.paths.values())if(!styled(path.path,'path'))r19Approach(path,pens,.64+.36*strength,strength*vergeDensity/100);
 }finally{ctx.restore()}
}
