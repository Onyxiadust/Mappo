// RU-05. Branch from a known connected spine. Survey before reserving
// frontage, then send the complete result through normal native admission.
import {nwRoadCentreline,nwGeometrySegmentsNear,nwValidateRoadCorridorContact,nwRoadTerminalDegrees,nwValidateGeometry} from './engine/world-geometry.js';
import {nwWaterCorridorOverlaps} from './engine/world-water.js';
import {nwCreateStructureMeter} from './engine/world-structure.js';
import {nwPlanCapacity} from './planning-ground.js';

const nwGates={north:[0,1],east:[1,0],south:[0,-1],west:[-1,0]};
export function nwRoadCharter(value,p){
 if(!p.hearts?.length||!value||typeof value!=='object'||Object.keys(value).length!==3||
  !['layout','water','exits'].every(k=>Object.hasOwn(value,k))||!['direct','organic'].includes(value.layout)||
  !['dry','auto','bridge'].includes(value.water)||!Array.isArray(value.exits)||value.exits.length>4||
  new Set(value.exits).size!==value.exits.length||![...value.exits].every(k=>typeof k==='string'&&Object.hasOwn(nwGates,k)))
  throw Error('Choose settlement hearts, road layout, crossing policy and distinct exits.');
 return Object.freeze({layout:value.layout,water:value.water,exits:Object.freeze(Object.keys(nwGates).filter(k=>value.exits.includes(k)))});
}

export function nwApproachMiss(message){
 return Object.assign(Error(message),{approachMiss:true});
}

function nwRoadReach(a,b){return Math.hypot(b.x-a.x,b.y-a.y);}
function nwRoadShift(a,x,y){return {x:a.x+x||0,y:a.y+y||0,z:0};}
function nwRoadBetween(a,b,t){return nwRoadShift(a,(b.x-a.x)*t,(b.y-a.y)*t);}

// Cheap screening only. The exact corridor, deck and terrain checks below
// apply to every accepted branch, including both sides of each bend.
function nwRoadCrosses(a,b,c,d){
 const det=(p,q,r)=>(q.x-p.x)*(r.y-p.y)-(q.y-p.y)*(r.x-p.x);
 return det(a,b,c)*det(a,b,d)<0&&det(c,d,a)*det(c,d,b)<0;
}
function nwRoadEdges(bodies){
 return bodies.flatMap(e=>e.geometry.polygons.flatMap(p=>[p.outer,...p.holes].flatMap(r=>r.map((a,i)=>{
  const b=r[(i+1)%r.length];
  return {a,b,x:Math.min(a.x,b.x),y:Math.min(a.y,b.y),r:Math.max(a.x,b.x),t:Math.max(a.y,b.y)};
 }))));
}
function nwRoadCut(a,b,edges,m){
 const x=Math.min(a.x,b.x),y=Math.min(a.y,b.y),r=Math.max(a.x,b.x),t=Math.max(a.y,b.y);
 for(const e of edges){
  m.spend();
  if(e.x<=r&&e.r>=x&&e.y<=t&&e.t>=y&&nwRoadCrosses(a,b,e.a,e.b))return true;
 }
 return false;
}

// Prefix and suffix overlap are monotone even on a meandering channel.
// Locate the first and last full-width contact, then keep both ends dry.
export function nwRoadDeck(a,b,width,water,m){
 const wet=(p,q)=>water.some(e=>nwWaterCorridorOverlaps([p,q],width/2,e.geometry.polygons,m));
 if(!wet(a,b))return null;
 const length=nwRoadReach(a,b);
 function dryRun(p,q){
  let lo=0,hi=1;
  for(let i=0;i<16;i++){
   const mid=(lo+hi)/2;
   if(wet(p,nwRoadBetween(p,q,mid)))hi=mid;else lo=mid;
  }
  return lo*length-2;
 }
 const fromDistance=dryRun(a,b),toDistance=length-dryRun(b,a);
 if(fromDistance<width||length-toDistance<width||toDistance-fromDistance>120)return false;
 return {fromDistance,toDistance};
}

