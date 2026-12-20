import {nwWildLoops,nwWildSimplify} from './earth.js';
import {nwRoyalSurvey} from './land-survey.js';
import {nwPlanCapacity} from './planning-ground.js';
import {nwMountainBands,NW_MOUNTAIN_DEFAULTS} from './mountains.js';
import {nwCreateStructureMeter} from './engine/world-structure.js';
import {nwDiagnosticCodeIs,NwDiagnosticError} from './engine/world-diagnostic.js';
import {nwGeometryPathHitsPolygons,nwGeometrySegmentsNear,nwSegmentRelation,nwPrepareTerrainBands,nwGeometryPointLocation,nwRiverLip,nwGeometryPolygonsContact,nwClassifyOccupiedArea,nwGeometryWorldPolygons,nwRoadCentreline} from './engine/world-geometry.js';
import {nwConstructRiverBanks} from './engine/world-water.js';
import {nwPlanAddresses} from './engine/world-structure.js';

export const nwRiverDefaults=()=>({form:'valley',axis:'auto',width:14,levels:4,rise:12,seed:42});

export const nwForgeDefaults=()=>({...nwRiverDefaults(),spanX:1080,spanY:1080});

export const nwRangeDefaults=()=>({...nwForgeDefaults(),peaks:4,ruggedness:65,rangeWidth:300});

export const nwEarthDefaults=()=>({...nwRangeDefaults(),formation:'mixed',breadth:60,rangeWidth:460});
export const NW_EARTH_FORMS=Object.freeze({mixed:'Mixed highlands',plateau:'Broad plateaus',terraces:'Stepped terraces',hills:'Rolling foothills',pass:'Mountain pass',canyon:'Winding canyon',basin:'Sunken basins'});

export const nwWatershedDefaults=()=>({...nwEarthDefaults(),waterSeed:73,streams:2,fill:68});

// Clip each bank edge to the strip swept by the road and its shoulders.
// Project the surviving endpoints onto the carrier for dry abutments.
function nwWetStations(bank,a,b,len,width){
 const x=(b.x-a.x)/len,y=(b.y-a.y)/len,pad=width/2+2;
 const dist=p=>x*(p.y-a.y)-y*(p.x-a.x);
 const station=p=>x*(p.x-a.x)+y*(p.y-a.y);
 let lo=Infinity,hi=-Infinity;
 for(let i=0;i<bank.length;i++){
  const p=bank[i],q=bank[(i+1)%bank.length],d=dist(p),e=dist(q);
  if(Math.min(d,e)>pad||Math.max(d,e)<-pad)continue;
  const u=station(p),v=station(q);
  const clip=s=>u+(v-u)*Math.min(1,Math.max(0,(s-d)/(e-d)));
  const left=d===e?u:clip(-pad),right=d===e?v:clip(pad);
  if(Math.max(left,right)<0||Math.min(left,right)>len)continue;
  lo=Math.min(lo,left,right);hi=Math.max(hi,left,right);
 }
 return lo<=hi?[lo-pad,hi+pad]:null;
}

export const nwLivingDefaults=()=>({...nwWindingDefaults(),valleyInset:90});
export const nwWindingDefaults=()=>({...nwWildDefaults(),spanX:460,spanY:840,winding:80,sources:2,lakeSize:75});

// Compute a downhill path in the sampled terrain. Sweep upstream rays
// through real contour edges, stopping at the first exit. Probe the widest
// shelves first, preferring a higher source and a short, clear approach.
function nwCatchment(q,axis,along,rows,point,area,water,top,bottom,side){
 const terrain=rows.slice(),roots=terrain.filter(e=>e.parent===null);
 const unit=Math.max(1,Math.max(q.spanX,q.spanY)/1100);
 let seed=(q.waterSeed^0x817f7c45)>>>0;
 const draw=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const phase=draw()*Math.PI*2;
 const rim=b=>b.geometry.polygons[0].outer;
 const gate=top+12;
 function spring(sign){
  const options=[];
  for(let i=0;i<24;i++){
   const a=.09+i*.059,dx=sign*Math.sin(a),dy=Math.cos(a),hits=[];
   for(const [id,b] of terrain.entries()){
    const r=rim(b);
    for(let j=0;j<r.length;j++){
     const p=r[j],t=r[(j+1)%r.length],x=p[axis],y=p[along]-gate;
     const u=t[axis]-x,v=t[along]-p[along],den=dx*v-dy*u;
     if(!den)continue;
     const k=(x*dy-y*dx)/den,d=(x*v-y*u)/den;
     if(k>=0&&k<1&&d>0)hits.push({d,id});
    }
   }
   hits.sort((a,b)=>a.d-b.d);
   for(let j=0;j<hits.length-1;j++){
    const {id,d}=hits[j],width=hits[j+1].d-d;
    if(terrain[id].parent!==(j?hits[j-1].id:null))break;
    if(width<9)continue;
    const length=d+Math.min(60*unit,width*.48);
    options.push({dx,dy,length,depth:j+1,score:(j+1)*110+Math.min(65,width)-length/unit*.14+draw()*23});
   }
  }
  options.sort((a,b)=>b.score-a.score);
  // A densely folded ridge can fill the shortlist with one inaccessible
  // summit. Keep the best descent from each lower shelf in contention.
  const shortlist=options.slice(0,32);
  if(q.valleyInset!==undefined&&options.length>32){
   const reserve=Array.from({length:q.levels},(_,i)=>options.find(o=>o.depth===i+1)).filter(Boolean);
   shortlist.splice(32-reserve.length,reserve.length,...reserve);
  }
  for(const {dx,dy,length,depth} of shortlist){
   const at=t=>point(dx*t,gate+dy*t);
   const source=at(length);
   for(const bend of [1,0]){
    const path=[source];
    for(const f of [.76,.5,.24]){
     const offset=bend*sign*Math.min(14*unit,length*.07)*Math.sin(f*5.5+phase)*Math.sin(Math.PI*f);
     path.push(point(dx*length*f+dy*offset,gate+dy*length*f-dx*offset));
    }
    path.push(point(0,gate));
    try{
     const river=nwConstructRiverBanks(path,Math.min(7,q.width*.47));
     const crossed=terrain.filter(b=>nwRiverLip(river.polygons,rim(b),nwCreateStructureMeter()));
     if(crossed.length!==depth||crossed.some((b,i)=>b.parent!==(i?terrain.indexOf(crossed[i-1]):null)||
      nwGeometryPointLocation(source,b.geometry.polygons,nwCreateStructureMeter())!=='inside'))continue;
     return {river,source,score:depth*100-length/unit*.1};
    }catch(e){if(!nwDiagnosticCodeIs(e,'GEOMETRIC_CONFLICT'))throw e;}
   }
  }
  return null;
 }
 const feeders=[spring(-1),spring(1)].filter(Boolean).sort((a,b)=>b.score-a.score);
 if(feeders.length<q.sources)throw Error('No safe mountain descent for every source. Reduce sources or change the land seed.');

 // A local pressure gradient from the two foothills steers bends away
 // from nearby ridges. The travel axis strictly decreases to the outlet.
 const banks=roots.flatMap(rim);
 function bias(v){
  let left=Infinity,right=Infinity;
  for(const p of banks){
   const d=Math.hypot(p[axis],(p[along]-v)*1.6);
   if(p[axis]<0)left=Math.min(left,d);else right=Math.min(right,d);
  }
  return Math.tanh((right-left)/(side*.7));
 }
 const mouth=bottom-120;
 const outlet=point(36*bias(bottom)+18*Math.cos(phase),mouth);
 const path=[point(0,gate+12),point(0,top)];
 const steps=Math.min(52,Math.max(6,Math.floor((top-bottom)/34)));
 for(let i=1;i<steps;i++){
  const t=i/steps,v=top+(bottom-top)*t;
  const slope=bias(v);
  const bend=.67*Math.sin(i*.89+phase+slope*1.4)+.13*Math.sin(i*1.42-phase)+.20*slope;
  path.push(point(q.winding*.20*bend*Math.min(1,i*.5,(steps-i)*.5),v));
 }
 path.push(point(0,bottom),point(outlet[axis]*.46+Math.sin(phase)*12,bottom-56),outlet);
 water('Valley river','river',nwConstructRiverBanks(path,q.width));
 for(let i=0;i<q.sources;i++)water('Mountain fork '+(i+1),'river',feeders[i].river);
 // A tarn can occupy only the source shelf. Limit its radius by the
 // nearest rim in any direction, including neighbouring child bands.
 for(const [i,{source}] of feeders.slice(0,q.sources).entries()){
  let radius=24;
  for(const b of terrain){
   const r=rim(b);
   for(const [j,a] of r.entries()){
    const p=r[(j+1)%r.length],x=p.x-a.x,y=p.y-a.y;
    const t=Math.max(0,Math.min(1,((source.x-a.x)*x+(source.y-a.y)*y)/(x*x+y*y)));
    radius=Math.min(radius,Math.hypot(source.x-a.x-t*x,source.y-a.y-t*y)-1);
   }
  }
  if(radius<6)continue;
  const shore=Array.from({length:16},(_,j)=>{
   const a=j*Math.PI/8,r=radius*(.82+.10*Math.sin(3*a+phase)+.06*Math.cos(5*a-i));
   return {x:source.x+r*Math.cos(a),y:source.y+.8*r*Math.sin(a)};
  });
  water('Spring tarn '+(i+1),'lake',area(shore));
 }
 if(q.form==='coast'){
  const coast=Array.from({length:43},(_,i)=>{
   const u=(side+210)*(i/21-1);
   return point(u,bottom-85+17*Math.cos(u/46+phase)+9*Math.sin(u/19-phase)+6*draw());
  });
  coast.push(point(side+210,bottom-290),point(-side-210,bottom-290));
  water('Tidal reach','ocean',area(axis==='x'?coast.reverse():coast));
 }else{
  // Fit a lobed shoreline to the low ground. Contract only the lake
  // when a lobe would overlap a cliff, keeping its outlet submerged.
  const ring=Array.from({length:36},(_,i)=>{
   const a=(axis==='x'?1:-1)*i*Math.PI/18;
   const r=(.84+.12*Math.cos(3*a+phase)+.11*Math.sin(5*a-phase)+.05*draw());
   return {u:Math.cos(a)*r*(44+q.lakeSize*.91),v:Math.sin(a)*r*(39+q.lakeSize*.55)};
  });
  for(const scale of [1,.84,.67,.5,.34,.20,.1]){
   const lake=area(ring.map(p=>point(outlet[axis]+p.u*scale,mouth+p.v*scale)));
   if(roots.some(b=>nwGeometryPolygonsContact(lake.polygons,b.geometry.polygons,nwCreateStructureMeter())))continue;
   water('Bendwater Lake','lake',lake);return;
  }
  throw Error('No dry basin for the outlet. Try another land seed.');
 }
}

// RGEO-06B. Walk a shared field in world coordinates. Each tip can bend,
// branch or die. An isolated dome is simply a walk of length zero.
export const nwWildDefaults=()=>({...nwRiverDefaults(),spanX:410,spanY:790,waterSeed:73,
 density:62,branching:60,breadth:60,ruggedness:55});

