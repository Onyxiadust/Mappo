// RU-03. Local estimates on admitted plans. No writes, RNG or save fields.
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
