// record fields · world-structure.js
import {
  NW_LIMITS, NW_TERRAIN_ADMISSION, nwAddressIn, nwArray, nwChoice, nwFail, nwNumber, nwPortKey, nwPositive,
  nwRecord, nwText, nwValidatePropertyTags, nwValidBuildingLabel, nwValidateImagePlacement, nwValidateImagery, nwXY,
} from "mappo:native";

export function nwOwnedOriginalPayload(p,kind,allocation,m){
 if(kind==='imageResource'){nwRecord(p,['imagery'],'image resource payload',m);nwValidateImagery(p.imagery,m);}
 else if(kind==='assetDefinition'){const functional=Object.getOwnPropertyDescriptor(p,'assetKind')?.value==='functional-building';nwRecord(p,['name','assetKind','height',...(functional?['ports']:[]),...(Object.hasOwn(p,'imageResourceId')?['imageResourceId']:[]),...(Object.hasOwn(p,'imagePlacement')?['imagePlacement']:[])],'asset definition payload',m);nwText(p.name,256,'asset name');nwChoice(p.assetKind,['decorative-building','functional-building'],'asset kind');nwPositive(p.height,NW_LIMITS.coordinate,'asset height');if(Object.hasOwn(p,'imageResourceId'))nwAddressIn(p.imageResourceId,allocation);if(Object.hasOwn(p,'imagePlacement'))nwValidateImagePlacement(p.imagePlacement,m);if(Object.hasOwn(p,'imageResourceId')!==Object.hasOwn(p,'imagePlacement'))nwFail('illustrated stamp requires both image resource and alignment');if(functional){nwOwnedOriginalPayload({functionalClass:'access-required',height:p.height,ports:p.ports},'building',allocation,m);if(p.ports.length!==1)nwFail('functional stamps require one entrance');}}
 else if(kind==='terrainBand'){
  const shaped=Object.hasOwn(p,'slopePercent');
  nwRecord(p,shaped?['name','parentId','deltaMm','slopePercent']:['name','parentId','deltaMm'],'terrain payload',m);
  if(shaped&&(!Number.isInteger(p.slopePercent)||p.slopePercent<0||p.slopePercent>=100))nwFail('invalid slope');
  nwText(p.name,256,'terrain name');
  if(p.parentId!==null)nwAddressIn(p.parentId,allocation);
  if(!Number.isSafeInteger(p.deltaMm)||!p.deltaMm||Math.abs(p.deltaMm)>NW_LIMITS.coordinate*1000)nwFail('invalid terrain rise');
 }
 else if(kind==='waterBody'){nwRecord(p,['waterKind','name'],'water payload',m);nwChoice(p.waterKind,['river','lake','ocean'],'water kind');nwText(p.name,256,'water name');}
 else if(kind==='bridgeSpan'){nwRecord(p,['name','deckWidth',...(Object.hasOwn(p,'appearance')?['appearance']:[])],'bridge payload',m);if(Object.hasOwn(p,'appearance'))nwChoice(p.appearance,['wood','stone','iron'],'bridge appearance');nwText(p.name,256,'bridge name');nwPositive(p.deckWidth,NW_LIMITS.coordinate,'deck width');}
 else if(kind==='junction'&&Object.hasOwn(p,'automaticLanding')){
  nwRecord(p,['automaticLanding'],'landing payload',m);
  if(p.automaticLanding!==true)nwFail('invalid automatic landing');
 }
 else if(kind==='settlement'||kind==='junction')nwRecord(p,[],'empty payload',m);
 else if(kind==='region'||kind==='parcel'){const tagged=kind==='parcel'&&Object.hasOwn(p,'tags');nwRecord(p,tagged?['role','tags']:['role'],'role payload',m);if(tagged)nwValidatePropertyTags(p,kind,m);nwChoice(p.role,[kind==='region'?'conceptual':'independent'],'role');}
 else if(kind==='road'||kind==='accessPath'){
  nwRecord(p,kind==='road'?['startId','endId','width','class','rights']:['width','rights'],'path payload',m);
  nwPositive(p.width,NW_LIMITS.coordinate,'width');nwChoice(p.rights,['public','closed'],'rights');
  if(kind==='road'){nwChoice(p.class,NW_TERRAIN_ADMISSION?['ordinary','ramp','footRamp']:['ordinary'],'road class');nwAddressIn(p.startId,allocation);nwAddressIn(p.endId,allocation);if(p.startId===p.endId)nwFail('same road endpoints');}
 }else{
  nwRecord(p,['functionalClass','height','ports',...(Object.hasOwn(p,'tags')?['tags']:[]),...(Object.hasOwn(p,'label')?['label']:[]),...(Object.hasOwn(p,'assetDefinitionId')?['assetDefinitionId']:[]),...(Object.hasOwn(p,'assetScale')?['assetScale']:[]),...(Object.hasOwn(p,'assetFrontage')?['assetFrontage']:[]),...(Object.hasOwn(p,'imagery')?['imagery']:[]),...(Object.hasOwn(p,'imageResourceId')?['imageResourceId']:[]),...(Object.hasOwn(p,'imagePlacement')?['imagePlacement']:[])],'building payload',m);
  if(Object.hasOwn(p,'tags'))nwValidatePropertyTags(p,kind,m);
  if(Object.hasOwn(p,'label')&&!nwValidBuildingLabel(p.label))nwFail('invalid building label');
  if(Object.hasOwn(p,'imageResourceId')){nwAddressIn(p.imageResourceId,allocation);if(Object.hasOwn(p,'imagery'))nwFail('image must use either inline pixels or one shared resource');}
  if(Object.hasOwn(p,'imagery'))nwValidateImagery(p.imagery,m);
  if(Object.hasOwn(p,'imagePlacement')){if(!p.imagery&&!p.imageResourceId)nwFail('image placement requires pixels');nwValidateImagePlacement(p.imagePlacement,m);}
  if(Object.hasOwn(p,'assetFrontage')){const f=nwRecord(p.assetFrontage,['polygonIndex','edgeIndex'],'asset frontage',m);nwNumber(f.polygonIndex,0,NW_LIMITS.polygons-1,'asset frontage polygon');nwNumber(f.edgeIndex,0,NW_LIMITS.vertices-1,'asset frontage edge');if(!Object.hasOwn(p,'assetDefinitionId')||p.functionalClass!=='access-required'||!Number.isSafeInteger(f.polygonIndex)||f.polygonIndex<0||f.polygonIndex>=NW_LIMITS.polygons||!Number.isSafeInteger(f.edgeIndex)||f.edgeIndex<0||f.edgeIndex>=NW_LIMITS.vertices)nwFail('invalid functional asset frontage');}
  if(Object.hasOwn(p,'assetScale')){nwPositive(p.assetScale,NW_LIMITS.coordinate,'asset scale');if(!Object.hasOwn(p,'assetDefinitionId'))nwFail('asset scale requires a template reference');}
  if(Object.hasOwn(p,'assetDefinitionId')){nwAddressIn(p.assetDefinitionId,allocation);if(p.functionalClass==='decorative'?p.ports.length!==0:p.functionalClass!=='access-required'||p.ports.length!==1)nwFail('unsupported asset instance function or entrance');}
  nwChoice(p.functionalClass,['access-required','decorative'],'building function');
  nwPositive(p.height,NW_LIMITS.coordinate,'height');
  const seen=new Set();
  for(const port of nwArray(p.ports,NW_LIMITS.ports,'ports',m)){
   nwRecord(port,['key','point','role'],'port',m);nwPortKey(port.key);
   if(seen.has(port.key))nwFail('duplicate port');seen.add(port.key);
   nwXY(port.point,m);nwChoice(port.role,['entrance'],'port role');
  }
 }
}
