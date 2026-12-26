 // Fit a rotated footprint as a chain of overlapping discs. Each covers
 // one full slice including both corners, in the same axes as yardObject.
 function fitGroup(lot,home,label,roll,vacant){
  const farm=/farm|barn|granary|stable|ranch|pasture|orchard/i.test(label);
  const shop=!farm&&/market|merchant|inn|trader|counting room|warehouse|shop|tavern/i.test(label);
  const ring=lot.polygons[0].outer;
  const first=Math.floor(roll('orientation')*ring.length);
  const edges=ring.map((a,i)=>{
   const b=ring[(i+1)%ring.length],len=lineDistance(a,b);
   return {a,len,u:(b.x-a.x)/len,v:(b.y-a.y)/len,i};
  }).filter(e=>e.len>1);
  edges.sort((a,b)=>b.len-a.len||(a.i+first)%ring.length-(b.i+first)%ring.length);
  const anchor=owners.get(lot.id).anchor;
  const theme=roll('theme');
  const group=farm?['cropbed','cropbed','farmwagon','apple','bale','bale','grainbag']:
    shop?['stall','crate','cask','bench','urn']:
    theme<.35?['raised','herb','rain']:theme<.66?['apple','fern','mushrooms']:['laundry','herb','raised'];
  const occupied=[];
  let placed=0,principal;
  for(const [j,k] of group.entries()){
   if(placed>=Math.ceil(rate*(farm?6:shop?4:2)))break;
   const variant=Math.floor(roll('style'+j)*(decorStyles[k]?.length??1));
   const r=styledDecoration(k,0,0,0,variant);
   r.scale*=k==='apple'?.86:k==='stall'?.84:k==='cropbed'?.81:1;
   const w=lifeSizes[k][0]*r.scale,h=lifeSizes[k][1]*r.scale;
   const n=Math.ceil(w/.65),radius=Math.hypot(w/n,h)/2+.09;
   let best=null;
   for(const {a,u,v,len} of edges){
    if(len<w+.65)continue;
    for(const depth of [radius+.36,radius+1.43,radius+2.8]){
     for(const t of [.5,.025,.975,.29,.71]){
      const d=w/2+.32+t*(len-w-.64),x=a.x+d*u-depth*v,y=a.y+d*v+depth*u;
      const gap=Math.hypot(Math.max(0,home.bounds.left-x,x-home.bounds.right),Math.max(0,home.bounds.bottom-y,y-home.bounds.top));
      const score=depth*.29+(principal?Math.hypot(x-principal.x,y-principal.y)+3*(1-Math.abs(u*principal.u+v*principal.v)):Math.abs(gap-(shop?2.4:1.5)))+roll('bias'+j)*t;
      if(best&&score>=best.score)continue;
      const samples=[];
      for(let q=0;q<n;q++){
       const offset=w*((q+.5)/n-.5),p={x:x+offset*u,y:y+offset*v,radius};
       if(!vacant(p,radius)||occupied.some(b=>lineDistance(b,p)<radius+b.radius+.28))break;
       samples.push(p);
      }
      if(samples.length===n)best={score,x,y,u,v,samples};
     }
    }
   }
   if(!best)continue;
   principal??=best;
   r.x=best.x-anchor.x||0;r.y=best.y-anchor.y||0;
   r.turn=Math.atan2(best.v,best.u)*180/Math.PI||0;
   owners.get(lot.id).rows.push(r);
   for(const p of best.samples){occupy(p);occupied.push(p)}
   placed++;
  }
 }
 // Support public-space and shoreline placements on maps without houses.
 function outside(){
  if(!rate||appearance?.landscapeEdited)return;
  const rows=owners.get(freeYard).rows;
  for(const a of plan.areas)if(a.kind==='parcel')for(const p of a.polygons)add(nwEstateBounds(p.outer,m),.5,{ps:[p]});
  function safe(p,r){
   const {x,y}=p,b=plan.bounds;
   if(x-r<b.minX||x+r>b.maxX||y-r<b.minY||y+r>b.maxY)return false;
   const box={left:x-r,right:x+r,top:y+r,bottom:y-r};
   const nearby=new Set(large);
   if(!visit(box,key=>{for(const o of bins.get(key)??[])nearby.add(o)}))return false;
   for(const o of nearby){
    if(!nwEstateNear(box,o.bounds))continue;
    if(o.center){if(lineDistance(p,o.center)<=r+o.pad)return false}
    else if(o.line){if(!clear(p,o.line,r+o.pad,false))return false}
    else for(const poly of o.ps){
     if(!clear(p,poly.outer,r+(o.rim?.8:.22),true,o.rim?null:false)||poly.holes.some(h=>!clear(p,h,r+.22,true,null)))return false;
    }
   }
   return true;
  }
  function put(k,p,a,v,scale=1){
   const r=styledDecoration(k,p.x||0,p.y||0,a*180/Math.PI||0,v);
   r.scale*=scale;
   const [w,h]=lifeSizes[k],radius=Math.hypot(w,h)*r.scale/2+.14;
   if(!safe(p,radius))return false;
   rows.push(r);occupy({...p,radius});return true;
  }
  // A farmstead may fill its plot. Try its nearest unoccupied field
  // along a parcel edge, leaving a central aisle facing the farmhouse.
  for(const lot of lots){
   const box=nwEstateBounds(lot.polygons[0].outer,m),near=new Set(large);
   visit(box,key=>{for(const o of bins.get(key)??[])near.add(o)});
   if(![...near].some(o=>o.house&&/farmhouse|barn|granary/i.test(labels.get(o.buildingId))&&nwGeometryPointLocation(o.ps[0].outer[0],lot.polygons,m)==='inside'))continue;
   const seed=Number(lot.id.split(':').at(-1))>>>0;
   if(nwDiversityWord(seed,'parcels','field','eligible')/4294967296>rate*1.6)continue;
   const ring=lot.polygons[0].outer;
   let built=false;
   for(const setback of [7,12,18]){
    if(built)break;
    for(let i=0;i<ring.length;i++){
     const p=ring[i],q=ring[(i+1)%ring.length],len=lineDistance(p,q);
     if(len<4)continue;
     const u=(q.x-p.x)/len,v=(q.y-p.y)/len,a=Math.atan2(v,u);
     const origin=lineLerp(p,q,.5);
     const at=(x,y)=>({x:origin.x+x*u+(setback-y)*v,y:origin.y+x*v-(setback-y)*u});
     if(!safe(at(0,0),6.7))continue;
     function strip(k,pairs){
      const row=makeLine(k,pairs.map(p=>at(...p)),false,{x:0,y:0},{variant:1});
      if(!row)return;
      rows.push(row);
      for(let j=1;j<pairs.length;j++){
       const start=at(...pairs[j-1]),end=at(...pairs[j]);
       add(nwEstateBounds([start,end],m),.56,{line:[start,end],pad:.56});
      }
     }
     strip('rail',[[-1.6,3.6],[-4.8,3.6],[-4.8,-3.6],[.15,-3.6]]);
     const crop=seed%4;
     for(let j=0;j<(rate>.46?3:2);j++){
      const center=at(-2.36,-2.1+2.09*j);
      const row=styledDecoration('cropbed',center.x||0,center.y||0,a*180/Math.PI||0,crop);
      row.size=3.5;row.depth=1.6;rows.push(row);
      for(const x of [-1.25,0,1.25])occupy({...at(-2.36+x,-2.1+2.09*j),radius:1.06});
     }
     put('apple',at(2.95,-2.32),a,1,.76);
     if(rate>.45)put('farmwagon',at(2.34,1.93),Math.atan2(u,-v),1,.79);
     if(rate>.54)put('bale',at(.25,-.66),a,0);
     built=true;break;
    }
   }
  }
  // Decorate only a few clear woodland edges, even in dense forests.
  for(const tree of existing){
   if(!['oak','pine'].includes(tree.appearance?.key)||!tree.radius)continue;
   const seed=(Math.round(tree.x*113)^Math.imul(Math.round(tree.y*97),7937))>>>0;
   if(nwDiversityWord(seed,'parcels','woods','chance')/4294967296>rate*.22)continue;
   const a=seed%6283/1000-3.141;
   const at=d=>({x:tree.x+Math.cos(a)*(tree.radius+d),y:tree.y+Math.sin(a)*(tree.radius+d)});
   if(put(seed%2?'fern':'mushrooms',at(1.7),a,1))put(seed%3?'leaflitter':'windfall',at(6),a,1,.76);
  }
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
       put('fountain',at(0,0),facing(theta),0,.88);
       put('stall',at(-2.53,4.12),facing(theta),seed%3,.88);
       put('stall',at(2.53,4.12),facing(theta),(seed+1)%3,.88);
       if(rate>.45)for(const x of [-3.45,3.45])put('bench',at(x,-2.4),facing(theta),0);
       if(rate>.5){put('crate',at(5.06,2.35),facing(theta),1);put('cask',at(-5.04,2.35),facing(theta),0);}
       found=true;break;
      }
     }
    }
   }
   if(e.kind!=='waterBody')continue;
   for(const poly of e.polygons){
    const ring=poly.outer;
    let distance=0,next=3+roll('first')*8;
    for(let j=0;j<ring.length;j++){
     const p=ring[j],q=ring[(j+1)%ring.length],len=lineDistance(p,q);
     if(!len)continue;
     const a=Math.atan2(q.y-p.y,q.x-p.x),u=Math.cos(a),v=Math.sin(a);
     for(;next<distance+len;next+=13+roll(next)*13){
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
       put(variant<.3?'flotsam':variant<.7?'outcrop':'windfall',at(1.6,4.9),a,variant<.3?1:0,.92);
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
