import {nwTaggedDraft} from './settlement-character.js';
import {nwGreatSurvey} from './great-survey.js';
import {nwReadWaterways} from './waterways.js';
import {nwStreetHome} from './terraces.js';
import {nwStartGeneration} from './generation-foundation.js';
import {nwCreateStructureMeter,NW_LIMITS} from './engine/world-structure.js';
import {nwDiagnosticCodeIs} from './engine/world-diagnostic.js';
import {nwDiversityWord} from './engine/town-generator.js';
import {nwGeometryPathHitsPolygons,nwGeometryPolygonsContact,nwRoadLocateStation} from './engine/world-geometry.js';

export function nwFoundingRecipe(p){
 const {founding:f,baseVersion,...rest}=p;
 const base=nwReadWaterways({...rest,formatVersion:baseVersion});
 if(p.formatVersion!==18||!f||Object.getPrototypeOf(f)!==Object.prototype||
    Object.keys(f).sort().join()!=='locked,seed,target,x,y'||typeof f.locked!=='boolean'||
    !Number.isSafeInteger(f.target)||f.target<1||!Number.isSafeInteger(f.seed)||f.seed<0||f.seed>4294967295||
    ![f.x,f.y,f.seed].every(n=>Number.isFinite(n)&&!Object.is(n,-0))||Math.abs(f.x)>base.width/2||Math.abs(f.y)>base.height/2)
  throw Error('Choose a surveyed site, a positive whole building count and a whole settlement seed.');
 return Object.freeze({...base,formatVersion:18,baseVersion,founding:Object.freeze({...f})});
}
export function nwFoundingTerrain({founding,baseVersion,...p}){
 return nwReadWaterways({...p,formatVersion:baseVersion});
}

function nwFoundingBox(points){
 const x=points.map(p=>p.x),y=points.map(p=>p.y);
 return {minX:Math.min(...x),minY:Math.min(...y),maxX:Math.max(...x),maxY:Math.max(...y)};
}

// Keep physical footprints on the selected surface. Testing the full
// envelope catches narrow streams and enclosed rims between corners.
function nwStreetClearance(p,world,m){
 const obstacles=world.entities.map(e=>{
  const polygons=e.geometry.polygons,ring=polygons[0].outer;
  return {...nwFoundingBox(ring),polygons,rim:e.kind==='terrainBand'?[...ring,ring[0]]:null};
 });
 return outer=>{
  const box=nwFoundingBox(outer),shape=[{outer,holes:[]}];
  if(box.minX< -p.width/2||box.maxX>p.width/2||box.minY< -p.height/2||box.maxY>p.height/2)return false;
  for(const o of obstacles){
   m.spend();
   if(o.maxX<box.minX||o.maxY<box.minY||o.minX>box.maxX||o.minY>box.maxY)continue;
   if(o.rim?nwGeometryPathHitsPolygons(o.rim,0,shape,m):nwGeometryPolygonsContact(o.polygons,shape,m))return false;
  }
  return true;
 };
}

// A connected tree grows in a seeded local frame. A street may stop
// early at a bank. Each cell between streets can host only one lot.
function nwPlanFirstStreets(p,world){
 const f=p.founding,m=nwCreateStructureMeter(),clear=nwStreetClearance(p,world,m);
 const draw=(key,part)=>nwDiversityWord(f.seed,'roads',key,part)/4294967296;
 const angle=draw('origin','angle')*Math.PI/2;
 const links=[],taken=new Set(),visited=new Set();
 let count=0,reason='';
 function grow(pitch,turn){
  const u=Math.cos(turn),v=Math.sin(turn),width=pitch/4;
  const point=(x,y)=>({x:f.x+pitch*(u*x-v*y)||0,y:f.y+pitch*(v*x+u*y)||0});
  const key=(x,y)=>x+':'+y;
  const queue=[{x:0,y:0}];visited.add(key(0,0));
  for(let cursor=0;cursor<queue.length&&count<f.target;cursor++){
   const a=queue[cursor],label=key(a.x,a.y);
   const dirs=[[1,0],[0,1],[-1,0],[0,-1]].map(([dx,dy],i)=>({dx,dy,
    priority:draw(label,'order'+i)+(a.dx===dx&&a.dy===dy?.45:0)})).sort((a,b)=>b.priority-a.priority);
   for(const [i,{dx,dy}] of dirs.entries()){
    if(count>=f.target)break;
    const length=2+Math.floor(draw(label,'length'+i)*3);
    const pos=(t,n)=>point(a.x+(t*dx-n*dy)/pitch,a.y+(t*dy+n*dx)/pitch);
    const corners=(l,r,b,t)=>[pos(l,b),pos(r,b),pos(r,t),pos(l,t)];
    const lots=[];
    for(let j=0;j<length&&count+lots.length<f.target;j++){
     const x=a.x+j*dx,y=a.y+j*dy;
     if(visited.has(key(x+dx,y+dy))||!clear(corners(j*pitch-width/2-.1,(j+1)*pitch+width/2+.1,-width/2-.1,width/2+.1)))break;
     const first=draw(key(x,y),'side')<.5?1:-1;
     for(const sign of [first,-first]){
      const cell=key(2*x+dx-dy*sign,2*y+dy+dx*sign);
      if(taken.has(cell))continue;
      const distance=(j+.5)*pitch;
      const variation=k=>nwDiversityWord(f.seed,'parcels',cell,k)/4294967296;
      const half=pitch*(.294+.058*variation('width'));
      const near=width/2+.45,far=pitch-near-variation('depth')*(pitch-11)*.55;
      const outer=corners(distance-half,distance+half,sign>0?near:-far,sign>0?far:-near);
      if(!clear(corners(distance-half,distance+half,sign>0?0:-far,sign>0?far:0)))continue;
      const station={kind:'roadStation',distance,side:sign>0?'left':'right'};
      const rotation=Math.atan2((v*dx+u*dy)*sign,(u*dx-v*dy)*sign)||0;
      lots.push({cell,station,rotation,entry:pos(distance,(near+1.2)*sign),parcel:[{outer,holes:[]}],
       width:2*half,depth:far-near,style:nwDiversityWord(f.seed,'buildings',cell,'style')});
      if(count+lots.length>=f.target)break;
     }
    }
    if(!lots.length)continue;
    // Finish at the last occupied frontage and reserve through nodes.
    const steps=Math.ceil(lots.at(-1).station.distance/pitch);
    for(let j=1;j<=steps;j++)visited.add(key(a.x+j*dx,a.y+j*dy));
    const end={x:a.x+steps*dx,y:a.y+steps*dy,dx,dy};
    const points=[point(a.x,a.y),point(end.x,end.y)].map(q=>({...q,z:0}));
    for(const lot of lots){
     const {station,entry}=lot;
     const terminal=nwRoadLocateStation(points,station.distance,station.side,width,1e-6,m);
     if(typeof terminal==='string')throw Error('Could not locate the street entrance.');
     lot.path=[{...entry,z:0},{...terminal.point,z:0}];taken.add(lot.cell);
    }
    links.push({start:label,end:key(end.x,end.y),points,width,lots});
    count+=lots.length;queue.push(end);
    if(count*4>=NW_LIMITS.relations){reason='Native relationship capacity reached.';return;}
   }
  }
 }
 try{
  grow(14,angle);
  if(!count)grow(11,0);
 }catch(e){
  if(!nwDiagnosticCodeIs(e,'RESOURCE_EXHAUSTED'))throw e;
  reason='Street search reached the native work budget.';
 }
 return {links,count,reason};
}

