// RU-03. Local estimates on admitted plans. No writes, RNG or save fields.
import {nwGeometryWorldPolygons,nwRoadCentreline,nwGeometryPolygonsContact,nwGeometryPathHitsPolygons,nwGeometryPointLocation} from './engine/world-geometry.js';
import {nwSurveyTerrain} from './topography.js';
import {nwPlanningBlocks} from './planning-ground.js';
import {nwCreateStructureMeter,NW_LIMITS} from './engine/world-structure.js';

export function nwSurveyWindow(bounds,center=null,size=null){
 const b=bounds,span=Math.max(b.maxX-b.minX,b.maxY-b.minY);
 const step=size??Math.max(10,Math.ceil(span/22)),half=12*step;
 const axis=v=>Math.max(-NW_LIMITS.coordinate,Math.min(NW_LIMITS.coordinate-2*half,Math.round(v)-half));
 return {x:axis(center?.x??(b.minX+b.maxX)/2),y:axis(center?.y??(b.minY+b.maxY)/2),size:step,cols:24,rows:24};
}

export function nwSurveySuitability(project,window,m=nwCreateStructureMeter()){
 const blocked=nwPlanningBlocks(project.world);
 const s=nwSurveyTerrain(project,window,m,null,blocked);
 return nwSiteRatings(s,m);
}

export function nwSiteRatings(s,m){
 const {cols,rows,size,cells,patches}=s;
 // Local room within two steps along each axis. Only count connected,
 // equal-support land. A narrow pass is worth preserving as a corridor.
 const relief=Math.max(1,...patches.map(p=>Math.abs(p.heightMm)));
 const sites=cells.map((c,i)=>{
  m.spend();
  if(c.kind!=='clear')return null;
  const u=i%cols,v=Math.floor(i/cols);
  let room=0;
  for(let y=Math.max(0,v-2);y<=Math.min(rows-1,v+2);y++)
   for(let x=Math.max(0,u-2);x<=Math.min(cols-1,u+2);x++){
    m.spend();if(cells[y*cols+x].patch===c.patch)room++;
   }
  const water=c.waterSteps===null?0:c.waterSteps===1?1:Math.max(0,9-c.waterSteps);
  const reach=c.roadSteps===null?0:Math.max(0,16-2*c.roadSteps);
  const space=Math.min(15,patches[c.patch].sites);
  const setback=Math.min(4,c.rimSteps??4)*3;
  const center=room*2+space+water+reach+setback-(c.pass?18:0);
  const growth=c.roadSteps===null?null:center+Math.round(60/c.roadSteps);
  const high=c.heightMm>0?center+Math.round(40*c.heightMm/relief):null;
  return Object.freeze({high,i,x:c.x+size/2,y:c.y+size/2,center,growth,room,space,water,reach,setback});
 });
 function shortlist(key){
  const distance=a=>Math.hypot(a.x-s.x-cols*size/2,a.y-s.y-rows*size/2);
  const ranked=sites.filter(a=>a&&a[key]!==null).sort((a,b)=>b[key]-a[key]||distance(a)-distance(b)||a.i-b.i);
  const best=[];
  for(const a of ranked){
   m.spend();
   if(best.every(b=>Math.hypot(a.x-b.x,a.y-b.y)>=4*size))best.push(a);
   if(best.length===3)break;
  }
  return Object.freeze(best);
 }
 return Object.freeze({...s,sites:Object.freeze(sites),centers:shortlist('center'),upland:shortlist('high'),expansion:shortlist('growth')});
}

