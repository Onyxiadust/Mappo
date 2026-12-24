// mountain style · world-canvas.js
import {
  NW_CANVAS_SCHEMA, nwCanvasFail, nwCharacterCheck,
} from "mappo:native";
import {
  mountainRoot,
} from "../render/terrace-style.js";

NW_CANVAS_SCHEMA.$defs.objectSettings.properties.mountain={
 type:'object',additionalProperties:false,required:['texture','weathering'],
 properties:{texture:{type:'string',enum:['gold','sandstone','highlands']},weathering:{type:'number',minimum:0,maximum:100}}
};

export function nwCanvasTarget(e,settings){
 if(settings.mountain&&(e?.kind!=='terrainBand'||e.payload.parentId!=null||e.payload.deltaMm<=0||
    !Number.isInteger(settings.mountain.weathering)))nwCanvasFail('A mountain finish needs a raised base and whole percent.');
 const fields=settings.generatedRoofFields;
 if(fields&&(!fields.length||new Set(fields).size!==fields.length||fields.some(k=>!Object.hasOwn(settings.roof??{},k))))
  nwCanvasFail('generated fields must identify distinct roof values');
 if(settings.character){
  if(!['region','settlement'].includes(e?.kind))nwCanvasFail('character requires a region or settlement');
  if(settings.character.influence!==undefined&&(e.kind!=='region'||Object.keys(settings.character).length===1))
   nwCanvasFail('influence requires a region with local appearance settings');
  nwCharacterCheck(settings.character);
 }
 const family={settlement:'ground.settlement',region:'ground.region',parcel:'ground.parcel',road:'road',accessPath:'path',waterBody:'water.'+e?.payload?.waterKind,bridgeSpan:'bridge.'+(e?.payload?.appearance??'wood')}[e?.kind];
 if(!e||settings.roof&&e.kind!=='building'||settings.surfaces&&(!family||Object.keys(settings.surfaces).some(k=>k!==family)))nwCanvasFail('incompatible or missing target');
}

export function nwCanvasAfterPhysical(state,before,after,intent,effects,m,addresses=[]){
 if(!state)return state;const text=JSON.stringify(state);m.spend(1+Math.ceil(text.length/64));const s=JSON.parse(text),old=new Map(before.world.entities.map(e=>[e.id,e])),es=new Map(after.world.entities.map(e=>[e.id,e])),created=effects.filter(e=>e.action==='create'&&es.has(e.id)).map(e=>es.get(e.id));m.spend(1+before.world.entities.length+after.world.entities.length+created.length);
 const deadObjects=s.objects.filter(r=>!es.has(r.targetId)),deadRegions=s.regions.filter(r=>!es.has(r.regionId));s.objects=s.objects.filter(r=>es.has(r.targetId));s.regions=s.regions.filter(r=>es.has(r.regionId));
 // The established copy builder emits created physical roots in source order.
 const roots=intent.targetIds??(intent.targetId?[intent.targetId]:[]),sourceRows=roots.map(id=>old.get(id)).filter(Boolean),newRoots=created.filter(e=>sourceRows.some(a=>a.kind===e.kind));
 const addressMap=new Map(addresses.map(r=>[r.key,r.id]));
 if(intent.operation==='terrain-copy'&&intent.parentId===null){
  const row=state.objects.find(r=>r.targetId===mountainRoot(old,intent.targetId));
  const dst=es.get(addressMap.get('terrain'))??newRoots.find(e=>e.payload.parentId===null);
  if(row?.settings.mountain&&dst)s.objects.push({targetId:dst.id,settings:{mountain:{...row.settings.mountain}}});
 }
 if(intent.operation==='replicate'&&intent.mode.startsWith('copy'))for(let i=0;i<sourceRows.length;i++){const src=sourceRows[i],dst=es.get(addressMap.get(src.id));if(!dst||dst.kind!==src.kind)nwCanvasFail('copy metadata correspondence','INTERNAL_VERIFICATION_DEFECT');const row=state.objects.find(r=>r.targetId===src.id);if(row)s.objects.push({targetId:dst.id,settings:JSON.parse(JSON.stringify(row.settings))});const region=state.regions.find(r=>r.regionId===src.id);if(region){const pos=s.regions.findIndex(r=>r.regionId===src.id);s.regions.splice(pos+1,0,{regionId:dst.id,settings:JSON.parse(JSON.stringify(region.settings))});}}
 if(['road-split','land-split','split'].includes(intent.operation)){const row=state.objects.find(r=>r.targetId===intent.targetId),region=state.regions.find(r=>r.regionId===intent.targetId),src=old.get(intent.targetId);for(const e of created.filter(e=>e.kind===src?.kind)){if(row)s.objects.push({targetId:e.id,settings:JSON.parse(JSON.stringify(row.settings))});if(region)s.regions.splice(s.regions.findIndex(r=>r.regionId===src.id)+1,0,{regionId:e.id,settings:JSON.parse(JSON.stringify(region.settings))});}}
 for(const dead of deadObjects){const e=old.get(dead.targetId);if(intent.operation?.includes('merge')){const candidates=effects.filter(f=>f.action!=='retire'&&es.get(f.id)?.kind===e?.kind).map(f=>es.get(f.id)),survivor=es.get(intent.targetId)?.kind===e?.kind?es.get(intent.targetId):candidates.length===1?candidates[0]:null;if(!survivor)nwCanvasFail('resolve appearance before ambiguous merge','CONSENT_REQUIRED');const row=s.objects.find(r=>r.targetId===survivor.id);if(row&&JSON.stringify(row.settings)!==JSON.stringify(dead.settings))nwCanvasFail('resolve conflicting overrides before merging','CONSENT_REQUIRED');if(survivor&&!row)s.objects.push({targetId:survivor.id,settings:dead.settings});}}
 for(const dead of deadRegions)if(intent.operation?.includes('merge')){const candidates=effects.filter(f=>f.action!=='retire'&&es.get(f.id)?.kind==='region').map(f=>es.get(f.id)),survivor=es.get(intent.targetId)?.kind==='region'?es.get(intent.targetId):candidates.length===1?candidates[0]:null;if(!survivor)nwCanvasFail('resolve region appearance before merge','CONSENT_REQUIRED');const row=s.regions.find(r=>r.regionId===survivor.id);if(row&&JSON.stringify(row.settings)!==JSON.stringify(dead.settings))nwCanvasFail('resolve conflicting region overrides before merging','CONSENT_REQUIRED');if(!row)s.regions.push({regionId:survivor.id,settings:dead.settings});}
 for(const row of s.objects){const e=es.get(row.targetId);try{nwCanvasTarget(e,row.settings);}catch{nwCanvasFail('clear incompatible appearance override before physical change','CONSENT_REQUIRED');}}
 return s;
}
