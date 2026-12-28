// Settlement appearance is a reversible edit to occupied sites. The baseline
// belongs to the Studio draft only. Resolved uses belong to the map.
import {nwTagProperties,nwPropertyShop,nwDesignUse} from './property-tags.js';
import {nwCreateStructureMeter} from './engine/world-structure.js';
import {nwClassifyOccupiedArea,nwGeometryPointLocation,nwGeometryPolygonsContact,nwGeometryWorldPolygons} from './engine/world-geometry.js';
import {nwAppearanceDocumentCapabilities} from './engine/preview-host.js';
import {nwIsCandidateRefusal,nwDiagnosticCodeIs} from './engine/world-diagnostic.js';
import {nwEvaluateScatter} from './engine/world-scatter.js';
import {nwStartGeneration} from './generation-foundation.js';
import {nwCheckWorldBox} from './world-bounds.js';
import {nwEmptyCanvas} from './engine/world-canvas.js';
import {nwDiversityWord} from './engine/town-generator.js';

// Settlement numbers are stable across a replay. Keep each source of
// variation independent of iteration order and of the layout RNGs.
export function nwSettlementProfiles(city,seed){
 if(seed===undefined)return city;
 const {centers,links}=city.summary.regionPlan;
 const profiles=new Map();
 const score=n=>Math.round(Math.max(0,Math.min(100,n)));
 for(const c of centers){
  const draw=key=>nwDiversityWord(seed,'districts','character:'+c.id,key)/4294967296;
  const swing=key=>draw(key)*2-1;
  const capital=c.role==='Capital'||c.role==='Regional center';
  const port=c.purpose==='Waterfront';
  const market=port||c.purpose==='Market'||c.purpose==='Crossroads';
  const routes=c.gates??links.filter(l=>l.kind!=='unresolved'&&(l.from===c.id||l.to===c.id)).length;
  const remote=city.summary.highways?.disconnected.includes(c.id);
  const access=remote?-13:Math.min(9,(routes-1)*4)+(c.hub?5:0);
  const scale=capital?20:c.compact||c.role==='Hamlet'?-17:c.town||c.role==='Town'?7:c.satellite?-9:0;
  const activity=scale+access+(market?6:0)-(c.height>0?5:0)+swing('growth')*17;
  const fortune=swing('fortune')*23;
  const density=score(68+activity+swing('homes')*10);
  const commerce=score(42+activity+(market?12:0)+swing('trade')*15);
  const roads=score(44+.55*activity+.28*(density-60)+.24*(commerce-45)+swing('streets')*11);
  const wealth=score(49+.35*(commerce-50)+.22*activity+fortune+swing('estates')*8);
  profiles.set(c.id,{name:'',type:'auto',limit:0,density,roads,commerce,wealth});
 }
 return {...city,characterProfiles:profiles};
}

function nwSettlementCharacterIndex(doc){
 const {world}=doc.project,records=new Map(world.entities.map(e=>[e.id,e]));
 const styles=new Map(doc.canvas?.objects.map(o=>[o.targetId,o.settings]));
 const parent=new Map(),paths=new Map(),roads=new Map(),degree=new Map();
 for(const r of world.relations){
  if(r.kind==='admin-owner')parent.set(r.sourceId,r.targetId);
  if(r.kind==='access-binding')paths.set(r.sourceId,r.targetId);
  if(r.kind==='connection')roads.set(r.sourceId,r.targetId);
 }
 for(const e of world.entities)if(e.kind==='road'){
  for(const k of [e.payload.startId,e.payload.endId])degree.set(k,(degree.get(k)??0)+1);
 }
 return {world,records,styles,parent,paths,roads,degree};
}

