import {nwNaturalRelief} from './earth.js';
import {nwSculptSettings} from './sculpt.js';
import {nwArchitectRecipe} from './architecture-rules.js';
import {nwGreatSurvey} from './great-survey.js';
import {nwReadWaterways} from './waterways.js';
import {nwDiversityWord} from './engine/town-generator.js';
import {nwAutomaticTown,nwStartGeneration} from './generation-foundation.js';
import {NW_LIMITS} from './engine/world-structure.js';
import {nwDiagnosticCodeIs} from './engine/world-diagnostic.js';

export function nwPlanTerrain({regionPlan,baseVersion,stage,wild,wildBase,sculpt,sculptBase,...p}){
 return nwReadWaterways({...p,formatVersion:baseVersion});
}
import {nwCurrentTownPreset} from './preview-generation.js';
export function nwRegionRecipe(p){
 if(p?.regionPlan&&Object.hasOwn(p.regionPlan,'town')){
  const {town,...regionPlan}=p.regionPlan;
  const base=nwRegionRecipe({...p,regionPlan});
  if(!base.regionPlan.architecture)throw Error('Town plans require designed properties.');
  return Object.freeze({...base,regionPlan:Object.freeze({...base.regionPlan,town:nwAutomaticTown(town)?town:nwCurrentTownPreset(town)})});
 }
 if(p.formatVersion===29){
  const {sculpt,sculptBase,...raw}=p;
  if(!Number.isInteger(sculptBase)||sculptBase<19||sculptBase>28)throw Error('Invalid sculpting base.');
  const prior=nwRegionRecipe({...raw,formatVersion:sculptBase});
  return Object.freeze({...prior,formatVersion:29,sculptBase,sculpt:nwSculptSettings(sculpt,sculptBase)});
 }
 if('sculpt' in p||'sculptBase' in p)throw Error('Sculpting requires preset 29.');
 if(p.formatVersion===28){
  const {wild,wildBase,...raw}=p;
  if(!Number.isInteger(wildBase)||wildBase<19||wildBase>27||!wild||Object.getPrototypeOf(wild)!==Object.prototype||
   Object.keys(wild).sort().join()!=='cover,farms,seed'||Object.entries(wild).some(([key,v])=>
    !Number.isInteger(v)||Object.is(v,-0)||v<0||v>(key==='seed'?4294967295:100)))throw Error('Invalid countryside settings.');
  const prior=nwRegionRecipe({...raw,formatVersion:wildBase});
  return Object.freeze({...prior,formatVersion:28,wildBase,wild:Object.freeze({...wild})});
 }
 if('wild' in p||'wildBase' in p)throw Error('Countryside settings require preset 28.');
 if(p.formatVersion===26||p.formatVersion===27){
  const {stage,...rest}=p;
  if(p.formatVersion===27&&stage!==25)throw Error('Regional character requires designed properties.');
  if(!Number.isInteger(stage)||stage<20||stage>25)throw Error('Choose a regional development stage.');
  const base=nwRegionRecipe({...rest,formatVersion:stage});
  return Object.freeze({...base,stage,formatVersion:p.formatVersion});
 }
 const a=p.regionPlan,base=nwPlanTerrain(p);
 const local=p.formatVersion>=21,lots=p.formatVersion>=22,custom=p.formatVersion>=23,homes=p.formatVersion>=24,properties=p.formatVersion===25;
 if(custom){
  const levels=a?.density;
  if(!levels||Object.getPrototypeOf(levels)!==Object.prototype||!Object.hasOwn(levels,'0')||
   !Object.entries(levels).every(([k,v])=>String(Number(k))===k&&Number.isSafeInteger(Number(k))&&
    Number(k)>=0&&Number(k)<=NW_LIMITS.entities&&Number.isInteger(v)&&!Object.is(v,-0)&&v>=0&&v<=100))
   throw Error('Choose a whole settlement density from 0 to 100%.');
 }
 if(![19,20,21,22,23,24,25].includes(p.formatVersion)||!a||Object.getPrototypeOf(a)!==Object.prototype||
    Object.keys(a).sort().join()!== (properties?'architecture,buildingSeed,count,density,locked,parcelSeed,pin,seed,streetSeed':homes?'buildingSeed,count,density,locked,parcelSeed,pin,seed,streetSeed':custom?'count,density,locked,parcelSeed,pin,seed,streetSeed':lots?'count,locked,parcelSeed,pin,seed,streetSeed':local?'count,locked,pin,seed,streetSeed':'count,locked,pin,seed')||
    typeof a.locked!=='boolean'||a.pin!==null&&(!Array.isArray(a.pin)||a.pin.length!==2||
     !a.pin.every(n=>Number.isFinite(n)&&!Object.is(n,-0))))
  throw Error('Check the regional plan, its seed lock and the pinned location.');
 if(!Number.isSafeInteger(a.count)||a.count<0||Object.is(a.count,-0))
  throw Error('Settlement count must be a positive whole number or blank for Automatic.');
 function checkSeed(value,label){
  if(!Number.isInteger(value)||Object.is(value,-0)||value<0||value>4294967295)
   throw Error(label+' seed must be a whole number from 0 to 4294967295.');
 }
 checkSeed(a.seed,'Plan');
 if(local)checkSeed(a.streetSeed,'Local street');
 if(lots)checkSeed(a.parcelSeed,'Parcel');
 if(homes)checkSeed(a.buildingSeed,'Building');
 return Object.freeze({...base,formatVersion:p.formatVersion,baseVersion:base.formatVersion,
  regionPlan:Object.freeze({...a,...(properties?{architecture:nwArchitectRecipe(a.architecture,{homes:true},true)}:{}),...(custom?{density:Object.freeze({...a.density})}:{}),pin:a.pin&&Object.freeze([...a.pin])})});
}

