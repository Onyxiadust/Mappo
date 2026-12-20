// Regional architecture is a reading of the existing survey. Keep its
// lot order and street stations, including on partial-density rerolls.
import {nwHeartBuildings} from './kingdom.js';
import {nwDiversityWord} from './engine/town-generator.js';

const styles={
 Waterfront:['merchant','tile','gabled',68,['merchant','merchant','inn'],['gallery','corner','paired']],
 Market:['merchant','tile','hipped',78,['merchant','inn','merchant'],['corner','yard','tee']],
 Workshop:['artisan','stone','gabled',48,['smithy','smithy','merchant'],['annex','ell','paired']],
 Highland:['artisan','slate','gabled',52,['smithy','inn','temple'],['stair','ell','splayed']],
 Religious:['residential','slate','hipped',72,['temple','temple','inn'],['court','cross','pavilion']],
 Noble:['noble','slate','hipped',94,['manor','manor','temple'],['hall','court','gallery']],
 Farming:['outskirts','thatch','gabled',32,['farm','farm','farm','inn'],['annex','ell','rectangle']],
 Residential:['residential','tile','gabled',55,['inn','merchant','temple'],['porch','offset','ell']]
};
function style(name){
 const [district,material,profile,wealth,trades,forms]=styles[name];
 return {name,district,material,profile,wealth,trades,forms};
}

// Measure the nearest bank from the actual entrance. Discard distant
// bounds first so river detail does not multiply work for inland towns.
function shoreline(plan){
 const edges=[];
 for(const a of plan.areas)if(a.kind==='waterBody')for(const p of a.polygons)for(const ring of [p.outer,...p.holes]){
  for(const [i,v] of ring.entries()){
   const b=ring[(i+1)%ring.length],dx=b.x-v.x,dy=b.y-v.y;
   edges.push({v,dx,dy,left:Math.min(v.x,b.x),right:Math.max(v.x,b.x),top:Math.max(v.y,b.y),bottom:Math.min(v.y,b.y)});
  }
 }
 return ({x,y},reach)=>{
  let best=reach;
  for(const {v,dx,dy,left,right,top,bottom} of edges){
   if(x<left-best||x>right+best||y<bottom-best||y>top+best)continue;
   const t=Math.max(0,Math.min(1,((x-v.x)*dx+(y-v.y)*dy)/(dx*dx+dy*dy||1)));
   best=Math.min(best,Math.hypot(x-v.x-t*dx,y-v.y-t*dy));
  }
  return best<reach?best:null;
 };
}

export function nwCivilDistricts(city,districts){
 const centers=city.summary.regionPlan.centers;
 const bank=shoreline(city.plan);
 for(const [id,d] of districts){
  const c=centers[d.center-1],near=bank(d.mid,d.radius);
  const use=near!==null?'Waterfront':d.core&&c.role==='Capital'?'Noble':
   d.core&&(c.hub||c.purpose==='Crossroads')?'Market':
   d.core&&c.purpose==='Farming'?'Farming':
   d.core&&c.height>0?'Highland':d.satellite&&c.purpose==='Farming'?'Farming':
   d.satellite&&c.height>0?'Highland':d.satellite&&d.roll<30?'Workshop':
   d.quarter==='workshop'?'Workshop':d.quarter==='commercial'?'Market':
   d.heart?'Noble':d.roll>=52&&d.roll<62?'Religious':c.height>0?'Highland':'Residential';
  districts.set(id,{...d,...style(use),bank,origin:c.identity?c:null});
 }
}