function nwWildField(q,axis,attempt){
 const vx=q.spanX/2,vy=q.spanY/2,unit=Math.max(1,Math.max(vx,vy)/550);
 const pitch=14*unit,nx=Math.ceil(vx/pitch)+38,ny=Math.ceil(vy/pitch)+38;
 const w=2*nx+1,h=2*ny+1;
 let state=(q.seed^(q.guide?.variant??0)^Math.imul(attempt,0x517cc1b7)^0x534141d9^({valley:1,coast:2,alpine:3}[q.form]*0x361f))>>>0;
 const draw=()=>{
  state=(state+0x9e3779b9)>>>0;
  let z=Math.imul(state^(state>>>16),0x21f0aaad);
  z=Math.imul(z^(z>>>15),0x735a2d97);
  return ((z^(z>>>15))>>>0)/4294967296;
 };
 const peaks=[],rough=q.ruggedness/100*(q.valleyInset!==undefined&&attempt>=4?.45:1);
 const origins=3+Math.floor(q.density*.105+draw()*3);
 for(let i=0;i<origins;i++){
  let x,y;
  for(let j=0;j<32;j++){
   x=(draw()*2-1)*(vx/unit+265);y=(draw()*2-1)*(vy/unit+265);
   const gap=Math.hypot(Math.max(0,Math.abs(x)-vx/unit),Math.max(0,Math.abs(y)-vy/unit));
   if(gap>55&&gap<290&&Math.abs(axis==='x'?x:y)>55&&peaks.every(p=>Math.hypot(p.x-x,p.y-y)>125))break;
  }
  function walk(x,y,a,count,fork){
   let size=76+draw()*72;
   for(let j=0;j<count;j++){
    if(Math.abs(x)>vx/unit+325||Math.abs(y)>vy/unit+325)break;
    peaks.push({x,y,size,tall:!i&&!j?1:.44+.56*draw()});
    if(!fork&&j>0&&j<count-1&&draw()<q.branching/175)
     walk(x,y,a+(draw()<.5?-1:1)*(1+draw()*.7),2+Math.floor(draw()*3),true);
    a+=(draw()-.5)*(1+rough);
    const d=65+draw()*70;
    x+=Math.cos(a)*d;y+=Math.sin(a)*d;size=size*.7+24+draw()*30;
   }
  }
  walk(x,y,draw()*2*Math.PI,draw()<.24?1:3+Math.floor(draw()*5),false);
 }
 const drainage=q.winding!==undefined;
 if(drainage)for(const sign of [-1,1]){
  const u=sign*(64+draw()*132),v=(axis==='x'?vy:vx)/unit+116+draw()*96;
  peaks.push({x:axis==='x'?u:v,y:axis==='x'?v:u,size:116+draw()*54,tall:1});
 }
 const phase=draw()*6.28,field=new Float64Array(w*h);
 // Independent stretches of foothill along each bank. Width and height
 // vary separately, leaving broad benches where the ridge recedes.
 const enclosure=(q.valleyInset??0)/100;
 const spurs=[];
 if(q.valleyInset!==undefined)for(const sign of [-1,1]){
  const side=(axis==='x'?vx:vy)/unit,end=(axis==='x'?vy:vx)/unit;
  // Hooks flanking the river entrance and exit reach into the valley.
  for(const pole of [-1,1]){
   spurs.push({u:sign*(57+draw()*58),v:pole*(end*(1-.33*enclosure)+38+draw()*38),
    reach:70+draw()*50,length:90+draw()*40,height:1.55+draw()*.74});
  }
  for(let v=-end+draw()*80;v<end+60;v+=96+draw()*132){
   const u=sign*(side*(1-.33*enclosure)+58+draw()*64);
   spurs.push({u,v,reach:92+draw()*54,length:95+draw()*94,height:1.52+draw()*1.22});
  }
 }
 for(let j=1;j<h-1;j++)for(let i=1;i<w-1;i++){
  const x=(i-nx)*14,y=(j-ny)*14,u=axis==='x'?x:y,v=axis==='x'?y:x;
  const side=(axis==='x'?vx:vy)/unit,end=(axis==='x'?vy:vx)/unit;
  // Protect the current town, headwater, mouth and ocean. Let foothills
  // approach different parts of the clearing at different gradients.
  const fjord=phase+x/52+y/74;
  const corner=Math.min(74,side*.45,end*.45);
  const gap=Math.hypot(Math.max(0,Math.abs(u)-side+corner),Math.max(0,Math.abs(v)-end+corner))-corner;
  let floor=gap-17-12*Math.sin(fjord)-6*Math.sin(y/37-x/26);
  if(q.valleyInset!==undefined){
   const a=side*(1-(side>end?.24:.33)*enclosure),b=end*(1-.33*enclosure);
   const sway=phase+v/63+Math.sin(u/64);
   const bank=Math.abs(u)-a-Math.max(-2,12*Math.sin(sway)+8*Math.cos(u/48+v/37));
   const head=Math.abs(v)-b-10*Math.sin(fjord);
   floor=Math.max(bank,head)+Math.max(0,46-Math.abs(bank-head))*.28;
  }
  // Resculpt only the inner valley. The old road corridor protects
  // through traffic while new land can replace previously occupied lots.
  let shoulder=0;
  if(q.guide&&Math.abs(v)<end+80&&Math.abs(u)<side+120){
   const inset=enclosure*Math.min(125,side*.62)*(q.guide.reach??1);
   const reach=inset*(.76+.24*Math.cos(v/48+phase+Math.sign(u)*1.8));
   const depth=Math.min(floor+reach,q.guide.clear(x*unit,y*unit)/unit,Math.abs(u)-38);
   floor=Math.max(floor,depth);
   shoulder=Math.min(1,inset/50)*Math.max(0,Math.min(1,(side+120-Math.abs(u))/85,(end+80-Math.abs(v))/80));
  }
  const margin=Math.min(floor,
   // Keep the outlet open to the map edge. The contour tracer fills
   // enclosed hollows, which would otherwise bury the entire town.
   q.valleyInset!==undefined&&v< -end?Math.abs(u)-60:Infinity,
   drainage?Math.hypot(u,Math.max(0,Math.abs(v)-end-26/unit))-Math.max(24,40/unit):Math.hypot(u,Math.max(0,Math.abs(v)-end-168/unit))-Math.max(20,42/unit),
   q.valleyInset!==undefined?Math.hypot(u,v-end-10/unit)-69:drainage?Infinity:Math.hypot(u,v-(end+164/unit))-Math.max(24,145/unit+18*Math.sin(fjord)),
   Math.hypot(u,v+end+140/unit)-Math.max(24,138/unit+22*Math.cos(fjord)),
   q.form==='coast'?v+end+43/unit:Infinity,14*Math.min(i,j,w-1-i,h-1-j));
  if(margin<=0)continue;
  const px=x+rough*(18*Math.sin(y/64+phase)+8*Math.sin(x/33-y/21));
  const py=y+rough*(20*Math.sin(x/56-phase)+8*Math.cos(y/36+x/19));
  let z=0;
  for(const p of peaks){
   const d=((px-p.x)**2+(py-p.y)**2)/(p.size*p.size);
   if(d<1.8)z=Math.max(z,p.tall*(1-Math.pow(d,.58+q.breadth/100)));
  }
  let height=z*(q.levels+.8);
  for(const s of spurs){
   const du=(axis==='x'?px:py)-s.u,dv=(axis==='x'?py:px)-s.v;
   height=Math.max(height,s.height*(1-(du/s.reach)**2-(dv/s.length)**2));
  }
  // Build a substantial first bench and an irregular upper crown.
  height=Math.max(height,shoulder*(2.8+.55*Math.sin(v/60+phase)+.4*Math.cos(u/51)));
  const slope=14+6*Math.cos(phase+x/57+y/93);
  // Delay the second contour to leave a dry, usable first terrace.
  const bench=q.valleyInset===undefined?0:18+q.breadth*.32+shoulder*9;
  const cap=margin<=slope?margin/slope:Math.max(1+(margin-slope)/(slope+bench),(margin-bench)/slope);
  field[j*w+i]=Math.min(height,bench?cap:margin/slope);
 }
 return {field,w,h,pitch};
}

export function nwWildBands(q,axis,band){
 // A narrow saddle can close during vertex reduction. Validate the whole
 // tree on temporary native IDs before reserving any records. A retry
 // consumes only the land stream and shares the same validation budget.
 const meter=nwCreateStructureMeter();
 for(let attempt=0;attempt<6;attempt++){
  const rows=[],ids=new Map();
  nwWildTrace(q,axis,attempt,(name,outer,parentId)=>{
   const id='e:00000000000000000000000000000001:'+(rows.length+1);
   rows.push({id,kind:'terrainBand',origin:'generated',geometry:{kind:'area',z:0,polygons:[{outer,holes:[]}]},
    payload:{name,deltaMm:q.rise*1000,parentId}});
   return id;
  });
  if(!rows.length)continue;
  try{nwPrepareTerrainBands(rows,meter);}
  catch(error){
   if(nwDiagnosticCodeIs(error,'GEOMETRIC_CONFLICT'))continue;
   throw error;
  }
  for(const e of rows)ids.set(e.id,band(e.payload.name,e.geometry.polygons[0].outer,ids.get(e.payload.parentId)??null));
  return attempt;
 }
 throw Error('No valid ridge contours after six attempts. Change the land seed or lower ruggedness.');
}

function nwWildTrace(q,axis,attempt,band){
 const grid=nwWildField(q,axis,attempt);
 // Dense water and relief share the native review budget. On worlds
 // wider or taller than 1100 m the field uses a larger sample pitch.
 const tolerance=q.winding===undefined?1:grid.pitch>14?2.2:1.62;
 let previous=[];
 for(let z=1;z<=q.levels;z++){
  const current=[];
  for(const loop of nwWildLoops(grid,z)){
   const ring=nwWildSimplify(loop,grid.pitch*tolerance);
   const parent=previous.find(p=>nwGeometryPointLocation(ring[0],p.shape,nwCreateStructureMeter())==='inside');
   if(z>1&&!parent)continue;
   const id=band('Wild range '+z+' · '+(current.length+1),ring,parent?.id??null);
   current.push({shape:[{outer:ring,holes:[]}],id});
  }
  previous=current;
 }
}

// Trace the terminal ridge crests downhill. The two outlets lie in reserved
// strips beyond the development rectangle, upstream and downstream of town.
function nwDrainRange(q,seed,stations,locate,axis,point,top,bottom,side,direction,rows,base,water){
 let state=(seed^q.waterSeed)>>>0;
 const random=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
 const rims=rows.slice(base);
 const meter=nwCreateStructureMeter();
 for(let branch=0;branch<q.streams;branch++){
  const upper=branch===0;
  const samples=upper?stations.slice(-5):stations.slice(0,5).reverse();
  const source=samples[0],depth=Math.floor(source.h);
  const descent=samples.map(s=>locate(s.center,s.t));
  const foot=descent.at(-1),u=foot[axis],bank=upper?top:bottom;
  // Keep the stream beyond every apron until it clears the hills.
  // Bend around the headwater shelves before joining the trunk.
  const path=[...descent];
  const end=upper?130:36,span=Math.abs(u)-end;
  const count=Math.max(1,Math.min(24,Math.floor(span/52)));
  for(let i=0;i<=count;i++){
   const t=i/count;
   const v=upper?bank+91+(random()-.5)*17:bank-36+(random()-.5)*12;
   path.push(point(side*(end+span*(1-t)),v));
  }
  if(upper)path.push(point(side*92,bank+50),point(side*48,bank+29));
  path.push(point(0,upper?bank+31:bank-34));
  const name=direction+(upper?' high brook':' low brook');
  let channel;
  // A sharp crest can need narrower banks. Only accept the complete
  // descent and never omit a requested branch on an invalid route.
  for(const scale of [1,.55,.25,.1,.04]){
   try{
    const candidate=nwConstructRiverBanks(path,Math.min(6,q.width*.33)*scale,meter);
    const crossed=rims.filter(b=>nwRiverLip(candidate.polygons,b.geometry.polygons[0].outer,meter));
    if(crossed.length!==depth||crossed.some((b,i)=>b.parent!==(i?rows.indexOf(crossed[i-1]):null)))continue;
    channel=candidate;break;
   }catch(error){
    if(error?.diagnostic?.code!=='GEOMETRIC_CONFLICT')throw error;
   }
  }
  if(!channel)throw Error(name+' cannot descend this ridge safely. Increase range width or reduce ruggedness.');
  water(name,'river',channel);
 }
}

// Closed depressions retain water on their lowest shelf. Contract its
// actual polygon toward the radial center so no lake straddles a cliff.
function nwBasinLakes(rows,fill,water,area){
 if(!fill)return;
 const parents=new Set(rows.map(row=>row.parent));
 for(const [i,b] of rows.slice().entries()){
  if(b.kind!=='terrainBand'||!b.payload.name.includes(' basin ')||parents.has(i))continue;
  const rim=b.geometry.polygons[0].outer;
  const x=rim.reduce((s,v)=>s+v.x,0)/rim.length,y=rim.reduce((s,v)=>s+v.y,0)/rim.length;
  const shape=area(rim.map(v=>({x:x+(v.x-x)*fill/100,y:y+(v.y-y)*fill/100})));
  if(nwClassifyOccupiedArea(shape.polygons,b.geometry.polygons)!=='contained')throw Error('Lake exceeds its basin floor.');
  water(b.payload.name.split(' · ')[0]+' lake','lake',shape);
 }
}

// Inspect leaf contours in the reserved dry ridge strips. Test the entire
// buffered square against the native polygon, including concave boundaries.
export function nwSummitSurvey(world){
 const bands=world.entities.filter(e=>e.kind==='terrainBand');
 const parents=new Set(bands.map(e=>e.payload.parentId));
 const channels=world.entities.filter(e=>e.kind==='waterBody'&&(e.payload.waterKind==='river'||e.payload.name.startsWith('Spring tarn ')));
 const sites=[],meter=nwCreateStructureMeter();
 for(const b of bands){
  if(parents.has(b.id)||!b.payload.name.includes(' range '))continue;
  const ring=b.geometry.polygons[0].outer;
  let area=0;
  for(const [i,p] of ring.entries()){
   const v=ring[(i+1)%ring.length];area+=p.x*v.y-v.x*p.y;
  }
  // The two monotone flanks are stored at matching stations in reverse order.
  const mid=ring.length/2;
  let pad=null;
  for(const k of [.5,.35,.65,.2,.8]){
   const i=Math.round(k*(mid-1)),a=ring[i],c=b.payload.name.startsWith('Wild range ')?ring[i+Math.floor(mid)]:ring[ring.length-1-i];
   const x=(a.x+c.x)/2,y=(a.y+c.y)/2;
   const square=[{outer:[{x:x-11,y:y-11},{x:x+11,y:y-11},{x:x+11,y:y+11},{x:x-11,y:y+11}],holes:[]}];
   if(nwClassifyOccupiedArea(square,b.geometry.polygons,meter)==='contained'&&!channels.some(e=>nwGeometryPolygonsContact(square,e.geometry.polygons,meter))){pad={x,y};break;}
  }
  sites.push({id:b.id,area:Math.abs(area)/2,pad});
 }
 return sites;
}

