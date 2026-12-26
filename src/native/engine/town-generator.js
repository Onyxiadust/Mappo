import {nwOpenGeometryReview,nwCreateGeometryIndexContext,nwResetGeometryIndexContext} from './world-geometry.js';
import {nwWithResearchRelationshipGrid} from './world-relationships.js';
export function nwTownAdmission(m,run){
 const token=nwCreateGeometryIndexContext(),scope=nwOpenGeometryReview(m,token,{draft:true});
 try{return nwWithResearchRelationshipGrid(m,run);}
 finally{scope.close();nwResetGeometryIndexContext(token);}
}
import {NW_SCATTER_CURRENT,NW_SCATTER_DOMAIN} from './world-scatter.js';
import {nwEmptyCanvas} from './world-canvas.js';
import {nwDecodeAssetPackText} from './world-archive.js';
import {nwValidateAreaShape,nwEntranceFacePosition,nwGeometrySegmentsNear} from './world-geometry.js';
import { NwDiagnosticError,nwRequireIndependentVerification } from './world-diagnostic.js';
// NW-02 A: native seeded town generation. No Schema 11 model or adapter.
// Entropy is supplied by a future trusted host; no accepted-world mutation.
import { NW_LIMITS,nwEmptyProject,nwPlanAddresses,nwCreateStructureMeter } from './world-structure.js';
import { nwValidateRelationships } from './world-relationships.js';

// The silhouette is sampled on a square lattice. Keep the whole road corridor
// and both frontages inside the outline, including along concave edges.
export function nwTownSilhouette(a){
 if(a.shape==='drawn')return a.outline;
 if(a.shape==='clusters')return [[0,12],[35,12],[35,38],[65,38],[65,12],[100,12],[100,88],[65,88],[65,62],[35,62],[35,88],[0,88]];
 if(a.shape==='crescent')return [[88,4],[68,20],[48,30],[39,50],[48,70],[68,80],[88,96],[48,100],[22,90],[6,73],[0,50],[6,27],[22,10],[48,0]];
 if(a.shape==='sprawl')return [[7,4],[43,14],[73,0],[71,23],[100,38],[83,60],[98,91],[57,81],[39,100],[30,72],[0,81],[14,51],[0,34],[17,27]];
 return Array.from({length:32},(_,i)=>{
  const t=i*Math.PI/16;
  return [50+Math.round(50*Math.cos(t)),50+Math.round((a.shape==='long'?17:50)*Math.sin(t))];
 });
}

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
// Royal Foundry. Ordered IDs are part of the seeded generator contract.
// The frozen built-ins are never patched by an imported pack.
 function nwTownFreeze(x){
  if(x&&typeof x==='object'&&!Object.isFrozen(x)){for(const v of Object.values(x))nwTownFreeze(v);Object.freeze(x);}
  return x;
 }
export function nwCompileTownRegistry(source){
 const fail=message=>{throw Error('Town registry: '+message);};
 const result=structuredClone(source),ids=new Set();
 const num=(n,min,max)=>Number.isFinite(n)&&n>=min&&n<=max;
 const text=s=>typeof s==='string'&&s.trim()&&s.length<=256;
 function group(key,extra){
  const rows=result[key];
  if(!Array.isArray(rows)||!rows.length||rows.length>64)fail(key);
  for(const row of rows){
   if(!row||Object.getPrototypeOf(row)!==Object.prototype||Object.keys(row).some(k=>!['id','title','hint',...extra].includes(k)))fail(key+' fields');
   const {id,title,hint}=row;
   if(typeof id!=='string'||!/^[A-Za-z][A-Za-z0-9_-]{0,31}$/.test(id)||id in Object.prototype||id==='mixed'||ids.has(id))fail('duplicate or invalid ID '+id);
   ids.add(id);
   if(!text(title)||title.length>80||!text(hint))fail('missing display text for '+id);
  }
  return Object.fromEntries(rows.map(row=>[row.id,row]));
 }
 const roads=group('roads',['strategy']),forms=group('forms',['fit','outline','holes']);
 const districts=group('districts',['tone','width','depth','spacing','height','forms','anchor','setback','scatter','narrow','compact']);
 const places=group('places',['district','height','color','approach','density','near','outline','holes','decoration']);
 function checkOutline(row){
  const {outline,holes=[]}=row;
  if(!Array.isArray(holes)||holes.length>4)fail('holes for '+row.id);
  for(const ring of [outline,...holes]){
   if(!Array.isArray(ring)||ring.length<3||ring.length>128||ring.some(p=>!Array.isArray(p)||p.length!==2||!p.every(x=>num(x,0,1))))fail('invalid outline for '+row.id);
   const area=ring.reduce((a,[x,y],i)=>{const [u,v]=ring[(i+1)%ring.length];return a+x*v-y*u;},0);
   if(ring===outline?area<=0:area>=0)fail('ring winding for '+row.id);
  }
  if(outline[0][1]!==0||outline[1][1]!==0||outline[0][0]>=.5||outline[1][0]<=.5)fail('front door for '+row.id);
 }
 for(const r of result.roads){
  if(!['organic','grid','radial','concentric','branching','linear','hybrid'].includes(r.strategy))fail('road strategy');
  r.links=!['branching','grid'].includes(r.strategy);
  r.winding=!['concentric','radial','grid'].includes(r.strategy);
 }
 for(const f of result.forms){
  if(f.fit==='outline')checkOutline(f);
  else if(!['L','T','U','courtyard','irregular'].includes(f.fit)||f.outline||f.holes)fail('footprint fit');
 }
 for(const d of result.districts){
  if(!/^#[0-9a-f]{6}$/i.test(d.tone)||!num(d.width,.1,2)||!num(d.depth,.1,2)||!num(d.spacing,0,100)||!num(d.height,1,100)||
   !['hub','edge','spread','workshop'].includes(d.anchor)||!num(d.scatter,0,10)||!Array.isArray(d.forms)||!d.forms.length||d.forms.length>64||
   d.forms.some(k=>typeof k!=='string'||!Object.hasOwn(forms,k))||d.setback!==undefined&&!num(d.setback,6,8)||
   ['narrow','compact'].some(k=>d[k]!==undefined&&typeof d[k]!=='boolean'))fail('district '+d.id);
 }
 for(const p of result.places){
  if(!Object.hasOwn(districts,p.district)||!/^#[0-9a-f]{8}$/i.test(p.color)||![0,6,8].includes(p.approach)||
     !['core','estate','neutral'].includes(p.density)||p.near!==undefined&&!places[p.near]?.outline)fail('landmark '+p.id);
  if(p.outline){
   if(!num(p.height,1,100)||p.decoration!==undefined)fail('building '+p.id);
   checkOutline(p);
  }else if(p.holes||p.height!==0||!['stalls','fountain','trees','shrubs'].includes(p.decoration))fail('space '+p.id);
 }
 const buildings=result.places.filter(p=>p.outline).map(p=>p.id),spaces=result.places.filter(p=>!p.outline).map(p=>p.id);
 return nwTownFreeze({roads,forms,districts,places,buildings,spaces,stampTargets:[...Object.keys(districts),...buildings]});
}

const nwFoundrySource=nwTownFreeze({
 roads:[
  {id:'organic',title:'Organic',strategy:'organic',hint:'Curving streets, loops and short lanes.'},
  {id:'grid',title:'Grid',strategy:'grid',hint:'Straight blocks with connected intersections.'},
  {id:'radial',title:'Radial',strategy:'radial',hint:'Spokes with crossings around a central hub.'},
  {id:'concentric',title:'Concentric',strategy:'concentric',hint:'Rings with gates between them.'},
  {id:'branching',title:'Branching',strategy:'branching',hint:'A tree of streets with no loops.'},
  {id:'linear',title:'Linear',strategy:'linear',hint:'One main street with short side lanes.'},
  {id:'hybrid',title:'Hybrid',strategy:'hybrid',hint:'Straight blocks meet winding streets.'}
 ],
 forms:[
  {id:'L',title:'L-shaped',fit:'L',hint:'One side wing extends into the deeper part of the lot.'},
  {id:'T',title:'T-shaped',fit:'T',hint:'A central rear wing sits behind a wide street frontage.'},
  {id:'U',title:'U-shaped',fit:'U',hint:'Two side wings frame an open yard.'},
  {id:'courtyard',title:'Courtyard',fit:'courtyard',hint:'A continuous building surrounds an enclosed inner yard.'},
  {id:'irregular',title:'Irregular',fit:'irregular',hint:'Stepped wings and angled rear walls follow the lot boundary.'}
 ],
 districts:[
  {id:'merchant',title:'Merchant',tone:'#cc5930',anchor:'hub',scatter:0,setback:6,width:.25,depth:.55,spacing:0,height:7,forms:['T','T','U','L'],hint:'Taller shops cluster near busy junctions with short setbacks.'},
  {id:'outskirts',title:'Outskirts',tone:'#44894c',anchor:'edge',scatter:4,compact:true,width:.85,depth:.85,spacing:37,height:3,forms:['L','L','T','irregular'],hint:'Small buildings and larger gaps favor the edges of town.'},
  {id:'noble',title:'Noble',tone:'#7352ae',anchor:'spread',scatter:1,setback:8,width:1.25,depth:1.2,spacing:25,height:9,forms:['courtyard','courtyard','courtyard','U'],hint:'Larger lots and deep setbacks leave room for courtyard estates.'},
  {id:'artisan',title:'Artisan',tone:'#17788c',anchor:'workshop',scatter:1,narrow:true,width:.55,depth:.9,spacing:0,height:5,forms:['irregular','irregular','L','U'],hint:'Workshops favor side lanes and irregular rear wings.'},
  {id:'residential',title:'Residential',tone:'#c3900f',anchor:'spread',scatter:1,width:.8,depth:.75,spacing:17,height:4,forms:['L','T','U','irregular','courtyard'],hint:'Homes mix several shapes with moderate spacing.'}
 ],
 places:[
  {id:'hall',title:'Town hall',district:'merchant',height:14,color:'#ad5036ff',approach:8,density:'core',hint:'A civic center near merchants.',outline:[[.28,0],[.72,0],[.72,.15],[1,.15],[1,.85],[.62,.85],[.62,1],[.38,1],[.38,.85],[0,.85],[0,.15],[.28,.15]]},
  {id:'castle',title:'Castle',district:'noble',height:21,color:'#525370ff',approach:8,density:'estate',hint:'A fortified court on noble land.',outline:[[0,0],[1,0],[1,.26],[.88,.26],[.88,.74],[1,.74],[1,1],[.73,1],[.73,.87],[.27,.87],[.27,1],[0,1],[0,.74],[.12,.74],[.12,.26],[0,.26]],holes:[[[.32,.29],[.32,.68],[.68,.68],[.68,.29]]]},
  {id:'church',title:'Church',district:'residential',height:17,color:'#435e74ff',approach:6,density:'neutral',hint:'A church among homes.',outline:[[.34,0],[.66,0],[.66,.45],[1,.45],[1,.7],[.66,.7],[.66,.88],[.5,1],[.34,.88],[.34,.7],[0,.7],[0,.45],[.34,.45]]},
  {id:'manor',title:'Manor',district:'noble',height:12,color:'#814558ff',approach:6,density:'estate',hint:'A spacious private estate.',outline:[[0,0],[1,0],[1,1],[.74,1],[.74,.54],[.58,.54],[.58,.7],[.42,.7],[.42,.54],[.26,.54],[.26,1],[0,1]]},
  {id:'temple',title:'Temple',district:'artisan',height:15,color:'#aa742bff',approach:6,density:'neutral',hint:'A temple near the workshops.',outline:[[.25,0],[.75,0],[.75,.14],[1,.32],[1,.77],[.76,1],[.24,1],[0,.77],[0,.32],[.25,.14]]},
  {id:'market',title:'Market',district:'merchant',height:0,color:'#d6ae70ff',approach:8,density:'core',near:'hall',decoration:'stalls',hint:'Traders gather close to the town hall.'},
  {id:'plaza',title:'Plaza',district:'merchant',height:0,color:'#d3c7afff',approach:8,density:'core',near:'hall',decoration:'fountain',hint:'A public fountain near the town hall.'},
  {id:'park',title:'Park',district:'residential',height:0,color:'#87af75ff',approach:0,density:'estate',near:'church',decoration:'trees',hint:'A wooded open space close to the church.'},
  {id:'green',title:'Village green',district:'outskirts',height:0,color:'#a5bf7eff',approach:0,density:'estate',decoration:'shrubs',hint:'Open ground on the edge of town.'}
 ]
});

export const NW_TOWN_REGISTRY=nwCompileTownRegistry(nwFoundrySource);

// A guild owns one isolated generator. Callers cannot replace built-in IDs.
export function nwGuildEngine(pack){
 const source={},meter=nwCreateStructureMeter();
 for(const [k,base] of Object.entries(nwFoundrySource)){
  const rows=Object.hasOwn(pack,k)?pack[k]:[];
  if(!Array.isArray(rows)||rows.length>8)throw Error('Expected up to eight entries in '+k+'.');
  source[k]=[...base,...rows];
 }
 const registry=nwCompileTownRegistry(source);
 for(const k of Object.keys(source))for(const r of pack[k]??[]){
  if(!/^[a-z][a-z0-9-]{0,23}$/.test(r.id)||r.title.length>48||/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069\ud800-\udfff]/u.test(r.title+r.hint))
   throw Error('Use short lowercase IDs and plain display text.');
  if(k==='districts'&&typeof r.tone!=='string'||k==='places'&&(typeof r.color!=='string'||typeof r.district!=='string'||r.near!==undefined&&typeof r.near!=='string'))
   throw Error('Invalid district or place fields.');
  if(r.outline){
   const ring=points=>points.map(([x,y])=>({x:x*100,y:y*100}));
   const polygons=[{outer:ring(r.outline),holes:(r.holes??[]).map(ring)}];
   try{nwValidateAreaShape({geometry:{kind:'area',polygons}},meter);}
   catch{throw Error('Check the outline and holes of '+r.title+'.');}
  }
 }
 return nwCreateTownEngine(registry);
}

// IX-B. Each row is a band of adjoining bays, starting at the street.
// Shared nodes let wings meet exactly. A blank enclosed bay is a real hole.
const nwMasonPlans={
 rectangle:['1'],
 ell:['11','10'],
 tee:['111','010'],
 yard:['111','101'],
 hall:['111','010','111'],
 offset:['110','010','011'],
 comb:['11111','10101'],
 cross:['010','111','010'],
 court:['111','101','111'],
 twin:['111','101','111','101','111'],
 stair:['111','110','100'],
 annex:['110','111'],
 gallery:['111','100','111'],
 porch:['010','111','111'],
 paired:['111','101','100'],
 corner:['111','011','010'],
 pavilion:['1'],
 splayed:['1']
};
// Wing dimensions are frontage, depth and height in metres. A detached
// pair turns the long side along the parcel, retaining the same programme.
export const NW_ESTATE_GUILDS=nwTownFreeze({
 smithy:{title:'Blacksmith',main:'Smith’s house',wing:'forge',store:'coal',plans:['ell','annex'],layouts:['ell','yard'],gap:2},
 merchant:{title:'Merchant',main:'Merchant house',wing:'warehouse',store:'office',plans:['corner','paired'],layouts:['yard','enclosed'],gap:1.55},
 inn:{title:'Inn',main:'Inn',wing:'stable',store:'carriage',plans:['tee','porch'],layouts:['yard','yard','enclosed'],gap:1.85},
 farm:{title:'Farmstead',main:'Farmhouse',wing:'barn',store:'granary',plans:['rectangle','ell'],layouts:['ell','yard'],gap:2},
 manor:{title:'Noble estate',main:'Manor house',wing:'quarters',store:'coach',plans:['hall','yard'],layouts:['enclosed','yard'],gap:2},
 temple:{title:'Religious house',main:'Chapel',wing:'meeting',store:'vestry',plans:['cross','porch'],layouts:['enclosed','ell'],gap:1.65}
});
export const NW_ESTATE_WINGS=nwTownFreeze({
 forge:['Smithy',4.4,3.9,4.2],coal:['Charcoal store',2.4,2.9,2.6],
 warehouse:['Warehouse',5.6,4.1,5.5],office:['Counting room',3.2,3,3.6],
 stable:['Stable',5.3,3.45,4],carriage:['Carriage shed',3.6,4,3.4],
 barn:['Barn',6,4.2,5.8],granary:['Granary',3,3.2,4.6],
 quarters:['Servants’ quarters',5.1,4.2,5],coach:['Coach house',4.2,3.8,4],
 meeting:['Meeting hall',4.8,3.8,4.6],vestry:['Vestry',2.6,3,3.3]
});
export function nwEstateTrade({s,size}){
 const districts={artisan:['smithy','smithy','merchant','inn'],merchant:['merchant','merchant','inn','smithy'],
  noble:['manor','manor','manor','merchant'],outskirts:['farm','farm','farm','inn'],
  residential:['inn','merchant','smithy','inn']};
 if(s.district!=='outskirts'&&size('guild-chapel',24)===0)return 'temple';
 const pool=Object.hasOwn(districts,s.district)?districts[s.district]:['smithy','inn','merchant','farm','manor'];
 return pool[size('guild-trade',pool.length)];
}

export const NW_MASON_NAMES=Object.freeze({
 rectangle:'Simple hall',ell:'L · side wing',tee:'T · rear wing',yard:'U · open court',
 hall:'H · linked halls',offset:'Z · offset wings',comb:'E · three wings',cross:'Cruciform',
 court:'Enclosed courtyard',twin:'Double courtyard',stair:'Stepped house',annex:'Side annex',
 gallery:'Gallery court',porch:'Projecting entrance',paired:'Unequal wings',corner:'Corner return',
 pavilion:'Octagonal pavilion',splayed:'Angled rear bays'
});