// Use the survey's actual clear cells, including on islands and shelves.
// Automatic density is a preference in square metres per center.
// Measure the long axis of reachable land around a center. Near the
// shore give the continuous bank more weight than inland squares. In
// a narrow valley the opposite sides of the same shelf define the axis.
function nwGrowthAxis(grid,c){
 const {cols,rows,sites,size}=grid,center=sites[c.i],u=c.i%cols,v=Math.floor(c.i/cols);
 const r=Math.ceil(c.width/size)+2,bank=center.walk!==null&&center.walk<=r/2;
 let n=0,x=0,y=0,xx=0,xy=0,yy=0;
 for(let j=Math.max(0,v-r);j<=Math.min(rows-1,v+r);j++)
  for(let i=Math.max(0,u-r);i<=Math.min(cols-1,u+r);i++){
   const s=sites[j*cols+i];
   if(!s||s.patch!==center.patch)continue;
   const a=i-u,b=j-v,w=bank&&s.walk!==null?1+12/(1+s.walk*s.walk):1;
   n+=w;x+=w*a;y+=w*b;xx+=w*a*a;xy+=w*a*b;yy+=w*b*b;
  }
 xx-=x*x/n;xy-=x*y/n;yy-=y*y/n;
 const spread=xx+yy;
 if(!spread)return null;
 const strength=Math.sqrt((xx-yy)**2+4*xy*xy)/spread;
 if(strength<.09)return null;
 return {angle:.5*Math.atan2(2*xy,xx-yy),strength,bank};
}
function reserve(grid,a,capacity,preferHigh,frontier,tune){
 const {size,cols,sites,clearArea}=grid;
 const draw=(s,key)=>nwDiversityWord(a.seed,'roads',String(s.i),key)/4294967296;
 const ranked=sites.filter(Boolean).map(s=>({...s,rank:s.score*(.7+.6*draw(s,'appeal'))}))
  .sort((u,v)=>v.rank-u.rank||u.i-v.i);
 if(!ranked.length)throw Error('No clear ground at this survey resolution. Change the terrain or water.');
 // Favor a habitable high reserve when the requested profile calls for
 // elevated districts. Keep pinned sites and the regional road checks.
 if(preferHigh===true&&a.town&&!a.pin&&(nwAutomaticTown(a.town)||a.town.landscape.summit||a.town.landscape.hillside)){
  const i=ranked.findIndex(s=>s.height>0&&s.span>=size*3&&s.score>=ranked[0].score*.5);
  if(i>0)ranked.unshift(...ranked.splice(i,1));
 }
 if(a.pin){
  const k=ranked.findIndex(s=>s.x===a.pin[0]&&s.y===a.pin[1]);
  if(k<0)throw Error('The pinned center must be a clear survey square.');
  ranked.unshift(...ranked.splice(k,1));
 }
 const requested=a.count||Math.max(1,Math.round(clearArea/300000));
 const target=Math.min(requested,capacity,ranked.length);
 if(target<1)throw Error('No native settlement capacity remains.');
 // If the first network was isolated, compare a reserve plan on the
 // largest contiguous patch. Keep every requested site and the same seed.
 if(preferHigh==='connected'||preferHigh instanceof Set){
  const counts=new Map();
  for(const s of ranked)counts.set(s.patch,(counts.get(s.patch)??0)+1);
  const [patch,n]=[...counts].sort((a,b)=>b[1]-a[1])[0];
  const reachable=preferHigh instanceof Set&&preferHigh.size>=target;
  if(n>=target||reachable){
   const keep=ranked.filter(s=>n>=target?s.patch===patch:preferHigh.has(s.i));
   ranked.length=0;
   for(const s of keep)ranked.push(s);
  }
 }
 const chosen=[],occupied=new Set(),spacing=Math.sqrt(clearArea/target);
 // Relax spacing to honor explicit requests. Keep one cell available
 // for every remaining center before reserving additional rings.
 for(let gap=Math.max(1,Math.round(.64*spacing/size*(1+(tune.spacing??0)/150)));;gap=Math.max(1,Math.floor(gap/2))){
  const blocked=new Set();
  function exclude(s){
   const u=s.i%cols,v=Math.floor(s.i/cols);
   for(let y=Math.max(0,v-gap+1);y<=Math.min(grid.rows-1,v+gap-1);y++)
    for(let x=Math.max(0,u-gap+1);x<=Math.min(cols-1,u+gap-1);x++)
     if((u-x)**2+(v-y)**2<gap*gap)blocked.add(y*cols+x);
  }
  chosen.forEach(exclude);
  for(const s of ranked){
   if(occupied.has(s.i)||blocked.has(s.i))continue;
   const desired=spacing*(.18+.34*draw(s,'scale')**(2**((tune.sizes??0)/60)));
   const radius=Math.floor(Math.min(s.span,desired)/(2*size));
   let r=0;
   occupied.add(s.i);
   rings:for(let d=1;d<=radius;d++){
    const ring=[];
    for(let y=-d;y<=d;y++)for(let x=-d;x<=d;x++){
     if(Math.max(Math.abs(x),Math.abs(y))!==d)continue;
     const j=s.i+y*cols+x;
     if(sites[j]?.patch!==s.patch||occupied.has(j))break rings;
     ring.push(j);
    }
    if(ranked.length-occupied.size-ring.length<target-chosen.length-1)break;
    for(const j of ring)occupied.add(j);
    r=d;
   }
   chosen.push({...s,desired,width:(2*r+1)*size,pinned:!!a.pin&&!chosen.length});
   if(chosen.length===target)break;
   exclude(s);
  }
  if(chosen.length===target||gap===1)break;
 }
 chosen.sort((s,t)=>Number(t.pinned)-Number(s.pinned)||t.width-s.width||t.rank-s.rank||s.i-t.i);
 const centers=chosen.map((s,k)=>({id:k+1,i:s.i,x:s.x,y:s.y,height:s.height,width:s.width,
  role:k===0?'Regional center':s.width>=chosen[0].width*.7?'Town':s.width>=chosen[0].width*.35?'Village':'Hamlet',
  pinned:s.pinned,shore:s.shore,walk:s.walk===null?null:s.walk*size}));
 // Squares reserve space for the requested centers only. Grow each
 // outline separately, leaving other centers and their core cells intact.
 for(const c of centers){
  const radius=(c.width/size-1)/2;
  for(let y=-radius;y<=radius;y++)for(let x=-radius;x<=radius;x++)occupied.delete(c.i+y*cols+x);
  // A single survey square may be narrower than a road and two
  // setbacks. Give automatic hamlets clear adjoining cells before
  // drawing the ward, without moving a center or claiming another core.
  if(nwAutomaticTown(a.town)&&!radius){
   const u=c.i%cols,v=Math.floor(c.i/cols),patch=sites[c.i].patch;
   let best=null;
   for(let x=-2;x<=0;x++)for(let y=-2;y<=0;y++){
    for(let w=1-x;w<=3;w++)for(let h=1-y;h<=3;h++){
     if(u+x<0||u+x+w>cols||v+y<0||v+y+h>grid.rows)continue;
     const cells=[];
     for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)cells.push(c.i+i+j*cols);
     if(cells.some(k=>occupied.has(k)||sites[k]?.patch!==patch))continue;
     const score=w*h*10-Math.abs(2*x+w-1)-Math.abs(2*y+h-1);
     if(!best||score>best.score)best={x,y,w,h,cells,score};
    }
   }
   if(best){
    const {x,y,w,h,cells}=best;
    for(const k of cells)occupied.add(k);
    const left=(x-.5)*size+.02,right=(x+w-.5)*size-.02;
    const bottom=(y-.5)*size+.02,top=(y+h-.5)*size-.02;
    c.outer=[[left,bottom],[right,bottom],[right,top],[left,top]].map(([dx,dy])=>({x:c.x+dx,y:c.y+dy}));
    c.reach=Math.max(-left,right,-bottom,top);
    c.compact=true;
    continue;
   }
  }
  if(nwAutomaticTown(a.town)){
   // Site suitability and the available land determine the footprint.
   c.axis=nwGrowthAxis(grid,c);
   if(frontier)c.follow=true;
  }
  // Keep the center reservation on clear ground. Only the outer fan can
  // extend toward another dry shelf with a surveyed road approach.
  const span=nwAutomaticTown(a.town)?chosen[c.id-1].desired:0;
  Object.assign(c,nwSettlementOutline(c,grid,occupied,key=>draw(c,key),span));
 }
 return {centers,requested};
}

