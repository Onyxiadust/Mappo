import {NW_ESTATE_GUILDS,NW_MASON_NAMES,nwBaseTownEngine,nwGuildEngine,NW_DISTRICTS} from './engine/town-generator.js';
// Parse data only. A pack can select existing strategies, never supply code.
export function nwReadGenerationPack(pack){
 const keys=['format','formatVersion','name','roads','forms','districts','places','presets'];
 const record=(v,allowed)=>!!v&&Object.getPrototypeOf(v)===Object.prototype&&Object.keys(v).every(k=>allowed.includes(k));
 const name=s=>typeof s==='string'&&s.trim()&&s.length<=48&&!/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069\ud800-\udfff]/u.test(s);
 if(!record(pack,keys)||pack.format!=='mappo-generation-pack'||pack.formatVersion!==1||!name(pack.name))
  throw Error('Choose a version 1 Mappo generation pack.');
 if(!Array.isArray(pack.presets)||!pack.presets.length||pack.presets.length>8)
  throw Error('Include one to eight starting presets.');
 const pending=[[pack,0]];
 let count=0;
 while(pending.length){
  const [v,level]=pending.pop();
  if(++count>8192||level>8)throw Error('Generation pack is too complex.');
  if(v&&typeof v==='object'){
   const values=Object.values(v);
   if(values.length>128)throw Error('Too many entries in generation pack.');
   for(const item of values)pending.push([item,level+1]);
  }
 }
 if(new TextEncoder().encode(JSON.stringify(pack)).length>131072)throw Error('Generation packs must fit in 128 KiB.');
 const recipes={};
 for(const [i,r] of pack.presets.entries()){
  if(!record(r,['name','settings','places','labels','seed'])||!name(r.name)||!record(r.settings,Object.values(nwBaseTownEngine.NW_TOWN_CONTROLS).flatMap(group=>Object.keys(group)))||
     !Array.isArray(r.places)||Object.hasOwn(r,'labels')&&typeof r.labels!=='boolean'||Object.hasOwn(r,'seed')&&!Number.isInteger(r.seed))
   throw Error('Check generation pack preset '+(i+1)+'.');
  recipes['guild'+i]=r;
 }
 const engine=nwGuildEngine(pack);
 for(const recipe of Object.values(recipes)){
  const settings={};
  for(const [layer,group] of Object.entries(engine.NW_TOWN_CONTROLS))for(const [k,d] of Object.entries(group)){
   const v=Object.hasOwn(recipe.settings,k)?recipe.settings[k]:d.values[d.type==='select'?0:2];
   if(!engine.nwTownFieldValid(layer,k,v))throw Error('Invalid starting setting '+k+'.');
   settings[k]=v;
  }
  const {places,seed=42}=recipe;
  if(seed<0||seed>4294967295||Object.is(seed,-0)||settings.target>192||settings.centers>settings.target||
   new Set(places).size!==places.length||places.some(k=>typeof k!=='string'||!Object.hasOwn(engine.NW_TOWN_REGISTRY.places,k))||
   places.filter(k=>engine.NW_CROWN_BUILDINGS.includes(k)).length>settings.target)throw Error('Invalid starting preset.');
 }
 return {engine,recipes};
}
export function nwDefaultCharter(keys=NW_DISTRICTS){
 const defaults={
  merchant:['corner',65,70,65,'tile','gabled'],artisan:['annex',55,45,80,'stone','gabled'],
  noble:['hall',90,95,90,'slate','hipped'],outskirts:['rectangle',25,20,70,'thatch','gabled'],
  residential:['ell',45,50,45,'tile','hipped']
 };
 return Object.fromEntries(keys.map(key=>{
  const [family,complexity,wealth,share,material,profile]=Object.hasOwn(defaults,key)?defaults[key]:defaults.residential;
  return [key,{family,weight:60,complexity,wealth,share,material,profile,trade:'inherit'}];
 }));
}
export function nwValidateCharter(rules,keys=NW_DISTRICTS){
 const exact=(row,keys)=>row&&Object.getPrototypeOf(row)===Object.prototype&&
  Object.keys(row).length===keys.length&&keys.every(k=>Object.hasOwn(row,k));
 if(!exact(rules,keys))throw Error('Choose a charter for these districts.');
 for(const rule of Object.values(rules)){
  if(!exact(rule,['family','weight','complexity','wealth','share','material','profile','trade'])||
   typeof rule.family!=='string'||!Object.hasOwn(NW_MASON_NAMES,rule.family)||
   !['auto','tile','slate','stone','thatch'].includes(rule.material)||
   !['auto','hipped','gabled'].includes(rule.profile)||
   typeof rule.trade!=='string'||!['inherit','auto'].includes(rule.trade)&&!Object.hasOwn(NW_ESTATE_GUILDS,rule.trade)||
   ![rule.weight,rule.complexity,rule.wealth,rule.share].every(n=>Number.isInteger(n)&&n>=0&&n<=100&&!Object.is(n,-0)))
   throw Error('Check charter families, percentages, trades and roof settings.');
 }
 return rules;
}

export const NW_ARCHITECT_DEFAULTS=Object.freeze({family:'auto',complexity:75,variety:85,layout:'auto',trade:'auto',share:60,stage:3,
 profile:'auto',material:'auto',labels:false,charter:null,pack:null});
export const NW_LANDSCAPE_BYTES=147456;
export function nwArchitectRecipe(q,p,regional=false){
 const percent=v=>Number.isInteger(v)&&v>=0&&v<=100&&!Object.is(v,-0);
 const keys=Object.keys(NW_ARCHITECT_DEFAULTS);
 if(!p.homes||!q||Object.getPrototypeOf(q)!==Object.prototype||Object.keys(q).length!==keys.length||!keys.every(k=>Object.hasOwn(q,k))||
  typeof q.family!=='string'||![q.share,q.variety,q.complexity].every(percent)||![1,2,3].includes(q.stage)||
  !['auto','ell','yard','enclosed'].includes(q.layout)||typeof q.trade!=='string'||q.trade!=='auto'&&!Object.hasOwn(NW_ESTATE_GUILDS,q.trade)&&
  !(regional&&['keep','abbey'].includes(q.trade))||
  typeof q.labels!=='boolean'||!['auto','gabled','hipped'].includes(q.profile)||!['auto','tile','stone','slate','thatch'].includes(q.material))
  throw Error('Check architecture, compound and pitched roof settings. Enable home lots first.');
 const districts=q.pack===null?NW_DISTRICTS:nwReadGenerationPack(q.pack).engine.NW_DISTRICTS;
 if(q.charter!==null)nwValidateCharter(q.charter,districts);
 if(q.family!=='auto'&&!Object.hasOwn(NW_MASON_NAMES,q.family)&&!q.pack?.forms?.some(f=>'pack:'+f.id===q.family)&&
   !q.pack?.districts?.some(f=>'district:'+f.id===q.family))throw Error('Choose an available masonry family or load its generation pack.');
 const freeze=v=>{
  if(v&&typeof v==='object'){for(const x of Object.values(v))freeze(x);Object.freeze(v);}
  return v;
 };
 return freeze(structuredClone(q));
}