export function nwMasonShape(s,options,l,r,d,kind,size,ring,m){
 const width=r-l,area=width*d,{complexity,variety,family}=options;
 const theme={L:'ell',T:'tee',U:'yard',courtyard:'court',irregular:'stair'}[kind]??'rectangle';
 // Keep the entrance full size when using compact bays.
 const compact=s.compactLot??s.elevated;
 const unit=compact ? .70 : 1;
 const usable=name=>{
  m.spend();
  if(name==='rectangle')return true;
  const plan=nwMasonPlans[name],cols=plan[0].length,rows=plan.length;
  const minimum=name==='twin'?125:name==='court'||name==='comb'?80:
   name==='pavilion'||name==='cross'?65:rows>=3?52:30;
  return area>=minimum*unit*unit&&width>=Math.max(4.5,cols*2.35)*unit&&d>=Math.max(4.5,rows*2.35)*unit;
 };
 let name=family;
 if(name==='auto'){
  const candidates=Object.keys(nwMasonPlans).filter(k=>{
   if(k==='rectangle')return true;
   const rows=nwMasonPlans[k],cost=k==='twin'?90:k==='comb'?75:k==='court'||k==='pavilion'?60:
    rows.length>=3?45:rows[0].length>=3?25:10;
   return cost<=complexity&&usable(k);
  });
  // A district preference remains part of a varied neighborhood.
  if(candidates.includes(theme))candidates.push(theme);
  // Favor ordinary street forms over exceptional complexes in automatic mode.
  for(const k of ['rectangle','ell','tee','yard','annex'])if(candidates.includes(k))candidates.push(k);
  name=size('mason-diversity',100)<variety?candidates[size('mason-family',candidates.length)]:
   candidates.includes(theme)?theme:'rectangle';
 }
 const simplified=!usable(name);
 if(simplified)name=usable('ell')?'ell':'rectangle';
 const mirror=size('mason-side',2);
 const rows=nwMasonPlans[name].map(row=>mirror?[...row].reverse().join(''):row);
 const cols=rows[0].length;
 // Reserve a meaningful width for every wing and every open bay.
 function spans(n,start,span,key){
  const weights=Array.from({length:n},(_,i)=>100+(size(key+i,101)-50)*variety/100);
  const sum=weights.reduce((a,b)=>a+b,0),out=[start];
  for(let i=0;i<n-1;i++)out.push(out[i]+2.15*unit+(span-2.15*unit*n)*weights[i]/sum);
  out.push(start+span);return out;
 }
 const xs=spans(cols,l,width,'mason-span'),ys=spans(rows.length,0,d,'mason-depth');
 // Keep at least 80 cm of uninterrupted wall either side of the port.
 // Align the center bay on asymmetric lots, or simplify when this fails.
 if(rows[0].includes('0')){
  const first=rows[0].indexOf('1'),last=rows[0].lastIndexOf('1')+1;
  xs[first]=Math.min(xs[first],-.8);xs[last]=Math.max(xs[last],.8);
  if(xs[0]<l||xs.at(-1)>r||xs.some((x,i)=>i&&x-xs[i-1]<(compact?1.5:2))){
   s.mason={family:'rectangle',simplified:true};
   return {outer:ring([[l,0],[r,0],[r,d],[l,d]]),holes:[]};
  }
 }
 s.mason={family:name,simplified};
 if(name==='pavilion'||name==='splayed'){
  const cut=Math.min(width,d)*(.17+size('mason-bevel',8)/100);
  const front=name==='pavilion'?[[l+cut,0],[r-cut,0],[r,cut]]:[[l,0],[r,0]];
  if(name==='pavilion'&&(l+cut>-.8||r-cut<.8)){
   s.mason={family:'rectangle',simplified:true};
   return {outer:ring([[l,0],[r,0],[r,d],[l,d]]),holes:[]};
  }
  return {outer:ring([...front,[r,d-cut],[r-cut,d],[l+cut,d],[l,d-cut],...(name==='pavilion'?[[l,cut]]:[])]),holes:[]};
 }
 // Cancel opposing edges. Walk the exposed seams once, dropping collinear
 // nodes. These connected plans have one outer boundary and up to two courts.
 const edges=new Map(),stride=cols+1;
 function join(a,b){
  m.spend();
  const reverse=b*64+a;
  if(!edges.delete(reverse))edges.set(a*64+b,[a,b]);
 }
 for(const [j,row] of rows.entries())for(let i=0;i<cols;i++)if(row[i]==='1'){
  const a=j*stride+i,b=a+1,c=b+stride,z=a+stride;
  join(a,b);join(b,c);join(c,z);join(z,a);
 }
 const next=new Map(edges.values()),loops=[];
 while(next.size){
  const start=next.keys().next().value,nodes=[];
  let a=start;
  do{
   m.spend();nodes.push(a);
   const b=next.get(a);
   if(b===undefined)nwGenFail('broken architectural seam');
   next.delete(a);a=b;
  }while(a!==start);
  loops.push(ring(nodes.filter((v,i)=>v-nodes[(i+nodes.length-1)%nodes.length]!==nodes[(i+1)%nodes.length]-v)
   .map(v=>[xs[v%stride],ys[Math.floor(v/stride)]])));
 }
 return {outer:loops[0],holes:loops.slice(1)};
}