// A radial fan allows inlets while keeping the center connected. Each
// triangle must fit entirely on unclaimed, dry cells.
// Checking its bounding rectangle is conservative at diagonal shores.
function nwSettlementOutline(c,grid,occupied,draw,span){
 const {cols,rows,sites,size}=grid,u=c.i%cols,v=Math.floor(c.i/cols);
 const half=c.width/2,patch=sites[c.i].patch;
 const approaches=[];
 if(span)for(const {from,to,mode} of grid.ramps){
  if(mode!=='road'||occupied.has(from)||occupied.has(to))continue;
  const a=sites[from],b=sites[to],other=a.patch===patch?b:b.patch===patch?a:null;
  if(!other)continue;
  const x=other.x-c.x,y=other.y-c.y;
  if(Math.hypot(x,y)<=Math.max(span,c.width))approaches.push({x,y});
 }
 const used=new Set();
 function clear(a,b,claim=false){
  const cell=t=>Math.floor(t/size+.5);
  const left=u+cell(Math.min(0,a.x,b.x)),right=u+cell(Math.max(0,a.x,b.x));
  const low=v+cell(Math.min(0,a.y,b.y)),high=v+cell(Math.max(0,a.y,b.y));
  if(left<0||right>=cols||low<0||high>=rows)return false;
  for(let y=low;y<=high;y++)for(let x=left;x<=right;x++){
   const j=y*cols+x;
   if(occupied.has(j))return false;
   if(sites[j]?.patch!==patch){
    const q=grid.cells[j];
    if(!approaches.length||q.water||q.occupied||q.road||!(q.kind==='clear'||q.kind==='rim'))return false;
   }
   if(claim)used.add(j);
  }
  return true;
 }
 const direction=c.follow&&c.axis;
 const turn=2*Math.PI,angle=direction?direction.angle:turn*draw('orientation'),phase=turn*draw('lobes');
 const n=12+Math.floor(draw('outline')*7),stretch=direction?1+.61*direction.strength:1+.38*draw('stretch');
 const rays=Array.from({length:n},(_,i)=>{
  const t=turn*(i+.4*(draw('angle'+i)-.5))/n;
  const r=half*(1.18+.16*Math.cos(3*t+phase)+.46*(draw('radius'+i)-.5));
  const x=r*stretch*Math.cos(t),y=r/stretch*Math.sin(t);
  const ray={x:x*Math.cos(angle)-y*Math.sin(angle),y:x*Math.sin(angle)+y*Math.cos(angle)};
  // Recover the requested radius in the direction of a potential pass.
  // Ordinary directions still use the actual clear core width.
  if(span>c.width&&approaches.some(q=>q.x*ray.x+q.y*ray.y>.8*Math.hypot(q.x,q.y)*Math.hypot(ray.x,ray.y))){
   ray.x*=span/c.width;ray.y*=span/c.width;
  }
  return ray;
 });
 const point=(r,f)=>({x:Math.round(r.x*f*1000)/1000,y:Math.round(r.y*f*1000)/1000});
 // Start inside the reserved core. Extend a ray only if both incident
 // triangles remain clear. A centimetre margin keeps adjacent towns apart.
 const ring=rays.map(r=>point(r,Math.min(1,(half-.02)/Math.max(Math.abs(r.x),Math.abs(r.y)))));
 for(const [i,r] of rays.entries()){
  const fits=q=>clear(ring[(i+n-1)%n],q)&&clear(q,ring[(i+1)%n]);
  let lo=0,hi=1;
  if(fits(point(r,1)))lo=1;
  else while((hi-lo)*Math.max(Math.abs(r.x),Math.abs(r.y))>.005){
   const mid=(lo+hi)/2;
   if(fits(point(r,mid)))lo=mid;else hi=mid;
  }
  const setback=lo<1?1-.09*draw('shore'+i):1;
  const q=point(r,Math.max(0,lo*setback-.02/Math.max(Math.abs(r.x),Math.abs(r.y))));
  if(fits(q))ring[i]=q;
 }
 for(const [i,q] of ring.entries()){
  if(!clear(q,ring[(i+1)%n],true))throw Error('Settlement extends beyond its surveyed ground.');
 }
 for(const j of used)occupied.add(j);
 const round=t=>Math.round(t*1000)/1000||0;
 const outer=ring.map(q=>({x:round(c.x+q.x),y:round(c.y+q.y)}));
 const reach=Math.max(...ring.flatMap(q=>[Math.abs(q.x),Math.abs(q.y)]));
 return {outer,reach};
}