// Stable legacy preference weights on the common survey grid.
export function nwFrontageScore(c,p,patch,x,y){
 const mode=p.siting;
 const height=c.heightMm/1000,ratio=height/(p.rise*p.levels);
 const water=c.waterSteps??30,rim=c.rimSteps??20;
 const bias={lowland:-ratio,highland:ratio,defensive:ratio+.7/rim,waterfront:4/(1+water),
  valley:-ratio+.04*Math.min(6,rim),mountainside:1-2*Math.abs(Math.abs(ratio)-.5),
  summit:3*ratio,distributed:0}[mode];
 // Vary nearby frontage choices without overriding the siting preference.
 let variety=0;
 if(p.civilizationSeed!==undefined){
  let h=p.civilizationSeed^Math.imul(c.x,73856093)^Math.imul(c.y,19349663);
  h=Math.imul(h^(h>>>16),0x45d9f3b);
  variety=((h^(h>>>16))>>>0)/4294967296*5;
 }
 return variety+100*bias+Math.min(patch.sites,p.target,40)*.7+Math.min(4,rim)+8/(1+water)-Math.hypot(c.x+5-x,c.y+5-y)/8;
}

// Shared 24 × 24 inspector. The atlas supplies archived surveys to this view.
export function nwShowSurvey(root,make,id,load){
 const actions=make(root,'div',null,null,'row');
 const canvas=make(root,'canvas',id+'-grid'),summary=make(root,'p',id+'-summary');
 canvas.width=canvas.height=576;
 canvas.style.cssText='width:100%;height:auto;cursor:crosshair;display:block;touch-action:auto';
 canvas.setAttribute('aria-label','Land survey. North is up. Choose a square to inspect it.');
 const info=make(root,'p',id+'-site'),picks=make(root,'div',null,null,'row');
 info.setAttribute('aria-live','polite');
 const controls=make(root,'div',null,null,'row');
 const button=(parent,key,text,fn)=>{
  const b=make(parent,'button',id+'-'+key,text);b.type='button';b.onclick=fn;return b;
 };
 let data,selected,mode='centers';
 function inspect(i){
  selected=i;
  const {cells,sites,patches,size}=data,c=cells[i],a=sites[i],ctx=canvas.getContext('2d');
  const left=j=>j%24*24,top=j=>552-Math.floor(j/24)*24;
  const key={centers:'center',upland:'high',expansion:'growth'}[mode];
  for(const [j,q] of cells.entries()){
   const value=sites[j]?.[key];
   ctx.fillStyle=q.water?'#4085a4':q.rim?'#a76c44':q.reserved?'#957488':q.road?'#edd49b':
    q.kind==='occupied'?'#58615f':value==null?'#e8e4d4':value>=(key==='growth'?130:85)?'#17604e':value>=65?'#72ac83':'#c5dbad';
   ctx.fillRect(left(j),top(j),24,24);
   ctx.strokeStyle='#ffffff33';ctx.lineWidth=1;ctx.strokeRect(left(j),top(j),24,24);
  }
  ctx.textAlign='center';ctx.font='bold 18px sans-serif';
  data[mode].forEach(({i:j},n)=>{
   ctx.fillStyle='#132f2b';ctx.fillRect(left(j),top(j),24,24);
   ctx.fillStyle='#fff5d4';ctx.fillText(String(n+1),left(j)+12,top(j)+18);
  });
  ctx.lineWidth=3;ctx.strokeStyle='#ffbd3c';ctx.strokeRect(left(i)+1.5,top(i)+1.5,21,21);
  const at='('+ (c.x+size/2)+', '+(c.y+size/2)+') · ';
   const runs=data.ramps.filter(r=>r.from===i||r.to===i).map(r=>r.mode+' '+Math.round(r.grade*100)+'%');
  const reasons=[c.water&&'water',c.rim&&'elevation edge',c.reserved&&'reserved',c.road&&'road',c.occupied&&!c.reserved&&'occupied'].filter(Boolean);
  const steps=n=>n===null?'none in range':n+' steps';
  info.textContent=at+(a?(a[key]===null?(mode==='upland'?'At or below zero':'No eligible road reach'):'Score '+a[key])+' · '+c.heightMm/1000+' m elevation · '+a.room+' nearby open squares · '+patches[c.patch].sites+' connected · road '+steps(c.roadSteps)+' · water '+steps(c.waterSteps)+' · rim '+steps(c.rimSteps)+(c.pass?' · narrow pass':'')+(runs.length?' · possible ramp '+runs.join(', '):''):'Excluded · '+reasons.join(' · '));
 }
 function show(next){
  mode=next;
  const best=data[mode];
  summary.textContent=(mode==='centers'?'Centers':mode==='upland'?'High ground':'Expansion')+' · '+data.size+' m squares · '+data.counts.clear+' clear · '+data.served+' with road reach · '+data.ramps.length+' possible ramp runs'+(best.length?'':' · No candidates');
  picks.replaceChildren();
  best.forEach(({i},n)=>button(picks,'pick'+n,'Site '+(n+1),()=>inspect(i)));
  inspect(best[0]?.i??300);
 }
 function refresh(point){
  try{data=load(point);}
  catch(error){
   if(!data)throw error;
   info.textContent='Cannot survey that window. The previous survey is still shown.';return;
  }
  show(mode);
 }
 button(actions,'centers','Centers',()=>show('centers'));
 button(actions,'high','High ground',()=>show('upland'));
 button(actions,'growth','Expansion',()=>show('expansion'));
 canvas.onclick=e=>{
  const r=canvas.getBoundingClientRect(),cell=t=>Math.max(0,Math.min(23,Math.floor(t*24)));
  inspect(cell((e.clientX-r.left)/r.width)+24*(23-cell((e.clientY-r.top)/r.height)));
 };
 if(load.detail){
  button(controls,'local','Inspect 240 m',()=>{
   const c=data.cells[selected];refresh({x:c.x+data.size/2,y:c.y+data.size/2});
  });
  button(controls,'reset','Overview',()=>refresh(null));
 }
 make(root,'p',null,'Darker green ranks higher. Blue marks water, rust marks edges, mauve marks reserves, gold marks roads and gray marks occupation. Cream falls outside the selected criteria. Select a square for details.');
 make(root,'p',null,'Screening only. Steps follow grid axes. Centers favor open ground near water and roads. Expansion requires same-level reach to a public road. High ground favors elevated sites. Regions are reserved. Check actual access and fit before building.');
 refresh(null);
}

