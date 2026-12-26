// placement · legacy detail
import {
  lifeSizes,
} from "../catalog/sizes.js";
import {
  nwEstateArea,
} from "mappo:native";

export function fitLife(lot,home,label,roll,vacant){
 const trade=/merchant|farm|inn|smith|barn|stable|workshop|warehouse/i.test(label);
 const civic=/chapel|religious|vestry|meeting hall/i.test(label);
 if(roll('household')>(trade?.69:civic?.21:.42))return null;
 const area=nwEstateArea(lot.polygons),pick=roll('activity');
 const style=area>115&&pick<.14?'well':trade&&pick<.84?'cart':civic?'firewood':
  pick<.43?'firewood':pick<.85?'laundry':'cart';
 const [w,h]=lifeSizes[style],ring=lot.polygons[0].outer;
 // Overlapping clearance circles cover the full rectangle, including the corners.
 const count=Math.ceil(w/.46),radius=Math.hypot(w/count,h)/2+.035;
 const start=Math.floor(roll('supplyEdge')*ring.length);
 let best=null;
 const box=home.bounds;
 for(let k=0;k<ring.length;k++){
  const a=ring[(start+k)%ring.length],b=ring[(start+k+1)%ring.length];
  const dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy);
  if(len<w+.4)continue;
  const u=dx/len,v=dy/len;
  for(const depth of [radius+.38,radius+1.32,radius+2.54]){
   for(const t of [.5,.12,.88,.32,.68]){
    const d=w/2+.28+t*(len-w-.56);
    const center={x:a.x+u*d-v*depth,y:a.y+v*d+u*depth};
    const samples=[];
    for(let j=0;j<count;j++){
     const offset=w*((j+.5)/count-.5),p={x:center.x+offset*u,y:center.y+offset*v,radius};
     if(!vacant(p,radius))break;
     samples.push(p);
    }
    if(samples.length!==count)continue;
    const gap=Math.hypot(Math.max(0,box.left-center.x,center.x-box.right),Math.max(0,box.bottom-center.y,center.y-box.top));
    const score=Math.abs(gap-(style==='firewood'?.5:1.6))+depth*.16+k*.04;
    if(!best||score<best.score)best={style,parcelId:lot.id,center,size:w,angle:Math.atan2(v,u),samples,score};
   }
  }
 }
 return best;
}
