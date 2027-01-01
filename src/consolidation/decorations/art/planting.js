// art · planting
import {
  gardenObject,
} from "./garden.js";
import {
  nwWorldToScreen,
} from "mappo:native";
import {
  walkLanterns,
} from "../geometry/lanterns.js";

export function farmRow(c,k,chain,{camera,width,height},scale,v){
 const z=camera.zoom*scale,screen=p=>nwWorldToScreen(p,camera,width,height);
 const visible=p=>p.x>=-3*z&&p.x<=width+3*z&&p.y>=-3*z&&p.y<=height+3*z;
 if(k==='orchardrow'){
  const closed=chain.length>2&&chain[0]===chain.at(-1);
  let n=0;
  walkLanterns(closed?chain.slice(0,-1):chain,closed,scale,(point,turn)=>{
   const q=screen(point);n++;
   if(visible(q))gardenObject(c,{r:{kind:['apple','pear','cherry'][v],variant:1,turn:turn+n*71,size:3.1}},q.x,q.y,z);
  },3.85);
  return;
 }
 c.save();c.lineJoin='round';c.lineCap='round';
 const pts=chain.map(screen);
 c.beginPath();for(const p of pts)c.lineTo(p.x,p.y);
 const ditch=k==='ditch';
 const layers=ditch?[[1.04,'#614938'],[.97,['#cabb9a','#967148','#b46f4a'][v]],[.68,'#4c5852'],[.61,'#4e9098'],[.46,'#73b6b8']]:[[.54,'#644e354d'],[.19,'#704728'],[.08,'#c28d4f']];
 for(const [w,col] of layers){c.strokeStyle=col;c.lineWidth=z*w;c.stroke()}
 if(z>2){
 const dot=(x,y,r,col)=>{c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()};
 for(let i=1;i<pts.length;i++){
  const a=pts[i-1],b=pts[i],dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy);
  const count=Math.max(1,Math.round(len/z/(ditch?.47:.38)));
  if(Math.max(a.x,b.x)<-z||Math.max(a.y,b.y)<-z||Math.min(a.x,b.x)>width+z||Math.min(a.y,b.y)>height+z)continue;
  for(let j=0;j<count;j++){
   const t=(j+.5)/count,x=a.x+t*dx,y=a.y+t*dy;if(!visible({x,y}))continue;
   c.save();c.translate(x,y);c.scale(z,z);c.rotate(Math.atan2(dy,dx));
   if(ditch){
    if(v!==1){c.fillStyle='#684831';for(const s of [-1,1])c.fillRect(0,s*.42-.08,.024,.16)}
    if(j%3===1){c.fillStyle='#ceeddb';c.fillRect(-.13,.08,.26,.03)}
   }else{
    for(const s of [-1,1]){
     dot(0,s*.13,.24,'#334326');dot(-.028,s*.14,.197,['#748736','#97a440','#596c31'][j%3]);dot(-.07,s*.18,.11,'#a3b54e');
    }
    if(j%2===0)for(const [u,t] of [[-.07,.25],[.07,.25],[0,.37]]){
     dot(u,t,.091,'#413323');dot(u,t,.07,['#794e89','#b9c955','#a74348'][v]);dot(u-.02,t-.02,.023,'#ffedbd');
    }
    if(j%5===0){dot(0,0,.1,'#5a3422');dot(0,0,.066,'#d7a062')}
   }
   c.restore();
  }
 }
 }
 c.restore();
}
