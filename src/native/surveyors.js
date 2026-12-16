// RU-07. Subdivide in station coordinates, then recover unused shoulders
// inside the admitted district after every driveway and open lot is known.
import {nwClassifyOccupiedArea,nwGeometryPolygonsContact,nwGeometryPathHitsPolygons} from './engine/world-geometry.js';

const divisions={balanced:'Balanced frontage',narrow:'Narrow rows',broad:'Broad plots'};
export function nwPlotRecipe(q,base){
 const fields=['division','street','contrast','corners','setback','alignment','fill'];
 const whole=(v,lo,hi)=>Number.isInteger(v)&&!Object.is(v,-0)&&v>=lo&&v<=hi;
 if(!base.homes||!q||typeof q!=='object'||Array.isArray(q)||Object.keys(q).length!==fields.length||
  !fields.every(k=>Object.hasOwn(q,k))||typeof q.division!=='string'||!Object.hasOwn(divisions,q.division)||
  typeof q.corners!=='boolean'||!whole(q.setback,1,5)||!['street','contrast','alignment','fill'].every(k=>whole(q[k],0,100)))
  throw Error('Choose a frontage plan, a 1–5 m setback and whole percentages from 0 to 100 with home lots enabled.');
 return Object.freeze({...q});
}

function lotNoise(seed,x,y){
 let h=seed^Math.imul(Math.round(x*100),73856093)^Math.imul(Math.round(y*100),19349663);
 h=Math.imul(h^(h>>>16),0x7feb352d);h=Math.imul(h^(h>>>15),0x846ca68b);
 return ((h^(h>>>16))>>>0)/4294967296;
}

export function nwFrontageCuts(q,seed,segment,sign,from,to,preferred,minWidth,m){
 const {a,ux,uy}=segment,noise=x=>lotNoise(seed+sign,a.x+ux*x,a.y+uy*x);
 const low=Math.max(6.4,minWidth*.84),span=preferred-low;
 const bias={narrow:0,balanced:.58,broad:1}[q.division];
 const desired=x=>Math.round(10*(low+span*Math.max(0,Math.min(1.35,bias+(noise(x)-.5)*q.contrast*.014))))/10;
 const cuts=[];
 // First tile the usable frontage, sharing the remainder between neighbors.
 // Offset probes can recover fragmented strips beside clipped site edges.
 const length=to-from+low;
 let cursor=0;
 while(length-cursor>=low-1e-6){
  m.spend();
  let width=Math.min(desired(from+cursor),length-cursor);
  if(length-cursor-width<low+.35)width=Math.min(length-cursor,preferred*1.35);
  cuts.push({x:from+cursor+(width-low)/2,width,rank:5});
  cursor+=width+.35;
 }
 const steps=Math.max(1,Math.ceil((to-from)/1.6));
 for(let j=0;j<=steps&&from<=to;j++){
  const x=from+(to-from)*j/steps,width=desired(x);
  cuts.push({x,width,rank:0});
  if(width>low+.25)cuts.push({x,width:low,rank:-3});
 }
 return cuts;
}

export function nwPlotCorner(r,s,x,width){
 const i=r.segments.indexOf(s),start=x<=s.len-x;
 if(Math.min(x,s.len-x)>width*.8+3)return null;
 const neighbor=r.segments[i+(start?-1:1)];
 if(neighbor){
  if(Math.abs(neighbor.ux*s.uy-neighbor.uy*s.ux)<.04)return null;
  return {kind:'bend',start};
 }
 return (start?r.startCorner:r.endCorner)?{kind:'junction',start}:null;
}

