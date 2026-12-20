import {nwBoundRiver} from './world-bounds.js';
import {nwNaturalRelief} from './earth.js';
import {nwDrainagePoint,nwDryEarth,nwReadDeluge} from './deluge.js';
import {NW_LIMITS,nwCreateStructureMeter} from './engine/world-structure.js';
import {nwConstructRiverBanks} from './engine/world-water.js';
import {NW_GEOMETRY_LIMITS,nwGeometryPolygonsContact,nwGeometryPointLocation,nwRiverLip,nwValidateAreaShape} from './engine/world-geometry.js';
import {nwDiagnosticCodeIs} from './engine/world-diagnostic.js';

export function nwReadWaterways(p){
 if(p?.formatVersion!==17)return nwReadDeluge(p);
 const w=p.water;
 if(!w||Object.getPrototypeOf(w)!==Object.prototype||
    Object.keys(w).sort().join()!=='coasts,count,density,lakes,locked,mode,seed,shore,width'||
    !['mixed','rivers','lakes','coast'].includes(w.mode)||!['natural','islands','peninsulas','archipelago'].includes(w.shore)||
    !['exact','arid','sparse','moderate','wet','flooded'].includes(w.density)||typeof w.locked!=='boolean'||
    !['seed','count','lakes','coasts'].every(k=>Number.isSafeInteger(w[k])&&w[k]>=0&&!Object.is(w[k],-0))||
    w.seed>4294967295||!Number.isFinite(w.width)||w.width<.01||w.width>NW_LIMITS.coordinate)
  throw Error('Choose whole nonnegative counts, a 32-bit water seed and a valid river width.');
 return Object.freeze({...nwDryEarth(p),formatVersion:17,water:Object.freeze({...w})});
}

function nwWaterTargets(p,random){
 const w=p.water;
 // Density describes the desired spacing. Exact requests bypass it.
 const scale={arid:0,sparse:.35,moderate:1,wet:2,flooded:4}[w.density];
 const draw=n=>Math.floor(n*scale*(.65+.7*random())+random());
 const area=p.width*p.height/1e6,edge=(p.width+p.height)/2000;
 const choose=(v,n)=>scale===undefined?v:draw(n);
 return {river:w.mode==='lakes'?0:choose(w.count,3*Math.sqrt(area)),
  lake:['mixed','lakes'].includes(w.mode)?choose(w.lakes,4*area):0,
  ocean:['mixed','coast'].includes(w.mode)?choose(w.coasts,edge):0};
}

const nwWetPoint=(x,y)=>({x:x||0,y:y||0});
const nwWetArea=(outer,holes=[])=>({kind:'area',z:0,polygons:[{outer,holes}]});

