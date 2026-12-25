// persistence · canvas
import {
  NW_CANVAS_SCHEMA, nwCanvasBuildCells, nwCanvasFail, nwCanvasFreeze, nwCanvasMark, nwCanvasSameOrder,
  nwCanvasStructural, nwCharacterCheck, nwCharacterIndex, nwCharacterVisit, nwCreateStructureMeter,
  nwEmptyCanvas, nwGeometryWorldPolygons, nwIsNativeWorkMeter, nwPaletteAppearanceRecordCount,
  nwValidateScatterState, nwWorldRecordsFit,
} from "mappo:native";
import {
  validateDecorations,
} from "./rows.js";
import {
  validateYard, yardNames,
} from "../../decorations/persistence/yard-schema.js";

export function nwCanvasEmpty(s){return s.groundCoverage===undefined&&s.groundDetail===undefined&&s.decorationDensity===undefined&&!s.landscapeEdited&&!s.decorations?.length&&!s.decorationEdits?.length&&!Object.keys(s.defaults).length&&!s.regions.length&&!s.objects.length;}

export function nwCanvasTarget(e,settings){
 if(settings.yard)validateYard(e,settings.yard);
 if(settings.roadFinish&&(e?.kind!=='road'||!Number.isInteger(settings.roadFinish.weathering)))nwCanvasFail('Choose a road and a whole weathering percentage.');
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

export function nwValidateCanvas(state,project,m=nwCreateStructureMeter(),palette=null,scatter=null){
 if(!nwIsNativeWorkMeter(m))nwCanvasFail('native meter required');const s=nwCanvasStructural(state,NW_CANVAS_SCHEMA,m),es=new Map(project.world.entities.map(e=>{m.spend();return[e.id,e];}));let surfaces=0,roofs=0,lights=0;
 const count=settings=>{surfaces+=Object.keys(settings.surfaces??{}).length;roofs+=settings.roof||settings.character?1:0;lights+=settings.lighting?1:0;};count(s.defaults);
 for(const [rows,key]of [[s.regions,'regionId'],[s.objects,'targetId']]){const seen=new Set();for(const row of rows){m.spend();const e=es.get(row[key]);if(seen.has(row[key])||!e)nwCanvasFail('duplicate/missing target');seen.add(row[key]);if(key==='regionId'){if(e.kind!=='region')nwCanvasFail('region required');}else nwCanvasTarget(e,row.settings);count(row.settings);}}
 // Charge spatial work on admission regardless of any warm display cache.
 let census;
 for(const row of s.objects)if(row.settings.character){
  census??=nwCharacterIndex(project,m);
  nwCharacterVisit(census,row.targetId,null,m);
 }
 if(!nwCanvasSameOrder(s,palette))nwCanvasFail('region priority conflicts with Palette');s.objects.sort((a,b)=>a.targetId<b.targetId?-1:a.targetId>b.targetId?1:0);
 if(s.groundCoverage!==undefined&&!Number.isInteger(s.groundCoverage))nwCanvasFail('Choose a whole ground coverage percentage.');
 if(s.groundDetail!==undefined&&!Number.isInteger(s.groundDetail))nwCanvasFail('Choose a whole ground detail percentage.');
 if(s.decorationDensity!==undefined&&!Number.isInteger(s.decorationDensity))nwCanvasFail('Choose a whole decoration density.');
 const planted=kind=>kind==='oak'||kind==='spruce'||kind==='shrub';
 if(s.decorations){
  validateDecorations(s.decorations);
  if(s.decorations.some(row=>row.independent&&planted(row.kind)))nwCanvasFail('Planted trees and shrubs must remain part of the forest survey.');
 }
 // Validate dormant edits too. A density change or a temporary obstruction
 // must never let a malformed replacement bypass the normal row validator.
 if(s.decorationEdits){
  if(!s.decorationEdits.length||s.landscapeEdited)nwCanvasFail('Automatic edits require an active landscape and at least one edit.');
  const sources=new Set(),replacements=[];
  for(const {source,replacement} of s.decorationEdits){
   m.spend();
   if(sources.has(source))nwCanvasFail('Duplicate automatic decoration source.');
   sources.add(source);
   const kind=source.slice(source.lastIndexOf(':')+1);
   // A bare plateau can grow an automatic shrub without a planted grove.
   const plateauShrub=kind==='shrub'&&source.startsWith('v1:plateau:');
   if(!Object.hasOwn(yardNames,kind)||(planted(kind)&&!plateauShrub))nwCanvasFail('Invalid automatic decoration kind.');
   if(replacement){
    if(replacement.kind!==kind)nwCanvasFail('A replacement must match its original decoration kind.');
    replacements.push(replacement);
   }
  }
  validateDecorations(replacements);
 }
 const freeRecords=(s.decorations?.length??0)+(s.decorationEdits?.length??0);
 const empty=nwCanvasEmpty(s),records=empty?0:1+freeRecords+(Object.keys(s.defaults).length?1:0)+s.regions.length+s.objects.length+surfaces+roofs+lights,paletteRecords=palette?nwPaletteAppearanceRecordCount(palette,project,m):0,scatterRecords=scatter?nwValidateScatterState(scatter,project,m,palette).records:0,attachedRoofs=s.objects.filter(r=>r.settings.roof).length;
 // Each validated building can have one object roof and each parcel
 // one ground finish. These attached styles share their owner’s slot.
 // shared pool. Regional and default styles still consume shared slots.
 const attachedYards=s.objects.filter(r=>r.settings.surfaces?.['ground.parcel']).length;
 const combined=project.world.entities.length+paletteRecords+scatterRecords+records-2*(attachedRoofs+attachedYards);
 if(!nwWorldRecordsFit(project.world,combined,m))nwCanvasFail('combined appearance record allowance','RESOURCE_EXHAUSTED');if(s.regions.length||palette?.regions?.length){const regions=s.regions.map(r=>({...r,polygons:nwGeometryWorldPolygons(es.get(r.regionId),m)}));nwCanvasBuildCells({regions,palette,es},m);}const bytes=new TextEncoder().encode(JSON.stringify(s)).length;m.spend(Math.ceil(bytes/64));return {state:nwCanvasFreeze(nwCanvasMark(s)),summary:{empty,regionRows:s.regions.length,objectRows:s.objects.length,surfaceEntries:surfaces,roofEntries:roofs,attachedRoofs,lightingEntries:lights,appearanceRecords:records,combinedRecords:combined,canonicalBytes:bytes}};
}

export function nwCanvasChanges(before,after){
 const a=before??nwEmptyCanvas(),b=after??nwEmptyCanvas(),out=[];
 if(a.groundCoverage!==b.groundCoverage)out.push('defaults');
 if(a.groundDetail!==b.groundDetail||a.decorationDensity!==b.decorationDensity||a.landscapeEdited!==b.landscapeEdited||
    JSON.stringify(a.decorations??[])!==JSON.stringify(b.decorations??[])||
    JSON.stringify(a.decorationEdits??[])!==JSON.stringify(b.decorationEdits??[]))out.push('decorations');
 if(!out.includes('defaults')&&JSON.stringify(a.defaults)!==JSON.stringify(b.defaults))out.push('defaults');
 for(const [kind,key]of [['regions','regionId'],['objects','targetId']]){
  const aa=new Map(a[kind].map(r=>[r[key],r])),bb=new Map(b[kind].map(r=>[r[key],r])),ids=kind==='objects'?[...new Set([...aa.keys(),...bb.keys()])].sort():[...bb.keys(),...[...aa.keys()].filter(k=>!bb.has(k))];
  for(const id of ids)if(JSON.stringify(aa.get(id))!==JSON.stringify(bb.get(id))||kind==='regions'&&a.regions.findIndex(r=>r.regionId===id)!==b.regions.findIndex(r=>r.regionId===id))out.push((kind==='regions'?'region:':'object:')+id);
 }
 return out;
}
