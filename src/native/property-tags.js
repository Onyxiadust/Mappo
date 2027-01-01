// Use the generator's design once. Saved classifications survive changes to display text.
import {nwPropertyTags,nwCreateStructureMeter} from './engine/world-structure.js';
import {nwGeometryPointLocation} from './engine/world-geometry.js';
import {nwDiversityWord} from './engine/town-generator.js';

export function nwClassifyUse(label='',id=''){
  if(id&&/^workshop$/i.test(label.trim())){
   const n=Number(id.split(':').at(-1))>>>0;
   return ['smith','timber','textile','masonry','pottery'][nwDiversityWord(n,'parcels','craft','specialty')%5];
  }
 const rules=[
  ['palace',/\b(palace|castle|keep|royal court|throne court)\b/i],
  ['castle',/\b(fort|fortress|barracks|citadel|garrison|watchtower|outpost|military camp|army camp|encampment|training yard|archery range|drill yard|guardhouse|stockade|gatehouse|guard post|palisade)\b/i],
  ['temple',/\b(abbey|temple|church|chapel|cathedral|vestry|religious|shrine|monastery|cemetery|graveyard|churchyard|burial ground|mausoleum|crypt|memorial garden|sanctuary|cloister)\b/i],
  ['timber',/\b(sawmill|sawyer|lumberyard|carpenter|joiner|woodworker|timber yard)\b/i],
  ['textile',/\b(weaver|weaving|dyer|dyehouse|textile|clothier|tailor)\b/i],
  ['pottery',/\b(pottery|kiln|potter|ceramics)\b/i],
  ['masonry',/\b(mason|stonecutter|stoneworks|stonemason|masonry|quarry)\b/i],
  ['smith',/\b(smith|smithy|blacksmith|forge)\b/i],
  ['farm',/\b(farm|farmstead|farmhouse|barn|granary|ranch|pasture|orchard|stable|vineyard|greenhouse|apiary|dairy|shepherd|paddock)\b/i],
  ['inn',/\b(inn|tavern|hostel)\b/i],
  ['warehouse',/\b(warehouse|storehouse|depot)\b/i],
  ['bakery',/\b(baker|bakery|bakehouse)\b/i],
  ['merchant',/\b(market|merchant|trader|counting room|shop|exchange)\b/i],
  ['fisher',/\b(fisherman|fishery|fisher|fishmonger|fishing)\b/i],
  ['tanner',/\b(tanner|tannery|leatherworker)\b/i],
  ['workshop',/\b(workshop|mill|charcoal)\b/i],
  ['manor',/\b(manor|noble|villa|mansion|formal garden|koi garden|reflecting garden|knot garden|fountain garden)\b/i],
  ['hall',/\b(hall|guildhall|courthouse)\b/i]
 ];
 return rules.find(([,re])=>re.test(label))?.[0]??'cottage';
}

export function nwPropertyHint(payload){
 const tags=payload.tags;
 if(!tags)return payload.label??'';
 const use=tags[0],title=({timber:'carpenter',textile:'weaver',masonry:'mason',hall:'meeting hall',
  castle:'castle',manor:'manor',temple:'chapel',outbuilding:'shed'})[use]??use;
 return [title,...tags.filter(k=>/^(abbey|church|cathedral|graveyard|crypt|cloister|shrine|barracks|citadel|watchtower|stable|vineyard|greenhouse|granary|apiary|dairy|pond|reflecting|knot|fountain)$/.test(k))].join(' ');
}

export function nwDesignUse(name,id){
 if(/^(castle|keep|hill keep)$/i.test(name))return 'castle';
 if(/^market hall$/i.test(name))return 'hall';
 if(/^(office|trading hall)$/i.test(name))return 'merchant';
 if(name==='coal')return 'workshop';
 return nwClassifyUse(name,id);
}

export function nwPropertyShop(payload){
 return payload.tags?['merchant','inn','bakery','warehouse'].includes(payload.tags[0]):
  /^(merchant|shop|inn|bakery|warehouse|trader|tavern|counting room)$/i.test(payload.label??'');
}

