// placement · garrison
import {
  fitGroundLayouts,
} from "./estate.js";
import {
  fortFit,
} from "../geometry/fortifications.js";
import {
  lifeSizes,
} from "../catalog/sizes.js";
import {
  makeLine,
} from "../geometry/lines.js";
import {
  placementTags,
} from "../catalog/tags.js";
import {
  placementWeight,
} from "./context.js";

export function fitMilitary(profile,name,edges,anchor,roll,rate,vacant,rows,occupy){
 const style=Math.floor(roll('garrison-style')*3),hot=roll('beacon')<.62?0:1;
 const kind=/camp|encampment/i.test(name)?'camp':/archery|range/i.test(name)?'range':
  /training|drill|barracks/i.test(name)?'drill':/watchtower|guardhouse/i.test(name)?'watch':'fort';
 const full=rate>.54,mid=rate>.28,layouts=[];
 const mark=[0,0,'pennant',style];
 const practice=(n,y=0)=>[0,y,'bullseye',style,n];
 const tents=(n,y=0)=>[0,y,'ridgecamp',style,n];
 const dummies=[[-1.45,0,'sparring',style],[1.45,0,'sparring',style]];
 if(kind==='camp'){
  const command=[0,0,'pavilion',style];
  const rest=[[0,0,'firepit',hot],[0,1.65,'logseat',style],[0,-1.65,'logseat',style]];
  if(full&&!/encampment/i.test(name))layouts.push([command,tents(3,4.95),[5.04,0,'supplycart',style,1,Math.PI/2],[-5.04,0,'pennant',style]],
   [tents(2),[0,-2.95,'firepit',hot],[0,-4.69,'logseat',style]], [command,[0,-4.6,'supplycart',style]]);
  if(mid&&/encampment/i.test(name))layouts.push(rest);
  if(mid)layouts.push([command],[tents(2)],rest);
  layouts.push([tents(1)],[[0,0,'firepit',hot]]);
 }else if(kind==='range'){
  if(full)layouts.push([practice(3,3.8),[0,-2.25,'drillshade',style],[-4,-2.25,'shields',style],[4,-2.25,'spears',style]]);
  if(mid)layouts.push([practice(3)], [practice(2)]);
  layouts.push([practice(1)]);
 }else if(kind==='drill'){
  if(full)layouts.push([...dummies,[-3.96,2.87,'shields',style],[3.96,2.87,'spears',style],[0,2.87,'drillshade',style]]);
  if(mid)layouts.push([...dummies,[-1.83,2.1,'shields',style],[1.83,2.1,'spears',style]],
    [[0,0,'sparring',style],[0,2,'shields',style]],dummies);
  layouts.push([[0,0,'sparring',style]]);
 }else if(kind==='watch'){
  const tower=[0,0,'lookout',style];
  if(mid)layouts.push([tower,[3.42,0,'beacon',hot],[-3.42,0,'pennant',style]]);
  layouts.push([tower]);
 }else{
  if(!/guard post/i.test(name)&&fitRampart(profile,name,edges,anchor,roll,rate,vacant,rows,occupy))return;
  if(mid)layouts.push([[-2.8,0,'barricade',style],[2.8,0,'barricade',style],mark]);
  layouts.push([[0,0,'barricade',style]]);
 }
 layouts.push([mark]);
 fitGroundLayouts(layouts,'military',profile,edges,anchor,roll,vacant,rows,occupy);
}

export function fitRampart(profile,name,edges,anchor,roll,rate,vacant,rows,occupy){
 const timber=/outpost|stockade|palisade/i.test(name);
 const wall=timber?'stockade':'curtain',variant=Math.floor(roll('wall')*3);
 const tower=timber?'lookout':/citadel/i.test(name)?'bastion':'turret';
 const options=[];
 if(rate>.54)options.push([12.8,tower,'portcullis'],[11.6,tower,null]);
 if(!timber&&rate>.28)options.push([11.2,null,'gatehouse']);
 if(rate>.28)options.push([8.4,null,'portcullis'],[6.6,null,'portcullis']);
 if(rate>.28&&/gatehouse/i.test(name))options.unshift([11.2,null,'gatehouse']);
 options.push([7,null,null],[5.6,null,null]);
 const scale=.72;
 for(const [length,attached,gate] of options){
  if([wall,attached,gate].filter(Boolean).some(k=>placementTags[k].mode!=='military'||!placementWeight(placementTags[k],profile,[])))continue;
  const ext=attached?lifeSizes[attached][0]/2:0;
  const w=scale*(length+2*ext),h=scale*Math.max(lifeSizes[wall][1],2*ext,gate?lifeSizes[gate][1]:0);
  const nx=Math.ceil(w/.48),ny=Math.ceil(h/.48),radius=Math.hypot(w/nx,h/ny)/2+.04;
  for(const {a,u,v,len} of [...edges].sort((a,b)=>b.len-a.len)){
   if(len<w+.8)continue;
   for(const t of [.5,.08,.92,.28,.72]){
    const d=w/2+.4+t*(len-w-.8),inset=gate?1.68:.49;
    const at=(x,y)=>({x:a.x+(d+x)*u-(inset+y)*v,y:a.y+(d+x)*v+(inset+y)*u});
    const samples=[];
    for(let i=0;i<nx;i++)for(let j=0;j<ny;j++)samples.push({...at(w*((i+.5)/nx-.5),h*(j+.5)/ny),radius});
    // Leave a clear approach on both sides. No path is rewritten by a wall.
    if(gate)for(const x of [-.52,0,.52])for(const gap of [.24,.67,1.05])
     for(const y of [-gap,h+gap])samples.push({...at(x,y),radius:.35});
    if(!samples.every(p=>vacant(p,p.radius)))continue;
    const r=makeLine(wall,[-1,1].map(s=>at(s*scale*length/2,h/2)),false,anchor,{variant,scale});
    if(!r)continue;
    if(attached)r.towers=[0,1].map(t=>({edge:0,t,kind:attached,variant}));
    if(gate){r.gates=[{edge:0,t:.5}];r.keep=gate==='gatehouse'}
    if(!fortFit(r,r.points.map(p=>({x:p.x*scale,y:p.y*scale}))))continue;
    rows.push(r);samples.forEach(occupy);return true;
   }
  }
 }
 return false;
}
