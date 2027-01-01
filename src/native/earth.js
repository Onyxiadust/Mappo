import {nwGeometryPointLocation,nwPrepareTerrainBands} from './engine/world-geometry.js';
import {nwCreateStructureMeter} from './engine/world-structure.js';
import {nwDiagnosticCodeIs} from './engine/world-diagnostic.js';

// Triangulate each sample quad consistently. Directed crossings put
// high ground on the left. Only external loops become native bands.
export function nwWildLoops({field,w,h,pitch},level){
 const next=new Map(),pts=new Map(),n=w*h;
 function triangle(a,b,c){
  const ids=[a,b,c];
  let start,end;
  for(let t=0;t<3;t++){
   const i=ids[t],j=ids[(t+1)%3];
   if((field[i]>=level)===(field[j]>=level))continue;
   const k=Math.min(i,j)*n+Math.max(i,j);
   if(field[i]>=level)start=k;else end=k;
   if(!pts.has(k)){
    const f=Math.min(.98,Math.max(.02,(level-field[i])/(field[j]-field[i])));
    const lerp=(l,r,m)=>Math.round((l+(r-l)*f-(m-1)/2)*pitch*1000)/1000||0;
    pts.set(k,{x:lerp(i%w,j%w,w),y:lerp(Math.floor(i/w),Math.floor(j/w),h)});
   }
  }
  if(start!==undefined)next.set(start,end);
 }
 for(let j=0;j<h-1;j++)for(let i=0;i<w-1;i++){
  const k=j*w+i;triangle(k,k+1,k+w+1);triangle(k,k+w+1,k+w);
 }
 const loops=[];
 for(const first of next.keys()){
  const ring=[];let k=first,area=0;
  do{
   const a=pts.get(k),b=pts.get(next.get(k));area+=a.x*b.y-a.y*b.x;
   ring.push(a);const v=next.get(k);next.delete(k);k=v;
  }while(k!==first);
  if(area>5*pitch*pitch)loops.push(ring);
 }
 return loops;
}

// Remove the least significant bend first. Recompute both neighbours
// after each removal. Stay within the native 128 vertex ring limit.
export function nwWildSimplify(ring,pitch){
 const a=ring.slice();
 while(a.length>6){
  let best=Infinity,index=0;
  for(let i=0;i<a.length;i++){
   const p=a[(i+a.length-1)%a.length],v=a[i],r=a[(i+1)%a.length];
   const size=Math.abs((v.x-p.x)*(r.y-p.y)-(v.y-p.y)*(r.x-p.x));
   if(size<best){best=size;index=i;}
  }
  if(a.length<=128&&best>pitch*pitch*.23)break;
  a.splice(index,1);
 }
 return a;
}

// Royal Reformation II. This input has no water, roads or settlement
// parameters. The preview and archive use the same admitted contours.
export const nwEarthTypes=Object.freeze({random:'Random',plains:'Plains',hills:'Rolling hills',mountains:'Mountains',plateaus:'Plateaus',mixed:'Mixed',flat:'Flat',valleys:'Branching valleys',canyons:'Forked canyons',basins:'Irregular basins',ridges:'Asymmetric ridges',frontier:'Living frontier',divide:'Alpine divide',watershed:'Wooded watershed',fjords:'Fjord highlands'});
export const nwEarthPreset=()=>({format:'mappo-mountain-preset',formatVersion:15,name:'New terrain',seed:42,form:'random',width:1200,height:960,intensity:'medium',roughness:55,locked:false});
export function nwReadEarth(p){
 const keys=Object.keys(nwEarthPreset());
 const valid=(v,min,max)=>Number.isSafeInteger(v)&&!Object.is(v,-0)&&v>=min&&v<=max;
 if(!p||Object.getPrototypeOf(p)!==Object.prototype||Object.keys(p).length!==keys.length||!keys.every(k=>Object.hasOwn(p,k))||
    p.format!=='mappo-mountain-preset'||p.formatVersion!==15||typeof p.name!=='string'||!p.name.trim()||p.name.length>80||/[\u0000-\u001f\ud800-\udfff]/u.test(p.name)||
    typeof p.form!=='string'||!Object.hasOwn(nwEarthTypes,p.form)||!['low','medium','high'].includes(p.intensity)||
    !valid(p.width,240,6000)||!valid(p.height,240,6000)||!valid(p.seed,0,4294967295)||!valid(p.roughness,0,100)||typeof p.locked!=='boolean')
  throw Error('Choose a terrain type, dimensions from 240 to 6000 m, roughness from 0 to 100 and a whole land seed.');
 return Object.freeze({...p});
}
export function nwEarthKind(p){
 return p.form!=='random'?p.form:['plains','hills','mountains','plateaus','mixed'][((Math.imul(p.seed,2654435761)>>>0)>>>8)%5];
}

