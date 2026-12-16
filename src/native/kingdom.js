import {nwApproachMiss} from './kings-roads.js';
import {nwSiteRatings,nwFrontageScore} from './land-survey.js';
export const nwHeartTypes={
 market:['Market','Favors broad streets and nearby trade.'],
 crossroads:['Crossroads','Draws development toward busy junctions.'],
 green:['Village green','Leaves room around a central gathering place.'],
 temple:['Religious center','Groups homes around a small inner precinct.'],
 hall:['Administrative center','Favors a compact public core.'],
 castle:['Castle','Reserves a broader inner precinct where space allows.']
};

// RU-04. Match town anchor units and pin orientation. No recipe fields are
// attached to map entities. The native parcel, structure and entrance persist.
export const nwHeartBuildings=Object.freeze({market:'merchant',castle:'keep',temple:'temple',hall:'manor',crossroads:'inn',green:null});
export function nwKingdomRecipe(hearts,p){
 const whole=(n,min,max)=>Number.isInteger(n)&&!Object.is(n,-0)&&n>=min&&n<=max;
 if(!p.homes||!Array.isArray(hearts)||!whole(hearts.length,1,3)||hearts.length>p.target)
  throw Error('Choose one to three hearts, with at least one planning square per heart and home lots enabled.');
 const rows=Array.from(hearts,h=>{
  if(!h||typeof h!=='object'||Object.keys(h).length!==3||!['kind','position','strength'].every(k=>Object.hasOwn(h,k))||
   typeof h.kind!=='string'||!Object.hasOwn(nwHeartTypes,h.kind)||!whole(h.strength,25,200)||
   h.position!==null&&(!Array.isArray(h.position)||h.position.length!==2||![...h.position].every(n=>whole(n,0,100))))
   throw Error('Check the heart type, influence (25–200) and whole map percentages (0–100).');
  return Object.freeze({kind:h.kind,strength:h.strength,position:h.position&&Object.freeze([...h.position])});
 });
 if(rows.filter(h=>h.kind!=='green').length+(p.estates??0)>p.homes)
  throw Error('Increase the property count to include civic buildings and estates.');
 return Object.freeze(rows);
}

export function nwKingdomFrontage(fronts,survey,access,allowed,road,p,x,y,m){
 const {sites}=nwSiteRatings(survey,m);
 const patches=new Map();
 for(const [i,c] of survey.cells.entries()){
  if(!sites[i]||allowed&&!allowed.has(c))continue;
  if(!patches.has(c.patch))patches.set(c.patch,[]);
  const patch=patches.get(c.patch);
  patch.push(c);
  if(!access.has(c))continue;
  const at=(dx,dy)=>survey.cells[i+dx+dy*survey.cols];
  let roads=0;
  for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){
   if(i%survey.cols+dx>=0&&i%survey.cols+dx<survey.cols&&at(dx,dy)?.road)roads++;
  }
  fronts.push({seed:c,site:sites[i],patch,road,roads,base:nwFrontageScore(c,p,survey.patches[c.patch],x,y)});
 }
}

// Try pinned hearts first. Every candidate touches a specific dry road
// approach. Grow within its connected patch and reserve a one-cell buffer.
export function nwChooseHearts(fronts,p,m,grow,boundary,used){
 const chosen=[],key=c=>c.x+','+c.y;
 const range=k=>fronts.reduce(([lo,hi],o)=>[Math.min(lo,o.site[k]),Math.max(hi,o.site[k])],[Infinity,-Infinity]);
 const [west,east]=range('x'),[south,north]=range('y');
 const order=[...p.hearts.entries()].sort(([i,a],[j,b])=>Number(!a.position)-Number(!b.position)||i-j);
 let left=p.target,total=p.hearts.reduce((v,h)=>v+h.strength,0);
 for(const [index,h] of order){
  const focus=h.position&&{x:west+(east-west)*h.position[0]/100,y:north-(north-south)*h.position[1]/100};
  function score({site:s,seed:c,road,base,roads}){
   const relief=c.heightMm/(1000*p.rise*p.levels),width=road.payload.width;
   const bias={market:7*width+120/(1+(c.waterSteps??30)),castle:180*relief+(c.defensive?12:0),
    crossroads:roads*7,temple:85*relief+2*s.setback,hall:width*4+s.room,green:3*s.room+2*s.setback}[h.kind];
   const distance=focus?Math.hypot(s.x-focus.x,s.y-focus.y):0;
   const separation=chosen.reduce((best,d)=>Math.min(best,Math.hypot(s.x-d.center.x,s.y-d.center.y)),100);
   return s.center+bias+base*.25+.4*separation-distance*10;
  }
  const wanted=Math.min(40,left-(order.length-chosen.length-1),Math.max(1,Math.round(left*h.strength/total)));
  const ranked=[];
  for(const f of fronts){
   m.spend();
   if(p.frontage&&p.frontage[index]!==f.road.id)continue;
   if(!used.has(key(f.seed)))ranked.push({f,score:score(f)});
  }
  ranked.sort((a,b)=>b.score-a.score);
  let best=null;
  for(const {f} of ranked.slice(0,12)){
   const cells=grow(f.seed,f.patch.filter(c=>!used.has(key(c))),m,false).slice(0,wanted);
   if(!best||cells.length>best.cells.length)best={f,cells};
   if(cells.length>=Math.min(12,wanted))break;
  }
  if(!best)throw nwApproachMiss('No separate dry frontage for heart '+(index+1)+'. Try fewer hearts or a longer route.');
  const {cells,f:{site,seed,road}}=best;
  for(const c of cells)for(const x of [-10,0,10])for(const y of [-10,0,10])used.add((c.x+x)+','+(c.y+y));
  const water=Math.min(...cells.map(c=>c.waterSteps??Infinity));
  chosen.push({heart:{...h,index},center:{x:site.x,y:site.y},height:seed.heightMm/1000,sites:cells.length,
   polygon:boundary(cells),approach:road.payload.width,waterSteps:Number.isFinite(water)?water:null,role:nwHeartTypes[h.kind][0]});
  left-=cells.length;total-=h.strength;
 }
 return chosen.sort((a,b)=>a.heart.index-b.heart.index);
}

