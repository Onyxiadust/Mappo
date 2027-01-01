// art · street
import {paintDailyDecoration} from "../../decorations/art/daily.js";
import {
  civicDefs,
} from "../../decorations/catalog/civic.js";
import {
  dailyDefs, roadsideDefs,
} from "../catalog/roadside.js";
import {
  farmDefs,
} from "../../decorations/catalog/farms.js";
import {
  fortDefs,
} from "../../decorations/catalog/fortifications.js";
import {
  paintAlpineStone,
} from "../highlands/stone.js";
import {
  paintCivicDecoration,
} from "../../decorations/art/civic.js";
import {
  paintFarmDecoration,
} from "../../decorations/art/farm.js";
import {
  paintFortDecoration,
} from "../../decorations/art/fort.js";
import {
  paintLamp,
} from "../../decorations/art/lamps.js";
import {
  paintRoadsideDecoration,
} from "./roadside.js";
import {
  paintRoyalDecoration,
} from "./royal.js";
import {
  paintTradeDecoration,
} from "../../decorations/art/trade.js";
import {
  paintWildDecoration,
} from "./wild.js";
import {
  royalDefs,
} from "../catalog/estates.js";
import {
  streetSizes,
} from "../../decorations/catalog/street.js";
import {
  tradeDefs,
} from "../../decorations/catalog/trade.js";
import {
  wildDefs,
} from "../catalog/highlands.js";