export function nwCivilSite(s,d,p){
 const prefs=d.preferences;
 if(prefs&&(prefs.type!=='auto'||prefs.commerce!==50||prefs.farms!==50)){
  // Relative weights leave room for housing even in a busy market town.
  const draw=k=>nwDiversityWord(p.regionPlan.buildingSeed,'buildings','local-'+s.index,k);
  const [normal,trade,farm]=({auto:['Residential',35,25],hamlet:['Residential',5,85],
   village:['Residential',20,55],town:['Workshop',65,15],city:['Noble',90,5]})[prefs.type];
  const market=trade*prefs.commerce/50,fields=farm*prefs.farms/50;
  const roll=draw('use')/4294967296*(55+market+fields);
  const theme=style(roll<fields?'Farming':roll<fields+market?'Market':normal);
  return {...d,...theme,wealth:prefs.wealth,preferred:theme.forms[draw('form')%theme.forms.length],
   bankDistance:d.bank?.(s.transform,s.depth*2)??null};
 }
 if(!d.bank)return prefs&&prefs.wealth!==50?{...d,wealth:prefs.wealth}:d;
 const shore=d.bank(s.transform,s.depth*2);
 let use=shore!==null?'Waterfront':d.name==='Waterfront'?'Residential':d.name;
 const c=d.origin;
 const radius=c?Math.hypot(s.transform.x-c.x,s.transform.y-c.y)/c.width:0;
 if(c&&shore===null){
  if(radius<.25)use=c.height?'Highland':c.identity==='Trading city'?'Market':c.satellite?'Residential':use;
  else if(radius>.4)use=c.height?'Highland':c.identity==='Farming village'?'Farming':s.road.width>=5?'Workshop':'Residential';
 }
 const local={...d,...style(use)};
 const draw=k=>nwDiversityWord(p.regionPlan.buildingSeed,'buildings','local-'+s.index,k);
 // A district specializes without forcing the same occupation onto
 // every side street. Homes share the precinct's local roof palette.
 const street=s.road.width>=5;
 const residential={Religious:72,Noble:38,Workshop:45,Market:35,Farming:24};
 if(!street&&draw('household')%100<(residential[use]??0)){
  const {material,profile}=local;
  Object.assign(local,style('Residential'),{material,profile});
 }
 if(street&&['Residential','Farming'].includes(use))Object.assign(local,style('Market'));
 local.wealth=Math.min(100,local.wealth+(c?radius<.25?12:radius>.4?-12:0:0)+(street?8:0)+draw('wealth')%17-8);
 local.preferred=local.forms[draw('form')%local.forms.length];
 if(prefs&&prefs.wealth!==50)local.wealth=prefs.wealth;
 local.bankDistance=shore;
 return local;
}

const civic={
 hall:['Town hall','hall','slate',14],
 castle:['Hill keep','court','stone',16],
 temple:['Temple','cross','slate',13],
 market:['Market hall','gallery','tile',10],
 quay:['Waterside exchange','paired','tile',11],
 crossroads:['Coaching inn','yard','thatch',9],
 guild:['Guildhall','tee','stone',10]
};

// Give a landmark a fitted principal building, never an overlay or a
// second claim on the parcel. Prefer roomy, accessible frontage.
export function nwCivicSites(sites,city,p,design){
 const q=p.regionPlan.architecture;
 if(q.charter||q.pack||q.family!=='auto'||q.trade!=='auto'||q.layout!=='auto')return;
 const groups=new Map();
 for(const s of sites){
  if(!groups.has(s.center))groups.set(s.center,[]);
  groups.get(s.center).push(s);
 }
 for(const [id,group] of groups){
  const c=city.summary.regionPlan.centers[id-1];
  const occupied=new Set(),used=new Set();
  function place(kind,where=()=>true){
   const [title,family,material,height]=civic[kind];
   const trade=nwHeartBuildings[kind]??(kind==='guild'?'smithy':'merchant');
   const score=s=>{
    const focus={hall:'Noble',castle:'Highland',market:'Market',crossroads:'Market'}[kind];
    const distance=Math.hypot(s.transform.x-c.x,s.transform.y-c.y);
    const access=s.road.width/Math.max(1,1+distance/c.width);
    return (focus===s.local.name?2:1)*s.width*s.depth*access/(1+(kind==='quay'?s.local.bankDistance/s.depth:0));
   };
   const options=group.filter(s=>!occupied.has(s)&&!used.has(s.owner)&&where(s)&&s.width>=6&&s.depth>=7)
    .sort((a,b)=>score(b)-score(a)||a.index-b.index);
   for(const s of options){
    const spec={title,family,material,height,trade,kind};
    const candidate=design(s,spec);
    if(!candidate)continue;
    s.design=candidate;occupied.add(s);used.add(s.owner);return;
   }
  }
  // Leave a household alongside public buildings in small communities.
  if(group.length<2)continue;
  const type=city.refill?.settings?.type;
  if(type&&type!=='auto'){
   if(type==='city')place('hall');
   if(type==='town')place('market');
   if(type==='village'&&group.length>=5)place('temple');
   continue;
  }
  if(c.identity==='Mountain fortress')place('castle');
  else if(c.identity==='Fishing village')place('quay',s=>s.local.bankDistance!==null);
  else if(c.identity&&c.satellite)place('crossroads',s=>s.road.width>=5);
  else if(c.role==='Capital')place('hall');
  else if(c.height>0&&c.hub)place('castle');
  else if(c.hub)place('market');
  else if(c.purpose==='Crossroads')place('crossroads');
  else if(c.height>0)place('temple');
  else if(c.town&&c.purpose==='Waterfront'&&!group.some(s=>s.local.bankDistance!==null))place('market');
  if(c.identity!=='Fishing village'&&occupied.size+1<group.length)place('quay',s=>s.local.bankDistance!==null);
  if(occupied.size+1<group.length)place('temple',s=>s.local.name==='Religious');
  if(occupied.size+1<group.length)place('guild',s=>s.local.name==='Workshop');
  if(occupied.size+1<group.length&&c.role==='Capital')place('market',s=>s.local.name==='Market');
 }
}