// Meeting wavefronts provide actual level approaches between neighboring
// centers. Retain a minimum spanning forest of those candidate corridors.
function corridors(grid,centers){
 const {sites,cols}=grid,owner=[],prev=[],dist=[],queue=[],edges=new Map();
 const xy=i=>[sites[i].x,sites[i].y];
 for(const c of centers){queue.push(c.i);owner[c.i]=c.id;dist[c.i]=0;}
 for(let k=0;k<queue.length;k++){
  const i=queue[k];
  for(const j of [i-cols,i+cols,i%cols?i-1:-1,i%cols<cols-1?i+1:-1]){
   if(sites[j]?.patch!==sites[i].patch)continue;
   if(!owner[j]){owner[j]=owner[i];prev[j]=i;dist[j]=dist[i]+1;queue.push(j);}
   else if(owner[i]<owner[j]){
    const key=owner[i]+'-'+owner[j],cost=dist[i]+dist[j]+1;
    if(!edges.has(key)||edges.get(key).cost>cost)edges.set(key,{i,j,cost});
   }
  }
 }
 const parent=centers.map((_,k)=>k);
 parent.push(centers.length);
 function root(n){while(parent[n]!==n){parent[n]=parent[parent[n]];n=parent[n];}return n;}
 function trace(i){const path=[];for(;i!==undefined;i=prev[i])path.push(xy(i));return path;}
 const links=[];
 for(const {i,j} of [...edges.values()].sort((a,b)=>a.cost-b.cost||a.i-b.i)){
  const from=owner[i],to=owner[j],a=root(from),b=root(to);
  if(a===b)continue;
  parent[b]=a;
  links.push({from,to,kind:'level',points:[...trace(i).reverse(),...trace(j)]});
 }
 // A separate component has no proven level approach. A dotted chord
 // records a relationship only, never a claim that a crossing fits.
 for(const c of centers)if(root(c.id)!==root(1)){
  parent[root(c.id)]=root(1);
  links.push({from:1,to:c.id,kind:'unresolved',points:[xy(centers[0].i),xy(c.i)]});
 }
 return links;
}