export function streetPaint(c,k,v,x,y,z,turn,record){
 if(k==='lantern')return paintLamp(c,v,x,y,z,turn);
 const [w,h]=streetSizes[k],tau=Math.PI*2,angle=-turn*Math.PI/180;
 const ink='#493122',dark='#754325',wood='#b47842',gold='#ebbb74',iron='#322e2a',stone='#c6b79a',cream='#ffe9bf';
 c.save();c.translate(x,y);c.scale(z,z);c.lineJoin='round';c.lineCap='round';
 // Local axes follow the footprint. Vertical offsets and the sun use map axes.
 function plane(lift,draw,shade=0){
  c.save();c.translate(shade,shade-lift);c.rotate(angle);draw();c.restore();
 }
 function finish(color,edge=ink,weight=.03){
  if(color){c.fillStyle=color;c.fill()}
  if(edge){c.strokeStyle=edge;c.lineWidth=weight;c.stroke()}
 }
 function box(x,y,w,h,col,edge=ink,r=.018){
  c.beginPath();c.roundRect(x,y,w,h,r);finish(col,edge);
 }
 function circle(x,y,r,col,edge=ink,weight=.025){
  c.beginPath();c.arc(x,y,r,0,tau);finish(col,edge,weight);
 }
 function path(points,col,edge=ink,weight=.024){
  c.beginPath();for(const [x,y] of points)c.lineTo(x,y);
  if(col)c.closePath();finish(col,edge,weight);
 }
 function line(x,y,u,b,col,width){path([[x,y],[u,b]],null,col,width)}
 function post(x,y,r){
  box(x-r,y-r,2*r,2*r,wood);box(x-r*.76,y-r*.76,1.52*r,1.52*r,gold,null);
  circle(x,y,.023,iron,null);
 }
  if(k==='bedrock'||k==='rockfall'){
   plane(0,()=>paintAlpineStone(c,k,v,angle,z,(record?.density??55)/100,path,circle));
   c.restore();return;
  }
  if(Object.hasOwn(roadsideDefs,k))return paintRoadsideDecoration(angle, box, c, circle, finish, ink, k, line, path, plane, record, tau, v, z);
 if(Object.hasOwn(wildDefs,k))return paintWildDecoration(angle, box, c, circle, dark, finish, gold, h, ink, k, line, path, plane, record, tau, v, w, wood, z);
 if(Object.hasOwn(fortDefs,k))return paintFortDecoration(angle, box, c, circle, cream, dark, finish, gold, h, ink, iron, k, line, path, plane, post, record, stone, tau, v, w, wood);
 if(Object.hasOwn(royalDefs,k))return paintRoyalDecoration(angle, box, c, circle, dark, finish, gold, h, ink, iron, k, line, path, plane, record, stone, tau, v, w, wood, z);
 if(Object.hasOwn(tradeDefs,k))return paintTradeDecoration(box, c, circle, cream, dark, finish, gold, h, ink, iron, k, line, path, plane, record, stone, tau, v, w, wood);
 if(Object.hasOwn(farmDefs,k))return paintFarmDecoration(box, c, circle, cream, dark, finish, gold, h, ink, iron, k, line, path, plane, post, record, tau, v, w, wood, z);
 if(Object.hasOwn(civicDefs,k))return paintCivicDecoration(box, c, circle, cream, dark, finish, gold, ink, iron, k, line, path, plane, post, stone, tau, v, w, wood);
 if(k!=='trough'&&Object.hasOwn(dailyDefs,k))return paintDailyDecoration(box, c, circle, cream, dark, finish, gold, h, ink, iron, k, line, path, plane, post, stone, tau, v, w, wood);
 const round=['fountain','lantern','urn'].includes(k),shadow='#37241340';
 plane(0,()=>{
  if(k==='signpost'){
   for(const side of [-1,1]){
    c.save();c.scale(side,side);
    path([[-.24,-.255],[.56,-.255],[.81,-.135],[.56,-.014],[-.24,-.014]],shadow,null);
    c.restore();
   }
  }else if(round)circle(0,0,w*.47,shadow,null);
  else box(-w*.49,-h*.47,w*.98,h*.94,shadow,null,.055);
 },({stall:.34,notice:.26,hitch:.17,signpost:.29,lantern:.29})[k]??.14);
 if(k==='signpost'){
  line(0,0,.29,.29,shadow,.11);
  circle(0,.14,.14,iron);line(0,.14,0,-.17,iron,.12);line(-.025,.13,-.025,-.16,'#b19b76',.027);
 }
 if(k==='signpost'){
  plane(.09,()=>{
   for(const s of [-1,1]){
    c.save();c.scale(s,s);
    path([[-.24,-.255],[.56,-.255],[.81,-.135],[.56,-.014],[-.24,-.014]],wood);
    line(-.19,-.212,.55,-.212,gold,.034);line(.17,-.103,.49,-.103,dark,.02);c.restore();
   }
   post(0,0,.1);
  });
 }else if(k==='bench'){
  plane(0,()=>{
   for(const s of [-.82,.82])box(s-.099,-.33,.198,.66,v? '#99866a':iron);
   if(v){
    box(-1.05,-.27,2.1,.58,'#a89272');box(-1.05,-.32,2.1,.54,stone);
    box(-1,-.28,2,.45,'#e7d8b9',null);
    for(let i=0;i<14;i++)circle(.91*Math.sin(i*14),.14*Math.cos(i*19),.015,'#bfac91',null);
   }else{
    for(let j=0;j<4;j++){
     const y=-.28+j*.145;
     box(-1.03,y,2.06,.14,j%2?wood:'#cb9051');
     line(-.99,y+.027,.99,y+.027,gold,.018);
     for(const s of [-.83,.83])circle(s,y+.07,.024,iron,null);
    }
    for(const s of [-.9,.9])box(s-.038,-.31,.076,.6,'#4a4036',iron);
    box(-1.05,-.33,2.1,.094,dark);
   }
  });
 }else if(k==='trough'||k==='fountain'){
  if(k==='trough')plane(0,()=>{
   if(v===1){
    // Timber trough. Keep the same footprint as existing stone troughs.
    box(-1.19,-.46,2.38,.95,'#825532');
    box(-1.13,-.423,2.26,.831,'#634226');
    box(-1.044,-.344,2.088,.666,'#396768');
    box(-.995,-.257,1.983,.56,'#5e9991',null,.022);
    for(const side of [-1,1]){
     const y=side===1?.323:-.469;
     box(-1.169,y,2.338,.138,'#bc894c',ink,.012);
     line(-1.122,y+.028,1.118,y+.028,'#eac079',.026);
     box(side*1.122-.078,-.44,.156,.88,'#a36d37',ink,.013);
     line(side*1.122-.049,-.42,side*1.122-.049,.39,'#dcb474',.027);
     if(z>11)for(const x of [-1.077,1.077]){
      box(x-.089,y-.014,.178,.17,'#ad9b81','#593c2a',.016);
      circle(x,y+.068,.038,'#625441',null);circle(x-.012,y+.055,.018,'#f7e1b2',null);
     }
    }
    for(const [x,y,w] of [[-.896,.078,.57],[-.24,-.062,.8],[.509,.147,.324]]){
     c.beginPath();c.moveTo(x,y);c.bezierCurveTo(x+w*.33,y-.115,x+w*.6,y+.077,x+w,y-.049);
     c.bezierCurveTo(x+w*.6,y+.14,x+w*.28,y-.052,x,y);finish('#c2ece0',null);
    }
    return;
   }

   box(-1.2,-.48,2.4,.96,stone);box(-1.04,-.335,2.08,.67,'#568789');
   box(-.98,-.27,1.99,.57,'#79aca9',null);
   for(const s of [-1,1])for(let i=-1;i<2;i++)line(i*.6,s*.35,i*.6,s*.47,'#826f59',.025);
   for(let i=0;i<4;i++)line(-.89+i*.47,Math.sin(i*5)*.13,-.59+i*.47,Math.sin(i*5)*.13,'#b6ded0',.028);
  });
  else{
   circle(0,0,1.88,'#776751');
   for(let i=0;i<20;i++){
    const a=angle+tau*i/20,b=a+tau/20;
    c.beginPath();c.arc(0,0,1.84,a,b);c.arc(0,0,1.47,b,a,true);c.closePath();
    finish(['#cbb997','#ddcba9','#d0c0a1'][i%3]);
    c.beginPath();c.arc(0,0,1.795,a+.023,b-.023);finish(null,cream,.033);
   }
   circle(0,0,1.465,'#406c72');circle(.045,.045,1.39,'#599397',null);
   circle(.06,.07,1.28,'#6da6a4',null);
   for(let i=0;i<3;i++)for(let j=0;j<3;j++){
    const a=i*.6+j*tau/3;c.beginPath();c.arc(0,0,.65+i*.265,a,a+1.74);finish(null,'#bfe0ce',.034);
   }
   circle(.135,.15,.55,shadow,null);circle(0,0,.49,'#967e5e');circle(0,-.06,.45,stone);
   circle(0,-.085,.31,'#ad9776');circle(0,-.16,.248,cream);circle(0,-.18,.12,'#60969b');
  }
 }else if(k==='urn'){
  circle(0,0,.445,'#aa603d');circle(0,0,.39,'#de9460');
  circle(0,0,.342,'#485828');
  plane(0,()=>{for(let i=0;i<17;i++){
   const a=i*2.4,r=.074*Math.sqrt(i),u=r*Math.cos(a),b=r*Math.sin(a);
   circle(u,b,.093,i%2?'#738439':'#90a445','#324121',.013);
   if(i%3!==2){circle(u,b,.064,i%2?'#ed8d75':'#fff4c3','#783e27',.012);circle(u,b,.022,'#edb534',null)}
  }});
 }else if(k==='stall'){
  plane(0,()=>{
   box(-1.55,-.92,3.1,2.04,dark);
   for(let i=0;i<3;i++){
    const a=-1.47+i*.99;
    box(a,.43,.95,.74,wood);box(a+.06,.51,.83,.59,'#694026');
    if(v===0)for(let j=0;j<12;j++){
     const x=a+.17+j%4*.197,y=.61+Math.floor(j/4)*.188;
     circle(x,y,.096,['#90a743','#b94a2e','#dea538'][i],ink,.016);circle(x-.024,y-.031,.027,cream,null);
    }
    else if(v===1)for(let j=0;j<4;j++){
     const x=a+.09+j*.20;box(x,.52,.19,.545,['#788e92','#ba825a','#875e73','#65768c'][(i+j)%4]);
     line(x+.024,.95,x+.162,.95,cream,.029);
    }
    else for(let j=0;j<3;j++){
     const x=a+.21+j*.257;box(x,.54,.23,.53,'#e6a955',ink,.11);
     for(let t=0;t<3;t++)line(x+.058,.67+t*.12,x+.17,.616+t*.12,'#a0542c',.022);
    }
   }
   const color=['#ba5740','#57758a','#d39334'][v];
   box(-1.58,-1.15,3.16,1.68,cream);
   for(let i=0;i<9;i++){
    const x=-1.575+i*.35;
    box(x,-1.14,.35,1.66,i%2?cream:color,null,0);
    box(x,.35,.35,.21,i%2?'#d7bb92':color,ink,.068);
   }
   box(-1.57,-.35,3.14,.72,'#6a3a252b',null);
   line(-1.56,-.36,1.56,-.36,'#ffefcbad',.047);
   for(const a of [-1.53,1.53])for(const b of [-1.1,.42])post(a,b,.078);
  });
 }else if(k==='notice'||k==='hitch'){
  plane(0,()=>{
   if(k==='hitch'){
    box(-1.19,-.135,2.38,.19,wood);line(-1.18,-.10,1.18,-.10,gold,.027);
    for(const s of [-1,1]){
     post(s*1.13,0,.13);circle(s*.56,.11,.103,null,iron,.045);circle(s*.56,.01,.05,'#897d69');
    }
   }else{
    box(-.86,-.33,1.72,.71,dark);
    for(let i=0;i<3;i++){
     const x=-.684+i*.47,y=-.17+(i%2)*.07;
     box(x,y,.38,.405,cream);circle(x+.19,y+.047,.024,iron,null);
     for(let j=0;j<3;j++)line(x+.059,y+.13+j*.073,x+.29-j*.037,y+.13+j*.073,'#a28b65',.018);
    }
    for(const s of [-1,1])post(s*.815,.22,.105);
    for(let i=0;i<9;i++)box(-.923+i*.205,-.414,.205,.245,i%2?'#77513d':'#91634a');
   }
  });
 }
 c.restore();
}
