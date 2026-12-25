// placement · survey cache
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

export function yardModel(plan,project,source,existing,appearance){
 // Layer filtering must never resurvey, detach, or reorder decorations.
 plan=plan.decorPlan??plan;
 let data=parcelYardCache.get(plan);
 const woodKey=nwWoodSets.get(existing)?.key;
 if(data&&data.woodKey===woodKey&&data.source===source&&data.project===project&&data.appearance===appearance)return data;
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
 if(lastYardSurvey&&key.every((part,i)=>part===lastYardSurvey.key[i])){
  for(const [id,rows] of lastYardSurvey.generated)lots.get(id).rows=rows;
  for(const row of lastYardSurvey.wild)free.push(row);
 }else{
  const plants=surveyParcelYards(plan,project,existing,gardens,fences,life,lots,appearance);
  for(const o of [...fences,...gardens,...plants,...life]){
   const lot=lots.get(o.parcelId);
   if(lot&&!lot.saved)lot.rows.push(yardRecord(o,lot.anchor));
  }
  const generated=new Map();
  for(const [id,lot] of lots)if(!lot.saved)generated.set(id,lot.rows);
  lastYardSurvey={key,generated,wild:free.slice(manual)};
 }
 // Preserve the original visible survey on older, nearly full maps. Sparse
 // edits and new freehand rows must never truncate unrelated scenery.
 const inputs=nwForestInputs.get(existing);
 if(inputs&&manual&&free.length>manual&&appearance.objects&&project?.world){
  const {combinedRecords}=nwValidateCanvas(appearance,project,undefined,inputs.palette,inputs.scatter).summary;
  const additions=planting?0:stored.length-manual+(appearance.decorationEdits?.length??0);
  const room=nwWorldCapacity(project.world).entities-combinedRecords+additions;
  free.length=Math.min(free.length,manual+Math.max(0,room-1));
 }
 if(!planting)projectDecorationEdits(lots.get(freeYard),stored,free.slice(manual),appearance?.decorationEdits,project?.world?.id,manual);
 for(const [id,lot] of lots)lot.rows.forEach((r,i)=>{
  const item=yardObject(id,lot.anchor,r,i),shade=lot.shades?.[i];
  if(shade!==undefined&&shade!==i)item.surveyIndex=shade;
  items.push(item);
 });
 // Keep the original indices for map edits. Pick figures before their bases.
 if(items.some(i=>royalBase(i.r.kind)))items.sort((a,b)=>Number(royalBase(b.r.kind))-Number(royalBase(a.r.kind)));
 data={lots,items,project,source,appearance,woodKey};
 parcelYardCache.set(plan,data);
 return data;
}
