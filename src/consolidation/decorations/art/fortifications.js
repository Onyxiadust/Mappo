// art · fortifications
import {
  fortGate, stoneTones, woodTones,
} from "../catalog/fortifications.js";
import {
  fortSites,
} from "../geometry/fortifications.js";
import {
  lineEdges,
} from "../geometry/lines.js";
import {
  nwWorldToScreen,
} from "mappo:native";
import {
  streetPaint,
} from "./street.js";

export function paintFort(c,pts,r,view){
 if(pts.length<2)return;
 const {camera,width,height}=view,z=camera.zoom*r.scale,stone=r.kind==='curtain',v=r.variant;
 const color=(stone?stoneTones:woodTones)[v],ink='#523726',half=stone?1.07:.76;
 const chain=lineEdges(pts,r.closed),runs=[],gaps=[];
 for(let i=1;i<chain.length;i++){
  const a=chain[i-1],b=chain[i],g=r.gates?.find(g=>g.edge===i-1);
  if(!g)runs.push([a,b]);
  else{
   const gap=fortGate(a,b,g,r);
   runs.push([a,gap.a],[gap.b,b]);gaps.push({p:gap.center,turn:Math.atan2(b.y-a.y,b.x-a.x)*180/Math.PI});
  }
 }
 const screen=p=>nwWorldToScreen(p,camera,width,height);
 c.save();c.lineCap='butt';c.lineJoin='round';
 const segments=runs.map(pair=>pair.map(screen));
 function stroke(d,col,offset){
  c.beginPath();
  for(const [a,b] of segments){c.moveTo(a.x+offset*z,a.y+offset*z);c.lineTo(b.x+offset*z,b.y+offset*z)}
  c.strokeStyle=col;c.lineWidth=d*z;c.stroke();
  c.beginPath();
  for(const p of pts.slice(r.closed?0:1,r.closed?undefined:-1)){const a=screen(p);c.moveTo(a.x+offset*z+d*z/2,a.y+offset*z);c.arc(a.x+offset*z,a.y+offset*z,d*z/2,0,Math.PI*2)}
  c.fillStyle=col;c.fill();
 }
 stroke(half*2,'#34200c42',.42);stroke(half*2,ink,0);stroke(half*2-.09,color,0);
 for(const [a,b] of segments){
  const dx=b.x-a.x,dy=b.y-a.y,L=Math.hypot(dx,dy)/z;
  if(L<.001)continue;
  c.save();c.translate(a.x,a.y);c.rotate(Math.atan2(dy,dx));c.scale(z,r.flip?-z:z);
  c.fillStyle=stone?'#dcbf9044':'#3d210d35';c.fillRect(0,-half+.34,L,.095);
  c.fillStyle=stone?'#fff8dc90':'#ebbb79';c.fillRect(Math.min(.45,L/2),half-.18,Math.max(0,L-.9),.075);
  if(z>1.6){
   const n=Math.max(1,Math.round(L/(stone?.83:.36)));
   c.lineWidth=.021;c.strokeStyle='#60442a9c';c.beginPath();
   for(let i=1;i<n;i++){const x=L*i/n;c.moveTo(x,-half+.35);c.lineTo(x,half-.17)}
   c.stroke();
   const m=Math.max(1,Math.round(L/(stone?1.55:.38)));
   c.lineWidth=.033;c.strokeStyle=ink;
   for(let i=0;i<m;i++){
    const x=(i+.5)*L/m,y=.19-half;
    c.fillStyle=stone?'#f8e8cd':color;c.beginPath();
    if(stone)c.rect(x-.33,y-.25,.66,.5);else c.arc(x,y,.18,0,Math.PI*2);
    c.fill();c.stroke();
    c.fillStyle=stone?color:'#efc588';c.fillRect(x-(stone?.28:.075),y-.08,stone?.56:.15,.16);
   }
  }
  c.restore();
 }
 c.restore();
 for(const {p,turn} of gaps){
  const q=screen(p);streetPaint(c,r.keep?'gatehouse':'portcullis',r.keep?v:stone?0:2,q.x,q.y,z,turn+(r.flip?180:0));
 }
 for(const site of fortSites(r,pts)){
  const q=screen(site.p);streetPaint(c,site.kind,site.variant,q.x,q.y,z,site.turn);
 }
}