// The draft is detached. Index plots once, including old preset layouts
// and town cores without a design ledger. Never join by a display name.
export function nwTagProperties(doc,city,changes=new Map(),profiles=city.settlementSettings){
 const world=doc.project.world;
 if(!changes.size&&!world.entities.some(e=>(e.kind==='building'||e.kind==='parcel')&&!e.payload.tags))return false;
 const parents=new Map(),plots=new Map(),cells=new Map(),homes=new Map();
 for(const r of world.relations)if(r.kind==='admin-owner')parents.set(r.sourceId,r.targetId);
 const cell=x=>Math.floor(x/24);
 function area(r){
  let sum=0;
  for(let i=0,j=r.length-1;i<r.length;j=i++)sum+=r[j].x*r[i].y-r[i].x*r[j].y;
  return Math.abs(sum)/2;
 }
 for(const a of city.plan.areas)if(a.kind==='parcel'){
  const size=a.polygons.reduce((n,p)=>n+area(p.outer)-p.holes.reduce((s,h)=>s+area(h),0),0);
  plots.set(a.id,{a,size});
  const points=a.polygons.flatMap(p=>p.outer),xs=points.map(p=>p.x),ys=points.map(p=>p.y);
  const x1=cell(Math.max(...xs)),y1=cell(Math.max(...ys));
  for(let x=cell(Math.min(...xs));x<=x1;x++)for(let y=cell(Math.min(...ys));y<=y1;y++){
   const key=x+','+y;
   if(!cells.has(key))cells.set(key,[]);
   cells.get(key).push(a);
  }
 }
 function find(e,design){
  if(plots.has(design?.lot))return design.lot;
  const p=e.geometry.transform;
  if(!p)return;
  return cells.get(cell(p.x)+','+cell(p.y))?.find(a=>nwGeometryPointLocation(p,a.polygons,nwCreateStructureMeter())==='inside')?.id;
 }
 function features(id,lot,design){
  const tags=[],size=plots.get(lot)?.size;
  if(size<80)tags.push('compact');
  if(size>150)tags.push('spacious');
  let owner=parents.get(id);
  if(!owner)tags.push('rural');
  while(parents.has(owner))owner=parents.get(owner);
  const wealth=profiles?.get(owner)?.wealth;
  if(wealth>=65)tags.push('wealthy');
  if(wealth<=35)tags.push('modest');
  if(design?.district==='Highland')tags.push('highland');
  if(design?.district==='Waterfront')tags.push('waterfront');
  return tags;
 }
 let edited=false;
 function assign(e,tags){
  if(e.payload.tags?.length===tags.length&&tags.every((t,i)=>t===e.payload.tags[i]))return;
  e.payload={...e.payload,tags};edited=true;
 }
 for(const e of world.entities)if(e.kind==='building'){
  const design=city.propertyDesigns?.get(e.id),lot=find(e,design),aux=e.payload.functionalClass==='decorative';
  const update=changes.has(e.id);
  if(!e.payload.tags||update){
   const site=features(e.id,lot,design),name=design?.use||e.payload.label||'';
   const kind=nwDesignUse(name,e.id);
   let use=changes.get(e.id)??e.payload.tags?.[0]??kind;
   if(aux){
    site.push('accessory');
    if(use==='cottage')use='outbuilding';
   }
   if(use==='cottage'&&site.includes('wealthy')&&site.includes('spacious'))use='manor';
   if(['castle','palace','manor'].includes(use)&&site.includes('modest'))site.splice(site.indexOf('modest'),1);
   const detail=use===kind?name.toLowerCase().split(/[^a-z]+/):[];
   if(use===e.payload.tags?.[0])detail.push(...e.payload.tags.filter(k=>!['modest','wealthy','spacious','compact'].includes(k)));
   assign(e,nwPropertyTags(use,[...site,...detail]));
  }
  if(!lot)continue;
  const rank=(aux?0:2)+(e.payload.tags[0]==='cottage'?0:1);
  if(!homes.has(lot)||rank>homes.get(lot).rank)homes.set(lot,{rank,tags:e.payload.tags,update});
 }
 for(const e of world.entities)if(e.kind==='parcel'){
  const home=homes.get(e.id);
  if(e.payload.tags&&!home?.update)continue;
  const tags=home?home.tags.filter(t=>t!=='accessory'):nwPropertyTags('vacant',features(e.id,e.id));
  assign(e,tags);
 }
 return edited;
}