// Independent low relief in the apron between the valley and the ridge.
// Depressions use signed steps. Each contour stays inside its predecessor.
function nwShapeApron(q,seed,direction,locate,emit){
 let state=seed;
 const draw=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
 function bowl(start,end,hill){
  const n=22,phase=draw()*6,offset=.42+.16*draw();
  const rim=Array.from({length:n},(_,i)=>{
   const a=i*Math.PI*2/n,r=.88+.1*draw()+.02*Math.cos(3*a+phase);
   return {x:.39*r*Math.cos(a),y:.46*r*Math.sin(a)};
  });
  const levels=hill?1+Math.floor(draw()*2):Math.min(3,q.levels);
  const delta=hill?Math.max(1,Math.round(q.rise/3)):-q.rise;
  let parent=null;
  for(let i=0;i<levels;i++){
   const f=1-i*.24;
   const ring=rim.map(v=>locate(offset+v.x*f,(start+end)/2+(end-start)*v.y*f));
   parent=emit(direction+(hill?' foothill ':' basin ')+Math.round(start*100)+' · '+(i+1)*delta+' m',ring,parent,delta);
  }
 }
 function canyon(start,end){
  const phase=draw()*6,stations=Array.from({length:25},(_,i)=>{
   const t=i/24;
   return {t:start+(end-start)*t,x:.5+.15*Math.sin(10*t+phase)+.04*Math.sin(19*t),w:.24+.055*draw()};
  });
  let parent=null;
  for(let j=0;j<3;j++){
   const span=stations.slice(j,stations.length-j);
   const flank=sign=>span.map(s=>locate(s.x+sign*(s.w-.07*j),s.t));
   parent=emit(direction+' canyon · −'+(j+1)*q.rise+' m',[...flank(1),...flank(-1).reverse()],parent,-q.rise);
  }
 }
 if(q.formation==='canyon')canyon(.04,.96);
 if(q.formation==='basin'){bowl(.01,.48,false);bowl(.5,.99,false);}
 if(q.formation==='hills')for(let i=0;i<5;i++)bowl(i/5,(i+1)/5,true);
 if(q.formation==='mixed'){
  const gap=Math.floor(q.peaks/2)/q.peaks;
  bowl(.01,gap*.45,true);bowl(gap*.45,gap-.05,false);canyon(gap+.05,.97);
 }
}

// A continuous piecewise linear height field in local ridge coordinates.
// Along each station interval the crest position and elevation interpolate
// linearly. Across it the two flanks descend with different constant slopes.
// Thus the intersection of a height plane with each flank is a straight
// segment. Trace the exact contour, splitting it at submerged saddles.
export function nwRangeField(q,seed){
 let state=(seed^(q.form==='alpine'?0x7f4a7c15:q.form==='coast'?0x85ebca6b:0))>>>0;
 const random=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
 const rough=q.ruggedness/100,phase=random()*Math.PI*2;
 const highest=Math.floor(random()*q.peaks);
 const summits=Array.from({length:q.peaks},(_,i)=>i===highest?q.levels:
  i===(highest+1)%q.peaks?q.levels-1:2+Math.floor(random()*(q.levels-1)));
 const steps=q.peaks*8,stations=[];
 const shaped=!!q.formation;
 const shelf=shaped?(.055+.19*q.breadth/100)*(q.formation==='plateau'?1.2:q.formation==='terraces'?.48:1):0;
 const left=(.30+.065*random())/(q.levels+.5),right=.66/(q.levels+.5)-left;
 const slope=shaped?( (.34-shelf)/(q.levels+.5) ):0;
 const westSlope=shaped?slope:left,eastSlope=shaped?slope:right;
 const anchors=[0];
 for(let i=0;i<summits.length;i++){
  const peak=summits[i];
  anchors.push(peak+.22+.23*random());
  if(i+1===summits.length)anchors.push(0);
  else{
   const shared=Math.min(peak,summits[i+1])-1;
   anchors.push(1+Math.floor(random()*shared)+.2+.45*random());
  }
 }
 const gap=q.formation==='mixed'||q.formation==='pass';
 const saddle=Math.floor(q.peaks/2)*8;
 if(gap)anchors[saddle/4]=.25;
 for(let i=0;i<=steps;i++){
  const j=Math.floor(i/4),u=(i%4)/4;
  const t=(i+(i===0||i===steps?0:(random()-.5)*.6))/steps;
  const center=.5+(.055+.04*rough)*Math.sin(t*10+phase)+rough*(.045*Math.sin(t*24-phase)+.055*(random()-.5));
  const f=u===0?0:u+rough*(random()-.5)*.19;
  let h=anchors[j]+((anchors[j+1]??0)-anchors[j])*f;
  if(shaped){
   // Extend the upper shelf and leave a dry, low crossing between ridges.
   if(i%8===3||i%8===5)h=anchors[2*Math.floor(i/8)+1]-.10;
   if(gap&&Math.abs(i-saddle)<=1)h=.25;
  }
  // Keep tiny slivers away from the millimetre rounding threshold.
  if(h&&Math.abs(h-Math.round(h))<.08)h=Math.round(h)+(h<Math.round(h)?-.08:.08);
  stations.push({t,center:shaped?.5+(center-.5)*.68:center,h});
 }
 const mix=(a,b,f)=>a+(b-a)*f;
 function height(x,t){
  if(t<0||t>1)return 0;
  const i=stations.findIndex(s=>s.t>=t);
  if(i<=0)return 0;
  const a=stations[i-1],b=stations[i],f=(t-a.t)/(b.t-a.t);
  const d=x-mix(a.center,b.center,f);
  return Math.max(0,mix(a.h,b.h,f)-Math.max(0,Math.abs(d)-shelf)/(d<0?westSlope:eastSlope))*q.rise;
 }
 const bands=[];
 let parents=[];
 for(let level=1;level<=q.levels;level++){
  const children=[];
  let west=[],east=[],start;
  for(let i=1;i<stations.length;i++){
   const a=stations[i-1],b=stations[i];
   if((a.h>level)!==(b.h>level)){
    const f=(level-a.h)/(b.h-a.h),tip={x:mix(a.center,b.center,f),t:mix(a.t,b.t,f)};
    const rightTip={x:tip.x+shelf,t:tip.t},leftTip={x:tip.x-shelf,t:tip.t};
    if(b.h>level){start=tip.t;east.push(rightTip);if(shaped)west.push(leftTip);}
    else{
     const parent=level===1?null:parents.find(p=>p.start<start&&p.end>tip.t).index;
     children.push({start,end:tip.t,index:bands.length});
     if(shaped)west.push(leftTip);
     bands.push({level,parent,outer:[...east,rightTip,...west.reverse()]});
     west=[];east=[];
    }
   }
   if(b.h>level){
    east.push({x:b.center+shelf+eastSlope*(b.h-level),t:b.t});
    west.push({x:b.center-shelf-westSlope*(b.h-level),t:b.t});
   }
  }
  parents=children;
 }
 return {height,bands,stations};
}

// A river reserves a corridor in the street graph before any sites are
// allocated. The two banks share one network, ID space and access graph.
export function nwValleyAxis(q){
 const automatic=q.valleyInset!==undefined&&q.spanX!==q.spanY?(q.spanX<q.spanY?'x':'y'):(q.seed%2?'x':'y');
 return q.axis==='auto'?automatic:q.axis;
}

// Work only on uncommitted street coordinates. Shared junctions move once,
// before climbing routes, waterfront extensions, parcels or doors exist.
function nwFitValleyStreets(nodes,edges,axis,along,extent,margin,bodies,m,fit){
 const cliffs=bodies.filter(b=>b.cliff);
 const line=e=>[e.a,...e.interior,e.b];
 const within=p=>Math.abs(p[axis])+20<=extent(axis)&&Math.abs(p[along])+20<=extent(along);
 function clear(e){
  const ps=line(e);
  if(!ps.every(within))return false;
  return !cliffs.some(b=>!ps.every(p=>p.x<b.minX)&&!ps.every(p=>p.x>b.maxX)&&
   !ps.every(p=>p.y<b.minY)&&!ps.every(p=>p.y>b.maxY)&&nwGeometryPathHitsPolygons(ps,e.width/2,b.polygons,m));
 }
 const conflicts=edges.filter(e=>!clear(e));
 if(!conflicts.length&&!fit.rebuild)return;
 fit.changed=true;
 const all=[...new Set(edges.flatMap(line))],initial=all.map(p=>[p[axis],p[along]]);
 const end=Math.max(...initial.map(([u,v])=>Math.abs(v)));
 const side=Math.max(...initial.map(([u])=>Math.abs(u)));
 const span=extent(along)-20;
 // Move the offending branch first. Keep each river crossing on its
 // original banks and test the full swept width of every incident edge.
 const affected=new Set(conflicts.flatMap(line));
 function open(){
  if(!edges.every(clear))return false;
  const segments=[];
  for(const e of edges){
   const ps=line(e);
   for(let i=1;i<ps.length;i++){
    const a=ps[i-1],b=ps[i];
    for(const [c,d,r] of segments){
     if(a===c||a===d||b===c||b===d)continue;
     if(nwGeometrySegmentsNear(a,b,c,d,r+e.width/2,m))return false;
    }
    segments.push([a,b,e.width/2]);
   }
  }
  return true;
 }
 if(!fit.rebuild){
  const room=side-margin;
  for(const local of [true,false]){
   for(let inset=Math.max(0,side-extent(axis)+20);inset<room;inset+=Math.max(1,margin/2)){
    const scale=1-inset/room;
    for(const [i,p] of all.entries()){
     const [u,v]=initial[i];
     if(local&&!affected.has(p))continue;
     p[axis]=Math.sign(u)*(margin+(Math.abs(u)-margin)*scale);
     p[along]=v*Math.min(span/Math.max(end,1),local?1:1/scale)||0;
    }
    if(open())return;
   }
  }
 }
 // Rebuild around a crossing with long, two-sided frontage. Derive
 // length from the requested homes and the town fitter's 13 m spacing.
 const width=Math.max(...edges.map(e=>e.width));
 const offset=margin+24+width/2;
 const length=Math.min(span,Math.ceil((fit.homes+fit.places)/4)*13+48);
 for(const v of [0,...new Set(initial.map(a=>a[1]))]){
  if(Math.abs(v)+length>span)continue;
  const junctions=[],links=[];
  for(const sign of [-1,1]){
   const branch=[0,-1,1].map(k=>({key:'j:bank:'+sign+':'+k,[axis]:sign*offset,[along]:v+k*length||0,z:0}));
   junctions.push(...branch);
   for(const b of branch.slice(1))links.push({a:branch[0],b,width,interior:[]});
  }
  links.push({a:junctions[0],b:junctions[3],width,interior:[]});
  if(!links.every(clear))continue;
  nodes.splice(0,nodes.length,...junctions);
  edges.splice(0,edges.length,...links.map(e=>({...e,key:'r:'+e.a.key+':'+e.b.key})));
  fit.rebuilt=true;
  return;
 }
 throw new NwDiagnosticError('CANDIDATE_UNAVAILABLE','No clear bank frontage fits the fixed valley.');
}