// Fixed world drafts only. Reserved polygons are single simple shells,
// parents first. Work in metres, keep support identity even at equal heights.
export function nwRoyalSurvey(q,rows){
 const vx=q.spanX/2,vy=q.spanY/2;
 let x=vx,y=vy;
 for(const e of rows)for(const p of e.geometry.polygons[0].outer){
  x=Math.max(x,Math.abs(p.x));y=Math.max(y,Math.abs(p.y));
 }
 let pitch=24;
 const span=v=>2*(Math.ceil(v/pitch)+1);
 while(span(x)*span(y)>65536)pitch+=2;
 const w=span(x),h=span(y),n=w*h,r=pitch/2;
 const xy=i=>({x:(i%w-w/2)*pitch+r,y:(Math.floor(i/w)-h/2)*pitch+r});
 const support=new Int32Array(n),flags=new Uint8Array(n);
 const rim=1,water=2,built=4,road=8,outside=16;
 const levels=[{name:'Valley floor',height:0,type:'valley'}],ids=[];
 const parents=new Set(rows.map(e=>e.parent));
 // Mark every tile touched, including tangencies. Clip to each row's
 // expanded strip before taking horizontal bounds for a thick segment.
 function line(a,b,bit,pad=0){
  if(a.y>b.y)[a,b]=[b,a];
  const at=t=>a.x+(b.x-a.x)*Math.max(0,Math.min(1,(t-a.y)/(b.y-a.y)));
  for(let j=Math.max(0,Math.ceil((a.y-pad)/pitch)+h/2-1);j<h&&j<=Math.floor((b.y+pad)/pitch)+h/2;j++){
   const top=(j-h/2)*pitch;
   const l=a.y===b.y?a.x:at(top-pad),u=a.y===b.y?b.x:at(top+pitch+pad);
   const last=Math.min(w-1,Math.floor((Math.max(l,u)+pad)/pitch)+w/2);
   for(let k=Math.max(0,Math.ceil((Math.min(l,u)-pad)/pitch)+w/2-1);k<=last;k++)flags[j*w+k]|=bit;
  }
 }
 function fill(ring,bit,id){
  const cuts=new Map();
  for(let k=0;k<ring.length;k++){
   let a=ring[k],b=ring[(k+1)%ring.length];
   line(a,b,bit);
   if(a.y>b.y)[a,b]=[b,a];
   for(let j=Math.ceil((a.y-r)/pitch)+h/2;j<h&&(j-h/2)*pitch+r<b.y;j++){
    if(j<0)continue;
    if(!cuts.has(j))cuts.set(j,[]);
    cuts.get(j).push(a.x+(b.x-a.x)*((j-h/2)*pitch+r-a.y)/(b.y-a.y));
   }
  }
  for(const [j,list] of cuts){
   list.sort((a,b)=>a-b);
   for(let t=0;t<list.length;t+=2){
    for(let k=Math.max(0,Math.ceil((list[t]-r)/pitch)+w/2);k<w&&(k-w/2)*pitch+r<list[t+1];k++){
     if(bit===rim)support[j*w+k]=id;
     else flags[j*w+k]|=bit;
    }
   }
  }
 }
 for(const [i,e] of rows.entries()){
  const band=e.kind==='terrainBand';
  if(band){
   const height=(e.parent==null?0:levels[ids[e.parent]].height)+e.payload.deltaMm/1000;
   ids[i]=levels.push({name:e.payload.name,height,type:height<0?'depression':parents.has(i)?'terrace':'summit'})-1;
  }
  fill(e.geometry.polygons[0].outer,band?rim:water,ids[i]);
 }
 for(let i=0;i<n;i++){
  const p=xy(i);
  if(!support[i]&&(Math.abs(p.x)+r>vx||Math.abs(p.y)+r>vy))flags[i]|=outside;
 }
 const neighbours=i=>[i-w,i+w,i%w?i-1:-1,(i+1)%w?i+1:-1];
 function rank(mask,after){
  const sites=[],counts=levels.map(l=>({...l,slots:0})),seen=new Uint8Array(n);
  const distance=new Int32Array(n).fill(-1),origin=new Int32Array(n),queue=[];
  let wet=0,cliff=0,occupied=0,slots=0;
  for(let i=0;i<n;i++){
   const f=mask[i];
   if(!(f&outside)){
    if(f&water)wet++;
    else if(f&rim)cliff++;
    else if(f&(built|road))occupied++;
   }
   if(f){seen[i]=1;}
   if(after?(f&road)&&!(f&water):!f&&!support[i]){
    distance[i]=0;origin[i]=i;queue.push(i);
   }
  }
  // A dry approach can cross a contour or the apron outside the valley.
  // This is a distance screen. Ramps and turns still require route proof.
  for(let j=0;j<queue.length;j++){
   const i=queue[j];
   for(const k of neighbours(i))if(distance[k]===-1&&!(mask[k]&(water|built))){
    distance[k]=distance[i]+pitch;origin[k]=origin[i];queue.push(k);
   }
  }
  for(let start=0;start<n;start++){
   if(seen[start])continue;
   const id=support[start],level=levels[id],cells=[start];
   let entry=-1,minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity;
   seen[start]=1;
   for(let j=0;j<cells.length;j++){
    const i=cells[j],p=xy(i);
    minX=Math.min(minX,p.x);minY=Math.min(minY,p.y);maxX=Math.max(maxX,p.x);maxY=Math.max(maxY,p.y);
    if(distance[i]>=0&&(entry<0||distance[i]<distance[entry]))entry=i;
    for(const k of neighbours(i))if(!seen[k]&&support[k]===id){seen[k]=1;cells.push(k);}
   }
   const count=cells.length,dx=maxX-minX+pitch,dy=maxY-minY+pitch;
   slots+=count;counts[id].slots+=count;
   const approach=entry<0?null:{from:xy(origin[entry]),to:xy(entry),distance:distance[entry],run:Math.ceil(Math.abs(level.height)/.12)};
   const cost=approach?Math.max(approach.distance,approach.run):Infinity;
   const score=count*(.5+.5*count*pitch*pitch/(dx*dy))/(1+cost/500);
   sites.push({...level,id,score,approach,center:{x:(minX+maxX)/2,y:(minY+maxY)/2},span:Math.max(dx,dy),cells:cells.map(xy)});
  }
  sites.sort((a,b)=>b.score-a.score||b.cells.length-a.cells.length);
  return {slots,wet,cliff,occupied,levels:counts,sites};
 }
 const before=rank(flags,false);
 return {before,finish(world){
  const map=new Map(world.entities.map(e=>[e.id,e]));
  for(const e of world.entities){
   if(e.kind==='building'||e.kind==='parcel'){
    for(const p of nwGeometryWorldPolygons(e,nwCreateStructureMeter()))fill(p.outer,built);
   }else if(e.kind==='junction')line(e.geometry.position,e.geometry.position,built);
   else if(e.kind==='road'||e.kind==='accessPath'){
    const path=e.kind==='road'?nwRoadCentreline(e,map):e.geometry.points;
    for(let i=1;i<path.length;i++)line(path[i-1],path[i],e.kind==='road'?road:built,e.payload.width/2);
   }
  }
  return {pitch,samples:n,before,after:rank(flags,true)};
 }};
}

