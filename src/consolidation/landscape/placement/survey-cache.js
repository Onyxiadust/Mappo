// placement · survey cache
import {autoDecorationSources} from "./identity.js";
import {projectDecorationEdits} from "./overrides.js";
import {nwWorldCapacity} from "mappo:native";
import {nwValidateCanvas} from "../persistence/canvas.js";
import {nwForestInputs} from "../forest/picking.js";
import {
  freeYard,
} from "../../decorations/persistence/ownership.js";
import {
  lastYardSurvey, parcelYardCache,
} from "../../decorations/model/frame.js";
import {
  nwWoodSets,
} from "../forest/stands.js";
import {
  royalBase,
} from "../../decorations/catalog/estates.js";
import {
  surveyParcelYards,
} from "../../decorations/placement/survey.js";
import {
  yardAnchor, yardObject, yardRecord,
} from "../../decorations/model/records.js";

export function yardSurveyKey(plan,project,existing,appearance){
 const {areas,paths,roads,bounds}=plan;
 const {groundDetail,groundCoverage,decorationEdits,...settings}=appearance??{};
 if(settings.decorations)settings.decorations=settings.decorations.filter(row=>!row.independent);
 // Compare the actual inputs, including the evaluated scatter obstacles.
 // Ground detail on saved decorations only affects painting.
 const visualFree=JSON.stringify(settings,(k,v)=>k==='groundDetail'?undefined:v);
 return [JSON.stringify([areas,paths,roads,bounds]),JSON.stringify(project?.world),
  JSON.stringify(existing),nwWoodSets.get(existing)?.key,visualFree];
}

