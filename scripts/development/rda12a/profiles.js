// A local profile grants eligibility. Regional and settlement preferences
// change relative odds but cannot grant eligibility or override a prohibition.
const decorProfiles={
 cottage:['residential domestic modest garden','royal military industrial religious market agricultural storage formal'],
 manor:['residential formal wealthy garden','industrial military agricultural market modest storage'],
 farm:['agricultural rural orchard domestic garden livestock storage','royal military religious market formal commercial'],
 smith:['metalworking industrial commercial storage','royal religious military market formal domestic agricultural orchard'],
 workshop:['industrial commercial storage','royal religious military market formal domestic agricultural orchard'],
 merchant:['commercial market storage','royal military agricultural domestic religious'],
 inn:['commercial market domestic garden','military industrial agricultural religious modest'],
 temple:['religious ceremonial formal garden cemetery','military industrial market agricultural domestic storage'],
 castle:['royal military defensive ceremonial wealthy formal','industrial agricultural market modest domestic'],
 hall:['civic public formal','industrial agricultural military market domestic storage commercial']
};
function decorPurpose(label=''){
 const rules=[
  ['castle',/\b(castle|fort|barracks|keep|citadel|garrison|palace|watchtower)\b/i],
  ['temple',/\b(abbey|temple|church|chapel|cathedral|vestry|religious|shrine|monastery)\b/i],
  ['smith',/\b(smith|smithy|blacksmith|forge)\b/i],
  ['farm',/\b(farm|farmhouse|barn|granary|ranch|pasture|orchard|stable)\b/i],
  ['inn',/\b(inn|tavern|hostel)\b/i],
  ['merchant',/\b(market|merchant|trader|counting room|warehouse|shop|exchange)\b/i],
  ['workshop',/\b(workshop|mill|kiln|weaver|potter|charcoal|tannery)\b/i],
  ['manor',/\b(manor|noble|villa|mansion)\b/i],
  ['hall',/\b(hall|guildhall|courthouse)\b/i]
 ];
 return rules.find(([,re])=>re.test(label))?.[0]??'cottage';
}
function decorationContext(project,appearance){
 const world=project?.world,entities=new Map(),parent=new Map(),access=new Map(),mix=new Map();
 for(const e of world?.entities??[])entities.set(e.id,e);
 for(const r of world?.relations??[]){
  if(r.kind==='admin-owner')parent.set(r.sourceId,r.targetId);
  if(r.kind==='access-binding')access.set(r.sourceId,r.targetId);
 }
 const styles=new Map((appearance?.objects??[]).filter(o=>o.settings.character).map(o=>[o.targetId,o.settings]));
 const scoped=styles.size&&world?nwCharacterLayers(project,styles):new Map();
 const role=id=>decorPurpose(entities.get(id)?.payload?.label??'');
 for(const e of entities.values())if(e.kind==='building'){
  let id=parent.get(e.id);
  for(let i=0;id&&i<2;i++,id=parent.get(id)){
   if(!mix.has(id))mix.set(id,{n:0,tags:{}});
   const group=mix.get(id);group.n++;
   for(const tag of decorProfiles[role(e.id)][0].split(' '))group.tags[tag]=(group.tags[tag]??0)+1;
  }
 }
 function layer(id,amount,material){
  const weights={},district=mix.get(id);
  if(district)for(const [tag,n] of Object.entries(district.tags))weights[tag]=amount*n/district.n;

  if(material){
   const total=material.reduce((s,r)=>s+(r.weight??1),0)||1;
   for(const row of material){
    const tag=({thatch:'rural',slate:'formal',tile:'garden',stone:'storage'})[row.value];
    if(tag)weights[tag]=(weights[tag]??0)+amount*(row.weight??1)/total;
   }
  }
  return weights;
 }
 function profile(lot,homes){
  // Named primary homes outrank sheds. Use outbuildings for an unnamed home.
  const rank=id=>(role(id)!=='cottage'?4:0)+(access.has(id)?2:0)+(entities.get(id)?.payload?.functionalClass==='decorative'?0:1);
  const chosen=homes.slice().sort((a,b)=>rank(b.buildingId)-rank(a.buildingId)||(a.buildingId<b.buildingId?-1:1))[0];
  const id=chosen.buildingId,purpose=role(id),region=parent.get(id)??parent.get(lot.id);
  const settlement=entities.get(region)?.kind==='settlement'?region:parent.get(region);
  const area=nwEstateArea(lot.polygons),parcel=area>150?{garden:1.1,orchard:.9,formal:.4}:area<80?{domestic:.65,storage:.45}:{garden:.4};
  const [preferred,blocked]=decorProfiles[purpose],allow=new Set(preferred.split(' ')),deny=new Set(blocked.split(' '));
  const weights={};
  const look=scoped.get(id);
  const layers=[layer(settlement,.7,look?.settlement.material),layer(region===settlement?null:region,1.4,look?.region.material),parcel,Object.fromEntries([...allow].map((t,i)=>[t,i===0?4:2]))];
  for(const part of layers)for(const [k,w] of Object.entries(part))weights[k]=(weights[k]??0)+w;
  return {purpose,allow,deny,weights,layers,home:chosen,access:access.get(id)??homes.map(o=>access.get(o.buildingId)).find(Boolean)};
 }
 return {role,profile};
}
function placementWeight(rule,profile,placed){
 if(rule.tags.some(t=>profile.deny.has(t))||!rule.tags.some(t=>profile.allow.has(t)))return 0;
 const score=rule.tags.reduce((s,t)=>s+(profile.weights[t]??0),0);
 return (1+score)*(placed.some(p=>rule.near.includes(p.kind))?4:1);
}
const parcelKinds=Object.keys(placementTags).filter(k=>placementTags[k].mode==='parcel').sort();
function chooseDetail(available,profile,placed,roll){
 let best=null,first=Infinity;
 for(const kind of available){
  const weight=placementWeight(placementTags[kind],profile,placed);
  if(!weight)continue;
  const priority=-Math.log(Math.max(1e-10,roll('pick-'+kind)))/weight;
  if(priority<first){best=kind;first=priority}
 }
 return best;
}
function decorationSiteScore(site,front,gap,distance,len,depth){
 switch(site){
  case 'wall':return 2*gap;
  case 'corner':return Math.min(distance,len-distance)*.85;
  case 'entrance':return .7*front+.45*gap;
  case 'frontage':case 'roadside':return front+.18*depth;
  case 'backyard':case 'field':return -.55*front+.18*depth;
  case 'shade':return .6*gap;
  case 'centerpiece':return Math.abs(distance-len/2)-.5*depth;
  default:return .15*gap;
 }
}