// The land seed chooses a continuous bearing, an asymmetric trunk and
// independent side branches. Sample the signed relief once, before water
// or planning. Older named profiles and the original random stream stay put.
function nwFrontierField(kind,random,rough,tune){
 const angle=random()*2*Math.PI,cs=Math.cos(angle),sn=Math.sin(angle);
 const phase=random()*2*Math.PI,offset=(random()-.5)*.36;
 const canyon=kind==='canyons',valley=kind==='valleys',ridge=kind==='ridges';
 const trunk=t=>offset+.13*Math.sin(3*t+phase)+rough*.045*Math.sin(9*t+phase);
 const arms=[],knolls=[];
 const width=canyon?.105:valley?.20:.14+random()*.09;
 const height=canyon?4.7:valley?2.35:4.4+random()*1.4;
 const side=random()<.5?-1:1,n=Math.max(1,Math.round((2+Math.floor(random()*3))*tune.frequency));
 for(let i=0;i<n;i++){
  const x=tune.spread*(-.62+(i+random()*.45)*1.22/n),y=trunk(x),sign=i%2?side:-side;
  const bearing=sign*(.56+random()*1.32);
  arms.push({x,y,u:Math.cos(bearing),v:Math.sin(bearing),length:.31+random()*.42,w:width*(.55+random()*.3)});
 }
 const count=kind==='basins'?3+Math.floor(random()*3):2+Math.floor(random()*4);
 for(let i=0;i<count;i++){
  const a=random()*Math.PI*2;
  knolls.push({x:random()*1.44-.72,y:random()*1.44-.72,u:Math.cos(a),v:Math.sin(a),
   w:.14+random()*.16,h:.19+random()*.26,depth:1.6+random()*2.4});
 }
 return (u,v)=>{
  const x=u*cs+v*sn,y=v*cs-u*sn;
  const z=y-trunk(x),w=width*(z<0?.78:1.22);
  let relief=Math.max(0,1-(z/w)**2)*Math.min(1,Math.max(0,(.97-Math.abs(x))*4));
  for(const a of arms){
   const t=((x-a.x)*a.u+(y-a.y)*a.v)/a.length;
   if(t<0||t>=1)continue;
   const cross=(y-a.y)*a.u-(x-a.x)*a.v-.055*Math.sin(4*t)*rough;
   relief=Math.max(relief,(1-(cross/a.w)**2)*(.86-.64*t*t));
  }
  let peak=0,bowl=0;
  for(const k of knolls){
   const dx=x-k.x,dy=y-k.y;
   const d=((dx*k.u+dy*k.v)/k.w)**2+((dy*k.u-dx*k.v)/k.h)**2;
   if(d<1){peak=Math.max(peak,k.depth*(1-d));bowl=Math.max(bowl,k.depth*(1-d*d));}
  }
  if(kind==='basins')return relief*1.4-bowl;
  if(ridge)return Math.max(height*relief,peak);
  if(kind==='frontier')return Math.max(height*relief,peak*.65)-bowl;
  const shoulder=Math.max(0,1-((Math.abs(z)-width*1.8)/.21)**2);
  return Math.max(peak*.68,shoulder*(z<0?1.2:1.85))-height*relief;
 };
}

export const nwNaturalRelief=kind=>['divide','watershed','fjords'].includes(kind);