export function yardModel(plan,project,source,existing,appearance,indexRims=false,placement=null,watch=null,editor=!!watch){
 const clock=watch?.begin('yard-model');
 try{
 // Layer filtering must never resurvey, detach, or reorder decorations.
 plan=plan.decorPlan??plan;
 let data=parcelYardCache.get(plan);
 const woodKey=nwWoodSets.get(existing)?.key;
 if(data&&data.woodKey===woodKey&&data.source===source&&data.project===project&&data.appearance===appearance){
  watch?.count('yardHit');
  return data;
 }
 const gardens=[],fences=[],life=[];
 const lots=new Map(),items=[];
 for(const a of plan.areas)if(a.kind==='parcel'&&a.polygons[0]?.outer.length)lots.set(a.id,{anchor:yardAnchor(a),rows:[]});
 for(const row of appearance?.objects??[]){
  const lot=lots.get(row.targetId);
  if(lot&&row.settings.yard){lot.rows=row.settings.yard;lot.saved=true;}
 }
 const stored=appearance?.decorations??[];
 // New freehand items are drawn over the survey. Replaying their footprints
 // as generation inputs would displace the originals when copying a prop.
 const planting=nwWoodSets.get(existing)?.planting;
 const surveyed=planting?stored.slice():stored.filter(row=>!row.independent);
 lots.set(freeYard,{anchor:{x:0,y:0},rows:surveyed,saved:true});
 const key=yardSurveyKey(plan,project,existing,appearance);
 const free=lots.get(freeYard).rows,manual=free.length;
 // The single-use worker hint describes the final display survey only.
 // Archive canonicalization can reorder keys in records. Match all values
 // and array positions, including obstacle order, before using any rows.
 const hint=!planting&&yardModel.pending;
 const world=project?.world?.id;
 if(editor&&yardModel.local?.world!==world)yardModel.local=null;
 if(hint){
  function equal(a,b){
   if(a===b)return true;
   if(!a||!b||typeof a!=='object'||typeof b!=='object'||Array.isArray(a)!==Array.isArray(b))return false;
   const fields=Object.keys(a);
   return fields.length===Object.keys(b).length&&fields.every(k=>Object.hasOwn(b,k)&&equal(a[k],b[k]));
  }
  function matches(s,i){
   const t=hint.key[i];
   if(s===t)return true;
   if(typeof s!=='string'||typeof t!=='string')return false;
   // Private wood keys can also be opaque strings. A hint that cannot
   // be compared safely always falls back to a fresh placement survey.
   try{return equal(JSON.parse(s),JSON.parse(t));}
   catch{return false;}
  }
  const complete=()=>{
   if(!(hint.generated instanceof Map)||!Array.isArray(hint.wild)||
      !Array.isArray(hint.origins)||hint.origins.length!==hint.wild.length||
      !hint.wild.every(row=>row&&typeof row.kind==='string')||
      !hint.origins.every(k=>k===undefined||typeof k==='string'))return false;
   let count=0;
   for(const [id,lot] of lots)if(!lot.saved){
    const rows=hint.generated.get(id);
    if(!Array.isArray(rows)||!rows.every(row=>row&&typeof row.kind==='string'))return false;
    count++;
   }
   return count===hint.generated.size;
  };
  if(Array.isArray(hint.key)&&hint.key.length===key.length&&key.every(matches)&&complete()){
   for(let i=0;i<hint.wild.length;i++)if(hint.origins[i]!==undefined)
    autoDecorationSources.set(hint.wild[i],hint.origins[i]);
   lastYardSurvey={key,generated:hint.generated,wild:hint.wild};
   if(editor&&hint.passes instanceof Map)yardModel.local={world,passes:hint.passes};
   yardModel.pending=null;
  }
 }
 if(lastYardSurvey&&key.every((part,i)=>part===lastYardSurvey.key[i])){
  watch?.count('yardShared');
  // A reviewed plan and a separately reconstructed document can share
  // finished picking rows only when every input matches, including the
  // manual decorations and overrides deliberately omitted by the survey.
  const finished=editor&&lastYardSurvey.finished;
  if(finished&&finished.settings===JSON.stringify(appearance)){
   data={lots:finished.lots,items:finished.items,project,source,appearance,woodKey};
   parcelYardCache.set(plan,data);
   watch?.count('yardModelReuse');
   return data;
  }
  for(const [id,rows] of lastYardSurvey.generated)lots.get(id).rows=rows;
  for(const row of lastYardSurvey.wild)free.push(row);
 }else{
  if(placement)lots.probes=placement;
  // Keep one generation of local dependencies. The budget bounds retained
  // references only. Excess work always follows the original exact survey.
  const replay=!planting&&world&&appearance?.decorationDensity&&(editor||indexRims)?
   {previous:editor?yardModel.local?.passes:null,next:new Map(),remaining:65536,hits:0,misses:0,skipped:0}:null;
  if(replay){
   lots.replay=replay;
   if(editor){
    replay.watch=watch;replay.shore=new Map();replay.beforeShore=yardModel.local?.shore;
    replay.shoreRoom=16384;
   }
  }
  const span=watch?.begin('yard-placement');
  let plants;
  try{
   plants=surveyParcelYards(plan,project,existing,gardens,fences,life,lots,appearance,
    editor||indexRims||planting&&nwForestInputs.get(existing)?.indexRims===true);
  }finally{if(span)watch.end(span)}
  watch?.count('yardSurvey');
  if(replay){
   delete lots.replay;
   watch?.count('yardReuse',replay.hits);
   watch?.count('yardRebuilt',replay.misses);
   watch?.count('yardSkipped',replay.skipped);
   if(editor)yardModel.local={world,passes:replay.next,shore:replay.shore};
  }
  if(placement)delete lots.probes;
  for(const o of [...fences,...gardens,...plants,...life]){
   const lot=lots.get(o.parcelId);
   if(lot&&!lot.saved)lot.rows.push(yardRecord(o,lot.anchor));
  }
  const generated=new Map();
  for(const [id,lot] of lots)if(!lot.saved)generated.set(id,lot.rows);
  lastYardSurvey={key,generated,wild:free.slice(manual),passes:indexRims?replay?.next:null};
 }
 // Only the one-time grove survey commits companions as saved rows.
 // A live survey is display data. Its rows consume no saved record slots.
 const inputs=planting&&nwForestInputs.get(existing);
 if(inputs&&manual&&free.length>manual&&appearance.objects&&project?.world){
  const {combinedRecords}=nwValidateCanvas(appearance,project,undefined,inputs.palette,inputs.scatter).summary;
  const room=nwWorldCapacity(project.world).entities-combinedRecords;
  free.length=Math.min(free.length,manual+Math.max(0,room-1));
 }
 if(!planting)projectDecorationEdits(lots.get(freeYard),stored,free.slice(manual),appearance?.decorationEdits,project?.world?.id);
 for(const [id,lot] of lots)lot.rows.forEach((r,i)=>{
  const item=yardObject(id,lot.anchor,r,i),shade=lot.shades?.[i];
  if(shade!==undefined&&shade!==i)item.surveyIndex=shade;
  items.push(item);
 });
 // Keep the original indices for map edits. Pick figures before their bases.
 if(items.some(i=>royalBase(i.r.kind)))items.sort((a,b)=>Number(royalBase(b.r.kind))-Number(royalBase(a.r.kind)));
 data={lots,items,project,source,appearance,woodKey};
 if(editor&&!planting)lastYardSurvey.finished={lots,items,settings:JSON.stringify(appearance)};
 // Transfer the raw final survey, before user overrides, together with
 // the logical slots normally kept in a realm-private WeakMap.
 if(indexRims&&!planting&&lastYardSurvey){
  const {generated,wild}=lastYardSurvey;
  data.hint={key,generated,wild,passes:lastYardSurvey.passes,origins:wild.map(row=>autoDecorationSources.get(row))};
 }
 parcelYardCache.set(plan,data);
 return data;
 }finally{if(clock)watch.end(clock)}
}