function nwCharacterSites(city,id,doc,index=nwSettlementCharacterIndex(doc)){
 const {world,records,styles,parent,paths,roads,degree}=index;
 const center=city.summary.regionPlan.centers[city.ownership.towns.get(id)-1];
 const groups=new Map(),sites=[],anchors=[];
 const cell=t=>Math.floor(t/16);
 for(const a of city.plan.areas)if(a.kind==='parcel'&&records.get(a.id)?.origin==='generated'){
  let owner=parent.get(a.id);
  while(owner&&owner!==id)owner=parent.get(owner);
  if(!owner)continue;
  const points=a.polygons.flatMap(p=>p.outer),xs=points.map(p=>p.x),ys=points.map(p=>p.y);
  for(let x=cell(Math.min(...xs));x<=cell(Math.max(...xs));x++)
   for(let y=cell(Math.min(...ys));y<=cell(Math.max(...ys));y++){
    const key=x+','+y;
    if(!groups.has(key))groups.set(key,[]);
    groups.get(key).push(a);
   }
 }
 const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
 const original=city.characterBase;
 for(const e of world.entities){
  if(e.kind!=='building'||e.origin!=='generated'||e.payload.functionalClass!=='access-required')continue;
  let owner=parent.get(e.id);
  while(owner&&owner!==id)owner=parent.get(owner);
  if(!owner)continue;
  const p=e.geometry.transform;
  if(!p)continue;
  const design=city.propertyDesigns?.get(e.id)?.use;
  if(city.landmarks?.has(e.id)){
   const use=e.payload.tags?.[0]??nwDesignUse(design||e.payload.label,e.id);
   if(['hall','merchant'].includes(use))anchors.push(p);
   continue;
  }
  const road=records.get(roads.get(paths.get(e.id)));
  if(!road||road.kind!=='road')continue;
  const lot=groups.get(cell(p.x)+','+cell(p.y))?.find(a=>nwGeometryPointLocation(p,a.polygons,nwCreateStructureMeter())==='inside');
  if(!lot||styles.get(lot.id)?.yard)continue;
  const base=original?.get(e.id)??{house:e,roof:styles.get(e.id),ground:styles.get(lot.id)};
  const raw=base.house.payload;
  const use=raw.tags?.[0]??nwDesignUse(design||raw.label,e.id);
  const shop=nwPropertyShop({tags:[use]});
  const eligible=shop||use==='cottage';
  const serial=Number(e.id.split(':').at(-1));
  const roll=nwDiversityWord(city.recipe.regionPlan.buildingSeed,'buildings','shop',String(serial));
  const ends=[road.payload.startId,road.payload.endId];
  const crossing=Math.max(...ends.map(k=>Math.max(0,degree.get(k)-2)*Math.max(0,1-distance(p,records.get(k).geometry.position)/32)));
  const weight=road.payload.width+crossing*3-distance(center,p)*.085;
  sites.push({id:e.id,lot,base,p,road:road.id,shop,eligible,roll,weight});
 }
 // Grow out from market halls and well connected main-street corners.
 // Distant neighborhoods get a second shopping street as the city grows.
 const ranked=sites.filter(s=>s.eligible).sort((a,b)=>b.weight-a.weight||a.roll-b.roll);
 const hubs=anchors.map(p=>({p}));
 for(const s of ranked){
  if(!hubs.length||s.weight>0&&hubs.every(h=>distance(s.p,h.p)>65))hubs.push(s);
 }
 for(const s of ranked){
  const d=Math.min(...hubs.map(h=>distance(s.p,h.p)+(s.road===h.road?0:6)));
  s.cost=d-s.weight*.55;
 }
 ranked.sort((a,b)=>Number(b.shop)-Number(a.shop)||a.cost-b.cost||a.roll-b.roll);
 const stock=ranked.filter(s=>s.shop).length;
 // Grow runs of storefronts before opening another block. A side street
 // can join across a corner but cannot outscore an adjacent same-road lot
 // on distance alone. Keep an ordered prefix for reversible slider steps.
 const pending=new Set(ranked.slice(stock));
 const frontage=16,blocks=new Map();
 const block=t=>Math.floor(t/frontage);
 for(const s of pending){
  const key=block(s.p.x)+','+block(s.p.y);
  if(!blocks.has(key))blocks.set(key,[]);
  blocks.get(key).push(s);
 }
 const district=ranked.slice(0,stock);
 for(const first of ranked){
  if(!pending.has(first))continue;
  const queue=[first];
  pending.delete(first);
  for(const current of queue){
   district.push(current);
   const close=[];
   for(let x=block(current.p.x)-1;x<=block(current.p.x)+1;x++)
    for(let y=block(current.p.y)-1;y<=block(current.p.y)+1;y++){
     for(const s of blocks.get(x+','+y)??[]){
      if(!pending.has(s)||distance(first.p,s.p)>frontage*1.5)continue;
      const gap=distance(current.p,s.p);
      if(gap>(current.road===s.road?frontage:frontage*.68))continue;
      close.push({s,gap:gap+(current.road===s.road?0:5)});
     }
    }
   close.sort((a,b)=>a.gap-b.gap||a.s.cost-b.s.cost);
   for(const {s} of close){pending.delete(s);queue.push(s);}
  }
 }
 district.forEach((s,i)=>{s.rank=i;});
 return {sites,stock,eligible:ranked.length};
}

export function nwCharacterSurvey(city,id,doc){
 const current=new Map(doc.project.world.entities.map(e=>[e.id,e.geometry]));
 const {sites,stock,eligible}=nwCharacterSites(city,id,doc);
 return {stock,eligible,sites:sites.map(({id,rank,shop,roll,base})=>({
  id,rank,shop,roll,applied:current.get(id),geometry:base.house.geometry,height:base.house.payload.height,material:base.roof?.roof?.material
 }))};
}

