// The regional survey owns the lot and frontage. Feed that same entrance
// frame to the town architects, then publish ordinary editable records.
import {nwArchitectHouse,nwPropertyRecord,nwArchitectCanvas} from './grand-architects.js';
import {nwCivilDistricts,nwCivilSite} from './civilized-world.js';
import {NW_HILL_LORDS} from './hill-lords.js';
import {nwPropertyGround,nwGreatEstate} from './great-estates.js';
import {NW_ESTATE_GUILDS,NW_ESTATE_WINGS,nwDiversityWord} from './engine/town-generator.js';
import {nwPosePoint} from './engine/world-pose.js';
import {nwGeometryPointLocation,nwGeometryPolygonsContact,nwRoadSegmentLength} from './engine/world-geometry.js';
import {nwCreateStructureMeter} from './engine/world-structure.js';
import {nwAppearanceDocumentCapabilities} from './engine/preview-host.js';

export function nwRuralPlot(s,draw,compact=false){
 const width=compact?2*Math.max(...s.outer.map(v=>v.x))+1.25:16+draw('holding-width')*11;
 const depth=compact?Math.max(...s.outer.map(v=>v.y))+2:19+draw('holding-depth')*12;
 const local=[[-width/2,-1.2],[width/2,-1.2],[width/2,depth-1.2],[-width/2,depth-1.2]].map(([x,y])=>({x,y}));
 const outer=local.map(q=>nwPosePoint(q,s.transform));
 return {...s,outer:local,plot:[{outer,holes:[]}],width,depth};
}

// Give each ward a consistent character. Central market streets and
// peripheral holdings draw from the existing district trade/roof rules.
export function nwWorldDistricts(city,p){
 const districts=new Map(),seed=p.regionPlan.seed;
 const wards=city.refill?[city.refill.area]:city.plan.areas.filter(a=>a.kind==='region').filter(a=>!city.summary.towns?.wards.includes(a.id)).sort((a,b)=>+a.id.split(':').at(-1)-b.id.split(':').at(-1));
 let at=0;
 for(const row of city.summary.local.rows){
  const c=city.summary.regionPlan.centers[row.center-1];
  const group=wards.slice(at,at+row.districts);at+=row.districts;
  const distance=a=>{
   const ring=a.polygons[0].outer;
   return Math.hypot(...['x','y'].map(k=>ring.reduce((n,q)=>n+q[k],0)/ring.length-c[k]));
  };
  group.sort((a,b)=>distance(a)-distance(b));
  for(const [i,a] of group.entries()){
   const roll=nwDiversityWord(seed,'buildings','ward-'+row.center,i+'')%100;
   const d=i===0&&group.length>1?{quarter:'commercial'}:
    distance(a)>c.width*.34?{satellite:true}:
    roll<25?{quarter:'workshop'}:roll<40?{quarter:'commercial'}:
    roll<52?{heart:{kind:'castle'}}:{};
   const core=i===0&&c.purpose;
   const use=core&&(c.hub||['Waterfront','Crossroads'].includes(c.purpose))?{quarter:'commercial'}:
    core&&c.purpose==='Farming'?{satellite:true}:core&&c.purpose==='Highland'?{quarter:'workshop'}:d;
   const entry={...use,height:c.height};
   if(p.formatVersion===27){
    const ring=a.polygons[0].outer;
    const mean=k=>ring.reduce((n,v)=>n+v[k],0)/ring.length;
    const mid={x:mean('x'),y:mean('y')};
    Object.assign(entry,{mid,radius:Math.max(...ring.map(v=>Math.hypot(v.x-mid.x,v.y-mid.y))),center:c.id,core:i===0,roll});
   }
   districts.set(a.id,entry);
  }
 }
 if(p.formatVersion===27)nwCivilDistricts(city,districts);
 const prefs=city.refill?.settings;
 if(prefs)for(const d of districts.values())d.preferences=prefs;
 return districts;
}

