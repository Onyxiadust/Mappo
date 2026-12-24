// settlement · approaches
import {
  lineDistance,
} from "../../decorations/geometry/lines.js";
import {
  nwGroundHash,
} from "mappo:native";

export function r19Approach(route,pens,strength,detail){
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
