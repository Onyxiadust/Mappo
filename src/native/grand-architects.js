// RU-08. Design in the main doorway frame. A property keeps its original
// public station, even when an imported outline replaces the main house.
import {nwMasonShape,nwDiversityWord,NW_ESTATE_GUILDS,NW_ESTATE_WINGS,nwBaseTownEngine} from './engine/town-generator.js';
import {nwEmptyCanvas} from './engine/world-canvas.js';
import {nwClassifyOccupiedArea,nwGeometryWorldPolygons,nwGeometryPolygonsContact} from './engine/world-geometry.js';

function nwArchitectDistrict(d){
 if(d.district)return d.district;
 if(d.satellite)return 'outskirts';
 if(d.heart?.kind==='castle')return 'noble';
 if(d.quarter==='workshop')return 'artisan';
 if(d.quarter==='commercial'||['market','crossroads'].includes(d.heart?.kind))return 'merchant';
 return 'residential';
}
function nwArchitectRuleFor(q,d){
 const key=q.family.startsWith('district:')?q.family.slice(9):nwArchitectDistrict(d);
 return {key,rule:q.charter?.[key]};
}
function nwArchitectRoofFor(q,d){
 const {key,rule}=nwArchitectRuleFor(q,d);
 const material=rule?.material??q.material,profile=rule?.profile??q.profile;
 return {district:key,material:material==='auto'?({merchant:'tile',artisan:'stone',noble:'slate',outskirts:'thatch'}[key]??'tile'):material,
  profile:profile==='auto'?(['noble','residential'].includes(key)?'hipped':'gabled'):profile};
}
const nwArchitectTradeMix={merchant:['merchant','inn'],artisan:['smithy','merchant'],residential:['inn','merchant','temple'],noble:['manor','temple'],outskirts:['farm','farm','inn']};
const nwArchitectForms={L:'ell',T:'tee',U:'yard',courtyard:'court',irregular:'stair'};
const nwArchitectRing=points=>points.map(([x,y])=>({x:x||0,y:y||0}));
const nwArchitectArea=loop=>Math.abs(loop.reduce((n,a,i)=>{const b=loop[(i+1)%loop.length];return n+a.x*b.y-a.y*b.x;},0))/2;

function nwArchitectOutbuildings(w,h,trade,layout,stage,mirror){
 const guild=NW_ESTATE_GUILDS[trade],gap=guild.gap;
 const wings=[],left=-w/2,right=w/2;
 const [,ww,wd]=NW_ESTATE_WINGS[guild.wing], [,sw,sd]=NW_ESTATE_WINGS[guild.store];
 // Reserve the yard for the completed plan from the first stage. Each
 // later stage appends to exactly the same main footprint and earlier wings.
 const depth=Math.max(wd,sd),main=h-depth-gap;
 function add(key,x,y,width,deep){
  if(mirror)x=-x-width;
  wings.push({key,height:NW_ESTATE_WINGS[key][3],outer:nwArchitectRing([[x,y],[x+width,y],[x+width,y+deep],[x,y+deep]])});
 }
 if(main<4.8||w<ww+.5){
  // A small holding can still take a store. Do not miniaturize a barn
  // or stable just to meet the requested number of buildings.
  const small=h-2.5-1.35;
  if(small<4.3||w<4.5)return null;
  add(guild.store,left,h-2.5,Math.min(3,sw),2.5);
  return {main:small,wings,layout:'ell'};
 }
 const paired=w>=ww+sw+gap;
 const enclosed=layout==='enclosed'&&paired&&main>=9.6;
 const second=enclosed&&main>=14.5;
 const line=main-(enclosed?4.6:0)-(second?4.5:0);
 const y=line+gap;
 add(guild.wing,left,y,ww,wd);
 if(paired&&layout!=='ell')add(guild.store,right-sw,y,sw,sd);
 if(second){
  add(guild.store,left,y+depth+1.55,sw,2.8);
  add(guild.store,right-sw,y+depth+1.55,sw,2.8);
 }
 if(enclosed){
  if(w>=14){
   const half=(w-2)/2;
   add(guild.wing,left,h-2.8,half,2.8);
   add(guild.store,1,h-2.8,half,2.8);
  }else{
   const across=Math.min(w-1,Math.max(ww,w*.68));
   add(guild.store,-across/2,h-2.8,across,2.8);
  }
 }
 if(layout==='ell'&&paired&&w>=ww+sw+gap+3)add(guild.store,left+ww+gap,y,sw,sd);
 const limit=stage===1?1:stage===2?2:6;
 return {main:line,wings:wings.slice(0,limit),layout:enclosed?'enclosed':paired&&layout!=='ell'?'yard':'ell'};
}

