// RDA-17. Keep all distances in metres. A survey belongs to an immutable
// render plan and never changes a junction, path, width, or routing decision.
const r17Names={auto:'Automatic',track:'Cart track',gravel:'Gravel road',cobbles:'Old cobbles',dressed:'Dressed stone',classic:'Original paving'};
const r17Hints={auto:'Follows road width, nearby buildings and settlement edges.',track:'Bare earth with wagon ruts and a grassy centre.',gravel:'Compacted stone chips with loose edges.',cobbles:'Rounded stones for a well-used village street.',dressed:'Cut limestone with a dark border for main streets.',classic:'The original rectangular stone paving.'};
const r17Default=Object.freeze({surface:'auto',weathering:28});
const r17Plans=new WeakMap(),r17ByState=new WeakMap();
function r17Overrides(state){
 if(!state)return null;
 let map=r17ByState.get(state);
 if(!map){
  map=new Map();
  for(const o of state.objects??[])if(o.settings?.roadFinish)map.set(o.targetId,o.settings.roadFinish);
  r17ByState.set(state,map);
 }
 return map;
}
function r17WithFinish(canvas,ids,value){
 const base=canvas??nwEmptyCanvas(),objects=[],pending=new Set(ids);
 const store=value.surface!=='auto'||value.weathering!==r17Default.weathering;
 for(const row of base.objects){
  if(!pending.delete(row.targetId)){objects.push(row);continue}
  const settings={...row.settings};
  if(store)settings.roadFinish={...value};else delete settings.roadFinish;
  if(Object.keys(settings).length)objects.push({targetId:row.targetId,settings});
 }
 if(store)for(const targetId of pending)objects.push({targetId,settings:{roadFinish:{...value}}});
 return {...base,objects};
}
function r17Contains(p,ring){
 let inside=false;
 for(let i=0,j=ring.length-1;i<ring.length;j=i++){
  const a=ring[j],b=ring[i];
  if((a.y>p.y)!==(b.y>p.y)&&p.x<a.x+(p.y-a.y)*(b.x-a.x)/(b.y-a.y))inside=!inside;
 }
 return inside;
}
function r17Survey(plan,project){
 const prior=r17Plans.get(plan);
 if(prior&&prior.project===project)return prior;
 const nodes=new Map(),info=new Map(),towns=[],landmarks=[],known=new Map();
 const key=p=>p.x+','+p.y;
 for(const e of project?.world?.entities??[])if(e.kind==='building'&&e.payload?.label){
  const name=e.payload.label;
  if(/palace|citadel|castle|cathedral|noble estate|royal hall/i.test(name))known.set(e.id,'royal');
  else if(/mill|farm|barn|orchard|stable|granary/i.test(name))known.set(e.id,'farm');
 }
 for(const a of plan.areas){
  if(a.kind==='building'&&known.has(a.id)){
   const p=a.polygons[0]?.outer;if(p?.length)landmarks.push({...yardAnchor(a),type:known.get(a.id)});
  }
  if(a.kind==='settlement')for(const poly of a.polygons){
   const box=nwPaletteRenderBounds(poly.outer);towns.push({...box,poly});
  }
 }
 function join(p,r){
  const k=key(p);let list=nodes.get(k);if(!list)nodes.set(k,list=[]);list.push(r);
 }
 for(const r of plan.roads){
  if(!r.points?.length||r.incline==='footRamp'||r.footpath)continue;
  join(r.points[0],r);join(r.points.at(-1),r);
 }
 function survey(r){
  if(info.has(r.id))return info.get(r.id);
  const points=r.points,frame=nwRoadTextureFrames(points),last=frame.at(-1);
  const length=last?last.distance+last.length:0;
  const {x0,x1,y0,y1}=nwPaletteRenderBounds(points);
  const local=towns.filter(t=>x1>=t.x0&&x0<=t.x1&&y1>=t.y0&&y0<=t.y1);
  let royal=false,farm=false;
  for(const p of landmarks){
   const reach=p.type==='royal'?24:15;
   if(p.x<x0-reach||p.x>x1+reach||p.y<y0-reach||p.y>y1+reach)continue;
   if(frame.some(f=>nwEstateDistance(p,f.a,f.b)<reach)){
    if(p.type==='royal')royal=true;else farm=true;
   }
  }
  const rural=royal&&r.width>=5?'dressed':r.width>=7?'cobbles':r.width<=(farm?4:3.5)?'track':'gravel';
  const urban=royal&&r.width>=4||r.width>=7?'dressed':'cobbles';
  const cuts=[0,length];
  for(const {poly} of local)for(const ring of [poly.outer,...poly.holes]){
   for(let i=0,j=ring.length-1;i<ring.length;j=i++){
    const c=ring[j],d=ring[i],vx=d.x-c.x,vy=d.y-c.y;
    for(const {a,b,length:len,distance} of frame){
     const ux=b.x-a.x,uy=b.y-a.y,det=ux*vy-uy*vx;
     if(Math.abs(det)<1e-10)continue;
     const dx=c.x-a.x,dy=c.y-a.y,t=(dx*vy-dy*vx)/det,s=(dx*uy-dy*ux)/det;
     if(t>=0&&t<=1&&s>=0&&s<=1)cuts.push(distance+t*len);
    }
   }
  }
  function at(d){
   const f=frame.find(f=>d<=f.distance+f.length)??last;
   return f?lineLerp(f.a,f.b,Math.max(0,Math.min(1,(d-f.distance)/f.length))):points[0];
  }
  cuts.sort((a,b)=>a-b);
  const spans=[];
  for(let i=1;i<cuts.length;i++){
   const a=cuts[i-1],b=cuts[i];if(b-a<1e-6)continue;
   const p=at((a+b)/2);
   if(!local.some(({poly})=>r17Contains(p,poly.outer)&&!poly.holes.some(h=>r17Contains(p,h))))continue;
   if(spans.length&&a-spans.at(-1).b<1e-5)spans.at(-1).b=b;else spans.push({a,b});
  }
  function joinSize(p){
   let n=0;
   for(const e of nodes.get(key(p))??[])if(e.id!==r.id)n=Math.max(n,e.width/2);
   return n;
  }
  const inside=d=>spans.some(t=>d>=t.a-1e-6&&d<=t.b+1e-6);
  const result={rural,urban,length,frame,at,spans,inside,all:spans.length===1&&inside(0)&&inside(length),
   startJoin:joinSize(points[0]),endJoin:joinSize(points.at(-1))};
  info.set(r.id,result);return result;
 }
 const network={project,survey,at:p=>nodes.get(key(p))??[]};
 r17Plans.set(plan,network);return network;
}
// Clip an urban overlay to the appropriate part of the centreline, even
// when an S-bend enters a town more than once or passes through a hole.
function r17TownMask(c,view,q,road,extend){
 const z=view.camera.zoom;
 c.beginPath();
 for(const {a,b} of q.spans){
  const lo=a<=1e-6?-road.width:a-extend,hi=b>=q.length-1e-6?q.length+road.width:b+extend;
  if(hi<=lo)continue;
  for(const f of q.frame){
   const start=Math.max(lo,f.distance===0?lo:f.distance),end=Math.min(hi,f.distance+f.length>=q.length?hi:f.distance+f.length);
   if(end<=start)continue;
   const u=Math.cos(f.angle),v=-Math.sin(f.angle),w=road.width*z*.56+1,p=xy(f.a,view);
   const point=(d,side)=>({x:p.x+u*z*(d-f.distance)-side*v*w,y:p.y+v*z*(d-f.distance)+side*u*w});
   const A=point(start,-1),B=point(end,-1),C=point(end,1),D=point(start,1);
   c.moveTo(A.x,A.y);c.lineTo(B.x,B.y);c.lineTo(C.x,C.y);c.lineTo(D.x,D.y);c.closePath();
   if(end<hi&&hi-end>w/z){
    const e=xy(f.b,view);c.moveTo(e.x+w,e.y);c.arc(e.x,e.y,w,0,Math.PI*2);c.closePath();
   }
  }
 }
 c.clip();
}
function r17Carrier(plan,project,state,view,worldId,appearance=null,draft=null){
 let network;
 const override=r17Overrides(state),get=id=>draft?.ids.has(id)?draft.value:override?.get(id);
 const force=id=>{const value=get(id);return !!value&&value.surface!=='auto'};
 function carrier(ctx,record,kind,incident){
  if(kind!=='road'&&kind!=='junction'){
   const family=kind==='path'?'path':'bridge.'+(record.appearance??'wood');
   return nwAppearanceLayers(ctx,appearance,family,record.id,view,options=>nwDrawCarrier(ctx,record,kind,view,worldId,incident,options));
  }
  network??=r17Survey(plan,project);
  const crossing=kind==='junction';
  const arms=crossing?(incident?.length?incident:network.at(record.position)).filter(r=>r.incline!=='footRamp'&&!r.footpath):[];
  const road=crossing?arms.reduce((a,b)=>!a||a.width<b.width||a.width===b.width&&a.id>b.id?b:a,null):record;
  if(!road)return false;
  const q=network.survey(road),manual=get(road.id)??r17Default;
  const inTown=crossing?q.inside(lineDistance(record.position,road.points[0])<1e-5?0:q.length):q.all;
  const surface=manual.surface!=='auto'?manual.surface:inTown?q.urban:q.rural;
  const style={surface,weathering:manual.weathering,startJoin:q.startJoin,endJoin:q.endJoin};
  if(crossing)style.forRoad=r=>{
   const part=network.survey(r),v=get(r.id)??r17Default;
   const d=lineDistance(record.position,r.points[0])<1e-5?0:part.length;
   return {surface:v.surface!=='auto'?v.surface:part.inside(d)?part.urban:part.rural,
    weathering:v.weathering,startJoin:part.startJoin,endJoin:part.endJoin};
  };
  const draw=(options={})=>{
   if(manual.surface==='auto'&&Object.keys(options).length)return nwDrawCarrier(ctx,record,kind,view,worldId,incident,options);
   if(crossing)return r17Join(ctx,record,view,worldId,arms,style);
   const ok=r17Paint(ctx,record,view,worldId,style);
   if(!ok||manual.surface!=='auto'||q.all||!q.spans.length||q.urban===q.rural)return ok;
   const fade=Math.min(3,road.width*.54),isDetail=view.camera.zoom>=2;
   for(const [offset,alpha] of isDetail?[[fade,.21],[fade*.4,.36],[-fade*.28,.54],[-fade*.86,1]]:[[0,1]]){
    ctx.save();
    try{
     r17TownMask(ctx,view,q,road,offset);ctx.globalAlpha*=alpha;
     r17Paint(ctx,record,view,worldId,{...style,surface:q.urban});
    }finally{ctx.restore()}
   }
   return true;
  };
  return appearance?nwAppearanceLayers(ctx,appearance,'road',road.id,view,draw):draw();
 }
 carrier.force=force;
 return carrier;
}
// Use the actual renderer for selector swatches. One small preview per
// button, painted only when the popup is first used.
function r17Thumbnail(canvas,key){
 if(canvas.dataset.finish===key)return;
 const w=canvas.width=174,h=canvas.height=54,ctx=canvas.getContext('2d');
 const view={width:w,height:h,camera:{x:0,y:0,zoom:19}};
 const road={id:'sample',points:[{x:-10,y:-.6},{x:10,y:.6}],width:3.62};
 for(const [i,surface] of (key==='auto'?['track','gravel','cobbles','dressed']:[key]).entries()){
  ctx.save();
  if(key==='auto'){ctx.beginPath();ctx.rect(i*w/4,0,w/4+1,h);ctx.clip()}
  r17Paint(ctx,road,view,'preview',{surface,weathering:28});ctx.restore();
 }
 canvas.dataset.finish=key;
}
