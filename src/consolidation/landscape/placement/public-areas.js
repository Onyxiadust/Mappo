// placement · public areas
import {
  lineDistance, lineLerp,
} from "../../decorations/geometry/lines.js";
import {markAutoDecoration} from "./identity.js";
import {
  livingBanks,
} from "../shore/survey.js";
import {
  makeLine,
} from "../editing/lines.js";
import {
  nwDiversityWord, nwEstateBounds, nwEstateNear, nwGroundHash, nwGroundSeed,
} from "mappo:native";
import {
  placementTags,
} from "../../decorations/catalog/tags.js";
import {
  styledDecoration,
} from "../../decorations/model/styles.js";

export function placePublicAreas({replay,bankCompanions, clear, limit, m, nearLanding, nearShoreRim, occupy, plan, publicRadius, put, rate, rows, safe}){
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
        return put(key,at(x,y),facing(theta+turn),variant,scale,'square',e.id,x,y);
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
           rows.push(markAutoDecoration(flags,'square',e.id,0,7.56));samples.forEach(occupy);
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
   if(e.kind!=='waterBody')continue;
   // A separate deterministic stream per ring. Changing density never
   // rerolls the bank. A visible line is one editable decoration.
   // Cache only the deterministic bank samples. Fresh polygon identities,
   // clearance, occupancy, companion order and protection still run below.
   // A length change can rephase an entire ring, including its far bank.
   let saved,next;
   if(replay?.shore&&replay.shoreRoom>0){
    const size=e.polygons.reduce((n,p)=>n+p.outer.length+p.holes.reduce((s,h)=>s+h.length,0),0);
    if(size<=replay.shoreRoom){
     replay.shoreRoom-=size;
     const key=JSON.stringify([e.waterKind,e.polygons,e.falls]);
     const old=replay.beforeShore?.get(e.id);
     saved=old?.key===key?old.samples:null;
     next=[];replay.shore.set(e.id,{key,samples:next});
    }
   }
   for(const [index,track] of livingBanks(e).entries()){
    const {poly,total,sample,island,kind,wetland,conditions,forward}=track;
    if(total<6||rows.length>=limit)continue;
    const stride=island?14:wetland?10:kind==='ocean'?12:14;
    const n=Math.min(limit,Math.max(1,Math.round(total/stride))),salt=nwGroundSeed(seed+'/shore/'+index);
    const phase=nwGroundHash(salt,0,240);
    const previous=saved?.[index],samples=next?(next[index]=[]):null;
    for(let i=0;i<n&&rows.length<limit;i++){
     const rand=j=>nwGroundHash(salt,i,j);
     if(rand(0)>=rate)continue;
     let value=previous?.[i];
     if(!value){
      const s=(i+phase+(rand(1)-.5)*.38+n)%n*total/n,mid=sample(s);
      const left=sample(s-1.8),right=sample(s+1.8);
      value={s,mid,...conditions(s,mid),a:Math.atan2(right.y-left.y,right.x-left.x)};
     }else replay.watch?.count('shoreReuse');
     if(samples&&replay.shoreRoom>0){samples[i]=value;replay.shoreRoom--}
     const {s,mid,bend,exposure,habitat,a}=value;
     const at=(d,offset)=>sample(s+d,offset);
     const wet={poly,wet:true},dry={poly,wet:false};
     function accepts(k){
      const rule=placementTags[k];
      return rule.mode!=='manual'&&rule.tags.includes(habitat);
     }
     function fits(p,r,water){
      // A narrow inlet can push a sample beyond the opposite shore and
      // even outside the polygon's index cell. Always test that polygon.
      if(water&&(!clear(p,poly.outer,r+.09,true,true)||poly.holes.some(h=>!clear(p,h,r+.09,true,false))))return false;
      return safe(p,r,null,water?wet:dry);
     }
     function place(k,d,offset,v,scale,angle=a){
      if(!accepts(k)||rows.length>=limit)return false;
      const p=at(d,offset),radius=publicRadius(k,scale);
      if(!fits(p,radius,offset<0))return false;
      const r=styledDecoration(k,p.x||0,p.y||0,(angle*180/Math.PI)%360||0,v);
      r.scale=scale;
      if(k==='shells')r.density=42+Math.floor(rand(30)*57);
      rows.push(markAutoDecoration(r,'shore',e.id,index,i,d));occupy({...p,radius});
      // RRS-04. Loose stones on the dry side of an accepted boulder.
      // Inherit its density roll and finish. Offset along the same normal
      // by both rotating radii plus a little bare ground between the two.
      if(k==='outcrop'&&placementTags.scree.mode==='landscape'&&
         placementTags.scree.near.includes(k)&&accepts('scree')&&rand(d<0?61:62)<.4){
       const size=.72+.2*rand(63);
       const gap=radius+publicRadius('scree',size)+.3+.54*rand(64);
       bankCompanions.push({id:e.id,fit:()=>place('scree',d,offset+gap,v,size,-angle)});
      }
      return true;
     }
     function fringe(k,d,offset,len,v,scale=1){
      if(!accepts(k)||rows.length>=limit)return false;
      const radius=(k==='shorestones'?.59:k==='rushes'?.81:.91)*scale;
      const points=[],samples=[],parts=k==='cattails'?(rand(33)<.43?2:3):4;
      for(let j=0;j<=parts;j++){
       const p=at(d+len*(j/parts-.5),offset+(rand(40+j)-.5)*(k==='cattails'?.54:.22));
       const prev=points.at(-1);
       if(prev){
        if(lineDistance(prev,p)<.36||lineDistance(prev,p)>len*1.81/parts)return false;
        const count=Math.ceil(lineDistance(prev,p)/.45);
        for(let l=1;l<count;l++)samples.push(lineLerp(prev,p,l/count));
       }
       points.push({x:p.x,y:p.y});samples.push(p);
      }
      if(samples.some(p=>!fits(p,radius,offset<0)))return false;
      const row=makeLine(k,points,false,{x:0,y:0},{variant:v,scale});
      if(!row)return false;
      rows.push(markAutoDecoration(row,'shore',e.id,index,i,d));for(const p of samples)occupy({...p,radius});
      return true;
     }
     const twist=rand(4)*Math.PI*2-Math.PI,style=rand(2);
     if(habitat==='coastal'){
      // Give a long branch its space before fitting the smaller groups.
      const drift=rand(16)<.41&&place('flotsam',-3.6,4.2+rand(8),1,1.17+rand(17)*.43,a+rand(18)*1.42-.71);
      if(!island&&style<.84)place('dunegrass',-1.5,7.2+rand(5)*1.7,rand(6)<.65?0:2,1.38+rand(7)*.54,twist);
      if(style<.65)place('dunegrass',2.67,6.7+rand(9)*2,rand(10)<.5?2:0,1+rand(11)*.6,-twist);
      if(rand(12)<.84)place('shells',2,2.25+rand(13)*1.48,rand(14)<.6?0:2,1.12+rand(15)*.46);
      if(!drift&&style>.83)fringe('shorestones',-2,1.05,3.8,2,.8);
     }else if(habitat==='river'){
      // Shelves of gravel opposite heavier boulders on the outside bend.
      const out=bend>.12||bend>-.22&&exposure>.47;
      if(out){
       place('outcrop',-.8,2.29+rand(6)*1.02,style<.42?1:0,.92+rand(3)*.28,twist);
       place('outcrop',2.55,1.97,0,.46+rand(7)*.26,-twist);
       if(rand(8)<.74)fringe('shorestones',4.65,1.08,3.2,0,.91);
      }else{
       fringe('shorestones',0,1.25,4.2+rand(3)*2.4,style<.54?1:2,1.08);
       if(rand(7)<.73)place('grit',.3,4,1,.91);
       if(style>.63)fringe('rushes',-5,1.12,3.1,1,.76);
      }
      if(rand(10)<(out?.56:.23)){
       const theta=a+(forward(s)>0?0:Math.PI);
       place('riverstone',0,-(2.56+rand(11)*1.87),style<.47?0:1,1.12+rand(12)*.31,theta);
      }
     }else{
      const marsh=habitat==='wetland';
      const rocky=!marsh&&(island||exposure>.74||nearShoreRim(mid));
      if(rocky){
       fringe('shorestones',0,.98,3+rand(15)*2.15,1,.98);
       if(style<.42&&!island)place('outcrop',3.68,2,1,.66+rand(11)*.2,twist);
      }else if(marsh||style<.76){
       const plant=style<(marsh?.72:.22)?'cattails':'rushes';
       const scale=plant==='cattails'?1.25+rand(7)*.62:.87+rand(7)*.37;
       const length=(plant==='cattails'?2.41:3.22)+rand(5)*2.26;
       const planted=marsh&&rand(31)<.49&&fringe(plant,0,-2.12,length,style<.48?0:1,scale)||
        fringe(plant,0,2.06,length,style<.48?0:1,scale);
       if(marsh&&(!planted||rand(16)<.44))fringe('rushes',-2,planted?3.41:1.17,3.6,1,.79);
       if(!marsh&&rand(9)<.22)place('fern',3.5,2.73,1,.89,twist);
      }
      if(!island&&(marsh?rand(13)<.24+Math.max(0,bend)*.12:
        rand(13)<.71+Math.max(0,bend)*.44+(exposure<.48?.2:0))){
       place('pads',-1,-(2.93+rand(12)*1.9),rand(32)<(marsh?.68:.16)?3:rand(34)<.9?1:0,2.08+rand(18)*.9,twist);
       if(rand(21)<(marsh?.19:.5))place('pads',3.24,-3.45,rand(22)<.8?3:2,1.41+rand(23)*.46,-twist);
      }
      if(!marsh&&!island&&nearLanding(mid)&&rand(24)<.12)place('fishnet',-2.7,4.4,seed%3,1);
     }
    }
   }
  }
}
