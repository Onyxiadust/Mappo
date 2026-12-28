// placement · preferences
import {
  blooms,
} from "../art/garden.js";
import {
  lifeSizes,
} from "../catalog/sizes.js";
import {
  placementTags, residentialKinds,
} from "../catalog/tags.js";
import {
  placementWeight,
} from "./context.js";
import {
  tradeChoices,
} from "./markets.js";

export const householdThemes=[
 'pear cherry apple lavender rose daisy raised herb barrow toolrack',
 'laundry firewood coop kennel well rain privy oven',
 'dining picnic chair stool rug oven rose',
 'spruce birch hazel firewood mushrooms fern kennel',
 'well toolrack barrow coop herb rain raised'
].map(s=>new Set(s.split(' ')));

export const yardTrees=new Set(['apple','pear','cherry','spruce','birch','hazel']);

export function householdChoices(profile,roll,trees,shore){
 const theme=householdThemes[Math.floor(roll('household-theme')*householdThemes.length)];
 const available=new Set(parcelKinds);
 const trade=tradeChoices(profile,roll,shore);
 if(trade)return trade;
 available.delete('merchant');available.delete('fishrack');
 // Reserve specialised activities for appropriate trades or rural properties.
 if(!shore||!['cottage','merchant','inn','farm','fisher'].includes(profile.purpose))available.delete('fishnet');
 if(!['workshop','tanner','farm'].includes(profile.purpose))available.delete('hideframe');
 if(!['cottage','farm','inn','manor','merchant','workshop','tanner','fisher','smith'].includes(profile.purpose)){
  for(const k of residentialKinds)if(!yardTrees.has(k)&&!blooms.includes(k))available.delete(k);
 }
 if(trees.length&&roll('more-trees')>.2)for(const k of yardTrees)available.delete(k);
 return {available,theme};
}

export function householdRank(available,profile,placed,roll,theme){
 // Failure to fit a particular item causes another ranking pass with
 // the same household. Only the placed-neighbor multiplier can change
 // inside placementWeight. The seeded draw also stays fixed by item.
 const ranks=profile.ranks??=new Map();
 const tree=placed.some(o=>yardTrees.has(o.kind)),flower=placed.some(o=>blooms.includes(o.kind));
 const dining=placed.some(o=>o.kind==='dining'||o.kind==='picnic');
 const seated=placed.some(o=>o.kind==='chair'||o.kind==='stool');
 let best=null,first=Infinity;
 for(const k of available){
  const rule=placementTags[k];
  if(tree&&yardTrees.has(k))continue;
  if(flower&&blooms.includes(k))continue;
  if(dining&&(k==='dining'||k==='picnic'))continue;
  const paired=placed.some(o=>rule.near.includes(o.kind));
  let rank=ranks.get(k);
  if(!rank){
   const base=placementWeight(rule,profile,[]);
   rank={base,draw:base?-Math.log(Math.max(1e-10,roll('pick-'+k))):0};
   ranks.set(k,rank);
  }
  let weight=rank.base*(paired?4:1);
  if(!weight)continue;
  if(theme.has(k))weight*=4;
  if(theme.lead===k&&!placed.length)weight*=100;
  if(theme.cargo&&placed.length&&['crate','cask'].includes(k))weight*=6;
  if(k==='chair'||k==='stool'){
   if(!paired||seated)continue;
   weight*=2;
  }
  if(k==='hideframe'||k==='fishnet')weight*=8;
  // Give full-size furnishings a chance before small items fill the site.
  if(!placed.length&&lifeSizes[k]?.[0]>=1.6)weight*=2;
  const score=rank.draw/weight;
  if(score<first){best=k;first=score}
 }
 return best;
}

export const parcelKinds=Object.keys(placementTags).filter(k=>placementTags[k].mode==='parcel').sort();

export function chooseDetail(available,profile,placed,roll){
 let best=null,first=Infinity;
 for(const kind of available){
  const weight=placementWeight(placementTags[kind],profile,placed);
  if(!weight)continue;
  const priority=-Math.log(Math.max(1e-10,roll('pick-'+kind)))/weight;
  if(priority<first){best=kind;first=priority}
 }
 return best;
}

export function decorationSiteScore(site,front,gap,distance,len,depth){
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