export function nwRiverTownPlan(q,guide=null,fit=null){
 const fixed=Object.hasOwn(q,'spanX');
 const axisForLand=nwValleyAxis(q);
 let axis=axisForLand,along=axis==='x'?'y':'x',center=0;
 const extent=k=>(k==='x'?q.spanX:q.spanY)/2;
 const inside=p=>Math.abs(p.x)<=extent('x')&&Math.abs(p.y)<=extent('y');
 const failSize=()=>{throw new NwDiagnosticError('CANDIDATE_UNAVAILABLE','Town exceeds the fixed valley. Increase the valley width or height, or request fewer buildings. Geography was preserved.');};
 let routed=[],crossings=0;
 function checkBounds(){if(fixed&&!routed.every(inside))failSize();}
 const half=q.width/2,drift=(q.winding??0)*.20,margin=half+(q.winding===undefined?24:Math.max(22,drift+8));
 function route({nodes,edges},boundary,m){
  const points=[...nodes,...edges.flatMap(e=>e.interior)];
  if(q.valleyInset!==undefined){
   const vs=points.map(p=>p[along]),mid=(Math.min(...vs)+Math.max(...vs))/2;
   for(const p of new Set([...points,...(boundary??[])])){
    m.spend();p[along]=(p[along]-mid)||0;
   }
  }
  const candidates=[];
  for(const k of ['x','y']){
   if(fixed&&k!==axis)continue;
   const xs=points.map(v=>v[k]).sort((a,b)=>{m.spend();return a-b;});
   const lo=xs[0],hi=xs.at(-1),span=hi-lo;
   if(span<1)continue;
   const ideal=q.valleyInset!==undefined?(lo+hi)/2:lo+span*(.38+((Math.imul(q.seed,2654435761)>>>0)%25)/100);
   for(let i=1;i<xs.length;i++){
    m.spend();
    const gap=xs[i]-xs[i-1],c=xs[i]-gap/2;
    if(!gap)continue;
    candidates.push({k,c,score:Math.min(gap,2*margin)-Math.abs(c-ideal)*(q.valleyInset!==undefined?2:.65)+(q.axis===k?100000:0)});
   }
  }
  if(!candidates.length)throw Error('No street crosses the fixed river. Try another river direction.');
  const best=candidates.reduce((a,b)=>a.score>=b.score?a:b);
  if(!fixed){axis=best.k;along=axis==='x'?'y':'x';center=best.c;}
  // A monotone stretch opens both banks while preserving the graph.
  const space=Math.min(...points.map(v=>Math.abs(v[axis]-best.c)));
  const shift=Math.max(0,margin-space);
  routed=[...new Set([...points,...(boundary??[])])];
  for(const v of routed){
   m.spend();v[axis]=(v[axis]+(v[axis]<best.c?-shift:shift)-(fixed?best.c:0))||0;
  }
  if(fit&&!boundary){
   nwFitValleyStreets(nodes,edges,axis,along,extent,margin,bodies,m,fit);
   routed=[...nodes,...edges.flatMap(e=>e.interior)];
  }
  checkBounds();
  if(q.riverKingdom&&!district){
   district=nwRiverDistrict(q,reserved,edges,axis,along);
   reserved.push(...district);
   for(const e of district){
    const {polygons}=e.geometry,ring=polygons[0].outer,x=ring.map(p=>p.x),y=ring.map(p=>p.y);
    bodies.push({ring,polygons,minX:Math.min(...x)-buffer,maxX:Math.max(...x)+buffer,minY:Math.min(...y)-buffer,maxY:Math.max(...y)+buffer});
   }
   if(district.length)survey=nwRoyalSurvey(q,reserved);
  }
  if(fixed)crossings=edges.filter(e=>{
   const line=[e.a,...e.interior,e.b];
   return line.some((p,i)=>i&&p[axis]*line[i-1][axis]<0);
  }).length;
 }
 function geography([l,r],[bottom,top]){
  const rows=[],mm=x=>Math.round(x*1000)/1000||0;
  const point=(u,v)=>({[axis]:mm(u),[along]:mm(v)});
  const area=outer=>({kind:'area',z:0,polygons:[{outer,holes:[]}]});
  function add(kind,geometry,payload,parent=null){
   return rows.push({kind,geometry,payload,parent})-1;
  }
  const band=(name,outer,parent)=>add('terrainBand',area(outer),{name,deltaMm:q.rise*1000},parent);
  const water=(name,waterKind,geometry)=>add('waterBody',geometry,{name,waterKind});
  if(q.winding!==undefined){
   nwWildBands(guide?{...q,guide}:q,axis,band);
   nwCatchment(q,axis,along,rows,point,area,water,top,bottom,r);
   if(q.inhabitedValley)nwShelfLakes(rows,q,area,water);
   return rows;
  }
  let state=q.seed;
  const draw=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
  // Keep water draws independent of ridge construction in fixed worlds.
  let ridgeState=(q.seed^0x9e3779b9)>>>0;
  const ridgeSeed=()=>fixed?(ridgeState=(Math.imul(ridgeState,1664525)+1013904223)>>>0):Math.floor(draw()*4294967296);
  const spring=top+164;
  const rim=Array.from({length:28},(_,i)=>{
   const t=(axis==='x'?1:-1)*2*Math.PI*(i+.5)/28,a=.88+.12*draw();
   return [a*Math.cos(t),a*Math.sin(t)];
  });
  const oval=(v,x,y)=>rim.map(([u,w])=>point(center+u*x,v+w*y));
  let parent=null;
  for(let j=0;j<q.levels;j++){
   const f=1-j*.55/(q.levels-1);
   parent=band('Spring terrace '+(j+1),oval(spring,111*f,112*f),parent);
  }
  water('Headwater lake','lake',area(oval(spring,33,29)));
  // The stream flows down the terraces, through the reserved corridor
  // and out to the low lake or coast. The banks never approach a lot.
  const path=[point(center,spring),point(center,top+35)];
  if(q.waterSeed!==undefined)state=q.waterSeed;
  const steps=Math.max(2,Math.min(16,Math.floor((top-bottom)/60)));
  for(let i=1;i<steps;i++)path.push(point(center+(draw()-.5)*8,top+35-i*(top-bottom+70)/steps));
  path.push(point(center,bottom-35),point(center,bottom-135));
  water('Town river','river',nwConstructRiverBanks(path,q.width));
  if(q.form==='coast'){
   const coast=Array.from({length:23},(_,i)=>point(l-165+(r-l+330)*i/22,bottom-78-25*draw()));
   coast.push(point(r+165,bottom-245),point(l-165,bottom-245));
   water('Outer bay','ocean',area(axis==='x'?coast.reverse():coast));
  }else water('Lower lake','lake',area(oval(bottom-140,98,87)));
  if(q.density!==undefined){nwWildBands(guide?{...q,guide}:q,axis,band);return rows;}
  for(const side of [-1,1]){
   if(q.form==='coast'&&side===1)continue;
   if(q.peaks){
    const seed=ridgeSeed(),{bands,stations}=nwRangeField(q,seed),base=rows.length;
    const direction=axis==='x'?(side===1?'East':'West'):(side===1?'North':'South');
    const edge=side===1?r+40:l-40-q.rangeWidth;
    const apron=['mixed','hills','basin','canyon'].includes(q.formation)?.34:0;
    const locate=(u,t)=>point(edge+q.rangeWidth*u,bottom-18+(top-bottom+88)*t);
    for(const [i,b] of bands.entries()){
     const ring=b.outer.map(p=>locate((side===1?apron:0)+(1-apron)*p.x,p.t));
     band(direction+' range · '+(b.level*q.rise)+' m · '+(i+1),axis==='x'?ring:ring.reverse(),b.parent===null?null:base+b.parent);
    }
    if(q.streams)nwDrainRange(q,seed,stations,(x,t)=>locate((side===1?apron:0)+(1-apron)*x,t),
     axis,point,top,bottom,side,direction,rows,base,water);
    if(apron)nwShapeApron(q,seed,direction,(x,t)=>locate((side===1?0:1-apron)+apron*x,t),
     (name,ring,parent,delta)=>add('terrainBand',area(axis==='x'?ring:ring.reverse()),{name,deltaMm:delta*1000},parent));
    continue;
   }
   const bands=nwMountainBands({...NW_MOUNTAIN_DEFAULTS,seed:ridgeSeed(),form:q.form==='alpine'?'range':'ridge',
    levels:q.levels,rise:q.rise,bearing:0,roughness:74});
   const base=rows.length,outer=bands[0].outer,ys=outer.map(p=>p.y),xs=outer.map(p=>p.x);
   const y0=Math.min(...ys),y1=Math.max(...ys),x0=Math.min(...xs),x1=Math.max(...xs);
   const width=q.form==='alpine'?180:108;
   const start=side===1?Math.max(r+40,center+130):Math.min(l-40,center-130)-width;
   for(const b of bands){
    const ring=b.outer.map(p=>point(start+width*(p.y-y0)/(y1-y0),bottom-18+(top-bottom+88)*(p.x-x0)/(x1-x0)));
    band((axis==='x'?(side===1?'East ':'West '):(side===1?'North ':'South '))+b.name,axis==='x'?ring.reverse():ring,b.parent===null?null:base+b.parent);
   }
  }
  if(q.fill)nwBasinLakes(rows,q.fill,water,area);
  return rows;
 }
 // Materialize the land before the street planner requests any space.
 const reserved=fixed?geography([-extent(axis),extent(axis)],[-extent(along),extent(along)]):null;
 // A lot has a 5.6 by 7.6 m half-envelope and an approach of 9 m.
 // Allow 12 m at banks in v25 and 15 m at banks and rims in v26. A point
 // deep within a wide body can be far from the edge and still be wet.
 const buffer=q.valleyInset===undefined?12:15;
 const bodies=q.winding===undefined?null:reserved.filter(e=>e.kind==='waterBody'||q.valleyInset!==undefined&&e.kind==='terrainBand'&&e.parent===null).map(e=>{
  const ring=e.geometry.polygons[0].outer;
  return {cliff:e.kind==='terrainBand',ring,polygons:e.geometry.polygons,x:ring.map(p=>p.x),y:ring.map(p=>p.y)};
 }).map(({cliff,ring,polygons,x,y})=>({cliff,ring,polygons,minX:Math.min(...x)-buffer,maxX:Math.max(...x)+buffer,minY:Math.min(...y)-buffer,maxY:Math.max(...y)+buffer}));
 function dry(s){
  if(fixed&&!inside(s))return false;
  if(!bodies)return Math.abs(s[axis]-center)>margin;
  for(const b of bodies){
   if(s.x<b.minX||s.x>b.maxX||s.y<b.minY||s.y>b.maxY)continue;
   const ring=b.ring;
   for(let i=0;i<ring.length;i++){
    const a=ring[i],p=ring[(i+1)%ring.length],x=p.x-a.x,y=p.y-a.y;
    const t=Math.min(1,Math.max(0,((s.x-a.x)*x+(s.y-a.y)*y)/(x*x+y*y)));
    if((s.x-a.x-t*x)**2+(s.y-a.y-t*y)**2<=buffer*buffer)return false;
   }
   if(nwGeometryPointLocation(s,b.polygons,nwCreateStructureMeter())!=='outside')return false;
  }
  return true;
 }
 function finish(project){
  const world=project.world,es=new Map(world.entities.map(e=>[e.id,e]));
  const roads=world.entities.filter(e=>e.kind==='road').map(e=>({e,ps:nwRoadCentreline(e,es)}));
  const pts=roads.flatMap(r=>r.ps);
  const range=k=>[Math.min(...pts.map(p=>p[k])),Math.max(...pts.map(p=>p[k]))];

  const rows=reserved?reserved.slice():geography(range(axis),range(along));
  if(fixed){
   const meter=nwCreateStructureMeter();
   for(const e of world.entities){
    const g=e.geometry;
    if((g.kind==='area'||g.kind==='localArea')&&nwGeometryWorldPolygons(e,meter).some(p=>!p.outer.every(inside)))failSize();
    if(g.points&&!g.points.every(inside))failSize();
   }
  }
  const banks=q.winding===undefined?null:rows.find(e=>e.payload.waterKind==='river').geometry.polygons[0].outer;
  let bridges=0;
  for(const {e,ps} of roads){
   let at=0,from=null,to;
   for(let i=1;i<ps.length;i++){
    const a=ps[i-1],b=ps[i],len=Math.hypot(b.x-a.x,b.y-a.y),d=b[axis]-a[axis];
    if((a[axis]-center)*(b[axis]-center)<0){
     const station=at+len*(center-a[axis])/d,reach=(half+drift+7+e.payload.width/2)*len/Math.abs(d);
     const wet=banks?nwWetStations(banks,a,b,len,e.payload.width):null;
     from??=wet?at+wet[0]:station-reach;to=wet?at+wet[1]:station+reach;
    }
    at+=len;
   }
   if(from===null)continue;
   rows.push({kind:'bridgeSpan',geometry:{kind:'carrierIntervals',intervals:[{carrierId:e.id,fromDistance:from,toDistance:to}]},
    payload:{name:'River crossing '+(++bridges),deckWidth:e.payload.width}});
  }
  if(!bridges)throw Error('No connected crossing. Try the other river direction.');
  if(fixed)nwPlanCapacity(world,rows.length,0,'Geography and crossings');
  const reservation=nwPlanAddresses(world.allocation,world.allocation.namespaces[0].namespace,rows.map((_,i)=>'land:'+i));
  const ids=new Map(reservation.addresses.map(a=>[a.key,a.id]));
  world.allocation=reservation.allocation;
  for(const [i,{kind,geometry,payload,parent}] of rows.entries()){
   const data=kind==='terrainBand'?{...payload,parentId:parent===null?null:ids.get('land:'+parent)}:payload;
   world.entities.push({id:ids.get('land:'+i),kind,origin:'generated',geometry,payload:data});
  }
  return bridges;
 }
 let district,survey=reserved?nwRoyalSurvey(q,reserved):null;
 return {get survey(){return survey;},get reservedEntities(){return reserved?reserved.length+crossings:0;},
  surveyCurrent(w){
   const rows=w.entities.filter(e=>e.kind==='terrainBand'||e.kind==='waterBody');
   const ids=new Map(rows.map((e,i)=>[e.id,i]));
   return nwRoyalSurvey(q,rows.map(e=>({...e,parent:ids.get(e.payload.parentId)??null}))).finish(w);
  },
  route,expand(){if(fixed)checkBounds();else center*=1.5;},dry,finish};
}


// Small glacial lakes on the two nearest suitable summits. Use only
// geography seeds, before roads, and leave the other summits dry.
function nwShelfLakes(rows,q,area,water){
 const parents=new Set(rows.map(b=>b.parent)),meter=nwCreateStructureMeter();
 const basins=[];
 for(const [i,b] of rows.entries()){
  if(b.kind!=='terrainBand'||parents.has(i))continue;
  const ring=b.geometry.polygons[0].outer;
  const x=ring.reduce((n,p)=>n+p.x,0)/ring.length,y=ring.reduce((n,p)=>n+p.y,0)/ring.length;
  basins.push({i,b,x,y,d:Math.hypot(x,y)});
 }
 const used=[];
 for(const {i,b,x,y} of basins.sort((a,b)=>a.d-b.d)){
  if(used.some(p=>Math.hypot(p.x-x,p.y-y)<140))continue;
  const phi=((q.seed*13+q.waterSeed*7+i*37)%360)*Math.PI/180;
  const radius=8+q.lakeSize*.085;
  for(const factor of [1,.72]){
   const r=radius*factor;
   const lake=area(Array.from({length:22},(_,j)=>{
    const a=j*Math.PI/11,k=r*(.92+.11*Math.cos(3*a+phi)+.06*Math.sin(5*a-phi));
    return {x:x+r*.64*Math.cos(phi)+k*Math.cos(a),y:y+r*.64*Math.sin(phi)+k*Math.sin(a)*.79};
   }));
   if(nwClassifyOccupiedArea(lake.polygons,b.geometry.polygons,meter)!=='contained')continue;
   if(rows.some(e=>e.kind==='waterBody'&&nwGeometryPolygonsContact(e.geometry.polygons,lake.polygons,meter)))continue;
   used.push({x,y});water('Highland lake '+used.length,'lake',lake);break;
  }
  if(used.length===2)break;
 }
}

// G27. Everything below works on disposable generation drafts. No API for
// opening or changing an existing map enters the reconstruction search.
function nwRidgeSegments(points,closed=false){
 const segments=[];
 for(let i=closed?0:1;i<points.length;i++){
  const a=points[i?i-1:points.length-1],b=points[i],dx=b.x-a.x,dy=b.y-a.y;
  segments.push({x:a.x,y:a.y,dx,dy,len:dx*dx+dy*dy||1});
 }
 return segments;
}
function nwRidgeDistance(x,y,segments){
 let d=Infinity;
 for(const a of segments){
  const u=x-a.x,v=y-a.y,t=Math.max(0,Math.min(1,(u*a.dx+v*a.dy)/a.len));
  d=Math.min(d,(u-t*a.dx)**2+(v-t*a.dy)**2);
 }
 return Math.sqrt(d);
}
function nwRidgeSurvey(w){
 const land=[],water=[],river=[],doors=[],roads=[],parcels=[];
 const es=new Map(w.entities.map(e=>[e.id,e]));
 for(const e of w.entities){
  if(e.kind==='building'&&e.payload.functionalClass==='access-required')doors.push(e.geometry.transform);
  if(e.kind==='road'||e.kind==='accessPath'){
   const points=e.kind==='road'?nwRoadCentreline(e,es):e.geometry.points;
   roads.push({points,id:e.id,width:e.payload.width,segments:nwRidgeSegments(points)});
  }
  if(['terrainBand','waterBody','parcel'].includes(e.kind)){
   const segments=nwRidgeSegments(e.geometry.polygons[0].outer,true);
   if(e.kind==='terrainBand')land.push(...segments);
   if(e.kind==='waterBody'){
    water.push(...segments);
    if(e.payload.waterKind==='river')river.push(...segments);
   }
   if(e.kind==='parcel')parcels.push(...segments);
  }
 }
 return {land,water,river,doors,roads,parcels};
}

