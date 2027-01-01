// studio · road editor · nwMountEarth
import {
  NW_LAKE_DEFAULTS, NW_RIVER_DEFAULTS, compare, nwForestDefaults,
} from "mappo:native";
import {
  applyLocal, button, cardHint, cardTarget, crypto, dropProposal, forestRanges, lakeRanges, liveHint,
  localLock, localName, localPreview, localRange, localRanges, localSummary, localType, make, paint,
  pendingImage, presentProposal, progress, riverRanges, roadRanges, roadSizes, roadType, roadWidth,
  samples, stopLive, swatches, syncRoadSize, toneLabel, tones,
} from "mappo:context";
import {
  nwRoadDefaults, r17Solid, r17StudioSurfaces,
} from "./roads.js";
import {
  r17Default, r17Hints,
} from "../roads/finishes.js";
import {
  r17Thumbnail,
} from "../roads/swatches.js";

export function chooseTone(key){
  toneLabel.textContent='Surface · '+r17StudioSurfaces[key][0];
  const wear=roadRanges.get('weathering');
  wear.wrap.hidden=tones.hidden||r17Solid(key);
  if(wear.wrap.hidden){wear.input.value=r17Default.weathering;wear.display()}
  for(const [value,b] of swatches){
   if(!tones.hidden&&b.firstElementChild?.tagName==='CANVAS')r17Thumbnail(b.firstElementChild,value);
   b.setAttribute('aria-pressed',String(key===value));
   b.style.outline=key===value?'2px solid #204f41':'none';
  }
 }

export async function stageLocal(target,settings,automatic=false){
  const {source,entity,road,river,lake,forest}=target;
  const kind=road?'road':river?'river':lake?'lake-outline':forest?'forest':'settlement';
  const job=progress.start('Checking preview',true);
  localLock(automatic?'live':'preview');
  try{
   // The live timer has already yielded to input. Manual previews still
   // give the progress panel a frame before starting the work.
   if(automatic)job.report(5,'Checking proposed changes');
   else await job.step(5,'Checking proposed changes');
   const result=await localPreview(job,{kind,source,entity:forest??entity,settings,polygons:null,
    seed:automatic&&forest?null:target.previewSeed??crypto.getRandomValues(new Uint32Array(1))[0],preserve:true});
   if(!job.current())return;
   localLock(false);
   if(automatic)stopLive();
   applyLocal.disabled=false;
   if(cardTarget!==target||JSON.stringify(readLocal())!==JSON.stringify(settings)){progress.clear();dropProposal();return;}
   presentProposal({target,city:result.city,key:JSON.stringify(settings),automatic,
    summary:localSummary.textContent,label:applyLocal.textContent,hint:applyLocal.dataset.hint,note:cardHint.textContent,
    detail:road?Number(settings.width.toFixed(3))+' m · '+(settings.type==='footRamp'?'Foot ramp':settings.type==='ramp'?'Road ramp':r17StudioSurfaces[settings.surface][0])+' · ':
     river?Number((source.channels.get(river).width*settings.width/100).toFixed(3))+' m channel · ':
     forest?result.city.wilderness.instances.filter(i=>i.sourceKey===forest).length+' plants and rocks · ':
     lake?settings.size+'% size · ':result.city.characterReport&&(settings.wealth!==50||settings.commerce!==50)?result.city.characterReport.shops+' shops · '+result.city.characterReport.altered+' resized · ':result.homes==null?'':result.homes+(result.homes===1?' home · ':' homes · ')});
   job.finish('Preview ready');
   if(!automatic)compare.focus({preventScroll:true});
  }catch(error){
   if(!job.current())return;
   progress.clear();localLock(false);dropProposal();
   if(automatic){
    // Keep Discard available while the user corrects an invalid shoreline.
    applyLocal.textContent='Preview unavailable';
   }else if(target.original&&target.original!==JSON.stringify(settings))applyLocal.disabled=true;
   let reason=error.message;
   if(road&&reason.includes('access route intersects road outside terminal'))
    reason='The road would cross a driveway away from its entrance. Try a smaller change to the bend or width.';
   if(road&&reason.includes('junction corridor contact'))
    reason='There is not enough room at a junction. Try a narrower road or a smaller bend.';
   cardHint.textContent='Preview unavailable. '+reason;
   if(pendingImage)paint();
  }
 }

