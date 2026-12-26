import {nwGrowthField,nwAssignQuarters} from './living-kingdom.js';
import {nwKingdomFrontage,nwChooseHearts} from './kingdom.js';
import {nwFrontageScore} from './land-survey.js';
import {nwReserveProperties} from './planning-ground.js';
// RT-06. Reserve administrative land only on the fresh route's level approaches.
import {nwSurveyTerrain} from './topography.js';
import {nwCreateStructureMeter} from './engine/world-structure.js';
import {nwRoadCentreline,nwGeometryPathHitsPolygons} from './engine/world-geometry.js';

export const NW_SITING=['lowland','highland','defensive','waterfront','valley','mountainside','summit','distributed'];
const step=10;
function square({x,y}){
 return [{x,y},{x:x+step,y},{x:x+step,y:y+step},{x,y:y+step}];
}
// Cancel shared edges, then remove straight vertices. Growth forbids pinches and holes.
function boundary(cells){
 const edges=new Map(),key=p=>p.x+','+p.y;
 for(const c of cells){
  const ring=square(c);
  ring.forEach((a,i)=>{
   const b=ring[(i+1)%4],id=key(a)+'/'+key(b);
   if(!edges.delete(key(b)+'/'+key(a)))edges.set(id,[a,b]);
  });
 }
 const links=new Map([...edges.values()].map(([a,b])=>[key(a),b]));
 let v=edges.values().next().value[0];
 const path=[];
 for(let i=0;i<edges.size;i++){path.push(v);v=links.get(key(v));}
 const outer=path.filter((b,i)=>{
  const a=path[(i+path.length-1)%path.length],c=path[(i+1)%path.length];
  return a.x!==c.x&&a.y!==c.y;
 });
 return {outer,holes:[]};
}

function grow(seed,patch,m,shore,p){
 const field=p.growth?nwGrowthField(seed,patch,p):null;
 const key=(x,y)=>x+','+y;
 const land=new Map(patch.map(c=>[key(c.x,c.y),c])),taken=new Set(),front=new Set(),cells=[];
 const around=[1,1,0,-1,-1,-1,0,1];
 function neighbors(c){
  return Array.from({length:8},(_,i)=>land.get(key(c.x+step*around[i],c.y+step*around[(i+6)%8])));
 }
 function add(c){
  taken.add(c);cells.push(c);front.delete(c);
  neighbors(c).forEach((n,i)=>{if(!(i%2)&&n&&!taken.has(n))front.add(n);});
 }
 add(seed);
 while(cells.length<40){
  let best=null,score=-Infinity;
  for(const c of front){
   m.spend();
   const near=neighbors(c).map(n=>taken.has(n));
   if(near.filter((v,i)=>v&&!near[(i+1)%8]).length!==1)continue;
   const neighborsTaken=near.filter(Boolean).length;
   const value=field?field(c,neighborsTaken)-(shore ? .7*(c.waterSteps??30):0):
    neighborsTaken-Math.hypot(c.x-seed.x,c.y-seed.y)/step-.25*c.roadSteps-(shore?2*(c.waterSteps??30):0);
   if(value>score){best=c;score=value;}
  }
  if(!best)break;
  add(best);
 }
 return cells;
}