function nwKingsRoads(project,p,ground,scope=null,attempt=0){
 const {world}=project,{arteries,hearts}=p,organic=arteries.layout==='organic';
 const m=nwCreateStructureMeter(),rims=nwRoadEdges(ground.bands),banks=nwRoadEdges(ground.water);
 const base=new Map(world.entities.map(e=>[e.id,e]));
 const ids=new Set();
 for(const e of world.entities)if(e.kind==='road'&&e.payload.rights==='public'&&(!scope||scope.roads.has(e.id))){
  ids.add(e.payload.startId);ids.add(e.payload.endId);
 }
 // A new branch must join the same public component as the other
 // hearts, even when the open map contains disconnected road systems.
 if(scope){
  const connected=new Set(),edges=new Map();
  for(const e of world.entities)if(e.kind==='road'&&e.payload.rights==='public'){
   m.spend();const {startId:a,endId:b}=e.payload;
   for(const [u,v] of [[a,b],[b,a]]){
    if(scope.blocked.has(e.id))ids.delete(u);
    if(!edges.has(u))edges.set(u,[]);
    edges.get(u).push(v);
   }
  }
  const first=base.get(scope.roads.values().next().value);
  connected.add(first.payload.startId);
  for(const u of connected)for(const v of edges.get(u)??[]){m.spend();connected.add(v);}
  for(const id of ids)if(!connected.has(id))ids.delete(id);
 }
 const sources=[...ids].filter(id=>!scope?.blocked.has(id)).map(id=>{
  const a=base.get(id).geometry.position;
  return {id,a,height:ground.terrain.surface({x:a.x,y:a.y},m).heightMm/1000};
 }).filter(s=>!scope?.anchor||nwRoadReach(s.a,scope.anchor)<90);
 if(!sources.length)throw Error('A public approach with a free junction is required.');
 if(arteries.water==='bridge'&&!banks.length)throw Error('A bridge needs water. Choose a water formation or allow dry routes.');
 const extents=k=>[Math.min(...sources.map(s=>s.a[k]))-90,Math.max(...sources.map(s=>s.a[k]))+90];
 const [west,east]=extents('x'),[south,north]=extents('y');
 const branches=[],frontage=[],used=new Set();
 const seed=p.civilizationSeed??p.seed;
 const bearings=24;
 const candidates=[];
 for(const s of sources){
  for(let j=0;j<bearings;j++){
   const angle=Math.PI*2*j/bearings,dx=Math.cos(angle),dy=Math.sin(angle);
   for(const length of [30,62,104,165,245,360,520,720]){
    const b=nwRoadShift(s.a,dx*length,dy*length);
    if(scope?.anchor&&nwRoadReach(b,scope.anchor)>90)continue;
    if(Math.max(Math.abs(b.x),Math.abs(b.y))>99750)continue;
    if(nwRoadCut(s.a,b,rims,m))break;
    const wet=nwRoadCut(s.a,b,banks,m);
    if((!wet&&length>165)||(wet&&arteries.water==='dry'))continue;
    candidates.push({...s,b,j,dx,dy,length,wet});
   }
  }
 }
 // Reserve room on at least one side of each proposed street. A street
 // alone can pass geometry checks but leave no site for its civic entrance.
 function room(q,c){
  const {b}=q,length=nwRoadReach(b,c);
  const dx=(c.x-b.x)/length,dy=(c.y-b.y)/length;
  for(const k of [1,-1]){
   const v=nwRoadShift(nwRoadBetween(b,c,.5),-dy*k*15,dx*k*15);
   if(ground.wetAt(v,m))continue;
   const corners=[[-11,-11],[11,-11],[11,11],[-11,11]].map(([x,y])=>nwRoadShift(v,x,y));
   if(corners.some((a,i)=>nwRoadCut(a,corners[(i+1)%4],rims,m)||nwRoadCut(a,corners[(i+1)%4],banks,m)))continue;
   if(nwRoadCut(b,v,rims,m))continue;
   if(world.entities.some(e=>{
    m.spend();
    if(e.kind!=='road')return false;
    const line=nwRoadCentreline(e,base);
    return line.slice(1).some((u,i)=>nwGeometrySegmentsNear(line[i],u,v,v,11+e.payload.width/2,m));
   }))continue;
   return true;
  }
  return false;
 }
 function stage(q,c,width,gate,index){
  const {a,b,id}=q,added=[],ns=world.allocation.namespaces[0];
  function record(kind,geometry,payload){
   const next='e:'+ns.namespace+':'+(ns.highWater+added.length+1);
   added.push({id:next,kind,geometry,payload,origin:'generated'});return next;
  }
  const bend=organic&&!q.wet?nwRoadShift(nwRoadBetween(a,b,.48),-q.dy*q.turn,q.dx*q.turn):null;
  const points=bend?[a,bend,b]:[a,b];
  const wet=(ps,r)=>ground.water.some(e=>nwWaterCorridorOverlaps(ps,r,e.geometry.polygons,m));
  if(ground.wetAt(b,m)||c&&wet([b,c],1.8)||!q.wet&&wet(points,width/2))return;
  if(c&&(!room(q,c)||scope?.anchor&&nwRoadReach(c,scope.anchor)>90))return;
  const deck=q.wet?nwRoadDeck(a,b,width,ground.water,m):null;
  if(q.wet&&!deck)return;
  const node=v=>record('junction',{kind:'point',position:v},{});
  const road=(startId,endId,interior,width)=>record('road',{kind:'path',interior},{class:'ordinary',rights:'public',startId,endId,width});
  const end=node(b),main=road(id,end,points.slice(1,-1),width);
  if(deck)record('bridgeSpan',{kind:'carrierIntervals',intervals:[{carrierId:main,...deck}]},{name:'Royal crossing',deckWidth:width});
  const street=c?road(end,node(c),[],3.6):null;
  const trial={...project,world:{...world,entities:world.entities.concat(added),allocation:{...world.allocation,namespaces:[{...ns,highWater:ns.highWater+added.length}]}}};
  const es=new Map(trial.world.entities.map(e=>[e.id,e])),degrees=nwRoadTerminalDegrees(es,m);
  try{
   for(const e of added)if(e.kind==='road'){
    const ps=nwRoadCentreline(e,es);
    if(scope&&!scope.clearRoad(ps,e.payload.width/2,m))return;
    for(const r of trial.world.entities)if(r.kind==='road'&&r!==e)nwValidateRoadCorridorContact(e,r,es,m,degrees);
   }
   nwValidateGeometry(trial,m);
  }catch(error){
   if(error.diagnostic?.code==='GEOMETRIC_CONFLICT')return;
   throw error;
  }
  nwPlanCapacity(world,added.length,0,'Royal roads');
  for(const e of added)base.set(e.id,e);
  world.entities.push(...added);ns.highWater+=added.length;
  if(street)frontage[index]=street;
  branches.push({heart:index,gate,height:q.height,width,points,street:c?[b,c]:null,deck});
  used.add(id);
  return true;
 }
 function extend(index,gate=null){
  const h=hearts[index],width=gate?5.4:Math.round((4+h.strength/100)*10)/10;
  const compass=gate?nwGates[gate]:null;
  const pin=h?.position?{x:west+(east-west)*h.position[0]/100,y:north-(north-south)*h.position[1]/100}:null;
  const requireWet=arteries.water==='bridge'&&!branches.some(b=>b.deck);
  const ranked=[];
  for(const q of candidates){
   m.spend();
   if((requireWet&&!q.wet)||(compass&&q.dx*compass[0]+q.dy*compass[1]<.92))continue;
   const spacing=Math.min(120,...branches.map(r=>nwRoadReach(r.points.at(-1),q.b)));
   if(spacing<48)continue;
   const high=q.height/Math.max(1,p.rise*p.levels);
   const bias=gate?0:({market:q.wet?110:-high*50,castle:high*270,temple:high*130,green:0,hall:0,crossroads:q.wet?60:0})[h.kind];
   const variety=(Math.imul((seed^Math.imul((index??4)+1,7853)^Math.imul(q.j+1,353))>>>0,2654435761)>>>0)/4294967296;
   const travel=pin?nwRoadReach(pin,q.b)*1.5:0;
   const outward=compass?((q.b.x-(west+east)/2)*compass[0]+(q.b.y-(south+north)/2)*compass[1])*.5:0;
   const score=bias/(1+attempt*.75)+outward-travel+spacing*.38-Math.abs(q.length-(gate?140:70))*.21-(q.wet?30:0)-(used.has(q.id)?65:0)+variety*(13+attempt*19);
   ranked.push({...q,score,turn:(variety<.5?-1:1)*Math.min(12,q.length*.12)});
  }
  ranked.sort((a,b)=>b.score-a.score);
  for(const q of ranked.slice(0,96)){
   if(gate){if(stage(q,null,width,gate,null))return;continue;}
   const angle=Math.atan2(q.dy,q.dx);
   const turns=organic?[.72,-.72,1.45,-1.45,0]:[0,Math.PI/2,-Math.PI/2];
   for(const turn of [...turns.slice(attempt),...turns.slice(0,attempt)]){
    const len=44+h.strength*.16,c=nwRoadShift(q.b,Math.cos(angle+turn)*len,Math.sin(angle+turn)*len);
    if(nwRoadCut(q.b,c,rims,m))continue;
    if(stage(q,c,width,null,index))return;
   }
  }
  throw nwApproachMiss(requireWet?'No supported level bridge found. Try a different water seed or automatic crossings.':'No clear route to '+(gate?gate+' exit':'heart '+(index+1))+'. Try fewer exits or another layout.');
 }
 for(const [i] of [...hearts.entries()].sort((a,b)=>Number(!!b[1].position)-Number(!!a[1].position)||a[0]-b[0]))extend(i);
 for(const gate of arteries.exits)extend(null,gate);
 return {branches,frontage};
}

