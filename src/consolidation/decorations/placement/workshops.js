// placement · workshops
import {
  decorStyles,
} from "../catalog/choices.js";
import {
  lifeSizes,
} from "../catalog/sizes.js";
import {
  placementTags,
} from "../catalog/tags.js";
import {
  placementWeight,
} from "./context.js";
import {
  styledDecoration,
} from "../model/styles.js";

export const craftPlans=new Map([
 ['smith',[
  ['hearthforge',0,0],['anvil',2.22,0],['bellows',-2.02,0],['quench',0,2.07],
  ['hammer',2.28,1.24,.14],['tongs',2.22,-1.25,-.18],['oreheap',-2.14,1.87],['ingots',-1.97,-1.43]
 ]],
 ['timber',[['sawbench',0,0],['logstack',0,2.18],['lumber',0,-2.08]]],
 ['masonry',[['cutstone',0,0],['grindstone',2.24,0]]],
 ['textile',[['loom',0,0],['dyevat',2.39,0],['clothrack',0,2.73],['yarn',-2.23,0]]],
 ['pottery',[['kiln',0,0],['potwheel',2.6,0],['potshelf',0,2.52]]]
]);

export function fitCraft(profile,edges,anchor,roll,rate,vacant,rows,occupy){
 const plan=craftPlans.get(profile.purpose);
 const count=Math.max(1,Math.ceil(rate*plan.length));
 const palette=Math.floor(roll('work-colors')*3);
 const variants=plan.map(([k])=>['loom','dyevat','clothrack','yarn'].includes(k)?palette:Math.floor(roll('work-'+k)*decorStyles[k].length));
 const scale=.84;
 let best;
 // Each disc encloses one slice of the rotated rectangle including corners.
 function samples(k,x,y,t){
  const [w,h]=lifeSizes[k].map(d=>d*scale),n=Math.ceil(w/.55);
  const radius=Math.hypot(w/n,h)/2+.045,points=[];
  for(let i=0;i<n;i++){
   const dx=w*((i+.5)/n-.5);
   const p={x:x+dx*Math.cos(t),y:y+dx*Math.sin(t),radius};
   if(!vacant(p,radius))return null;
   points.push(p);
  }
  return points;
 }
 // Test oriented rectangles within a cluster. Disc bounds are only used
 // against the surroundings, where access and terrain need extra clearance.
 function separate(g,h){
  for(const a of [g.turn,h.turn])for(const t of [a,a+Math.PI/2]){
   const size=o=>{const [w,d]=lifeSizes[o.kind];return scale*.5*(w*Math.abs(Math.cos(t-o.turn))+d*Math.abs(Math.sin(t-o.turn)))};
   if(Math.abs((g.x-h.x)*Math.cos(t)+(g.y-h.y)*Math.sin(t))>size(g)+size(h)+.13)return true;
  }
  return false;
 }
 for(const {a,u,v,len,i} of edges){
  if(len<1.4)continue;
  const bias=roll('work-edge-'+i);
  for(const depth of [1.42,2.65,3.94,1.12])for(const f of [.5,.28,.72,.15,.85]){
   const cx=a.x+u*f*len-v*depth,cy=a.y+v*f*len+u*depth;
   for(const angle of [0,Math.PI,Math.PI/2,-Math.PI/2]){
    const turn=Math.atan2(v,u)+angle,cos=Math.cos(turn),sin=Math.sin(turn);
    const used=[],group=[];
    let score=bias-.09*depth;
    for(let j=0;j<plan.length&&group.length<count;j++){
     const [k,dx,dy,tilt=0]=plan[j],rule=placementTags[k];
     if(rule.mode!=='workshop'||!placementWeight(rule,profile,group))continue;
     if(rule.near.length&&!group.some(o=>rule.near.includes(o.kind)))continue;
     const offsets=[[dx,dy]];
     if(j&&k!=='anvil'&&k!=='hammer'&&k!=='tongs')offsets.push([-dx,-dy],[dy,-dx],[-dy,dx]);
     let found=false;
     for(const [x0,y0] of offsets){
      const x=cx+scale*(x0*cos-y0*sin),y=cy+scale*(x0*sin+y0*cos);
      const candidate={kind:k,x,y,turn:turn+tilt,variant:variants[j]};
      if(group.some(o=>!separate(candidate,o)))continue;
      const pts=samples(k,x,y,turn+tilt);
      if(!pts)continue;
      used.push(...pts);group.push(candidate);
      score+=10+1/(1+j)+(x0===dx&&y0===dy?.18:0);
      found=true;break;
     }
     if(!found&&!j)break;
    }
    if(group.length&&(!best||score>best.score))best={group,used,score};
   }
  }
 }
 if(!best)return;
 for(const {kind,x,y,turn,variant} of best.group){
  const r=styledDecoration(kind,x-anchor.x||0,y-anchor.y||0,Math.atan2(Math.sin(turn),Math.cos(turn))*180/Math.PI||0,variant);
  r.scale=scale;rows.push(r);
 }
 // At high density, keep the existing work cart if the yard has space.
 if(rate>.8&&roll('supply-cart')<.58&&placementWeight(placementTags.cart,profile,best.group)){
  cart:for(const {a,u,v,len} of edges){
   if(len<4.2)continue;
   for(const f of [.5,.32,.68]){
    const x=a.x+u*len*f-v*1.35,y=a.y+v*len*f+u*1.35,turn=Math.atan2(v,u);
    const cart={kind:'cart',x,y,turn};
    if(best.group.some(o=>!separate(cart,o)))continue;
    const points=samples('cart',x,y,turn);
    if(!points)continue;
    const r=styledDecoration('cart',x-anchor.x||0,y-anchor.y||0,turn*180/Math.PI||0,0);
    r.scale=scale;rows.push(r);best.used.push(...points);
    break cart;
   }
  }
 }
 best.used.forEach(occupy);
}