function nwCreateTownEngine(NW_TOWN_REGISTRY){
function nwGenerateDiverseTown(input,m=nwCreateStructureMeter()){
 return nwGenerateGrid(input,m,NW_DIVERSITY_VERSION);
}

// Bounded topology: parallel 48m street segments, connected by one spine.
// Every address allocated from stable logical role keys in one detached plan.
// Every occupied building has an independent land parcel and real access path.
// A generated result is checked by the independent native validation entry
// point before it is returned; it is not a host adoption receipt.
function nwGenerateTown(input,m=nwCreateStructureMeter()){
 return nwGenerateGrid(input,m,NW_GENERATOR_VERSION);
}
// RDV-05–08. Allocate potential addresses before drawing the service grid.
// No settlement plan or draw state enters the archive.
function nwGenerateSettlement(input,settings,m=nwCreateStructureMeter()){
 return nwPlanTownField(input,settings,m,null);
}
function nwPlanTownField(input,settings,m,options){
 const {seed,preset,mode='city'}=nwGenInputs(input);
 if(mode!=='city')nwGenFail('settlement planning requires city mode');
 const {target,centers,density,direction,openPercent}=nwCheckTownGroup('settlement',settings,'settlement bounds');
 if(target>192&&!options?.districts)nwGenFail('settlement bounds');
 if(centers>target)nwGenFail('settlement bounds');
 const directions=NW_TOWN_CONTROLS.settlement.direction.values;
 const [dx,dy]=[[0,0],[0,1],[1,0],[0,-1],[-1,0]][directions.indexOf(direction)];
 const draw=(key,field,range)=>{
  m.spend();
  return Math.floor(nwDiversityWord(options?.seeds?.settlement??seed,'districts',key,field)*range/0x100000000);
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
 if(options)return nwRouteTown(input,{seed,options,origins:anchors,dx,dy,density,target,count:target+Math.ceil(target*openPercent/(100-openPercent))},m);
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
 return nwEmitTown(project,specs,links,allocationNamespace,{version,seed,preset,...(roadsOnly?{mode}: {})},m);
}
function nwEmitTown(project,specs,links,allocationNamespace,meta,m){
 const w=project.world;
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
  if(payload.assetDefinitionId)payload={...payload,assetDefinitionId:ids.get(payload.assetDefinitionId)};
  if(payload.imageResourceId)payload={...payload,imageResourceId:ids.get(payload.imageResourceId)};
  w.entities.push({id:ids.get(s.key),kind:s.kind,origin:'generated',geometry:s.geometry,payload});
 }
 for(const s of links){
  m.spend();w.relations.push({id:ids.get(s.key),kind:s.kind,sourceId:ids.get(s.source),targetId:ids.get(s.target),payload:s.payload});
 }
 const verify=()=>nwValidateRelationships(project,m);
 const evidence=nwRequireIndependentVerification(()=>specs.length>150?nwTownAdmission(m,verify):verify());
 return {project,evidence,generator:Object.freeze(meta)};
}

// RDV-09–14. The settlement field supplies origins and direction. Street
// construction owns its draws. Addresses are chosen only after routing.
const NW_ROAD_PATTERNS=Object.freeze(Object.keys(NW_TOWN_REGISTRY.roads));
const NW_HOUSE_FORMS=Object.freeze(Object.keys(NW_TOWN_REGISTRY.forms));
const NW_QUARTERS=NW_TOWN_REGISTRY.districts;
const NW_DISTRICTS=Object.freeze(Object.keys(NW_QUARTERS));
const NW_CROWN_BUILDINGS=NW_TOWN_REGISTRY.buildings;
const NW_CROWN_SPACES=NW_TOWN_REGISTRY.spaces;
const NW_CROWN_STYLE=NW_TOWN_REGISTRY.places;

// A control supplies its public field grammar, Studio widget and randomization policy.
// Keep version 2 field order and defaults stable when adding new choices.
const NW_TOWN_CONTROLS=nwTownFreeze({
 settlement:{
  target:{title:'Buildings',type:'number',values:[1,2048,72],shuffleMin:12},
  centers:{title:'Centers',type:'number',values:[1,3,2],limitedBy:'target'},
  density:{title:'Density',type:'range',values:[0,100,72]},
  openPercent:{title:'Open sites',type:'range',values:[0,40,18]},
  direction:{title:'Growth direction',type:'select',values:['balanced','north','east','south','west']}
 },
 roads:{
  pattern:{title:'Street layout',type:'select',values:NW_ROAD_PATTERNS,options:NW_TOWN_REGISTRY.roads},
  loops:{title:'Extra links',type:'range',values:[0,100,55],requires:'links'},
  curvature:{title:'Winding',type:'range',values:[0,100,85],requires:'winding'}
 },
 parcels:{
  frontage:{title:'Lot frontage',type:'range',values:[0,100,80]},
  depth:{title:'Lot depth',type:'range',values:[0,100,85]},
  variation:{title:'Boundary variation',type:'range',values:[0,100,90]}
 },
 buildings:{form:{title:'Footprint',type:'select',values:['mixed',...NW_HOUSE_FORMS],options:NW_TOWN_REGISTRY.forms}},
 districts:{mode:{title:'District mix',type:'select',values:['mixed',...NW_DISTRICTS],options:NW_QUARTERS}},
 landmarks:{}
});
function nwTownFieldValid(layer,key,value){
 const {values,type}=NW_TOWN_CONTROLS[layer][key];
 return type==='select'?values.includes(value):Number.isSafeInteger(value)&&!Object.is(value,-0)&&value>=values[0]&&value<=values[1];
}
function nwCheckTownGroup(layer,settings,message){
 const keys=Object.keys(NW_TOWN_CONTROLS[layer]),result={};
 if(!settings||Object.getPrototypeOf(settings)!==Object.prototype||Reflect.ownKeys(settings).length!==keys.length)nwGenFail(message);
 for(const key of keys){
  const d=Object.getOwnPropertyDescriptor(settings,key);
  if(!d?.enumerable||!Object.hasOwn(d,'value'))nwGenFail(layer+' field '+key);
  if(!nwTownFieldValid(layer,key,d.value))nwGenFail(message);
  result[key]=d.value;
 }
 return result;
}

function nwGenerateRoadTown(input,settings,roads,m=nwCreateStructureMeter()){
 return nwPlanTownField(input,settings,m,nwStreetOptions(roads));
}
function nwStreetOptions(roads){
 const {pattern,loops,curvature}=nwCheckTownGroup('roads',roads,'road settings');
 return {pattern:NW_TOWN_REGISTRY.roads[pattern].strategy,loops,curvature};
}

function nwTownMask(a,budget,m){
 const ring=nwTownSilhouette(a);
 const avg=k=>ring.reduce((v,p)=>v+p[k],0)/ring.length;
 const cx=avg(0),cy=avg(1);
 const signed=ring.reduce((sum,[x,y],i)=>{
  const [u,v]=ring[(i+1)%ring.length];return sum+x*v-y*u;
 },0)/2;
 const area=Math.abs(signed);
 if(area<600)nwGenFail('Draw a larger outline with a broad interior.');
 const factor=(Math.sqrt(budget)+2.6)/Math.sqrt(area);
 const border=ring.map(([x,y])=>({x:(x-cx)*factor,y:(cy-y)*factor}));
 if(signed>0)border.reverse();
 const cells=new Map();
 const low=k=>Math.ceil(Math.min(...border.map(p=>p[k]))),high=k=>Math.floor(Math.max(...border.map(p=>p[k])));
 const x1=high('x'),y1=high('y'),y0=low('y');
 for(let x=low('x');x<=x1;x++)for(let y=y0;y<=y1;y++){
  let inside=false,clear=true;
  for(const [i,p] of border.entries()){
   m.spend();const q=border[(i+1)%border.length],u=q.x-p.x,v=q.y-p.y;
   if((p.y>y)!==(q.y>y)&&x<p.x+(y-p.y)*u/v)inside=!inside;
   const t=Math.min(1,Math.max(0,((x-p.x)*u+(y-p.y)*v)/(u*u+v*v)));
   if((x-p.x-u*t)**2+(y-p.y-v*t)**2<.7**2){clear=false;break;}
  }
  if(inside&&clear)cells.set(x+':'+y,{x,y});
 }
 // Narrow necks may separate islands. Never silently drop a whole district.
 const pending=new Set(cells.values());
 let largest=new Set();
 while(pending.size){
  const reached=new Set([pending.values().next().value]);
  for(const p of reached){
   pending.delete(p);
   const {x,y}=p;
   for(const key of [(x-1)+':'+y,(x+1)+':'+y,x+':'+(y+1),x+':'+(y-1)]){
    m.spend();if(cells.has(key))reached.add(cells.get(key));
   }
  }
  if(reached.size>largest.size)largest=reached;
 }
 if(largest.size<2||largest.size>1800)nwGenFail('Adjust the outline or building count.');
 if((a.shape==='drawn'||a.shape==='clusters')&&largest.size!==cells.size)nwGenFail('Widen the connection between neighborhoods or increase the building count.');
 const start=largest.values().next().value;
 return {border,cells:new Set([...largest].map(p=>p.x+':'+p.y)),start};
}

// Largest remainder allocation keeps complete buildings and exact totals.
function nwTownShares(rows,weights,m){
 const keys=Object.keys(weights),total=keys.reduce((t,k)=>t+weights[k],0);
 const quotas=keys.map(key=>({key,n:Math.floor(rows.length*weights[key]/total),r:rows.length*weights[key]%total}));
 let left=rows.length-quotas.reduce((t,q)=>t+q.n,0);
 for(const q of [...quotas].sort((a,b)=>b.r-a.r))if(left-->0)q.n++;
 m.spend(quotas.length);return quotas;
}
function nwTownMix(homes,field,m){
 const a=field.options.advanced;
 if(!a)return;
 const houses=homes.filter(s=>!NW_CROWN_SPACES.includes(s.crown));
 if(Object.keys(a.districts).length){
  const remaining=new Set(houses);
  for(const {key,n} of nwTownShares(houses,a.districts,m)){
   if(!n)continue;
   const anchor=houses.find(s=>s.district===key)??remaining.values().next().value;
   const score=s=>(s.district===key?0:1e10)+(s.x-anchor.x)**2+(s.y-anchor.y)**2;
   const sorted=[...remaining].sort((p,q)=>{m.spend();return score(p)-score(q)||p.index-q.index;});
   for(const s of sorted.slice(0,n)){m.spend();s.district=key;remaining.delete(s);}
  }
  const used=new Set(houses.map(h=>h.district));
  for(const s of homes)if(NW_CROWN_SPACES.includes(s.crown)&&!used.has(s.district))s.district=houses[0].district;
 }
 if(Object.keys(a.forms).length){
  const plain=houses.filter(s=>!s.crown);
  for(const s of plain){m.spend();s.mix=nwDiversityWord(field.options.seeds?.buildings??field.seed,'buildings',s.key,'architecture');}
  plain.sort((p,q)=>{m.spend();return p.mix-q.mix||p.index-q.index;});
  let i=0;
  for(const {key,n} of nwTownShares(plain,a.forms,m))for(let j=0;j<n;j++)plain[i++].form=key;
 }
 for(const s of houses)if(!s.crown)s.scale=a.scale/100;
}

// RR-11. Approach links are real roads, but never development sites.
// The mask leaves at least 0.7 lattice steps around each selected vertex.
// A 32 m exit and its half width fit even with the maximum masked jitter.
function nwTownApproaches(field,nodes,edges,link,node,m){
 const sites=nodes.slice(),ways=field.options.advanced.highways;
 const directions={north:[0,1],east:[1,0],south:[0,-1],west:[-1,0]};
 const degree=new Map(sites.map(p=>[p,0]));
 for(const e of edges)for(const p of [e.a,e.b]){m.spend();degree.set(p,degree.get(p)+1);}
 for(const [name,[x,y]] of Object.entries(directions)){
  if(!ways.exits.includes(name))continue;
  let best,score=-Infinity;
  for(const p of sites){
   m.spend();
   // Prefer the outermost junction, then a less busy intersection close to the axis.
   const value=(p.x*x+p.y*y)*1000000-degree.get(p)*10000-Math.abs(p.x*y-p.y*x);
   if(value>score){score=value;best=p;}
  }
  const length=field.boundary?32:56;
  // Carry an incoming tangent into the first half of the approach and
  // ease back to the requested bearing. Bound lateral drift to one quarter.
  let offset=0,straight=0;
  for(const e of edges){
   m.spend();if(e.approach)continue;
   const q=e.a===best?e.interior[0]??e.b:e.b===best?e.interior.at(-1)??e.a:null;
   if(!q)continue;
   const u=best.x-q.x,v=best.y-q.y,along=x*u+y*v,across=x*v-y*u;
   if(along<=0||Math.abs(across)>along)continue;
   const fit=along/Math.sqrt(u*u+v*v);
   if(fit<=straight)continue;
   straight=fit;
   offset=Math.round(Math.max(-.25,Math.min(.25,across/along))*length/2*ways.alignment/100)||0;
  }
  const via=t=>[best.x+x*t-y*offset,best.y+y*t+x*offset];
  const end=node('exit:'+name,...via(length));
  end.approach=name;
  link(best,end,8,offset?[nwGenXYZ(...via(length/2))]:[]);
  edges.at(-1).approach=name;
 }
}

// RR-12–15. Shortest paths use directed arrival states. A junction reached
// from different directions can have different costs for the next turn.
function nwTownHighways(field,network,{centers,homes},m){
 const {edges,nodes}=network,{highways,streets}=field.options.advanced;
 const outgoing=new Map(nodes.map(p=>[p,[]])),primary=new Set();
 const direction=(a,b)=>{
  const x=b.x-a.x,y=b.y-a.y,len=Math.sqrt(x*x+y*y);
  return {x:x/len,y:y/len,len};
 };
 const turn=(a,b)=>Math.round(1000*(1-a.x*b.x-a.y*b.y));
 const penalty=highways.alignment;
 for(const e of edges){
  const points=[e.a,...e.interior,e.b];
  let first,last,length=0,bends=0;
  for(let i=1;i<points.length;i++){
   m.spend();const v=direction(points[i-1],points[i]);
   if(last)bends+=turn(last,v);
   first??=v;last=v;length+=Math.round(1000*v.len);
  }
  const reverse=v=>({x:-v.x,y:-v.y});
  const cost=length+bends*penalty;
  outgoing.get(e.a).push({e,to:e.b,first,last,cost});
  outgoing.get(e.b).push({e,to:e.a,first:reverse(last),last:reverse(first),cost});
 }
 // Stable binary heap. All costs are positive integral millimeters.
 const heap=[],best=new Map(),paths=new Map();
 let sequence=0;
 const before=(a,b)=>{m.spend();return a.cost<b.cost||a.cost===b.cost&&a.order<b.order;};
 function offer(step,cost,prev){
  if(cost>=(best.get(step)??Infinity))return;
  best.set(step,cost);
  const item={step,cost,prev,order:sequence++};
  let i=heap.length;heap.push(item);
  while(i>0){
   const k=(i-1)>>1;
   if(!before(item,heap[k]))break;
   heap[i]=heap[k];i=k;
  }
  heap[i]=item;
 }
 function pop(){
  const head=heap[0],last=heap.pop();
  if(heap.length){
   let i=0;
   while(2*i+1<heap.length){
    let child=2*i+1;
    if(child+1<heap.length&&before(heap[child+1],heap[child]))child++;
    if(!before(heap[child],last))break;
    heap[i]=heap[child];i=child;
   }
   heap[i]=last;
  }
  return head;
 }
 const root=centers[0].e;
 for(const p of [root.a,root.b])for(const step of outgoing.get(p))if(step.e===root)offer(step,0,null);
 const targets=new Set([...centers.map(s=>s.e),...edges.filter(e=>e.approach)]);
 while(heap.length&&targets.size){
  const visit=pop(),{step,cost}=visit;
  m.spend();if(best.get(step)!==cost)continue;
  if(targets.delete(step.e)){
   const path=[];
   for(let v=visit;v;v=v.prev){m.spend();primary.add(v.step.e);path.push(v.step.e);}
   paths.set(step.e,path.reverse());
  }
  for(const next of outgoing.get(step.to)){
   m.spend();if(next.e===step.e)continue;
   offer(next,cost+next.cost+turn(step.last,next.first)*penalty,visit);
  }
 }
 if(targets.size)nwGenFail('unreachable highway destination');
 const main=streets?.main??8,local=streets?.local??5;
 const ids=new Map(),lines=[];
 const civic=new Set(homes.filter(s=>s.crown).map(s=>s.e));
 for(const e of edges){
  m.spend();
  if(!primary.has(e)){
   if(!civic.has(e))e.width=Math.min(e.width,local);
   continue;
  }
  e.width=civic.has(e)?Math.max(e.width,main):main;
  e.primary=true;ids.set(e,lines.length);
  const points=[e.a,...e.interior,e.b].map(p=>({x:p.x,y:p.y}));
  lines.push({points,width:e.width,...(e.approach?{exit:e.approach}:{})});
 }
 const path=e=>paths.get(e).map(r=>ids.get(r));
 field.highwayPlan={lines,centers:centers.map(c=>path(c.e)),
  exits:edges.filter(e=>e.approach).map(e=>({direction:e.approach,path:path(e)}))};
}

function nwStreetNetwork(field,m){
 const {seed,origins,dx,dy,density,count,options:{pattern,loops,curvature}}=field;
 const nodes=[],edges=[];
 const draw=(k,tag,n)=>{
  m.spend();return Math.floor(nwDiversityWord(field.options.seeds?.roads??seed,'roads',k,tag)*n/0x100000000);
 };
 const a=field.options.advanced;
 const step=Math.max(72,72+Math.round((100-density)*.22)+Math.round((50-(a?.compactness??50))*.45));
 const hierarchy=a?.streets;
 const point=(x,y)=>nwGenXYZ(Math.round(x)||0,Math.round(y)||0);
 function node(key,x,y){
  m.spend();const p={key:'j:'+key,...point(x,y)};nodes.push(p);return p;
 }
 function link(a,b,width,interior=[]){
  m.spend();
  if(hierarchy)width=width>=7?hierarchy.main:width<=3?hierarchy.alley:hierarchy.local;
  edges.push({key:'r:'+a.key+':'+b.key,a,b,width,interior});
 }
 const budget=3+Math.ceil((count+(field.options.crown?.spaces.length??0))/5)+draw('plan','extra',3);
 const mask=a&&a.shape!=='natural'?nwTownMask(a,budget,m):null;
 if(mask)field.boundary=mask.border.map(p=>nwGenXY(Math.round(p.x*step*100)/100||0,Math.round(p.y*step*100)/100||0));
 if(pattern==='radial'||pattern==='concentric'){
  // Ribs are continuous from the hub. Tangential streets close every
  // belt in concentric mode. Radial mode leaves most sectors open.
  const rings=pattern==='concentric',n=6+draw('hub','spokes',3);
  const tiers=Math.max(1,Math.ceil((Math.sqrt(1+8*budget/n)-1)/2));
  const phase=draw('hub','phase',360)*Math.PI/180;
  const hub=node('hub',0,0);
  const reach=(i,t)=>{
   const angle=phase+2*Math.PI*i/n;
   const r=step*t*(1+.12*(Math.cos(angle)*dx+Math.sin(angle)*dy));
   return point(r*Math.cos(angle),r*Math.sin(angle));
  };
  let previous=Array(n).fill(hub);
  for(let t=1;t<=tiers;t++){
   const row=[];
   for(let i=0;i<n;i++){
    const key='ray:'+t+':'+i,p=reach(i,t);
    const end=node(key,p.x,p.y);row.push(end);
    if(!rings||i%3===0||field.options.crown&&t===1||draw(key,'gate',100)<loops*.65)link(previous[i],end,i%3===0?8:5);
   }
   for(let i=0;i<n;i++){
    const k='arc:'+t+':'+i;
    if(!rings&&i!==t%n&&draw(k,'close',100)>=loops*.7)continue;
    const bends=[];
    const pieces=rings?Math.max(2,t+1):t;
    for(let j=1;j<pieces;j++)bends.push(reach(i+j/pieces,t));
    const width=rings&&t===1?7:draw(k,'alley',4)?4:2.5;
    let start=row[i];
    if(field.target>192)for(let j=1;j<pieces;j+=2){
     const v=bends[j-1],next=node(k+':'+j,v.x,v.y);
     link(start,next,width,j===1?[]:[bends[j-2]]);start=next;
    }
    link(start,row[(i+1)%n],width,field.target<=192?bends:pieces%2?bends.slice(-1):[]);
   }
   previous=row;
  }
 }else if(pattern==='linear'){
  // A meandering through road with alternating short side streets.
  const length=Math.max(3,Math.ceil(budget*.72)),side=dy!==0;
  const place=(k,x,y)=>side?node(k,y,x):node(k,x,y);
  let last,branch;
  for(let i=0;i<=length;i++){
   const k='mile:'+i,x=(i-Math.floor(length/2))*step;
   const y=Math.round((draw(k,'offset',29)-14)*curvature/100);
   const p=place(k,x,y);
   if(last)link(last,p,8);
   if(i>0&&i<length&&(i%2||draw(k,'turn',100)<50)){
    const sign=draw(k,'bank',2)?1:-1;
    const q=place('spur:'+i,x,sign*step);
    link(p,q,4);
    if(branch&&branch.i===i-1&&branch.sign===sign&&draw(k,'link',100)<loops)link(branch.q,q,2.5);
    branch={i,sign,q};
   }
   last=p;
  }
 }else{
  // A connected subset of a plane lattice. Every new vertex has a
  // parent. Extra edges can only occupy unused adjacent lattice sides.
  const grid=pattern==='grid',tree=pattern==='branching',mixed=pattern==='hybrid';
  const chosen=new Map(),front=new Map(),used=new Set();
  const key=(x,y)=>'cell:'+x+':'+y;
  const pair=(a,b)=>a<b?a+'/'+b:b+'/'+a;
  const reach=Math.sqrt(budget)/4;
  const foci=origins.map(a=>({x:a.u*reach/5,y:a.v*reach/5}));
  const offer=(x,y,parent)=>{
   m.spend();const k=key(x,y);
   if(chosen.has(k)||mask&&!mask.cells.has(x+':'+y))return;
   const d=Math.min(...foci.map(f=>(x-f.x)**2+(y-f.y)**2));
   const score=Math.round(128*d)-55*(x*dx+y*dy)+draw(k,'shape',tree?860:370);
   const cost=draw(k,'via:'+parent,1000);
   if(!front.has(k)||cost<front.get(k).cost)front.set(k,{k,x,y,parent,score,cost});
  };
  const connect=(a,b,width)=>{
   const k=pair(a.key,b.key);used.add(k);
   const bend=grid||mixed&&a.x<=0&&b.x<=0?0:curvature*(draw(k,'curve',19)-9)/(mask?400:100);
   const mid=point((a.x+b.x)/2-bend*(b.y-a.y)/step,(a.y+b.y)/2+bend*(b.x-a.x)/step);
   link(a,b,width,Math.abs(bend)>=1?[mid]:[]);
  };
  offer(mask?.start.x??0,mask?.start.y??0,'start');
  for(let i=0;i<(mask?.cells.size??budget);i++){
   let best;
   for(const p of front.values()){m.spend();if(!best||p.score<best.score)best=p;}
   const {k,x,y,parent}=best;front.delete(k);
   const irregular=grid||mixed&&x<=0?0:curvature/(mask?400:100);
   const p=node(k,x*step+irregular*(draw(k,'x',23)-11),y*step+irregular*(draw(k,'y',23)-11));
   if(i)connect(chosen.get(parent),p,i<=Math.ceil(budget/4)?8:draw(k,'width',3)+4);
   chosen.set(k,p);
   offer(x+1,y,k);offer(x-1,y,k);offer(x,y+1,k);offer(x,y-1,k);
  }
  const degree=new Map();
  const countEnd=p=>degree.set(p,(degree.get(p)??0)+1);
  for(const e of edges){countEnd(e.a);countEnd(e.b);}
  for(const [k,a] of chosen){
   const [,x,y]=k.split(':').map(Number);
   for(const neighbor of [key(x+1,y),key(x,y+1)]){
    const b=chosen.get(neighbor);
    if(!b||used.has(pair(a.key,b.key)))continue;
    const civic=field.options.crown&&Math.abs(x)+Math.abs(y)<=1;
    const terminal=degree.get(a)===1||degree.get(b)===1;
    const chance=hierarchy?(terminal?100-hierarchy.deadEnds:hierarchy.intersections):
     grid||mixed&&x<0?100:tree?0:civic?Math.max(loops,85):loops;
    if(draw(k,'link:'+neighbor,100)<chance){connect(a,b,draw(k,'lane:'+neighbor,3)?4:2.5);countEnd(a);countEnd(b);}
   }
  }
 }
 if(a?.highways)nwTownApproaches(field,nodes,edges,link,node,m);
 return {nodes,edges,draw};
}

// Reserve a frontage rectangle around the entire approach and house.
// The construction filter is conservative. Independent engine validation
// is still mandatory after IDs, poses and exact station bindings exist.
// Stable broad phase. Index expanded boxes, then perform the original exact tests in source order.
function nwTownIndex(items,padding,m,segments=false){
 const bins=new Map(),cell=x=>Math.floor(x/40);
 for(const [i,p] of items.entries()){
  const a=segments?p.a:p,b=segments?p.b:p;
  for(let x=cell(Math.min(a.x,b.x)-padding);x<=cell(Math.max(a.x,b.x)+padding);x++)
   for(let y=cell(Math.min(a.y,b.y)-padding);y<=cell(Math.max(a.y,b.y)+padding);y++){
    m.spend();const k=x+':'+y;
    if(!bins.has(k))bins.set(k,[]);
    bins.get(k).push(segments?p:i);
   }
 }
 return p=>bins.get(cell(p.x)+':'+cell(p.y))??[];
}

// Generator 3. Each center competes for buildable frontage on the existing
// street graph. Keep scoring integral after projecting onto legal sites.
// RR-23. Sweep along the longer axis of the surviving street network.
// Each slab inherits the full span of every buffered segment it touches.
// Both endpoints cover that span, so interpolation cannot cut a frontage.
function nwFrontierEnvelope(edges,m){
 const spans=[];
 let west=Infinity,east=-Infinity,south=Infinity,north=-Infinity;
 for(const e of edges){
  if(e.approach)continue;
  let a=e.a;
  for(const b of [...e.interior,e.b]){
   m.spend();
   const l=Math.min(a.x,b.x)-26,r=Math.max(a.x,b.x)+26;
   const d=Math.min(a.y,b.y)-26,u=Math.max(a.y,b.y)+26;
   west=Math.min(west,l);east=Math.max(east,r);south=Math.min(south,d);north=Math.max(north,u);
   spans.push([l,r,d,u]);a=b;
  }
 }
 const vertical=north-south>east-west;
 const start=vertical?south:west,length=vertical?north-south:east-west;
 const n=Math.min(60,Math.max(4,Math.ceil(length/36)));
 const low=Array(n+1).fill(Infinity),high=Array(n+1).fill(-Infinity);
 for(const [l,r,d,u] of spans){
  const from=Math.max(0,Math.floor(((vertical?d:l)-start)*n/length));
  const to=Math.min(n,Math.ceil(((vertical?u:r)-start)*n/length));
  for(let i=from;i<=to;i++){
   m.spend();low[i]=Math.min(low[i],vertical?l:d);high[i]=Math.max(high[i],vertical?r:u);
  }
 }
 // Ease abrupt steps outward only. Clamp expansion to leave highway
 // terminals beyond the boundary even on the shortest approach.
 function side(raw,sign){
  const values=raw.map((v,i)=>{
   m.spend();
   const at=j=>raw[Math.min(n,Math.max(0,j))];
   const smooth=(at(i-2)+3*at(i-1)+4*v+3*at(i+1)+at(i+2))/12;
   const shoulder=Math.min(i,n-i,3)*2;
   return v+sign*Math.min(24,shoulder+Math.max(0,Math.round(sign*(smooth-v)*10)/10));
  });
  const out=[];
  for(const [i,v] of values.entries()){
   m.spend();
   if(i&&i<n&&v===values[i-1]&&v===values[i+1])continue;
   const t=start+length*i/n;
   out.push(vertical?nwGenXY(v||0,t||0):nwGenXY(t||0,v||0));
  }
  return out;
 }
 const ring=[...side(low,-1),...side(high,1).reverse()];
 return vertical?ring.reverse():ring;
}

// RR-24–27. Rank existing, independently cleared frontage. Reserve the
// centers first, then small groups separated from all earlier nuclei.
function nwFrontierSites(available,centers,field,draw,distance,m){
 const {taper,clusters}=field.options.advanced.frontier;
 const protectedSites=new Set(centers),outposts=[];
 const radius2=Math.max(4000,field.count*250/centers.length);
 const boundary=field.boundary;
 for(const s of available){
  m.spend();if(protectedSites.has(s))continue;
  s.separation=Math.min(...centers.map(c=>distance(s,c)));
  // Vary the outer ranks more than the core. Nearby sites share a
  // street-scale component while retaining some independent infill.
  const band=Math.min(1,s.separation/radius2);
  const noise=(draw(s.e.key,'fringe',1001)+draw(s.key,'infill',1001)-1000)/1000;
  let exposure=0;
  if(boundary){
   let nearest=Infinity;
   for(const [i,p] of boundary.entries()){
    m.spend();const q=boundary[(i+1)%boundary.length],x=q.x-p.x,y=q.y-p.y;
    const t=Math.max(0,Math.min(1,((s.x-p.x)*x+(s.y-p.y)*y)/(x*x+y*y)));
    nearest=Math.min(nearest,(s.x-p.x-x*t)**2+(s.y-p.y-y*t)**2);
   }
   exposure=Math.max(0,1-Math.sqrt(nearest)/110);
  }
  s.score+=Math.round(taper/100*radius2*(band*noise*2.4+exposure));
 }
 const size=Math.min(32,Math.max(3,Math.floor(field.target/18)));
 const limit=Math.min(clusters,Math.floor((field.target-centers.length)/(size*3)));
 for(let i=0;i<limit;i++){
  let seed;
  for(const s of available){
   m.spend();if(protectedSites.has(s))continue;
   if(!seed||s.separation>seed.separation)seed=s;
  }
  if(!seed||seed.separation<55**2)break;
  const nearby=[],seedDistance=seed.separation*.36;
  for(const s of available){
   m.spend();if(protectedSites.has(s))continue;
   const d=distance(seed,s);
   s.separation=Math.min(s.separation,d);
   if(d<=Math.min(seedDistance,120**2))nearby.push({s,d});
  }
  if(nearby.length<3)continue;
  nearby.sort((a,b)=>{m.spend();return a.d-b.d||a.s.index-b.s.index;});
  const members=nearby.slice(0,size);
  for(const {s} of members){s.score=-1e11;s.outpost=true;protectedSites.add(s);}
  outposts.push({x:seed.x,y:seed.y,buildings:members.length});
 }
 field.frontierPlan={outposts,commons:[]};
 return protectedSites;
}

function nwHeartSites(available,field,scale,draw,order,m){
 const profiles=field.options.hearts;
 const {origins,dx,dy,density,count}=field;
 const degree=new Map();
 for(const e of new Set(available.map(s=>s.e)))for(const node of [e.a,e.b]){
  m.spend();degree.set(node,(degree.get(node)??0)+1);
 }
 const bounds=k=>{const a=available.map(s=>s[k]);return [Math.min(...a),Math.max(...a)];};
 const [west,east]=bounds('x'),[south,north]=bounds('y');
 field.heartBounds={west,east,south,north};
 const centers=[];
 const distance=(s,c)=>Math.round((s.x-c.x)**2+(s.y-c.y)**2);
 const junctions=s=>degree.get(s.e.a)+degree.get(s.e.b);
 // A manual pin has first choice over an automatic origin.
 const priority=[...profiles.entries()].sort(([i,a],[j,b])=>Number(!a.position)-Number(!b.position)||i-j);
 for(const [i,heart] of priority){
  const {kind,position}=heart;
  const focus=position?{x:west+(east-west)*position[0]/100,y:north-(north-south)*position[1]/100}:
   {x:origins[i].u*scale,y:origins[i].v*scale};
  let best;
  for(const [index,s] of available.entries()){
   m.spend();s.index=index;
   if(centers.includes(s))continue;
   const bias=kind==='crossroads'?-1500*junctions(s):kind==='market'?-420*s.e.width:
    kind==='hall'?-220*s.e.width-230*junctions(s):kind==='castle'?420*junctions(s):0;
   s.score=distance(s,focus)+(position?0:bias);
   if(!best||order(s,best)<0)best=s;
  }
  centers[i]=best;
 }
 for(const s of available){
  const noise=draw(s.key,'scatter',3000+80*(100-density));
  s.score=Infinity;
  for(const [i,c] of centers.entries()){
   m.spend();
   const {kind,strength}=profiles[i],d=distance(s,c);
   // Trade follows broad streets, crossroads follow junctions. Civic
   // centers favor a tight core. Greens and castles leave space inside a ring.
   const cost=kind==='market'?d+360*(8-s.e.width):
    kind==='crossroads'?d+510*Math.max(0,8-junctions(s)):
    kind==='hall'?d*1.15+190*(8-s.e.width)+noise*.15:
    kind==='temple'?Math.abs(d-900)+noise*.35:
    kind==='green'?Math.abs(d-1600)+Math.max(0,1600-d)*3:
    Math.abs(d-3600)+Math.max(0,3600-d)*4+noise*.45;
   const score=s===c?-1e12:Math.round((cost+2400)*100/strength)+noise-Math.round((dx*s.x+dy*s.y)*45);
   if(score<s.score){s.score=score;s.center=i;}
  }
 }
 const frontier=field.options.advanced?.frontier;
 const core=frontier?nwFrontierSites(available,centers,field,draw,distance,m):new Set(centers);
 const pool=available.slice().sort(order).slice(0,count);
 // Apportion open sites by catchment, excluding each protected center.
 // Assign fractional remainders in stable order so a single estate cannot
 // absorb a whole city's vacancy allowance.
 const groups=centers.map((_,index)=>({index,rows:[]}));
 for(const s of pool){
  m.spend();if(core.has(s))continue;
  const kind=profiles[s.center].kind;
  const d=distance(s,centers[s.center]);
  const radius=kind==='castle'?3600:kind==='green'?1600:0;
  s.openRank=d<radius?d-100000:draw(s.key,'heart-open',100000);
  groups[s.center].rows.push(s);
 }
 const slots=count-core.size,empty=count-field.target;
 let left=empty;
 for(const g of groups){
  const units=empty*g.rows.length;
  g.take=slots?Math.floor(units/slots):0;g.rest=slots?units%slots:0;left-=g.take;
 }
 groups.sort((a,b)=>b.rest-a.rest||a.index-b.index);
 const open=[];
 for(const g of groups){
  g.rows.sort((a,b)=>{m.spend();return a.openRank-b.openRank||a.index-b.index;});
  if(left>0){g.take++;left--;}
  const grouped=frontier?Math.round(g.take*frontier.gaps/100):0;
  if(grouped){
   // Start at the existing green/precinct preference. Spend only the
   // requested share of this catchment’s open-site allowance together.
   const focus=g.rows[0];
   const sorted=g.rows.slice().sort((a,b)=>{m.spend();return distance(a,focus)-distance(b,focus)||a.index-b.index;});
   const patch=new Set(sorted.slice(0,grouped));
   field.frontierPlan.commons.push({x:focus.x,y:focus.y,sites:patch.size});
   open.push(...patch,...g.rows.filter(s=>!patch.has(s)).slice(0,g.take-grouped));
  }else open.push(...g.rows.slice(0,g.take));
 }
 const excluded=new Set(open);
 return {centers,open,homes:pool.filter(s=>!excluded.has(s))};
}

function nwStreetSites(network,field,m){
 const {edges,draw}=network,segments=[],available=[],bins=new Map();
 const {density,origins,count,dx,dy}=field;
 for(const e of edges){
  let a=e.a,at=0;
  for(const b of [...e.interior,e.b]){
   // Keep the scaled two-component norm in a fixed order. Math.hypot can
   // vary by one ulp across engines and move a snapped frontage.
   m.spend();const dx=b.x-a.x,dy=b.y-a.y,scale=Math.max(Math.abs(dx),Math.abs(dy));
   if(!scale)nwGenFail("zero-length street segment");
   const len=scale*Math.sqrt((dx/scale)**2+(dy/scale)**2);
   segments.push({a,b,at,len,e,u:(b.x-a.x)/len,v:(b.y-a.y)/len});
   at+=len;a=b;
  }
 }
 const dot=(x,y,u,v)=>x*u+y*v;
 const nearby=nwTownIndex(segments,24,m,true);
 function free(s,seg){
  if(field.options.land&&!field.options.land.dry(s))return false;
  for(const z of nearby(s)){
   m.spend();if(z===seg)continue;
   const t=Math.max(0,Math.min(z.len,dot(s.x-z.a.x,s.y-z.a.y,z.u,z.v)));
   if((s.x-z.a.x-t*z.u)**2+(s.y-z.a.y-t*z.v)**2<(10+(field.options.crown||field.options.advanced?.highways?4:z.e.width/2))**2)return false;
  }
  const bx=Math.floor(s.x/22),by=Math.floor(s.y/22);
  for(let x=bx-1;x<=bx+1;x++)for(let y=by-1;y<=by+1;y++){
   m.spend();
   for(const p of bins.get(x+':'+y)??[]){
    const a=s.x-p.x,b=s.y-p.y;
    if(a*a+b*b>400)continue;
    const separate=(r,t)=>Math.abs(dot(a,b,r.u,r.v))>5.6+5.6*Math.abs(dot(r.u,r.v,t.u,t.v))+7.6*Math.abs(dot(r.u,r.v,-t.v,t.u))||
     Math.abs(dot(a,b,-r.v,r.u))>7.6+7.6*Math.abs(dot(r.u,r.v,t.u,t.v))+5.6*Math.abs(dot(r.u,r.v,-t.v,t.u));
    if(!separate(p,s)&&!separate(s,p))return false;
   }
  }
  const k=bx+':'+by;
  if(!bins.has(k))bins.set(k,[]);
  bins.get(k).push(s);return true;
 }
 const snap=n=>Math.round(n*1e8)/1e8||0;
 for(const [index,z] of segments.entries()){
  const {u,v,len,e,at}=z;
  // Site offsets stay in world space when trimming the start junction.
  const a=field.options.advanced?.forgotten?{...z.a}:z.a;
  if(e.approach)continue;
  const n=Math.max(1,1+Math.floor((len-24)/13));
  for(let j=0;j<n;j++)for(const sign of [-1,1]){
   m.spend();const d=n===1?len/2:12+j*(len-24)/(n-1);
   const key=nwGenKey(e.key,index,j,sign);
   const offset=(r,l=0)=>nwGenXY(snap(a.x+(d+l)*u-sign*r*v),snap(a.y+(d+l)*v+sign*r*u));
   const s={key,...offset(9),u,v,sign,e,station:snap(at+d),offset};
   if(free(s,z)){s.segment=z;available.push(s);}
  }
 }
 if(available.length<count+(field.options.crown?.spaces.length??0))return null;
 // Project the settlement origins onto the available frontage. Protect
 // those sites even when reserving the largest allowed common.
 const extent=k=>Math.max(...available.map(s=>s[k]))-Math.min(...available.map(s=>s[k]));
 const scale=Math.max(1,Math.min(extent('x'),extent('y'))/28);
 const dist=(a,b)=>(a.x-b.x)**2+(a.y-b.y)**2;
 const order=(a,b)=>{m.spend();return a.score-b.score||a.index-b.index;};
 if(field.options.hearts){
  const {centers,open,homes}=nwHeartSites(available,field,scale,draw,order,m);
  return {segments,centers,open,homes:nwPlanDistricts(available,homes,open,centers,field,m)};
 }
 const centers=[];
 for(const origin of origins){
  const focus={x:origin.u*scale,y:origin.v*scale};
  let best;
  for(const [index,s] of available.entries()){
   m.spend();s.index=index;
   if(centers.includes(s))continue;
   s.score=dist(focus,s);
   if(!best||order(s,best)<0)best=s;
  }
  centers.push(best);
 }
 const groups=centers.map(()=>[]);
 for(const s of available){
  m.spend();let nearest=Infinity;
  for(const [i,c] of centers.entries()){
   const d=dist(c,s);
   if(d<nearest){s.center=i;nearest=d;}
  }
  s.score=nearest===0?-1e9:Math.round(nearest)-Math.round((dx*s.x+dy*s.y)*45)+draw(s.key,'scatter',3000+80*(100-density));
  if(field.options.land?.quay?.attract&&!centers.includes(s))s.score-=field.options.land.quay.attract(s);
  groups[s.center].push(s);
 }
 for(const g of groups)g.sort(order);
 const pool=[];
 for(let i=0;pool.length<count&&i<available.length;i++)for(const g of groups){
  m.spend();if(g[i]&&pool.length<count)pool.push(g[i]);
 }
 if(field.boundary){
  // Reserve frontage in rounds along the whole connected street network.
  // A center-first fill would lose the tips of a crescent or the second cluster.
  const byRoad=new Map(),fixed=new Set(centers);
  for(const s of available){
   m.spend();if(fixed.has(s))continue;
   if(!byRoad.has(s.e))byRoad.set(s.e,[]);
   byRoad.get(s.e).push(s);
  }
  pool.splice(0,pool.length,...centers);
  const choices=[];
  for(const group of byRoad.values()){
   group.sort(order);
   for(const [round,s] of group.entries()){m.spend();s.round=round;choices.push(s);}
  }
  choices.sort((a,b)=>{m.spend();return a.round-b.round||a.score-b.score||a.index-b.index;});
  pool.push(...choices.slice(0,count-centers.length));
 }
 const green=pool[draw('green','focus',count)];
 for(const s of pool){m.spend();s.score=centers.includes(s)?1e12:dist(green,s);}
 const open=pool.slice().sort(order).slice(0,count-field.target);
 const excluded=new Set(open);
 const homes=pool.filter(s=>!excluded.has(s));
 return {segments,centers,open,homes:field.options.districts?nwPlanDistricts(available,homes,open,centers,field,m):homes};
}

// Keep occupied frontage and primary routes as a connected backbone.
// Only unused links that close a cycle can compete for extra circulation.
function nwForgottenStreets(field,{nodes,edges},{homes,centers,open,segments},m){
 const {forgotten,streets}=field.options.advanced;
 const data=new Map(edges.map(e=>[e,{length:0,sites:[],priority:0}]));
 for(const z of segments){
  m.spend();const d=data.get(z.e);
  d.length+=z.len;d.first??=z;d.last=z;
 }
 const demand=new Map(nodes.map(p=>[p,0])),fixed=new Set(centers.map(s=>s.e));
 for(const s of [...homes,...open]){
  m.spend();data.get(s.e).sites.push(s);
  if(s.crown)fixed.add(s.e);
  for(const p of [s.e.a,s.e.b])demand.set(p,demand.get(p)+(s.crown?6:1));
 }
 const parent=new Map(),adj=new Map(nodes.map(p=>[p,new Set()]));
 function root(p){
  while(parent.has(p)){m.spend();p=parent.get(p);}
  return p;
 }
 function keep(e){
  const a=root(e.a),b=root(e.b);
  if(a!==b)parent.set(a,b);
  adj.get(e.a).add(e);adj.get(e.b).add(e);
  return a!==b;
 }
 const spare=[],cycles=[],removed=new Set();
 for(const e of edges){
  m.spend();const d=data.get(e);
  if(e.primary||fixed.has(e)||d.sites.length)keep(e);
  else{
   d.priority=Math.round((1+demand.get(e.a)+demand.get(e.b))*10000/d.length);
   spare.push(e);
  }
 }
 spare.sort((a,b)=>{m.spend();return data.get(b).priority-data.get(a).priority;});
 for(const e of spare){
  m.spend();
  if(!keep(e)){
   adj.get(e.a).delete(e);adj.get(e.b).delete(e);cycles.push(e);
  }
 }
 // Peel empty branches inward. A single occupied cul-de-sac stops the peel.
 const queue=nodes.slice();
 for(const p of queue){
  m.spend();const incident=adj.get(p);
  if(incident.size!==1)continue;
  const [e]=incident;
  if(e.primary||fixed.has(e)||data.get(e).sites.length)continue;
  const other=e.a===p?e.b:e.a;
  incident.delete(e);adj.get(other).delete(e);removed.add(e);queue.push(other);
 }
 const choices=cycles.filter(e=>adj.get(e.a).size&&adj.get(e.b).size);
 const quota=Math.round(choices.length*forgotten.circulation/100);
 const paths=new Set(choices.slice(0,quota));
 for(const e of cycles){
  m.spend();
  if(paths.has(e))keep(e);else removed.add(e);
 }
 const stats={removed:removed.size,shortened:0,meters:0,alleys:0,shortcuts:paths.size,lines:[]};
 const retain=(list,test)=>{
  let n=0;
  for(const item of list){m.spend();if(test(item))list[n++]=item;}
  list.length=n;
 };
 retain(segments,z=>!removed.has(z.e));
 retain(edges,e=>!removed.has(e));retain(nodes,p=>adj.get(p).size);
 for(const e of edges){
  m.spend();if(e.primary||fixed.has(e))continue;
  const d=data.get(e),shortcut=paths.has(e);
  const alley=forgotten.alleys&&!shortcut&&d.sites.length<=2;
  if(shortcut&&forgotten.footpaths)e.width=1.5;
  else if(alley)e.width=Math.min(e.width,streets?.alley??2.5);
  else e.width=Math.min(e.width,streets?.local??5);
  if(alley)stats.alleys++;
  // Cut only the outer straight segment. Preserve the last frontage plus
  // 14 m, and keep a full segment near a bend or the opposite junction.
  if(forgotten.trim&&d.sites.length){
   let lo=d.length,hi=0;
   for(const s of d.sites){m.spend();lo=Math.min(lo,s.station);hi=Math.max(hi,s.station);}
   let cut=0;
   for(const start of [true,false]){
    const p=start?e.a:e.b,z=start?d.first:d.last;
    if(adj.get(p).size!==1)continue;
    const n=Math.floor(Math.min((start?lo:d.length-hi)-14,z.len-20));
    if(n<2)continue;
    const shift=start?n:-n;
    z.len-=n;
    p.x=p.x+shift*z.u||0;p.y=p.y+shift*z.v||0;
    if(start)for(const s of d.sites){m.spend();s.station-=n;}
    cut+=n;
   }
   if(cut){stats.shortened++;stats.meters+=cut;}
  }
  if(shortcut||alley)stats.lines.push({kind:shortcut?(forgotten.footpaths?'footpath':'loop'):'alley',
   width:e.width,points:[e.a,...e.interior,e.b].map(({x,y})=>({x,y}))});
 }
 field.localPlan=stats;
}

// RR-35–40. Solve a street face in station order. Keep the selected
// road station fixed and aim the entrance normal into the usable lot.
function nwMasterBuilders(homes,field,m){
 const {setback,alignment,variety,fill}=field.options.advanced.builders;
 const seed=field.options.seeds?.buildings??field.seed;
 const draw=(s,key,n)=>{m.spend();return nwDiversityWord(seed,'buildings',s.key,key)%n;};
 const blocks=new Map(),blend=alignment/100;
 for(const s of homes){
  m.spend();
  if(s.crown)continue;
  const source=field.options.districts?.get(s.district)??field.options.stamps;
  if(source&&draw(s,'stamp-share',100)<source.percent)continue;
  const key=s.e.key+':'+s.sign;
  if(!blocks.has(key))blocks.set(key,[]);
  blocks.get(key).push(s);
  const profile=NW_QUARTERS[s.district];
  const base=(profile?.setback??7)-7;
  const jitter=(draw(s,'recess',201)-100)/100;
  s.line=6+setback*.024+base*.46-(s.e.width-5)*.13+jitter*.72;
  // Find the middle of the rear cross-section. Use side intersections
  // instead of a vertex average, which would bias clipped corners.
  const basePoint=s.offset(0);
  let left=Infinity,right=-Infinity,area=0;
  const along=p=>(p.x-basePoint.x)*s.u+(p.y-basePoint.y)*s.v;
  const depth=p=>((p.y-basePoint.y)*s.u-(p.x-basePoint.x)*s.v)*s.sign;
  for(const [i,p] of s.ring.entries()){
   m.spend();const q=s.ring[(i+1)%s.ring.length];
   area+=(p.x-basePoint.x)*(q.y-basePoint.y)-(p.y-basePoint.y)*(q.x-basePoint.x);
   const a=depth(p)-14,b=depth(q)-14;
   if((a>0)===(b>0))continue;
   const t=along(p)+(along(q)-along(p))*a/(a-b);
   left=Math.min(left,t);right=Math.max(right,t);
  }
  s.turn=left<right?-s.sign*Math.max(-.105,Math.min(.105,(left+right)/24))*(1-blend):0;
  if(Math.abs(s.turn)<.004)s.turn=0;
  const room=Math.max(-1,Math.min(1,(area/2-235)/155));
  s.mass=.64+.4*fill/100-.105*room+(draw(s,'volume',201)-100)*variety/100000;
  s.rearWidth=right-left;
 }
 for(const row of blocks.values()){
  row.sort((a,b)=>{m.spend();return a.station-b.station;});
  for(const [i,s] of row.entries()){
   const prev=row[i-1],next=row[i+1];
   const near=[prev,next].filter(p=>p&&Math.abs(p.station-s.station)<=32);
   const mean=near.reduce((v,p)=>v+p.line,s.line)/(1+near.length);
   s.recess=Math.round(Math.max(5.85,Math.min(8.65,s.line+(mean-s.line)*blend))*100)/100;
   const choices=NW_QUARTERS[s.district]?.forms??NW_HOUSE_FORMS;
   const fixed=s.form??field.options.form;
   if(fixed!=='mixed')continue;
   let form=choices[nwDiversityWord(seed,'districts',s.key,'form')%choices.length];
   if(draw(s,'adapt',100)<variety){
    const candidates=choices.filter(k=>!near.includes(prev)||k!==prev.form);
    const preferred=candidates.filter(k=>s.rearWidth>=15?['courtyard','U','T'].includes(k):['irregular','L','T'].includes(k));
    const pool=preferred.length?preferred:candidates;
    if(pool.length)form=pool[draw(s,'neighbor',pool.length)];
   }
   s.form=form;
  }
 }
}

// RR-42–46. Use the actual occupied frontage after district quotas and
// road refinement. Blend physical preferences without reassigning sites.
function nwLivingQuarters(homes,field,m){
 const {identity,transition,lanes}=field.options.advanced.quarters;
 const power=identity/100,seed=field.options.seeds?.districts??field.seed;
 const profiles={
  merchant:{width:.19,depth:.82,line:5.9,mass:1.24,height:10,forms:['T','T','U']},
  noble:{width:1.65,depth:1.6,line:8.55,mass:1.06,height:12,forms:['courtyard','courtyard','U']},
  artisan:{width:.78,depth:1.2,line:6.65,mass:1.08,height:5,forms:['irregular','irregular','L']},
  residential:{width:.85,depth:.92,line:7.5,mass:.88,height:4,forms:['L','T','L','U']},
  outskirts:{width:1.25,depth:1.25,line:8.35,mass:.8,height:3,forms:['L','irregular']}
 };
 const active=homes.filter(s=>!s.crown);
 const nearby=nwTownIndex(active,56,m),streets=new Map();
 const report=field.quarterPlan={transitions:[],lanes:[]};
 const word=(s,k)=>{m.spend();return nwDiversityWord(seed,'districts',s.key,k);};
 for(const s of homes){
  m.spend();
  const pack=field.options.districts?.get(s.district)??field.options.stamps;
  const stamp=pack&&nwDiversityWord(field.options.seeds?.buildings??field.seed,'buildings',s.key,'stamp-share')%100<pack.percent;
  if(!streets.has(s.e))streets.set(s.e,{shops:0,total:0,protected:false});
  const row=streets.get(s.e);row.total++;
  if(s.district==='artisan')row.shops++;
  if(s.crown||stamp||!Object.hasOwn(profiles,s.district)){row.protected=true;continue;}
  const own=profiles[s.district];
  if(!power)continue;
  const weights=new Map([[s.district,2800]]);
  if(transition)for(const j of nearby(s)){
   m.spend();const p=active[j];
   if(p===s||!Object.hasOwn(profiles,p.district))continue;
   const weight=Math.round(3136-(s.x-p.x)**2-(s.y-p.y)**2);
   if(weight>0)weights.set(p.district,(weights.get(p.district)??0)+weight*(p.e===s.e?2:1));
  }
  const total=[...weights.values()].reduce((a,b)=>a+b,0);
  const share=(1-weights.get(s.district)/total)*transition/100;
  const mix=(k,base,strength=power)=>{
   let sum=0;
   for(const [name,w] of weights){m.spend();sum+=profiles[name][k]*w;}
   const target=own[k]+(sum/total-own[k])*transition/100;
   return base+(target-base)*strength;
  };
  const profile=NW_QUARTERS[s.district];
  s.quarter={width:mix('width',profile.width),depth:mix('depth',profile.depth),
   mass:mix('mass',1),height:mix('height',profile.height),line:mix('line',profile.setback??7.5,1)};
  if(share>.005)report.transitions.push({x:s.x,y:s.y,district:s.district,influence:Math.round(share*100)});
  if(!s.form&&field.options.form==='mixed'&&word(s,'quarter-style')%100<identity){
   let taste=own;
   if(word(s,'quarter-border')%100<transition){
    let pick=word(s,'quarter-neighbor')%total;
    for(const [name,w] of weights)if((pick-=w)<0){taste=profiles[name];break;}
   }
   const choices=taste.forms.filter(k=>Object.hasOwn(NW_TOWN_REGISTRY.forms,k));
   if(choices.length){
    // Repeat a short sequence along each residential street face.
    const index=taste===profiles.residential?
     nwDiversityWord(seed,'districts',s.e.key+':'+s.sign,'row')+Math.floor(s.station/13):
     word(s,'quarter-form');
    s.form=choices[index%choices.length];
   }
  }
 }
 if(lanes)for(const [e,row] of streets){
  m.spend();
  if(e.primary||e.approach||e.width>=7||row.protected||row.shops*2<=row.total)continue;
  e.width=Math.min(e.width,field.options.advanced.streets?.alley??2.5);
  report.lanes.push({width:e.width,points:[e.a,...e.interior,e.b].map(({x,y})=>({x,y}))});
 }
}

function nwRouteTown(input,field,m){
 if(field.options.crown&&field.options.crown.buildings.length>field.target)nwGenFail('more landmarks than buildings');
 const network=nwStreetNetwork(field,m),{nodes,edges}=network;
 // Reserve the valley before choosing frontage, civic sites or access stations.
 const land=field.options.land;
 if(land)land.route(network,field.boundary,m);
 let sites=nwStreetSites(network,field,m);
 // One bounded second spacing pass. Preserve the chosen graph and all
 // junction angles. Never lower the target or occupy reserved land.
 if(!sites){
  for(const p of [...nodes,...edges.flatMap(e=>e.interior),...(field.boundary??[])]){m.spend();p.x*=1.5;p.y*=1.5;}
  if(land)land.expand();
  sites=nwStreetSites(network,field,m);
  if(!sites)nwGenFail('insufficient safe frontage for this plan');
 }
 land?.quay?.trim?.(sites,NW_CROWN_SPACES);
 if(field.options.advanced?.highways)nwTownHighways(field,network,sites,m);
 nwTownMix(sites.homes,field,m);
 if(field.options.advanced?.forgotten)nwForgottenStreets(field,network,sites,m);
 if(field.options.advanced?.quarters)nwLivingQuarters(sites.homes,field,m);

 const {homes,centers,open}=sites;
 const {seed,preset,worldNamespace,allocationNamespace,name}=input;
 const project=nwEmptyProject(worldNamespace,allocationNamespace,name),specs=[],links=[];
 function add(key,kind,geometry,payload={}){m.spend();specs.push({key,kind,geometry,payload});}
 function relate(key,kind,source,target,payload={}){m.spend();links.push({key,kind,source,target,payload});}
 const area=outer=>({kind:'area',z:0,polygons:[{outer,holes:[]}]});
 // Convex envelope of the network with space for frontage on both sides.
 const cloud=[];
 for(const p of [...nodes,...edges.flatMap(e=>e.interior)])if(!p.approach)for(const x of [-20,20])for(const y of [-20,20]){
  m.spend();cloud.push(nwGenXY(p.x+x||0,p.y+y||0));
 }
 cloud.sort((a,b)=>{m.spend();return a.x-b.x||a.y-b.y;});
 function half(points){
  const h=[];
  for(const p of points){
   m.spend();
   while(h.length>1){
    const a=h.at(-2),b=h.at(-1);
    if((b.x-a.x)*(p.y-a.y)>(b.y-a.y)*(p.x-a.x))break;
    h.pop();
   }
   h.push(p);
  }
  h.pop();return h;
 }
 const border=!field.boundary&&land?.quay?.outline?nwFrontierEnvelope(edges,m):null;
 const outer=field.boundary??(field.frontierPlan?nwFrontierEnvelope(edges,m):border?.every(land?.quay?.outline)?border:[...half(cloud),...half(cloud.reverse())]);
 if(field.options.lots)nwSurveySites(sites,field,m,outer);
 add('settlement','settlement',area(outer));
 if(field.options.districts)for(const name of NW_DISTRICTS){
  const points=homes.filter(s=>s.district===name).flatMap(s=>s.ring.map(p=>({...p})));
  if(!points.length)continue;
  points.sort((a,b)=>{m.spend();return a.x-b.x||a.y-b.y;});
  const key='district:'+name;
  add(key,'region',area([...half(points),...half(points.reverse())]),{role:'conceptual'});
  relate('own:'+key,'admin-owner',key,'settlement');
 }
 for(const p of nodes)add(p.key,'junction',{kind:'point',position:nwGenXYZ(p.x,p.y)});
 for(const e of edges)add(e.key,'road',{kind:'path',interior:e.interior},{
  class:'ordinary',rights:'public',width:e.width,startKey:e.a.key,endKey:e.b.key});
 const civic=[],placements=[],masonry=[],candidates=[],households=[];
 const household=field.options.advanced?.household;
 const charter=field.options.advanced?.charter,estates=[];
 const expanded=field.options.advanced?.expansion===true;
 const masons=field.options.advanced?.masons;
 const compose=(masons||charter)&&field.options.form==='mixed'&&!Object.keys(field.options.advanced.forms).length;
 if(field.options.advanced?.builders)nwMasterBuilders(homes,field,m);
 const end={kind:'endpoint',end:'end'},start={kind:'endpoint',end:'start'};
 for(const s of homes){
  const {key,sign,u,v,e,offset}=s,building='b:'+key,parcel='p:'+key,path='a:'+key;
  const size=(k,n)=>{m.spend();return nwDiversityWord(field.options.seeds?.buildings??seed,'buildings',key,k)%n;};
  const width=6+size('width',3),depth=6+size('depth',3);
  let angle=Math.atan2(sign*v,sign*u)+(s.turn??0);
  if(angle>Math.PI)angle-=2*Math.PI;
  if(angle< -Math.PI)angle+=2*Math.PI;
  const rotation=Math.abs(angle)===Math.PI?Math.PI:Math.round(angle*1e10)/1e10||0;
  const profile=NW_QUARTERS[s.district];
  let setback=s.recess??profile?.setback??7+size('setback',2);
  if(s.quarter){
   const weight=field.options.advanced.quarters.identity/100*(s.recess===undefined ? .85 : .55);
   setback=Math.round((setback+(s.quarter.line-setback)*weight)*1000)/1000;
   s.mass=(s.mass??1)*s.quarter.mass;
  }
  const foot=offset(e.width/2),distance=setback-e.width/2;
  const normal=nwStreetNormal(rotation);
  // Both ends of the path must be perpendicular to their own face.
  const bend=s.turn?offset(e.width/2+distance/2):null;
  const pivot=bend??foot,run=bend?distance/2:distance;
  const entry=nwGenXYZ(pivot.x+run*normal.x||0,pivot.y+run*normal.y||0);
  const ring=[offset(2,-5.5),offset(2,5.5),offset(16,5.5),offset(16,-5.5)];
  add(parcel,'parcel',area(s.ring??(sign>0?ring:ring.reverse())),{role:'independent'});
  const parcelIndex=specs.length-1;
  const form=profile&&field.options.form==='mixed'?profile.forms[nwDiversityWord(field.options.seeds?.buildings??seed,'districts',key,'form')%profile.forms.length]:field.options.form;
  if(s.crown&&NW_CROWN_SPACES.includes(s.crown)){
   relate('own:'+parcel,'admin-owner',parcel,'district:'+s.district);
   const place={s,index:specs.length-1,space:true,custom:false};
   if(['stalls','fountain'].includes(NW_CROWN_STYLE[s.crown].decoration)){
    nwCrownOrnament(s.crown,add,m);
    place.ornamentIndex=specs.length-1;
    place.bearing=(Math.round(rotation*180/Math.PI)+360)%360;
   }
   civic.push(place);continue;
  }
  const source=s.crown?field.options.crown.stamps.get(s.crown):field.options.districts?.get(s.district)??field.options.stamps;
  const stamp=nwChooseHouseStamp(source,s,entry,normal,size,add,m);
  const rule=charter&&!s.crown&&!stamp?charter[s.district]:null;
  let design=compose?masons:null;
  if(rule){
   // Wealth affects bulk and storey height independently of footprint taste.
   s.mass=(s.mass??1)*(.8+rule.wealth/250);
   if(compose)design={complexity:rule.complexity,variety:masons?.variety??75,
    family:size('charter-family',100)<rule.weight?rule.family:'auto'};
  }
  if(field.options.advanced?.universal&&!s.crown&&!stamp)s.compactLot=nwCompactParcel(s.ring,entry,m);
  const polygons=stamp?stamp.polygons:[field.options.form?nwFitHouse(s,entry,normal,s.form??form,size,m,design):
   {outer:nwGenRect(-width/2,0,width,depth),holes:[]}];
  const ports=stamp?.payload.ports??[{key:'entry',point:nwGenXY(0,0),role:'entrance'}];
  const payload={functionalClass:'access-required',height:stamp?.payload.height??(s.quarter?Math.round(s.quarter.height):profile?.height??3)+size('height',profile?3:5),ports};
  if(stamp){
   payload.assetDefinitionId=stamp.key;
   if(stamp.imageKey){
    payload.imageResourceId=stamp.payload.imageResourceId;
    payload.imagePlacement=stamp.payload.imagePlacement;
   }
  }
  add(building,'building',{kind:'localArea',polygons,transform:{...entry,rotation}},payload);
  let estate;
  if(rule){
   payload.height=Math.max(3,payload.height+Math.round((rule.wealth-50)/16));
   estate={district:s.district,index:specs.length-1,extras:[]};
   if(field.options.advanced.universal)Object.assign(estate,{parcelIndex,key});
   estates.push(estate);
  }
  if(s.mason)masonry.push({index:specs.length-1,x:entry.x,y:entry.y,...s.mason});
  if(field.options.advanced?.builders){
   const gap=(entry.y-foot.y)*sign*u-(entry.x-foot.x)*sign*v;
   placements.push({index:specs.length-1,kind:s.crown??(stamp?'stamp':s.mason?.family??s.form??form),
    setback:Math.round(gap*100)/100,angle:Math.round((s.turn??0)*18000/Math.PI)/100||0,
    door:{x:entry.x,y:entry.y},street:foot,...(bend?{bend}:{})});
  }
  if(s.crown){
   if(!stamp)payload.height=NW_CROWN_STYLE[s.crown].height;
   civic.push({s,index:specs.length-1,space:false,custom:!!stamp});
  }
  if(household&&!field.options.advanced.universal&&!s.crown&&!stamp&&s.ring&&size('household-share',100)<(rule?.share??household.share)){
   candidates.push({s,entry,normal,rotation,foot,bend,size,form:s.form??form,masons:design,estate,rule,
    index:specs.length-1,parcelIndex,polygons,place:placements.at(-1),masonry:s.mason?masonry.at(-1):null,
    rank:size('household-priority',0x100000000)});
  }
  add(path,'accessPath',{kind:'freePath',points:[entry,...(bend?[nwGenXYZ(bend.x,bend.y)]:[]),nwGenXYZ(foot.x,foot.y)]},{width:1,rights:'public'});
  for(const item of [parcel,building])relate('own:'+item,'admin-owner',item,s.district?'district:'+s.district:'settlement');
  relate('bind:'+key,'access-binding',building,path,{slot:'pedestrian',entrance:{kind:'port',key:ports[0].key},providerPort:{...start},mode:'pedestrian'});
  relate('join:'+key,'connection',path,e.key,{sourcePort:{...end},targetPort:{kind:'roadStation',distance:s.station,side:sign>0?'left':'right'},mode:'pedestrian'});
 }
 // Append only after the original town has reserved all of its records.
 const routed=household?.driveway!==false,courts=[],guilds=[],growth=[];
 // A native roof costs one object and one setting. Reserve room for
 // civic appearance and scatter before filling any remaining slots.
 const spaces=civic.filter(c=>c.space).length;
 const fixed=charter?1+2*civic.filter(c=>!c.custom).length+(spaces?1+3*spaces:0):0;
 // Leave room for physical edits. Older recipes keep their original
 // capacity decisions, including any default-roof fallback.
 const geography=land?.reservedEntities??0;
 const reserve=expanded?fixed+64:charter?fixed+Math.min(2*estates.length,Math.max(0,Math.floor((NW_LIMITS.entities-specs.length-fixed-geography)*.7))):0;
 let capacityLimited=false;
 for(const row of candidates.sort((a,b)=>a.rank-b.rank)){
  const room=count=>specs.length+geography+reserve+count*(routed?2:1)<=NW_LIMITS.entities&&links.length+count*(routed?3:1)+(expanded?64:0)<=NW_LIMITS.relations;
  if(!room(1)){capacityLimited=true;break;}
  if(household.guild){
   const trade=row.rule?.trade==='inherit'||!row.rule?household.guild:row.rule.trade;
   row.trade=trade==='auto'?nwEstateTrade(row):trade;
   row.guild=NW_ESTATE_GUILDS[row.trade];
   const {plans}=row.guild;
   if(row.masons?.family==='auto'&&row.masons.complexity>row.size('guild-design',100))
    row.masons={...row.masons,family:plans[row.size('guild-plan',plans.length)]};
  }
  if(expanded)row.expanded=true;
  let court=household.layout?nwInnerCourt(row,household,m):null;
  if(court&&!room(court.extras.length)){capacityLimited=true;court=null;}
  const fit=court??nwHouseholdFit(row,household,m);
  if(!fit)continue;
  if(row.guild){
   const {x,y}=court?.center??fit.anchor;
   guilds.push({trade:row.trade,district:row.s.district??null,x,y,main:row.index,parcel:row.parcelIndex,
    members:(court?.extras??[fit]).map((_,i)=>specs.length+i*(routed?2:1))});
  }
  if(household.growth)nwGrowEstate(row,fit,court,household.growth,specs.length,routed?2:1,growth,m);
  row.polygons[0]=fit.main;
  if(court){
   const {door,center,width,depth,layout}=court;
   Object.assign(specs[row.index].geometry.transform,door);
   specs[row.index+1].geometry.points[0]=door;
   if(row.place){
    row.place.door={x:door.x,y:door.y};
    const {sign,u,v}=row.s;
    row.place.setback=Math.round(((door.y-row.foot.y)*sign*u-(door.x-row.foot.x)*sign*v)*100)/100;
   }
   if(row.masonry)Object.assign(row.masonry,{x:door.x,y:door.y});
   courts.push({main:row.index,parcel:row.parcelIndex,x:center.x,y:center.y,width,depth,layout,
    rotation:row.rotation,members:court.extras.map((_,i)=>specs.length+i*(routed?2:1))});
  }
  if(row.masonry){
   Object.assign(row.masonry,fit.mason);
   if(row.place)row.place.kind=fit.mason.family;
  }
  for(const [i,extra] of (court?.extras??[fit]).entries()){
   const {s}=row,key='household:'+s.key+(i?':part:'+i:''),path='walk:'+key;
   const index=specs.length;
   add(key,'building',extra.geometry,routed?{functionalClass:'access-required',height:extra.height,ports:[{key:'entry',point:nwGenXY(0,0),role:'entrance'}]}:
    {functionalClass:'decorative',height:extra.height,ports:[]});
   if(routed)add(path,'accessPath',{kind:'freePath',points:extra.points},{width:1,rights:'public'});
   relate('own:'+key,'admin-owner',key,s.district?'district:'+s.district:'settlement');
   if(routed){
    relate('bind:'+key,'access-binding',key,path,{slot:'pedestrian',entrance:{kind:'port',key:'entry'},providerPort:{...start},mode:'pedestrian'});
    relate('join:'+key,'connection',path,s.e.key,{sourcePort:{...end},targetPort:{kind:'roadStation',distance:s.station,side:s.sign>0?'left':'right'},mode:'pedestrian'});
   }
   if(row.estate)row.estate.extras.push(index);
   households.push({index,main:row.index,parcel:row.parcelIndex,kind:extra.kind,x:extra.anchor.x,y:extra.anchor.y,gap:extra.gap});
  }
 }
 const result=nwEmitTown(project,specs,links,allocationNamespace,{version:field.options.hearts?3:NW_DIVERSITY_VERSION,seed,preset},m);
 const location=({key,x,y,center,district})=>({key,x,y,center,...(district?{district}:{})});
 const {crown,land:reservation,...options}=field.options;
 if(options.advanced){
  const degrees=new Map(nodes.map(p=>[p,0]));
  for(const e of edges)for(const p of [e.a,e.b]){m.spend();degrees.set(p,degrees.get(p)+1);}
  options.junctionMix={deadEnds:[...degrees.values()].filter(n=>n===1).length,intersections:[...degrees.values()].filter(n=>n>=3).length};
 }
 const settlement={target:field.target,outer,centers:centers.map(location),sites:homes.map(location),open:open.map(location),
  roads:edges.length,junctions:nodes.length,cycles:edges.length-nodes.length+1,...options};
 if(options.hearts||options.advanced?.estates){
  settlement.heartBounds=field.heartBounds;
  if(household){
   const id=i=>project.world.entities[i].id;
   settlement.household={attempted:candidates.length,capacityLimited,properties:households.map(({index,main,parcel,...p})=>
    ({...p,id:id(index),principalId:id(main),parcelId:id(parcel),pathId:routed?id(index+1):null}))};
   if(household.growth)settlement.household.growth=growth.map(({index,main,parcel,...p})=>
    ({...p,id:id(index),principalId:id(main),parcelId:id(parcel)}));
   if(household.guild)settlement.household.guilds=guilds.map(({main,parcel,members,...p})=>
    ({...p,principalId:id(main),parcelId:id(parcel),memberIds:members.map(id)}));
   if(household.layout)settlement.household.courts=courts.map(({main,parcel,members,...p})=>
    ({...p,principalId:id(main),parcelId:id(parcel),memberIds:members.map(id)}));
  }
  if(charter){
   // Overlapping district hulls cannot identify the owner of a roof.
   // Assign styles by lot, including all its wings or none.
   const rows=[],roofs=[];
   let remaining=expanded?Infinity:NW_LIMITS.entities-specs.length-fixed-geography;
   // Interleave districts so a late district still receives roofs when
   // only a fraction of the town fits the native appearance budget.
   const queues=new Map();
   for(const estate of estates){
    m.spend();
    if(!queues.has(estate.district))queues.set(estate.district,[]);
    queues.get(estate.district).push(estate);
   }
   const ordered=[];
   for(let i=0;queues.size;i++)for(const [key,queue] of queues){
    if(i<queue.length)ordered.push(queue[i]);
    else queues.delete(key);
   }
   for(const {district,index,extras,parcelIndex,key} of ordered){
    m.spend();
    const {material,profile}=charter[district],members=[index,...extras];
    const styled=remaining>=2*members.length;
    if(styled)remaining-=2*members.length;
    const ids=members.map(i=>project.world.entities[i].id);
    if(styled)for(const i of members){
     m.spend();
     const e=project.world.entities[i];
     roofs.push({targetId:e.id,settings:{generatedRoofFields:['profile','material','visualHeightMetres'],roof:{profile,material,visualHeightMetres:Math.min(30,e.payload.height)}}});
    }
    const {x,y}=specs[index].geometry.transform;
    rows.push({...(key?{key,parcelId:project.world.entities[parcelIndex].id}:{}),district,x,y,principalId:ids[0],memberIds:ids.slice(1),styled});
   }
   settlement.charter=rows;
   if(roofs.length){result.canvas=nwEmptyCanvas();result.canvas.objects.push(...roofs);}
  }
  if(masons||charter)settlement.masons=masonry.map(({index,...p})=>({...p,id:project.world.entities[index].id}));
  if(field.quarterPlan)settlement.quarters=field.quarterPlan;
  if(field.options.advanced?.builders)settlement.builders=placements.map(({index,...p})=>({...p,id:project.world.entities[index].id}));
  if(field.landPlan){
   const lots=project.world.entities.filter(e=>e.kind==='parcel');
   for(const [i,parcel] of field.landPlan.parcels.entries()){m.spend();parcel.id=lots[i].id;}
   settlement.landholders=field.landPlan;
  }
  if(field.frontierPlan)settlement.frontier={...field.frontierPlan,boundary:outer};
  if(field.localPlan)settlement.forgotten=field.localPlan;
  if(field.highwayPlan)settlement.highways=field.highwayPlan;
  if(options.hearts)for(const [i,c] of settlement.centers.entries()){
   c.kind=options.hearts[i].kind;
   c.population=settlement.sites.slice(0,field.target).filter(s=>{m.spend();return s.center===i;}).length;
  }
 }
 if(crown){
  settlement.landmarks=civic.map(({s,index,space,custom,ornamentIndex,bearing})=>({
   ...(ornamentIndex?{ornament:project.world.entities[ornamentIndex].id,bearing}:{}),
   ...location(s),kind:s.crown,space,custom,id:project.world.entities[index].id,color:NW_CROWN_STYLE[s.crown].color,
   approach:s.e.width,requested:crown.stamps.has(s.crown)
  }));
  settlement.sites=settlement.sites.slice(0,field.target);
 }
 return {...result,settlement};
}

// Compute the entrance normal from a quantized heading using fixed
// arithmetic so browser math-library rounding does not enter saved points.
// Range reduction keeps the Taylor argument within pi/4.
function nwStreetNormal(angle){
 const turns=Math.round(angle/(Math.PI/2)),x=angle-turns*(Math.PI/2);
 let sin=x,cos=1,a=x,b=1;
 for(let k=2;k<=18;k+=2){
  a*=-x*x/(k*(k+1));b*=-x*x/((k-1)*k);sin+=a;cos+=b;
 }
 const [u,v]=[[cos,sin],[-sin,cos],[-cos,-sin],[sin,-cos]][(turns+4)%4];
 return {x:-v,y:u};
}

// Batch IV. Subdivide only after the street plan and addresses are fixed.
// Settings are transient. The standard editor receives ordinary area rings.
function nwGenerateParcelTown(input,settings,roads,lots,m=nwCreateStructureMeter()){
 return nwPlanTownField(input,settings,m,{...nwStreetOptions(roads),lots:nwParcelOptions(lots)});
}
function nwParcelOptions(lots){
 return nwCheckTownGroup('parcels',lots,'parcel settings');
}

// RR-28–33. Use the final street widths, junction arms and occupied
// frontage. A crossing on the far side of a street is not a corner.
function nwLandSurvey({homes,open,segments,centers},field,m){
 const arms=new Map(),density=nwTownIndex(homes,46,m);
 function arm(p,x,y){
  if(!arms.has(p))arms.set(p,[]);
  arms.get(p).push({x,y});
 }
 for(const z of segments){
  m.spend();
  if(z.a===z.e.a)arm(z.a,z.u,z.v);
  if(z.b===z.e.b)arm(z.b,-z.u,-z.v);
 }
 const config=field.options.advanced.landholders;
 // The intersection clearance can displace the nearest frontage by one
 // slot. Only the first occupied or reserved site on each side qualifies.
 const ends=new Map();
 if(config.corners)for(const s of [...homes,...open]){
  m.spend();
  const key=s.e.key+':'+s.sign;
  if(!ends.has(key))ends.set(key,{first:s,last:s});
  const row=ends.get(key);
  if(row.first.station>s.station)row.first=s;
  if(row.last.station<s.station)row.last=s;
 }
 for(const s of homes){
  let pressure=0;
  for(const i of density(s)){
   m.spend();const p=homes[i];
   if(p!==s)pressure+=Math.max(0,1-((s.x-p.x)**2+(s.y-p.y)**2)/46**2);
  }
  const gap=Math.min(...centers.map(c=>(s.x-c.x)**2+(s.y-c.y)**2));
  const urban=.75*Math.min(1,pressure/8)+.25*Math.max(0,1-gap/10000);
  s.room=(1-2*urban)*config.contrast/100;
  s.street=(s.e.width-5)/3*config.street/100;
  s.corner=0;
  const z=s.segment;
  if(config.corners)for(const end of [-1,1]){
   const p=end<0?z.a:z.b,links=arms.get(p);
   if(!links||links.length<3||(p.x-s.x)**2+(p.y-s.y)**2>33**2)continue;
   const row=ends.get(s.e.key+':'+s.sign);
   if((end<0?row.first:row.last)!==s)continue;
   if(links.some(a=>{m.spend();return (a.y*s.u-a.x*s.v)*s.sign>.5;})){
    s.corner=end;break;
   }
  }
 }
}

function nwSurveySites(sites,field,m,outer){
 const owners=field.options.advanced?.landholders;
 const bounds=[];
 if(owners){
  nwLandSurvey(sites,field,m);
  // The old natural hull has a 20 m margin. Frontier and drawn
  // silhouettes already reserve the larger corridor at construction.
  if(!field.boundary&&!field.frontierPlan)for(const [i,p] of outer.entries()){
   m.spend();const q=outer[(i+1)%outer.length],x=q.y-p.y,y=p.x-q.x,len=Math.sqrt(x*x+y*y);
   bounds.push({u:x/len,v:y/len,b:(p.x*x+p.y*y)/len-.15});
  }
 }
 const {homes,open,segments}=sites,{seed,options:{lots}}=field;
 const draw=(s,tag)=>{m.spend();return nwDiversityWord(field.options.seeds?.parcels??seed,'parcels',s.key,tag)/0x100000000;};
 const nearby=nwTownIndex(segments,24,m,true);
 const variation=lots.variation/100;
 // A convex support cut never expands a lot. Work in world coordinates
 // and snap only after the last cut, keeping a gap on each side.
 function clip(s,u,v,b){
  const ring=s.ring,next=[];
  let a=ring.at(-1),x=a.x*u+a.y*v-b;
  for(const p of ring){
   m.spend();
   const y=p.x*u+p.y*v-b;
   if((x>0)!==(y>0)){
    const t=x/(x-y);
    next.push({x:a.x+(p.x-a.x)*t,y:a.y+(p.y-a.y)*t});
   }
   if(y<=0)next.push(p);
   a=p;x=y;
  }
  s.ring=next;
 }
 for(const s of homes){
  const {offset,sign}=s,front=s.e.width/2+.35;
  const profile=s.crown?{width:1.5,depth:1.5}:s.quarter??NW_QUARTERS[s.district];
  const flare=k=>variation*(draw(s,k)*3-1.5);
  if(!owners){
   const side=k=>5.65+Math.min(100,lots.frontage*(profile?.width??1))*.062*(1-variation*.55*draw(s,k));
   const back=k=>16.6+Math.min(100,lots.depth*(profile?.depth??1))*.032*(1-variation*.88*draw(s,k));
   // Claim a wider rear yard for multi-wing layouts before normal
   // street, terrain and neighbouring-property cuts are applied.
   const yard=field.options.advanced?.universal&&!s.crown&&field.options.advanced.household.layout&&
    nwDiversityWord(field.options.seeds.buildings,'buildings',s.key,'household-share')%100<field.options.advanced.charter[s.district].share;
   const l=side('left'),r=side('right'),a=back('rearLeft'),b=back('rearRight');
   const extra=yard?Math.min(1.25,lots.depth*.015,20-Math.max(a,b)):0;
   // Flare the back line at bends. Adjacent claims and other streets
   // below take precedence over the requested dimensions.
   s.ring=[offset(front,-l),offset(front,r),offset(b+extra,Math.max(5.6,r+flare('r')+extra/2)),offset(a+extra,-Math.max(5.6,l+flare('l')+extra/2))];
  }else{
   // Narrower holdings on busy streets. Depth varies along a block
   // around one common rear line. Cap all requests inside 26 m.
   const span=Math.min(13,Math.max(5.65,5.65+Math.min(1,lots.frontage*(profile?.width??1)/100)*
    (5.9+3.1*s.room-1.9*s.street)*(1-.32*variation*draw(s,'width'))));
   const block=draw({key:s.e.key+':'+sign},'rear');
   const depth=16.6+Math.min(1,lots.depth*(profile?.depth??1)/100)*(3.35+2*s.room+.45*s.street);
   const rear=k=>Math.max(16.6,Math.min(22,depth+variation*(2*block+1.6*draw(s,k)-1.8)));
   const extent=(end,shift)=>Math.max(5.6,Math.min(13,span+shift+(s.corner===end?1.8:0)));
   s.ring=[offset(front,-extent(-1,0)),offset(front,extent(1,0)),
    offset(rear('rearRight'),extent(1,flare('r'))),offset(rear('rearLeft'),-extent(-1,flare('l')))];
  }
  if(sign<0)s.ring.reverse();
  if(owners){
   // A diagonal setback faces the intersecting street. Keep a clear
   // entrance even where another road or parcel also clips this corner.
   if(s.corner){
    const x=s.corner*s.u+sign*s.v,y=s.corner*s.v-sign*s.u;
    const base=offset(front);
    clip(s,x,y,base.x*x+base.y*y+5.8);
   }
   for(const {u,v,b} of bounds){
    m.spend();if(b-s.x*u-s.y*v<19)clip(s,u,v,b);
   }
  }
  for(const z of nearby(s)){
   m.spend();if(z===s.segment)continue;
   const t=Math.max(0,Math.min(z.len,(s.x-z.a.x)*z.u+(s.y-z.a.y)*z.v));
   const x=z.a.x+t*z.u,y=z.a.y+t*z.v,dx=x-s.x,dy=y-s.y;
   const d=Math.sqrt(dx*dx+dy*dy);
   if(d>23)continue;
   clip(s,dx/d,dy/d,(x*dx+y*dy)/d-z.e.width/2-.22);
  }
 }
 // Each site passed the oriented 5.6 x 7.6 half-extent clearance
 // test. Split on the widest separating axis of slightly smaller
 // protected cores. A single cut serves both owners, including parks.
 const support=(s,u,v)=>5.3*Math.abs(s.u*u+s.v*v)+7.35*Math.abs(s.u*v-s.v*u);
 const all=[...homes,...open],radius=owners?39:36,neighbors=nwTownIndex(all,radius+1,m);
 for(const [i,s] of homes.entries())for(const j of neighbors(s)){
  if(j<=i)continue;
  m.spend();const p=all[j],dx=p.x-s.x,dy=p.y-s.y;
  if(dx*dx+dy*dy>radius*radius)continue;
  let best=-Infinity,u,v,start;
  for(const [x,y] of [[s.u,s.v],[-s.v,s.u],[p.u,p.v],[-p.v,p.u]]){
   m.spend();
   const delta=dx*x+dy*y,r=support(s,x,y),gap=Math.abs(delta)-r-support(p,x,y);
   if(gap>best){
    best=gap;u=delta<0?-x:x;v=delta<0?-y:y;start=s.x*u+s.y*v+r;
   }
  }
  if(best<.39)nwGenFail('parcel clearance');
  // Neighbors on one face of a straight segment negotiate a single
  // tilted divider. Recompute support for both cores before accepting.
  const pair=owners&&p.ring&&s.segment===p.segment&&s.sign===p.sign;
  const split=owners?owners.division/100:variation;
  if(pair&&best>1){
   const slope=(draw(s,'tilt:'+p.key)-.5)*split*Math.min(.32,(best-.5)/9);
   const len=Math.sqrt(1+slope*slope),x=(u-v*slope)/len,y=(v+u*slope)/len;
   const room=dx*x+dy*y-support(s,x,y)-support(p,x,y);
   if(room>.39){u=x;v=y;best=room;start=s.x*u+s.y*v+support(s,u,v);}
  }
  const b=start+best*(.5+(pair ? .54 : .32)*split*(draw(s,'boundary:'+p.key)-.5));
  clip(s,u,v,b-.08);
  if(p.ring)clip(p,-u,-v,-b-.08);
 }
 const snap=n=>Math.round(n*1e6)/1e6||0;
 for(const s of homes){
  field.options.land?.trimApproach?.(s,clip,m);
  // Remove tiny cut remnants by a chord inside the convex cell.
  const r=s.ring,base=owners?s.offset(s.e.width/2+.35):null;
  const onFront=p=>Math.abs((p.y-base.y)*s.u-(p.x-base.x)*s.v)<1e-5;
  for(let i=0;i<r.length;){
   m.spend();const p=r[i],q=r[(i+1)%r.length];
   if((p.x-q.x)**2+(p.y-q.y)**2<.04**2){r.splice(owners&&onFront(p)?(i+1)%r.length:i,1);i=0;}
   else i++;
  }
  s.ring=r.map(p=>nwGenXY(snap(p.x),snap(p.y)));
 }
 if(owners){
  const parcels=homes.map(s=>{
   const origin=s.offset(s.e.width/2+.35);
   let twice=0,depth=0,left=Infinity,right=-Infinity;
   for(const [i,p] of s.ring.entries()){
    m.spend();const q=s.ring[(i+1)%s.ring.length];
    twice+=p.x*q.y-p.y*q.x;
    const x=p.x-origin.x,y=p.y-origin.y,d=(y*s.u-x*s.v)*s.sign,t=x*s.u+y*s.v;
    depth=Math.max(depth,d);
    if(Math.abs(d)<.00001){left=Math.min(left,t);right=Math.max(right,t);}
   }
   if(!(right>left&&twice>0))nwGenFail('lost parcel frontage');
   return {area:Math.round(twice*50)/100,frontage:Math.round((right-left)*100)/100,
    depth:Math.round(depth*100)/100,corner:!!s.corner};
  });
  field.landPlan={parcels,corners:parcels.filter(p=>p.corner).length};
 }
}

// Batch V. A family is a generation preference, never a saved constraint.
function nwGenerateArchitectTown(input,settings,roads,lots,form,m=nwCreateStructureMeter()){
 if(!nwTownFieldValid('buildings','form',form))nwGenFail('building form');
 return nwPlanTownField(input,settings,m,{...nwStreetOptions(roads),lots:nwParcelOptions(lots),form});
}

// IX-F. Work in the original entrance frame. The main door moves back
// along its existing approach, leaving a clear axis through the court.
function nwInnerCourt(row,options,m){
 const {s,entry,normal:n,rotation,foot,bend,size,form,masons}=row;
 const local=(x,y)=>nwGenXYZ(entry.x+x*n.y+y*n.x||0,entry.y-x*n.x+y*n.y||0);
 const planes=s.ring.map((p,i)=>{
  m.spend();
  const q=s.ring[(i+1)%s.ring.length],dx=q.x-p.x,dy=q.y-p.y;
  return {a:dy*n.y+dx*n.x,b:dy*n.x-dx*n.y,c:dy*(p.x-entry.x)-dx*(p.y-entry.y)-.66*Math.hypot(dx,dy)};
 });
 // Each rectangular envelope must lie inside every inset half-plane.
 function fits(l,r,f,b){
  for(const p of planes){
   m.spend();
   if(p.a*(p.a>0?r:l)+p.b*(p.b>0?b:f)>p.c)return false;
  }
  return true;
 }
 const sign=size('court-hand',2)?1:-1;
 const pool={noble:['stable','cottage','workshop'],merchant:['workshop','shed'],artisan:['workshop','workshop','shed'],
  outskirts:['stable','shed','cottage'],residential:['shed','workshop','cottage']}[s.district]??['shed','workshop'];
 const {guild}=row;
 const chosen=guild?.wing??(options.kind==='auto'?pool[size('court-use',pool.length)]:options.kind);
 const forms={lodge:[3.5,2.25,3.2],shed:[2.35,3,2.6],workshop:[3.7,4.2,3.5],stable:[5.3,3.45,4],cottage:[4.8,4.2,4.5]};
 if(guild)for(const key of [guild.wing,guild.store])forms[key]=NW_ESTATE_WINGS[key].slice(1);
 const gap=guild?.gap??(chosen==='cottage'?2:1.55);
 const half=2+size('court-width',7)*.16;
 const styles=guild?.layouts??['enclosed','ell','yard','yard'];
 const preferred=styles[size('court-layout',styles.length)];
 const layouts=options.layout==='auto'?[...new Set([preferred,'yard','ell'])]:[options.layout];
 // Fit the gate and the rear house together, allowing for street setback.
 for(const layout of layouts)for(const shift of (layout==='enclosed'?[0,-1,-2,1,2]:[0]))for(const hand of [sign,-sign]){
  const extras=[];
  let back=0,maxArea=0;
  function append(kind,x,y,w,d,turn,route){
   const angle=rotation+turn;
   const bearing=(angle>Math.PI?angle-2*Math.PI:angle<=-Math.PI?angle+2*Math.PI:angle)||0;
   const anchor=local(x,y);
   extras.push({kind,height:forms[kind][2],anchor,gap,geometry:{kind:'localArea',
    polygons:[{outer:nwGenRect(-w/2,0,w,d),holes:[]}],transform:{...anchor,rotation:bearing}},
    points:options.driveway?[anchor,...route,...(bend?[nwGenXYZ(bend.x,bend.y)]:[]),nwGenXYZ(foot.x,foot.y)]:null});
   maxArea=Math.max(maxArea,w*d);
  }
  // The side doors face one another across an unobstructed central strip.
  function wing(side,start,kind,k){
   const [span,depth]=forms[kind];
   const w=span+size('court-span'+k,5)*.15,d=depth+size('court-depth'+k,4)*.15;
   const x=side*half,y=start+w/2;
   if(!fits(Math.min(x,x+side*d),Math.max(x,x+side*d),start,start+w))return false;
   append(kind,x,y,w,d,-side*Math.PI/2,[local(0,y)]);
   back=Math.max(back,start+w);
   return true;
  }
  const gate=layout==='enclosed',ell=layout==='ell';
  if(gate){
   // On wide frontages, fit a separate store beyond the lodge or
   // shed. Leave the central opening and both side approaches clear.
   let fitted=0;
   for(const side of [hand,-hand]){
    const face=shift-.5,depth=side===hand?2.25:2.1;
    if(row.expanded){
     const inner=2.85,outer=2.45,edge=1.3+inner+gap;
     const l=side*1.3,r=side*(edge+outer);
     if(fits(Math.min(l,r),Math.max(l,r),face-depth,face)){
      for(const [kind,mid,span] of [[side===hand?'lodge':'shed',1.3+inner/2,inner],['shed',edge+outer/2,outer]]){
       const x=side*mid;
       append(kind,x,face,span,depth,Math.PI,[local(x,shift+.4),local(0,shift+.4)]);
      }
      fitted++;continue;
     }
    }
    for(const span of [4.8,4,3.2]){
     const x=side*(1.3+span/2);
     if(!fits(x-span/2,x+span/2,face-depth,face))continue;
     append(side===hand?'lodge':'shed',x,face,span,depth,Math.PI,[local(x,shift+.4),local(0,shift+.4)]);
     fitted++;break;
    }
   }
   if(fitted!==2)continue;
  }
  // Long wings can reach towards the street, keeping the front door
  // inside the lot. Test the full slab before using the forward position.
  const forward=ell&&chosen!=='shed'&&fits(Math.min(0,hand*(half+forms[chosen][1]+.45)),Math.max(0,hand*(half+forms[chosen][1]+.45)),-1.55,0);
  const start=gate?shift+gap-.5:forward?-1.55:ell?-.45:.15;
  if(!wing(hand,start,chosen,0))continue;
  const companion=guild?.store??(ell||chosen!=='shed'?'shed':'workshop');
  if(!wing(ell?hand:-hand,ell?back+gap:start+size('court-offset',5)*.25,companion,1))continue;
  const rear=Math.max(shift+5,back+gap);
  if(!fits(-half,half,shift,rear))continue;
  // Fit a principal across the back. Preserve fixed designs by scaling
  // their existing outline. Run the bay fitter again for Master Masons.
  for(const depth of [7.2,6,5,4.3]){
   let left=Math.min(7.5,depth*1.3),right=left;
   for(const {a,b,c} of planes){
    m.spend();
    const rest=c-Math.max(b*rear,b*(rear+depth));
    if(a>0)right=Math.min(right,rest/a);
    if(a<0)left=Math.min(left,-rest/a);
   }
   left=Math.floor(left*100)/100;right=Math.floor(right*100)/100;
   if(Math.min(left,right)<half||left+right<6||!fits(-left,right,rear,rear+depth))continue;
   const lot={...s},original=row.polygons[0];
   let main;
   if(masons){
    const kind=form==='mixed'?NW_HOUSE_FORMS[size('family',NW_HOUSE_FORMS.length)]:form;
    const ring=pts=>pts.map(([x,y])=>nwGenXY(Math.round(x*1e5)/1e5||0,Math.round(y*1e5)/1e5||0));
    main=nwMasonShape(lot,masons,-left,right,depth,kind,size,ring,m);
   }else{
    const xs=original.outer.map(p=>p.x),h=Math.max(...original.outer.map(p=>p.y));
    const sx=Math.min(1,left/-Math.min(...xs),right/Math.max(...xs)),sy=Math.min(1,depth/h);
    const scale=r=>r.map(p=>nwGenXY(p.x*sx||0,p.y*sy||0));
    main={outer:scale(original.outer),holes:original.holes.map(scale)};
   }
   const area=ring=>Math.abs(ring.reduce((sum,p,i)=>{
    m.spend();const q=ring[(i+1)%ring.length];return sum+p.x*q.y-p.y*q.x;
   },0))/2;
   const net=area(main.outer)-main.holes.reduce((sum,h)=>sum+area(h),0);
   if(net<Math.max(30,maxArea*1.4))continue;
   return {layout,extras,main,mason:lot.mason,door:local(0,rear),center:local(0,(rear+shift)/2),width:half*2,depth:rear-shift};
  }
 }
}

// Extend only the rearmost straight wall. Its span stays inside the
// original lateral limits, so a bay cannot enter another wing's strip,
// the court or the street approach. Gate buildings keep their clearances.
function nwGrowEstate(row,fit,court,stages,first,stride,growth,m){
 const {size,s}=row;
 const area=ring=>Math.abs(ring.reduce((a,p,i)=>{
  m.spend();
  const q=ring[(i+1)%ring.length];
  return a+p.x*q.y-p.y*q.x;
 },0))/2;
 const net=p=>area(p.outer)-p.holes.reduce((a,h)=>a+area(h),0);
 const planes=s.ring.map((p,i)=>{
  const q=s.ring[(i+1)%s.ring.length],dx=q.x-p.x,dy=q.y-p.y;
  return {p,dx,dy,inset:(row.clearBay ? 0.16 : court ? 0.66 : 0.65)*Math.hypot(dx,dy)};
 });
 const inside=point=>planes.every(({p,dx,dy,inset})=>{
  m.spend();
  return dx*(point.y-p.y)-dy*(point.x-p.x)>=inset-1e-7;
 });
 const project=({x,y,rotation})=>{
  const {x:minusV,y:u}=nwStreetNormal(rotation),v=-minusV;
  return p=>nwGenXY(x+p.x*u-p.y*v||0,y+p.x*v+p.y*u||0);
 };
 const main={...(fit.door??row.entry),rotation:row.rotation};
 const extend=(polygon,transform,index,phase,cap)=>{
  const ring=polygon.outer,back=Math.max(...ring.map(p=>p.y));
  const walls=[];
  for(const [i,p] of ring.entries()){
   m.spend();
   const q=ring[(i+1)%ring.length];
   if(p.y===back&&q.y===back&&p.x-q.x>=(row.clearBay?1.65:3.15))walls.push({i,p,q});
  }
  if(!walls.length)return;
  const {i,p,q}=walls[size('growth-wall'+phase,walls.length)],span=p.x-q.x;
  const width=Math.min(span-1.05,phase===1?4.8:3.6,Math.max(2.05,span*(.44+size('growth-span'+phase,20)/100)));
  const side=size('growth-hand'+phase,2),world=project(transform);
  for(const depth of [1.8+size('growth-depth'+phase,8)*.2,1.5,1.2,...(row.clearBay?[.8,.45]:[])]){
   if(width*depth>cap)continue;
   for(const right of [side,!side]){
    const l=right?p.x-width:q.x,r=right?p.x:q.x+width;
    const corners=nwGenRect(l,back,width,depth).map(world);
    if(!corners.every(inside)||row.clearBay&&!row.clearBay(index,corners))continue;
    // Replace the flush corner rather than leaving a collinear vertex.
    const next=[...ring];
    const path=[nwGenXY(r,back+depth),nwGenXY(l,back+depth)];
    if(right)path.push(nwGenXY(l,back));
    else path.unshift(nwGenXY(r,back));
    // Keep the original join where a splayed wall meets the new bay.
    if(right&&ring[(i+ring.length-1)%ring.length].x!==p.x)path.unshift(p);
    if(!right&&ring[(i+2)%ring.length].x!==q.x)path.push(q);
    next.splice(right?i:(i+1)%ring.length,1,...path);
    polygon.outer=next;
    growth.push({index,main:row.index,parcel:row.parcelIndex,phase,corners,area:width*depth});
    return true;
   }
  }
 };
 extend(fit.main,main,row.index,1,Infinity);
 if(stages<2)return;
 const extras=court?.extras??[fit],limit=net(fit.main)/1.4;
 for(let i=Math.max(0,extras.length-2);i<extras.length;i++){
  const phase=i===extras.length-1&&court?3:2;
  if(phase>stages)break;
  const {geometry}=extras[i],polygon=geometry.polygons[0],t=geometry.transform;
  if(!extend(polygon,t,first+i*stride,phase,limit-net(polygon)))continue;
  // Unconnected side buildings can follow a slightly different bearing.
  // Keep their nearest wall beyond the original separating line.
  if(!court&&stride===1){
   const {x:minusV,y:u}=nwStreetNormal(row.rotation),v=-minusV;
   const lateral=p=>(p.x-row.entry.x)*u+(p.y-row.entry.y)*v;
   const sign=Math.sign(lateral(t));
   const edge=Math.max(...fit.main.outer.map(p=>sign*p.x))+fit.gap;
   const turn=sign*(2+size('growth-turn',5))*Math.PI/180;
   const angle=t.rotation+turn,rotation=angle>Math.PI?angle-2*Math.PI:angle<=-Math.PI?angle+2*Math.PI:angle;
   const world=project({...t,rotation});
   if(polygon.outer.map(world).every(p=>inside(p)&&sign*lateral(p)>=edge)){
    const {x:minusB,y:a}=nwStreetNormal(turn),b=-minusB;
    const part=growth.at(-1);
    part.corners=part.corners.map(p=>nwGenXY(t.x+(p.x-t.x)*a-(p.y-t.y)*b,t.y+(p.x-t.x)*b+(p.y-t.y)*a));
    t.rotation=rotation;
   }
  }
 }
 if(stages===3&&!court)extend(fit.main,main,row.index,3,Infinity);
}

function nwHouseholdFit(row,options,m){
 const {s,entry,normal:n,rotation,foot,bend,size,form,masons}=row;
 const choices={merchant:['workshop','shed'],artisan:['workshop','workshop','shed'],
  noble:['stable','cottage','workshop'],outskirts:['stable','shed','cottage'],residential:['shed','cottage','workshop']};
 const kinds=choices[s.district]??choices.residential;
 const kind=row.guild?.wing??(options.kind==='auto'?kinds[size('household-kind',kinds.length)]:options.kind);
 const wing=NW_ESTATE_WINGS[kind];
 const [width,depth,height]=row.guild?[wing[2],wing[1],wing[3]]:({shed:[2.2,3,2.6],workshop:[3.4,5,3.5],stable:[3.6,6.2,4],cottage:[4.2,5.6,4.5]})[kind];
 const w=width+size('household-width',4)*.15,d=depth+size('household-depth',5)*.25;
 const gap=row.guild?.gap??(kind==='cottage'?2:1.5);
 const local=(x,y)=>nwGenXYZ(entry.x+x*n.y+y*n.x||0,entry.y-x*n.x+y*n.y||0);
 const join=options.driveway===false?null:bend??nwGenXYZ((entry.x+foot.x)/2||0,(entry.y+foot.y)/2||0);
 if(join&&Math.hypot(join.x-foot.x,join.y-foot.y)<.72)return;
 // All tests are against the inset of the convex parcel. Keep the
 // branch in the front yard and perpendicular at the new front door.
 const planes=s.ring.map((p,i)=>{
  const q=s.ring[(i+1)%s.ring.length],dx=q.x-p.x,dy=q.y-p.y;
  return {a:dy*n.y+dx*n.x,b:dy*n.x-dx*n.y,c:dy*(p.x-entry.x)-dx*(p.y-entry.y)-.65*Math.hypot(dx,dy)};
 });
 const first=size('household-side',2)?1:-1;
 for(const sign of [first,-first]){
  for(const y of [3.5+size('household-recess',5)*.6,1.8]){
   let edge=14;
   for(const {a,b,c} of planes){
    m.spend();
    if(a*sign>0)edge=Math.min(edge,(c-Math.max(b*y,b*(y+d)))/(a*sign));
   }
   edge=Math.floor(edge*100)/100;
   const x=sign*(edge-w/2),limit=edge-w-gap;
   if(limit<2.15)continue;
   const flank=-.8;
   const corners=[[x-w/2,y],[x+w/2,y],[x-w/2,y+d],[x+w/2,y+d]];
   if(join)corners.push([x,flank]);
   if(planes.some(({a,b,c})=>corners.some(([u,v])=>{m.spend();return a*u+b*v>c+1e-8;})))continue;
   const lot={...s},main=nwFitHouse(lot,entry,n,form,size,m,masons,{sign,limit});
   const area=ring=>Math.abs(ring.reduce((sum,p,i)=>{
    const q=ring[(i+1)%ring.length];m.spend();return sum+p.x*q.y-p.y*q.x;
   },0))/2;
   const net=area(main.outer)-main.holes.reduce((sum,h)=>sum+area(h),0);
   if(net<Math.max(30,w*d*1.4)||main.outer.some(p=>sign*p.x>limit+.00001))continue;
   const anchor=local(x,y);
   return {main,mason:lot.mason,kind,height,gap,anchor,geometry:{kind:'localArea',
    polygons:[{outer:nwGenRect(-w/2,0,w,d),holes:[]}],transform:{...anchor,rotation}},
    points:join?[anchor,local(x,flank),nwGenXYZ(join.x,join.y),nwGenXYZ(foot.x,foot.y)]:null};
  }
 }
}

// Use the active registry and the same form quotas and seeded dimensions
// as valley parcels. Civic sites are already assigned and cannot compete.
function nwFitUpperLots(rows,form,advanced,seed,m,mode=null){
 const compose=mode&&form==='mixed'&&(advanced?.masons||advanced?.charter)&&!Object.keys(advanced.forms).length;
 // One district character per upper street unless the requested district
 // shares require a split. Cluster those shares using actual door positions.
 if(compose||advanced?.estates)for(const s of rows){
  s.district=mode==='mixed'?NW_DISTRICTS[nwDiversityWord(seed,'districts',s.street,'quarter')%NW_DISTRICTS.length]:mode;
  s.x=s.entry.x;s.y=s.entry.y;
 }
 const a={districts:compose||advanced?.estates?advanced.districts:{},forms:advanced?.forms??{},scale:advanced?.scale??100};
 nwTownMix(rows,{seed,options:{advanced:a}},m);
 for(const s of rows){
  const size=(key,n)=>{m.spend();return nwDiversityWord(seed,'buildings',s.key,key)%n};
  s.form??=form;
  let design=null;
  if(compose){
   const rule=advanced.charter?.[s.district],themes=NW_QUARTERS[s.district].forms;
   s.form=themes[size('district-theme',themes.length)];
   design=advanced.masons;
   if(rule){
    s.mass=.8+rule.wealth/250;
    design={complexity:rule.complexity,variety:design?.variety??75,
     family:size('charter-family',100)<rule.weight?rule.family:'auto'};
   }
  }else if(s.form==='mixed'){
   if(s.localForm&&size('regional',5)<2){s.form=s.localForm;s.localPlan=s.original;}
   else s.form=NW_HOUSE_FORMS[size('family',NW_HOUSE_FORMS.length)];
  }
  if(advanced?.universal)s.compactLot=nwCompactParcel(s.ring,s.entry,m);
  s.shape=nwFitHouse(s,s.entry,nwStreetNormal(s.rotation),s.form,size,m,design);
  if(s.mason)s.form=s.mason.family;
 }
}
// Use a 10 by 12 m reference lot or a shallow doorstep to select the
// smaller wall module. V38 and earlier retain their original clearances.
function nwCompactParcel(ring,entry,m){
 let twice=0;
 for(const [i,a] of ring.entries()){
  m.spend();
  const b=ring[(i+1)%ring.length],dx=b.x-a.x,dy=b.y-a.y;
  const cross=dx*(entry.y-a.y)-dy*(entry.x-a.x);
  if(cross<=.61*Math.hypot(dx,dy))return true;
  twice+=cross;
 }
 return twice<240;
}
function nwFitHouse(s,entry,n,form,size,m,masons,reserve=null){
 const compact=s.compactLot??s.elevated;
 // Express each inward-offset boundary in entrance coordinates. The
 // surveyed core contains the door and the first 6.5 m of both wings.
 // A ray from the door must stop at the first supporting line it meets.
 const planes=s.ring.map((p,i)=>{
  m.spend();
  const q=s.ring[(i+1)%s.ring.length],dx=q.x-p.x,dy=q.y-p.y;
  const limit=dy*(p.x-entry.x)-dx*(p.y-entry.y)-(compact ? .16 : .6)*Math.sqrt(dx*dx+dy*dy);
  if(!(limit>0))nwGenFail('entrance clearance');
  return {a:dy*n.y+dx*n.x,b:dy*n.x-dx*n.y,limit};
 });
 function reach(axis,at,sign=1){
  let distance=24;
  for(const {a,b,limit} of planes){
   m.spend();
   const k=sign*(axis==='x'?a:b);
   if(k>0)distance=Math.min(distance,(limit-at*(axis==='x'?b:a))/k);
  }
  return distance;
 }
 const fraction=tag=>s.crown ? .98 : Math.min(.99,(s.scale??1)*(s.mass??1)*(NW_QUARTERS[s.district]?.compact ? .57+size(tag,14)/100 : .79+size(tag,19)/100));
 // The 6.5 m valley core can extend past a shallow shelf. Measure
 // both sides of the door before projecting the side walls.
 // A wide regional parcel can still be shallow behind a setback door.
 // Projecting side walls beyond its rear edge can produce a negative
 // span and invalidate the entire regional architecture pass.
 const shallow=s.elevated===false&&!compact&&reach('y',0)<=6.5;
 const core=compact||shallow?Math.min(6.5,.90*reach('y',-1.5),.90*reach('y',1.5)):6.5;
 const side=sign=>fraction('span:'+sign)*Math.min(reach('x',0,sign),reach('x',core,sign));
 const span=sign=>reserve?.sign===sign?Math.min(reserve.limit,side(sign)):side(sign);
 const l=-span(-1),r=span(1),w=r-l;
 const rear=(a,b)=>Math.min(reach('y',a),reach('y',b));
 const d=rear(l,r)*fraction('extent'),bar=d*(.36+size('crossbar',15)/100);
 const left=l+w*(.26+size('west',9)/100),right=r-w*(.26+size('east',9)/100);
 const wing=(a,b)=>Math.max(d,rear(a,b)*fraction('wing:'+ (a===l?'left':'right')));
 const west=wing(l,left),east=wing(right,r);
 const kind=form==='mixed'?NW_HOUSE_FORMS[size('family',NW_HOUSE_FORMS.length)]:form;
 const ring=points=>points.map(([x,y])=>nwGenXY(Math.round(x*1e5)/1e5||0,Math.round(y*1e5)/1e5||0));
 // Preserve regional silhouettes in Mixed, including recessed fronts
 // and interior courts. Scale about the existing entrance within every plane.
 if(s.localPlan){
  const {outer,holes}=s.localPlan;
  let scale=s.scale;
  for(const p of outer)for(const {a,b,limit} of planes){
   m.spend();const k=a*p.x+b*p.y;
   if(k>0)scale=Math.min(scale,(limit-.0001)/k);
  }
  const fitLoop=loop=>ring(loop.map(p=>[p.x*scale,p.y*scale]));
  return {outer:fitLoop(outer),holes:holes.map(fitLoop)};
 }
 if(s.crown)return nwTownOutline(NW_CROWN_STYLE[s.crown],l,r,d,ring);
 const design=NW_TOWN_REGISTRY.forms[kind];
 if(design.fit==='outline')return nwTownOutline(design,l,r,d,ring);
 if(masons){
  const shape=nwMasonShape(s,masons,l,r,d,kind,size,ring,m);
  for(const p of shape.outer)for(const {a,b,limit} of planes){
   m.spend();if(a*p.x+b*p.y>limit)nwGenFail('architectural inset');
  }
  return shape;
 }
 const outer=[[l,0],[r,0]],holes=[];
 switch(design.fit){
  case 'L':
   if(east>west||(east===west&&size('mirror',2)))outer.push([r,east],[right,east],[right,bar],[l,bar]);
   else outer.push([r,bar],[left,bar],[left,west],[l,west]);
   break;
  case 'T':{
   const end=wing(left,right);
   outer.push([r,bar],[right,bar],[right,end],[left,end],[left,bar],[l,bar]);
   break;
  }
  case 'U':
   outer.push([r,east],[right,east],[right,bar],[left,bar],[left,west],[l,west]);
   break;
  case 'courtyard':
   outer.push([r,d],[l,d]);
   holes.push(ring([[left,d*.29],[left,d*.72],[right,d*.72],[right,d*.29]]));
   break;
  case 'irregular':{
   // A stepped side wing and a sloping rear wall follow the available
   // depth at separate stations across the property.
   const x=r-w*.13,y=l+w*.12;
   const wingScale=s.mass===undefined?1:Math.min(1,Math.max(.6,s.mass));
   outer.push([r,bar],[x,bar],[x,reach('y',x)*.78*wingScale],
    [right,reach('y',right)*.96*wingScale],[left,reach('y',left)*.88*wingScale],
    [y,d*.64],[l,d*.64]);
   break;
  }
 }
 // The lot is convex. Testing every rounded corner proves containment
 // of its edges and interior too, including the non-convex forms.
 const polygon={outer:ring(outer),holes};
 for(const p of polygon.outer)for(const {a,b,limit} of planes){
  m.spend();if(a*p.x+b*p.y>limit)nwGenFail('building outside inset');
 }
 return polygon;
}

// Batch V · Stamp packs are validated as closed native resources before
// planning. No source identity or source-world access relationship travels.
function nwGenerateStampedTown(input,settings,roads,lots,form,text,percent,m=nwCreateStructureMeter()){
 if(!Number.isSafeInteger(percent)||percent<0||percent>100||Object.is(percent,-0))nwGenFail('stamp percentage');
 if(!nwTownFieldValid('buildings','form',form))nwGenFail('building form');
 const stamps=nwTownStamps(text,percent,m,'');
 const options={...nwStreetOptions(roads),lots:nwParcelOptions(lots),form,stamps};
 const result=nwPlanTownField(input,settings,m,options);
 const {templates,requested,placed,used}=stamps;
 result.settlement.stamps={percent,requested,placed,fallback:requested-placed,eligible:templates.length,
  skipped:stamps.skipped,used:used.size};
 return result;
}

function nwHouseTemplate(row,index,m){
 // Rebase the template on its doorway and rotate its frontage onto +X.
 // For decoration, try the longest supporting exterior wall first.
 const port=row.ports?.[0],faces=[];
 for(const {outer} of row.polygons)for(const [i,a] of outer.entries()){
  m.spend();const b=outer[(i+1)%outer.length],dx=b.x-a.x,dy=b.y-a.y;
  const door=port?.point??nwGenXY((a.x+b.x)/2,(a.y+b.y)/2);
  const f=nwEntranceFacePosition(a,b,door,m);
  if(!f||Math.min(f.along,f.len-f.along)<.6)continue;
  faces.push({a,b,door,u:dx/f.len,v:dy/f.len,len:f.len});
 }
 faces.sort((a,b)=>{m.spend();return b.len-a.len;});
 for(const {a,b,door,u,v} of faces){
  const rotate=(x,y)=>nwGenXY(x*u+y*v||0,y*u-x*v||0);
  const local=p=>rotate(p.x-door.x,p.y-door.y);
  let safe=true;
  const ring=points=>points.map(p=>{
   m.spend();const q=local(p);
   if(p===a||p===b)q.y=0;
   if(q.y<0)safe=false;
   return q;
  });
  const polygons=row.polygons.map(p=>({outer:ring(p.outer),holes:p.holes.map(ring)}));
  if(!safe)continue;
  // Keep the full one-metre entrance cap clear of every other wall.
  for(const [i,p] of polygons.entries()){
   for(const [j,r] of [p.outer,...p.holes].entries())for(const [k,c] of r.entries()){
    m.spend();if(!j&&row.polygons[i].outer[k]===a)continue;
    if(nwGeometrySegmentsNear(nwGenXY(0,0),nwGenXY(0,-1),c,r[(k+1)%r.length],.51,m))safe=false;
   }
  }
  if(!safe)continue;
  const ports=[{key:port?.key??'entry',point:nwGenXY(0,0),role:'entrance'}];
  const {name,height,imageKey,imagePlacement:p}=row;
  const payload={name,height,assetKind:'functional-building',ports};
  if(p){
   const x=rotate(p.ux,p.uy),y=rotate(p.vx,p.vy);
   payload.imagePlacement={...p,...local(p),ux:x.x,uy:x.y,vx:y.x,vy:y.y};
  }
  return {key:'z:stamp:'+index,polygons,payload,imageKey};
 }
 return null;
}

function nwChooseHouseStamp(stamps,site,entry,n,size,add,m){
 if(!stamps||size('stamp-share',100)>=stamps.percent)return null;
 stamps.requested++;
 const {templates,used}=stamps;
 if(!templates.length)return null;
 const first=size('stamp-choice',templates.length);
 for(let i=0;i<templates.length;i++){
  m.spend();const t=templates[(first+i)%templates.length];
  const fits=t.polygons.every(p=>p.outer.every(v=>{
   m.spend();
   const x=entry.x+n.y*v.x+n.x*v.y,y=entry.y-n.x*v.x+n.y*v.y;
   return site.ring.every((a,k)=>{
    m.spend();const b=site.ring[(k+1)%site.ring.length],dx=b.x-a.x,dy=b.y-a.y;
    return dx*(y-a.y)-dy*(x-a.x)>=.6*Math.sqrt(dx*dx+dy*dy);
   });
  }));
  if(!fits)continue;
  if(!used.has(t.key)){
   used.add(t.key);
   if(t.imageKey){
    if(!stamps.imageIds.has(t.imageKey)){
     const image=stamps.images.get(t.imageKey);
     const key='z:image:'+stamps.prefix+used.size;
     add(key,'imageResource',{kind:'resource'},{imagery:image});
     stamps.imageIds.set(t.imageKey,key);
    }
    t.payload.imageResourceId=stamps.imageIds.get(t.imageKey);
   }
   add(t.key,'assetDefinition',{kind:'localArea',polygons:t.polygons,transform:{x:0,y:0,z:0,rotation:0}},t.payload);
  }
  stamps.placed++;
  // Do not alias a mutable instance to its library definition or neighbours.
  const ring=r=>r.map(v=>{m.spend();return {...v};});
  const copy=ps=>ps.map(p=>({outer:ring(p.outer),holes:p.holes.map(ring)}));
  const payload={...t.payload,ports:t.payload.ports.map(p=>({...p,point:{...p.point}}))};
  if(t.imageKey){
   const p=t.payload.imagePlacement;
   payload.imagePlacement={...p,...(p.warp?{warp:{polygons:copy(p.warp.polygons)}}:{})};
  }
  return {...t,payload,polygons:copy(t.polygons)};
 }
 return null;
}

function nwTownStamps(text,percent,m,prefix){
 const pack=nwDecodeAssetPackText(text,m);
 const stamps={prefix,percent,templates:[],images:new Map(),imageIds:new Map(),requested:0,placed:0,used:new Set()};
 for(const r of pack.resources??[]){m.spend();stamps.images.set(r.key,r.imagery);}
 for(const [i,row] of pack.definitions.entries()){
  m.spend();
  const template=nwHouseTemplate(row,i,m);
  if(template){template.key='z:stamp:'+prefix+i;stamps.templates.push(template);}
 }
 stamps.skipped=pack.definitions.length-stamps.templates.length;
 return stamps;
}

// Batch VI. The profile changes frontage, setback, height and architecture.
// Its label and generation choices are transient. Regions own the results.
function nwGenerateDistrictTown(input,settings,roads,lots,form,mode,packs={},m=nwCreateStructureMeter()){
 return nwDistrictPlan(input,settings,roads,lots,form,mode,packs,m,null);
}
function nwDistrictPlan(input,settings,roads,lots,form,mode,packs,m,crown,seeds={},advanced=null,hearts=null,land=null){
 if(!nwTownFieldValid('buildings','form',form))nwGenFail('building form');
 if(!nwTownFieldValid('districts','mode',mode))nwGenFail('district mode');
 if(!packs||Object.getPrototypeOf(packs)!==Object.prototype)nwGenFail('district packs');
 const districts=new Map();
 for(const name of Reflect.ownKeys(packs)){
  if(!NW_DISTRICTS.includes(name))nwGenFail('district name');
  const pack=Object.getOwnPropertyDescriptor(packs,name)?.value;
  if(!pack||Object.getPrototypeOf(pack)!==Object.prototype||Reflect.ownKeys(pack).length!==2)nwGenFail('district pack');
  const percent=Object.getOwnPropertyDescriptor(pack,'percent')?.value;
  const text=Object.getOwnPropertyDescriptor(pack,'text')?.value;
  if(!Number.isSafeInteger(percent)||percent<0||percent>100||Object.is(percent,-0)||typeof text!=='string')nwGenFail('district pack');
  districts.set(name,nwTownStamps(text,percent,m,name+':'));
 }
 const options={...nwStreetOptions(roads),lots:nwParcelOptions(lots),form,mode,districts,crown,seeds,...(land?{land}:{}),...(hearts?{hearts}:{}),...(advanced?{advanced}:{})};
 const result=nwPlanTownField(input,settings,m,options),p=result.settlement;
 p.districts=NW_DISTRICTS.flatMap(name=>{
  const sites=p.sites.filter(s=>{m.spend();return s.district===name;});
  if(!sites.length)return [];
  const stamps=districts.get(name);
  return [{name,count:sites.length,requested:stamps?.requested??0,placed:stamps?.placed??0,
   x:sites[0].x,y:sites[0].y}];
 });
 return result;
}

function nwPlanDistricts(available,homes,open,centers,field,m){
 const {mode}=field.options;
 const distance=(a,b)=>(a.x-b.x)**2+(a.y-b.y)**2;
 const names=mode==='mixed'?NW_DISTRICTS.slice(0,homes.length):[mode];
 const anchors=[],degree=new Map();
 for(const e of new Set(available.map(s=>s.e)))for(const p of [e.a,e.b]){
  m.spend();degree.set(p,(degree.get(p)??0)+1);
 }
 // Start trade near a well-connected origin. Reserve a peripheral
 // outpost, then spread the remaining anchors across occupied land.
 for(const name of names){
  let best,score=-Infinity;
  for(const s of homes){
   m.spend();if(anchors.includes(s))continue;
   const d=Math.min(...centers.map(c=>distance(s,c)));
   const gap=anchors.length?Math.min(...anchors.map(c=>distance(s,c))):0;
   const junctions=degree.get(s.e.a)+degree.get(s.e.b);
   const rule=NW_QUARTERS[name].anchor;
   const rank=rule==='hub'?1800*junctions+400*s.e.width-d:
    rule==='edge'?gap+d:rule==='workshop'?gap-480*s.e.width:gap;
   const value=Math.round(rank)+nwDiversityWord(field.options.seeds?.districts??field.seed,'districts',s.key,name)%250;
   if(value>score){best=s;score=value;}
  }
  anchors.push(best);
 }
 const reserved=new Set(open),groups=names.map(()=>[]),original=new Set(homes);
 for(const s of available){
  m.spend();if(reserved.has(s))continue;
  let i=0;
  for(let k=1;k<anchors.length;k++)if(distance(s,anchors[k])<distance(s,anchors[i]))i=k;
  s.district=names[i];groups[i].push(s);
 }
 const selected=[];
 for(const [i,group] of groups.entries()){
  const name=names[i],anchor=anchors[i],district=NW_QUARTERS[name],spacing=district.spacing;
  if(field.boundary||field.options.hearts){selected.push(...group.filter(s=>original.has(s)));continue;}
  const quota=group.filter(s=>original.has(s)).length;
  const picked=[anchor,...group.filter(s=>s!==anchor&&centers.includes(s))];
  const remaining=group.filter(s=>!picked.includes(s));
  for(const s of remaining){
   m.spend();
   const scatter=nwDiversityWord(field.options.seeds?.districts??field.seed,'districts',s.key,'spacing')%5000;
   s.rank=distance(s,anchor)+scatter*district.scatter
    +(district.narrow?500*s.e.width:0);
  }
  remaining.sort((a,b)=>{m.spend();return a.rank-b.rank||a.index-b.index;});
  const deferred=[];
  for(const s of remaining){
   if(picked.length===quota)break;
   if(spacing&&picked.some(p=>{m.spend();return distance(p,s)<spacing**2;}))deferred.push(s);
   else picked.push(s);
  }
  selected.push(...picked,...deferred.slice(0,quota-picked.length));
 }
 // Narrow only local workshop lanes. Earlier clearance used the wider
 // corridor, and no node, station or trunk connection moves.
 const shared=new Set(selected.filter(s=>!NW_QUARTERS[s.district].narrow).map(s=>s.e));
 for(const s of selected){
  m.spend();if(!field.options.advanced?.streets&&!shared.has(s.e)&&s.e.width<7)s.e.width=Math.min(3,s.e.width);
 }
 return field.options.crown?nwCrownPlan(available,selected,open,centers,field,m):selected;
}

// VII. Landmarks use ordinary functional buildings and independently
// editable vacant parcels. The planner's names are never archive fields.
function nwGenerateCrownTown(input,settings,roads,lots,form,mode,packs,choices,custom={},m=nwCreateStructureMeter(),seeds={},advanced=null,hearts=null,land=null){
 // Locks pin the source of each draw. Physical dependencies still use the current plan.
 const layers=Object.keys(NW_TOWN_CONTROLS);
 if(!seeds||Object.getPrototypeOf(seeds)!==Object.prototype)nwGenFail('layer seeds');
 for(const k of Reflect.ownKeys(seeds)){
  const v=Object.getOwnPropertyDescriptor(seeds,k)?.value;
  if(!layers.includes(k)||!Number.isSafeInteger(v)||v<0||v>0xffffffff||Object.is(v,-0))nwGenFail('layer seed');
 }
 const all=[...NW_CROWN_BUILDINGS,...NW_CROWN_SPACES];
 if(!Array.isArray(choices)||Object.getPrototypeOf(choices)!==Array.prototype||choices.length>all.length||
  Reflect.ownKeys(choices).length!==choices.length+1)nwGenFail('landmark selection');
 const chosen=new Set();
 for(let i=0;i<choices.length;i++){
  const kind=Object.getOwnPropertyDescriptor(choices,i)?.value;
  if(!all.includes(kind)||chosen.has(kind))nwGenFail('landmark kind');
  chosen.add(kind);
 }
 const buildings=NW_CROWN_BUILDINGS.filter(k=>chosen.has(k)),spaces=NW_CROWN_SPACES.filter(k=>chosen.has(k));
 if(!custom||Object.getPrototypeOf(custom)!==Object.prototype)nwGenFail('landmark packs');
 const stamps=new Map();
 for(const k of Reflect.ownKeys(custom)){
  const text=Object.getOwnPropertyDescriptor(custom,k)?.value;
  if(!buildings.includes(k)||typeof text!=='string')nwGenFail('landmark pack');
  stamps.set(k,nwTownStamps(text,100,m,'crown:'+k+':'));
 }
 const crown=chosen.size?{buildings,spaces,stamps}:null;
 const result=nwDistrictPlan(input,settings,roads,lots,form,mode,packs,m,crown,seeds,advanced,hearts,land);
 if(crown){
  const canvas=result.canvas??nwEmptyCanvas();
  for(const {space,id,color,custom} of result.settlement.landmarks){
   m.spend();
   if(custom)continue;
   const settings=space?{surfaces:{'ground.parcel':{color,variation:.15}}}:{roof:{color}};
   canvas.objects.push({targetId:id,settings});
  }
  if(canvas.objects.length)result.canvas=canvas;
  const places=result.settlement.landmarks.filter(l=>l.space);
  if(places.length)result.scatter=nwCrownScatter(result.project,places,seeds.landmarks??input.seed,m);
 }
 return result;
}

function nwCrownPlan(available,homes,open,centers,field,m){
 const {buildings,spaces}=field.options.crown;
 const quay=field.options.land?.quay;
 if(quay)for(const s of available){m.spend();quay.rank(s);}
 const protectedSites=new Set(centers),forbidden=new Set(open),destinations=[];
 const distance=(a,b)=>(a.x-b.x)**2+(a.y-b.y)**2;
 const used=new Set(homes);
 const anchors=new Map();
 for(const s of homes)if(!anchors.has(s.district)){anchors.set(s.district,s);protectedSites.add(s);}
 if(field.frontierPlan)for(const s of homes){m.spend();if(s.outpost)protectedSites.add(s);}
 const spare=available.filter(s=>!forbidden.has(s)&&!used.has(s));
 function place(kind,pool){
  const linked=field.options.hearts?.findIndex(h=>h.kind===kind||h.kind==='temple'&&kind==='church');
  const home=linked>=0?centers[linked]:null;
  const {district:preferred,near}=NW_CROWN_STYLE[kind],focus=home??destinations.find(s=>s.crown===near)
   ??anchors.get(preferred)??centers[0];
  let best,score=Infinity;
  for(const s of pool){
   m.spend();if(s.crown)continue;
   const separation=destinations.some(p=>distance(s,p)<28**2);
   const penalty=NW_CROWN_BUILDINGS.includes(kind)&&separation?10000:0;
   const value=(quay&&kind==='plaza'&&s.head<=45?-2e8+100000*s.head:0)+(home||s.district===preferred?0:1e8)+penalty+Math.round(distance(s,focus))+
    nwDiversityWord(field.options.seeds?.landmarks??field.seed,'districts',s.key,'crown:'+kind)%220;
   if(value<score){best=s;score=value;}
  }
  if(!best)nwGenFail('insufficient landmark frontage');
  if(NW_CROWN_SPACES.includes(kind)){
   // Vacate a close site when necessary. Rehouse it before refilling
   // local quotas, without sacrificing a centre or a reserved common.
   let replacement=best,cost=Infinity;
   for(const s of spare){
    m.spend();if(s.crown||used.has(s))continue;
    const value=(s.district===best.district?0:1e8)+distance(s,best);
    if(value<cost){replacement=s;cost=value;}
   }
   if(used.has(best)){
    if(!Number.isFinite(cost))nwGenFail('no replacement frontage');
    homes[homes.indexOf(best)]=replacement;used.delete(best);used.add(replacement);
   }
  }
  best.crown=kind;destinations.push(best);protectedSites.add(best);
 }
 for(const kind of buildings)place(kind,homes);
 for(const kind of spaces)place(kind,available.filter(s=>!forbidden.has(s)&&!protectedSites.has(s)));
 // Refill the same district quotas around civic frontage. Keep original
 // centres, anchors, landmark lots and every reserved open site fixed.
 const selected=homes.filter(s=>protectedSites.has(s));
 for(const name of anchors.keys()){
  const local=destinations.filter(p=>p.district===name);
  const rest=homes.filter(s=>s.district===name&&!protectedSites.has(s));
  if(!local.length&&!quay||field.options.hearts){selected.push(...rest);continue;}
  const pool=available.filter(s=>s.district===name&&!forbidden.has(s)&&!protectedSites.has(s));
  for(const s of pool){
   m.spend();let rank=used.has(s)?0:5000;
   for(const p of local){
    const d=distance(p,s);
    if(NW_CROWN_STYLE[p.crown].density==='core')rank-=Math.max(0,9000-d*3);
    if(NW_CROWN_STYLE[p.crown].density==='estate')rank+=Math.max(0,12000-d*10);
   }
   s.civicRank=rank-(s.bankScore??0)+nwDiversityWord(field.options.seeds?.landmarks??field.seed,'districts',s.key,'infill')%300;
  }
  pool.sort((a,b)=>{m.spend();return a.civicRank-b.civicRank||a.index-b.index;});
  selected.push(...pool.slice(0,rest.length));
 }
 // Frontage clearance was measured against the maximum 8 m corridor.
 for(const p of destinations){
  m.spend();
  p.e.width=Math.max(NW_CROWN_STYLE[p.crown].approach,p.e.width);
 }
 if(!field.boundary&&!field.options.hearts)quay?.infill?.(selected,available,open,protectedSites,m);
 if(quay)quay.record(destinations);
 return [...selected,...destinations.filter(s=>NW_CROWN_SPACES.includes(s.crown))];
}

// Coordinates are fractions of the inscribed rectangle behind the door.
// Keep an uninterrupted street wall at the entrance and a true inner court.
function nwTownOutline(design,l,r,d,ring){
 const span=Math.min(-l,r),w=span*2;
 const outline=points=>ring(points.map(([x,y])=>[(x-.5)*w,y*d]));
 return {outer:outline(design.outline),holes:(design.holes??[]).map(outline)};
}

// Public-space dressing uses existing non-physical scatter. Keep the
// decorative definitions independent of addresses and functional stamps.
function nwCrownOrnament(kind,add,m){
 const fountain=NW_CROWN_STYLE[kind].decoration==='fountain',width=fountain?3.4:2.35,height=fountain?3.4:1.75;
 const key='z:civic:'+kind,imageResourceId=key+':image';
 const pixels=[];
 for(let y=0;y<24;y++)for(let x=0;x<24;x++){
  m.spend();
  const r=(x-11.5)**2+(y-11.5)**2;
  const light=x+y<22;
  let rgb;
  if(fountain){
   rgb=r>135?null:r>111?0x77694f:r>85?(light?0xe4d5b2:0xb39f7a):
    r>65?0x437881:r>25?(light?0x8ec1bd:0x6aa7ae):r>16?0xe8dfbd:r>5?0x826e50:0xf3e1ad;
  }else{
   const stripe=Math.floor(x/4)%2;
   rgb=x===0||x===23||y===0||y===23?0x614536:
    y===11||y===12?0xf5d099:y>19?0x834831:stripe?(y<12?0xffefd2:0xe1cb99):(y<12?0xd75a39:0xad3824);
  }
  pixels.push(rgb>>16,rgb>>8&255,rgb&255,rgb===null?0:255);
 }
 const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
 let encoded='';
 for(let i=0;i<pixels.length;i+=3){
  m.spend();const n=pixels[i]*65536+pixels[i+1]*256+pixels[i+2];
  for(const shift of [18,12,6,0])encoded+=alphabet[n>>shift&63];
 }
 add(imageResourceId,'imageResource',{kind:'resource'},{imagery:{format:'rgba8',width:24,height:24,rgba:[encoded]}});
 add(key,'assetDefinition',{kind:'localArea',polygons:[{outer:nwGenRect(-width/2,-height/2,width,height),holes:[]}],
  transform:{x:0,y:0,z:0,rotation:0}},{name:fountain?'Stone fountain':'Striped market stall',height:2,
  assetKind:'decorative-building',imageResourceId,imagePlacement:{x:0,y:0,ux:width,uy:0,vx:0,vy:height,clip:true,opacity:1}});
}

function nwCrownScatter(project,places,seed,m){
 const sources=[];
 for(const {kind,x,y,id,ornament,bearing} of places){
  const parcel=project.world.entities.find(e=>{m.spend();return e.id===id;});
  const {decoration}=NW_CROWN_STYLE[kind],fountain=decoration==='fountain',green=decoration==='shrubs',market=decoration==='stalls';
  const shape=fountain?{kind:'stroke',radius:5,points:[{x,y}]}:
   {kind:'polygon',polygons:parcel.geometry.polygons.map(p=>({outer:p.outer.map(v=>({...v})),holes:[]}))};
  const appearance=ornament?{kind:'stamp',definitionId:ornament}:{kind:'builtin',key:green?'shrub':'oak'};
  const angle=market?bearing:0;
  sources.push({key:'civic-'+kind,name:'Civic '+kind,algorithm:NW_SCATTER_CURRENT,seed,
   cellMetres:fountain?2:market?3.2:green?5:4,density:green ? .58 : 1,minSpacingMetres:fountain?8:.25,
   operations:[{key:'lot',mode:'paint',shape}],suppressed:[],
   variants:[{key:kind,weight:1,appearance,scale:{min:ornament?1:.7,max:1},rotationDegrees:{min:angle,max:angle}}],
   exclusions:{buildingClearanceMetres:0,roadClearanceMetres:.15,pathClearanceMetres:.15,
    waterClearanceMetres:.15,protectedAreas:true,custom:[]}});
 }
 return {format:'mappo-scatter-state',formatVersion:1,requiredDomains:[NW_SCATTER_DOMAIN],sources};
}

 return Object.freeze({NW_TOWN_REGISTRY,nwFitUpperLots,nwTownStamps,nwChooseHouseStamp,nwStreetNormal,nwGrowEstate,nwGenerateDiverseTown,nwGenerateTown,nwGenerateSettlement,NW_ROAD_PATTERNS,NW_HOUSE_FORMS,NW_DISTRICTS,NW_CROWN_BUILDINGS,NW_CROWN_SPACES,NW_TOWN_CONTROLS,nwTownFieldValid,nwGenerateRoadTown,nwGenerateParcelTown,nwGenerateArchitectTown,nwGenerateStampedTown,nwGenerateDistrictTown,nwGenerateCrownTown});
}
export const nwBaseTownEngine=nwCreateTownEngine(NW_TOWN_REGISTRY);
export const nwGenerateDiverseTown=nwBaseTownEngine.nwGenerateDiverseTown;
export const nwGenerateTown=nwBaseTownEngine.nwGenerateTown;
export const nwGenerateSettlement=nwBaseTownEngine.nwGenerateSettlement;
export const NW_ROAD_PATTERNS=nwBaseTownEngine.NW_ROAD_PATTERNS;
export const NW_HOUSE_FORMS=nwBaseTownEngine.NW_HOUSE_FORMS;
export const NW_DISTRICTS=nwBaseTownEngine.NW_DISTRICTS;
export const NW_CROWN_BUILDINGS=nwBaseTownEngine.NW_CROWN_BUILDINGS;
export const NW_CROWN_SPACES=nwBaseTownEngine.NW_CROWN_SPACES;
export const NW_TOWN_CONTROLS=nwBaseTownEngine.NW_TOWN_CONTROLS;
export const nwTownFieldValid=nwBaseTownEngine.nwTownFieldValid;
export const nwGenerateRoadTown=nwBaseTownEngine.nwGenerateRoadTown;
export const nwGenerateParcelTown=nwBaseTownEngine.nwGenerateParcelTown;
export const nwGenerateArchitectTown=nwBaseTownEngine.nwGenerateArchitectTown;
export const nwGenerateStampedTown=nwBaseTownEngine.nwGenerateStampedTown;
export const nwGenerateDistrictTown=nwBaseTownEngine.nwGenerateDistrictTown;
export const nwGenerateCrownTown=nwBaseTownEngine.nwGenerateCrownTown;
