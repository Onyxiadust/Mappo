// placement · estate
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

export const estateRole=role=>role==='manor'||role==='palace';

export const groundSpacing=k=>k==='ridgecamp'?4.65:k==='bullseye'?2.74:k==='colonnade'?1.82:1.68;

export function fitEstate(profile,name,edges,anchor,roll,rate,vacant,rows,occupy){
 const court=profile.purpose==='palace';
 const style=Math.floor(roll('estate-stone')*3),trim=style%2;
 const layouts=[],full=rate>.54,medium=rate>.28;
 const pair=(k,x,y,v=style)=>[[-x,y,k,v],[x,y,k,v]];
 const plants=(x,y)=>pair('cypress',x,y);
 const axis=Math.PI/2;
 const choice=roll('estate-layout');
 if(court){
  const seat=[[0,0,'dais',style],[0,.12,'throne',trim]];
  const carpet=[0,-4.34,'runner',trim];
  const columns=[[-3.22,-3.5,'colonnade',style,4,axis],[3.22,-3.5,'colonnade',style,4,axis]];
  const fire=pair('brazier',1.96,-2.66,trim);
  const courtSeat=/palace|throne/i.test(name)||choice<.45;
  if(courtSeat){
   if(full)layouts.push([...seat,carpet,...columns,...fire],[...seat,carpet,...fire]);
   if(medium)layouts.push([...seat,[0,-2.54,'royalsteps',style],...pair('brazier',3.07,0,trim)]);
   layouts.push([...seat,...pair('brazier',3.07,0,trim)],seat);
  }else{
   const arch=[0,0,'archway',style],steps=[0,-1.34,'royalsteps',style];
   const lions=pair('lionstone',3.74,-1.31,style).map(([x,y,k,v])=>[x,y,k,v,1,x<0?0:Math.PI]);
   const flags=pair('royalflag',3.54,.66,style);
   if(full)layouts.push([arch,steps,...lions,...flags]);
   if(medium)layouts.push([arch,steps,...lions],[arch,...flags]);
   layouts.push([arch,steps],[arch]);
  }
 }else{
  const theme=/koi|pond/i.test(name)?'pond':/reflect/i.test(name)?'pool':
   /knot/i.test(name)?'knot':/formal garden/i.test(name)?'beds':/fountain/i.test(name)?'basin':
   ['pond','pool','knot','beds','basin'][Math.floor(choice*5)];
  if(theme==='pond'){
   // Use the bare-water pond styles so the companions stay individually editable.
   const pond=[[0,0,'lilypond',trim],[-.69,.22,'pads',style],[.51,-.32,'koi',style,1,.4]];
   if(full)pond.push([.94,.43,'koi',(style+1)%3,1,-2.6]);
   if(medium)layouts.push([...pond,...plants(3.85,0)]);
   layouts.push(pond);
  }
  if(theme==='pool'){
   const pool=[0,0,'mirrorpool',style];
   if(full)layouts.push([pool,...plants(3,2.28),...plants(3,-2.28)]);
   layouts.push([pool],[[0,0,'mirrorpool',style,1,axis]]);
  }
  if(theme==='beds'){
   if(full)layouts.push(pair('parterre',2.98,0));
   layouts.push([[0,0,'parterre',style]]);
  }
  if(theme==='knot'){
   if(medium)layouts.push([[0,0,'sundial',style],...pair('knothedge',3.15,0)]);
   layouts.push([[0,0,'knothedge',style]]);
  }
 }
 const basin=[0,0,'royalbasin',style];
 if(medium)layouts.push([basin,...plants(3.26,0)]);
 layouts.push([basin]);
 if(medium)layouts.push([[0,0,'sundial',style],...plants(2.4,0)]);
 layouts.push([[0,0,'sundial',style]]);
 return fitGroundLayouts(layouts,'estate',profile,edges,anchor,roll,vacant,rows,occupy);
}

