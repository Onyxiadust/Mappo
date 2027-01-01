// ground · verge
import {
  itemGroundDetail,
} from "./item.js";
import {
  lineDistance,
} from "../../decorations/geometry/lines.js";
import {
  vergeSizes,
} from "./settings.js";

export function drawVerge(c,items,{camera,width,height}){
 let fraction;
 const z=camera.zoom;
 if(z<1.7)return;
 const visible=(x,y,r)=>Math.abs(x-camera.x)*z<width*.5+r*z&&Math.abs(y-camera.y)*z<height*.5+r*z;
 function patch(x,y,angle,w,h,seed,type){
  if(!visible(x,y,w+h))return;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  c.save();c.translate(width/2+(x-camera.x)*z,height/2-(y-camera.y)*z);c.scale(z,z);c.rotate(-angle);
  const soil=type===1,dry=type===2;
  const colors=soil?['#985f30','#986832','#6d572c']:dry?['#b69256','#aa864b','#85813d']:['#859440','#78923e','#a2a34f'];
  function stain(x,y,a,b,color,alpha){
   c.save();c.translate(x,y);c.scale(a,b);
   const g=c.createRadialGradient(0,0,0,0,0,1);
   g.addColorStop(0,color);g.addColorStop(.56,color+'aa');g.addColorStop(1,color+'00');
   c.globalAlpha*=alpha;c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
  }
  stain(0,0,w*1.24,h*1.38,colors[0],.32*fraction);
  if(z*w<8||z*h<2.4){c.restore();return}
  const tau=2*Math.PI;
  for(let j=0;j<10;j++){
   const t=j*2.4+rand()*.54,r=.38+rand()*.48;
   stain(w*r*Math.cos(t),h*r*Math.sin(t),w*(.28+rand()*.38),h*(.35+rand()*.43),colors[j%3],(.13+rand()*.16)*fraction);
  }
  if(z*h<5){c.restore();return}
  for(let i=0;i<38;i++){
   const t=rand()*tau,r=Math.sqrt(rand())*1.12;
   const dx=w*r*Math.cos(t),dy=h*r*Math.sin(t),s=(.014+rand()*.049)*Math.min(1,h);
   c.fillStyle=i%3===0?'#fff4ad73':soil||dry?'#75411e4d':'#4354255a';
   const angle=rand()*tau;
   if(i<Math.round(38*fraction)){c.beginPath();c.ellipse(dx,dy,s*1.55,s,angle,0,tau);c.fill();}
  }
  // Fan-shaped grass tufts with a dark base and sunlit tips.
  const tufts=Math.floor((type===3||soil?4:7)*fraction+seed/4294967296);
  for(let i=0;i<tufts;i++){
   const t=rand()*tau,r=.47+rand()*.64;
   const dx=w*Math.cos(t)*r,dy=h*Math.sin(t)*r,s=(.11+rand()*.18)*Math.min(1,h*1.4);
   c.save();c.translate(dx,dy);c.rotate(rand()*tau);
   c.fillStyle='#4c401c36';c.beginPath();c.ellipse(0,0,s*.74,s*.52,0,0,tau);c.fill();
   const grass=dry||soil?['#746830','#9d913f','#c9b759']:['#50682c','#81923b','#b8bd57'];
   for(let j=0;j<7;j++){
    c.rotate(2.4);const l=s*(.48+rand()*.68);
    c.fillStyle=grass[j%3];c.beginPath();c.moveTo(-.14*s,0);c.quadraticCurveTo(-s*.29,-l*.53,s*.2,-l);c.quadraticCurveTo(s*.13,-l*.35,.1*s,0);c.fill();
   }
   c.restore();
  }
  c.restore();
 }
 c.save();c.globalAlpha*=Math.min(1,(z-1.7)/3);
 for(const o of items){
  const {kind,scale,turn,variant}=o.r;
  fraction=(itemGroundDetail(o))/100;
  if(!fraction)continue;
  const isRuin=kind==='ruins';
  const seed=Math.imul(Math.round(o.r.size*113)+Math.round(o.r.turn*3)+(variant??0)*357+kind.charCodeAt(0),2654435761);
  if(isRuin&&o.points.length>=4&&o.points.length<=6){
    const pts=o.points,k=pts.length===4&&lineDistance(pts[0],pts[2])>lineDistance(pts[1],pts[3])?0:1;
    const p=pts[k],q=pts[k+1],r=pts[k+2];
    const w=Math.hypot(p.x-q.x,p.y-q.y),h=Math.hypot(q.x-r.x,q.y-r.y);
    if(w<10*scale&&h<10*scale&&Math.min(w,h)>2*scale){
     c.save();c.globalAlpha*=.55;
     patch((p.x+r.x)/2,(p.y+r.y)/2,Math.atan2(q.y-p.y,q.x-p.x),w*.59,h*.59,seed,0);
     c.restore();
    }
   }
   if(isRuin||o.fence||kind==='hedge'){
   const pts=o.fence?[o.fence.a,o.fence.b]:o.points;
   for(let j=1;j<pts.length+(o.r.closed?1:0);j++){
    const a=pts[j-1],b=pts[j%pts.length],dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy);
    if(!visible((a.x+b.x)/2,(a.y+b.y)/2,len/2+3*scale))continue;
    const n=Math.max(1,Math.ceil(len/(scale*(isRuin?2.1:1.65))));
    for(let q=0;q<n;q++){
     const f=(q+.5)/n;
     patch(a.x+dx*f,a.y+dy*f,Math.atan2(dy,dx),Math.min(1.65*scale,len/n*.84),scale*(isRuin?1.19:.47),seed+j*183+q*71,isRuin?0:3);
    }
   }
  }else{
   const radius=o.plant?o.r.size*1.34:vergeSizes[kind];
   if(!radius)continue;
   const type=kind==='firepit'||kind==='denhole'||kind==='lostpack'||kind==='bedbundle'?1:['ribs','antlers','outcrop','grit','dunegrass','pebbles','forksign','bedrock','rockfall'].includes(kind)?2:0;
   patch(o.x,o.y,turn*Math.PI/180,radius*scale,radius*scale*(kind==='windfall'?.53:.83),seed,type);
  }
 }
 c.restore();
}