export function nwSurveyCandidate(c,q,d,sign,corner,rank,seed){
 const noise=lotNoise(seed,c.entry.x,c.entry.y);
 const setback=Math.min(q.setback,c.depth-5.6);
 const delta=setback-1.2;
 c.entry={x:c.entry.x-Math.sin(c.rotation)*delta||0,y:c.entry.y+Math.cos(c.rotation)*delta||0};
 c.path[0]={...c.entry,z:0};c.pathLength+=delta;
 const side=corner?(corner.start?1:-1)*sign:0;
 const turn=(100-q.alignment)*.0015*(side||noise*2-1);
 // Keep both terminal normals exact. The door moves laterally while
 // the projected setback and station stay fixed.
 if(turn){
  const ox=Math.cos(c.rotation),oy=Math.sin(c.rotation),shift=Math.tan(turn);
  const elbow={x:c.entry.x+oy||0,y:c.entry.y-ox||0,z:0};
  c.entry={x:c.entry.x-ox*shift||0,y:c.entry.y-oy*shift||0};
  c.path=[{...c.entry,z:0},elbow,c.path[1]];
  c.pathLength+=1/Math.cos(turn)-1;
 }
 c.survey={q,d,corner:corner?.kind??null,side,setback,turn};
 // At high influence prefer short paths and the wider serving road.
 const pressure=(q.street-50)/50;
 c.score+=rank+pressure*(c.r.width*.8-c.pathLength*.7)+(q.corners&&corner?5:0);
 c.score+=q.division==='narrow'?-1.6*c.width:q.division==='broad'?c.width:0;
}

// Rotate around the door. Scale every wall against both side clearances,
// the clipped front corner and the rear line. Decorative wings on estates
// retain their dedicated fitting rules and never enter this function.
export function nwFitSurveyHome(c,outer,holes){
 const {q,turn,setback}=c.survey,cos=Math.cos(turn),sin=Math.sin(turn);
 let scale=1.22;
 for(const ring of [outer,...holes])for(const v of ring){
  const x=Math.abs(v.x*cos-v.y*sin),y=v.x*sin+v.y*cos;
  if(x>0)scale=Math.min(scale,(c.width/2-.6-Math.abs(Math.tan(turn)))/x);
  if(y>0)scale=Math.min(scale,(c.depth-setback-.65)/y);
  if(y<0)scale=Math.min(scale,(setback-.55)/-y);
 }
 scale*=.65+.0035*q.fill;
 for(const ring of [outer,...holes])for(const v of ring){v.x=v.x*scale||0;v.y=v.y*scale||0;}
 const theta=c.rotation+turn;
 c.rotation=Math.atan2(Math.sin(theta),Math.cos(theta))||0;
 c.survey.footprint=area(outer)-holes.reduce((n,h)=>n+area(h),0);
}
function area(ps){
 const a=ps[0];
 return Math.abs(ps.reduce((sum,p,i)=>{
  const b=ps[(i+1)%ps.length];
  return sum+(p.x-a.x)*(b.y-a.y)-(p.y-a.y)*(b.x-a.x);
 },0))/2;
}