export function nwShopTarget(survey,settings){
 const {eligible,stock}=survey;
 const share=({hamlet:.25,village:.42,town:.62,city:.72,auto:.55})[settings.type];
 const full=Math.min(eligible,Math.max(stock,Math.ceil(eligible*share)));
 const value=settings.commerce;
 return Math.round(value<50?stock*value/50:stock+(full-stock)*(value-50)/50);
}

// The doorway is the local origin. Retain it and the entire access path.
// A stepped rear wing is cut out of the proposed envelope, never added
// across a lot line. Small/irregular houses keep their defining outline.
export function nwHouseLook(geometry,height,roll,change,market){
 const scale=1+change*(change<0?.0036:.0028);
 const point=v=>({x:v.x*scale||0,y:v.y*scale||0});
 const polygons=geometry.polygons.map(poly=>{
  let outer=poly.outer.map(point);
  if(change>0&&roll%50<change&&outer.length===4&&!poly.holes.length){
   const [a,b,c,d]=outer;
   if(!a.y&&!b.y&&c.y===d.y&&b.x===c.x&&a.x===d.x&&b.x-a.x>=3.4&&d.y>=3.6){
    const x=c.x-(c.x-d.x)*.32,y=c.y*.72;
    outer=[a,b,{x:c.x,y},{x,y},{x,y:d.y},d];
   }
  }
  return {outer,holes:poly.holes.map(h=>h.map(point))};
 });
 const promote=change!==0&&(roll>>>8)%50<Math.abs(change);
 const material=promote?(change<0?'thatch':'slate'):market?'tile':null;
 return {geometry:change?{...geometry,polygons}:geometry,material,
  height:change?Math.max(3,Math.min(30,height+Math.round(change/12))):height};
}

