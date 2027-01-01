// placement · roadside
import {
  lineDistance,
} from "../../decorations/geometry/lines.js";
import {markAutoDecoration} from "./identity.js";
import {
  nwEstateBounds, nwEstateNear, nwGroundHash,
} from "mappo:native";
import {
  placementTags,
} from "../../decorations/catalog/tags.js";
import {
  styledDecoration,
} from "../../decorations/model/styles.js";

export function placeRoadside({clear, limit, m, occupy, plan, planting, project, publicRadius, rate, roadOrder, rows, safe, stableRoads}){
   if(!plan.roads.length||rows.length>=limit)return;
   const lands=plan.areas.filter(e=>e.kind==='settlement').flatMap(e=>e.polygons.map(poly=>({poly,box:nwEstateBounds(poly.outer,m)})));
   const roads=new Map(stableRoads.map(r=>[r.id,r])),nodes=new Map();
   const blocked=new Set();
   for(const lock of project?.world?.policies?.locks??[])blocked.add(lock.targetId);
   for(const rule of project?.world?.policies?.rules??[])if(rule.decision==='deny')blocked.add(rule.targetId);
   for(const rel of project?.world?.relations??[])if(blocked.has(rel.id)){blocked.add(rel.sourceId);blocked.add(rel.targetId)}
   const guards=plan.areas.filter(e=>e.kind==='region'&&blocked.has(e.id)).flatMap(e=>e.polygons);
   function rural(p,r,nearby){
    return nearby.every(({poly})=>clear(p,poly.outer,r,true,false)||poly.holes.some(h=>clear(p,h,r,true,true)))&&
     guards.every(poly=>clear(p,poly.outer,r,true,false)||poly.holes.some(h=>clear(p,h,r,true,true)));
   }
   const matches=(kind,tag)=>placementTags[kind].mode!=='manual'&&placementTags[kind].tags.includes(tag);
   const radians=Math.PI/180;
   const turn=a=>Math.atan2(Math.sin(a),Math.cos(a))/radians||0;
   const stations=[],signs=[],lamps=rows.filter(r=>r.kind==='lantern');
   const spaced=(list,p,d)=>!list.some(q=>(p.x-q.x)**2+(p.y-q.y)**2<d*d);
   function place(kind,tag,p,angle,v,scale,nearby,...slot){
    if(!matches(kind,tag)||rows.length>=limit)return null;
    const radius=publicRadius(kind,scale);
    if(!rural(p,radius,nearby)||!safe(p,radius))return null;
    const row=styledDecoration(kind,p.x||0,p.y||0,turn(angle),v);
    row.scale=scale;
    rows.push(markAutoDecoration(row,...slot));occupy({...p,radius});return row;
   }
   // The two arrows follow outgoing directions, rotated together about
   // the bisector. Neither a bend nor a grade landing makes a sign.
   for(const e of project?.world?.entities??[]){
    const road=roads.get(e.id);
    if(!road||!e.payload)continue;
    const points=road.points;
    for(const [id,p,q] of [[e.payload.startId,points[0],points[1]],[e.payload.endId,points.at(-1),points.at(-2)]]){
     if(!id||!p||!q)continue;
     if(!nodes.has(id))nodes.set(id,{p,arms:[]});
     nodes.get(id).arms.push({a:Math.atan2(q.y-p.y,q.x-p.x),w:road.width??3,closed:blocked.has(e.id)||road.incline||road.footpath});
    }
   }
   for(const [id,{p,arms}] of [...nodes].sort(([a],[b])=>roadOrder(a,b))){
    if(arms.length<3||blocked.has(id)||arms.some(t=>t.closed)||rows.length>=limit)continue;
    const seed=Number(id.split(':').at(-1))>>>0;
    if(nwGroundHash(seed,332,12)>=rate||!rural(p,4,lands)||!spaced(signs,p,22))continue;
    arms.sort((a,b)=>a.a-b.a);
    const slots=[];
    for(let i=0;i<arms.length;i++){
     const a=arms[i],b=arms[(i+1)%arms.length],gap=b.a-a.a+(i===arms.length-1?2*Math.PI:0);
     if(gap<40*radians||gap>160*radians)continue;
     slots.push({a:a.a+gap/2,gap,width:Math.max(a.w,b.w),cost:Math.abs(gap-101*radians)});
    }
    slots.sort((a,b)=>a.cost-b.cost);
    for(const {a,gap,width} of slots){
     const scale=Math.min(1.44,1.06+width*.058);
     const d=(width/2+publicRadius('forksign',scale)+1.1)/Math.sin(gap/2);
     if(d>17)continue;
     const at={x:p.x+d*Math.cos(a),y:p.y+d*Math.sin(a)};
     const sign=place('forksign','fork',at,a-Math.PI/2,Math.floor(nwGroundHash(seed,22,53)*2),scale,lands,'fork',id);
     if(!sign)continue;
     sign.forkAngle=Math.round(gap/radians);signs.push(at);
     const stones=place('pebbles','verge',{x:at.x+3.93*Math.cos(a),y:at.y+3.93*Math.sin(a)},a-.58,0,.66,lands,'fork',id);
     if(stones)stones.density=25;
     break;
    }
   }
   // Sample by metres along the entire road. Inserting a point on the
   // same straight stretch does not create a second series of objects.
   const tracks=[];
   let extent=0;
   for(const road of stableRoads){
    if(blocked.has(road.id)||road.incline||road.footpath||!road.points?.length)continue;
    const pts=road.points,segments=[];
    let length=0;
    for(let j=1;j<pts.length;j++){
     const p=pts[j-1],q=pts[j],len=lineDistance(p,q);
     if(!len)continue;
     segments.push({p,u:(q.x-p.x)/len,v:(q.y-p.y)/len,start:length});length+=len;
    }
    if(length<11)continue;
    const box=nwEstateBounds(pts,m),nearby=lands.filter(t=>nwEstateNear(box,t.box,16));
    const seed=Number(road.id.split(':').at(-1))>>>0;
    const rand=(i,n)=>nwGroundHash(seed^0x69a4c01d,i,n);
    const half=(road.width??3)/2;
    function at(s,side=1){
     let lo=0,hi=segments.length;
     while(lo+1<hi){const k=(lo+hi)>>1;if(segments[k].start<=s)lo=k;else hi=k}
     const {p,u,v,start}=segments[lo],x=p.x+(s-start)*u,y=p.y+(s-start)*v;
     return {x,y,a:Math.atan2(side*v,side*u),point:(t,d)=>({x:x+side*(u*t-v*(half+d)),y:y+side*(v*t+u*(half+d))})};
    }
    const track={id:road.id,length,nearby,rand,half,at};tracks.push(track);extent+=length;
    if(!nearby.length||!matches('lantern','threshold'))continue;
    // Put one light just beyond the last built frontage. A threshold
    // requires a real change between rural and developed ground.
    const inside=p=>!rural(p,0,nearby)&&!guards.some(g=>clear(p,g.outer,0,true,true));
    let prev=inside(pts[0]),start=0;
    const n=Math.min(1024,Math.ceil(length/10));
    for(let j=1;j<=n&&rows.length<limit;j++){
     const end=j/n*length,next=inside(at(end));
     if(prev!==next&&rand(j,26)<rate){
      let l=start,h=end;
      for(let k=0;k<10;k++){const mid=(l+h)/2;if(inside(at(mid))===prev)l=mid;else h=mid}
      for(const side of [1,-1]){
       const s=(l+h)/2+(prev?3.9:-3.9);
       if(s<3||s>length-3)break;
       const t=at(s,side),point=t.point(0,2.2);
       if(!spaced(lamps,point,11))continue;
       const lamp=place('lantern','threshold',point,t.a+Math.PI/2,0,.95,nearby,'threshold',road.id,j);
       if(lamp){lamps.push(lamp);break}
      }
     }
     prev=next;start=end;
    }
   }
   // Test the full pull-off, including gaps between independent pieces.
   // Four overlapping discs reserve the pad and both tapered ends.
   for(const {id,length,nearby,rand,at,half} of tracks){
    if(length<63||rows.length+3>limit||half<1.35)continue;
    const count=Math.min(limit,Math.max(1,Math.floor(length/195)));
    for(let i=0;i<count&&rows.length+3<=limit;i++){
     if(rand(i,220)>=rate)continue;
     const mid=length*(i+.40+.20*rand(i,221))/count;
     const side=rand(i,222)<.5?-1:1;
     for(const shift of [0,-12,12]){
      const s=mid+shift;
      if(s<15||s>length-15||!spaced(stations,at(s),166))continue;
      let placed=false;
      for(const sign of [side,-side]){
       const {point,a}=at(s,sign);
       const pos=(x,y)=>point(x,3.65+y),center=pos(0,0);
       if(!rural(center,11,nearby)||!spaced(signs,center,23))continue;
       const samples=[-3.72,-1.24,1.24,3.72].map(t=>pos(t,0)),radius=2.87;
       if(samples.some(p=>!safe(p,radius)))continue;
       const group=[];
       function item(k,x,y,angle,style,scale){
        if(!matches(k,'wayside'))return;
        const p=pos(x,y),r=styledDecoration(k,p.x||0,p.y||0,turn(a+angle),style);
        r.scale=scale;group.push(markAutoDecoration(r,'stop',id,i));
       }
       item('trough',-2.9,.04,.22,1,1.22);
       item('hitch',.51,1.44,0,0,1.04);
       item('bench',.53,-1.04,-.06,0,1.12);
       if(group.length!==3)continue;
       if(rate>.62&&rows.length+5<=limit){
        item('grainbag',2.62,-.49,.17,2,1.26);
        item('crate',3.87,-.76,-.04,2,1.03);
       }
       rows.push(...group);stations.push(center);
       for(const p of samples)occupy({...p,radius});
       placed=true;break;
      }
      if(placed)break;
     }
    }
   }
   // Keep the verge grid fixed for the same road geometry. Adding an
   // unrelated saved row must not change the sample count of every road.
   // One-time planting must reproduce the original saved companion sites.
   const trials=planting?Math.max(1,limit-rows.length):limit;
   const step=Math.max(10,extent*2.5/trials);
   for(const {id,length,nearby,rand,at} of tracks){
    const n=Math.round(length/step);
    for(let i=0;i<n&&rows.length<limit;i++){
     if(rand(i,29)>=rate)continue;
     const d=length*(i+.26+.48*rand(i,30))/n;
     if(d<4||length-d<4)continue;
     const side=rand(i,31)<.5?-1:1,{point,a,x,y}=at(d,side);
     if(!rural({x,y},1,nearby))continue;
     const twist=rand(i,35)*Math.PI*2-Math.PI;
     if(rand(i,32)<.69){
      const p=point(-.86,2.08+.54*rand(i,33));
      const rocks=place('pebbles','verge',p,a+.62*(rand(i,34)-.5),rand(i,36)<.68?0:1,.62+.32*rand(i,37),nearby,'verge',id,i,side);
      if(rocks)rocks.density=27+Math.floor(rand(i,38)*56);
     }
     const flower=rand(i,39)<.34;
     const p=point(1.48,3.55+rand(i,40)*2.35);
     const v=flower?(rand(i,41)<.81?0:rand(i,42)>.5?1:2):rand(i,43)<.56?0:1;
     place(flower?'wildflowers':'tuft','verge',p,twist,v,.78+rand(i,44)*.44,nearby,'verge',id,i,side);
     if(rand(i,45)<.61){
      const q=at(d,-side);
      place('tuft','verge',q.point(1,2.47+rand(i,46)*2.83),-twist,rand(i,47)<.86?1:0,.58+.44*rand(i,48),nearby,'verge',id,i,-side);
     }
    }
   }
}
