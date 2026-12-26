// art · objects
import {
  adjustableBed,
} from "../catalog/estates.js";
import {
  drawBanner, flagKind,
} from "./festival.js";
import {
  gardenObject, gardenSizes,
} from "./garden.js";
import {
  lifeSizes,
} from "../catalog/sizes.js";
import {
  streetPaint,
} from "./street.js";
import {
  streetSizes,
} from "../catalog/street.js";

export function drawLife(c,o,{camera,width,height}){
 const {kind,turn,scale}=o.r,[w,h]=lifeSizes[kind],z=camera.zoom*scale;
 const x=width/2+(o.x-camera.x)*camera.zoom,y=height/2-(o.y-camera.y)*camera.zoom;
 const margin=(adjustableBed(kind)?Math.max(o.r.size,o.r.depth):kind==='lantern'?2:w)*z;
 if(margin<3&&kind!=='lantern'||x<-margin||x>width+margin||y<-margin||y>height+margin)return;
 if(flagKind(kind))return drawBanner(c,x,y,turn,z,o.r);
 if(Object.hasOwn(streetSizes,kind))return streetPaint(c,kind,o.r.variant,x,y,z,turn,o.r);
 if(Object.hasOwn(gardenSizes,kind))return gardenObject(c,o,x,y,z);
 const ink='#4f3525',light='#e4be7c',dark='#815333',tau=Math.PI*2;
 const theta=-turn*Math.PI/180;
 c.save();c.translate(x,y);c.scale(z,z);c.lineJoin='round';c.lineCap='round';
 function finish(fill,edge=ink,weight=.023){
  if(fill){c.fillStyle=fill;c.fill();}
  if(edge){c.strokeStyle=edge;c.lineWidth=weight;c.stroke();}
 }
 function box(x,y,w,h,color,edge=ink,r=.018){
  c.beginPath();c.roundRect(x,y,w,h,r);finish(color,edge);
 }
 function disk(x,y,r,color,edge=ink,weight=.023){
  c.beginPath();c.arc(x,y,r,0,tau);finish(color,edge,weight);
 }
 function line(color,width,...pts){
  c.beginPath();for(let i=0;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1]);finish(null,color,width);
 }
 function plank(x,y,w,h,col){
  box(x,y,w,h,col);
  line(light,.014,x+.02,y+.024,x+w-.02,y+.024);
  line('#77462b99',.013,x+w*.23,y+h*.62,x+w*.83,y+h*.57);
 }
 function tub(x,y,r){
  disk(x,y,r,dark);disk(x,y,r*.84,'#b1804e');
  for(const t of [-.6,-.2,.2,.6]){
   const a=Math.sqrt(.65-t*t)*r;
   line('#795134',.014,x-a,y+t*r,x+a,y+t*r);
  }
  disk(x,y,r*.92,null,'#d5ac70',.023);
  disk(x,y,r*.72,null,'#ebc68d77',.016);
 }
 function crate(x,y){
  c.save();c.translate(x,y);c.rotate(.105);
  box(-.314,-.314,.628,.628,dark);
  for(let k=0;k<4;k++)plank(-.28,-.28+.14*k,.56,.14,k%2?'#b78250':'#c4945c');
  for(const i of [-1,1]){
   line(ink,.095,-.265,i*.265,.265,-i*.265);
   line('#d0a16a',.063,-.265,i*.265,.265,-i*.265);
  }
  for(const a of [-.265,.265])for(const b of [-.265,.265])disk(a,b,.017,ink,null);
  c.restore();
 }
 function paint(){
  if(kind==='firewood'){
   for(let i=0;i<3;i++)plank(-1.53,-.39+i*.255,2.17,.25,'#845432');
   for(let i=0;i<14;i++){
    const a=-1.55+i*.156,b=-.437+.049*Math.sin(i*17),l=.78+.054*Math.cos(i*7);
    box(a,b,.158,l,['#bb8449','#c89554','#ae7242','#d1a464'][i%4],ink,.041);
    line('#f3cd89',.019,a+.046,b+.043,a+.038,b+l*.68);
    line('#875532',.012,a+.104,b+.15,a+.088,b+l-.08);
    box(a+.009,b+l-.043,.138,.083,light,ink,.035);
   }
   disk(1.13,.06,.36,dark);disk(1.13,.06,.302,'#d5a46a');
   for(const r of [.12,.19,.25])disk(1.13,.06,r,null,'#a77544',.012);
   line(ink,.09,1.11,.07,1.53,-.38);line('#bd8449',.053,1.11,.07,1.53,-.38);
   c.beginPath();c.moveTo(.925,.015);c.lineTo(1.074,-.084);c.lineTo(1.246,.108);c.lineTo(1.152,.23);c.closePath();finish('#777a72');
   line('#e3dccc',.024,.945,.013,1.139,.197);
  }else if(kind==='laundry'){
   line('#574331',.025,-1.79,-.42,-.45,-.34,.94,-.42);
   for(const px of [-1.79,.94]){
    box(px-.066,-.51,.132,.9,'#92643c');box(px-.09,-.53,.18,.17,light);
   }
   for(let i=0;i<3;i++){
    const a=-1.56+i*.806,b=i===1?-.35:-.385,l=[.82,.95,.77][i];
    c.beginPath();c.moveTo(a,b);c.quadraticCurveTo(a+.33,b+.086,a+.655,b);
    c.lineTo(a+.712,b+l);c.quadraticCurveTo(a+.35,b+l-.092,a-.03,b+l);c.closePath();
    finish(['#e8daba','#7d9a9c','#b5684e'][i]);
    for(const t of [.085,.5]){
     line('#47362742',.032,a+t,b+.07,a+t+.02,b+l-.092);
     line('#ffefd090',.022,a+t+.03,b+.08,a+t+.07,b+l-.09);
     box(a+t-.02,b-.052,.055,.116,'#c6975f');
    }
    line('#ffeac483',.02,a+.03,b+l-.078,a+.315,b+l-.109,a+.659,b+l-.075);
   }
   tub(1.49,.08,.37);disk(1.49,.08,.269,'#775337');
   for(const [a,b] of [[1.31,.028],[1.395,-.098],[1.456,.056]])box(a,b,.205,.143,'#eee0bf','#a78f6f',.06);
  }else if(kind==='well'){
   for(const [a,b,r] of [[-1.41,.41,.13],[-1.14,.235,.15],[-.91,-.025,.14]])disk(a,b,r,'#c7b391','#776248');
   disk(.035,0,.78,'#635243');disk(.035,0,.545,'#263e3d');
   disk(.035,.059,.445,'#49625e',null);
   line('#8da49a',.023,-.17,.27,.065,.26,.137,.21);
   for(let i=0;i<14;i++){
    const t=tau*i/14,u=t+tau/14;
    c.beginPath();c.arc(.035,0,.765+.014*Math.sin(i*4),t,u);c.arc(.035,0,.544,u,t,true);c.closePath();
    finish(['#cbb997','#b39d7e','#d6c7a4','#c1aa89'][i%4],'#574633');
    c.beginPath();c.arc(.035,0,.727,t+.04,u-.04);finish(null,'#ebd9b4',.019);
   }
   plank(-.83,-.094,1.73,.188,'#ab7641');
   for(let i=-3;i<=3;i++)box(i*.059,-.138,.062,.276,'#d7ad68',ink,.029);
   tub(1.263,.2,.299);disk(1.263,.2,.216,'#594433');
   line('#b6ac95',.032,1.03,.16,1.22,-.009,1.478,.143);
  }else{
   c.save();c.translate(-.72,0);c.rotate(-.105);
   for(const j of [-1,1]){
    plank(-1.278,j*.336-.053,1.94,.106,'#b98851');
    box(-.46,j*.589-.075,.85,.15,'#735035',ink,.065);
    line('#cbaa74',.018,-.39,j*.589,.33,j*.589);
   }
   box(-.68,-.534,1.46,1.068,'#855635');
   for(let i=0;i<6;i++)plank(-.598,-.45+i*.15,1.296,.15,i%2?'#bd8e57':'#ac7845');
   for(const j of [-1,1])plank(-.713,j*.492-.06,1.54,.12,'#d1a463');
   c.restore();crate(.574,-.348);crate(.865,.339);tub(1.638,-.22,.373);
  }
 }
 if(z<5){
  c.rotate(theta);box(-w*.45,-h*.32,w*.9,h*.64,kind==='well'?'#99866c':'#a27a4d','#755335');c.restore();return;
 }
 const key=kind;
 if(!lifeTiles.has(key)){
  const tile=typeof OffscreenCanvas==='function'?new OffscreenCanvas(1,1):document.createElement('canvas');
  tile.width=Math.ceil((w+.16)*128);tile.height=Math.ceil((h+.16)*128);
  const main=c;c=tile.getContext('2d');c.translate(tile.width/2,tile.height/2);c.scale(128,128);
  c.lineJoin='round';c.lineCap='round';paint();
  const mask=typeof OffscreenCanvas==='function'?new OffscreenCanvas(tile.width,tile.height):document.createElement('canvas');
  mask.width=tile.width;mask.height=tile.height;c=mask.getContext('2d');c.drawImage(tile,0,0);
  c.globalCompositeOperation='source-in';c.fillStyle='#48301d';c.fillRect(0,0,tile.width,tile.height);
  c=main;lifeTiles.set(key,{tile,mask});
 }
 const {tile,mask}=lifeTiles.get(key),a=tile.width/128,b=tile.height/128;
 c.save();c.translate(.115,.148);c.rotate(theta);c.globalAlpha*=.24;c.drawImage(mask,-a/2,-b/2,a,b);c.restore();
 c.rotate(theta);c.drawImage(tile,-a/2,-b/2,a,b);c.restore();
}

export const lifeTiles=new Map();