export function nwApplyCharacter(city,id,settings,pinned,terrain=null){
 const doc=JSON.parse(new TextDecoder().decode(city.bytes)),world=doc.project.world;
 const blocked=terrain?.(world.entities);
 const towns=id===null?city.settlementSettings:[[id,settings]];
 const index=nwSettlementCharacterIndex(doc);
 const architecture=city.recipe.regionPlan.architecture;
 const baseline=new Map(city.characterBase);
 const styles=new Map(doc.canvas?.objects.map(o=>[o.targetId,o]));
 const byId=new Map(world.entities.map((e,i)=>[e.id,i]));
 // A building may share a parcel with several outbuildings. Reject
 // disjoint bounds cheaply before testing the actual occupied polygons.
 function bounds(polys){
  let l=Infinity,r=-Infinity,b=Infinity,t=-Infinity;
  for(const p of polys)for(const q of p.outer){
   l=Math.min(l,q.x);r=Math.max(r,q.x);b=Math.min(b,q.y);t=Math.max(t,q.y);
  }
  return {l,r,b,t};
 }
 const shapes=city.plan.areas.filter(a=>a.kind==='building').map(a=>({...bounds(a.polygons),a}));
 const present=new Set(byId.keys());
 for(const stash of city.reserves?.values()??[])for(const e of stash.entities)present.add(e.id);
 for(const key of baseline.keys())if(!present.has(key))baseline.delete(key);
 const occupations=new Map(),changed=new Map(),labels=new Map(city.propertyLabels);
 let shops=0,altered=0,details=0,sites=0;
 function setStyle(key,settings){
  if(settings)styles.set(key,{targetId:key,settings});
  else styles.delete(key);
 }
 // All settlements share the draft, collision index and final admission.
 for(const [town,profile] of towns){
  const survey=nwCharacterSites(city,town,doc,index),target=nwShopTarget(survey,profile);
  const change=profile.wealth-50;
  sites+=survey.sites.length;
  for(const s of survey.sites){
   const {base,lot,roll}=s,key=s.id,house=base.house;
   const shop=s.rank<target;
   if(pinned?.has(key)){if(nwPropertyShop(world.entities[byId.get(key)].payload))shops++;continue;}
   if(shop)shops++;
   if(!change&&shop===s.shop&&!baseline.has(key))continue;
   baseline.set(key,base);
   const payload={...house.payload};
   occupations.set(key,shop===s.shop?house.payload.tags?.[0]:shop?['merchant','bakery','merchant','inn','merchant','warehouse'][roll%6]:'cottage');
   if(shop!==s.shop){
    if(shop&&architecture.labels)payload.label=['Merchant','Bakery','Shop','Inn','Merchant','Warehouse'][roll%6];
    else delete payload.label;
   }
   if(payload.label)labels.set(key,payload.label);else labels.delete(key);
   const look=nwHouseLook(house.geometry,payload.height,roll,change,shop&&!s.shop);
   let geometry=look.geometry;
   if(change){
    payload.height=look.height;
    const m=nwCreateStructureMeter(),ps=nwGeometryWorldPolygons({...house,geometry},m);
    const box=bounds(ps);
    if(blocked?.({...house,geometry})||nwClassifyOccupiedArea(ps,lot.polygons,m)!=='contained'||shapes.some(({a,l,r,b,t})=>a.id!==key&&
     box.l<=r&&box.r>=l&&box.b<=t&&box.t>=b&&
     nwGeometryPolygonsContact(ps,a.polygons,nwCreateStructureMeter())))geometry=house.geometry;
    else{
     changed.set(key,house.geometry);altered++;
     if(geometry.polygons[0].outer.length!==house.geometry.polygons[0].outer.length)details++;
    }
   }
   world.entities[byId.get(key)]={...house,geometry,payload};
   const neutral=!change&&shop===s.shop;
   if(neutral){
    setStyle(key,base.roof);setStyle(lot.id,base.ground);
    baseline.delete(key);continue;
   }
   const fields=base.roof?.generatedRoofFields??(base.roof?.roof?[]:['profile','material','visualHeightMetres']);
   const roof={...base.roof?.roof};
   if(fields.includes('visualHeightMetres'))roof.visualHeightMetres=payload.height;
   if(fields.includes('material')&&architecture.material==='auto'&&look.material&&!architecture.charter&&!architecture.pack)roof.material=look.material;
   if(fields.includes('profile')&&architecture.profile==='auto'&&!architecture.charter&&!architecture.pack){
    if(shop&&!s.shop||look.material==='slate')roof.profile='hipped';
    else if(look.material==='thatch'||!shop&&s.shop)roof.profile='gabled';
   }
   if(fields.length)setStyle(key,{...base.roof,roof,generatedRoofFields:fields});
   const ground=base.ground,prior=ground?.surfaces?.['ground.parcel'];
   // Stagger finish upgrades across households. A one-point change
   // must not repaint the entire district or lose a previous surface.
   if(shop===s.shop&&(roll>>>12)%50>=Math.abs(change)){
    setStyle(lot.id,base.ground);continue;
   }
   const color=shop?'#d6ae70ff':change>0?'#bfbe93ff':change<0?'#bba478ff':'#a5bf7eff';
   const finish=(shop||!change) ? .15:change>0?1:.38;
   if(!prior||prior.variation===1||prior.variation===.15){
    setStyle(lot.id,{...ground,surfaces:{...ground?.surfaces,'ground.parcel':{color,variation:finish}}});
   }
  }
 }
 nwTagProperties(doc,city,occupations,id===null?towns:new Map(city.settlementSettings).set(id,settings));
 const canvas=doc.canvas??nwEmptyCanvas();
 doc.canvas={...canvas,objects:[...styles.values()].sort((a,b)=>a.targetId<b.targetId?-1:1)};
 if(!doc.canvas.objects.length&&!doc.canvas.regions.length&&!Object.keys(doc.canvas.defaults).length)delete doc.canvas;
 const admit=()=>nwStartGeneration('landscape',city.recipe).admit(nwAppearanceDocumentCapabilities(doc,nwCreateStructureMeter()));
 let accepted;
 try{accepted=admit();}
 catch(error){
  if(!changed.size||!nwIsCandidateRefusal(error)&&!nwDiagnosticCodeIs(error,'RESOURCE_EXHAUSTED'))throw error;
  // A terrain rim or drive can rule out an otherwise contained footprint.
  // Retry the finishes and heights on the unscaled, approved footprints.
  for(const [key,geometry] of changed){
   const i=byId.get(key);world.entities[i]={...world.entities[i],geometry};
  }
  altered=details=0;accepted=admit();
 }
 nwCheckWorldBox(world,city.recipe);
 const summary={...city.summary,buildings:{...city.summary.buildings,signs:labels.size}};
 const wilderness=city.wilderness?{...city.wilderness,project:doc.project,instances:doc.scatter?
  nwEvaluateScatter(doc.scatter,doc.project,nwCreateStructureMeter(),doc.palette).instances:[]}:null;
 if(wilderness)summary.wild={...summary.wild,instances:wilderness.instances.length};
 return {world,city:{...city,summary,wilderness,bytes:accepted.bytes,plan:accepted.view.plan,planning:accepted.planning,
  propertyLabels:labels,propertyCanvas:doc.canvas,characterBase:baseline,characterReport:{shops,altered,details,sites}}};
}

export function nwTaggedDraft(city){
 if(!city.plan?.areas.some(a=>a.kind==='building'||a.kind==='parcel'))return city;
 const doc=JSON.parse(new TextDecoder().decode(city.bytes));
 if(!nwTagProperties(doc,city))return city;
 const {bytes,view,planning}=nwStartGeneration('landscape',city.recipe).admit(nwAppearanceDocumentCapabilities(doc,nwCreateStructureMeter()));
 return {...city,bytes,plan:view.plan,planning,...(city.wilderness?{wilderness:{...city.wilderness,project:doc.project}}:{})};
}