// RGEO-06E. A local, read-only query over the admitted world. Grid cells
// propose centers. Only native polygon and corridor tests accept a fit.
export const NW_MICRO_LOTS=Object.freeze({cottage:[8,6],house:[12,9],estate:[18,12]});
export function nwMicroSurvey(world,land,center,phase='after',kind='cottage',coarse=null){
 if(!Object.hasOwn(NW_MICRO_LOTS,kind)||!['before','after'].includes(phase)||
    ![center.x,center.y].every(v=>Number.isFinite(v)&&Math.abs(v)<NW_LIMITS.coordinate-200))throw Error('Invalid local survey.');
 const m=nwCreateStructureMeter(),[length,width]=NW_MICRO_LOTS[kind];
 const size=160,x0=Math.round(center.x)-80,y0=Math.round(center.y)-80;
 const entities=new Map(world.entities.map(e=>[e.id,e])),areas=[],lines=[],edges=[];
 const children=new Set(world.entities.filter(e=>e.kind==='terrainBand').map(e=>e.payload.parentId));
 const valley={id:null,height:0,type:'valley',name:'Valley floor',depth:0};
 const overlaps=(b,x,y,r)=>b.left<=x+r&&b.right>=x-r&&b.low<=y+r&&b.high>=y-r;
 function segment(a,b,r,tag){
  // Shared by every candidate center in this survey. Keep division
  // (including the zero-length junction case) and tie order unchanged.
  const dx=b.x-a.x,dy=b.y-a.y;
  const category=tag==='terrainBand'?1:tag==='road'?2:tag==='waterBody'?3:0;
  const edge={a,b,r,tag,category,ax:a.x,ay:a.y,dx,dy,squared:dx*dx+dy*dy||1,left:Math.min(a.x,b.x)-r,right:Math.max(a.x,b.x)+r,low:Math.min(a.y,b.y)-r,high:Math.max(a.y,b.y)+r};
  if(overlaps(edge,x0+80,y0+80,180))edges.push(edge);
  return edge;
 }
 for(const e of world.entities){
  m.spend();
  const band=e.kind==='terrainBand',water=e.kind==='waterBody';
  if(phase==='before'&&!band&&!water)continue;
  if(e.kind==='road'||e.kind==='accessPath'||e.kind==='junction'){
   const points=e.kind==='road'?nwRoadCentreline(e,entities):e.kind==='junction'?[e.geometry.position,e.geometry.position]:e.geometry.points;
   for(let i=1;i<points.length;i++){
    const edge=segment(points[i-1],points[i],e.kind==='junction'?0:e.payload.width/2,e.kind);
    if(overlaps(edge,x0+80,y0+80,80))lines.push(edge);
   }
  }else if(band||water||e.kind==='building'||e.kind==='parcel'){
   let support=null;
   if(band){
    let height=0,depth=0;
    for(let b=e;b;b=entities.get(b.payload.parentId)){m.spend();height+=b.payload.deltaMm/1000;depth++;}
    support={id:e.id,height,depth,name:e.payload.name,type:height<0?'depression':children.has(e.id)?'terrace':'summit'};
   }
   for(const p of nwGeometryWorldPolygons(e,m)){
    const rings=[p.outer,...p.holes],xs=p.outer.map(t=>t.x),ys=p.outer.map(t=>t.y);
    const area={support,rings,crossings:new Map(),shape:[p],left:Math.min(...xs),right:Math.max(...xs),low:Math.min(...ys),high:Math.max(...ys)};
    if(!overlaps(area,x0+80,y0+80,180))continue;
    for(const ring of rings)for(let i=0;i<ring.length;i++)segment(ring[i],ring[(i+1)%ring.length],0,e.kind);
    if(overlaps(area,x0+80,y0+80,80))areas.push(area);
   }
  }
 }
 // Clip against a square expanded by corridor radius. Conservative at
 // corners. A boundary entirely inside a cell also forces refinement.
 function touches(e,x,y,r){
  if(!overlaps(e,x,y,r))return false;
  let lo=0,hi=1;
  for(const [v,start,d] of [[x,e.a.x,e.b.x-e.a.x],[y,e.a.y,e.b.y-e.a.y]]){
   if(!d)continue;
   const t=(v-start)/d,k=(r+e.r+1e-8)/Math.abs(d);
   lo=Math.max(lo,t-k);hi=Math.min(hi,t+k);
  }
  return lo<=hi;
 }
 const cells=[],labels=new Int32Array(size*size).fill(-1),counts={20:0,10:0,5:0,2:0};
 let samples=0;
 function visit(x,y,n,near,local){
  samples++;
  const v={x:x+n/2,y:y+n/2},r=n/2;
  const border=near.filter(e=>touches(e,v.x,v.y,r+4));
  const hit=border.some(e=>touches(e,v.x,v.y,r));
  const outside=Math.abs(v.x)+r>land.spanX/2||Math.abs(v.y)+r>land.spanY/2;
  let support=valley,blocked=false;
  if(!hit){
   for(const b of local){
    if(!overlaps(b,v.x,v.y,0))continue;
    // No boundary crosses this tile. Scan the center for parity.
    let inside=false;
    for(const ring of b.rings)m.spend(ring.length);
    // Cells on one scanline use the same crossing coordinates. Retain
    // strict comparisons at vertices, hole parity and the full ring charge.
    let xs=b.crossings.get(v.y);
    if(!xs){
     xs=[];
     for(const ring of b.rings)for(let i=0,j=ring.length-1;i<ring.length;j=i++){
      const a=ring[j],p=ring[i];
      if((a.y>v.y)!==(p.y>v.y))xs.push(a.x+(v.y-a.y)*(p.x-a.x)/(p.y-a.y));
     }
     b.crossings.set(v.y,xs);
    }
    for(const x of xs)if(v.x<x)inside=!inside;
    if(!inside)continue;
    if(!b.support){blocked=true;break;}
    if(b.support.depth>support.depth)support=b.support;
   }
   if(blocked)return;
  }
  const cut=outside&&!support.depth;
  if(!hit&&cut&&(Math.abs(v.x)-r>=land.spanX/2||Math.abs(v.y)-r>=land.spanY/2))return;
  if(n>=10&&(border.length||cut)){
   const step=n===20?10:hit||cut?2:5;
   for(let i=0;i<n;i+=step)for(let j=0;j<n;j+=step)visit(x+i,y+j,step,border,local);
   return;
  }
  if(hit||cut)return;
  const id=cells.length;
  cells.push({...v,n,support});counts[n]++;
  for(let j=y-y0;j<y-y0+n;j++)labels.fill(id,j*size+x-x0,j*size+x-x0+n);
 }
 for(let y=y0;y<y0+size;y+=20)for(let x=x0;x<x0+size;x+=20)
  visit(x,y,20,edges,areas.filter(b=>overlaps(b,x+10,y+10,10)));
 // A one-metre ownership index joins unlike resolutions by shared
 // edge length. No diagonal joins or merging unrelated level surfaces.
 const groups=[],seen=new Set(),anchors=new Set();
 // Compare against actual coarse sample centers, including the wider
 // pitch used for large maps. This is local evidence, never a global count.
 if(coarse)for(const site of coarse.sites)for(const p of site.cells){
  const u=Math.floor(p.x-x0),v=Math.floor(p.y-y0);
  if(u<0||v<0||u>=size||v>=size)continue;
  const k=labels[v*size+u];
  if(k>=0&&cells[k].support.height===site.height)anchors.add(k);
 }
 for(let id=0;id<cells.length;id++){
  if(seen.has(id))continue;
  const component=[id],support=cells[id].support;
  seen.add(id);
  function join(x,y){
   if(x<0||y<0||x>=size||y>=size)return;
   const k=labels[y*size+x];
   if(k>=0&&!seen.has(k)&&cells[k].support===support){seen.add(k);component.push(k);}
  }
  let area=0;
  for(const k of component){
   const {x,y,n}=cells[k],u=x-x0-n/2,v=y-y0-n/2;
   area+=n*n;
   for(let i=0;i<n;i++){join(u-1,v+i);join(u+n,v+i);join(u+i,v-1);join(u+i,v+n);}
  }
  if(area>=width*length)groups.push({...support,area,coarse:coarse?component.some(k=>anchors.has(k)):null,cells:component.map(k=>cells[k]),fits:[]});
 }
 function exact(p,ring,id){
  const shape=[{outer:ring,holes:[]}],r=Math.hypot(length,width)/2+1e-6;
  if(ring.some(v=>v.x<x0||v.x>x0+size||v.y<y0||v.y>y0+size||
   (id===null&&(Math.abs(v.x)>land.spanX/2||Math.abs(v.y)>land.spanY/2))))return false;
  let found=valley;
  for(const b of areas){
   if(!overlaps(b,p.x,p.y,r))continue;
   if(!b.support){if(nwGeometryPolygonsContact(shape,b.shape,m))return false;continue;}
   if(nwGeometryPointLocation(p,b.shape,m)==='inside'&&b.support.depth>found.depth)found=b.support;
   for(const rim of b.rings)if(nwGeometryPathHitsPolygons([...rim,rim[0]],0,shape,m))return false;
  }
  if(found.id!==id)return false;
  for(const e of lines)if(overlaps(e,p.x,p.y,r)){
   if(e.tag==='junction'?nwGeometryPointLocation(e.a,shape,m)!=='outside':nwGeometryPathHitsPolygons([e.a,e.b],e.r,shape,m))return false;
  }
  return true;
 }
 // Favor centers with space for the short dimension. Use the actual
 // nearby rim tangent so curved ledges can yield several orientations.
 let attempts=0;
 const sites=[],accepted=[];
 // Nearness scores saturate at 80 m. Distant buildings cannot affect a
 // probe with a half diagonal under 11 m. Cache local edge lists.
 const bins=new Map();
 function distance(e,px,py){
  const x=px-e.ax,y=py-e.ay;
  const t=Math.max(0,Math.min(1,(x*e.dx+y*e.dy)/e.squared));
  return Math.sqrt((x-t*e.dx)**2+(y-t*e.dy)**2)-e.r;
 }
 function search(p){
  const x=Math.floor(p.x/20)*20+10,y=Math.floor(p.y/20)*20+10,key=x+','+y;
  let bin=bins.get(key);
  if(!bin){
   m.spend(edges.length+1);
   const list=edges.filter(e=>overlaps(e,x,y,e.category?90:28));
   // Distance to a segment changes by at most the displacement. Across
   // this bin the gap to the nearest edge of the same kind can shrink
   // by at most 2 * hypot(10,10). Preserve ties and original scan order.
   const nearest=[Infinity,Infinity,Infinity,Infinity];
   const distances=list.map(e=>{
    const d=distance(e,x,y);
    nearest[e.category]=Math.min(nearest[e.category],d);
    return d;
   });
   bin={charge:list.length+1,edges:list.filter((e,i)=>distances[i]<=nearest[e.category]+29)};
   bins.set(key,bin);
  }
  return bin;
 }
 for(const g of groups){
  const choices=[];
  const centers=g.cells.slice();
  // Also probe shared seams. Two 2 m cells can straddle the only usable
  // centerline of a 14 m ledge with a 12 m wide footprint.
  if(width>=9)for(const p of g.cells){
   if(p.n!==2)continue;
   const k=(p.y-y0)*size+p.x-x0;
   for(const i of [k+1,k+size]){
    const q=cells[labels[i]];
    if(q?.support===p.support&&q.n===2&&Math.abs(q.x-p.x)+Math.abs(q.y-p.y)===2)
     centers.push({x:(p.x+q.x)/2,y:(p.y+q.y)/2});
   }
  }
  for(const p of centers){
   let clearance=Infinity,road=Infinity,water=Infinity,cliff=Infinity,tangent=0,streetAngle=0;
   const nearby=search(p);m.spend(nearby.charge);
   for(const e of nearby.edges){
    const d=distance(e,p.x,p.y),dx=e.dx,dy=e.dy;
    if(d<=width/2){clearance=d;break;}
    if(d<clearance){clearance=d;tangent=Math.atan2(dy,dx);}
    if(e.category===1)cliff=Math.min(d,cliff);
    if(e.category===3)water=Math.min(d,water);
    if(e.category===2&&d<road){road=d;streetAngle=Math.atan2(dy,dx);}
   }
   if(clearance<=width/2)continue;
   const near=d=>Math.max(0,1-d/80);
   const score=near(road)*3+near(water)*2+near(cliff)*2+Math.min(1,clearance/length);
   const radius=Math.min(18,clearance,80-Math.abs(p.x-x0-80),80-Math.abs(p.y-y0-80),
    g.id===null?Math.min(land.spanX/2-Math.abs(p.x),land.spanY/2-Math.abs(p.y)):Infinity);
   choices.push({x:p.x,y:p.y,score,clearance,radius,tangent,road,water,cliff,streetAngle});
  }
  choices.sort((a,b)=>b.score-a.score);
  let probes=0;
  for(const p of choices){
   if(g.fits.length>=8||probes>=32||attempts>=512)break;
   if(g.fits.some(f=>Math.hypot(f.x-p.x,f.y-p.y)<width))continue;
   for(const angle of new Set([p.tangent,0,Math.PI/2,p.tangent+Math.PI/2])){
    if(probes>=32||attempts>=512)break;
    attempts++;probes++;
    const c=Math.cos(angle),s=Math.sin(angle);
    const ring=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>({
     x:p.x+(u*length*c-v*width*s)/2||0,y:p.y+(u*length*s+v*width*c)/2||0}));
    const box=[{outer:ring,holes:[]}];
    if(accepted.some(f=>Math.abs(p.x-f.x)<=length+width&&Math.abs(p.y-f.y)<=length+width&&
       nwGeometryPolygonsContact(box,[{outer:f.ring,holes:[]}],m)))continue;
    if(!exact(p,ring,g.id))continue;
    // Facing length is only a projection parallel to the nearest road.
    const t=angle-p.streetAngle;
    const frontage=p.road<=80?length*Math.abs(Math.cos(t))+width*Math.abs(Math.sin(t)):null;
    const fit={...p,ring,angle,frontage};
    accepted.push(fit);g.fits.push(fit);break;
   }
  }
  if(!g.fits.length)continue;
  g.score=g.fits[0].score+Math.min(1,g.fits.length/6);
  g.cells=g.cells.map(({x,y,n})=>({x,y,n}));
  sites.push(g);
 }
 sites.sort((a,b)=>b.score-a.score);
 return {x:x0+80,y:y0+80,size,phase,kind,counts,samples,attempts,limited:attempts===512,sites,work:m.snapshot().spent};
}
