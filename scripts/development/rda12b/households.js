// Personal interests bias the draw. They do not override site constraints.
const householdThemes=[
 'pear cherry apple lavender rose daisy raised herb barrow toolrack',
 'laundry firewood coop kennel well rain privy oven',
 'dining picnic chair stool rug oven rose',
 'spruce birch hazel firewood mushrooms fern kennel',
 'well toolrack barrow coop herb rain raised'
].map(s=>new Set(s.split(' ')));
const yardTrees=new Set(['apple','pear','cherry','spruce','birch','hazel']);
function householdChoices(profile,roll,trees,shore){
 const theme=householdThemes[Math.floor(roll('household-theme')*householdThemes.length)];
 const available=new Set(parcelKinds);
 // Reserve specialised activities for appropriate trades or rural properties.
 if(!shore||!['cottage','merchant','inn','farm','fisher'].includes(profile.purpose))available.delete('fishnet');
 if(!['workshop','tanner','farm'].includes(profile.purpose))available.delete('hideframe');
 if(!['cottage','farm','inn','manor','merchant','workshop','tanner','fisher','smith'].includes(profile.purpose)){
  for(const k of residentialKinds)if(!yardTrees.has(k)&&!blooms.includes(k))available.delete(k);
 }
 if(trees.length&&roll('more-trees')>.2)for(const k of yardTrees)available.delete(k);
 return {available,theme};
}
function householdRank(available,profile,placed,roll,theme){
 let best=null,first=Infinity;
 for(const k of available){
  const rule=placementTags[k];
  if(placed.some(o=>yardTrees.has(o.kind))&&yardTrees.has(k))continue;
  if(placed.some(o=>blooms.includes(o.kind))&&blooms.includes(k))continue;
  if(placed.some(o=>['dining','picnic'].includes(o.kind))&&['dining','picnic'].includes(k))continue;
  const paired=placed.some(o=>rule.near.includes(o.kind));
  let weight=placementWeight(rule,profile,placed);
  if(!weight)continue;
  if(theme.has(k))weight*=4;
  if(k==='chair'||k==='stool'){
   if(!paired||placed.some(o=>o.kind==='chair'||o.kind==='stool'))continue;
   weight*=2;
  }
  if(k==='hideframe'||k==='fishnet')weight*=8;
  // Give full-size furnishings a chance before small items fill the site.
  if(!placed.length&&lifeSizes[k]?.[0]>=1.6)weight*=2;
  const score=-Math.log(Math.max(1e-10,roll('pick-'+k)))/weight;
  if(score<first){best=k;first=score}
 }
 return best;
}