export function nwHighGround(project,p,scope=null,ground=null){
 const world=project.world,entities=new Map(world.entities.map(e=>[e.id,e])),m=nwCreateStructureMeter();
 const options=[],fronts=[],mode=p.siting;
 if(mode==='waterfront'&&!world.entities.some(e=>e.kind==='waterBody'))throw Error('Waterfront needs a landscape with water.');
 for(const road of world.entities){
  if(road.kind!=='road'||road.payload.class!=='ordinary'||scope&&!scope.roads.has(road.id))continue;
  const ps=nwRoadCentreline(road,entities);
  let a=ps[0],b=ps[1];
  for(let i=2;i<ps.length;i++)if(Math.hypot(ps[i].x-ps[i-1].x,ps[i].y-ps[i-1].y)>Math.hypot(b.x-a.x,b.y-a.y)){a=ps[i-1];b=ps[i];}
  const x=scope?.anchor?.x??(a.x+b.x)/2,y=scope?.anchor?.y??(a.y+b.y)/2;
  const survey=nwSurveyTerrain(scope?.survey??project,{x:Math.round(x/step)*step-100,y:Math.round(y/step)*step-100,size:step,cols:20,rows:20},m,ground);
  const {cells,patches}=survey;
  // A ramp may appear in the general reach survey. Require a shared side with
  // a dry, rim-free cell touched by this particular ordinary road instead.
  const access=new Set();
  const allowed=scope?.inside?new Set(cells.filter(c=>c.kind==='clear'&&scope.inside([{outer:square(c),holes:[]}],m))):null;
  cells.forEach((c,i)=>{
   if(!c.road||c.rim||c.water||!nwGeometryPathHitsPolygons(ps,road.payload.width/2,[{outer:square(c),holes:[]}],m))return;
   for(const j of [i-1,i+1,i-20,i+20]){
    const d=cells[j];
    if((!allowed||allowed.has(d))&&d?.kind==='clear'&&d.bandId===c.bandId&&Math.abs(c.x-d.x)<=step)access.add(d);
   }
  });
  if(p.hearts)nwKingdomFrontage(fronts,survey,access,allowed,road,p,x,y,m);
  for(const patch of patches){
   const seeds=[...access].filter(c=>c.patch===patch.id);
   if(!seeds.length)continue;
   const score=c=>nwFrontageScore(c,p,patch,x,y);
   seeds.sort((a,b)=>score(b)-score(a));
   // A level road can bisect a large shelf without splitting its connected
   // patch. Consider the far frontage too, leaving room for a second district.
   const first=seeds[0],far=seeds.find(c=>Math.hypot(c.x-first.x,c.y-first.y)>=70);
   for(const seed of far&&(p.target>40||p.growth?.satellites)?[first,far]:[first]){
    const land=grow(seed,cells.filter(c=>c.patch===patch.id&&(!allowed||allowed.has(c))),m,mode==='waterfront',p);
    const shore=mode==='waterfront'?Math.min(...land.map(c=>c.waterSteps??30)):30;
    const frontage=Math.min(12,seeds.length)*(p.travel==='road'?1:.5);
    options.push({seed,land,score:score(seed)+.5*Math.min(p.target,land.length)+frontage+150/shore,road});
   }
  }
 }
 const districts=[],used=new Set(),levels=new Set();
 const requested=p.growth?.satellites??0;
 // Give founding districts at least twelve squares each before reserving
 // outlying frontage. Reuse any unspent allowance on the next legal site.
 const coreCount=p.hearts?.length??1;
 const allowance=Math.min(requested*14,Math.max(0,p.target-12*coreCount),Math.floor(p.target*.4));
 let remaining=p.target,outlying=0;
 if(p.hearts){
  for(const d of nwChooseHearts(fronts,allowance?{...p,target:p.target-allowance}:p,m,(...args)=>grow(...args,p),boundary,used)){
   districts.push(d);levels.add(d.height*1000);remaining-=d.sites;
  }
 }
 while(remaining&&options.length&&districts.length<6){
  const seeking=districts.length>=coreCount&&outlying<requested&&remaining>=6;
  const distance=o=>Math.min(...districts.map(d=>Math.hypot(d.center.x-o.seed.x-5,d.center.y-o.seed.y-5)));
  const remote=o=>seeking&&distance(o)>=80&&o.land.length>=6;
  const rank=o=>{
   if(remote(o))return 10000+o.score+Math.min(180,distance(o));
   const center=districts[0]?.center;
   if(p.hearts){
    const influence=Math.max(...districts.filter(d=>d.heart).map(d=>d.heart.strength/(1+Math.hypot(d.center.x-o.seed.x,d.center.y-o.seed.y)/70)));
    return o.score+influence;
   }
   const need=Math.ceil(remaining/(6-districts.length));
   const pressure=districts.length?Math.max(0,need-o.land.length)*5:0;
   return o.score-pressure+(mode==='distributed'&&!levels.has(o.seed.heightMm)?150:0)-
    (center&&mode!=='distributed'?Math.hypot(o.seed.x-center.x,o.seed.y-center.y)/12:0);
  };
  options.sort((a,b)=>rank(b)-rank(a));
  const choice=options.shift(),{land,seed,road}=choice;
  const satellite=remote(choice);
  const limit=satellite?Math.min(24,Math.ceil(remaining/(requested-outlying))):
   !districts.length&&allowance?Math.min(40,p.target-allowance):mode==='distributed'?Math.ceil(p.target/3):remaining;
  const accepted=[];
  for(const c of land.slice(0,Math.min(limit,remaining))){
   if(used.has(c.x+','+c.y))break;
   accepted.push(c);
  }
  if(!accepted.length||satellite&&accepted.length<6)continue;
  if(satellite)outlying++;
  if(accepted.length<Math.min(4,remaining)&&options.some(o=>o.land.length>=4&&!used.has(o.seed.x+','+o.seed.y)))continue;
  for(const c of accepted)for(const dx of [-10,0,10])for(const dy of [-10,0,10])used.add((c.x+dx)+','+(c.y+dy));
  const water=Math.min(...accepted.map(c=>c.waterSteps??Infinity));
  const height=seed.heightMm/1000;
  levels.add(seed.heightMm);remaining-=accepted.length;
  districts.push({...(satellite?{satellite:true}:{}),center:{x:seed.x+5,y:seed.y+5},height,sites:accepted.length,polygon:boundary(accepted),
   approach:road.payload.width,waterSteps:Number.isFinite(water)?water:null,
   role:!districts.length?'Center':water<=2?'Waterside':seed.defensive?'Lookout':p.travel==='road'?'Market':'Trailhead'});
 }
 if(p.hearts)for(const d of districts){
  const pull=a=>a.heart.strength/(1+Math.hypot(d.center.x-a.center.x,d.center.y-a.center.y)/70);
  d.influence=d.heart?.index??districts.filter(a=>a.heart).sort((a,b)=>pull(b)-pull(a))[0].heart.index;
 }
 if(!districts.length)throw Error(scope?'No clear level frontage here. Select an unlocked region or choose another site.':'No level approach has clear land. Try a longer landscape or a different route.');
 if(p.growth)nwAssignQuarters(districts,p);
 if(scope?.region)return {districts,levels:levels.size,sites:p.target-remaining,shortfall:remaining};
 nwReserveProperties(world,p.homes??0,1+districts.length,districts.length);
 const allocation=world.allocation.namespaces[0],id=()=>'e:'+allocation.namespace+':'+(++allocation.highWater);
 const area=(kind,polygons,payload)=>{
  const e={id:id(),kind,origin:'generated',geometry:{kind:'area',z:0,polygons},payload};
  world.entities.push(e);return e.id;
 };
 const owner=area('settlement',districts.map(d=>d.polygon),{});
 for(const d of districts){
  const sourceId=area('region',[d.polygon],{role:'conceptual'});
  world.relations.push({id:id(),kind:'admin-owner',sourceId,targetId:owner,payload:{}});
 }
 return {districts,levels:levels.size,sites:p.target-remaining,shortfall:remaining};
}

export function nwDrawDistricts(ctx,settlement,camera,w,h){
 const x=v=>w/2+(v.x-camera.x)*camera.zoom,y=v=>h/2-(v.y-camera.y)*camera.zoom;
 ctx.save();
 const size=Math.max(6,Math.min(18,w/105));
 for(const [i,d] of settlement.districts.entries()){
  ctx.beginPath();
  for(const v of d.polygon.outer)ctx.lineTo(x(v),y(v));
  ctx.closePath();ctx.fillStyle=i?'#08645caa':'#dc8b14c9';ctx.fill();
  ctx.strokeStyle=i?'#063c37':'#743410';ctx.lineWidth=2;ctx.stroke();
 }
 for(const [i,d] of [...settlement.districts.entries()].reverse()){
  const a=x(d.center),b=y(d.center);
  ctx.beginPath();ctx.arc(a,b,size,0,2*Math.PI);ctx.fillStyle=i?'#103e39':'#823809';ctx.fill();
  ctx.strokeStyle='#fff5d2';ctx.lineWidth=2;ctx.stroke();
  ctx.font='bold '+size*1.25+'px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#fff8e4';ctx.fillText(String(i+1),a,b);
 }
 ctx.restore();
}
