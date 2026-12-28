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

export function nwPlantTrees(document,placements=null,firstDensity=false,options={}){
 const {meter=nwCreateStructureMeter(),plantCells=new Map(),opening=false}=options;
 const {scatter,project,palette,canvas}=document;
 const shrub=r=>r.appearance?.kind==='builtin'&&r.appearance.key==='shrub';
 const plant=r=>nwForestTree(r)||shrub(r);
 const fresh=scatter?.sources.some(s=>s.variants.some(plant)&&s.operations.some(o=>o.mode==='paint'));
 if(!fresh&&!firstDensity)return document;
 // Evaluate the original mix just once. Resampling shrubs after pulling out
 // the trees can populate precisely the same grid cells a second time.
 const all=placements??(fresh?nwEvaluateScatter(scatter,project,meter,palette,plantCells,opening).instances:[]);
 const plantedSources=new Set();
 for(const row of all)if(plant(row)){
  plantedSources.add(row.sourceKey);
  // A Studio preview already has the visible positions. Only the committed
  // evaluation needs to reserve cells currently hidden behind obstacles.
  if(placements&&!options.plantCells){
   if(!plantCells.has(row.sourceKey))plantCells.set(row.sourceKey,new Set());
   plantCells.get(row.sourceKey).add(row.id);
  }
 }
 // A wholly obstructed mixed brush can still have future plant cells.
 // Preserve genuinely empty presets and previously consumed masks unchanged.
 for(const s of scatter?.sources??[]){
  // A plant-only grove is spent even where terrain blocked every point.
  // Keep the original mask-free preset available for its first stroke.
  if(s.variants.every(plant)&&s.operations.some(o=>o.mode==='paint')&&s.density>0){
   plantedSources.add(s.key);
   continue;
  }
  if(opening)continue;
  const cells=plantCells.get(s.key);
  if(!cells?.size)continue;
  for(const id of s.suppressed)cells.delete(id);
  if(cells.size)plantedSources.add(s.key);
 }
 if(!plantedSources.size&&!firstDensity)return document;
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
 // The source also owns rock/stamp identities and their spacing. Mask
 // consumed cells after priority selection so prop poses never get rerolled.
 // An unused preset has nothing to consume, even alongside a painted source.
 const sources=[];
 for(const s of scatter?.sources??[]){
  if(!plantedSources.has(s.key)){sources.push(s);continue}
  const variants=s.variants.filter(v=>!plant(v));
  if(!variants.length)continue;
  if(opening){
   // Keep the existing RW-15 interpretation of archives that predate
   // editable vegetation. Committed mixed sources have no live plants.
   const weight=list=>list.reduce((n,v)=>n+v.weight,0);
   sources.push({...s,variants,density:s.density*(weight(variants)/weight(s.variants))});
   continue;
  }
  const suppressed=new Set(s.suppressed);
  for(const id of plantCells.get(s.key))suppressed.add(id);
  sources.push({...s,suppressed:[...suppressed]});
 }
 const result={...document};
 if(sources.length)result.scatter={...scatter,sources};
 else delete result.scatter;
 if(decorations.length)result.canvas={...(canvas??nwEmptyCanvas()),decorations};
 // Companion trees and shrubs are also a placement decision. Survey them
 // once while the grove is being created. Later edits must never plant a
 // replacement inside the clearing. Rocks and other detail stay automatic.
 const grove=scatter?.sources.some(s=>s.operations[0]?.key==='grove'&&plantedSources.has(s.key));
 if((grove||firstDensity)&&canvas?.decorationDensity&&!canvas.landscapeEdited&&decorations.length){
  const {instances}=nwScatterPresentation(result.scatter,project,palette,decorations,options.presentation);
  const woods=nwWoodSets.get(instances);
  if(woods){
   // Use a private survey input so the placement pass cannot be reused by
   // the editor or worker after the document is committed.
   const survey=instances.slice();
   // Persistent Studio companions must not depend on a newly allocated
   // world ID. Existing saves and manual brushes keep their own layout.
   const plantingSeed=options.studio?scatter?.sources[0]?.seed:undefined;
   nwWoodSets.set(survey,{...woods,planting:true,plantingSeed,key:'plant:'+woods.key});
   nwForestInputs.set(survey,{palette,scatter:result.scatter,indexRims:options.studio===true||options.preview===true||opening&&options.indexRims===true});
   const model=yardModel(nwRenderPlan(project),project,result.scatter,survey,result.canvas,false,options.probes);
   const rows=model.lots.get(freeYard).rows;
   const planted=decorations.slice();
   const stable=v=>Math.round(v*1e8)/1e8||0;
   for(let i=decorations.length;i<rows.length;i++){
    const r=rows[i];
    if(r.kind!=='oak'&&r.kind!=='shrub')continue;
    // A companion becomes a parent on the next survey. Its coordinates
    // feed the woodland seed verbatim. Discard browser trig noise once,
    // before the first save, never when reading an existing parent or key.
    const row={...r,x:stable(r.x),y:stable(r.y),turn:stable(r.turn)};
    if(taken.has(site(row)))continue;
    taken.add(site(row));planted.push(row);
   }
   result.canvas={...result.canvas,decorations:planted};
  }
 }
 return options.preview||placements&&!options.plantCells?result:nwAppearanceDocumentCapabilities(result,meter);
}
