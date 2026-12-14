import { NwDiagnosticError,nwRequireIndependentVerification } from './world-diagnostic.js';
// NW-02 A: native seeded town generation. No Schema 11 model or adapter.
// Entropy is supplied by a future trusted host; no accepted-world mutation.
import { nwEmptyProject,nwPlanAddresses,nwCreateStructureMeter } from './world-structure.js';
import { nwValidateRelationships } from './world-relationships.js';

export const NW_GENERATOR_VERSION=1;
export const NW_TOWN_PRESETS=Object.freeze({
 small:Object.freeze({rows:1,columns:2}),
 medium:Object.freeze({rows:2,columns:3}),
 large:Object.freeze({rows:3,columns:4})
});
function nwGenFail(message,code='INVALID_INPUT'){throw new NwDiagnosticError(code,'Native town generator: '+message,{},'generation');}
function nwGenInputs(input){
 if(!input||typeof input!=='object'||Object.getPrototypeOf(input)!==Object.prototype)nwGenFail('input record');
 const keys=['seed','preset','name','worldNamespace','allocationNamespace'];if(Object.hasOwn(input,'mode'))keys.push('mode');
 if(Reflect.ownKeys(input).length!==keys.length)nwGenFail('input keys');
 for(const key of keys){const d=Object.getOwnPropertyDescriptor(input,key);if(!d||!Object.hasOwn(d,'value')||!d.enumerable)nwGenFail('input field '+key);}
 if(!Number.isSafeInteger(input.seed)||input.seed<0||input.seed>0xffffffff||Object.is(input.seed,-0))nwGenFail('seed must be uint32');
 if(typeof input.preset!=='string'||!Object.hasOwn(NW_TOWN_PRESETS,input.preset))nwGenFail('unsupported preset','UNSUPPORTED_CAPABILITY');
 if(Object.hasOwn(input,'mode')&&!['city','roads-only'].includes(input.mode))nwGenFail('unsupported generation mode','UNSUPPORTED_CAPABILITY');
 return input;
}
function nwGenRandom(seed){
 // Fixed unsigned 32-bit integer recurrence; no platform entropy, time,
 // sorting ties or floating-point random comparisons.
 let state=seed>>>0;
 return (lo,hi)=>{
  state=(Math.imul(state,1664525)+1013904223)>>>0;
  return lo+(state%(hi-lo+1));
 };
}
function nwGenXY(x,y){return {x,y};}
function nwGenXYZ(x,y){return {x,y,z:0};}
function nwGenRect(x,y,w,h){return [nwGenXY(x,y),nwGenXY(x+w,y),nwGenXY(x+w,y+h),nwGenXY(x,y+h)];}
function nwGenArea(x,y,w,h){return {kind:'area',z:0,polygons:[{outer:nwGenRect(x,y,w,h),holes:[]}]};}
function nwGenKey(...parts){return parts.join(':');}

// RDV-02. Version 2 is an internal candidate. The host still calls Classic.
// Draw by logical address, never array index, assigned ID or mutable cursor.
// Delimiters are excluded from each field so keys cannot alias across layers.
export const NW_DIVERSITY_VERSION=2;
export function nwDiversityWord(seed,layer,key,attribute){
 if(!Number.isSafeInteger(seed)||seed<0||seed>0xffffffff||Object.is(seed,-0))nwGenFail('seed must be uint32');
 if(!['roads','parcels','buildings','districts'].includes(layer))nwGenFail('unknown seed layer');
 for(const part of [key,attribute]){
  if(typeof part!=='string'||part.length>128||!/^[A-Za-z0-9:._/-]+$/.test(part))nwGenFail('invalid draw key');
 }
 // FNV-1a over bounded ASCII with a final avalanche (MurmurHash3 fmix32).
 let h=(seed^0x811c9dc5)>>>0;
 const address='v2|'+layer+'|'+key+'|'+attribute;
 for(let i=0;i<address.length;i++)h=Math.imul(h^address.charCodeAt(i),0x01000193);
 h=Math.imul(h^(h>>>16),0x85ebca6b);
 h=Math.imul(h^(h>>>13),0xc2b2ae35);
 return (h^(h>>>16))>>>0;
}
export function nwGenerateDiverseTown(input,m=nwCreateStructureMeter()){
 return nwGenerateGrid(input,m,NW_DIVERSITY_VERSION);
}