// Build a drainage divide and its descending spurs in the same frame.
// A broad skirt joins their foothills. Adjacent spurs leave channels
// between them instead of adding independent peaks over the valleys.
function nwNaturalField(kind,random,rough,tune){
 const bearing=random()*Math.PI*2,cos=Math.cos(bearing),sin=Math.sin(bearing);
 const phase=random()*Math.PI*2,side=random()<.5?-1:1;
 const fjord=kind==='fjords',wood=kind==='watershed';
 const offset=fjord?.32:wood?.24:(random()-.5)*.38;
 const crest=x=>offset+.12*Math.sin(3.8*x+phase)+.05*Math.cos(x*8-phase);
 const high=wood?3.1:fjord?4.5:5.75,n=Math.round((4+Math.floor(random()*3))*tune.frequency);
 const width=wood?.29:fjord?.24:.32;
 const arms=Array.from({length:n},(_,i)=>{
  const x=tune.spread*(-.75+(i+.18+.64*random())*1.5/n);
  const sign=fjord||i%2?-1:1;
  return {x,sign,run:(fjord?.82:.32)+random()*.36,lean:(random()-.5)*.84,
   width:.105+random()*.095,strength:.52+random()*.38,bend:random()*6.28};
 });
 // Smooth shoulders and a tapered summit reduce abrupt parallel steps.
 const slope=d=>Math.exp(-d*d*1.95);
 return (u,v)=>{
  const x=u*cos+v*sin,y=(v*cos-u*sin)*side,z=y-crest(x);
  const taper=Math.max(0,1-(x/.98)**4);
  const peaks=.78+.15*Math.sin(9*x+phase)+.07*Math.sin(19*x-phase);
  let relief=peaks*slope(z/(width*(z>0?.85:1.15)))*taper;
  for(const a of arms){
   const t=(y-crest(a.x))*a.sign/a.run;
   if(t<0||t>1)continue;
   const cross=x-a.x-t*a.lean*a.run-.065*Math.sin(5*t+a.bend)*t*(1+rough);
   const spur=a.strength*slope(cross/(a.width*(1.1-.38*t)))*(1-t*t);
   relief=Math.max(relief,spur*Math.min(1,.5+3*t));
  }
  const apron=.24*slope(z/(width*2.15))*taper;
  return high*(.85*relief+apron);
 };
}

// Wind a crest through a two-dimensional field. Each spur has its own
// direction and summit height. No axes or sites are reserved for a town.
function nwEarthField(p,kind,tune){
 let state=p.seed;
 function random(){
  let z=state=(state+0x9e3779b9)>>>0;
  z=Math.imul(z^z>>>16,0x21f0aaad);
  z=Math.imul(z^z>>>15,0x735a2d97);
  return ((z^z>>>15)>>>0)/4294967296;
 }
 const rough=p.roughness/100,peaks=[],phase=random()*Math.PI*2;
 const frontier=nwNaturalRelief(kind)?nwNaturalField(kind,random,rough,tune):['valleys','canyons','basins','ridges','frontier'].includes(kind)?nwFrontierField(kind,random,rough,tune):null;
 const count=frontier?0:Math.round(tune.frequency*({plains:3,hills:11,mountains:3,plateaus:4,mixed:6}[kind]+Math.floor(random()*3)));
 for(let k=0;k<count;k++){
  const type=kind==='mixed'?['mountains','plateaus','hills','hills','basin','mountains'][k%6]:kind;
  const range=type==='mountains',table=type==='plateaus';
  let x,y;
  for(let j=0;j<24;j++){
   x=(random()-.5)*1.55*tune.spread;y=(random()-.5)*1.55*tune.spread;
   if(peaks.every(v=>Math.hypot(v.x-x,v.y-y)>(range?.6:.32)*tune.spread))break;
  }
  let angle=random()*Math.PI*2;
  const steps=range?4+Math.floor(random()*5):1;
  for(let i=0;i<steps;i++){
   const radius=(table?.33:range?.21:type==='plains'?.28:.19)*(.8+.6*random());
   const height=(range?6:table?3:type==='plains'?1.3:2.7)*(.66+.34*random());
   peaks.push({x,y,radius,angle,height,table,cut:type==='basin'||type==='plains'&&k===1});
   angle+=(random()-.5)*(1+rough);
   if(Math.abs(x+.17*Math.cos(angle))>.87||Math.abs(y+.17*Math.sin(angle))>.87)angle+=Math.PI*.72;
   x+=.17*Math.cos(angle);y+=.17*Math.sin(angle);
  }
 }
 const w=65,h=65,field=new Float64Array(w*h);
 for(let j=1;j<h-1;j++)for(let i=1;i<w-1;i++){
  const u=i/32-1,v=j/32-1;
  const x=u+rough*(.07*Math.sin(8*v+phase)+.023*Math.sin(21*u+16*v+phase));
  const y=v+rough*(.07*Math.cos(7*u-phase)+.025*Math.cos(20*v-17*u+phase));
  let high=0,low=0;
  for(const q of peaks){
   const dx=(x-q.x)/q.radius,dy=(y-q.y)/q.radius;
   const a=dx*Math.cos(q.angle)+dy*Math.sin(q.angle),b=dy*Math.cos(q.angle)-dx*Math.sin(q.angle);
   const d=a*a*.62+b*b*1.32;
   const z=q.height*(1-(q.table?d*d*d:Math.pow(d,.72)));
   if(q.cut)low=Math.max(low,z);else high=Math.max(high,z);
  }
  const edge=Math.min(1,(1-Math.max(Math.abs(u),Math.abs(v)))*8);
  const z=frontier?frontier(x,y):high-low;
  // Shape shoulders around the profile's own crest. A mountain-scale
  // exponent would erase the last contour on low plains.
  const crest=kind==='plains'?1.3:kind==='hills'||kind==='plateaus'?3:6;
  field[j*w+i]=(tune.slope===1?z:Math.sign(z)*crest*Math.pow(Math.abs(z)/crest,tune.slope))*edge;
 }
 return {field,w,h,pitch:1};
}