function nwRidgeScore(s,a){
 // Prim's longest link is the threshold at which all groups meet.
 const near=s.doors.map(()=>Infinity);near[0]=0;
 let gap=0,groups=1,both=0,bank=0,rim=0,bends=0;
 for(const {x,y} of s.doors){
  const edge=nwRidgeDistance(x,y,s.land)<=35;
  if(edge)rim++;
  if(edge&&nwRidgeDistance(x,y,s.water)<=35)both++;
  if(nwRidgeDistance(x,y,s.river)<=35)bank++;
  let best=-1;
  for(let i=0;i<near.length;i++)if(near[i]>=0&&(best<0||near[i]<near[best]))best=i;
  gap=Math.max(gap,near[best]);if(near[best]>60)groups++;
  near[best]=-1;
  const b=s.doors[best];
  for(let i=0;i<near.length;i++)if(near[i]>0){
   const p=s.doors[i];near[i]=Math.min(near[i],Math.hypot(p.x-b.x,p.y-b.y));
  }
 }
 for(const d of a.districts){
  const line=s.roads.find(r=>r.id===d.road).points,chord=nwRidgeSegments([line[0],line.at(-1)]);
  if(line.some(p=>nwRidgeDistance(p.x,p.y,chord)>=2))bends++;
 }
 gap=Math.round(gap*10)/10;
 return {gap,groups,both,bank,rim,bends,score:both*12+rim*2+bank*3+bends*2-groups*9-Math.round(gap*.65)};
}

export function nwRebuildTown(p,build,world){
 const base=build(null),a=base.settlers;
 const log=a.reconstruction={choice:'Original terrain',attempted:false};
 if(p.hearts||p.advanced?.outline?.length||Object.keys(p.locks).length||!p.landscape.valleyInset||
  p.settings.target>192||p.pack||Object.keys(p.stamps).length){log.choice='Fixed layout';return base;}
 const s=nwRidgeSurvey(world(base)),initial=nwRidgeScore(s,a);
 const exclude=new Set(a.districts.flatMap(d=>[d.road,...d.descent]));
 const publicIds=new Set(world(base).entities.filter(e=>e.kind==='road'&&e.payload.class==='ordinary'&&!exclude.has(e.id)).map(e=>e.id));
 const streets=s.roads.filter(e=>publicIds.has(e.id)).flatMap(e=>e.segments);
 log.initial=initial;log.attempted=true;
 let next;
 try{
  next=build({clear:(x,y)=>nwRidgeDistance(x,y,streets)-6});
 }catch(error){
  // Admission failures invalidate only this speculative world.
  if(error instanceof TypeError||error instanceof ReferenceError||error instanceof SyntaxError)throw error;
  log.rejected=String(error.message).slice(0,180);return base;
 }
 const b=next.settlers,r=nwRidgeScore(nwRidgeSurvey(world(next)),b);
 log.alternative=r;
 if(p.landscape.consolidate){
  for(const v of [initial,r])v.score-=Math.round(v.gap*2.6)+v.groups*(p.landscape.confluence?130:37);
 }
 if(b.routes.homes<b.placed.terrace+b.placed.summit||
  Object.keys(a.placed).some(k=>b.placed[k]<a.placed[k])||b.total<a.total||
  b.civic.places.length<a.civic.places.length||r.gap>initial.gap+20||r.groups>initial.groups+1||r.score<=initial.score)return base;
 log.choice='Rebuilt slopes';b.reconstruction=log;
 return next;
}

// Search along occupied contour lines for room for elongated glacial
// basins. Require a dry collar around the entire footprint and a single
// support level. Final native admission still checks the complete draft.
export function nwFitShore(w,q){
 const s=nwRidgeSurvey(w),chosen=[],options=[];
 const paths=s.roads.flatMap(r=>r.segments);
 const land=w.entities.filter(e=>e.kind==='terrainBand');
 const meter=nwCreateStructureMeter(),phase=((q.waterSeed^q.seed)>>>0)%360*Math.PI/180;
 const scale=.7+q.lakeSize*.004;
 for(const d of s.doors){
  if(nwRidgeDistance(d.x,d.y,s.land)>35||nwRidgeDistance(d.x,d.y,s.water)<30)continue;
  for(let j=0;j<10;j++){
   const angle=phase+j*Math.PI/5,x=d.x+36*Math.cos(angle),y=d.y+36*Math.sin(angle);
   if(nwRidgeDistance(x,y,s.land)<13||nwRidgeDistance(x,y,s.water)<42||
    nwRidgeDistance(x,y,paths)<16||nwRidgeDistance(x,y,s.parcels)<12)continue;
   if(!land.some(e=>nwGeometryPointLocation({x,y},e.geometry.polygons,meter)==='inside'))continue;
   const close=s.doors.filter(p=>Math.hypot(p.x-x,p.y-y)<54&&nwRidgeDistance(p.x,p.y,s.water)>35);
   if(close.length>=3)options.push({x,y,angle,close});
  }
 }
 const parcels=w.entities.filter(e=>e.kind==='parcel'||e.kind==='waterBody');
 for(const {x,y,angle,close} of options.sort((a,b)=>b.close.length-a.close.length).slice(0,80)){
  if(chosen.some(c=>Math.hypot(c.x-x,c.y-y)<145))continue;
  for(const turn of [0,.48,-.48]){
   const a=angle+turn;
   const outer=Array.from({length:22},(_,i)=>{
    const t=i*Math.PI/11,r=scale*(1+.14*Math.sin(3*t+phase)+.08*Math.cos(5*t+angle));
    const u=r*11*Math.cos(t),v=r*23*Math.sin(t);
    return {x:x+u*Math.cos(a)-v*Math.sin(a),y:y+u*Math.sin(a)+v*Math.cos(a)};
   });
   if(outer.some(p=>nwRidgeDistance(p.x,p.y,s.land)<3||nwRidgeDistance(p.x,p.y,s.parcels)<4||nwRidgeDistance(p.x,p.y,paths)<9))continue;
   const polygons=[{outer,holes:[]}],edges=nwRidgeSegments(outer,true);
   if(close.filter(d=>nwRidgeDistance(d.x,d.y,edges)<=35).length<3)continue;
   if(land.some(e=>!['contained','disjoint'].includes(nwClassifyOccupiedArea(polygons,e.geometry.polygons,meter))))continue;
   if(parcels.some(e=>nwGeometryPolygonsContact(polygons,e.geometry.polygons,meter)))continue;
   const plan=nwPlanAddresses(w.allocation,w.allocation.namespaces[0].namespace,['basin']);
   w.allocation=plan.allocation;
   w.entities.push({kind:'waterBody',origin:'generated',id:plan.addresses[0].id,geometry:{kind:'area',z:0,polygons},
    payload:{waterKind:'lake',name:'Terrace lake '+(chosen.length+1)}});
   chosen.push({x,y});break;
  }
  if(chosen.length===2)break;
 }
 return chosen.length;
}

// RGEO-09K. Shape a band at street scale. The chosen frontage and its
// attached climbs are already fixed. Each cut moves a real contour,
// keeping a collar around parcels, water, paths and the other cliffs.
export function nwArchitectShelves(w,settlers,q){
 const m=nwCreateStructureMeter(),es=new Map(w.entities.map(e=>[e.id,e]));
 const edges=[],links=[],obstacles=[],streets=[],rims=[];
 const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
 const line=e=>nwRoadCentreline(e,es);
 function mark(a,b,r,e){
  const t={a,b,r,e,x:Math.min(a.x,b.x)-r,y:Math.min(a.y,b.y)-r,X:Math.max(a.x,b.x)+r,Y:Math.max(a.y,b.y)+r};
  obstacles.push(t);
  if(e.kind==='terrainBand')rims.push(t);
 }
 function road(e){
  const ps=line(e);
  for(let i=1;i<ps.length;i++)mark(ps[i-1],ps[i],e.payload.width/2,e);
  streets.push(e);
 }
 for(const e of w.entities){
  if(e.kind==='road')road(e);
  if(e.kind==='accessPath'){
   const ps=e.geometry.points;
   for(let i=1;i<ps.length;i++)mark(ps[i-1],ps[i],e.payload.width/2,e);
  }
  if(['terrainBand','waterBody','parcel'].includes(e.kind)){
   const ps=e.geometry.polygons[0].outer;
   for(let i=0;i<ps.length;i++)mark(ps[i],ps[(i+1)%ps.length],0,e);
  }
 }
 const nearby=(ps,r)=>{
  const x=ps.map(p=>p.x),y=ps.map(p=>p.y);
  const l=Math.min(...x)-r,h=Math.max(...x)+r,b=Math.min(...y)-r,t=Math.max(...y)+r;
  return obstacles.filter(o=>o.X>=l&&o.x<=h&&o.Y>=b&&o.y<=t);
 };
 const used=new Set();
 const districts=settlers.districts.filter(d=>d.connected).sort((a,b)=>b.homes-a.homes);
 for(const d of districts){
  const ps=line(es.get(d.road)),f=ps[0],z=ps.at(-1),length=dist(f,z);
  const ux=(z.x-f.x)/length,uy=(z.y-f.y)/length;
  const band=es.get(d.support),ring=band.geometry.polygons[0].outer;
  if(used.has(band)||ring.length>112||edges.length>=6)continue;
  const choices=[];
  for(const rim of rims){
   if(rim.e!==band)continue;
   const {a,b}=rim,len=dist(a,b);
   if(len<15)continue;
   const x=(b.x-a.x)/len,y=(b.y-a.y)/len;
   const align=Math.abs(x*ux+y*uy);
   if(align<.57)continue;
   const project=p=>(p.x-a.x)*x+(p.y-a.y)*y;
   const depth=p=>(p.y-a.y)*x-(p.x-a.x)*y;
   const mid=project(d.center),gap=depth(d.center);
   if(mid<1||mid>len-1||gap<6||gap>63)continue;
   choices.push({rim,x,y,len,mid,gap,depth,project,score:align*22+Math.min(len,40)*.25-Math.abs(gap-23)});
  }
  for(const c of choices.sort((a,b)=>b.score-a.score)){
   const {rim,x,y,len,mid,gap,depth,project}=c,{a,b}=rim;
   const span=Math.min(length*.47,len*.31);
   const center=Math.min(len-span-2,Math.max(span+2,mid));
   const posts=[center-span,center,center+span];
   const street=ps.slice().sort((p,r)=>project(p)-project(r));
   function height(t){
    for(let i=1;i<street.length;i++){
     const u=project(street[i-1]),v=project(street[i]);
     if(t<=v&&v>u)return depth(street[i-1])+(depth(street[i])-depth(street[i-1]))*Math.max(0,(t-u)/(v-u));
    }
    return depth(street.at(-1));
   }
   let cut=null;
   for(const factor of [1,.63,.36]){
    const face=posts.map((t,i)=>{
     const adjust=gap>=15?Math.min(24,Math.max(2,height(t)-13)):Math.max(-10,Math.min(-2,height(t)-16));
     const offset=factor*adjust*(i===1?1:.76);
     return {x:a.x+x*t-y*offset,y:a.y+y*t+x*offset};
    });
    if(dist(face[1],{x:a.x+x*center,y:a.y+y*center})<1.8)continue;
    const chain=[a,...face,b];
    // A filled swept strip also excludes an obstacle entirely inside it.
    const strip=[{outer:gap>=15?chain.slice().reverse():chain,holes:[]}];
    if(nearby(chain,3).some(o=>{
     if(o===rim)return false;
     if(o.e===band&&(o.a===b||o.b===a))return false;
     return nwGeometryPathHitsPolygons([o.a,o.b],o.r+1.6,strip,m);
    }))continue;
    cut=face;break;
   }
   if(!cut)continue;
   ring.splice(ring.indexOf(a)+1,0,...cut);
   obstacles.splice(obstacles.indexOf(rim),1);rims.splice(rims.indexOf(rim),1);
   const shape=[a,...cut,b];
   for(let i=1;i<shape.length;i++)mark(shape[i-1],shape[i],0,band);
   edges.push({road:d.road,band:d.support,from:[a,b],face:cut,homes:d.homes});
   used.add(band);break;
  }
 }
 // Connect occupied levels directly when an unused approach shortens
 // the actual walk. The original junctions and descents remain intact.
 const ends=e=>[e.payload.startId,e.payload.endId];
 const point=id=>es.get(id).geometry.position;
 // Include nearby upper junctions along the ordinary approach to each
 // street. Stop at ramps, so each landing has the street's real support.
 function landings(d){
  const ids=new Set(ends(es.get(d.road)));
  for(const id of ids){
   if(ids.size>=7)break;
   for(const e of streets){
    if(e.payload.class!=='ordinary')continue;
    const [a,b]=ends(e);
    if(a!==id&&b!==id)continue;
    const other=a===id?b:a;
    if(dist(d.center,point(other))<80)ids.add(other);
   }
  }
  return [...ids];
 }
 const locations=new Map(districts.map(d=>[d,landings(d)]));
 const pairs=[];
 for(const top of districts)for(const low of districts){
  if(es.get(top.support).payload.parentId!==low.support)continue;
  for(const u of locations.get(top))for(const v of locations.get(low)){
   const a=point(u),b=point(v),len=dist(a,b),rise=top.height-low.height;
   if(len>155||len<12||rise<=0)continue;
   pairs.push({top,low,u,v,a,b,len,rise});
  }
 }
 const network=new Map(),walks=new Map();
 function addLink(e){
  const [a,b]=ends(e),ps=line(e),length=ps.slice(1).reduce((n,p,j)=>n+dist(ps[j],p),0);
  for(const [u,v] of [[a,b],[b,a]]){
   if(!network.has(u))network.set(u,[]);
   network.get(u).push({v,length});
  }
  walks.clear();
 }
 streets.forEach(addLink);
 function distance(u,v){
  if(!walks.has(u)){
   const costs=new Map([[u,0]]),queue=[u];
   for(const j of queue)for(const edge of network.get(j)??[]){
    const n=costs.get(j)+edge.length;
    if(n<(costs.get(edge.v)??Infinity)){costs.set(edge.v,n);queue.push(edge.v)}
   }
   walks.set(u,costs);
  }
  return walks.get(u).get(v)??0;
 }
 const joined=new Set();
 for(const {top,low,u,v,a,b,len,rise} of pairs.sort((p,r)=>p.len-r.len)){
  if(links.length>=3)break;
  if(joined.has(top.road)||joined.has(low.road))continue;
  const run=100*rise/q.roadGrade;
  if(run>len+36)continue;
  const old=distance(u,v);
  if(old<Math.max(run,len)*1.18)continue;
  const x=(b.x-a.x)/len,y=(b.y-a.y)/len;
  const turn=(t,k)=>({x:a.x+x*t*len-y*k,y:a.y+y*t*len+x*k,z:0});
  const options=[[]];
  for(const k of [7,-7,15,-15,25,-25,33,-33]){
   options.push([turn(.5,k)],[turn(.23,k),turn(.77,k)],[turn(.24,k),turn(.76,-k)]);
  }
  for(const interior of options){
   const ps=[a,...interior,b],length=ps.slice(1).reduce((n,p,i)=>n+dist(ps[i],p),0);
   if(length<run||length*1.18>old)continue;
   let crosses=0;
   if(nearby(ps,2).some(o=>{
    for(let i=1;i<ps.length;i++){
     const p=ps[i-1],r=ps[i];
     if(o.e.kind==='road'&&(p===a&&(o.a===a||o.b===a)||r===b&&(o.a===b||o.b===b))){
      const j=p===a?a:b,k=j===a?r:p,t=o.a===j?o.b:o.a;
      if((k.x-j.x)*(t.x-j.x)+(k.y-j.y)*(t.y-j.y)>.62*dist(j,k)*dist(j,t))return true;
      continue;
     }
     if(o.e.id===top.support&&nwSegmentRelation(p,r,o.a,o.b,m)==='cross'){
      crosses++;continue;
     }
     if(nwGeometrySegmentsNear(p,r,o.a,o.b,o.r+1.38,m))return true;
    }
    return false;
   })||crosses!==1)continue;
   const plan=nwPlanAddresses(w.allocation,w.allocation.namespaces[0].namespace,['shelf-link']);
   const e={id:plan.addresses[0].id,kind:'road',origin:'generated',geometry:{kind:'path',interior},
    payload:{startId:u,endId:v,class:'ramp',rights:'public',width:2.4}};
   w.allocation=plan.allocation;w.entities.push(e);road(e);addLink(e);
   joined.add(top.road);joined.add(low.road);
   links.push({id:e.id,from:top.road,to:low.road,old,length,grade:100*rise/length});
   break;
  }
 }
 return {edges,links};
}

