// settlement · soil
import {
  nwGroundHash,
} from "mappo:native";

export function r19Bed(ring){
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

export function r19Clip(c,lot){
 c.beginPath();
 for(const p of lot.polygons)for(const ring of [p.outer,...p.holes]){
  c.moveTo(ring[0].x,ring[0].y);
  for(let i=1;i<ring.length;i++)c.lineTo(ring[i].x,ring[i].y);
  c.closePath();
 }
 c.clip('evenodd');
}

export function r19Soil(c,yard,pens,strength,detail){
 const {z,visible}=pens,{lot,type,seed}=yard;
 if(yard.custom||!visible(yard.b))return;
 // Retain world-space brush arguments, never a composited transparency
 // layer. Reapply the current camera, polygon clip and painter order.
 const bank=r19Soil.bank??=new WeakMap(),owner=c.canvas?.ownerDocument??c;
 let lots=bank.get(owner);
 if(!lots)bank.set(owner,lots=new Map());
 const limit=Math.min(384,Math.max(48,Math.ceil(c.canvas.width*c.canvas.height/12000)));
 const before=lots.get(lot.id),beds=yard.beds;
 const same=before&&before.type===type&&before.seed===seed&&before.hint===yard.hint&&
  before.strength===strength&&before.detail===detail&&before.band===(z<1.8?0:z>3?2:1)&&
  before.beds.length===beds.length&&beds.every((b,i)=>Object.keys(b).every(k=>b[k]===before.beds[i][k]));
 lots.delete(lot.id);
 while(lots.size>=limit)lots.delete(lots.keys().next().value);
 if(same){
  lots.set(lot.id,before);
  c.save();
  try{
   r19Clip(c,lot);
   for(const [grain,args] of before.ops)(grain?pens.grains:pens.mark)(...args);
  }finally{c.restore()}
  return;
 }
 const ops=[];
 function mark(...args){ops.push([false,args]);pens.mark(...args)}
 function grains(...args){ops.push([true,args]);pens.grains(...args)}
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
 if(ops.length<=128)lots.set(lot.id,{type,seed,hint:yard.hint,strength,detail,band:z<1.8?0:z>3?2:1,beds,ops});
}