export function nwIndependentBands(recipe,settings={}){
 const p=nwReadEarth(recipe),kind=nwEarthKind(p);
 if(kind==='flat')return [];
 const source=nwEarthField(p,kind,{
  frequency:1+(settings.peaks??0)/200,
  spread:1-(settings.cluster??0)/350,
  slope:1+(settings.steepness??0)/200
 });
 // Retry only an otherwise empty landscape. Keep the original field,
 // contour levels and seed, varying how much of a narrow saddle survives.
 for(const tolerance of [1.42,.85,.45,2]){
  const result=nwAdmitContours(p,kind,source,tolerance,settings);
  if(result.length)return result;
 }
 throw Error('No usable contours. Reroll the land seed.');
}
function nwAdmitContours(p,kind,source,tolerance,settings){
 const rows=[];
 const step=(1+(settings.height??0)/200)*{low:4,medium:10,high:20}[p.intensity]*(kind==='plains'?.25:kind==='hills'?.5:1);
 for(const sign of [1,-1]){
  const grid=sign===1?source:{...source,field:source.field.map(z=>-z)};
  let previous=[];
  for(let level=0;level<6;level++){
   const current=[];
   for(const loop of nwWildLoops(grid,level+.55)){
    const scale=(v,size)=>Math.round(v*size/64*1000)/1000||0;
    const outer=nwWildSimplify(loop,tolerance).map(v=>({x:scale(v.x,p.width),y:scale(v.y,p.height)}));
    const parent=previous.find(r=>nwGeometryPointLocation(outer[0],r.geometry.polygons,nwCreateStructureMeter())==='inside');
    if(level&&!parent)continue;
    const id='e:00000000000000000000000000000001:'+(rows.length+1);
    const row={id,kind:'terrainBand',origin:'generated',geometry:{kind:'area',z:0,polygons:[{outer,holes:[]}]},
     payload:{name:(sign<0?'Basin':nwEarthTypes[kind])+' '+(rows.length+1),parentId:parent?.id??null,deltaMm:sign*Math.round(step*(nwNaturalRelief(kind)?[400,650,900,1100,1300,1450][level]:1000))}};
    rows.push(row);current.push(row);
   }
   previous=current;
   if(!previous.length)break;
  }
 }
 // A simplified saddle can touch a neighbouring rim. Drop only that
 // contour and its descendants, preserving unrelated ranges and seeds.
 const accepted=[],index=new Map();
 let complete=true;
 try{nwPrepareTerrainBands(rows);}
 catch(error){
  if(!nwDiagnosticCodeIs(error,'GEOMETRIC_CONFLICT'))throw error;
  complete=false;
 }
 for(const row of rows){
  if(row.payload.parentId&&!index.has(row.payload.parentId))continue;
  try{if(!complete)nwPrepareTerrainBands([...accepted,row]);}
  catch(error){
   if(nwDiagnosticCodeIs(error,'GEOMETRIC_CONFLICT'))continue;
   throw error;
  }
  index.set(row.id,accepted.length);accepted.push(row);
 }
 return accepted.map(r=>({name:r.payload.name,outer:r.geometry.polygons[0].outer,parent:index.get(r.payload.parentId)??null,deltaMm:r.payload.deltaMm}));
}