// Bounded topology: parallel 48m street segments, connected by one spine.
// Every address allocated from stable logical role keys in one detached plan.
// Every occupied building has an independent land parcel and real access path.
// A generated result is checked by the independent native validation entry
// point before it is returned; it is not a host adoption receipt.
export function nwGenerateTown(input,m=nwCreateStructureMeter()){
 return nwGenerateGrid(input,m,NW_GENERATOR_VERSION);
}
// RDV-05–08. Allocate potential addresses before drawing the service grid.
// No settlement plan or draw state enters the archive.
export function nwGenerateSettlement(input,settings,m=nwCreateStructureMeter()){
 const {seed,preset,mode='city'}=nwGenInputs(input);
 if(mode!=='city')nwGenFail('settlement planning requires city mode');
 const keys=['target','centers','density','direction','openPercent'];
 if(!settings||Object.getPrototypeOf(settings)!==Object.prototype||Reflect.ownKeys(settings).length!==keys.length)nwGenFail('settlement settings');
 for(const k of keys){
  const d=Object.getOwnPropertyDescriptor(settings,k);
  if(!d?.enumerable||!Object.hasOwn(d,'value'))nwGenFail('settlement field '+k);
 }
 const {target,centers,density,direction,openPercent}=settings;
 const integer=(x,a,b)=>Number.isSafeInteger(x)&&!Object.is(x,-0)&&x>=a&&x<=b;
 if(!integer(target,1,192)||!integer(centers,1,Math.min(3,target))||!integer(density,0,100)||!integer(openPercent,0,40))nwGenFail('settlement bounds');
 const directions=['balanced','north','east','south','west'];
 if(!directions.includes(direction))nwGenFail('settlement direction');
 const [dx,dy]=[[0,0],[0,1],[1,0],[0,-1],[-1,0]][directions.indexOf(direction)];
 const draw=(key,field,range)=>{
  m.spend();
  return Math.floor(nwDiversityWord(seed,'districts',key,field)*range/0x100000000);
 };
 const pitch=32-Math.round(density*12/100),step=pitch*2;
 const rowStep=64-Math.round(density*18/100);
 const sites=[],anchors=[],lines=[];
 const distance=(a,b)=>(a.u-b.u)**2+(a.v-b.v)**2;
 // Coordinates in half-frontages. Keep scores integral, with a stable
 // tie break. Keys do not shift when an outer street is dropped.
 for(let row=-5;row<=5;row++){
  const y=row*rowStep+draw('row:'+row,'offset',3)-1;
  lines.push({row,y,left:6,right:-6});
  for(let col=-6;col<6;col++)for(const side of ['south','north'])for(let lot=0;lot<2;lot++){
   const key=nwGenKey(row,col,side,lot);
   const u=4*col+2*lot+1,v=4*row+(side==='north'?1:-1);
   sites.push({row,col,key,u,v,x:u*pitch/2,y:y+(side==='north'?11:-11),
    noise:draw(key,'edge',101),order:sites.length});
  }
 }
 // Choose separated origins around a seed-specific axis. Anchor each
 // to an actual site so even a one-house center has a real entrance.
 const vectors=[[1,0],[1,1],[0,1],[-1,1]],axis=draw('core','axis',4);
 const [ax,ay]=vectors[axis],spread=Math.min(12,4+Math.floor(Math.sqrt(target)/1.6));
 const gap=ax&&ay?Math.floor(spread*3/4):spread;
 const ox=dx*5+draw('core','x',5)-2,oy=dy*5+draw('core','y',5)-2;
 const offsets=centers===1?[[0,0]]:centers===2?[[-1,0],[1,0]]:[[-1,-.5],[1,-.5],[0,1]];
 const rank=(a,b)=>{m.spend();return a.score-b.score||a.order-b.order;};
 for(const [along,across] of offsets){
  const point={u:ox+Math.round(gap*(ax*along-ay*across)),v:oy+Math.round(gap*(ay*along+ax*across))};
  let best=null;
  for(const s of sites){
   m.spend();if(anchors.includes(s))continue;
   s.score=distance(s,point)*128+s.noise;
   if(!best||rank(s,best)<0)best=s;
  }
  anchors.push(best);
 }
 // Rank the catchment of each center, then interleave. Reserve a cluster
 // from the potential development area, protecting every origin.
 const groups=anchors.map(()=>[]);
 for(const s of sites){
  let nearest=Infinity;
  for(const [i,a] of anchors.entries()){
   m.spend();const d=distance(s,a);
   if(d<nearest){nearest=d;s.center=i;}
  }
  const a=anchors[s.center];
  s.score=s===a?-100000:nearest*10-28*((s.u-a.u)*dx+(s.v-a.v)*dy)+s.noise*(2+Math.floor((100-density)/12));
  groups[s.center].push(s);
 }
 for(const g of groups)g.sort(rank);
 const reserved=Math.ceil(target*openPercent/(100-openPercent));
 const pool=[];
 for(let i=0;pool.length<target+reserved&&i<sites.length;i++)for(const g of groups){
  m.spend();if(g[i]&&pool.length<target+reserved)pool.push(g[i]);
 }
 if(pool.length!==target+reserved)nwGenFail('settlement capacity');
 const focus=pool[draw('green','location',pool.length)];
 for(const s of pool){m.spend();s.score=anchors.includes(s)?1000000:distance(s,focus)*10+s.noise;}
 const open=pool.slice().sort(rank).slice(0,reserved),excluded=new Set(open);
 const homes=pool.filter(s=>!excluded.has(s)),occupied=new Set(homes.map(s=>s.key));
 for(const s of pool){
  m.spend();const line=lines[s.row+5];
  line.left=Math.min(line.left,s.col);line.right=Math.max(line.right,s.col+1);
 }
 const active=lines.filter(l=>l.left<l.right);
 // Use a median landing so a remote village does not grow a road to (0,0).
 const mids=active.map(l=>Math.round((l.left+l.right)/2)).sort((a,b)=>a-b);
 const spine=mids[Math.floor(mids.length/2)]||0; // Canonicalize a rounded -0 before emitting a junction.
 for(const l of active){
  m.spend();l.left=Math.min(l.left,spine);l.right=Math.max(l.right,spine);
 }
 // Each occupied strip is fully enclosed at parcel depth. Between strips
 // the boundary can taper freely around the central service connection.
 const edge=sign=>active.flatMap(l=>{
  const x=(sign<0?l.left:l.right)*step,k='edge:'+l.row+':'+sign;
  return [-21,-9,9,21].map((delta,i)=>{
   const margin=6+draw(k,'margin'+i,10)+(Math.abs(delta)===9?9:0);
   return nwGenXY(x+sign*margin,l.y+delta);
  });
 });
 const outer=[...edge(1),...edge(-1).reverse()];
 const grid={step,active,occupied,outer,spine};
 const location=({key,x,y,center})=>({key,x,y,center});
 const result=nwGenerateGrid(input,m,NW_DIVERSITY_VERSION,grid);
 return {...result,settlement:{preset,target,density,direction,openPercent,outer,
  centers:anchors.map(location),sites:homes.map(location),open:open.map(location)}};
}

