// art · festival
import {
  civicDefs,
} from "../catalog/civic.js";
import {
  heraldic,
} from "../catalog/fortifications.js";
import {
  lineDistance, lineEdges, lineLerp,
} from "../geometry/lines.js";
import {
  nwWorldToScreen,
} from "mappo:native";
import {
  royalCloth,
} from "../catalog/estates.js";
import {
  threadColors, tradeTint,
} from "../catalog/trade.js";

export const flagKind=k=>k==='royalflag'||k==='pennant';

export const festivalKind=k=>heraldic(k)||royalCloth(k)||tradeTint(k)||flagKind(k)||k==='bunting';

export function festivalColors(r){
 if(r.fabric)return r.fabric;
 if(heraldic(r.kind))return ['#982f31','#f5dfaf','#d9a641'];
 if(royalCloth(r.kind))return ['#8d2730'];
 if(tradeTint(r.kind))return threadColors(r.kind,r.variant);
 if(r.kind==='bunting')return [['#225068','#e9c282','#efe4cc'],['#ae3731','#ebba5d','#155d57'],['#97452e','#d88726','#657032']][r.variant];
 return [r.kind==='royalflag'?'#ae3731':'#155d57','#ebba5d'];
}

export function drawBanner(g,x,y,theta,z,r){
 const k=r.kind==='pennant'?1:0,scale=z/64,ink='#4c3320',cream='#fff2d7';
 const [cloth,gold]=festivalColors(r),style=civicDefs[r.kind][3][r.variant];
 const angle=-theta*Math.PI/180;
 g.save();g.translate(x,y);g.scale(scale,scale);g.lineJoin='round';g.lineCap='round';
 const shade='#39311e';
 function fill(color,edge=ink,w=1.6){if(color){g.fillStyle=color;g.fill()}if(edge){g.strokeStyle=edge;g.lineWidth=w;g.stroke()}}
 function poly(points,col,e,w){g.beginPath();for(const p of points)g.lineTo(...p);g.closePath();fill(col,e,w)}
 function line(x,y,a,b,col,w){g.beginPath();g.moveTo(x,y);g.lineTo(a,b);fill(null,col,w)}
 function disk(x,y,r,c,e,w){g.beginPath();g.arc(x,y,r,0,Math.PI*2);fill(c,e,w)}
 function flag(sh){
  const p=k===1;
  g.beginPath();g.moveTo(0,0);
  g.bezierCurveTo(29,-10,39,6,64,0);
  g.bezierCurveTo(92,-6,105,-21,134,p?-10:-14);
  if(p){g.lineTo(93,4);g.lineTo(127,18);g.bezierCurveTo(96,13,82,24,53,23);g.bezierCurveTo(33,22,21,9,0,0)}
  else{g.lineTo(106,10);g.lineTo(133,27);g.bezierCurveTo(93,22,91,45,54,41);g.bezierCurveTo(30,37,19,8,0,0)}
  g.closePath();if(sh){fill(shade,null);return}
  fill(cloth,ink,3.6);fill(null,gold,1.45);
  g.save();g.clip();
  poly([[16,-9],[50,-6],[64,49],[48,49]],'#fff2aa25',null);
  poly([[69,-6],[84,-5],[95,43],[83,46]],'#320e1e36',null);
  if(p){g.translate(56,12);g.scale(.61,.61);g.translate(-59,-19)}
  if(style==='Crown'){
   poly([[44,13],[54,18],[59,8],[66,18],[75,12],[71,26],[49,26]],gold,'#71321f',1);
   line(50,29,71,29,gold,2.5);
   for(const [a,b] of [[44,13],[59,8],[75,12]])disk(a,b,1.9,cream,null)
   }else if(style==='Diamond')poly([[59,6],[73,19],[59,32],[45,19]],gold,null);
  else if(style==='Star')poly(Array.from({length:10},(_,i)=>{
   const a=i*Math.PI/5-Math.PI/2,d=i%2?6:14;return [59+d*Math.cos(a),19+d*Math.sin(a)]
  }),gold,null);
  g.restore();
 }
 g.save();g.globalAlpha*=.22;line(0,0,24,31,shade,3);g.translate(24,31);g.rotate(angle);flag(true);g.restore();
 g.rotate(angle);flag(false);disk(0,0,5.6,'#96622d');disk(0,0,3.6,'#ebba5d',null);disk(-1,-1,1.7,cream,null);
 g.restore();
}

export function drawGarland(c,points,loop,view,scale,variant,fabric){
 const {camera,width,height}=view,z=camera.zoom*scale;
 const colors=festivalColors({kind:'bunting',variant,fabric});
 const chain=lineEdges(points,loop).map(p=>nwWorldToScreen(p,camera,width,height));
 const ink='#503225',shadow='#42341c';
 c.save();c.lineJoin='round';
 for(let j=1;j<chain.length;j++){
  const a=chain[j-1],b=chain[j],length=lineDistance(a,b);
  if(length<.1||Math.max(a.x,b.x)<-2*z||Math.max(a.y,b.y)<-2*z||Math.min(a.x,b.x)>width+2*z||Math.min(a.y,b.y)>height+2*z)continue;
  const count=Math.max(1,Math.round(length/(.74*z))),step=length/count;
  const sag=Math.min(.25*z,.056*length),q=t=>sag*4*t*(1-t);
  for(const dim of [true,false]){
   c.save();if(dim)c.globalAlpha*=.23;
   c.translate(a.x+(dim?.5*z:0),a.y+(dim?.64*z:0));c.rotate(Math.atan2(b.y-a.y,b.x-a.x));
   c.strokeStyle=dim?shadow:ink;c.lineWidth=Math.max(1,z*.046);c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(length/2,2*sag,length,0);c.stroke();
   c.lineWidth=Math.max(.7,z*.026);
   for(let i=0;i<count;i++){
    const t=(i+.5)/count,center=lineLerp(a,b,t);
    if(center.x<-2*z||center.y<-2*z||center.x>width+2*z||center.y>height+2*z)continue;
    const u=(i+.09)/count,v=(i+.91)/count;
    c.beginPath();c.moveTo(length*u,q(u));c.lineTo(length*v,q(v));c.lineTo(length*t,q(t)+Math.min(step,.72*z));c.closePath();
    c.fillStyle=dim?shadow:colors[i%3];c.fill();if(!dim)c.stroke();
   }
   c.restore();
  }
 }
 for(let j=0;j<points.length;j++){
  const p=chain[j];
  c.strokeStyle='#40331e47';c.lineWidth=.07*z;c.beginPath();c.moveTo(p.x,p.y);c.lineTo(p.x+.5*z,p.y+.64*z);c.stroke();
  c.beginPath();c.arc(p.x,p.y,.142*z,0,Math.PI*2);c.fillStyle='#ebba5d';c.fill();c.lineWidth=.043*z;c.strokeStyle=ink;c.stroke();
 }
 c.restore();
}