// Retry a different heading only on a siting miss. Never relax the grade,
// crossing policy, protection rules or native work/geometry constraints.
export function nwRouteHearts(project,p,ground,scope,place){
 const w=project.world;
 for(let attempt=0;attempt<3;attempt++){
  const trial={...project,world:{...w,entities:w.entities.slice(),relations:w.relations.slice(),allocation:structuredClone(w.allocation)}};
  try{
   const roads=nwKingsRoads(trial,p,ground,scope,attempt);
   const next=scope?{...scope,roads:new Set(roads.frontage),
    survey:{...trial,world:{...trial.world,entities:scope.survey.world.entities.concat(trial.world.entities.slice(w.entities.length))}}}:null;
   const result=place(trial,{...p,frontage:roads.frontage},ground,next);
   Object.assign(w,trial.world);
   return {...result,roads};
  }catch(error){
   if(attempt===2||!error.approachMiss||error.diagnostic)throw error;
  }
 }
}

export function nwKingsPanel(side,make,select,prefix,change){
 const layout=select(side,prefix+'-arteries','The King’s Roads',[['off','Existing approaches'],['organic','Organic approaches'],['direct','Direct approaches']]);
 const box=make(side,'div',prefix+'-roads');
 const water=select(box,prefix+'-crossings','Water crossings',[['auto','Automatic bridges'],['dry','Keep roads dry'],['bridge','Require a bridge']]);
 const exits=Object.keys(nwGates).map(key=>{
  const label=make(box,'label',null,null,'check'),e=make(label,'input',prefix+'-exit-'+key);
  e.type='checkbox';label.append(key[0].toUpperCase()+key.slice(1)+' exit');
  e.onchange=()=>change();return {e,key};
 });
 make(box,'p',null,'One approach and local street per heart. Exits add roads heading out in the chosen directions. Bridges need level ground and dry banks.','hint');
 box.hidden=true;
 layout.onchange=()=>{box.hidden=layout.value==='off';change(!box.hidden);};
 water.onchange=()=>change();
 return {
  read(){
   return layout.value==='off'?{}:{arteries:{layout:layout.value,water:water.value,exits:exits.filter(x=>x.e.checked).map(x=>x.key)}};
  },
  load(v){
   layout.value=v?.layout??'off';water.value=v?.water??'auto';box.hidden=!v;
   for(const {key,e} of exits)e.checked=v?.exits.includes(key)??false;
  }
 };
}