export function readLocal(){
  if(cardTarget.road)return {
   weathering:roadRanges.get('weathering').input.valueAsNumber,
   width:roadWidth.input.valueAsNumber,curve:roadRanges.get('curve').input.valueAsNumber,
   type:cardTarget.record.incline?roadType.value:'ordinary',
   surface:[...swatches].find(([,b])=>b.getAttribute('aria-pressed')==='true')[0]
  };
  if(cardTarget.river)return Object.fromEntries([...riverRanges].map(([key,{input}])=>[key,input.valueAsNumber]));
  if(cardTarget.lake||cardTarget.forest)return Object.fromEntries([...(cardTarget.lake?lakeRanges:forestRanges)].map(([key,{input}])=>[key,input.valueAsNumber]));
  const values={name:localName.value.trim(),type:localType.value};
  for(const [key,{input}] of localRanges)values[key]=input.valueAsNumber;
  if(values.limit===301)values.limit=0;
  return values;
 }

export function fillLocal(settings){
  const {source,town,forest,lake,river,road}=cardTarget;
  if(road){
   const base=source.roadSettings?.get(road)?.base??cardTarget.record;
   const values=settings??nwRoadDefaults(base);
   const choices=base.incline?[['ramp','Road ramp'],['footRamp','Foot ramp']]:
    [['custom','Custom width'],['lane','Lane · 3 m'],['street','Street · 6 m'],['avenue','Avenue · 10 m']];
   roadType.replaceChildren(...choices.map(([value,text])=>new Option(text,value)));
   roadWidth.input.min=Math.min(.5,base.width);roadWidth.input.max=Math.max(24,base.width);
   for(const [key,{input,display}] of roadRanges){input.value=values[key]??r17Default[key];display();}
   if(base.incline)roadType.value=values.type;
   else syncRoadSize();
   tones.hidden=values.type==='footRamp';
   chooseTone(values.surface);
   cardHint.textContent=base.incline?'Changes preview automatically. Ramps must meet grade limits. Foot ramps use the path surface.':'Changes preview automatically. Junctions, entrances and crossings stay connected.';
   return;
  }
  if(river){
   const values=settings??NW_RIVER_DEFAULTS;
   for(const [key,{input,display}] of riverRanges){input.value=values[key];display();}
   cardHint.textContent='Changes preview automatically. Outlets and tributaries stay connected. Bridges adjust to the banks.';
   return;
  }
  if(lake){
   const values=settings??NW_LAKE_DEFAULTS;
   for(const [key,{input,display}] of lakeRanges){input.value=values[key];display();}
   cardHint.textContent='Changes preview automatically. Water connections stay fixed. Bridges adjust to the new shore.';
   return;
  }
  if(forest){
   const base=source.forestSettings?.get(forest)?.base??source.wilderness.sources.find(s=>s.key===forest);
   const values=settings??nwForestDefaults(base);
   for(const [key,{input,display}] of forestRanges){input.value=values[key];display();}
   cardHint.textContent='Changes preview automatically. Tree mix affects only trees. Placement depends on available space.';
   return;
  }
  const {density,architecture}=source.recipe.regionPlan;
  localName.value=settings?.name??'';
  localName.placeholder='Settlement '+town;
  localType.value=settings?.type??'auto';
  localType.parentNode.hidden=!architecture;
  for(const [key,{input,display,wrap}] of localRanges){
   wrap.hidden=!architecture&&['commerce','wealth'].includes(key);
   input.value=key==='limit'?settings?.limit||301:settings?.[key]??(key==='density'?density[town]??density[0]:50);
   display();
  }
  cardHint.textContent=liveHint;
 }

roadType.onchange=()=>{
  tones.hidden=roadType.value==='footRamp';
  if(tones.hidden)chooseTone('auto');else roadRanges.get('weathering').wrap.hidden=false;
  if(roadSizes[roadType.value]){
   roadWidth.input.value=roadSizes[roadType.value];roadWidth.display();
  }
 };

localRange('weathering','Weathering','Adds worn patches, cracks and traces of grass to the surface.',100,'road');

for(const [key,[name,color]] of Object.entries(r17StudioSurfaces)){
  const sample=button(samples,'earth-road-tone-'+key,'',()=>chooseTone(key));
  sample.setAttribute('aria-label',name);
  sample.dataset.hint=r17Hints[key]??name+' applies a solid surface color to this segment. Bridge decks retain their own material.';
  sample.style.cssText='background:'+color+';width:100%;min-width:0;height:31px;padding:0;border:1px solid #26392b44;border-radius:6px;outline-offset:1px';
  if(!r17Solid(key)){
   const tile=make(sample,'canvas');tile.setAttribute('aria-hidden','true');
   tile.style.cssText='display:block;position:static;width:100%;height:100%;pointer-events:none;border-radius:5px';
  }
  swatches.set(key,sample);
 }