// RGEO-09N. Keep the winning compact plan intact while testing a second
// street network on the same terrain. Compare occupied sites, not road count.
export function nwLivingWatershed(p,build,world,drafts,proposal=null){
 const q=p.landscape;
 // Keep the already admitted terrain until the compact layout has also
 // passed its water and reversible edit checks. Never retry a fixed proposal.
 let original;
 const base=proposal?build():nwRebuildTown(p,guide=>{
  const draft=build(guide);
  if(guide===null)original=draft;
  return draft;
 },world);
 if(proposal)base.settlers.reconstruction={choice:proposal.name,attempted:true};
 const result=nwFitWatershed(q,base,build,world,drafts);
 if(original&&original!==base&&result.exhausted){
  const retry=nwFitWatershed(q,original,build,world,drafts);
  const wet=retry.city.settlers.watersheds;
  if(wet.basins.length||wet.falls)return retry.city;
 }
 return result.city;
}

function nwFitWatershed(q,base,build,world,drafts){
 const a=base.settlers;
 let exhausted=false;
 let city=base;
 const diary={rerouted:false,basins:[],falls:0};
 function census(c){
  const w=world(c),s=nwRidgeSurvey(w),v=nwRidgeScore(s,c.settlers);
  const wet=s.doors.filter(d=>nwRidgeDistance(d.x,d.y,s.water)<=35).length;
  const frontage=c.settlers.waterfront.contours.reduce((n,r)=>n+(['lake','river'].includes(r.kind)?r.homes:0),0);
  return {...v,wet,frontage,extras:w.entities.filter(e=>e.kind==='building').length-s.doors.length};
 }
 function reject(e){
  if(e instanceof TypeError||e instanceof ReferenceError||e instanceof SyntaxError)throw e;
  return e.message.slice(0,150);
 }
 const before=diary.before=census(base);
 // Spend the extra full street search only on underserved banks. Once
 // three main buildings occupy contour streets, focus on fitting water.
 if(!q.riverKingdom&&before.frontage<3)try{
  const test=build(drafts.get(base).guide,true),b=test.settlers,after=diary.trial=census(test);
  if(after.groups<=before.groups&&after.gap<=before.gap+3&&after.wet>=before.wet&&
   after.bank>=before.bank&&after.both>=before.both&&after.extras>=before.extras&&
   (after.frontage>before.frontage||after.wet>before.wet&&after.frontage===before.frontage)&&
   Object.keys(a.placed).every(k=>b.placed[k]>=a.placed[k])&&b.routes.homes>=a.routes.homes&&
   b.civic.places.length>=a.civic.places.length&&Object.keys(b.architecture.forms).length>=Object.keys(a.architecture.forms).length){
   city=test;b.reconstruction=a.reconstruction;diary.rerouted=true;
  }
 }catch(e){diary.streetFailure=reject(e);}
 const w=structuredClone(world(city)),s=nwRidgeSurvey(w);
 const land=w.entities.filter(e=>e.kind==='terrainBand'),paths=s.roads.flatMap(r=>r.segments);
 const dry=w.entities.filter(e=>e.kind==='parcel'||e.kind==='waterBody');
 const phase=((q.waterSeed^q.seed)>>>0)%360*Math.PI/180;
 const distance=(d,lines)=>nwRidgeDistance(d.x,d.y,lines);
 const vacant=d=>distance(d,s.parcels)>3&&distance(d,paths)>9&&distance(d,s.water)>5;
 function clear(polygons){
  const m=nwCreateStructureMeter();
  return polygons[0].outer.every(vacant)&&!dry.some(e=>nwGeometryPolygonsContact(polygons,e.geometry.polygons,m))&&
   !s.roads.some(r=>nwGeometryPathHitsPolygons(r.points,r.width/2+1,polygons,m));
 }
 function add(polygons,waterKind,name){
  const plan=nwPlanAddresses(w.allocation,w.allocation.namespaces[0].namespace,['shore']);
  w.allocation=plan.allocation;
  const e={kind:'waterBody',origin:'generated',id:plan.addresses[0].id,geometry:{kind:'area',z:0,polygons},payload:{waterKind,name}};
  w.entities.push(e);dry.push(e);s.water.push(...nwRidgeSegments(polygons[0].outer,true));
 }
 // Search both shoulders of occupied roads. Bend the long axis of the
 // basin toward the street, with an asymmetric neck and a rounded head.
 const options=[],inland=s.doors.filter(d=>distance(d,s.water)>35);
 for(const r of s.roads){
  if(r.width<4)continue;
  for(const seg of r.segments){
   const n=Math.sqrt(seg.len),u=seg.dx/n,v=seg.dy/n;
   if(n<12)continue;
   for(let i=0;i<Math.ceil(n/20);i++)for(const side of [-1,1])for(const offset of [30,41]){
    const f=(i+.5)/Math.ceil(n/20),x=seg.x+seg.dx*f-v*side*offset,y=seg.y+seg.dy*f+u*side*offset;
    const close=inland.filter(d=>Math.hypot(d.x-x,d.y-y)<62);
    if(close.length<3||distance({x,y},s.land)<11||distance({x,y},s.water)<20||
     distance({x,y},paths)<16||distance({x,y},s.parcels)<10)continue;
    options.push({x,y,u,v,side,close});
   }
  }
 }
 for(const {x,y,u,v,side,close} of options.sort((a,b)=>b.close.length-a.close.length).slice(0,96)){
  if(diary.basins.some(c=>Math.hypot(c.x-x,c.y-y)<115))continue;
  for(const length of [42,27]){
   const outer=Array.from({length:24},(_,i)=>{
    const t=i*Math.PI/12,a=Math.cos(t),b=Math.sin(t),along=length*a;
    const across=side*(b*(8+q.lakeSize*.06)*(1+.27*Math.sin(3*t+phase))+6*a*a+3*a);
    return {x:x+u*along-v*across,y:y+v*along+u*across};
   });
   if(side<0)outer.reverse();
   if(!outer.every(d=>distance(d,s.land)>2&&vacant(d)))continue;
   const edges=nwRidgeSegments(outer,true),homes=close.filter(d=>distance(d,edges)<=35&&distance(d,s.water)>35).length;
   if(homes<3)continue;
   const polygons=[{outer,holes:[]}],m=nwCreateStructureMeter();
   const support=land.map(e=>nwClassifyOccupiedArea(polygons,e.geometry.polygons,m));
   if(support.some(k=>k!=='contained'&&k!=='disjoint')||!clear(polygons))continue;
   add(polygons,'lake','Cove '+(diary.basins.length+1));
   diary.basins.push({x,y,homes,upper:support.includes('contained')});break;
  }
  if(diary.basins.length===2)break;
 }
 // Fit a short downhill brook across a single rim near occupied land.
 // Leave the configured mountain forks and all existing water untouched.
 const lips=[];
 if(q.sources)for(const seg of s.land){
  const n=Math.sqrt(seg.len),x=seg.x+seg.dx/2,y=seg.y+seg.dy/2;
  if(n<10||!vacant({x,y}))continue;
  const homes=s.doors.filter(d=>Math.hypot(x-d.x,y-d.y)<44).length;
  if(homes>=2)lips.push({x,y,u:seg.dx/n,v:seg.dy/n,homes});
 }
 for(const {x,y,u,v} of lips.sort((a,b)=>b.homes-a.homes).slice(0,40)){
  const route=[-27,-9,10,31].map((t,i)=>{
   const k=[-5,0,0,7][i]*Math.cos(phase);
   return {x:x-t*v+k*u,y:y+t*u+k*v};
  });
  if(!route.every(vacant))continue;
  try{
   const m=nwCreateStructureMeter(),inside=d=>land.filter(e=>nwGeometryPointLocation(d,e.geometry.polygons,m)==='inside').length;
   const drop=inside(route[0])-inside(route.at(-1));
   if(Math.abs(drop)!==1)continue;
   if(drop<0)route.reverse();
   const {polygons}=nwConstructRiverBanks(route,Math.min(5,q.width*.45));
   if(land.filter(e=>nwRiverLip(polygons,e.geometry.polygons[0].outer,m)).length!==1||!clear(polygons))continue;
   add(polygons,'river','Mill Falls');diary.falls=1;break;
  }catch(e){if(!nwDiagnosticCodeIs(e,'GEOMETRIC_CONFLICT'))throw e;}
 }
 if(diary.basins.length||diary.falls){
  try{city=drafts.get(city).admit(w);}
  catch(e){diary.waterFailure=reject(e);exhausted=nwDiagnosticCodeIs(e,'RESOURCE_EXHAUSTED');diary.basins=[];diary.falls=0;}
 }
 city.settlers.watersheds=diary;
 return {city,exhausted};
}