export function nwPlanSettlements(base,p,preferHigh=true,tune={}){
 const source=JSON.parse(new TextDecoder().decode(base.bytes)),initial=source.project.world;
 const grid=nwGreatSurvey(base),{centers,requested}=reserve(grid,p.regionPlan,NW_LIMITS.entities-initial.entities.length,preferHigh,nwNaturalRelief(p.form)||['frontier','canyons','valleys','ridges','basins'].includes(p.form),tune);
 const pipeline=nwStartGeneration('landscape',p);
 function admit(list){
  const allocation={...initial.allocation.namespaces[0]};
  const entities=initial.entities.slice();
  for(const {outer} of list){
   entities.push({kind:'settlement',id:'e:'+allocation.namespace+':'+(++allocation.highWater),
    geometry:{kind:'area',z:0,polygons:[{outer,holes:[]}]},payload:{},origin:'generated'});
  }
  const world={...initial,entities,allocation:{...initial.allocation,namespaces:[allocation]}};
  return pipeline.admit({...source,project:{...source.project,world}});
 }
 let fit,lo=1,hi=centers.length;
 while(lo<=hi){
  const n=hi===centers.length?hi:Math.floor((lo+hi)/2);
  try{fit={...admit(centers.slice(0,n)),n};lo=n+1;}
  catch(e){if(!nwDiagnosticCodeIs(e,'RESOURCE_EXHAUSTED'))throw e;hi=n-1;}
 }
 if(!fit)throw Error('The native work budget cannot admit any settlement reserves.');
 const reason=fit.n<centers.length?'Native validation work budget reached.':requested>fit.n?
  (fit.n===grid.counts.clear?'No more clear survey squares.':'Native map capacity reached.'):'';
 centers.length=fit.n;
 const regionPlan={requested,centers,links:corridors(grid,centers),spacing:grid.size,reason};
 return {...base,bytes:fit.bytes,planning:fit.planning,plan:fit.view.plan,recipe:p,
  summary:{...base.summary,regionPlan,seeds:{...base.summary.seeds,civilization:p.regionPlan.seed}}};
}