export function nwArchitectHouse(c,d,p,index,m){
 const q=p.architecture,{key,rule}=nwArchitectRuleFor(q,d);
 const size=(tag,n)=>{m.spend();return nwDiversityWord(p.seed,'buildings','terrain-'+index,tag)%n;};
 const mix=d.trades??nwArchitectTradeMix[key]??nwArchitectTradeMix.residential;
 const choice=rule&&rule.trade!=='inherit'?rule.trade:q.trade;
 const trade=choice==='auto'?mix[size('trade',mix.length)]:choice;
 const guild=NW_ESTATE_GUILDS[trade];
 const requested=size('compound',100)<(rule?.share??q.share);
 const layout=q.layout==='auto'?guild.layouts[size('layout',guild.layouts.length)]:q.layout;
 const turn=c.survey?.turn??0,setback=c.survey?.setback??1.2;
 const sin=Math.abs(Math.sin(turn)),cos=Math.cos(turn);
 const wealth=rule?.wealth??d.wealth??60;
 const fill=.65+.0035*(c.survey?.q.fill??85);
 // Inset all four edges in the rotated frame. Lateral shift at the
 // entrance is shared with the two-segment access solver.
 const width=c.width-1.25-2*Math.abs(Math.tan(turn)),height=c.depth-setback-.7;
 const h=Math.min(height,Math.max(4,(width-4.4)/(2*sin||.001)));
 const w=Math.min(width-2*sin*h,(setback-.45)*2/(sin||.001));
 const deep=Math.min(h,(height-w*.5*sin)/cos);
 const yard=requested?nwArchitectOutbuildings(w,deep,trade,layout,q.stage,size('mirror',2)):null;
 const mass=Math.min(1,fill*(.84+wealth*.003));
 const wide=Math.max(2.8,w*mass),depth=Math.max(3,(yard?.main??deep)*mass);
 const packDistrict=q.pack?.districts?.find(r=>r.id===key);
 const pick=packDistrict?.forms[size('district-form',packDistrict.forms.length)];
 const id=pick??(q.family.startsWith('pack:')?q.family.slice(5):null);
 const custom=id&&(q.pack?.forms?.find(r=>r.id===id)??nwBaseTownEngine.NW_TOWN_REGISTRY.forms[id]);
 const preferred=rule&&size('charter-family',100)<rule.weight;
 let family=preferred?rule.family:rule?'auto':custom?nwArchitectForms[custom.fit]??'auto':q.family;
 const state={};
 let shape;
 if(!rule&&custom?.fit==='outline'){
  const scale=points=>nwArchitectRing(points.map(([x,y])=>[(x-.5)*wide,y*depth]));
  const outer=scale(custom.outline);
  if(outer[0].x<=-.8&&outer[1].x>=.8){
   shape={outer,holes:(custom.holes??[]).map(scale)};
   state.mason={family:'pack:'+id,simplified:false};
  }else family='rectangle';
 }
 if(!shape){
  const theme=({merchant:'T',noble:'courtyard',artisan:'L',outskirts:'rectangle',residential:'U'})[key]??'L';
  if(!rule&&!custom&&family==='auto'&&d.preferred&&size('local-form',100)<q.complexity/2)family=d.preferred;
  if(!rule&&!custom&&family==='auto'&&requested&&size('trade-style',100)<45)family=guild.plans[size('guild-plan',guild.plans.length)];
  shape=nwMasonShape(state,{family,variety:q.variety,complexity:rule?.complexity??q.complexity},-wide/2,wide/2,depth,theme,size,nwArchitectRing,m);
  if(custom?.fit==='outline'&&!rule)state.mason.simplified=true;
 }
 c.rotation=Math.atan2(Math.sin(c.rotation+turn),Math.cos(c.rotation+turn))||0;
 const wings=yard?.wings??[];
 const footprint=nwArchitectArea(shape.outer)-shape.holes.reduce((n,r)=>n+nwArchitectArea(r),0);
 if(c.survey)c.survey.footprint=footprint+wings.reduce((n,v)=>n+nwArchitectArea(v.outer),0);
 c.design={...state.mason,trade:requested?trade:null,requested,layout:yard?.layout??null,footprint};
 return {...shape,height:Math.min(30,packDistrict?.height??3+Math.floor(wealth/20)+size('storeys',3)),wings};
}