function nwGenerateGrid(input,m,version,grid=null){
 const {seed,preset,name,worldNamespace,allocationNamespace,mode='city'}=nwGenInputs(input),roadsOnly=mode==='roads-only';
 const {rows,columns}=NW_TOWN_PRESETS[preset],random=nwGenRandom(seed);
 const classic=version===NW_GENERATOR_VERSION;
 function draw(layer,key,attribute,lo,hi){
  if(classic)return random(lo,hi);
  m.spend();
  return lo+Math.floor(nwDiversityWord(seed,layer,key,attribute)*(hi-lo+1)/0x100000000);
 }
 const project=nwEmptyProject(worldNamespace,allocationNamespace,name),w=project.world;
 const specs=[],links=[];
 function entity(key,kind,geometry,payload){
  m.spend();specs.push({key,kind,geometry,payload});
 }
 function relation(key,kind,source,target,payload){
  m.spend();links.push({key,kind,source,target,payload});
 }
 const streetStep=grid?.step??48,rowStep=44,roadWidth=6,pitch=streetStep/2;
 const lines=grid?.active??Array.from({length:rows},(_,row)=>({row,y:row*rowStep,left:0,right:columns}));
 entity('settlement','settlement',grid?{kind:'area',z:0,polygons:[{outer:grid.outer,holes:[]}]}:nwGenArea(-10,-22,columns*streetStep+20,(rows-1)*rowStep+44),{});
 for(const [index,{row,y,left,right}] of lines.entries()){
  m.spend();const region=nwGenKey('region',row);
  entity(region,'region',nwGenArea(left*streetStep-(grid?5:9),y-21,(right-left)*streetStep+(grid?10:18),42),{role:'conceptual'});
  relation(nwGenKey('owner',region),'admin-owner',region,'settlement',{});
  for(let col=left;col<=right;col++){
   m.spend();entity(nwGenKey('junction',row,col),'junction',{kind:'point',position:nwGenXYZ(col*streetStep,y)},{});
  }
  if(index>0)entity(nwGenKey('spine',lines[index-1].row),'road',{kind:'path',interior:[]},{
   startKey:nwGenKey('junction',lines[index-1].row,grid?.spine??0),endKey:nwGenKey('junction',row,grid?.spine??0),width:roadWidth,class:'ordinary',rights:'public'
  });
  for(let col=left;col<right;col++){
   m.spend();const road=nwGenKey('street',row,col),x=col*streetStep;
   // Playground uses the same connected graph and allocator; alternate
   // straight and bent segments, with seeded bounded interior offsets.
   // Use upper bits for the five offset choices: the LCG multiplier is
   // divisible by five, so a low-bit modulo draw can alias nearby seeds.
   const interior=roadsOnly&&(row+col)%2===0?[nwGenXYZ(x+streetStep/2,y+(classic?5+((random(0,0xffffffff)>>>16)%5):draw('roads',road,'bend',5,9))*(row%2===0?1:-1))]:[];
   entity(road,'road',{kind:'path',interior},{
    startKey:nwGenKey('junction',row,col),endKey:nwGenKey('junction',row,col+1),width:roadWidth,class:'ordinary',rights:'public'
   });
   if(roadsOnly)continue;
   for(const side of ['north','south'])for(let lot=0;lot<2;lot++){
    m.spend();
    const tag=nwGenKey(row,col,side,lot),parcel='parcel:'+tag,building='building:'+tag,path='access:'+tag;
    if(grid&&!grid.occupied.has(tag))continue;
    const north=side==='north',sign=north?1:-1;
    const station=pitch/2+lot*pitch+draw('parcels',parcel,'frontage',-2,2),center=x+station;
    const house=(attribute,lo,hi)=>draw('buildings',building,attribute,lo,hi);
    const width=house('width',3,4)*2,depth=house('depth',6,8);
    const setback=house('setback',8,10),height=house('height',3,6);
    const entranceY=y+sign*setback,buildingY=north?entranceY:entranceY-depth;
    // Land extends across the road edge by one metre on purpose. It is not
    // cut from road faces and is not the source of building identity.
    entity(parcel,'parcel',nwGenArea(x+lot*pitch+2,north?y+2:y-20,pitch-4,18),{role:'independent'});
    entity(building,'building',{kind:'localArea',polygons:[{outer:nwGenRect(0,0,width,depth),holes:[]}],
     transform:{x:center-width/2,y:buildingY,z:0,rotation:0}},
     {functionalClass:'access-required',height,ports:[{key:'entry',point:nwGenXY(width/2,north?0:depth),role:'entrance'}]});
    entity(path,'accessPath',{kind:'freePath',points:[nwGenXYZ(center,entranceY),nwGenXYZ(center,y+sign*roadWidth/2)]},{width:1,rights:'public'});
    relation('owner:'+parcel,'admin-owner',parcel,region,{});
    relation('owner:'+building,'admin-owner',building,region,{});
    relation('binding:'+tag,'access-binding',building,path,{
     slot:'pedestrian',entrance:{kind:'port',key:'entry'},providerPort:{kind:'endpoint',end:'start'},mode:'pedestrian'
    });
    relation('connection:'+tag,'connection',path,road,{
     sourcePort:{kind:'endpoint',end:'end'},targetPort:{kind:'roadStation',distance:station,side:north?'left':'right'},mode:'pedestrian'
    });
   }
  }
 }
 const plan=nwPlanAddresses(w.allocation,allocationNamespace,[...specs.map(s=>s.key),...links.map(s=>s.key)],m);
 const ids=new Map();
 for(const a of plan.addresses){m.spend();ids.set(a.key,a.id);}
 w.allocation=plan.allocation;
 // Emit in deterministic semantic order; identity does not depend on index.
 for(const s of specs){
  m.spend();let payload=s.payload;
  if(s.kind==='road'){
   const {startKey,endKey,...rest}=payload;
   payload={startId:ids.get(startKey),endId:ids.get(endKey),...rest};
  }
  w.entities.push({id:ids.get(s.key),kind:s.kind,origin:'generated',geometry:s.geometry,payload});
 }
 for(const s of links){
  m.spend();w.relations.push({id:ids.get(s.key),kind:s.kind,sourceId:ids.get(s.source),targetId:ids.get(s.target),payload:s.payload});
 }
 const evidence=nwRequireIndependentVerification(()=>nwValidateRelationships(project,m));
 return {project,evidence,generator:Object.freeze({version,seed,preset,...(roadsOnly?{mode}: {})})};
}