export function nwWorldProperty(s,districts,p,civic=null){
 const m=nwCreateStructureMeter(),base=p.regionPlan.architecture;
 let d=s.owner?districts.get(s.owner):{satellite:true};
 if((p.formatVersion===27||d?.preferences)&&s.owner){
  s.local??=nwCivilSite(s,d,p);
  d=s.local;
  if(base.charter||base.pack)d={district:d.district,height:d.height};
 }
 const q=civic?{...base,family:civic.family,trade:civic.trade,share:base.share?100:0}:base;
 // A keep can fall back to a manor, a cloister to a chapel. The
 // ordinary trade planners still own compact sites and charter overrides.
 const alias=q.trade==='keep'?'manor':q.trade==='abbey'?'temple':null;
 const seed=p.regionPlan.buildingSeed,recipe={seed,architecture:alias?{...q,trade:alias}:q};
 const c={entry:s.transform,rotation:s.transform.rotation,width:s.width,depth:s.depth,parcel:s.plot};
 const normal=nwArchitectHouse(c,d,recipe,s.index,m);
 const trade=c.design.trade;
 // A great estate needs a full service yard. Reserve the whole holding
 // before fitting wings. Never trim the user's already surveyed parcel.
 let grand,kind=trade;
 if(alias&&trade===alias)kind=q.trade;
 else if(q.trade==='auto'&&d.height>0){
  if(trade==='manor')kind='keep';
  if(trade==='temple')kind='abbey';
 }
 if(trade&&q.stage===3&&q.family==='auto'&&q.layout==='auto'&&!q.pack&&!q.charter&&c.width>=14&&c.depth>=17){
  const candidate={...c,parcel:structuredClone(s.plot)};
  grand=nwGreatEstate(candidate,kind,seed+s.index);
 }
 function fits(shape){
  const members=[];
  for(const part of [shape,...shape.wings]){
   const outer=part.outer.map(pt=>nwPosePoint(pt,s.transform)),polys=[{outer,holes:[]}];
   if(!outer.every(v=>nwGeometryPointLocation(v,s.plot,m)==='inside')||
      members.some(ps=>nwGeometryPolygonsContact(ps,polys,m)))return false;
   members.push(polys);
  }
  return true;
 }
 const shape=grand&&fits(grand)?grand:fits(normal)?normal:null;
 if(!shape)return null;
 const record=nwPropertyRecord(c,d,q,null,shape.wings);
 if(shape===grand){record.family=kind+' estate';record.trade=kind;}
 if(d.material&&base.material==='auto')record.material=civic?.material??d.material;
 if(d.profile&&base.profile==='auto')record.profile=civic?'hipped':d.profile;
 if(civic){
  shape.height=civic.height;
  return {shape,record,civic:civic.title,label:q.labels?civic.title:null,grand:false};
 }
 const label=q.labels&&trade?(shape===grand?NW_HILL_LORDS[kind]:NW_ESTATE_GUILDS[trade].title):null;
 return {shape,record,label,grand:shape===grand};
}

export function nwWorldLot(s,lot,parcelId){
 const [a,b,c,d]=lot.polygons[0].outer;
 const width=Math.min(nwRoadSegmentLength(a,b),nwRoadSegmentLength(c,d))-.01;
 const angle=s.transform.rotation;
 const depth=-(d.x-a.x)*Math.sin(angle)+(d.y-a.y)*Math.cos(angle)-.01;
 const front=s.path[1],offset=1.85;
 const entry={x:front.x-offset*Math.sin(angle)||0,y:front.y+offset*Math.cos(angle)||0,z:0};
 return {...s,plot:lot.polygons,parcelId,width,depth,transform:{...entry,rotation:angle},path:[entry,front]};
}

export function nwWorldWing(wing,id,transform,labels){
 const mid=k=>{
  const v=wing.outer.map(q=>q[k]);
  return (Math.min(...v)+Math.max(...v))/2;
 };
 const x=mid('x'),y=mid('y'),outer=wing.outer.map(q=>({x:q.x-x||0,y:q.y-y||0}));
 const pose={...nwPosePoint({x,y},transform),rotation:transform.rotation,z:0};
 const label=NW_ESTATE_WINGS[wing.key]?.[0]??wing.key[0].toUpperCase()+wing.key.slice(1);
 return {kind:'building',origin:'generated',id,geometry:{kind:'localArea',polygons:[{outer,holes:[]}],transform:pose},
  payload:{functionalClass:'decorative',height:wing.height,ports:[],...(labels?{label}:{})}};
}

export function nwPropertyDocument(source,world,rows){
 const project={...source.project,world};
 const properties=rows.map(r=>r.record),wings=properties.reduce((n,r)=>n+r.auxiliaries.length,0);
 const canvas=nwArchitectCanvas(project,{properties,wings},source.canvas);
 for(const r of rows){
  if(!r.record.auxiliaries.length)continue;
  const {color}=nwPropertyGround(r.members,r.plot,{kind:r.record.trade,road:r.road.width},nwCreateStructureMeter());
  canvas.objects.push({targetId:r.parcelId,settings:{surfaces:{'ground.parcel':{color,variation:1}}}});
 }
 return nwAppearanceDocumentCapabilities({...source,project,canvas},nwCreateStructureMeter());
}
