import {nwBoundRiver} from './world-bounds.js';
import {nwReadEarth} from './earth.js';
import {nwConstructRiverBanks} from './engine/world-water.js';
import {nwRiverLip,nwGeometryPolygonsContact} from './engine/world-geometry.js';
import {nwCreateStructureMeter} from './engine/world-structure.js';
import {nwDiagnosticCodeIs} from './engine/world-diagnostic.js';

export function nwDryEarth({water,...land}){
 return nwReadEarth({...land,formatVersion:15});
}
export function nwReadDeluge(p){
 if(p?.formatVersion!==16)return nwReadEarth(p);
 const w=p.water,valid=(k,min,max)=>Number.isSafeInteger(w[k])&&!Object.is(w[k],-0)&&w[k]>=min&&w[k]<=max;
 if(!w||Object.getPrototypeOf(w)!==Object.prototype||Object.keys(w).sort().join()!=='count,locked,mode,seed,width'||
  !['mixed','rivers','coast','lakes'].includes(w.mode)||typeof w.locked!=='boolean'||
  !valid('seed',0,4294967295)||!valid('width',2,30)||!valid('count',0,3))
  throw Error('Choose a whole water seed, 0–3 rivers and width from 2 to 30 m.');
 return Object.freeze({...nwDryEarth(p),formatVersion:16,water:Object.freeze({...w})});
}

// Sample the actual editable contours. Clearance includes child rims,
// so even a lake entirely within a basin cannot cover an inner shelf.
export function nwDrainagePoint(x,y,bands){
 let gap=Infinity,z=0;
 const rims=[];
 for(const b of bands){
  let inside=false,a=b.outer.at(-1);
  for(const v of b.outer){
   const dx=v.x-a.x,dy=v.y-a.y;
   if((a.y>y)!==(v.y>y)&&x<a.x+dx*(y-a.y)/dy)inside=!inside;
   const t=Math.max(0,Math.min(1,((x-a.x)*dx+(y-a.y)*dy)/(dx*dx+dy*dy)));
   gap=Math.min(gap,(x-a.x-dx*t)**2+(y-a.y-dy*t)**2);
   a=v;
  }
  if(inside){z+=b.deltaMm;rims.push(b);}
 }
 return {x,y,z,rims,gap:Math.sqrt(gap)};
}

