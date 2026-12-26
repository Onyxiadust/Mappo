// art · lamps
import {
  edgeFoot,
} from "../geometry/gates.js";

export const lampStyles=['Reach','Twin','Copper','Fork'];

export const lampHeads=[
 [[-1.02,0,.235]],
 [[-.79,0,.216],[.79,0,.216]],
 [[-.86,0,.31]],
 [[-.86,-.47,.213],[-.86,.47,.213]]
];

export function lampBounds(v=0){
 const heads=lampHeads[v],x0=Math.min(...heads.map(([x,y,r])=>x-r)),x1=Math.max(.14,...heads.map(([x,y,r])=>x+r));
 return {x0,x1,half:Math.max(...heads.map(([x,y,r])=>Math.abs(y)+r))};
}

export function lampHit(point,pivot,turn,scale,variant=0,tol){
 const t=turn*Math.PI/180,dx=(point.x-pivot.x)/scale,dy=(point.y-pivot.y)/scale;
 const p={x:dx*Math.cos(t)+dy*Math.sin(t),y:dx*Math.sin(t)-dy*Math.cos(t)},root={x:0,y:0};
 const pad=tol/scale;
 return Math.hypot(dx,dy)<=.16+pad||lampHeads[variant].some(([x,y,r])=>
  Math.max(Math.abs(p.x-x),Math.abs(p.y-y))<=r+pad||edgeFoot(p,root,{x,y}).d<.09+pad);
}

export function paintLamp(c,v=0,x,y,z,turn){
 const heads=lampHeads[v],copper=v===2,ink='#34251f',tau=Math.PI*2;
 c.save();c.translate(x,y);c.scale(z,z);c.lineJoin='round';c.lineCap='round';
 const disk=(u,b,r,col)=>{c.fillStyle=col;c.beginPath();c.arc(u,b,r,0,tau);c.fill()};
 function bar(u,b,w,col){
  c.lineWidth=w;c.strokeStyle=col;c.beginPath();c.moveTo(0,0);c.lineTo(u,b);c.stroke();
 }
 function cap(u,b,r,col){
  if(!copper){c.fillStyle=col;c.fillRect(u-r,b-r,r*2,r*2);return}
  c.beginPath();for(let j=0;j<6;j++)c.lineTo(u+r*Math.cos(j*tau/6),b+r*Math.sin(j*tau/6));
  c.closePath();c.fillStyle=col;c.fill();
 }
 // Project the post along the fixed map light direction, then rotate only the crossbar.
 c.save();c.globalAlpha*=.22;
 bar(.37,.43,.095,'#47321f');c.translate(.37,.43);c.rotate(-turn*Math.PI/180);
 for(const [u,b,r] of heads){bar(u,b,.078,'#47321f');cap(u,b,r,'#47321f')}
 c.restore();
 c.rotate(-turn*Math.PI/180);
 for(const [u,b,r] of heads){
  if(z>5){
   const glow=c.createRadialGradient(u,b,0,u,b,r*2.55);
   glow.addColorStop(0,'#fff9ad99');glow.addColorStop(.44,'#ffe67160');glow.addColorStop(1,'#ffda5b00');
   disk(u,b,r*2.55,glow);
  }
  bar(u,b,copper?.158:.102,ink);bar(u,b,copper?.11:.058,copper?'#b77b43':'#62534a');
  bar(u,b,.014,copper?'#edbd77':'#9d8e79');
 }
 if(copper){
  for(const [r,col] of [[.134,ink],[.107,'#d49d5b']]){c.fillStyle=col;c.fillRect(-r,-r,2*r,2*r)}
  for(const r of [.05,.081]){c.beginPath();c.arc(0,0,r,0,tau);c.strokeStyle='#966535';c.lineWidth=.013;c.stroke()}
 }else{
  disk(0,0,.105,ink);disk(0,0,.078,'#796450');disk(0,0,.046,v===3?'#f5c873':'#bca78c');
 }
 for(const [u,b,r] of heads){
  cap(u,b,r,ink);cap(u,b,r*.89,copper?'#568779':'#bc7935');
  cap(u,b,r*(copper?.72:.81),'#ffcd55');cap(u,b,r*(copper?.58:.68),'#fff2a4');
  const n=copper?6:4;
  for(let j=0;j<n;j++){
   const a=(j+(copper?0:.5))*tau/n,d=r*(copper?.83:1.25);
   c.beginPath();c.moveTo(u,b);c.lineTo(u+d*Math.cos(a),b+d*Math.sin(a));
   c.lineWidth=.017;c.strokeStyle='#a1652d';c.stroke();
  }
  if(copper){disk(u,b,.087,ink);disk(u,b,.068,'#bc6b32');disk(u,b,.039,'#ffc273')}
  else{cap(u,b,.051,ink);cap(u,b,.032,'#ffcb65')}
 }
 c.restore();
}