export function nwHeartPanel(side,make,select,prefix,change){
 const count=select(side,prefix+'-hearts','Settlement hearts',[['0','Off'],['1','One heart'],['2','Two hearts'],['3','Three hearts']]);
 const box=make(side,'div',prefix+'-heart-panel');
 make(box,'p',null,'Each heart guides a district. Civic buildings count toward properties alongside any estates. A village green reserves an open plot. Positions snap to eligible frontage.','hint');
 const roles=['Trading hall near broad streets or water','Inn near busy approaches','Open village green','Temple on quiet ground','Civic hall on open frontage','Keep on high ground'];
 const controls=['market','castle','temple'].map((type,i)=>{
  const panel=make(box,'div'),id=prefix+'-heart-'+i;
  const kind=select(panel,id+'-kind','Heart '+(i+1),Object.entries(nwHeartTypes).map(([k,v])=>[k,v[0]]));
  kind.value=type;
  const note=make(panel,'p',null,null,'hint');
  const power=make(make(panel,'label',null,'Influence · 25–200'),'input',id+'-strength');
  power.type='number';power.min=25;power.max=200;power.value=100;
  const pin=select(panel,id+'-pin','Position',[['auto','Automatic'],['pin','Map percentages']]);
  const pair=make(panel,'div',null,null,'grid');
  const coords=['From west %','From north %'].map((text,j)=>{
   const e=make(make(pair,'label',null,text),'input',id+'-'+j);
   e.type='number';e.min=0;e.max=100;e.value=50;return e;
  });
  for(const e of [power,...coords])e.oninput=()=>change();
  kind.onchange=pin.onchange=()=>{sync();change();};
  return {panel,kind,power,pin,pair,coords,note,type};
 });
 function sync(){
  box.hidden=!Number(count.value);
  controls.forEach((r,i)=>{
   r.panel.hidden=i>=Number(count.value);r.pair.hidden=r.pin.value==='auto';
   r.note.textContent=roles[r.kind.selectedIndex];
  });
 }
 count.onchange=()=>{sync();change(Number(count.value));};
 sync();
 return {
  read(){
   return controls.slice(0,Number(count.value)).map(r=>({kind:r.kind.value,strength:r.power.valueAsNumber,
    position:r.pin.value==='auto'?null:r.coords.map(c=>c.valueAsNumber)}));
  },
  load(rows=[]){
   count.value=String(rows.length);
   controls.forEach((r,i)=>{
    const h=rows[i];
    r.kind.value=h?.kind??r.type;r.power.value=h?.strength??100;r.pin.value=h?.position?'pin':'auto';
    r.coords.forEach((e,k)=>{e.value=h?.position?.[k]??50;});
   });
   sync();
  }
 };
}

export function nwHeartReport(settlement,terraces){
 return terraces.hearts.map(h=>{
  const districts=settlement.districts.map((d,i)=>d.influence===h.index?i+1:0).filter(Boolean);
  return (h.index+1)+' '+nwHeartTypes[h.kind][0]+' · '+h.height+' m · districts '+districts.join(', ');
 }).join(' / ');
}

export function nwDrawHearts(ctx,settlement,terraces,camera,w,h){
 if(!terraces?.hearts)return;
 const ink=['#954314','#095d61','#604289'];
 const xy=v=>[w/2+(v.x-camera.x)*camera.zoom,h/2-(v.y-camera.y)*camera.zoom];
 ctx.save();
 function ring(points,color,fill){
  ctx.beginPath();
  for(const v of points)ctx.lineTo(...xy(v));
  ctx.closePath();ctx.strokeStyle=color;ctx.lineWidth=3;ctx.stroke();
  if(fill){ctx.fillStyle=color+'23';ctx.fill();}
 }
 for(const d of settlement.districts)ring(d.polygon.outer,ink[d.influence],true);
 for(const heart of terraces.hearts){
  const color=ink[heart.index],points=heart.plot.map(xy);
  ring(heart.plot,color,false);
  const x=points.reduce((a,b)=>a+b[0],0)/points.length,y=Math.min(...points.map(p=>p[1]))-18;
  ctx.beginPath();ctx.arc(x,y,16,0,2*Math.PI);ctx.fillStyle=color;ctx.fill();
  ctx.strokeStyle='#fff7de';ctx.stroke();ctx.fillStyle='#fff7de';ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.font='bold 19px system-ui';ctx.fillText(String(heart.index+1),x,y);
 }
 ctx.restore();
}