export function nwFinishPlots(taken,vacant,districts,scope,roads,m){
 const lots=[],others=[...taken,...vacant];
 for(const c of taken){
  if(!c.survey)continue;
  const {q,d,corner,side,setback,turn,footprint}=c.survey;
  const [a,b,z,t]=c.parcel[0].outer;
  const u={x:(b.x-a.x)/c.width,y:(b.y-a.y)/c.width};
  const move=(v,x,y)=>({x:v.x+x*u.x-y*u.y||0,y:v.y+x*u.y+y*u.x||0});
  const front=q.corners&&side?side===1?[move(a,0,.45),move(a,1,0),b]:[a,move(b,-1,0),move(b,0,.45)]:[a,b];
  const clear=parcel=>{
   if(nwClassifyOccupiedArea(parcel,[d.polygon],m)!=='contained'||scope?.inside&&!scope.inside(parcel,m))return false;
   if(scope&&!scope.clear({...c,parcel},m))return false;
   for(const other of others)if(other!==c&&(nwGeometryPolygonsContact(parcel,other.parcel,m)||
    other.path&&nwGeometryPathHitsPolygons(other.path,.5,parcel,m)))return false;
   for(const r of roads)if(nwGeometryPathHitsPolygons(r.points,r.width/2,parcel,m))return false;
   return true;
  };
  // Search each back corner independently. The original rectangular
  // building envelope stays inside every outward extension.
  let left=t,right=z;
  for(const direction of [1,-1]){
   const v=direction===1?z:t;
   const reach=Math.min(5,c.width*.4)*(side===direction&&q.corners?1.25:1);
   for(const [out,back] of [[reach,3],[reach,0],[0,3],[1,.75],[.55,0],[0,.65]]){
    const w=move(v,direction*out,back);
    const ring=[...front,direction===1?w:right,direction===-1?w:left];
    if(clear([{outer:ring,holes:[]}])){if(direction===1)right=w;else left=w;break;}
   }
  }
  const plot=[...front,right,left];
  c.parcel[0].outer=plot;
  lots.push({district:districts.indexOf(d),plot,entry:c.entry,path:c.path,width:c.width,
   setback,angle:turn*180/Math.PI||0,corner,area:area(plot),footprint,gain:area(plot)-c.width*c.depth});
 }
 return lots;
}
export function nwPlotReport(lots){
 if(!lots.length)return 'No ordinary lots fit beside the reserved plots.';
 const widths=lots.map(l=>l.width);
 return lots.length+' surveyed · '+Math.min(...widths).toFixed(1)+'–'+Math.max(...widths).toFixed(1)+' m widths · '+
  lots.filter(l=>l.corner).length+' near bends or junctions · '+Math.round(lots.reduce((s,l)=>s+l.gain,0))+' m² beyond rectangular lots';
}
export function nwDrawPlots(ctx,lots,cam,w,h){
 if(!lots)return;
 ctx.save();
 const xy=v=>[w/2+(v.x-cam.x)*cam.zoom,h/2-(v.y-cam.y)*cam.zoom];
 for(const lot of lots){
  ctx.strokeStyle=lot.corner?'#9b4619':'#0f6262';ctx.lineWidth=2;
  ctx.beginPath();for(const v of lot.plot)ctx.lineTo(...xy(v));ctx.closePath();ctx.stroke();
  ctx.strokeStyle='#8b5806';ctx.beginPath();for(const v of lot.path)ctx.lineTo(...xy(v));ctx.stroke();
 }
 ctx.restore();
}

export function nwPlotPanel(side,make,select,prefix,change){
 const id=k=>prefix+'-'+k;
 const division=select(side,id('division'),'The Royal Surveyors',[['off','Existing parcels'],...Object.entries(divisions)]);
 const box=make(side,'div',id('plot-settings'));
 const fields={};
 for(const [k,label,value] of [['street','Street influence',60],['contrast','Lot contrast',70],['setback','Front setback · 1–5 m',2],['alignment','Road alignment',90],['fill','Building fill',80]]){
  const e=make(make(box,'label',null,label+(k==='setback'?'':' · 0–100')),'input',id('plot-'+k));
  e.type='number';e.min=k==='setback'?1:0;e.max=k==='setback'?5:100;e.step=1;e.oninput=()=>change(false);
  fields[k]={e,value};
 }
 const label=make(box,'label',null,null,'check'),corners=make(label,'input',id('plot-corners'));
 corners.type='checkbox';label.append('Favor and clip corners');
 make(box,'p',null,'Ordinary plots only. Shallow lots reduce the setback. Inspect districts for teal lots, rust corners and gold entrances.','hint');
 function load(q){
  division.value=q?.division??'off';box.hidden=!q;corners.checked=q?.corners??true;
  for(const [k,{e,value}] of Object.entries(fields))e.value=q?.[k]??value;
 }
 load();
 division.onchange=()=>{box.hidden=division.value==='off';change(!box.hidden);};
 corners.onchange=()=>change(false);
 return {load,read:()=>division.value==='off'?{}:{plots:{division:division.value,corners:corners.checked,
  ...Object.fromEntries(Object.entries(fields).map(([k,{e}])=>[k,e.valueAsNumber]))}}};
}

export function nwPlotLabel(lot,index,count){
 return 'Lot '+(index+1)+' of '+count+(lot.corner?' · '+lot.corner:'')+' · '+lot.width.toFixed(1)+' m wide · '+
  lot.setback.toFixed(1)+' m setback · '+Math.round(lot.area)+' m² · '+Math.round(lot.footprint*100/lot.area)+'% built';
}
