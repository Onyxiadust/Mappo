// placement · gardens
import {
  nwEstateArea,
} from "mappo:native";

export function fitParcelGarden(lot,seed,roll,vacant){
 const ring=lot.polygons[0].outer,n=ring.length,area=nwEstateArea(lot.polygons);
 if(area<25)return null;
 const edges=ring.map((a,i)=>{
  const b=ring[(i+1)%n],dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy);
  return {a,len,cos:dx/len,sin:dy/len,rank:len*(.5+roll('bed'+i))};
 }).filter(e=>e.len>=3.5).sort((a,b)=>b.rank-a.rank).slice(0,6);
 const choice=roll('kind'),kitchen=choice<(area>125?.54:.32);
 const kind=kitchen?'potager':choice<.76?'flowers':'hedge';
 const styles=kitchen?['potager',roll('border')<.5?'flowers':'hedge']:[kind];
 for(const style of styles){
  const square=style==='potager',hedge=style==='hedge';
  for(const size of square?[4.3,3.6,3]:[7.2,5.4,3.8]){
   if(square&&size*size>area*.18)continue;
   for(const {a,len,cos,sin} of edges){
    if(len<size+.65)continue;
    const point=(x,y)=>({x:a.x+x*cos-y*sin,y:a.y+x*sin+y*cos});
    for(const fraction of [.5,.08,.92,.28,.72]){
     const start=.32+fraction*(len-size-.64),samples=[],path=[];
     function check(p,radius){
      if(!vacant(p,radius))return false;
      samples.push({...p,radius});return true;
     }
     if(square){
      const center=point(start+size/2,size/2+.52);
      let good=true;
      for(const x of [-1,0,1])for(const y of [-1,0,1]){
       if(good)good=check(point(start+size/2+x*size/3,size/2+.52+y*size/3),size*.237);
      }
      if(good)return {style,parcelId:lot.id,seed,center,angle:Math.atan2(sin,cos),size,samples};
     }else{
      const radius=hedge?.48:.55;
      const phase=roll('wave')*6.28;
      const steps=Math.ceil(size/.28);
      // Round the ends into the yard on wider lots, then try a
      // shallower sweep before leaving a narrow boundary unplanted.
      for(const sweep of hedge?[.29,.065]:[.12]){
       samples.length=0;path.length=0;
       for(let k=0;k<=steps;k++){
        const t=k/steps,u=t*2-1;
        const x=hedge?size*(.5+.5*Math.sin(u*1.46)/Math.sin(1.46)):t*size;
        const y=hedge?.93+size*sweep*(1-Math.cos(u*1.46)):1.2+.30*Math.sin(phase+t*5.6)+size*sweep*u*u;
        const p=point(start+x,y);
        if(!check(p,radius))break;
        path.push(p);
       }
       if(path.length===steps+1)return {style,parcelId:lot.id,seed,center:path[Math.floor(steps/2)],size,samples,path};
      }
     }
    }
   }
  }
 }
 return null;
}