export function fitGroundLayouts(layouts,mode,profile,edges,anchor,roll,vacant,rows,occupy){
 // A template includes the gaps between items. Check the whole rectangle
 // so a path, hole or roof cannot run up the aisle or split a pair.
 for(const layout of layouts){
  if(layout.some(([, ,k])=>{
   const rule=placementTags[k];
   return (rule.mode!==mode&&!(mode==='estate'&&k==='cypress'))||!placementWeight(rule,profile,[])||
    (rule.near.length&&!(mode==='military'&&['ridgecamp','supplycart','lookout'].includes(k))&&!layout.some(([, ,other])=>rule.near.includes(other)));
  }))continue;
  const bounds=layout.map(([x,y,k,,n=1,angle=0])=>{
   const [w,h]=lifeSizes[k],half=(w+(n-1)*groundSpacing(k))/2;
   const co=Math.abs(Math.cos(angle)),si=Math.abs(Math.sin(angle));
   const dx=half*co+h/2*si,dy=half*si+h/2*co;
   return [x-dx,x+dx,y-dy,y+dy];
  });
  const lo=Math.min(...bounds.map(b=>b[2])),hi=Math.max(...bounds.map(b=>b[3]));
  const scale=mode==='military'?.76:mode==='estate'?.78:.81,half=Math.max(...bounds.map(b=>Math.max(-b[0],b[1])))*scale,depth=(hi-lo)*scale;
  const approach=layout.some(([, ,k])=>k==='irongate'||k==='archway')?1.35:
   layout.some(([, ,k])=>k==='sanctuary'||k==='cryptstairs'||k==='dais'||k==='royalsteps')?.76:0;
  const nx=Math.ceil(2*half/.55),ny=Math.ceil(depth/.55),rad=Math.hypot(half/nx,depth/ny/2)+.03;
  let best;
  for(const {a,u,v,len,i} of edges){
   if(len<2*half+.5)continue;
   const room=len-2*half-.6;
   for(const fraction of [.5,.22,.78,0,1])for(const inset of [.43,1.12,1.85]){
    const x=half+.3+room*fraction;
    const at=(l,b)=>({x:a.x+u*(x+l)-v*(inset+b),y:a.y+v*(x+l)+u*(inset+b)});
    const score=roll(mode+'-edge-'+i)*.32-Math.abs(.5-fraction)-inset*.21;
    if(best&&best.score>=score)continue;
    const samples=[];
    outer:for(let j=0;j<ny;j++)for(let q=0;q<nx;q++){
     const p=at(half*((2*q+1)/nx-1),depth*(j+.5)/ny);
     if(!vacant(p,rad))break outer;
     samples.push({...p,radius:rad});
    }
    if(samples.length!==nx*ny)continue;
    // Try the entrance facing inward first. Leave room for a person to
    // approach the steps or gate without passing through a fence or wall.
    for(const flip of approach?[true,false]:[false]){
     const extra=[];
     if(approach){
      const steps=Math.ceil(approach/.38);
      for(let j=0;j<steps;j++)for(const dx of [-.46,0,.46]){
       const gap=approach*(j+.5)/steps;
       extra.push({...at(dx,flip?depth+gap:-gap),radius:.31});
      }
      if(extra.some(p=>!vacant(p,p.radius)))continue;
     }
     best={score,samples:samples.concat(extra),at,u,v,flip};
     break;
    }
   }
  }
  if(!best)continue;
  const {at,u,v,samples,flip}=best;
  for(const [x,y,k,variant,n=1,angle=0] of layout){
   const p=flip?at(-x*scale,(hi-y)*scale):at(x*scale,(y-lo)*scale);
   const turn=(flip?Math.atan2(-v,-u):Math.atan2(v,u))+angle;
   const r=styledDecoration(k,p.x-anchor.x||0,p.y-anchor.y||0,turn*180/Math.PI||0,variant);
   r.scale=scale;
   if(n>1){
    r.size=(n-1)*groundSpacing(k);r.closed=false;r.points=[{x:-r.size/2,y:0},{x:r.size/2,y:0}];
   }
   rows.push(r);
  }
  samples.forEach(occupy);
  return;
 }
}