// RGEO-09O. Work between the trunk road reservation and the first lot.
// Trace the river upstream between crossings. At each possible inlet,
// probe for a continuous descent from an elevated pool on either flank.
function nwRiverDistrict(q,rows,edges,axis,along){
 const roads=edges.map(e=>({line:[e.a,...e.interior,e.b],r:e.width/2+5}));
 const streets=roads.flatMap(e=>nwRidgeSegments(e.line));
 const bands=rows.filter(e=>e.kind==='terrainBand');
 const trunk=rows.find(e=>e.payload.name==='Valley river').geometry.polygons[0].outer;
 const phase=((Math.imul(q.seed,2654435761)^q.waterSeed)>>>0)*Math.PI/2147483648;
 const point=(x,y)=>({[axis]:x||0,[along]:y||0});
 const mid=(a,b)=>point((a[axis]+b[axis])/2,(a[along]+b[along])/2);
 const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
 const clear=ps=>!roads.some(e=>nwGeometryPathHitsPolygons(e.line,e.r,ps,nwCreateStructureMeter()));
 function lake(center,u,v,sign){
  const outer=Array.from({length:20},(_,j)=>{
   const t=(axis==='x'?1:-1)*j*Math.PI/10;
   const r=1+.14*Math.sin(3*t+phase)+.08*Math.cos(5*t-phase);
   return point(center[axis]+u*(r*Math.cos(t)+.20*sign*Math.sin(2*t)),center[along]+v*r*Math.sin(t));
  });
  return [{outer,holes:[]}];
 }
 const slots=[];
 for(let i=2;i<trunk.length/2-2;i++){
  const p=mid(trunk[i],trunk.at(-1-i)),a=mid(trunk[i-1],trunk.at(-i));
  for(const mouth of [p,mid(p,a)])for(const sign of [-1,1]){
   if(Math.abs(mouth[along])>q[along==='x'?'spanX':'spanY']/2-38)continue;
   const center=point(mouth[axis]+sign*10,mouth[along]);
   const d=nwRidgeDistance(center.x,center.y,streets);
   if(d<23||d>108)continue;
   const near=roads.reduce((n,e)=>n+Number(e.line.some(b=>dist(center,b)<98)),0);
   slots.push({mouth,center,sign,score:Math.abs(d-41)-near*3+5*Math.sin(phase+i)});
  }
 }
 const water=(name,polygons,waterKind='lake')=>({kind:'waterBody',geometry:{kind:'area',z:0,polygons},payload:{name,waterKind},parent:null});
 let fallback=[];
 for(const {mouth,center,sign} of slots.sort((a,b)=>a.score-b.score).slice(0,60)){
  const size=.75+q.lakeSize/300;
  const ps=lake(center,20*size,29*size,sign),m=nwCreateStructureMeter();
  if(!clear(ps)||nwGeometryPointLocation(mouth,ps,m)!=='inside'||
   bands.some(b=>nwClassifyOccupiedArea(ps,b.geometry.polygons,m)!=='disjoint'))continue;
  const basin=water('Kingswater',ps);
  if(!fallback.length)fallback=[basin];
  if(!q.sources)return fallback;
  // Sweep out from the basin, stopping at the first climb. Both banks
  // must pass through each crossed level once, in downhill order.
  for(const skew of [0,.38,-.38,.8,-.8,1.3,-1.3]){
   const at=t=>point(center[axis]+sign*t,center[along]+skew*t+Math.sin(t/35+phase)*Math.min(9,t*.14));
   const path=[center];
   for(let t=24;t<=400;t+=24){
    const a=at(t);
    if(nwRidgeDistance(a.x,a.y,streets)<9)break;
    path.push(a);
    const local=nwCreateStructureMeter();
    const on=bands.filter(b=>nwGeometryPointLocation(a,b.geometry.polygons,local)==='inside');
    if(!on.length)continue;
    const pool=lake(a,10,12,-sign);
    if(!clear(pool)||bands.some(b=>nwClassifyOccupiedArea(pool,b.geometry.polygons,local)!==(on.includes(b)?'contained':'disjoint')))continue;
    try{
     const channel=nwConstructRiverBanks(path.slice().reverse(),Math.min(6,q.width*.42));
     if(!clear(channel.polygons))break;
     const crossed=bands.filter(b=>nwRiverLip(channel.polygons,b.geometry.polygons[0].outer,local));
     if(crossed.length!==on.length||on.some(b=>!crossed.includes(b)))break;
     return [basin,water('Crown Spring',pool),water('Crown Brook',channel.polygons,'river')];
    }catch(e){if(!nwDiagnosticCodeIs(e,'GEOMETRIC_CONFLICT'))throw e;break;}
   }
  }
 }
 return fallback;
}


// RGEO-09Q. Rank admitted towns after the last water and property pass.
// All decisions depend on geometry and counts, never entity IDs or time.
function nwTownQuality(w,a){
 const s=nwRidgeSurvey(w),{gap,groups,both}=nwRidgeScore(s,a);
 const unseen=new Set(s.doors);
 let largest=0,sparse=0,wet=0;
 for(const d of s.doors){
  if(nwRidgeDistance(d.x,d.y,s.water)<=35)wet++;
  if(s.doors.filter(p=>Math.hypot(p.x-d.x,p.y-d.y)<=60).length<=2)sparse++;
  if(!unseen.delete(d))continue;
  const cluster=[d];
  for(const p of cluster)for(const v of unseen)if(Math.hypot(p.x-v.x,p.y-v.y)<=60){
   unseen.delete(v);cluster.push(v);
  }
  largest=Math.max(largest,cluster.length);
 }
 const frontage=a.waterfront.contours.reduce((n,r)=>n+(['lake','river'].includes(r.kind)?r.homes:0),0);
 const forms=Object.keys(a.architecture.forms).length;
 const extras=w.entities.filter(e=>e.kind==='building').length-s.doors.length;
 const brook=w.entities.some(e=>e.kind==='waterBody'&&e.payload.name==='Crown Brook');
 const value=largest*9-groups*260-Math.round(gap*5)-sparse*22+both*7+wet*4+frontage*14+forms*18+extras*3;
 return {groups,largest,gap,sparse,wet,both,frontage,forms,extras,brook,value};
}

export function nwReformTown(base,world,build,progressive=false,reclaim=null,kingdoms=false,finishRoads=null,bankCensus=null){
 const a=base.settlers,w=world(base),start=nwTownQuality(w,a);
 const log={start,attempts:[],winner:'Original'};
 const omit=new Set(a.districts.flatMap(d=>[d.road,...d.descent]));
 const streets=new Set(w.entities.filter(e=>e.kind==='road'&&e.payload.class==='ordinary'&&!omit.has(e.id)).map(e=>e.id));
 const lines=nwRidgeSurvey(w).roads.filter(r=>streets.has(r.id)).flatMap(r=>r.segments);
 let city=base,best=start;
 const plans=[{name:'Inner slopes',variant:0x79b51d23,reach:1.45},{name:'New district',variant:0x17d34479,reach:1.65,gather:true}];
 // The editor yields between drafts so changes can cancel the search.
 // Scripted generation consumes the exact same steps synchronously.
 const steps=compare();
 if(progressive)return steps;
 let result=steps.next();
 while(!result.done)result=steps.next();
 return result.value;
 function* compare(){
  for(const plan of plans){
   if(best.groups===1||log.attempts.length&&best.groups<=3&&best.gap<=90)break;
   yield {city,leader:log.winner,groups:best.groups,next:plan.name,stage:log.attempts.length+1};
   const entry={name:plan.name};log.attempts.push(entry);
   let trial;
   try{
    trial=build({...plan,clear:(x,y)=>nwRidgeDistance(x,y,lines)-5});
   }catch(e){
    if(e instanceof TypeError||e instanceof ReferenceError||e instanceof SyntaxError)throw e;
    entry.reason=e.message.slice(0,140);continue;
   }
   const b=trial.settlers,v=entry.metrics=nwTownQuality(world(trial),b);
   if(b.total<a.total||Object.keys(a.placed).some(k=>b.placed[k]<a.placed[k])||
    b.routes.homes<b.placed.terrace+b.placed.summit||b.civic.places.length<a.civic.places.length)
    entry.reason='Placement or access';
   else if(v.groups>start.groups||v.gap>start.gap+5||v.largest<start.largest-8)
    entry.reason='Spacing';
   else if(start.brook&&!v.brook||v.frontage<Math.ceil(start.frontage*.4)||v.wet<start.wet-6||
    v.both<start.both-6||v.forms<start.forms-2||v.extras<start.extras-10)
    entry.reason='Waterfront or architecture';
   else if(v.value<=best.value)entry.reason='Score';
   else{best=v;city=trial;log.winner=plan.name;}
  }
  if(reclaim){
   city=yield* nwReclaimInterior(city,best,log,world,reclaim,kingdoms,bankCensus);
   best=nwTownQuality(world(city),city.settlers);
  }
  city.settlers.reformation={...log,final:best};
  return finishRoads?finishRoads(city):city;
 }
}

// RGEO-09R. Fix the survey frame before trying a replacement. No reward
// for dropping a street from the sample or opening another gap elsewhere.
function* nwReclaimInterior(base,start,log,world,rebuild,kingdoms,bankCensus){
 const w=world(base),a=base.settlers,s=nwRidgeSurvey(w);
 const elevated=new Set(a.districts.flatMap(d=>[d.road,...d.descent]));
 const ids=new Set(w.entities.filter(e=>e.kind==='road'&&e.payload.class==='ordinary'&&!elevated.has(e.id)).map(e=>e.id));
 const streets=s.roads.filter(r=>ids.has(r.id)).flatMap(r=>r.segments);
 const obstacles=w.entities.filter(e=>e.kind==='waterBody'||e.kind==='terrainBand'&&!e.payload.parentId);
 const boxes=obstacles.map(e=>{
  const ring=e.geometry.polygons[0].outer,x=ring.map(p=>p.x),y=ring.map(p=>p.y);
  return {ps:e.geometry.polygons,l:Math.min(...x),r:Math.max(...x),b:Math.min(...y),t:Math.max(...y)};
 });
 const cells=[],seen=new Set(),meter=nwCreateStructureMeter();
 const occupied=(p,doors)=>doors.some(d=>(p.x-d.x)**2+(p.y-d.y)**2<=32**2);
 for(const d of s.doors)for(let i=-8;i<=8;i++)for(let j=-8;j<=8;j++){
  const x=(Math.round(d.x/10)+i)*10,y=(Math.round(d.y/10)+j)*10,key=x+','+y;
  if(seen.has(key))continue;
  seen.add(key);
  const near=s.doors.filter(t=>(t.x-x)**2+(t.y-y)**2<=85**2);
  // Require development on opposite sides, not just an outer suburb.
  if(!near.some(t=>near.some(u=>(t.x-x)*(u.x-x)+(t.y-y)*(u.y-y)<-460)))continue;
  const road=nwRidgeDistance(x,y,streets);
  if(road<8||road>56||nwRidgeDistance(x,y,s.water)<8||nwRidgeDistance(x,y,s.land)<7)continue;
  const p={x,y};
  if(boxes.some(b=>x>=b.l&&x<=b.r&&y>=b.b&&y<=b.t&&nwGeometryPointLocation(p,b.ps,meter)!=='outside'))continue;
  cells.push({x,y,road:Math.round(road),empty:!occupied(p,s.doors)});
 }
 const empty=cells.filter(c=>c.empty),pool=new Map(empty.map(p=>[p.x+','+p.y,p])),patches=[];
 for(const p of empty){
  if(!pool.delete(p.x+','+p.y))continue;
  const patch=[p];
  for(const c of patch)for(const [dx,dy] of [[10,0],[-10,0],[0,10],[0,-10]]){
   const k=(c.x+dx)+','+(c.y+dy),t=pool.get(k);
   if(t){pool.delete(k);patch.push(t);}
  }
  if(patch.length>=3)patches.push(patch);
 }
 patches.sort((a,b)=>b.length-a.length);
 const search={cells,targets:patches.flat(),upper:[]};
 const providers=new Map(w.relations.filter(r=>r.kind==='access-binding'||r.kind==='connection').map(r=>[r.sourceId,r.targetId]));
 for(const e of w.entities)if(e.kind==='building'&&elevated.has(providers.get(providers.get(e.id))))search.upper.push(e.geometry.transform);
 const summary={original:log.winner,start,patches:patches.map(p=>p.length),cells,attempts:[],filled:0,opened:0};
 let chosen=base,score=0,layout=null;
 for(const branch of [false,true]){
  if(!patches.length||branch&&(!patches.some(g=>g.some(p=>p.road>=30))||score>0&&summary.filled-summary.opened>=empty.length*.28))break;
  const name=branch?'New lane':'Vacant frontage';
  yield {city:chosen,leader:log.winner,groups:nwTownQuality(world(chosen),chosen.settlers).groups,next:name,stage:log.attempts.length+1};
  const row={name};log.attempts.push(row);summary.attempts.push(row);
  let next;
  try{next=rebuild(base,{...search,name,branch});}
  catch(e){
   if(e instanceof TypeError||e instanceof ReferenceError||e instanceof SyntaxError)throw e;
   row.reason=e.message.slice(0,150);continue;
  }
  const b=next.settlers,v=row.metrics=nwTownQuality(world(next),b),doors=nwRidgeSurvey(world(next)).doors;
  const filled=row.filled=empty.filter(p=>occupied(p,doors)).length;
  const opened=row.opened=cells.filter(p=>!p.empty&&!occupied(p,doors)).length;
  const gain=row.gain=(filled-opened)*16+v.value-start.value;
  if(b.total<a.total||Object.keys(a.placed).some(k=>b.placed[k]<a.placed[k])||b.routes.homes<b.placed.terrace+b.placed.summit||b.civic.places.length<a.civic.places.length)row.reason='Placement or access';
  else if(v.groups>start.groups||v.gap>start.gap+3||v.largest<start.largest-6)row.reason='Spacing';
  else if(start.brook&&!v.brook||v.frontage<start.frontage-1||v.wet<start.wet-4||v.both<start.both-5||v.forms<start.forms-2||v.extras<start.extras-9)row.reason='Waterfront or architecture';
  else if(filled<=opened||gain<=score)row.reason='Coverage';
  else{
   chosen=next;layout={...search,branch};score=gain;log.winner=name;
   summary.filled=filled;summary.opened=opened;
   for(const p of cells)p.covered=occupied(p,doors);
  }
 }
 if(kingdoms&&a.placed.summit&&a.placed.terrace){
  const prior=chosen,initial=nwTownQuality(world(prior),prior.settlers);
  const first=nwKingdomCensus(world(prior),prior.settlers);
  const record={start:first,final:first,original:log.winner,winner:'Original',attempts:[],before:initial};
  const keep=summary.filled-summary.opened,branch=log.winner==='New lane';
  let high=0;
  for(const ascent of [1,2]){
   if(ascent===2&&(high>0||first.depth>=4))break;
   const name=ascent===1?'Crown terraces':'Summit quarter';
   yield {city:chosen,leader:log.winner,groups:nwTownQuality(world(chosen),chosen.settlers).groups,next:name,stage:log.attempts.length+1};
   const row={name};record.attempts.push(row);log.attempts.push(row);
   let trial;
   try{trial=rebuild(base,{...search,name,branch,ascent});}
   catch(e){
    if(e instanceof TypeError||e instanceof ReferenceError||e instanceof SyntaxError)throw e;
    row.reason=e.message.slice(0,150);continue;
   }
   const b=trial.settlers,t=world(trial),v=row.metrics=nwTownQuality(t,b),z=row.kingdom=nwKingdomCensus(t,b);
   const doors=nwRidgeSurvey(t).doors;
   const filled=row.filled=empty.filter(p=>occupied(p,doors)).length;
   const opened=row.opened=cells.filter(p=>!p.empty&&!occupied(p,doors)).length;
   const gain=row.gain=z.score-first.score+v.value-initial.value+5*(filled-opened-keep);
   if(b.total<prior.settlers.total||Object.keys(a.placed).some(k=>b.placed[k]<prior.settlers.placed[k])||b.routes.homes<b.placed.terrace+b.placed.summit||b.civic.places.length<prior.settlers.civic.places.length)row.reason='Placement or access';
   else if(z.depth<first.depth||z.linked<first.linked||z.crowns<first.crowns||z.score<=first.score)row.reason='Mountain settlement';
   else if(v.groups>initial.groups+1||v.gap>initial.gap+12||filled-opened<Math.max(0,keep-18))row.reason='Spacing';
   else if(initial.brook&&!v.brook||v.frontage<initial.frontage-1||v.wet<initial.wet-5||v.both<initial.both-6||v.forms<initial.forms-2||v.extras<initial.extras-9)row.reason='Waterfront or architecture';
   else if(gain<=high)row.reason='Score';
   else{
    chosen=trial;layout={...search,branch,ascent};record.final=z;record.winner=log.winner=name;high=gain;
    summary.filled=filled;summary.opened=opened;
    for(const p of cells)p.covered=occupied(p,doors);
   }
  }
  chosen.settlers.kingdom=record;
 }
 // RGEO-09U. Replay the winning street plan once with a different
 // distribution of ordinary households. Keep the prior admitted town
 // available until access, dry neighbourhoods and coverage all pass.
 if(bankCensus){
  const name='The Riverlands',prior=chosen.settlers,original=world(chosen);
  const before=bankCensus(original),initial=nwTownQuality(original,prior);
  const report={before,after:before,moves:[],reason:'Retained existing banks'};
  yield {city:chosen,leader:log.winner,groups:initial.groups,next:name,stage:log.attempts.length+1};
  const row={name};log.attempts.push(row);
  try{
   const banks=nwRidgeSurvey(original);
   const wet=banks.doors.filter(p=>nwRidgeDistance(p.x,p.y,banks.water)<=35);
   const trial=rebuild(base,{...layout,name,riverlands:{cells,wet,doors:banks.doors,upper:search.upper}}),b=trial.settlers,t=world(trial);
   const after=report.trial=bankCensus(t),v=row.metrics=nwTownQuality(t,b);
   const doors=nwRidgeSurvey(t).doors,filled=empty.filter(p=>occupied(p,doors)).length;
   const opened=cells.filter(p=>!p.empty&&!occupied(p,doors)).length;
   row.filled=filled;row.opened=opened;
   const z=nwKingdomCensus(t,b),old=nwKingdomCensus(original,prior);
   const bridges=w=>{
    const es=new Map(w.entities.map(e=>[e.id,e]));
    return JSON.stringify(w.entities.filter(e=>e.kind==='bridgeSpan').map(e=>e.geometry.intervals.map(i=>
     [i.fromDistance,i.toDistance,nwRoadCentreline(es.get(i.carrierId),es)])));
   };
   // Charge for newly exposed interior land and any fall in town quality.
   const gain=row.gain=v.value-initial.value+15*(after.joined-before.joined)+
    6*(filled-opened-summary.filled+summary.opened)+8*(after.heads-before.heads+after.lakes-before.lakes);
   // The 5.8 m preview setback is approximate. Allow at most a tenth
   // of a large prior infill gain, capped at ten survey samples.
   const retained=summary.filled-summary.opened;
   const allowance=Math.max(6,Math.min(10,Math.floor(retained/10)));
   if(!b.waterfront.bankMoves?.length)row.reason='No suitable vacant frontage';
   else if(Object.keys(prior.placed).some(k=>b.placed[k]<prior.placed[k])||b.routes.homes<b.placed.terrace+b.placed.summit||
    b.civic.places.length<prior.civic.places.length||bridges(t)!==bridges(original))row.reason='Placement or crossings';
   else if(z.depth<old.depth||z.linked<old.linked||z.crowns<old.crowns||v.groups>initial.groups||v.gap>initial.gap+6||
    filled-opened<retained-allowance)row.reason='Spacing or mountain access';
   else if(initial.brook&&!v.brook||after.wet<before.wet||after.heads<before.heads||after.lakes<before.lakes||
    after.joined<=before.joined||v.forms<initial.forms-1||v.extras<initial.extras-8)row.reason='Bank or building quality';
   else if(gain<=0)row.reason='Town quality';
   else{
    chosen=trial;log.winner=name;report.after=after;report.moves=b.waterfront.bankMoves;
    report.reason='Settled dry frontage';
    if(prior.kingdom)b.kingdom={...prior.kingdom,final:z};
    summary.filled=filled;summary.opened=opened;
    for(const p of cells)p.covered=occupied(p,doors);
   }
  }catch(e){
   if(e instanceof TypeError||e instanceof ReferenceError||e instanceof SyntaxError)throw e;
   row.reason=e.message.slice(0,150);
  }
  if(row.reason)report.reason=row.reason;
  chosen.settlers.riverlands=report;
 }
 chosen.settlers.landUse=summary;
 return chosen;
}