// Partition each side into distinct bays. Taper near corners so adjacent
// sides cannot overlap. Bound each reach by the closest contour segment
// projecting onto either incident shoreline interval.
function nwBay(p,bands,side,index,pieces,random,m){
 const half=(side%2?p.height:p.width)/2,depth=(side%2?p.width:p.height)/2;
 const width=2*half/pieces,left=index*width-half,step=width/32;
 const orient=(u,d)=>[nwWetPoint(u,depth-d),nwWetPoint(depth-d,-u),nwWetPoint(-u,d-depth),nwWetPoint(d-depth,u)][side];
 const project=v=>[[v.x,v.y],[-v.y,v.x],[-v.x,-v.y],[v.y,-v.x]][side];
 const reach=Array.from({length:33},(_,i)=>Math.min(depth*.8,width*.5,(half-Math.abs(left+i*step))*.95));
 for(const b of bands){
  let [a,h]=project(b.outer.at(-1));
  for(const v of b.outer){
   const [u,d]=project(v);
   const lo=Math.max(0,Math.floor((Math.min(a,u)-left)/step)-1),hi=Math.min(32,Math.ceil((Math.max(a,u)-left)/step)+1);
   m.spend(1+Math.max(0,hi-lo+1));
   for(let i=lo;i<=hi;i++)reach[i]=Math.min(reach[i],(depth-Math.max(h,d))*.97);
   a=u;h=d;
  }
 }
 // Smooth inward only. Keeping every vertex below its projected
 // reach preserves clearance where a cliff suddenly nears the sea.
 const shore=[],holes=[],phase=random()*6.28;
 const chain=p.water.shore==='archipelago';
 const levels=reach.map((limit,i)=>{
  const t=i/32,angle=2*Math.PI*t+.32*Math.sin(phase+Math.PI*t);
  const profile=chain?.67+.18*Math.sin(3*angle)+.10*Math.cos(7*angle+phase):
   p.form==='fjords'&&p.water.shore==='natural'?.52+.42*Math.cos(3*angle)**2:p.water.shore==='peninsulas'?.09+.87*Math.sin(angle)**2:
   .71+.16*Math.sin(phase+i*.42)+.09*Math.sin(phase*2+i*.93);
  return limit*profile*Math.min(1,i/4,(32-i)/4);
 });
 for(let i=1;i<=32;i++)levels[i]=Math.min(levels[i],levels[i-1]+step*1.3);
 for(let i=31;i>=0;i--)levels[i]=Math.min(levels[i],levels[i+1]+step*1.3);
 const depths=levels.map((d,i)=>i>0&&i<32?Math.min(reach[i],(levels[i-1]+2*d+levels[i+1])/4):0);
 for(let i=1;i<32;i++)shore.push(orient(left+step*i,depths[i]));
 if(chain){
  // Each islet lies in a disjoint disk between the sampled coast and
  // the outer boundary. Measure against every segment, including bays.
  const disks=[];
  for(let i=2;i<31;i++){
   const u=left+i*step,d=depths[i]*(.43+.13*Math.sin(i+phase));
   let radius=Math.min(d,(i-1)*step,(31-i)*step);
   for(let j=1;j<31;j++){
    m.spend();
    const x=(i-j)*step,y=d-depths[j],dy=depths[j+1]-depths[j];
    const t=Math.max(0,Math.min(1,(x*step+y*dy)/(step*step+dy*dy)));
    radius=Math.min(radius,Math.hypot(x-t*step,y-t*dy));
   }
   disks.push({u,d,radius:Math.min(radius,width*.071)});
  }
  const used=[];
  for(const disk of disks.sort((a,b)=>b.radius-a.radius)){
   const {u,d}=disk;
   let r=disk.radius;
   for(const other of used)r=Math.min(r,Math.hypot(u-other.u,d-other.d)-other.r);
   if(r<Math.max(step*.44,NW_GEOMETRY_LIMITS.edge*10))continue;
   used.push({u,d,r});
   holes.push(Array.from({length:12},(_,j)=>{
    const a=j*Math.PI/6,k=r*(.75+.11*Math.sin(a*3+phase+u/step)+.1*Math.cos(5*a));
    return orient(u+k*Math.cos(a),d+k*.66*Math.sin(a));
   }));
   if(used.length===5)break;
  }
 }else if(p.water.shore==='islands'){
  // Find the largest inscribed circle centered midway across a
  // cross-section. All island vertices lie inside that circle.
  let radius=0,center;
  for(let i=2;i<31;i++){
   const d=depths[i]/2;
   let room=Math.min(d,(i-1)*step,(31-i)*step);
   if(room<=radius)continue;
   for(let j=1;j<31;j++){
    m.spend();
    const x=(i-j)*step,y=d-depths[j],dy=depths[j+1]-depths[j];
    const t=Math.max(0,Math.min(1,(x*step+y*dy)/(step*step+dy*dy)));
    room=Math.min(room,Math.hypot(x-t*step,y-t*dy));
   }
   if(room>radius){radius=room;center={u:left+i*step,d};}
  }
  holes.push(Array.from({length:18},(_,i)=>{
   const a=i*Math.PI/9,r=radius*(.75+.11*Math.sin(3*a+phase)+.07*Math.cos(5*a));
   return orient(center.u+r*Math.cos(a),center.d+.8*r*Math.sin(a));
  }));
 }
 // u,d maps clockwise to world space. The shoreline runs inland first.
 shore.push(orient(left+31*step,0),orient(left+step,0));
 return nwWetArea(shore,holes);
}

