// editor · reopen · nwMountPreview
import {nwLedgerMeasure} from 'mappo:native';
import {
  adminCloseMenu, camera, canvasCenter, collection, committedDecorCounts, disconnectedIds, displayUI, el, filterCache,
  gesture, hideCursorTip, inspectSelection, lastPick, layerCache, layers, layersUI, layoutFitPending,
  navigatorUI, savedGroups, selectedId, selectedIds, surveyReset, syncAcceptedOptions, syncLayers,
  syncPivot,
} from "mappo:context";
import {
  countryCoverage, countryDefault, syncCountry,
} from "../ground/coverage.js";
import {
  syncStudioVerge, vergeDensity,
} from "../ground/settings.js";

import {nwScatterPresentation} from "../forest/picking.js";
import {yardModel} from "../placement/survey-cache.js";

export function show(view,keep=false,nextSelection=null){
  hideCursorTip?.();
  collection?.refresh();surveyReset(true);savedGroups.adopt(view.session);adminCloseMenu();layerCache=null;filterCache=null;
  const priorIds=selectedIds;
  const w=view.document.project.world,counts={};for(const e of w.entities)counts[e.kind]=(counts[e.kind]||0)+1;
  if(!keep&&layersUI){layers.change('reset');layersUI.close();displayUI?.reset();}
  countryCoverage=view.document.canvas?.groundCoverage??countryDefault;syncCountry();
  vergeDensity=view.document.canvas?.groundDetail??100;
  syncStudioVerge();displayUI?.sync();
  if(layersUI){
   // Count the committed model even when the editor hides part of it.
   let count=committedDecorCounts.get(view);
   if(count===undefined){
    const timer=nwLedgerMeasure.watch;
    const span=timer?.begin('yard-count');
    try{
     const {project,scatter=null,palette,canvas=null}=view.document;
     const clock=timer?.begin('yard-scatter');
     let instances;
     try{({instances}=nwScatterPresentation(scatter,project,palette,canvas?.decorations))}
     finally{timer?.end(clock)}
     // Prime the same accepted model that paint and picking will consume.
     count=yardModel(view.plan,project,scatter,instances,canvas,false,null,timer,true).items.length;
     committedDecorCounts.set(view,count);
    }finally{timer?.end(span)}
   }
   counts.decor=count;
   syncLayers(counts);
  }
  disconnectedIds=view.plan.areas.filter(a=>a.kind==='building'&&a.disconnected).map(a=>a.id).sort();
  const nextDisconnected=el('nw-next-disconnected');nextDisconnected.textContent=disconnectedIds.length+' disconnected'+(disconnectedIds.length?' · Find next':'');nextDisconnected.dataset.count=String(disconnectedIds.length);
  el('nw-title').textContent=w.name;
  const mapName=el('nw-map-name');if(mapName)mapName.textContent=mapName.title=w.name;
  el('nw-counts').textContent=(counts.road||0)+' roads · '+(counts.building||0)+' buildings · '+(counts.parcel||0)+' parcels';
  el('nw-identity').textContent=w.id;
  el('nw-revision').textContent=String(view.revision);
  const v=view.document.workspace?.view;
  if(!keep){navigatorUI?.reset();lastPick=null;camera=v&&!v.fitOnLoad?{...v.camera}:null;canvasCenter=null;layoutFitPending=false;}gesture=null;selectedId=null;selectedIds=[];
  const list=el('nw-entity'),entities=w.entities.filter(e=>!['assetDefinition','imageResource'].includes(e.kind)).sort((a,b)=>a.kind<b.kind?-1:a.kind>b.kind?1:a.id<b.id?-1:a.id>b.id?1:0);
  syncAcceptedOptions(list,[['','No selection'],...entities.map(e=>[e.id,e.kind+' · '+e.id.slice(e.id.lastIndexOf(':')+1)])],keep);
  for(const field of ['nw-road-start','nw-road-end']){
   const select=el(field),prior=select.value,rows=[['','Choose junction']];
   for(const e of entities)if(e.kind==='junction')rows.push([e.id,'Junction '+e.id.slice(e.id.lastIndexOf(':')+1)+' · '+e.geometry.position.x+', '+e.geometry.position.y]);
   syncAcceptedOptions(select,rows,keep);if(keep&&select.value!==prior&&rows.some(([value])=>value===prior))select.value=prior;
  }
  if(!keep)syncPivot(null);inspectSelection(nextSelection??(keep?priorIds:[]),keep?priorIds:[]);
 }