export function nwKingsReport(branches){
 const joins=branches.filter(b=>b.street).length,gates=branches.length-joins,bridges=branches.filter(b=>b.deck).length;
 return joins+' linked '+(joins===1?'heart':'hearts')+' · '+gates+' '+(gates===1?'exit':'exits')+' · '+bridges+' '+(bridges===1?'bridge':'bridges');
}

export function nwKingsTrace(ctx,branches,camera,w,h){
 if(!branches)return;
 const screen=v=>[w/2+(v.x-camera.x)*camera.zoom,h/2-(v.y-camera.y)*camera.zoom];
 ctx.save();
 function line(ps,color,width){
  ctx.beginPath();for(const v of ps)ctx.lineTo(...screen(v));
  ctx.lineWidth=width;ctx.strokeStyle=color;ctx.stroke();
 }
 for(const b of branches){
  line(b.points,b.gate?'#6c4c92':'#b5541d',6);
  if(b.street)line(b.street,'#13746b',5);
  if(b.deck)line(nwKingsSpan(b),'#f4c643',8);
  if(b.gate){
   const [x,y]=screen(b.points.at(-1));
   ctx.fillStyle='#443459';ctx.beginPath();ctx.arc(x,y,17,0,Math.PI*2);ctx.fill();
   ctx.fillStyle='#fff';ctx.font='bold 20px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';
   ctx.fillText(b.gate[0].toUpperCase(),x,y);
  }
 }
 ctx.restore();
}

export function nwKingsSpan(b){
 const [a,z]=b.points;
 return [b.deck.fromDistance,b.deck.toDistance].map(v=>nwRoadBetween(a,z,v/nwRoadReach(a,z)));
}
