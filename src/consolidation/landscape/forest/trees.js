// Forests decide where to plant. The editor owns the resulting ordinary
// independent decorations, including their transforms and appearance.
import {nwRenderPlan} from "../../elevation/render/plan.js";
import {styledDecoration} from "../../decorations/model/styles.js";
import {freeYard} from "../../decorations/persistence/ownership.js";
import {yardModel} from "../placement/survey-cache.js";
import {nwWoodSets} from "./stands.js";
import {nwForestInputs,nwScatterPresentation} from "./picking.js";
import {nwEvaluateScatter} from "./scatter.js";
import {
  nwAppearanceDocumentCapabilities, nwCreateStructureMeter, nwEmptyCanvas,
} from "mappo:native";

export function nwForestTree(row){
 const a=row.appearance;
 return a?.kind==='builtin'&&(a.key==='oak'||a.key==='pine');
}

export function nwPlantTrees(document,placements=null,firstDensity=false){
 const {scatter,project,palette,canvas}=document;
 const shrub=r=>r.appearance?.kind==='builtin'&&r.appearance.key==='shrub';
 const plant=r=>nwForestTree(r)||shrub(r);
 const fresh=scatter?.sources.some(s=>s.variants.some(plant));
 if(!fresh&&!firstDensity)return document;
 // Evaluate the original mix just once. Resampling shrubs after pulling out
 // the trees can populate precisely the same grid cells a second time.
 const all=placements??(fresh?nwEvaluateScatter(scatter,project,nwCreateStructureMeter(),palette).instances:[]);
 const decorations=[...(canvas?.decorations??[])];
 const site=r=>r.x+','+r.y;
 const taken=new Set();
 for(const row of decorations){
  if(['oak','spruce','shrub','apple','pear','birch','cherry','cypress'].includes(row.kind))taken.add(site(row));
 }
 function place(t,kind){
  const key=site(t);
  if(taken.has(key))return;
  taken.add(key);
  const radius=t.radius,pine=kind==='spruce';
  const style=kind==='shrub'?(radius<.6?0:radius<.885?1:2):(radius<1.32?0:radius<1.98?1:2);
  const row=styledDecoration(kind,t.x,t.y,t.rotationDegrees,style);
  // Spruces use a diameter. Broadleaf trees and shrubs store the radius.
  if(!pine&&radius>3*row.size)row.size=Math.min(5,radius);
  row.scale=Math.max(.25,Math.min(3,(pine?2:1)*radius/row.size));
  decorations.push(row);
 }
 // Keep existing edits, then plant trees before shrubs regardless of source
 // order. A legacy RW-14 shrub directly beneath a tree is consumed here.
 for(const t of all)if(nwForestTree(t))place(t,t.appearance.key==='pine'?'spruce':'oak');
 for(const t of all)if(shrub(t))place(t,'shrub');
 // Only non-vegetation variants remain live after applying a grove.
 const sources=[];
 for(const s of scatter?.sources??[]){
  const variants=s.variants.filter(v=>!plant(v));
  if(!variants.length)continue;
  if(variants.length===s.variants.length){sources.push(s);continue}
  const weight=list=>list.reduce((n,v)=>n+v.weight,0);
  sources.push({...s,variants,density:s.density*(weight(variants)/weight(s.variants))});
 }
 const result={...document};
 if(sources.length)result.scatter={...scatter,sources};
 else delete result.scatter;
 if(decorations.length)result.canvas={...(canvas??nwEmptyCanvas()),decorations};
 // Companion trees and shrubs are also a placement decision. Survey them
 // once while the grove is being created. Later edits must never plant a
 // replacement inside the clearing. Rocks and other detail stay automatic.
 const grove=scatter?.sources.some(s=>s.operations[0]?.key==='grove'&&s.variants.some(plant));
 if((grove||firstDensity)&&canvas?.decorationDensity&&!canvas.landscapeEdited&&decorations.length){
  const {instances}=nwScatterPresentation(result.scatter,project,palette,decorations);
  const woods=nwWoodSets.get(instances);
  if(woods){
   // Use a private survey input so the placement pass cannot be reused by
   // the editor or worker after the document is committed.
   const survey=instances.slice();
   nwWoodSets.set(survey,{...woods,planting:true,key:'plant:'+woods.key});
   nwForestInputs.set(survey,{palette,scatter:result.scatter});
   const model=yardModel(nwRenderPlan(project),project,result.scatter,survey,result.canvas);
   const rows=model.lots.get(freeYard).rows;
   const planted=decorations.slice();
   for(let i=decorations.length;i<rows.length;i++){
    const r=rows[i];
    if((r.kind==='oak'||r.kind==='shrub')&&!taken.has(site(r))){
     taken.add(site(r));planted.push(r);
    }
   }
   result.canvas={...result.canvas,decorations:planted};
  }
 }
 return placements?result:nwAppearanceDocumentCapabilities(result,nwCreateStructureMeter());
}