export function nwRecordProperty(c,d,p,kind,wings,building,world){
 c.record=nwPropertyRecord(c,d,p.architecture,kind,wings);
 if(p.architecture.labels&&c.design?.trade&&!['merchant','smithy'].includes(c.design.trade)){
  const e=world.entities.find(v=>v.id===building);
  e.payload.label=NW_ESTATE_GUILDS[c.design.trade].main;
 }
}
export function nwPropertyRecord(c,d,q,kind,wings){
 return {...nwArchitectRoofFor(q,d),...(c.design??{family:kind,requested:false,simplified:false,layout:null,trade:null}),
  auxiliaries:wings.map(v=>v.key)};
}
export function nwArchitectureSummary(world,taken,districts,m){
 const rows=taken.filter(c=>c.record),buildings=world.entities.filter(e=>e.kind==='building');
 let n=buildings.length-rows.reduce((sum,c)=>sum+1+c.record.auxiliaries.length,0);
 const properties=[];
 for(const c of rows){
  const members=[];
  for(let i=0;i<=c.record.auxiliaries.length;i++){
   const e=buildings[n++],polygons=nwGeometryWorldPolygons(e,m);
   if(nwClassifyOccupiedArea(polygons,c.parcel,m)!=='contained'||members.some(ps=>nwGeometryPolygonsContact(ps,polygons,m)))
    throw Error('Building outside its parcel or touching another wing. Try a wider lot.');
   members.push(polygons);
  }
  properties.push({...c.record,plot:c.parcel[0].outer,zone:districts.indexOf(c.zone)});
 }
 const ordinary=properties.filter(r=>r.footprint);
 return {properties,families:[...new Set(ordinary.map(r=>r.family))],simplified:ordinary.filter(r=>r.simplified).length,
  requested:ordinary.filter(r=>r.requested).length,compounds:ordinary.filter(r=>r.auxiliaries.length).length,
  wings:properties.reduce((n,r)=>n+r.auxiliaries.length,0)};
}

export function nwArchitectCanvas(project,architecture,existing,estates){
 const ids=new Set(project.world.entities.map(e=>e.id));
 const canvas=existing?structuredClone(existing):nwEmptyCanvas();
 canvas.objects=canvas.objects.filter(r=>ids.has(r.targetId));
 if(architecture){
  const rows=architecture.properties,buildings=project.world.entities.filter(e=>e.kind==='building');
  let i=buildings.length-rows.length-architecture.wings;
  for(const r of rows)for(let j=0;j<=r.auxiliaries.length;j++){
   const e=buildings[i++];
   canvas.objects.push({targetId:e.id,settings:{generatedRoofFields:['profile','material','visualHeightMetres'],roof:{profile:r.profile,material:r.material,visualHeightMetres:Math.min(30,e.payload.height)}}});
  }
 }
 for(const e of estates??[]){
  if(!e.grounds)continue;
  const {start,color,profile,material}=e.grounds,entities=project.world.entities;
  canvas.objects.push({targetId:entities[start].id,settings:{surfaces:{'ground.parcel':{color,variation:1}}}});
  if(!architecture)for(let j=1;j<=1+e.auxiliaries.length;j++){
   const b=entities[start+j];
   canvas.objects.push({targetId:b.id,settings:{generatedRoofFields:['profile','material','visualHeightMetres'],roof:{profile,material,visualHeightMetres:b.payload.height}}});
  }
 }
 return canvas;
}
