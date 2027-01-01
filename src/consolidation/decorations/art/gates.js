// art · gates
import {
  lineDistance,
} from "../geometry/lines.js";
import {
  nwWorldToScreen,
} from "mappo:native";

export function paintGate(ctx,span,view,stone){
 const {camera,width,height}=view;
 const [a,b]=[span.a,span.b].map(p=>nwWorldToScreen(p,camera,width,height));
 const len=lineDistance(a,b);
 if(len<1)return;
 ctx.save();ctx.translate(a.x,a.y);ctx.rotate(Math.atan2(b.y-a.y,b.x-a.x));ctx.scale(len,len);
 const rect=(x,y,w,h,color)=>{ctx.fillStyle=color;ctx.fillRect(x,y,w,h)};
 const dark='#472e21';
 rect(.04,-.04,1,.21,'rgba(55,36,20,.3)');
 for(let i=0;i<2;i++){
  ctx.save();if(i){ctx.translate(1,0);ctx.scale(-1,1)}
  rect(.05,-.10,.442,.20,dark);
  for(let k=0;k<6;k++)rect(.063+k*.07,-.083,.064,.166,k%2?'#b47642':'#ce9357');
  ctx.strokeStyle=dark;ctx.lineWidth=.027;ctx.beginPath();ctx.moveTo(.08,.075);ctx.lineTo(.47,-.075);ctx.stroke();
  rect(.055,-.099,.43,.024,'#f4cf8e');rect(.42,-.04,.06,.08,'#503c2b');
  rect(-.10,-.135,.20,.27,dark);rect(-.08,-.115,.16,.195,stone?'#b6a183':'#976234');
  rect(-.066,-.10,.132,.131,stone?'#dfcfb4':'#dcaf70');
  rect(-.066,-.10,.132,.022,'#ffedbc');ctx.restore();
 }
 ctx.restore();
}