export function nwDeluge(p,bands){
 const {water:w,width,height}=p,span=Math.min(width,height);
 let state=w.seed;
 function random(){
  state=(Math.imul(state,1664525)+1013904223)>>>0;
  return state/4294967296;
 }
 const waters=[],point=(x,y)=>({x:x||0,y:y||0});
 const area=outer=>({kind:'area',z:0,polygons:[{outer,holes:[]}]});
 const add=(name,waterKind,geometry)=>waters.push({name,waterKind,geometry});
 const side=Math.imul(w.seed,2654435761)>>>30,half=(side%2?height:width)/2,depth=(side%2?width:height)/2;
 function edge(u,d){
  return [point(u,depth-d),point(depth-d,-u),point(-u,d-depth),point(d-depth,u)][side];
 }
 const coastal=['coast','mixed'].includes(w.mode);
 if(coastal){
  // Conservative projection over each shoreline interval, including
  // long contour segments whose endpoints lie outside the interval.
  const reach=Array(33).fill(depth*.36);
  const project=v=>[[v.x,v.y],[-v.y,v.x],[-v.x,-v.y],[v.y,-v.x]][side];
  for(const b of bands){
   let [a,h]=project(b.outer.at(-1));
   for(const v of b.outer){
    const [u,d]=project(v);
    for(let i=0;i<=32;i++)if(Math.abs(half*(i/16-1)-(a+u)/2)<=Math.abs(a-u)/2+half/16+.001)
     reach[i]=Math.min(reach[i],depth-Math.max(h,d)-.25);
    a=u;h=d;
   }
  }
  const phase=random()*6.28;
  const shore=reach.map((r,i)=>edge(half*(i/16-1),r*(.63+.19*Math.sin(phase+i*.47)+.17*random())));
  shore.push(edge(half,0),edge(-half,0));
  add('Open coast','ocean',area(shore));
 }
 const samples=[];
 for(let j=1;j<33;j++)for(let i=1;i<33;i++){
  const s=nwDrainagePoint(width*((i+random()-.5)/33-.5),height*((j+random()-.5)/33-.5),bands);
  s.room=Math.min(s.gap,width/2-Math.abs(s.x),height/2-Math.abs(s.y));
  // Keep the entire lake inside the dry side of the coastal strip.
  if(coastal){
   const inland=depth*.64-[s.y,s.x,-s.y,-s.x][side];
   if(inland<=0)continue;
   s.room=Math.min(s.room,inland);
  }
  s.rank=random();samples.push(s);
 }
 if(['mixed','lakes'].includes(w.mode)){
  const basin=samples.filter(s=>s.z<=0&&s.room>span*.016)
   .sort((a,b)=>a.z-b.z||b.room*(.5+b.rank)-a.room*(.5+a.rank))[0];
  if(basin){
   const phase=random()*6.28,radius=Math.min(span*.139,basin.room*.96);
   add(basin.z<0?'Basin lake':'Lowland lake','lake',area(Array.from({length:32},(_,i)=>{
    const angle=i*Math.PI/16,r=radius*(.78+.12*Math.sin(3*angle+phase)+.08*Math.cos(5*angle)+.02*random());
    return point(basin.x+r*Math.cos(angle),basin.y+.74*r*Math.sin(angle));
   })));
  }
 }
 const sources=[],channels=[];
 const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
 // Seek high, separated springs first. A candidate may leave each
 // enclosing positive contour exactly once and touch no other rim.
 function channel(target,thickness){
  const candidates=samples.filter(s=>s.z>=0&&s.room>thickness*.6&&sources.every(a=>distance(a,s)>span*.13))
   .sort((a,b)=>b.z-a.z||b.rank-a.rank);
  for(let k=0;k<96&&candidates.length;k++){
   const start=candidates[Math.floor((k/96)**2*candidates.length)];
   const end=target??edge((random()-.5)*half*1.8,0),length=distance(start,end);
   if(length<span*.19||length<thickness*4)continue;
   const phase=random()*6.28,bend=.025+.047*random();
   const n=Math.max(5,Math.min(28,Math.floor(length/Math.max(thickness*1.8,span*.045))));
   const path=Array.from({length:n+1},(_,i)=>{
    const t=i/n,f=i===n?0:bend*Math.sin(Math.PI*t)*(Math.sin(phase+11*t)+.26*Math.sin(21*t+phase));
    return point(start.x+(end.x-start.x)*t+(end.y-start.y)*f,start.y+(end.y-start.y)*t-(end.x-start.x)*f);
   });
   try{
    const geometry=nwBoundRiver(nwConstructRiverBanks(path,thickness),p,nwCreateStructureMeter());
    if(bands.some(b=>!!nwRiverLip(geometry.polygons,b.outer,nwCreateStructureMeter())!==start.rims.includes(b)))continue;
    // Separate outlets must stay independent. Only the tributary
    // may meet the trunk, and only on the final approach to its join.
    const rivers=waters.filter(row=>row.waterKind==='river');
    if(rivers.length){
     const upstream=target?nwConstructRiverBanks(path.slice(0,-1),thickness):geometry;
     if(rivers.some(r=>nwGeometryPolygonsContact(upstream.polygons,r.geometry.polygons,nwCreateStructureMeter())))continue;
    }
    sources.push(start);channels.push(path);
    add(target?'Tributary':'River '+channels.length,'river',geometry);
    waters.at(-1).channel={path,width:thickness};
    return true;
   }catch(e){if(!nwDiagnosticCodeIs(e,'GEOMETRIC_CONFLICT'))throw e;}
  }
  return false;
 }
 if(w.mode!=='lakes')for(let i=0;i<w.count;i++){
  if(i===1){
   const main=channels[0],join=main.slice(Math.ceil(main.length*.48),-1).find(v=>{
    const s=nwDrainagePoint(v.x,v.y,bands);
    return !s.rims.length&&s.gap>w.width;
   });
   if(join&&channel(join,w.width*.62))continue;
  }
  if(!channel(null,w.width))break;
 }
 return waters;
}
