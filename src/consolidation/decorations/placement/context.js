// placement · context
import {
  nwCharacterLayers, nwDiversityWord, nwEstateArea,
} from "mappo:native";

export const decorProfiles={
 timber:['timber industrial storage','domestic formal market military agricultural'],
 textile:['textile industrial storage','domestic formal market military agricultural'],
 pottery:['pottery industrial storage','domestic formal market military agricultural'],
 masonry:['industrial storage','domestic formal market military agricultural'],
 warehouse:['storage commercial','religious ceremonial military royal market domestic formal agricultural'],
 bakery:['commercial market domestic','religious military industrial agricultural'],
 fisher:['fishing shore commercial domestic storage','royal ceremonial military religious'],
 tanner:['industrial rural storage','royal ceremonial military religious'],
 cottage:['residential domestic modest garden','royal military industrial religious market agricultural storage formal'],
 manor:['residential formal wealthy garden','industrial military agricultural market modest storage'],
 farm:['agricultural rural orchard domestic garden livestock storage','royal military religious market formal commercial'],
 smith:['metalworking industrial commercial storage','royal religious military market formal domestic agricultural orchard'],
 workshop:['industrial commercial storage','royal religious military market formal domestic agricultural orchard'],
 merchant:['commercial market storage','royal military agricultural domestic religious'],
 inn:['commercial market domestic garden','military industrial agricultural religious modest'],
 temple:['religious ceremonial formal garden cemetery','military industrial market agricultural domestic storage'],
 palace:['royal ceremonial wealthy formal garden','industrial agricultural market modest domestic'],
 castle:['military defensive training camp royal ceremonial wealthy formal','industrial agricultural market modest domestic'],
 hall:['civic public formal','industrial agricultural military market domestic storage commercial']
};

// A name also controls household props and the road finish near landmarks.
// Keep the renderer and invalidation checks on the same classifications.
export function decorPurpose(label='',aspect='role'){
 if(aspect==='landmark'){
  if(/palace|citadel|castle|cathedral|noble estate|royal hall/i.test(label))return 'royal';
  if(/mill|farm|barn|orchard|stable|granary/i.test(label))return 'farm';
  return null;
 }
 if(aspect==='household')return {
  trade:/merchant|farm|inn|smith|barn|stable|workshop|warehouse/i.test(label),
  civic:/chapel|religious|vestry|meeting hall/i.test(label)
 };
 const rules=[
  ['palace',/\b(palace|castle|keep|royal court|throne court)\b/i],
  ['castle',/\b(fort|fortress|barracks|citadel|garrison|watchtower|outpost|military camp|army camp|encampment|training yard|archery range|drill yard|guardhouse|stockade|gatehouse|guard post|palisade)\b/i],
  ['temple',/\b(abbey|temple|church|chapel|cathedral|vestry|religious|shrine|monastery|cemetery|graveyard|churchyard|burial ground|mausoleum|crypt|memorial garden|sanctuary|cloister)\b/i],
  ['timber',/\b(sawmill|sawyer|lumberyard|carpenter|joiner|woodworker|timber yard)\b/i],
  ['textile',/\b(weaver|weaving|dyer|dyehouse|textile|clothier|tailor)\b/i],
  ['pottery',/\b(pottery|kiln|potter|ceramics)\b/i],
  ['masonry',/\b(mason|stonecutter|stoneworks|stonemason|masonry|quarry)\b/i],
  ['smith',/\b(smith|smithy|blacksmith|forge)\b/i],
  ['farm',/\b(farm|farmhouse|barn|granary|ranch|pasture|orchard|stable|vineyard|greenhouse|apiary|dairy|shepherd|paddock)\b/i],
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

export function decorationContext(project,appearance){
 const world=project?.world,entities=new Map(),parent=new Map(),access=new Map(),mix=new Map();
 for(const e of world?.entities??[])entities.set(e.id,e);
 for(const r of world?.relations??[]){
  if(r.kind==='admin-owner')parent.set(r.sourceId,r.targetId);
  if(r.kind==='access-binding')access.set(r.sourceId,r.targetId);
 }
 const styles=new Map((appearance?.objects??[]).filter(o=>o.settings.character).map(o=>[o.targetId,o.settings]));
 const scoped=styles.size&&world?nwCharacterLayers(project,styles):new Map();
 const role=id=>{
  const label=entities.get(id)?.payload?.label??'';
  if(/^workshop$/i.test(label.trim())){
   const n=Number(id.split(':').at(-1))>>>0;
   return ['smith','timber','textile','masonry','pottery'][nwDiversityWord(n,'parcels','craft','specialty')%5];
  }
  return decorPurpose(label);
 };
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

export function placementWeight(rule,profile,placed){
 if(rule.tags.some(t=>profile.deny.has(t))||!rule.tags.some(t=>profile.allow.has(t)))return 0;
 const score=rule.tags.reduce((s,t)=>s+(profile.weights[t]??0),0);
 return (1+score)*(placed.some(p=>rule.near.includes(p.kind))?4:1);
}
