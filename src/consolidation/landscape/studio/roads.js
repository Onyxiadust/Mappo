// studio · roads
import {
  NW_ROAD_TONES, nwAppearanceDocumentCapabilities, nwCheckWorldBox, nwCreateStructureMeter, nwOpenStudioDraft,
  nwRoadBends, nwRoadTone, nwStartGeneration,
} from "mappo:native";
import {
  nwCanvasEmpty,
} from "../persistence/canvas.js";
import {
  nwEvaluateScatter,
} from "../forest/scatter.js";
import {
  r17Default, r17Names, r17WithFinish,
} from "../roads/finishes.js";

export const r17StudioSurfaces={...Object.fromEntries(Object.entries(r17Names).map(([key,name])=>[key,[name,'#f8f4e9']])),
 ...Object.fromEntries(Object.entries(NW_ROAD_TONES).slice(1))};

export const r17Solid=k=>k!=='auto'&&Object.hasOwn(NW_ROAD_TONES,k);

export function nwRoadDefaults(r){
 return {width:r.width,curve:r.points.length>2?50:0,type:r.incline??'ordinary',...r17Default};
}

export function* nwStudioRoadSteps(source,id,settings){
 const road=source.plan.roads.find(r=>r.id===id);
 if(!road)throw Error('Choose a road.');
 const roadSettings=new Map(source.roadSettings),base=roadSettings.get(id)?.base??road;
 const previous=roadSettings.get(id)?.values??nwRoadDefaults(base);
 const {width,curve,type,surface,weathering:rated=r17Default.weathering}=settings;
 const weathering=r17Solid(surface)||type==='footRamp'?r17Default.weathering:rated;
 if(!Number.isFinite(width)||width<Math.min(.5,base.width)||width>Math.max(24,base.width)||
    !Number.isInteger(curve)||curve<0||curve>100||!Object.hasOwn(r17StudioSurfaces,surface)||!Number.isInteger(weathering)||weathering<0||weathering>100||(type==='footRamp'&&surface!=='auto')||
    !(base.incline?['ramp','footRamp']:['ordinary']).includes(type))throw Error('Invalid road settings.');
 yield [12,'Checking road access'];
 const host=nwOpenStudioDraft(source.bytes);
 const bridges=world=>world.entities.filter(e=>e.kind==='bridgeSpan'&&e.geometry.intervals.some(i=>i.carrierId===id))
  .map(e=>e.id).sort().join('|');
 const originalBridges=bridges(host.view().document.project.world);
 function apply(intent){
  const review=host.previewRoad({...intent,targetId:id});
  if(review.effects.some(e=>e.id!==id&&!['accessPath','connection','bridgeSpan'].includes(e.kind)))
   throw Error('This edit would change another road or junction. Try a smaller adjustment.');
  host.applyMove(review,review.effects.map(e=>e.id));
 }
 if(width<road.width)apply({operation:'road-width',width});
 if(curve!==previous.curve)apply({operation:'road-reshape',interior:nwRoadBends(base,curve)});
 if(width>road.width)apply({operation:'road-width',width});
 yield [60,'Checking crossings and road surface'];
 const doc=structuredClone(host.view().document);
 if(bridges(doc.project.world)!==originalBridges)throw Error('This would add or remove a bridge. Try a smaller bend.');
 if(type!==previous.type)doc.project.world.entities.find(e=>e.id===id).payload.class=type;
 if(surface!==previous.surface&&(r17Solid(previous.surface)||r17Solid(surface)))nwRoadTone(doc,id,r17Solid(surface)?surface:'auto');
 if(surface!==previous.surface||weathering!==(previous.weathering??r17Default.weathering)){
  const canvas=r17WithFinish(doc.canvas,[id],{surface:r17Solid(surface)?'auto':surface,weathering});
  if(nwCanvasEmpty(canvas))delete doc.canvas;else doc.canvas=canvas;
 }
 if(width!==road.width||curve!==previous.curve)nwCheckWorldBox(doc.project.world,source.recipe);
 const next=nwAppearanceDocumentCapabilities(doc,nwCreateStructureMeter());
 const {bytes,view,planning}=nwStartGeneration('landscape',source.recipe).admit(next);
 const defaults=nwRoadDefaults(base);
 if(width===defaults.width&&curve===defaults.curve&&type===defaults.type&&surface==='auto'&&weathering===r17Default.weathering)roadSettings.delete(id);
 else roadSettings.set(id,{base,values:{width,curve,type,surface,weathering}});
 const result={...source,roadSettings,bytes,plan:view.plan,planning,propertyCanvas:doc.canvas};
 if(source.wilderness){
  const instances=doc.scatter?nwEvaluateScatter(doc.scatter,doc.project,nwCreateStructureMeter(),doc.palette).instances:[];
  result.wilderness={...source.wilderness,project:doc.project,palette:doc.palette,sources:doc.scatter?.sources??[],instances};
  result.summary={...source.summary,wild:{...source.summary.wild,instances:instances.length}};
 }else result.roadPalette=doc.palette;
 return result;
}
