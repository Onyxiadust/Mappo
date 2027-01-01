// placement · public areas
import {
  lineDistance, lineLerp, makeLine,
} from "../geometry/lines.js";
import {
  nwDiversityWord, nwEstateBounds, nwEstateNear,
} from "mappo:native";
import {
  placementTags,
} from "../catalog/tags.js";
import {
  styledDecoration,
} from "../model/styles.js";

export function placePublicAreas({clear, limit, m, nearLanding, occupy, plan, put, rate, rows, safe}){
  for(const e of plan.areas){
   const seed=Number(e.id.split(':').at(-1))>>>0;
   const roll=i=>nwDiversityWord(seed,'parcels','wild',String(i))/4294967296;
   if(e.kind==='settlement'){
    // Find a road-facing public space inside the town, outside private lots.
    const land=e.polygons,box=nwEstateBounds(land[0].outer,m);
    let found=false;
    if(roll('square')>rate*1.6)continue;
    const roads=plan.roads.filter(o=>o.points?.length>1&&nwEstateNear(box,nwEstateBounds(o.points,m),12));
    roads.sort((a,b)=>(b.width??0)-(a.width??0));
    for(const road of roads){
     if(found)break;
     for(let i=1;i<road.points.length&&!found;i++){
      const p=road.points[i-1],q=road.points[i],a=Math.atan2(q.y-p.y,q.x-p.x);
      if(lineDistance(p,q)<10)continue;
      for(const side of [1,-1]){
       const theta=a+(side<0?Math.PI:0),u=Math.cos(theta),v=Math.sin(theta);
       const center=lineLerp(p,q,.5),d=(road.width??1)/2+7.8;
       const at=(x,y)=>({x:center.x+u*x-v*(d+y),y:center.y+v*x+u*(d+y)});
       if(!clear(at(0,0),land[0].outer,7.1,true,true)||land[0].holes.some(h=>!clear(at(0,0),h,7.1,true))||!safe(at(0,0),7.1))continue;
       const facing=t=>Math.atan2(Math.sin(t),Math.cos(t));
       // Keep a clear approach from the road down the center of the square.
       const theme=seed%3;
       const place=(key,x,y,variant=0,scale=1,turn=0)=>{
        const rule=placementTags[key];
        if(rule.mode==='manual'||!rule.tags.some(t=>['public','commercial','civic','market'].includes(t)))return false;
        return put(key,at(x,y),facing(theta+turn),variant,scale);
       };
       const focus=theme===2?['inlay','eagle','obelisk'][Math.floor(seed/3)%3]:['fountain','townwell'][theme];
       if(!place(focus,0,0,theme===2?Math.floor(roll('alloy')*3):theme,.91))continue;
       let cartPlaced=false;
       if(theme===0){
        const marketStyle=Math.floor(roll('wares')*3);
        const left=place('stall',-2.53,4.12,marketStyle,.88);
        const right=place('stall',2.53,4.12,(marketStyle+1)%3,.88);
        if((left||right)&&rate>.43){
         cartPlaced=place('merchant',3.95,-2.1,marketStyle%2,.84,Math.PI/2);
         // Reserve the entire string, including the pennant tips and posts.
         if(rate>.55&&rows.length<limit&&placementTags.bunting.mode==='square'){
          const center=at(0,7.56),samples=[];
          for(let i=-6;i<=6;i++)samples.push({...at(i*.55,7.56),radius:1.07});
          if(samples.every(p=>safe(p,p.radius)&&clear(p,land[0].outer,p.radius,true,true)&&land[0].holes.every(h=>clear(p,h,p.radius,true)))){
           const flags=styledDecoration('bunting',center.x,center.y,facing(theta)*180/Math.PI,marketStyle);
           flags.size=6.6;flags.points=[{x:-3.3,y:0},{x:3.3,y:0}];
           rows.push(flags);samples.forEach(occupy);
          }
         }
        }

        if(rate>.5){place('crate',5.06,2.35,1);place('cask',-5.04,2.35)}
       }else if(theme===1){
        place('trough',-3.85,1.7,0,1,Math.PI/2);
        place('hitch',-3.85,-1.85,0,1,Math.PI/2);
        place('notice',.5,4.35);
        if(rate>.4)place('bench',3.95,0,0,1,-Math.PI/2);
       }else{
        place('bench',0,4.1,1);
        for(const x of [-3,3])place('urn',x,4.1);
        if(rate>.4)place('notice',4,0,0,1,-Math.PI/2);
       }
       if(rate>.45&&theme!==1)for(const x of [-3.65,3.65])if(theme!==0||x<0||!cartPlaced)place('bench',x,-2.35,theme?1:0,1,Math.PI);
       if(rate>.35)for(const x of [-5,5])place('lantern',x,-5.3,seed%4,.87,-Math.PI/2);
       if(rate>.55)for(const x of [-2.15,2.15])place('bollard',x,-5.95,seed%3);
       found=true;break;
      }
     }
    }
   }
   // Bank lines bypass the single-object placer. Share the same live
   // capacity bound with it, including rows authored by the user.
   if(e.kind!=='waterBody')continue;
   for(const poly of e.polygons){
    const ring=poly.outer;
    let distance=0,next=3+roll('first')*8;
    for(let j=0;j<ring.length;j++){
     const p=ring[j],q=ring[(j+1)%ring.length],len=lineDistance(p,q);
     if(!len)continue;
     const a=Math.atan2(q.y-p.y,q.x-p.x),u=Math.cos(a),v=Math.sin(a);
     for(;next<distance+len;next+=13+roll(next)*13){
      if(rows.length>=limit)break;
      if(roll('density'+next)>rate)continue;
      const mid=lineLerp(p,q,(next-distance)/len),style=roll('style'+next);
      for(const sign of [-1,1]){
       const at=(x,y)=>({x:mid.x+u*x-sign*v*y,y:mid.y+v*x+sign*u*y});
       const kind=style<.32?'shorestones':style<.68?'cattails':'rushes';
       const points=[at(-1.95,1.18),at(0,1.34),at(1.95,1.15)];
       const samples=Array.from({length:11},(_,i)=>lineLerp(points[i<5?0:1],points[i<5?1:2],i<5?i/5:(i-5)/5));
       if(!samples.every(p=>safe(p,.8)))continue;
       const row=makeLine(kind,points,false,{x:0,y:0},{variant:style<.18?0:1});
       if(!row)continue;
       rows.push(row);for(const p of samples)occupy({...p,radius:.8});
       const variant=roll('bank'+next);
       if(variant<.16&&style<.68&&nearLanding(mid))put('fishnet',at(1.6,4.9),a,seed%3);
       else put(variant<.3?'flotsam':variant<.7?'outcrop':'windfall',at(1.6,4.9),a,variant<.3?1:0,.92);
       if(variant>.25)put('fern',at(-1.5,3.55),a,1);
       if(rate>.52&&style<.75)put(variant<.5?'mushrooms':'scree',at(-3.5,5.8),a,1,.9);
       break;
      }
     }
     distance+=len;
    }
   }
  }
}
