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
export const nwEarthTypes=Object.freeze({random:'Random',plains:'Plains',hills:'Rolling hills',mountains:'Mountains',plateaus:'Plateaus',mixed:'Mixed',flat:'Flat'});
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

// Wind a crest through a two-dimensional field. Each spur has its own
// direction and summit height. No axes or sites are reserved for a town.
function nwEarthField(p,kind){
 let state=p.seed;
 function random(){
  let z=state=(state+0x9e3779b9)>>>0;
  z=Math.imul(z^z>>>16,0x21f0aaad);
  z=Math.imul(z^z>>>15,0x735a2d97);
  return ((z^z>>>15)>>>0)/4294967296;
 }
 const rough=p.roughness/100,peaks=[],phase=random()*Math.PI*2;
 const count={plains:3,hills:11,mountains:3,plateaus:4,mixed:6}[kind]+Math.floor(random()*3);
 for(let k=0;k<count;k++){
  const type=kind==='mixed'?['mountains','plateaus','hills','hills','basin','mountains'][k%6]:kind;
  const range=type==='mountains',table=type==='plateaus';
  let x,y;
  for(let j=0;j<24;j++){
   x=(random()-.5)*1.55;y=(random()-.5)*1.55;
   if(peaks.every(v=>Math.hypot(v.x-x,v.y-y)>(range?.6:.32)))break;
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
  field[j*w+i]=(high-low)*edge;
 }
 return {field,w,h,pitch:1};
}

export function nwIndependentBands(recipe){
 const p=nwReadEarth(recipe),kind=nwEarthKind(p);
 if(kind==='flat')return [];
 const source=nwEarthField(p,kind);
 // Retry only an otherwise empty landscape. Keep the original field,
 // contour levels and seed, varying how much of a narrow saddle survives.
 for(const tolerance of [1.42,.85,.45,2]){
  const result=nwAdmitContours(p,kind,source,tolerance);
  if(result.length)return result;
 }
 throw Error('No usable contours. Reroll the land seed.');
}
function nwAdmitContours(p,kind,source,tolerance){
 const rows=[];
 const step={low:4,medium:10,high:20}[p.intensity]*(kind==='plains'?.25:kind==='hills'?.5:1);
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
     payload:{name:(sign<0?'Basin':nwEarthTypes[kind])+' '+(rows.length+1),parentId:parent?.id??null,deltaMm:sign*step*1000}};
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