// Count consecutive inhabited terrain supports. Equal heights on
// different mountains never qualify as one neighborhood.
function nwKingdomCensus(w,a){
 const parent=new Map(w.entities.filter(e=>e.kind==='terrainBand').map(e=>[e.id,e.payload.parentId]));
 const streets=new Map(w.entities.filter(e=>e.kind==='road').map(e=>[e.id,e.geometry.interior]));
 const occupied=new Set(a.districts.map(d=>d.support)),joined=new Set();
 let depth=0,linked=0,crowns=0,curved=0;
 for(const id of occupied){
  let n=1;
  for(let p=parent.get(id);occupied.has(p);p=parent.get(p))n++;
  depth=Math.max(depth,n);
  if(n>1){joined.add(id);joined.add(parent.get(id));}
 }
 for(const d of a.districts){
  if(joined.has(d.support))linked+=d.homes;
  if(d.kind==='summit'&&occupied.has(parent.get(d.support)))crowns+=d.homes;
  if(streets.get(d.road)?.length)curved+=d.homes;
 }
 return {depth,linked,crowns,curved,score:depth*540+linked*26+crowns*32+curved*5};
}

// RGEO-09T. Keep junction tangents, occupied frontage and bridge
// intervals fixed. Spend the remaining open run on terrain-led bends.
export function nwSerpentineRoads(w,s,q,mode=0){
 const es=new Map(w.entities.map(e=>[e.id,e])),protectedIds=new Set((s.shelves?.links??[]).map(l=>l.id));
 const legs=new Map(s.routes.paths.flatMap(p=>p.legs).map(l=>[l.id,l]));
 const ports=new Map(),changes=[],m=nwCreateStructureMeter();
 const length=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
 const total=ps=>ps.slice(1).reduce((n,p,i)=>n+length(ps[i],p),0);
 const lerp=(a,b,t)=>({x:a.x+(b.x-a.x)*t||0,y:a.y+(b.y-a.y)*t||0,z:0});
 for(const r of w.relations)if(r.kind==='connection'){
  const a=r.payload.targetPort;
  if(a.kind!=='roadStation'){protectedIds.add(r.targetId);continue;}
  if(!ports.has(r.targetId))ports.set(r.targetId,[]);
  ports.get(r.targetId).push(a);
 }
 const barriers=[];
 function wall(e,ps,r,loop=false){
  for(let j=loop?0:1;j<ps.length;j++){
   const a=ps[j?j-1:ps.length-1],b=ps[j];
   barriers.push({e,a,b,r,l:Math.min(a.x,b.x)-r,h:Math.max(a.x,b.x)+r,bottom:Math.min(a.y,b.y)-r,top:Math.max(a.y,b.y)+r});
  }
 }
 for(const e of es.values()){
  if(e.kind==='bridgeSpan')for(const part of e.geometry.intervals)protectedIds.add(part.carrierId);
  if(e.kind==='road')wall(e,nwRoadCentreline(e,es),e.payload.width/2);
  if(e.kind==='accessPath')wall(e,e.geometry.points,e.payload.width/2);
  if(['waterBody','terrainBand','parcel'].includes(e.kind))for(const ring of e.geometry.polygons)wall(e,ring.outer,0,true);
 }
 let index=0;
 for(const road of es.values()){
  if(road.kind!=='road'||road.payload.rights!=='public'||protectedIds.has(road.id))continue;
  const ps=nwRoadCentreline(road,es),leg=legs.get(road.id),stations=ports.get(road.id)??[];
  const ramp=road.payload.class==='ramp',width=road.payload.width;
  if(ramp&&(!leg||ps.length!==4)||mode===1&&ramp||mode===2&&(ramp||stations.length))continue;
  // Extend the approaches before rounding both corners. Cutting an
  // unextended corner would shorten the run and steepen the ramp.
  if(ramp&&ps.length===4&&!stations.length&&mode===0){
   const [a,b,c,d]=ps;
   const radius=Math.min(3.6,length(b,c)*.30,length(a,b)*.26,length(c,d)*.26);
   const turn=(p,o,t)=>lerp(p,o,-t/length(p,o));
   const corner=(p,o,t)=>{
    const f=lerp(o,p,radius/length(o,p)),g=lerp(o,t,radius/length(o,t));
    return [f,g];
   };
   const x=turn(b,a,radius*.59),y=turn(c,d,radius*.59);
   const next=[a,...corner(a,x,y),...corner(x,y,d),d],before=total(ps),after=total(next);
   if(radius>width*.84&&length(b,c)-2*radius>width&&after>=before&&after<before*1.25){
    road.geometry.interior=next.slice(1,-1);
    wall(road,next,width/2);
    changes.push({road:road.id,kind:leg.switchback?'Switchback':'Ramp',before,after,offset:radius*.59,reverse:false,stations:0,line:next});
    continue;
   }
  }
  if(ramp)continue;
  const distances=stations.map(p=>p.distance).sort((a,b)=>a-b);
  const windows=[];
  let offset=0;
  for(let j=1;j<ps.length;j++){
   const a=ps[j-1],b=ps[j],len=length(a,b);
   const cuts=[offset,...distances.filter(d=>d>offset&&d<offset+len),offset+len];
   for(let i=1;i<cuts.length;i++){
    const left=cuts[i-1]+Math.max(4,width*.85),right=cuts[i]-Math.max(4,width*.85);
    if(right-left>=13)windows.push({j,a:lerp(a,b,(left-offset)/len),b:lerp(a,b,(right-offset)/len),left,right,span:right-left});
   }
   offset+=len;
  }
  if(!windows.length)continue;
  const sign=((q.seed+index++*17)>>>0)%2?1:-1;
  const r=width/2+.46;
  for(const {j,a,b,left,right,span} of windows.sort((u,v)=>v.span-u.span).slice(0,3)){
   const u=(b.x-a.x)/span,v=(b.y-a.y)/span;
   const scale=Math.min(17,span*(.09+.16*q.winding/100));
   const near=barriers.filter(o=>o.e!==road&&o.h>=Math.min(a.x,b.x)-scale-r&&o.l<=Math.max(a.x,b.x)+scale+r&&
    o.top>=Math.min(a.y,b.y)-scale-r&&o.bottom<=Math.max(a.y,b.y)+scale+r);
   // Prefer a curve parallel to the nearest contour or riverbank.
   const mid=lerp(a,b,.5);
   let best=null;
   const shore=near.filter(o=>o.e.kind==='terrainBand'||o.e.kind==='waterBody');
   const edge=shore.sort((p,t)=>length(mid,p.a)-length(mid,t.a))[0];
   const favored=edge?Math.sign(u*(mid.y-edge.a.y)-v*(mid.x-edge.a.x))||sign:sign;
   for(const side of [favored,-favored])for(const factor of [1,.65,.38]){
    const swing=scale*side*factor;
    if(Math.abs(swing)<1.2)continue;
    const reverse=span>37&&((index+q.seed)%3!==0);
    const profile=reverse?[[.16,.65],[.29,1],[.71,-1],[.84,-.65]]:[[.2,.48],[.39,1],[.61,1],[.8,.48]];
    const curve=[a,...profile.map(([t,k])=>({x:a.x+u*t*span-v*k*swing||0,y:a.y+v*t*span+u*k*swing||0,z:0})),b];
    if(near.some(o=>curve.slice(1).some((p,i)=>nwGeometrySegmentsNear(curve[i],p,o.a,o.b,o.r+r,m))))continue;
    const score=Math.abs(swing)*(side===favored?1.12:1);
    if(!best||score>best.score)best={curve,score,swing,reverse};
    break;
   }
   if(!best)continue;
   const next=[...ps.slice(0,j),...best.curve,...ps.slice(j)];
   const before=total(ps),after=total(next),extra=after-before;
   if(extra<=0||after>before*1.4)continue;
   for(const p of stations)if(p.distance>right)p.distance+=extra;
   road.geometry.interior=next.slice(1,-1);
   wall(road,best.curve,width/2);
   changes.push({road:road.id,kind:leg?'Approach':edge?'Contour':'Street',
    before,after,offset:Math.abs(best.swing),reverse:best.reverse,stations:stations.length,line:next});
   break;
  }
 }
 return changes;
}
