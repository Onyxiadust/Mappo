// placement · households
import {roxEngine} from "../engine.js";
import {roxPrepareHousehold} from "./batch.js";
import {
  blooms,
} from "../../decorations/art/garden.js";
import {
  craftPlans, fitCraft,
} from "../../decorations/placement/workshops.js";
import {
  decorStyles,
} from "../../decorations/catalog/choices.js";
import {
  decorationSiteScore, householdChoices, householdRank, yardTrees,
} from "../../decorations/placement/preferences.js";
import {
  estateRole, fitEstate,
} from "../../decorations/placement/estate.js";
import {
  fitMilitary,
} from "../../decorations/placement/garrison.js";
import {
  fitSacred,
} from "../../decorations/placement/sacred.js";
import {
  lifeSizes,
} from "../../decorations/catalog/sizes.js";
import {
  lineDistance,
} from "../../decorations/geometry/lines.js";
import {
  nwEstateDistance,
} from "mappo:native";
import {
  placementTags,
} from "../../decorations/catalog/tags.js";
import {
  styledDecoration,
} from "../../decorations/model/styles.js";

export function placeHousehold({clear, context, labels, occupy, owners, pathsById, rate}, lot,homes,roll,vacant,obstacles,profile){
  const ring=lot.polygons[0].outer,anchor=owners.get(lot.id).anchor;
  const edges=ring.map((a,i)=>{
   const b=ring[(i+1)%ring.length],len=lineDistance(a,b);
   return {a,len,u:(b.x-a.x)/len,v:(b.y-a.y)/len,i};
  }).filter(e=>e.len>1);
  if(profile.purpose==='castle'){
   fitMilitary(profile,labels.get(profile.home.buildingId)??'',edges,anchor,roll,rate,vacant,owners.get(lot.id).rows,occupy);
   return;
  }
  if(estateRole(profile.purpose)){
   fitEstate(profile,labels.get(profile.home.buildingId)??'',edges,anchor,roll,rate,vacant,owners.get(lot.id).rows,occupy);
   return;
  }
  if(profile.purpose==='temple'){
   const names=homes.filter(o=>context.role(o.buildingId)==='temple').map(o=>labels.get(o.buildingId)).join(' ');
   fitSacred(profile,names,edges,anchor,roll,rate,vacant,owners.get(lot.id).rows,occupy);
   return;
  }
  if(craftPlans.has(profile.purpose)){
   fitCraft(profile,edges,anchor,roll,rate,vacant,owners.get(lot.id).rows,occupy);
   return;
  }
  const access=pathsById.get(profile.access)?.points;
  const streets=access?[access]:obstacles.filter(o=>o.street).map(o=>o.line);
  const trees=obstacles.filter(o=>o.center?.appearance?.key==='oak');
  const occupied=[],placed=[];
  // Every primary proposal for this lot sees the same parcel and static
  // obstacle snapshot. Dynamic occupied samples still follow placement order.
  // Specialized households above and the secondary samples below stay scalar.
  let prepared=null;
  const shore=obstacles.some(o=>o.water&&o.ps.some(poly=>!clear(anchor,poly.outer,18,true,null)));
  const {available,theme}=householdChoices(profile,roll,trees,shore);
  const limit=Math.ceil(rate*({farm:6,merchant:4,warehouse:4,bakery:4,fisher:4,inn:4,smith:3,workshop:3,cottage:3,manor:4}[profile.purpose]??2));
  while(placed.length<limit&&available.size){
   const k=householdRank(available,profile,placed,roll,theme);
   if(!k)break;
   available.delete(k);
   const rule=placementTags[k],companion=placed.find(p=>rule.near.includes(p.kind));
   const variant=k==='stall'&&profile.purpose==='bakery'?2:Math.floor(roll('style-'+k)*(decorStyles[k]?.length??1));
   const r=styledDecoration(k,0,0,0,variant);
   r.scale*=k==='apple'?.86:k==='stall'?.84:k==='cropbed'?.81:1;
   const flowers=blooms.includes(k);
   const spread=flowers?[.58,.78,.95][variant]:0;
   const length=flowers?1.4+roll('border-length')*1.3:0;
   if(yardTrees.has(k)&&k!=='apple')r.scale*=.84;
   const seat=k==='chair'||k==='stool';
   if(['dining','picnic','coop','cart','well','firewood'].includes(k))r.scale*=.88;
   const cargo=theme.cargo&&!theme.single.has(k)&&rate>=.4&&(k==='crate'||k==='cask');
   const span=cargo?lifeSizes[k][0]*(rate>.75?2.5:1.28):0;
   if(cargo){
    r.closed=false;r.size=span;r.points=[{x:-span/2,y:0},{x:span/2,y:0}];
   }
   const w=flowers?length+spread*1.33:(span+lifeSizes[k][0])*r.scale,h=flowers?spread*1.33:lifeSizes[k][1]*r.scale;
   const n=Math.ceil(w/.65),radius=Math.hypot(w/n,h)/2+.09;
   let mask=null,index=0;
   if(roxEngine.useRust()){
    prepared??=roxPrepareHousehold(lot.polygons[0],edges,obstacles);
    mask=prepared.batch(w,radius);
   }
   let best=null;
   for(const {a,u,v,len,i} of edges){
    if(len<w+.65)continue;
    const bias=roll('bias-'+k+'-'+i)*.3;
    for(const depth of [radius+.36,radius+1.43,radius+2.8]){
     for(const t of [.5,.025,.975,.29,.71]){
      // A rejected center cannot affect scoring. Companion probes can still
      // require its exact coordinates, even when the geometry test failed.
      const flag=mask?mask[index++]:null;
      if(mask&&flag!==0&&flag!==1)throw new Error('ROX household result is incomplete');
      if(flag===0&&!owners.probes)continue;
      const d=w/2+.32+t*(len-w-.64),x=a.x+d*u-depth*v,y=a.y+d*v+depth*u;
      const p={x,y};
      let free;
      if(mask){
       const primary=flag===1&&prepared.clearCenters(p,radius);
       free=owners.probes?vacant(p,radius,primary):primary;
      }else free=vacant(p,radius);
      if(!free||occupied.some(b=>lineDistance(b,p)<radius+b.radius+.28))continue;
      let front=0;
      if(streets.length){
       front=18;
       for(const path of streets)for(let j=1;j<path.length;j++)front=Math.min(front,nwEstateDistance(p,path[j-1],path[j]));
      }
      const wall=profile.home.ps[0].outer;
      let gap=Infinity;
      for(let j=0;j<wall.length;j++)gap=Math.min(gap,nwEstateDistance(p,wall[j],wall[(j+1)%wall.length]));
      let score=bias+decorationSiteScore(rule.site,front,gap,d,len,depth);
      if(rule.site==='border')score+=depth*2;
      if(theme.cargo&&cargo)score+=depth+Math.min(d,len-d)*.2;
      if(k==='merchant'||k==='stall'&&theme.lead){
       // Prefer a selling position on the road side, clear of the approach.
       const roads=obstacles.filter(o=>o.street);
       let near=Infinity;
       for(const road of roads)for(let j=1;j<road.line.length;j++)near=Math.min(near,nwEstateDistance(p,road.line[j-1],road.line[j]));
       if(Number.isFinite(near))score+=near*2;
      }
      if(companion&&seat&&lineDistance(p,companion)>2.6)continue;
      if(companion)score+=lineDistance(p,companion)*1.8+3*(1-Math.abs(u*companion.u+v*companion.v));
      if(rule.site==='shade'&&trees.length)score+=Math.min(...trees.map(o=>lineDistance(p,o.center)));
      if(best&&score>=best.score)continue;
      const samples=[];
      for(let q=0;q<n;q++){
       const offset=w*((q+.5)/n-.5),sample={x:x+offset*u,y:y+offset*v,radius};
       if(!vacant(sample,radius)||occupied.some(b=>lineDistance(b,sample)<radius+b.radius+.28))break;
       samples.push(sample);
      }
      if(samples.length===n)best={kind:k,score,x,y,u,v,samples};
     }
    }
   }
   if(mask&&index!==mask.length)throw new Error('ROX household result length mismatch');
   if(!best){
    if(cargo){theme.single.add(k);available.add(k)}
    continue;
   }
   r.x=best.x-anchor.x||0;r.y=best.y-anchor.y||0;
   r.turn=Math.atan2(best.v,best.u)*180/Math.PI||0;
   if(k==='chair'&&companion)r.turn=Math.atan2(companion.x-best.x,best.y-companion.y)*180/Math.PI||0;
   if(flowers){
    r.size=length;r.points=[{x:-length/2,y:0},{x:length/2,y:0}];
   }
   owners.get(lot.id).rows.push(r);
   for(const p of best.samples){occupy(p);occupied.push(p)}
   placed.push(best);
  }
}