export function nwFirstSettlement(base,p){
 const f=p.founding,site=nwGreatSurvey(base).sites.find(s=>s&&s.x===f.x&&s.y===f.y);
 if(!site)throw Error('Choose a clear square on the current survey.');
 const source=JSON.parse(new TextDecoder().decode(base.bytes)),initial=source.project.world;
 if(initial.relations.length||initial.entities.some(e=>!['terrainBand','waterBody'].includes(e.kind)))
  throw Error('Choose an uninhabited terrain draft.');
 const {links,count,reason}=nwPlanFirstStreets(p,initial);
 if(!count)throw Error(reason||'No safe street and lot fit here. Choose another survey square.');
 const pipeline=nwStartGeneration('landscape',p);
 function build(n){
  const allocation={...initial.allocation.namespaces[0]};
  const world={...initial,entities:initial.entities.slice(),relations:[],allocation:{...initial.allocation,namespaces:[allocation]}};
  function add(kind,geometry,payload){
   const id='e:'+allocation.namespace+':'+(++allocation.highWater);
   const e={id,kind,geometry,payload,origin:'generated'};world.entities.push(e);return e;
  }
  const owner=add('settlement',null,{}),nodes=new Map(),extent=[];
  let placed=0,streets=0;
  function node(k,position){
   if(!nodes.has(k))nodes.set(k,add('junction',{kind:'point',position},{}).id);
   return nodes.get(k);
  }
  for(const link of links){
   const {points,width,lots}=link;
   if(placed>=n)break;
   const startId=node(link.start,points[0]),endId=node(link.end,points[1]);
   const road=add('road',{kind:'path',interior:[]},{class:'ordinary',rights:'public',width,startId,endId});
   streets++;extent.push(...points);
   for(const lot of lots){
    if(placed>=n)break;
    nwStreetHome(world,{...lot,r:road},owner,lot.style);
    extent.push(...lot.parcel[0].outer);placed++;
   }
  }
  const bounds=nwFoundingBox(extent);
  const {minX:l,maxX:r,minY:b,maxY:t}=bounds;
  owner.geometry={kind:'area',z:0,polygons:[{outer:[{x:l,y:b},{x:r,y:b},{x:r,y:t},{x:l,y:t}],holes:[]}]};
  const {bytes,planning,view}=pipeline.admit({...source,project:{...source.project,world}});
  return {bytes,planning,plan:view.plan,placed,streets,bounds};
 }
 let room=NW_LIMITS.entities-initial.entities.length-2,limit=0;
 for(const link of links){
  room-=2;
  const n=Math.min(link.lots.length,Math.floor(room/3),Math.floor(NW_LIMITS.relations/4)-limit);
  if(n<=0)break;
  room-=3*n;limit+=n;
  if(n<link.lots.length)break;
 }
 let lo=1,hi=limit,fit;
 while(lo<=hi){
  const n=hi===limit?hi:Math.floor((lo+hi)/2);
  try{fit=build(n);lo=n+1;}
  catch(e){
   if(!nwDiagnosticCodeIs(e,'RESOURCE_EXHAUSTED'))throw e;
   hi=n-1;
  }
 }
 if(!fit)throw Error('Native capacity is insufficient for this site. Choose a simpler landscape.');
 const {bytes,planning,plan,placed,streets,bounds}=fit;
 const why=placed===f.target?'':placed<limit?'Native validation work budget reached.':limit<count?'Native map capacity reached.':
  reason||'The street search found no more connected lots here. Try a different seed or site.';
 const founding={x:f.x,y:f.y,height:site.height,requested:f.target,placed,streets,bounds,reason:why};
 return nwTaggedDraft({...base,bytes,planning,plan,recipe:p,summary:{...base.summary,founding,properties:placed,requestedProperties:f.target,
  seeds:{...base.summary.seeds,civilization:f.seed}}});
}