// Subsets without a legacy mode use the same seeded targets as a mixed
// survey, with excluded channels set to zero in the portable recipe.
export function nwWaterSelection(p,enabled){
 let state=p.water.seed;
 const targets=nwWaterTargets(p,()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296;});
 return nwReadWaterways({...p,water:{...p.water,density:'exact',
  count:enabled.rivers?targets.river:0,lakes:enabled.lakes?targets.lake:0,coasts:enabled.coast?targets.ocean:0}});
}

export function nwWaterways(p,bands,tune={}){
 const natural=nwNaturalRelief(p.form);
 const w=p.water,span=Math.min(p.width,p.height),m=nwCreateStructureMeter();
 let state=w.seed;
 function random(){state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296;}
 const requested=nwWaterTargets(p,random),waters=[],streams=[],lakes=[],coasts=[],islands=[];
 const counts={lake:0,ocean:0,river:0},report={requested,counts,reason:''};
 const capacity=NW_LIMITS.entities-bands.length;
 const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
 function add(waterKind,name,geometry){
  counts[waterKind]++;
  waters.push({waterKind,name:name+' '+counts[waterKind],geometry});
 }
 const boxes=new WeakMap();
 function bounds(g){
  if(!boxes.has(g)){
   const points=g.polygons[0].outer,x=points.map(v=>v.x),y=points.map(v=>v.y);
   boxes.set(g,{left:Math.min(...x),right:Math.max(...x),top:Math.max(...y),bottom:Math.min(...y)});
  }
  return boxes.get(g);
 }
 function touches(a,b){
  m.spend();const x=bounds(a),y=bounds(b);
  if(x.right<y.left||x.left>y.right||x.top<y.bottom||x.bottom>y.top)return false;
  return nwGeometryPolygonsContact(a.polygons,b.polygons,m);
 }
 function dry(s){return !coasts.some(c=>nwGeometryPointLocation(s,c.polygons,m)!=='outside');}
 function generate(){
  const first=Math.imul(w.seed,2654435761)>>>30;
  // Each bay has 32 shoreline intervals. Keep those intervals
  // above the engine's minimum edge length even for oversized inputs.
  const bays=Math.min(requested.ocean,capacity,4*Math.floor(span/(32*NW_GEOMETRY_LIMITS.edge)));
  if(bays<requested.ocean)report.reason=bays===capacity?'Map entity capacity reached.':'Shoreline resolution reached for this map size.';
  for(let k=0;k<bays;k++){
   const pieces=Math.ceil((bays-k%4)/4);
   const bay=nwBay(p,bands,(first+k)%4,Math.floor(k/4),pieces,random,m);
   try{nwValidateAreaShape({geometry:bay},m);}
   catch(e){if(nwDiagnosticCodeIs(e,'GEOMETRIC_CONFLICT'))continue;throw e;}
   add('ocean','Coast',bay);coasts.push(bay);
   for(const hole of bay.polygons[0].holes)islands.push(nwWetArea([...hole].reverse()));
  }
  if(!requested.river&&!requested.lake||waters.length===capacity)return;
  // Increase sampling resolution with requested density. Stop at the
  // native work budget, independently of the size of the input count.
  const samples=[],vertices=bands.reduce((n,b)=>n+b.outer.length,1);
  const cells=Math.min(Math.floor(m.snapshot().remaining/vertices),Math.max(1024,8*Math.min(capacity,requested.river+requested.lake)));
  const nx=Math.ceil(Math.sqrt(cells*p.width/p.height)),ny=Math.ceil(cells/nx);
  for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
   m.spend(vertices);
   const s=nwDrainagePoint(p.width*((i+random())/nx-.5),p.height*((j+random())/ny-.5),bands);
   s.room=Math.min(s.gap,p.width/2-Math.abs(s.x),p.height/2-Math.abs(s.y));
   s.rank=random();samples.push(s);
  }
  if(requested.lake){
   const size=Math.sqrt(p.width*p.height/Math.min(capacity,requested.lake))*.19;
   // A depression gets first choice. Subsequent lakes compete on
   // available space as well as elevation, including outlying shelves.
   const score=s=>Math.min(s.room,size)*s.rank*(s.z<0?2:1)*
    (1+(tune.lakePosition??0)/100*(Math.max(Math.abs(s.x)/p.width,Math.abs(s.y)/p.height)*2-.5));
   samples.sort((a,b)=>score(b)-score(a));
   const deepest=samples.reduce((best,s)=>s.z<best.z?s:best,samples[0]);
   if(deepest?.z<0)samples.unshift(...samples.splice(samples.indexOf(deepest),1));
   for(const s of samples){
    if(counts.lake>=requested.lake||waters.length>=capacity)break;
    if(s.z>0||!dry(s))continue;
    let radius=Math.min(size*(.5+.5*random())*(1+(tune.lakeSize??0)/175),s.room*.94);
    for(const other of lakes){m.spend();radius=Math.min(radius,distance(s,other.s)-other.radius);}
    if(radius<=NW_GEOMETRY_LIMITS.edge*6)continue;
    const phase=random()*6.28;
    const geometry=nwWetArea(Array.from({length:20},(_,i)=>{
     const a=i*Math.PI/10,r=radius*(.8+.12*Math.sin(3*a+phase)+.07*Math.cos(5*a));
     return nwWetPoint(s.x+r*Math.cos(a),s.y+r*.8*Math.sin(a));
    }));
    if(coasts.some(c=>touches(c,geometry)))continue;
    nwValidateAreaShape({geometry},m);
    add('lake',s.z<0?'Basin lake':'Lowland lake',geometry);
    lakes.push({s,radius,geometry});
   }
  }
  samples.sort((a,b)=>b.z-a.z||b.rank-a.rank);
  // After the full-length channels, revisit unused sources for short
  // coastal reaches. Keep the same width, outlet and bank checks.
  for(const coastal of [false,true])for(const s of samples){
   if(counts.river>=requested.river||waters.length>=capacity)break;
   if(s.z<0||s.room<w.width*.55||!dry(s))continue;
   if(lakes.some(l=>{m.spend();return distance(s,l.s)<l.radius+w.width/2;}))continue;
   if(streams.some(r=>distance(s,r.source)<(coastal?1.1:2)*w.width))continue;
   const ends=[];
   // Prefer a confluence on a nearby downhill reach, then try
   // independent exits on each side, nearest suitable edge first.
   const branch=tune.branching??0,baseChance=natural?1:.65;
   const chance=baseChance+branch/100*(branch<0?baseChance:1-baseChance);
   if(!coastal&&streams.length&&(chance===1||random()<chance)){
    for(const r of streams)for(const v of r.joins){m.spend();ends.push({end:v,parent:r,cost:distance(s,v)});}
    ends.sort((a,b)=>a.cost-b.cost);ends.splice(natural?4:1);
   }
   const outlets=[];
   for(const sign of [-1,1])for(const horizontal of [true,false]){
    const cross=horizontal?p.height:p.width,along=horizontal?s.y:s.x;
    const u=Math.max(-cross*.48,Math.min(cross*.48,along+(coastal?0:(random()-.5)*cross*.7)));
    const end=horizontal?nwWetPoint(sign*p.width/2,u):nwWetPoint(u,sign*p.height/2);
    outlets.push({end,cost:distance(s,end)*(.6+random())-(tune.length??0)/100*distance(s,end)*1.8});
   }
   // Try downhill junctions before independent outlets. Prefer a
   // receiver on an existing shore over a distant dry map boundary.
   if(natural)for(const o of outlets){
    const v=nwWetPoint(.93*o.end.x+.07*s.x,.93*o.end.y+.07*s.y);
    if(!dry(v))o.cost*=.42;
   }
   for(const {end,parent} of [...ends,...outlets.sort((a,b)=>a.cost-b.cost)]){
    const length=distance(s,end),width=parent?w.width*.65:w.width;
    if(length<width*(coastal?2:4)||length<span/Math.sqrt(16*Math.max(1,requested.river)))continue;
    const phase=random()*6.28,bend=(coastal?.012:.025+.05*random())*(1+(tune.winding??0)/100);
    const n=Math.min(NW_LIMITS.vertices/2-1,Math.max(5,Math.floor(length/Math.max(width*2,span*.045))));
    // Follow the lowest of three nearby cross-section samples. Keep
    // the selected offset continuous and taper it at the confluence.
    // Native bank and cliff checks below cover the full swept channel.
    let shift=0,height=s.z;
    const path=Array.from({length:n+1},(_,i)=>{
     const t=i/n,f=i===n?0:bend*Math.sin(Math.PI*t)*(Math.sin(phase+11*t)+.26*Math.sin(21*t+phase));
     const at=k=>nwWetPoint(s.x+(end.x-s.x)*t+(end.y-s.y)*k,s.y+(end.y-s.y)*t-(end.x-s.x)*k);
     if(!natural||!i||i===n||coastal)return at(f);
     const spread=Math.sin(Math.PI*t);
     let best=Infinity,choice=0,next;
     for(const lateral of [0,-.045,.045]){
      const delta=(shift*.6+lateral)*spread;
      const v=at(delta+f*.5);
      if(Math.abs(v.x)>p.width/2||Math.abs(v.y)>p.height/2)continue;
      m.spend(vertices);
      const test=nwDrainagePoint(v.x,v.y,bands);
      const score=test.z+(test.z>height?100000:0)+Math.abs(lateral)*2500-Math.min(test.gap,width)*4;
      if(score<best){best=score;choice=delta;next=test;}
     }
     if(!next)return at(f);
     shift=choice;height=next.z;
     return nwWetPoint(next.x,next.y);
    });
    try{
     const geometry=nwBoundRiver(nwConstructRiverBanks(path,width,m),p,m);
     // No crossings can also mean a wide channel surrounds an entire
     // small cliff. Reject that outlet before admitting the river.
     if(bands.some(b=>{
      const lip=nwRiverLip(geometry.polygons,b.outer,m);
      return !!lip!==s.rims.includes(b)||(!lip&&nwGeometryPointLocation(b.outer[0],geometry.polygons,m)!=='outside');
     }))continue;
     if(lakes.some(l=>touches(l.geometry,geometry))||islands.some(g=>touches(g,geometry)))continue;
     const upstream=parent?nwConstructRiverBanks(path.slice(0,-1),width,m):geometry;
     if(natural&&parent&&!touches(parent.geometry,geometry))continue;
     if(streams.some(r=>touches(r.geometry,r===parent?upstream:geometry)))continue;
     const joins=path.slice(Math.floor(n/2),-1).filter(v=>{
      m.spend(vertices);const test=nwDrainagePoint(v.x,v.y,bands);
      return !test.rims.length&&test.gap>w.width&&dry(v);
     });
     streams.push({source:s,geometry,joins});add('river',parent?'Tributary':'River',geometry);
     waters.at(-1).channel={path,width};break;
    }catch(e){if(!nwDiagnosticCodeIs(e,'GEOMETRIC_CONFLICT'))throw e;}
   }
  }
 }
 try{generate();}
 catch(e){if(!nwDiagnosticCodeIs(e,'RESOURCE_EXHAUSTED'))throw e;report.reason='Native work budget reached.';}
 if(waters.length===capacity)report.reason='Map entity capacity reached.';
 if(!report.reason&&Object.keys(counts).some(k=>counts[k]<requested[k]))report.reason='No further clear sites or downhill routes found. Try another seed or narrower rivers.';
 return {waters,report};
}
