import {NW_ARTWORK_UPDATES_DOMAIN,nwCanonicalArtworkUpdates} from './world-artwork-updates.js';
import {NW_PRESET_UPDATES_DOMAIN,nwCanonicalPresetUpdates,nwPresetCombinedSummary} from './world-preset-updates.js';
import {NW_MATCHING_DOMAIN,nwValidateMatching,nwCanonicalMatching,nwMatchingCanonicalKeys} from './world-matching.js';
import {NW_ARTWORK_DOMAIN,nwValidateArtwork,nwCanonicalArtwork,nwArtworkCanonicalKeys} from './world-artwork.js';
import {NW_CANVAS_DOMAIN,nwValidateCanvas,nwCanonicalCanvas,nwCanvasCanonicalKeys} from './world-canvas.js';
import {NW_SCATTER_DOMAIN,nwEvaluateScatter} from './world-scatter.js';
import {nwValidatePalettePack,nwValidatePaletteState,nwValidateCityPalette,nwHasPaletteScopes,nwHasPalettePaint,nwHasPaletteBrush,nwHasPaletteUpdates,nwValidateStyleCollection} from './world-palette.js';
import {nwValidateGeometry,nwActiveDraftGeometry} from './world-geometry.js';
import {accelerationClock} from './acceleration-clock.js';
import {nwLedgerMeasure} from './world-ledger.js';
import { NwDiagnosticError } from './world-diagnostic.js';
// NW-02 B: native portable persistence, never an accepted-world publisher.
// Closed first-slice envelope; no legacy import, regeneration or repair.
import { NW_TERRAIN_ADMISSION,NW_LIMITS,nwCreateStructureMeter,nwValidateStructure,nwIsNativeWorkMeter,nwWithLabelOriginal,nwValidateScribeStructure,nwWithDecodedRows } from './world-structure.js';
import { nwValidateRelationships,nwCanonicalRelationshipGate } from './world-relationships.js';
import {NW_SERIALIZED_LIMITS} from './world-primitives.js';
export const NW_ARCHIVE_LIMITS=Object.freeze({...NW_SERIALIZED_LIMITS,zoomMin:0.0001,zoomMax:10000});
const NW_ARCHIVE_KEYS=['format','formatVersion','documentId','appVersion','createdAt','savedAt','project'];
const NW_BAD_KEYS=new Set(['__proto__','constructor','prototype']);
function nwArchiveFail(message,code='INVALID_INPUT'){throw new NwDiagnosticError(code,('Native archive: '+message).slice(0,1000),{},'archive');}
function nwArchiveUnicode(s){
 for(let i=0;i<s.length;i++){
  const c=s.charCodeAt(i);
  if(c>=0xd800&&c<=0xdbff){const n=s.charCodeAt(++i);if(!(n>=0xdc00&&n<=0xdfff))nwArchiveFail('unpaired surrogate');}
  else if(c>=0xdc00&&c<=0xdfff)nwArchiveFail('unpaired surrogate');
 }
 return s;
}
function nwArchiveRecord(value,required,optional,m,label){
 m.spend(1+required.length+optional.length);
 if(!value||typeof value!=='object'||Array.isArray(value)||![Object.prototype,null].includes(Object.getPrototypeOf(value)))nwArchiveFail(label+' record');
 const keys=Reflect.ownKeys(value);
 if(keys.length<required.length||keys.length>required.length+optional.length)nwArchiveFail(label+' keys');
 for(const k of keys){
  if(typeof k!=='string'||![...required,...optional].includes(k))nwArchiveFail(label+' unsupported key');
  const d=Object.getOwnPropertyDescriptor(value,k);
  if(!d||!d.enumerable||!Object.hasOwn(d,'value'))nwArchiveFail(label+' accessor');
 }
 for(const k of required)if(!Object.hasOwn(value,k))nwArchiveFail(label+' missing '+k);
 return value;
}
function nwArchiveText(s,max,label){
 if(typeof s!=='string'||!s.trim()||s.length>max)nwArchiveFail(label);
 return nwArchiveUnicode(s);
}
function nwArchiveTimestamp(s){
 if(typeof s!=='string'||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(s))nwArchiveFail('timestamp');
 const n=Date.parse(s);
 if(!Number.isFinite(n)||new Date(n).toISOString()!==s)nwArchiveFail('timestamp');
}
function nwArchiveWorkspace(w,m){
 nwArchiveRecord(w,['schemaVersion','view'],[],m,'workspace');
 if(w.schemaVersion!==2)nwArchiveFail('unsupported workspace version; original file unchanged','UNSUPPORTED_CAPABILITY');
 nwArchiveRecord(w.view,['camera','fitOnLoad'],[],m,'view');
 if(typeof w.view.fitOnLoad!=='boolean')nwArchiveFail('fitOnLoad');
 const c=nwArchiveRecord(w.view.camera,['x','y','zoom'],[],m,'camera');
 for(const v of [c.x,c.y,c.zoom])if(typeof v!=='number'||!Number.isFinite(v)||Object.is(v,-0))nwArchiveFail('camera number');
 if(Math.abs(c.x)>NW_LIMITS.coordinate||Math.abs(c.y)>NW_LIMITS.coordinate||c.zoom<NW_ARCHIVE_LIMITS.zoomMin||c.zoom>NW_ARCHIVE_LIMITS.zoomMax)nwArchiveFail('camera range');
}
const NW_TERRAIN_DOMAIN='mappo.terrain/1';
const NW_RAMP_DOMAIN='mappo.ramps/1';
function nwArchiveTerrainMatch(d,hasTerrain,hasRamps,hasLabels){
 if((d.formatVersion===11)!==hasLabels||(d.requiredDomains?.includes('mappo.building-labels/1')===true)!==hasLabels)
  nwArchiveFail('building labels require format 11 and their domain','UNSUPPORTED_CAPABILITY');
 if((d.formatVersion!==11&&(d.formatVersion===10)!==hasRamps)||(d.requiredDomains?.includes(NW_RAMP_DOMAIN)===true)!==hasRamps)
  nwArchiveFail('ramps require format 10 and mappo.ramps/1','UNSUPPORTED_CAPABILITY');
 if((d.formatVersion!==11&&(d.formatVersion>=9)!==hasTerrain)||(hasRamps&&!hasTerrain)||(d.requiredDomains?.includes(NW_TERRAIN_DOMAIN)===true)!==hasTerrain)
  nwArchiveFail('terrain requires matching terrain format and domain','UNSUPPORTED_CAPABILITY');
}
function nwArchiveEnvelope(document,m){
 const d=nwArchiveRecord(document,NW_ARCHIVE_KEYS,['workspace','requiredDomains','palette','scatter','canvas','artwork','matching','presetUpdates','artworkUpdates'],m,'envelope');
 if(d.format!=='mappo-project'||(d.formatVersion>=9&&!NW_TERRAIN_ADMISSION)||![1,2,3,4,5,6,7,8,9,10,11].includes(d.formatVersion))nwArchiveFail('unsupported portable format','UNSUPPORTED_CAPABILITY');
 const domains=d.requiredDomains,known=['mappo.waters/1','mappo.bridges/1','mappo.bridge-appearance/1','mappo.assets/1','mappo.functional-assets/1','mappo.asset-scale/1','mappo.asset-frontage/1','mappo.imagery/1','mappo.image-placement/1','mappo.shared-imagery/1','mappo.palette-city/1','mappo.palette-scopes/1','mappo.palette-paint/1','mappo.palette-brush/1','mappo.palette-updates/1','mappo.image-warp/1',NW_SCATTER_DOMAIN,NW_CANVAS_DOMAIN,NW_ARTWORK_DOMAIN,NW_MATCHING_DOMAIN,NW_PRESET_UPDATES_DOMAIN,NW_ARTWORK_UPDATES_DOMAIN,NW_TERRAIN_DOMAIN,NW_RAMP_DOMAIN,'mappo.building-labels/1','mappo.property-tags/1'];
 if(d.formatVersion===1&&Object.hasOwn(d,'requiredDomains')||d.formatVersion>=2&&(!Array.isArray(domains)||!domains.length||domains.length>known.length||domains.some((v,k)=>!known.includes(v)||k>0&&known.indexOf(v)<=known.indexOf(domains[k-1]))||domains.includes(known[1])&&!domains.includes(known[0])||domains.includes(known[2])&&!domains.includes(known[1])))nwArchiveFail('unsupported portable format: required domain missing or unsupported','UNSUPPORTED_CAPABILITY');
 nwArchiveText(d.documentId,200,'document identity');
 if(!/^d:[a-f0-9]{32}$/.test(d.documentId))nwArchiveFail('native document identity');
 nwArchiveText(d.appVersion,100,'saving app version');
 if(!/^\d+\.\d+\.\d+(?:-[A-Za-z0-9.-]+)?$/.test(d.appVersion))nwArchiveFail('saving app version');
 nwArchiveTimestamp(d.createdAt);nwArchiveTimestamp(d.savedAt);
 const evidence=nwValidateRelationships(d.project,m);
 const paletteDomain=domains?.includes('mappo.palette-city/1')===true;
 if(paletteDomain!==Object.hasOwn(d,'palette'))nwArchiveFail('city palette requires its matching portable domain','UNSUPPORTED_CAPABILITY');
 if(paletteDomain)nwValidateCityPalette(d.palette,d.project,m);
 if((domains?.includes('mappo.palette-scopes/1')===true)!==(paletteDomain&&nwHasPaletteScopes(d.palette))){
  nwArchiveFail('scoped styles require their matching portable domain','UNSUPPORTED_CAPABILITY');
 }
 if((domains?.includes('mappo.palette-paint/1')===true)!==(paletteDomain&&nwHasPalettePaint(d.palette))){
  nwArchiveFail('decorative fills require their matching portable domain','UNSUPPORTED_CAPABILITY');
 }
 if((domains?.includes('mappo.palette-brush/1')===true)!==(paletteDomain&&nwHasPaletteBrush(d.palette,m))){
  nwArchiveFail('brush strokes require their matching portable domain','UNSUPPORTED_CAPABILITY');
 }
 if((domains?.includes('mappo.palette-updates/1')===true)!==(paletteDomain&&nwHasPaletteUpdates(d.palette,m))){
  nwArchiveFail('local update resources require their matching portable domain','UNSUPPORTED_CAPABILITY');
 }
 let hasProperties=false,hasLabels=false,hasTerrain=false,hasRamps=false,hasWater=false,hasAppearance=false,hasBridge=false;for(const e of d.project.world.entities){m.spend();if((e.kind==='building'||e.kind==='parcel')&&Object.hasOwn(e.payload,'tags'))hasProperties=true;if(e.kind==='building'&&Object.hasOwn(e.payload,'label'))hasLabels=true;if(e.kind==='terrainBand')hasTerrain=true;if(e.kind==='road'&&e.payload.class!=='ordinary')hasRamps=true;if(e.kind==='waterBody')hasWater=true;if(e.kind==='bridgeSpan'){hasBridge=true;if(Object.hasOwn(e.payload,'appearance'))hasAppearance=true;}}if(hasAppearance&&d.requiredDomains?.[2]!=='mappo.bridge-appearance/1')nwArchiveFail('bridge appearance requires supported format2 appearance domain','UNSUPPORTED_CAPABILITY');

 if(hasProperties!==(domains?.includes('mappo.property-tags/1')===true))nwArchiveFail('property tags require their matching domain','UNSUPPORTED_CAPABILITY');
 nwArchiveTerrainMatch(d,hasTerrain,hasRamps,hasLabels);
 if(d.formatVersion===1&&(hasWater||hasBridge))nwArchiveFail('water or bridge requires portable format2','UNSUPPORTED_CAPABILITY');
 if(hasBridge&&(d.formatVersion<2||d.requiredDomains?.[1]!=='mappo.bridges/1'))nwArchiveFail('bridge requires supported portable format2 bridge domain','UNSUPPORTED_CAPABILITY');
 if(d.project.world.entities.some(e=>{m.spend();return e.kind==='assetDefinition'||Object.hasOwn(e.payload,'assetDefinitionId');})&&(d.formatVersion<2||!domains.includes('mappo.assets/1')))nwArchiveFail('assets require supported portable format2 assets domain','UNSUPPORTED_CAPABILITY');
 if(d.project.world.entities.some(e=>{m.spend();return e.kind==='assetDefinition'&&e.payload.assetKind==='functional-building';})&&(d.formatVersion<2||!domains.includes('mappo.functional-assets/1')))nwArchiveFail('functional stamps require supported functional asset domain','UNSUPPORTED_CAPABILITY');
 if(d.project.world.entities.some(e=>{m.spend();return Object.hasOwn(e.payload,'assetScale');})&&(d.formatVersion<2||!domains.includes('mappo.asset-scale/1')))nwArchiveFail('scaled stamps require supported asset scale domain','UNSUPPORTED_CAPABILITY');
 if(d.project.world.entities.some(e=>{m.spend();return Object.hasOwn(e.payload,'assetFrontage');})&&(d.formatVersion<2||!domains.includes('mappo.asset-frontage/1')))nwArchiveFail('stamp frontage requires supported asset frontage domain','UNSUPPORTED_CAPABILITY');
 // One existing imagery census also checks alignment, preserving the full
 // no-image city work allowance instead of adding a second inventory scan.
 let pixels=false,placement=false,shared=false,warp=false;for(const e of d.project.world.entities){m.spend();if(Object.hasOwn(e.payload,'imagery'))pixels=true;if(Object.hasOwn(e.payload,'imagePlacement'))placement=true;if(e.payload.imagePlacement?.warp)warp=true;if(e.kind==='imageResource'||Object.hasOwn(e.payload,'imageResourceId'))shared=true;}
 if(shared&&(d.formatVersion<2||!domains.includes('mappo.shared-imagery/1')))nwArchiveFail('shared artwork requires supported shared imagery domain','UNSUPPORTED_CAPABILITY');
 if(warp!==(domains?.includes('mappo.image-warp/1')===true))nwArchiveFail('deformed artwork requires its matching portable domain','UNSUPPORTED_CAPABILITY');
 if(placement&&(d.formatVersion<2||!domains.includes('mappo.image-placement/1')))nwArchiveFail('artwork alignment requires image placement domain','UNSUPPORTED_CAPABILITY');
 if(pixels&&(d.formatVersion<2||!domains.includes('mappo.imagery/1')))nwArchiveFail('imagery requires supported imagery domain','UNSUPPORTED_CAPABILITY');
 const scatter=Object.hasOwn(d,'scatter');if(scatter!==(domains?.includes(NW_SCATTER_DOMAIN)===true)||(d.formatVersion===3&&!scatter)||(scatter&&![3,4,5,6,7,8,9,10,11].includes(d.formatVersion)))nwArchiveFail('scatter requires portable format3 and exact capability','UNSUPPORTED_CAPABILITY');if(scatter){if(!d.scatter?.sources?.length)nwArchiveFail('empty scatter envelope');nwEvaluateScatter(d.scatter,d.project,m,d.palette??null);}
 const canvas=Object.hasOwn(d,'canvas');if(canvas!==(domains?.includes(NW_CANVAS_DOMAIN)===true)||(d.formatVersion===4&&!canvas||canvas&&![4,5,6,7,8,9,10,11].includes(d.formatVersion)))nwArchiveFail('appearance requires exact portable format4/domain','UNSUPPORTED_CAPABILITY');
 const checkedCanvas=canvas?nwValidateCanvas(d.canvas,d.project,m,d.palette??null,d.scatter??null):null;
 if(checkedCanvas?.summary.empty)nwArchiveFail('empty appearance envelope');
 const artwork=Object.hasOwn(d,'artwork');if(artwork!==(domains?.includes(NW_ARTWORK_DOMAIN)===true)||([5,6].includes(d.formatVersion)&&!artwork)||(artwork&&![5,6,7,8,9,10,11].includes(d.formatVersion)))nwArchiveFail('catalogue requires exact portable format5/domain','UNSUPPORTED_CAPABILITY');if(artwork&&!d.matching&&nwValidateArtwork(d.artwork,d.project,m,d.palette??null,d.scatter??null,d.canvas??null).summary.empty)nwArchiveFail('empty catalogue envelope');
 const matching=Object.hasOwn(d,'matching');if(matching!==(domains?.includes(NW_MATCHING_DOMAIN)===true)||(d.formatVersion===6&&!matching)||(matching&&![6,7,8,9,10,11].includes(d.formatVersion)))nwArchiveFail('matching requires exact format6/domain','UNSUPPORTED_CAPABILITY');if(matching&&nwValidateMatching(d.matching,d.project,m,d.artwork??null,d.palette??null,d.scatter??null,d.canvas??null).summary.empty)nwArchiveFail('empty matching envelope');
 const tracked=Object.hasOwn(d,'presetUpdates');if(tracked!==(domains?.includes(NW_PRESET_UPDATES_DOMAIN)===true)||(d.formatVersion===7&&!tracked)||(tracked&&![7,8,9,10,11].includes(d.formatVersion)))nwArchiveFail('tracked preset requires exact format7/domain','UNSUPPORTED_CAPABILITY');const artworkTracked=Object.hasOwn(d,'artworkUpdates');if(artworkTracked!==(domains?.includes(NW_ARTWORK_UPDATES_DOMAIN)===true)||(d.formatVersion<9&&artworkTracked!==(d.formatVersion===8)))nwArchiveFail('artwork tracking requires exact format8/domain','UNSUPPORTED_CAPABILITY');if(tracked||artworkTracked)nwPresetCombinedSummary(d,m);
 const suffix=d.documentId.slice(2);
 if(d.project.world.id==='w:'+suffix||d.project.world.allocation.namespaces.some(n=>n.namespace===suffix))nwArchiveFail('document and world/allocator identity must be distinct');
 if(Object.hasOwn(d,'workspace'))nwArchiveWorkspace(d.workspace,m);
 // Older writers could omit water from an otherwise valid domain list.
 // Only add it after validation so no malformed list or dependency is rescued.
 if(hasWater&&!domains.includes(known[0])){
  m.spend(1+domains.length);
  const addedDomains=Object.freeze([known[0]]);
  return {document:{...d,requiredDomains:[...addedDomains,...domains]},evidence:{...evidence,addedDomains},checkedCanvas};
 }
 return {document:d,evidence,checkedCanvas};
}
// Strict scanner with per-token JSON string decoding. Duplicate keys are
// detected on decoded names, before constructing the value at that key.
function nwArchiveParse(bytes,m){
 if(!(bytes instanceof Uint8Array)||bytes.byteLength<1||bytes.byteLength>NW_ARCHIVE_LIMITS.bytes)nwArchiveFail('file byte limit');
 m.spend(Math.ceil(bytes.byteLength/64));
 let text;
 try{text=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(bytes);}catch{nwArchiveFail('invalid UTF-8');}
 let i=0,values=0;
 function space(){while(i<text.length&&(text[i]===' '||text[i]==='\t'||text[i]==='\r'||text[i]==='\n'))i++;}
 // The common literal path still rejects control bytes and escapes.
 // Escaped keys and malformed tokens enter the original ordered scanner.
 const literal=/[^"\\\x00-\x1f]*"/y;
 function string(){
  m.spend();
  if(text[i]!=='"')nwArchiveFail('expected string');
  const start=i++;let escaped=false;
  literal.lastIndex=i;
  if(literal.test(text)){
   const end=literal.lastIndex-1;
   if(end-start>NW_ARCHIVE_LIMITS.token)nwArchiveFail('string token limit','RESOURCE_EXHAUSTED');
   i=end+1;return text.slice(start+1,end);
  }
  while(i<text.length){
   if(i-start>NW_ARCHIVE_LIMITS.token)nwArchiveFail('string token limit','RESOURCE_EXHAUSTED');
   const ch=text[i++];
   if(ch==='"'){
    // Fatal UTF-8 decoding and the scan already checked every plain character.
    if(!escaped)return text.slice(start+1,i-1);
    let s;
    try{s=JSON.parse(text.slice(start,i));}catch{nwArchiveFail('invalid string');}
    return nwArchiveUnicode(s);
   }
   if(ch==='\\'){escaped=true;if(i>=text.length)break;i++;}
   else if(ch.charCodeAt(0)<32)nwArchiveFail('control character');
  }
  nwArchiveFail('unterminated string');
 }
 const number=/-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?/y;
 function value(depth){
  m.spend();
  if(depth>NW_ARCHIVE_LIMITS.depth||++values>NW_ARCHIVE_LIMITS.values)nwArchiveFail('JSON depth or value limit','RESOURCE_EXHAUSTED');
  space();const ch=text[i];
  if(ch==='"')return string();
  if(ch==='{'){
   i++;space();const out={};
   if(text[i]==='}'){i++;return out;}
   while(true){
    space();const k=string();
    if(NW_BAD_KEYS.has(k))nwArchiveFail('unsafe object key');
    if(Object.hasOwn(out,k))nwArchiveFail('duplicate object key: '+k);
    space();if(text[i++]!==':')nwArchiveFail('expected colon');
    out[k]=value(depth+1);space();
    const end=text[i++];if(end==='}')return out;if(end!==',')nwArchiveFail('expected object delimiter');
   }
  }
  if(ch==='['){
   i++;space();const out=[];
   if(text[i]===']'){i++;return out;}
   while(true){
    out.push(value(depth+1));space();
    const end=text[i++];if(end===']')return out;if(end!==',')nwArchiveFail('expected array delimiter');
   }
  }
  if(ch==='t'&&text.startsWith('true',i)){i+=4;return true;}
  if(ch==='f'&&text.startsWith('false',i)){i+=5;return false;}
  if(ch==='n'&&text.startsWith('null',i)){i+=4;return null;}
  number.lastIndex=i;const match=number.exec(text);
  if(!match||match[0].length>NW_ARCHIVE_LIMITS.token)nwArchiveFail('invalid or oversized number/value');
  i=number.lastIndex;const n=Number(match[0]);
  if(!Number.isFinite(n)||Object.is(n,-0))nwArchiveFail('nonfinite or negative-zero number');
  return n;
 }
 const result=value(0);space();if(i!==text.length)nwArchiveFail('trailing data');
 return result;
}
function nwArchiveOrder(a,b,m){
 m.spend();return a<b?-1:a>b?1:0;
}
function nwArchiveSort(items,key,m){
 m.spend(1+items.length);
 return [...items].sort((a,b)=>nwArchiveOrder(key(a),key(b),m));
}
function nwArchiveCanonicalProject(project,m){
 const w=project.world,ordered=nwOrderedRecords(w,m);
 return {schemaVersion:12,world:{...w,allocation:{version:1,namespaces:nwArchiveSort(w.allocation.namespaces,x=>x.namespace,m)},
  entities:ordered?ordered.entities:nwArchiveSort(w.entities,x=>x.id,m),relations:ordered?ordered.relations:nwArchiveSort(w.relations,x=>x.id,m),
  policies:{profile:w.policies.profile,rules:nwArchiveSort(w.policies.rules,x=>[x.targetId,x.actor,x.action].join('|'),m),
   locks:nwArchiveSort(w.policies.locks,x=>x.targetId+'|'+x.aspect,m)}}};
}
// Private hints for the history codec. Only the canonical project writer
// knows the exact UTF-8 extents of both ordered lists. Neither the hints
// nor the bytes confer validation authority or enter a saved document.
const NW_PROJECT_RECORD_ENDS=new WeakMap();
export function nwProjectRecordEnds(bytes){return NW_PROJECT_RECORD_ENDS.get(bytes);}
// Called only on known validated records. Writes bounded UTF-8, stable
// code-unit key order, preserves ordered geometry arrays and exact numbers.
function nwArchiveWrite(root,m,fragmentCache=null,details=false){
 return nwArchiveWriter(m,fragmentCache,details)(root);
}
// Review may prepare thousands of individual immutable fragments. Share
// only encoder and escaped field names across records in this one pass.
function nwArchiveWriter(m,fragmentCache,details,fragmentsOnly=false,measureOnly=false,save=null,binary=false){
 const encoder=new TextEncoder(),fields=new Map();
 // Consecutive vertices, relations and building records often have the
 // same key order. Replay only comparisons made by this writer on exactly
 // that sequence. Use the original sort on a short budget for diagnostics.
 const compact=!fragmentCache&&!measureOnly&&!save&&!fragmentsOnly&&nwActiveDraftGeometry(m);
 const layouts=[];
 let parts,size,nodes,maxDepth,reused,world,ends,immutable,logicalParts;
 // Only the canonical byte consumer can use encoded sections. Preserve
 // every original token charge and keep the public text writer unchanged.
 function appendSection(prepared,section){
  const {layout,relation}=section;
  if(relation){
   layout.relationBytes??=encoder.encode(prepared.parts.join(''));
   parts.push(layout.relationBytes);
  }else{
   // '[' precedes the first record and each separator is its own part.
   const slot=2*layout.index+1;
   layout.left??=encoder.encode(prepared.parts.slice(0,slot).join(''));
   layout.right??=encoder.encode(prepared.parts.slice(slot+1).join(''));
   parts.push(layout.left,prepared.parts[slot],layout.right);
  }
  logicalParts+=prepared.parts.length-(relation?1:3);
 }
 function assemble(){
  const bytes=new Uint8Array(size);
  let start=0,offset=0;
  function append(chunk){bytes.set(chunk,offset);offset+=chunk.byteLength;}
  for(let i=0;i<=parts.length;i++){
   if(i!==parts.length&&typeof parts[i]==='string')continue;
   if(i>start)append(encoder.encode(parts.slice(start,i).join('')));
   if(i<parts.length)append(parts[i]);
   start=i+1;
  }
  if(offset!==size)nwArchiveFail('output byte accounting','INTERNAL_VERIFICATION_DEFECT');
  if(ends?.length)NW_PROJECT_RECORD_ENDS.set(bytes,Object.freeze(ends));
  return {bytes,nodes,maxDepth,reused};
 }
 function field(k,comma){
  let pair=fields.get(k);
  if(!pair){
   const suffix=JSON.stringify(k)+':';
   pair=[suffix,','+suffix];
   if(fields.size<128&&k.length<=64)fields.set(k,pair);
  }
  return pair[comma?1:0];
 }
 function emit(s){
  // Measurement counts the same tokens without appending parts, joining
  // strings or allocating a full UTF-8 archive. Each visited value and
  // every chunk of token text is still charged to the active meter.
  m.spend((measureOnly?0:1)+Math.max(1,Math.ceil(s.length/64)));
  const len=/[^\x00-\x7f]/.test(s)?encoder.encode(s).byteLength:s.length;
  if(len>NW_ARCHIVE_LIMITS.bytes-size)nwArchiveFail('output byte limit','RESOURCE_EXHAUSTED');
  size+=len;
  if(save)save.push(s);
  else if(!measureOnly)parts.push(s);
 }
 function orderedKeys(v){
  const keys=Object.keys(v);
  // Most first-pass geometry fragments contain thousands of already
  // ordered points. Preserve each comparison and its exact debit without
  // allocating a sort callback for every point. Mixed keys use the sorter.
  if(fragmentsOnly&&keys[0]==='x'&&keys[1]==='y'&&
     (keys.length===2||keys.length===3&&keys[2]==='z')){
   nwArchiveOrder('y','x',m);
   if(keys.length===3)nwArchiveOrder('z','y',m);
   return keys;
  }
  if(!fragmentCache&&!measureOnly&&!save&&keys.length>1&&keys.length<=16){
   const prior=layouts[keys.length];
   if(prior){
    let i=0;
    while(i<keys.length&&keys[i]===prior.input[i])i++;
    if(i===keys.length){
     for(let j=0;j<prior.cost;j++)m.spend();
     return prior.output;
    }
   }
   const layout={input:keys.slice(),cost:0,output:keys};
   keys.sort((a,b)=>{layout.cost++;return nwArchiveOrder(a,b,m);});
   layouts[keys.length]=layout;
   return keys;
  }
  return keys.sort((a,b)=>nwArchiveOrder(a,b,m));
 }
 function write(v,depth,prefix=''){
  m.spend();if(depth>NW_ARCHIVE_LIMITS.depth||++nodes>NW_ARCHIVE_LIMITS.values)nwArchiveFail('output depth or value limit','RESOURCE_EXHAUSTED');maxDepth=Math.max(maxDepth,depth);
  if(measureOnly&&immutable&&v&&typeof v==='object'&&!Object.isFrozen(v))immutable=false;
  const prepared=fragmentCache&&nwOrderedArrayFragments.get(v);
  if(prepared&&fragmentCache===prepared.fragments){
   m.spend();nodes+=prepared.nodes-1;maxDepth=Math.max(maxDepth,depth+prepared.maxDepth);
   if(nodes>NW_ARCHIVE_LIMITS.values||maxDepth>NW_ARCHIVE_LIMITS.depth)nwArchiveFail('output depth or value limit','RESOURCE_EXHAUSTED');
   emit(prefix);if(prepared.byteLength>NW_ARCHIVE_LIMITS.bytes-size)nwArchiveFail('output byte limit','RESOURCE_EXHAUSTED');
   if(world&&(v===world.entities||v===world.relations)){
    m.spend(1+Math.ceil(prepared.ends.length/64));
    ends.push(size+1);
    for(const end of prepared.ends)ends.push(size+end);
   }
   // Preserve the logical token count even when prior blocks have flushed.
   m.spend(1+Math.ceil(((save?save.count:parts.length+logicalParts)+prepared.parts.length)/64));
   size+=prepared.byteLength;
   if(save){for(const s of prepared.parts)save.push(s);}
   else if(binary&&nwLabelSections.has(v))appendSection(prepared,nwLabelSections.get(v));
   else parts=parts.concat(prepared.parts);
   reused+=prepared.reused;return;
  }

  if(fragmentCache&&v&&typeof v==='object'){m.spend();const f=fragmentCache.get(v);if(f){nodes+=f.nodes-1;maxDepth=Math.max(maxDepth,depth+f.maxDepth);if(nodes>NW_ARCHIVE_LIMITS.values||maxDepth>NW_ARCHIVE_LIMITS.depth)nwArchiveFail('output depth or value limit','RESOURCE_EXHAUSTED');reused++;emit(prefix+f.text);return;}}
  if(v===null||typeof v==='boolean'){emit(prefix+JSON.stringify(v));return;}
  if(typeof v==='string'){
   if(/[\ud800-\udfff]/.test(v))nwArchiveUnicode(v);
   // Validated strings without escapes have exactly their quoted JSON form.
   const s=!/[\x00-\x1f"\\]/.test(v)?'"'+v+'"':JSON.stringify(v);
   if(s.length>NW_ARCHIVE_LIMITS.token)nwArchiveFail('output token limit','RESOURCE_EXHAUSTED');
   emit(prefix+s);return;
  }
  if(typeof v==='number'){if(!Number.isFinite(v)||Object.is(v,-0))nwArchiveFail('output number','INTERNAL_VERIFICATION_DEFECT');emit(prefix+String(v));return;}
  if(Array.isArray(v)){
   emit(prefix+'[');
   const records=world&&(v===world.entities||v===world.relations);
   if(records){m.spend(1+Math.ceil(v.length/64));ends.push(size);}
   for(let i=0;i<v.length;i++){write(v[i],depth+1,i?',':'');if(records)ends.push(size);}
   emit(']');return;
  }
  if(!v||typeof v!=='object')nwArchiveFail('unsupported output value','INTERNAL_VERIFICATION_DEFECT');const keys=measureOnly?Object.keys(v):
   nwMatchingCanonicalKeys(v)??nwArtworkCanonicalKeys(v)??nwCanvasCanonicalKeys(v)??orderedKeys(v);
  // A coordinate in the private canonical stream has two or three
  // children. Preserve the ordered key comparisons above and every
  // logical debit. Near any limit use the ordinary token-by-token walk.
  if(compact&&(prefix===''||prefix===',')&&keys[0]==='x'&&keys[1]==='y'&&
     (keys.length===2||keys.length===3&&keys[2]==='z')&&
     depth<NW_ARCHIVE_LIMITS.depth&&nodes+keys.length<=NW_ARCHIVE_LIMITS.values&&
     size+128<=NW_ARCHIVE_LIMITS.bytes&&m.snapshot().remaining>=4+3*keys.length){
   const x=v.x,y=v.y,z=keys.length===3?v.z:0;
   if(Number.isFinite(x)&&Number.isFinite(y)&&Number.isFinite(z)&&
      !Object.is(x,-0)&&!Object.is(y,-0)&&!Object.is(z,-0)){
    const part=prefix+'{"x":'+x+',"y":'+y+(keys.length===3?',"z":'+z:'')+'}';
    m.spend(4+3*keys.length);
    nodes+=keys.length;maxDepth=Math.max(maxDepth,depth+1);
    size+=part.length;parts.push(part);return;
   }
  }
  emit(prefix+'{');
  for(let i=0;i<keys.length;i++){const k=keys[i];if(NW_BAD_KEYS.has(k))nwArchiveFail('unsafe output key','INTERNAL_VERIFICATION_DEFECT');write(v[k],depth+1,field(k,i>0));}emit('}');
 }
 return root=>{
  parts=[];logicalParts=size=nodes=maxDepth=reused=0;immutable=true;
  world=!measureOnly&&!fragmentsOnly&&root?.schemaVersion===12&&root.world;
  ends=world?[]:null;
  write(root,0);
  if(save)return save.finish(size);
  if(measureOnly)return {byteLength:size,nodes,maxDepth,immutable};
  if(binary&&logicalParts)return assemble();
  const text=parts.join('');
  // For ASCII JSON every code unit is exactly one UTF-8 byte. Retain the
  // independent byte count check and use the encoder for all other text.
  if(fragmentsOnly){
   const byteLength=/[^\x00-\x7f]/.test(text)?encoder.encode(text).byteLength:text.length;
   if(byteLength!==size)nwArchiveFail('output byte accounting','INTERNAL_VERIFICATION_DEFECT');
   return {text,nodes,maxDepth,byteLength};
  }
  const bytes=encoder.encode(text);
  if(bytes.byteLength!==size)nwArchiveFail('output byte accounting','INTERNAL_VERIFICATION_DEFECT');
  if(ends?.length)NW_PROJECT_RECORD_ENDS.set(bytes,Object.freeze(ends));
  return details?{bytes,text,nodes,maxDepth,reused}:bytes;
 };
}
// Detached Royal Scribe experiment: serialization only, NOT a native
// relationship proof, canonical gate, archive admission, or host authority.
// Both control and contender run complete structure validation. All real
// canonical/portable archive entry points below keep their existing law.
export function nwResearchCanonicalPayload(project,m=nwCreateStructureMeter()){
 nwValidateStructure(project,m);
 return nwArchiveWrite(nwArchiveCanonicalProject(project,m),m);
}
const NW_SCRIBE_FRAGMENTS=new WeakMap(),NW_SCRIBE_SCOPES=new WeakMap();
// Phase-scoped serialization only. The ordinary canonical relationship
// gate is always called before the writer may reuse immutable fragments.
export function nwWithResearchCanonicalScribe(m,scribe,stats,run,labelWriter=null){
 const fragments=NW_SCRIBE_FRAGMENTS.get(scribe);
 if(!fragments||NW_SCRIBE_SCOPES.has(m))nwArchiveFail('invalid canonical scribe scope');
 NW_SCRIBE_SCOPES.set(m,{fragments,stats,labelWriter});
 try{return run();}finally{NW_SCRIBE_SCOPES.delete(m);}
}
function nwAccelerationOriginalnwCreateResearchCanonicalScribe(base,m=nwCreateStructureMeter(),prior=null,labelWriter=null){
 if(!nwValidateScribeStructure(base,m,!!labelWriter))nwArchiveFail('scribe baseline must be deeply immutable');
 // Reuse only private writer fragments for the identical immutable record.
 const writeFragment=nwArchiveWriter(m,null,true,true);
 const previous=NW_SCRIBE_FRAGMENTS.get(prior),fragments=new Map();let retainedBytes=0;
 const source=base.world.entities;
 const slot=labelWriter&&source.length+base.world.relations.length>=8?
  source.findIndex(e=>e.kind==='building'&&e.id===labelWriter.targetId):-1;
 const order=slot<0?null:{base,fragments,source,slot,index:-1,entities:[],relations:[],sourceRelations:base.world.relations};
 for(const record of nwArchiveSort([...base.world.entities,...base.world.relations],r=>r.id,m)){
  m.spend();if(previous)m.spend();
  const f=previous?.get(record)??Object.freeze(writeFragment(record));
  retainedBytes+=f.byteLength;
  if(retainedBytes>NW_ARCHIVE_LIMITS.bytes)nwArchiveFail('scribe retained fragment limit','RESOURCE_EXHAUSTED');
  fragments.set(record,f);
  if(order){
   if(record===source[slot])order.index=order.entities.length;
   (Object.hasOwn(record,'sourceId')?order.relations:order.entities).push(record);
  }
 }
 const scribe=Object.freeze({
  retainedBytes,records:fragments.size,
  encode(project,q=nwCreateStructureMeter()){
   nwValidateStructure(project,q);
   const f=nwArchiveWrite(nwArchiveCanonicalProject(project,q),q,fragments,true);
   return Object.freeze({bytes:f.bytes,reused:f.reused,nodes:f.nodes,work:q.snapshot()});
  }
 });
 m.spend();
 if(order&&order.index>=0)nwLabelOrders.set(labelWriter,order);
 nwOrderedFragmentMaps.add(fragments);NW_SCRIBE_FRAGMENTS.set(scribe,fragments);return scribe;
}
const NW_PALETTE_PROJECT_BOUNDS=new WeakMap();
export function nwCanonicalWorldBytes(project,m=nwCreateStructureMeter(),paletteBounds=false){
 return nwLedgerMeasure(m,'canonical',()=>{
 const scope=NW_SCRIBE_SCOPES.get(m);
 const order=scope?.labelWriter&&nwLabelOrders.get(scope.labelWriter);
 if(order&&order.base===project&&order.fragments===scope.fragments){
  nwWithLabelOriginal(project,m,()=>nwCanonicalRelationshipGate(project,m));
 }else nwCanonicalRelationshipGate(project,m);
 if(!scope&&!paletteBounds)return nwArchiveWrite(nwArchiveCanonicalProject(project,m),m);
 const canonical=nwArchiveCanonicalProject(project,m);
 const f=order&&order.fragments===scope.fragments?
  nwArchiveWriter(m,scope.fragments,true,false,false,null,true)(canonical):
  nwArchiveWrite(canonical,m,scope?.fragments??null,true);
 if(scope){scope.stats.calls++;scope.stats.reused+=f.reused;scope.stats.bytes+=f.bytes.byteLength;}
 if(paletteBounds)NW_PALETTE_PROJECT_BOUNDS.set(f.bytes,{project,nodes:f.nodes,maxDepth:f.maxDepth});
 return f.bytes;
 });
}

// Compose bounds from the already independently encoded physical project
// and the document fields. History may retain a newer allocator high water.
export function nwCheckCombinedPaletteArchive(document,physicalBytes,m){
 const bounds=NW_PALETTE_PROJECT_BOUNDS.get(physicalBytes);
 const original=bounds?.project.world,target=document.project.world;
 if(!original||original.entities!==target.entities||original.relations!==target.relations||original.policies!==target.policies){
  nwArchiveFail('missing matching canonical world bounds','INTERNAL_VERIFICATION_DEFECT');
 }
 if(document.palette)nwValidateCityPalette(document.palette,document.project,m);
 const scatter=!!document.scatter;if(scatter!==(document.requiredDomains?.includes(NW_SCATTER_DOMAIN)===true)||(document.formatVersion===3&&!scatter)||(scatter&&![3,4,5,6,7,8,9,10,11].includes(document.formatVersion)))nwArchiveFail('scatter envelope/domain mismatch','UNSUPPORTED_CAPABILITY');if(scatter){if(!document.scatter.sources?.length)nwArchiveFail('empty scatter envelope');nwEvaluateScatter(document.scatter,document.project,m,document.palette??null);}
 if(!!document.canvas!==(document.requiredDomains?.includes(NW_CANVAS_DOMAIN)===true)||(document.formatVersion===4&&!document.canvas||document.canvas&&![4,5,6,7,8,9,10,11].includes(document.formatVersion)))nwArchiveFail('appearance envelope/domain mismatch','UNSUPPORTED_CAPABILITY');
 const canvasSummary=document.canvas?nwValidateCanvas(document.canvas,document.project,m,document.palette??null,document.scatter??null).summary:null;
 if(canvasSummary?.empty)nwArchiveFail('empty appearance envelope');
 if(!!document.artwork!==(document.requiredDomains?.includes(NW_ARTWORK_DOMAIN)===true)||([5,6].includes(document.formatVersion)&&!document.artwork)||(document.artwork&&![5,6,7,8,9,10,11].includes(document.formatVersion)))nwArchiveFail('catalogue envelope/domain mismatch','UNSUPPORTED_CAPABILITY');if(document.artwork&&!document.matching&&nwValidateArtwork(document.artwork,document.project,m,document.palette??null,document.scatter??null,document.canvas??null).summary.empty)nwArchiveFail('empty catalogue envelope');
 if(!!document.matching!==(document.requiredDomains?.includes(NW_MATCHING_DOMAIN)===true)||(document.formatVersion===6&&!document.matching)||(document.matching&&![6,7,8,9,10,11].includes(document.formatVersion)))nwArchiveFail('matching envelope/domain mismatch','UNSUPPORTED_CAPABILITY');if(document.matching&&nwValidateMatching(document.matching,document.project,m,document.artwork??null,document.palette??null,document.scatter??null,document.canvas??null).summary.empty)nwArchiveFail('empty matching envelope');
 const tracked=!!document.presetUpdates;if(tracked!==(document.requiredDomains?.includes(NW_PRESET_UPDATES_DOMAIN)===true)||(document.formatVersion===7&&!tracked)||(tracked&&![7,8,9,10,11].includes(document.formatVersion)))nwArchiveFail('tracked preset envelope/domain mismatch','UNSUPPORTED_CAPABILITY');const artworkTracked=!!document.artworkUpdates;if(artworkTracked!==(document.requiredDomains?.includes(NW_ARTWORK_UPDATES_DOMAIN)===true)||(document.formatVersion<9&&artworkTracked!==(document.formatVersion===8)))nwArchiveFail('artwork tracking envelope/domain mismatch','UNSUPPORTED_CAPABILITY');if(tracked||artworkTracked)nwPresetCombinedSummary(document,m);
 if(NW_TERRAIN_ADMISSION){
  let terrain=false,ramps=false,labels=false;
  for(const e of target.entities){
   m.spend();
   if(e.kind==='terrainBand')terrain=true;
   if(e.kind==='road'&&e.payload.class!=='ordinary')ramps=true;
   if(e.kind==='building'&&Object.hasOwn(e.payload,'label'))labels=true;
  }
  nwArchiveTerrainMatch(document,terrain,ramps,labels);
 }
 if(Object.hasOwn(document,'workspace'))nwArchiveWorkspace(document.workspace,m);
 const envelope=nwArchiveWrite({...document,project:null},m,null,true);
 let byteLength=physicalBytes.length+envelope.bytes.length-4,nodes=bounds.nodes+envelope.nodes-1;
 let depth=Math.max(bounds.maxDepth+1,envelope.maxDepth);
 if(original.allocation!==target.allocation){
  const from=nwArchiveWrite(original.allocation,m,null,true),to=nwArchiveWrite(target.allocation,m,null,true);
  byteLength+=to.bytes.length-from.bytes.length;nodes+=to.nodes-from.nodes;
  depth=Math.max(depth,to.maxDepth+3);
 }
 nwCheckArchiveBounds(byteLength,nodes,depth);
 // Reordering fields in a validated Canvas value preserves its encoded
 // byte length. Report the fresh measurement only after combined admission.
 return canvasSummary?.canonicalBytes??0;
}
function nwCheckArchiveBounds(byteLength,nodes,depth){
 if(byteLength>NW_ARCHIVE_LIMITS.bytes||nodes>NW_ARCHIVE_LIMITS.values||depth>NW_ARCHIVE_LIMITS.depth){
  nwArchiveFail('combined palette and city archive exceeds output limits','RESOURCE_EXHAUSTED');
 }
}
// The closed Schema 12 project has exactly the same keys and values
// before canonical ordering. Reordering its lists and fields changes
// neither UTF-8 length nor value count nor depth. Never cache validation,
// serialized bytes, caller measurements or a mutable project's bounds.
export function nwCreateAppearanceAdmission(){
 const measured=new WeakMap();
 // Host-private size facts. A fresh validation always produces a different
 // canonical tree. Neither its bytes nor its identity authorize an edit.
 const sizes=new WeakMap();
 function record(canvas,m){
  const start=m.snapshot().spent;
  const {bytes,nodes,maxDepth}=nwArchiveWrite(canvas,m,null,true);
  if(nwCanvasCanonicalKeys(canvas)&&Object.isFrozen(canvas))
   sizes.set(canvas,{length:bytes.length,nodes,maxDepth,cost:m.snapshot().spent-start});
  return bytes;
 }
 function size(envelope,m){
  const {canvas}=envelope,known=sizes.get(canvas);
  if(!known)return nwArchiveWrite(envelope,m).length;
  // The original canvas is one level below the envelope. Its opening
  // brace and the null placeholder both fit in a single field token.
  // Charge the original traversal, excluding that one node and token.
  const rest=nwArchiveWrite({...envelope,canvas:null},m,null,true);
  m.spend(known.cost-3);
  const length=rest.bytes.length-4+known.length;
  nwCheckArchiveBounds(length,rest.nodes-1+known.nodes,Math.max(rest.maxDepth,1+known.maxDepth));
  return length;
 }
 const admit=(candidate,m)=>{
  const admitted=nwArchiveEnvelope(candidate,m);
  const document=nwCanonicalArchiveSections(admitted,m),project=document.project;
  m.spend();
  const prior=measured.get(project);
  const bounds=prior??nwArchiveWriter(m,null,false,false,true)(project);
  // The placeholder is one node and four bytes. Its replacement starts
  // one level below the root. Recheck every other section on this meter.
  const rest=nwArchiveWriter(m,null,false,false,true)({...document,project:null});
  const byteLength=rest.byteLength-4+bounds.byteLength,nodes=rest.nodes-1+bounds.nodes;
  const maxDepth=Math.max(rest.maxDepth,1+bounds.maxDepth);
  nwCheckArchiveBounds(byteLength,nodes,maxDepth);
  if(!prior&&bounds.immutable){m.spend();measured.set(project,bounds);}
  return {checkedCanvas:admitted.checkedCanvas,byteLength,nodes,maxDepth};
 };
 // Only the host that owns this admission can transfer a measurement.
 // Its Apply path first checks the independently encoded endpoint byte
 // for byte. Retain four numbers, never a serialized document or plan.
 function matched(reviewed,accepted){
  const facts=sizes.get(reviewed);
  if(facts&&nwCanvasCanonicalKeys(accepted)&&Object.isFrozen(accepted))sizes.set(accepted,facts);
 }
 return Object.assign(admit,{record,size,matched});
}
// Validation already creates a deeply frozen, target-sorted canonical canvas.
// Keep that result local to this admission. Callers cannot supply a proof.
function nwCanonicalArchiveSections(admitted,m){
 let document=admitted.document;
 if(document.artworkUpdates)document={...document,artworkUpdates:nwCanonicalArtworkUpdates(document.artworkUpdates,m,document.artwork??null)};
 if(document.presetUpdates)document={...document,presetUpdates:nwCanonicalPresetUpdates(document.presetUpdates,m)};
 if(document.canvas)document={...document,canvas:admitted.checkedCanvas.state};
 if(document.artwork)document={...document,artwork:nwCanonicalArtwork(document.artwork,m)};
 if(document.matching)document={...document,matching:nwCanonicalMatching(document.matching,m)};
 return document;
}
// A single save owns its output blocks. Flush only at complete token
// boundaries so a surrogate pair can never straddle two UTF-8 writes.
// A large prevalidated fragment can stand alone without being split.
function nwSaveOutput(textOnly){
 const blocks=[],pending=[],encoder=new TextEncoder();
 let units=0,count=0;
 function flush(){
  if(!pending.length)return;
  blocks.push(pending.join(''));pending.length=units=0;
 }
 function push(s){
  count++;
  if(s.length>=32768){flush();blocks.push(s);return;}
  pending.push(s);units+=s.length;
  if(pending.length>=1024||units>=32768)flush();
 }
 function finish(size){
  flush();
  const bytes=textOnly?null:new Uint8Array(size);
  let offset=0,scratch;
  for(const block of blocks){
   if(textOnly){
    // Independently check the UTF-8 byte count without allocating
    // one buffer per non-ASCII block. Only complete scalars are read.
    if(!/[^\x00-\x7f]/.test(block))offset+=block.length;
    else if(!encoder.encodeInto)offset+=encoder.encode(block).length;
    else{
     scratch??=new Uint8Array(32768);
     let at=0;
     while(at<block.length){
      const {read,written}=encoder.encodeInto(at?block.slice(at):block,scratch);
      if(!read)nwArchiveFail('output byte accounting','INTERNAL_VERIFICATION_DEFECT');
      at+=read;offset+=written;
     }
    }
   }else if(encoder.encodeInto){
    const {read,written}=encoder.encodeInto(block,bytes.subarray(offset));
    if(read!==block.length)nwArchiveFail('output byte accounting','INTERNAL_VERIFICATION_DEFECT');
    offset+=written;
   }else{
    const chunk=encoder.encode(block);
    if(chunk.length>size-offset)nwArchiveFail('output byte accounting','INTERNAL_VERIFICATION_DEFECT');
    bytes.set(chunk,offset);offset+=chunk.length;
   }
  }
  if(offset!==size)nwArchiveFail('output byte accounting','INTERNAL_VERIFICATION_DEFECT');
  return textOnly?blocks.join(''):bytes;
 }
 return {push,finish,get count(){return count;}};
}
function nwWriteDocument(document,m,details,save){
 const admitted=nwArchiveEnvelope(document,m);
 document=nwCanonicalArchiveSections(admitted,m);
 const root={...document,project:nwArchiveCanonicalProject(document.project,m)};
 const fragments=NW_SCRIBE_SCOPES.get(m)?.fragments??null;
 const output=save?nwArchiveWriter(m,fragments,false,false,false,save)(root):nwArchiveWrite(root,m,fragments);
 return details?{bytes:output,checkedCanvas:admitted.checkedCanvas}:output;
}
export function nwEncodeNativeDocument(document,m=nwCreateStructureMeter(),details=false){
 return nwWriteDocument(document,m,details,null);
}
export function nwWriteNativeSave(document,m,textOnly){
 return nwWriteDocument(document,m,false,nwSaveOutput(textOnly));
}
// The private reader may expose the exact parsed envelope to its own
// generation step. Never use a receipt or the result of a mutable probe.
const nwParsedEnvelopes=new WeakMap();
// Only a just-decoded document can supply the direct stage. Canonical
// canvas changes are outside the project. Confirm that reference as well.
export function nwPrivateDraftProject(document){
 const parsed=nwParsedEnvelopes.get(document);
 return !!parsed&&parsed.project===document.project;
}
export function nwTakeDraftInput(view){
 const doc=nwParsedEnvelopes.get(view.document);
 if(!doc)return null;
 nwParsedEnvelopes.delete(view.document);
 // The host already deep-froze all unchanged sections in stage(). Only
 // the reader's replaced sections (typically canvas) need a separate walk.
 function freeze(value){
  if(value&&typeof value==='object'){
   for(const v of Object.values(value))freeze(v);
   Object.freeze(value);
  }
 }
 if(doc!==view.document){
  for(const k of Object.keys(doc))if(doc[k]!==view.document[k])freeze(doc[k]);
  Object.freeze(doc);
 }
 return doc;
}
export function nwDecodeNativeDocument(bytes,m=nwCreateStructureMeter()){
 const parsed=nwArchiveParse(bytes,m);
 const draft=nwActiveDraftGeometry(m);
 let {document,evidence}=draft?
  nwWithDecodedRows(parsed?.project,m,nwLedgerMeasure.generation,()=>nwArchiveEnvelope(parsed,m)):
  nwArchiveEnvelope(parsed,m);
 if(document.artworkUpdates)document={...document,artworkUpdates:nwCanonicalArtworkUpdates(document.artworkUpdates,m,document.artwork??null)};
 if(document.presetUpdates)document={...document,presetUpdates:nwCanonicalPresetUpdates(document.presetUpdates,m)};
 if(document.canvas)document={...document,canvas:nwCanonicalCanvas(document.canvas,m)};
 if(document.artwork)document={...document,artwork:nwCanonicalArtwork(document.artwork,m)};
 if(document.matching)document={...document,matching:nwCanonicalMatching(document.matching,m)};
 if(draft)nwParsedEnvelopes.set(document,parsed);
 // Detached validated candidate only. No entropy/session/host mutation,
 // no project repair, no regeneration, no trusted receipt from persisted content.
 return {document,evidence:Object.freeze({...evidence,stage:'archive',work:m.snapshot()})};
}

const nwOrderedFragmentMaps=new WeakSet(),nwOrderedArrayFragments=new WeakMap();
// Only a private Scribe built from the exact frozen roster can supply
// this order. Each phase writes its own changed record and entire envelope.
// The old world has no change. All other shapes use the ordinary merger.
const nwLabelOrders=new WeakMap(),nwLabelSections=new WeakMap();
function nwLabelRecords(w,m,fragments,prepare){
 const layout=nwLabelOrders.get(NW_SCRIBE_SCOPES.get(m)?.labelWriter);
 if(!layout||layout.fragments!==fragments||w.relations!==layout.sourceRelations||
    w.entities.length!==layout.source.length)return null;
 const {source,entities,relations,slot,index}=layout;
 const original=w.entities===source;
 if(!original){
  const changed=w.entities[slot];
  if(changed.kind!=='building'||changed.id!==source[slot].id||fragments.has(changed))return null;
  for(let i=0;i<source.length;i++)if(i!==slot&&w.entities[i]!==source[i])return null;
 }
 // Match the full fragment walk and, for one insertion, the one-item
 // sort and merge. If the allowance is tight preserve each original debit.
 const walk=fragments.size+(original?0:2+entities.length);
 if(walk>m.snapshot().remaining)return null;
 m.spend(walk);
 let ordered=entities;
 if(!original){
  ordered=entities.slice();
  ordered[index]=w.entities[slot];
 }
 const result=prepare(ordered);
 // A prepared immutable list already passed each cumulative output limit.
 // Replay its exact costs, retaining per-record debits on a short budget.
 const held=nwOrderedArrayFragments.get(relations);
 if(held&&held.fragments===fragments&&2*relations.length<=m.snapshot().remaining){
  if(relations.length)m.spend(2*relations.length);
 }else prepare(relations);
 nwLabelSections.set(result,{layout,relation:false});
 nwLabelSections.set(relations,{layout,relation:true});
 return {entities:result,relations};
}
function nwOrderedRecords(w,m){
 if(!nwIsNativeWorkMeter(m))return null;const fragments=NW_SCRIBE_SCOPES.get(m)?.fragments;m.spend();if(!fragments||!nwOrderedFragmentMaps.has(fragments))return null;
 m.spend(w.entities.length+w.relations.length+1);
 const label=nwLabelRecords(w,m,fragments,prepare);
 if(label)return label;
 const es=new Set(w.entities),rs=new Set(w.relations),entities=[],relations=[];
 for(const record of fragments.keys()){m.spend();if(es.delete(record))entities.push(record);else if(rs.delete(record))relations.push(record);}
 // A broad edit retains the unchanged canonical sort as its fallback.
 if(es.size+rs.size>(w.entities.length+w.relations.length)/8)return null;
 function merge(old,rest){if(!rest.size)return old;const added=nwArchiveSort([...rest],x=>x.id,m),out=[];let i=0,j=0;while(i<old.length&&j<added.length){m.spend();out.push(old[i].id<added[j].id?old[i++]:added[j++]);}while(i<old.length){m.spend();out.push(old[i++]);}while(j<added.length){m.spend();out.push(added[j++]);}return out;}
 function prepare(records){let byteLength=2+Math.max(0,records.length-1),nodes=1,maxDepth=0,reused=0;const parts=['['],ends=[];for(let i=0;i<records.length;i++){m.spend(2);const cached=fragments.get(records[i]),f=cached??nwArchiveWrite(records[i],m,null,true);if(cached)reused++;byteLength+=cached?f.byteLength:f.bytes.byteLength;nodes+=f.nodes;maxDepth=Math.max(maxDepth,1+f.maxDepth);if(byteLength>NW_ARCHIVE_LIMITS.bytes)nwArchiveFail('output byte limit','RESOURCE_EXHAUSTED');if(nodes>NW_ARCHIVE_LIMITS.values||maxDepth>NW_ARCHIVE_LIMITS.depth)nwArchiveFail('output depth or value limit','RESOURCE_EXHAUSTED');if(i)parts.push(',');parts.push(f.text);ends.push(byteLength-1-(records.length-1-i));}parts.push(']');Object.freeze(parts);Object.freeze(records);nwOrderedArrayFragments.set(records,Object.freeze({fragments,parts,ends:Object.freeze(ends),byteLength,nodes,maxDepth,reused}));return records;}
 return {entities:prepare(merge(entities,es)),relations:prepare(merge(relations,rs))};
}
export function nwTwoKWriter(value,m,cache=null,details=false){return nwArchiveWrite(value,m,cache,details); }

export function nwCreateResearchCanonicalScribe(...args){return accelerationClock("preparation-scribe",args[1],()=>nwAccelerationOriginalnwCreateResearchCanonicalScribe(...args));}

// RA-03 declarative packs share the exact native scanner/writer and limits.
function nwAssetPackValidate(pack,m){
 const illustrated=Object.getOwnPropertyDescriptor(pack??{},'formatVersion')?.value===2;
 nwArchiveRecord(pack,['format','formatVersion','requiredDomains','definitions',...(illustrated?['resources']:[])],[],m,'asset pack');
 if(pack.format!=='mappo-asset-pack'||![1,2].includes(pack.formatVersion))nwArchiveFail('unsupported asset pack format','UNSUPPORTED_CAPABILITY');
 const rows=pack.definitions;if(!Array.isArray(rows)||Object.getPrototypeOf(rows)!==Array.prototype||rows.length<1||rows.length>NW_LIMITS.entities||Reflect.ownKeys(rows).length!==rows.length+1)nwArchiveFail('asset pack definition count');
 const keys=new Set(),entities=[],resources=new Map(),used=new Set();let hasFunctional=false;
 if(illustrated){
  const images=pack.resources;if(!Array.isArray(images)||Object.getPrototypeOf(images)!==Array.prototype||images.length<1||images.length>NW_LIMITS.entities-rows.length||Reflect.ownKeys(images).length!==images.length+1)nwArchiveFail('asset pack resource count','RESOURCE_EXHAUSTED');
  for(let k=0;k<images.length;k++){m.spend();const d=Object.getOwnPropertyDescriptor(images,String(k));if(!d?.enumerable||!Object.hasOwn(d,'value'))nwArchiveFail('asset pack sparse or accessor resource');const r=d.value;nwArchiveRecord(r,['key','imagery'],[],m,'asset image resource');nwArchiveText(r.key,128,'pack-local image key');if(!/^[A-Za-z0-9:._-]+$/.test(r.key)||resources.has(r.key))nwArchiveFail('invalid or duplicate pack-local image key');const id='e:'+'1'.repeat(32)+':'+(rows.length+k+1);resources.set(r.key,id);entities.push({id,kind:'imageResource',origin:'imported',geometry:{kind:'resource'},payload:{imagery:r.imagery}});}
 }
 for(let k=0;k<rows.length;k++){
  m.spend();const descriptor=Object.getOwnPropertyDescriptor(rows,String(k));if(!descriptor?.enumerable||!Object.hasOwn(descriptor,'value'))nwArchiveFail('asset pack sparse or accessor definition');const row=descriptor.value;
  const functional=Object.getOwnPropertyDescriptor(row??{},'assetKind')?.value==='functional-building',painted=Object.hasOwn(row??{},'imageKey');hasFunctional ||= functional;nwArchiveRecord(row,['key','name','assetKind','height','polygons',...(functional?['ports']:[]),...(illustrated&&painted?['imageKey','imagePlacement']:[])],[],m,'asset template');nwArchiveText(row.key,128,'pack-local key');if(!/^[A-Za-z0-9:._-]+$/.test(row.key)||keys.has(row.key))nwArchiveFail('invalid or duplicate pack-local key');keys.add(row.key);
  nwArchiveText(row.name,256,'asset name');if(!['decorative-building','functional-building'].includes(row.assetKind))nwArchiveFail('unsupported asset kind','UNSUPPORTED_CAPABILITY');
  let imageResourceId;if(painted){if(!illustrated||typeof row.imageKey!=='string'||!resources.has(row.imageKey))nwArchiveFail('missing pack-local image resource');imageResourceId=resources.get(row.imageKey);used.add(row.imageKey);}
  entities.push({id:'e:'+'1'.repeat(32)+':'+(k+1),kind:'assetDefinition',origin:'imported',geometry:{kind:'localArea',polygons:row.polygons,transform:{x:0,y:0,z:0,rotation:0}},payload:{name:row.name,assetKind:row.assetKind,height:row.height,...(functional?{ports:row.ports}:{}),...(painted?{imageResourceId,imagePlacement:row.imagePlacement}:{})}});
 }
 const domains=['mappo.assets/1',...(hasFunctional?['mappo.functional-assets/1']:[]),...(illustrated?['mappo.imagery/1','mappo.image-placement/1','mappo.shared-imagery/1']:[]),...(rows.some(row=>row.imagePlacement?.warp)?['mappo.image-warp/1']:[])];
 if(!Array.isArray(pack.requiredDomains)||pack.requiredDomains.length!==domains.length||pack.requiredDomains.some((v,k)=>v!==domains[k]))nwArchiveFail('unsupported or mismatched required asset pack domains','UNSUPPORTED_CAPABILITY');
 if(illustrated&&used.size!==resources.size)nwArchiveFail('unused image resources are not portable stamp contents');
 // Synthetic identities validate the complete closed template/resource graph;
 // none are adopted as destination IDs or as source access/authority.
 const project={schemaVersion:12,world:{id:'w:'+'0'.repeat(32),name:'Asset pack validation',units:'m',coordinateSystem:'cartesian-xyz',allocation:{version:1,namespaces:[{namespace:'1'.repeat(32),highWater:entities.length}]},entities,relations:[],policies:{profile:'adaptive-clearance',rules:[],locks:[]}}};
 nwValidateGeometry(project,m);return pack;
}
export function nwDecodeAssetPackText(text,m=nwCreateStructureMeter()){
 if(typeof text!=='string'||!text.length||text.length>NW_ARCHIVE_LIMITS.bytes)nwArchiveFail('asset pack text/byte limit','RESOURCE_EXHAUSTED');
 m.spend(1+Math.ceil(text.length/64));nwArchiveUnicode(text);const bytes=new TextEncoder().encode(text);return nwAssetPackValidate(nwArchiveParse(bytes,m),m);
}
export function nwExportAssetPack(project,definitionIds,m=nwCreateStructureMeter(2000000)){
 if(!Array.isArray(definitionIds)||Object.getPrototypeOf(definitionIds)!==Array.prototype||!definitionIds.length||definitionIds.length>NW_LIMITS.entities||Reflect.ownKeys(definitionIds).length!==definitionIds.length+1)nwArchiveFail('select one or more definitions');
 const wanted=new Set();for(let k=0;k<definitionIds.length;k++){m.spend();const d=Object.getOwnPropertyDescriptor(definitionIds,String(k));if(!d?.enumerable||!Object.hasOwn(d,'value')||typeof d.value!=='string'||d.value.length>128||wanted.has(d.value))nwArchiveFail('invalid or duplicate definition selection');wanted.add(d.value);}
 const rows=[],all=new Map();for(const e of project.world.entities){m.spend();all.set(e.id,e);if(wanted.has(e.id)){if(e.kind!=='assetDefinition')nwArchiveFail('select stored stamp definitions');rows.push(e);}}
 if(rows.length!==wanted.size)nwArchiveFail('missing selected definition');rows.sort((a,b)=>nwArchiveOrder(a.id,b.id,m));
 const resources=[],imageKeys=new Map();for(const row of rows){m.spend();if(!row.payload.imageResourceId||imageKeys.has(row.payload.imageResourceId))continue;const image=all.get(row.payload.imageResourceId);if(image?.kind!=='imageResource')nwArchiveFail('missing selected stamp artwork');const key='image-'+(resources.length+1);imageKeys.set(image.id,key);resources.push({key,imagery:image.payload.imagery});}
 const illustrated=resources.length>0,pack={format:'mappo-asset-pack',formatVersion:illustrated?2:1,requiredDomains:['mappo.assets/1',...(rows.some(e=>{m.spend();return e.payload.assetKind==='functional-building';})?['mappo.functional-assets/1']:[]),...(illustrated?['mappo.imagery/1','mappo.image-placement/1','mappo.shared-imagery/1']:[]),...(rows.some(row=>row.payload.imagePlacement?.warp)?['mappo.image-warp/1']:[])],definitions:rows.map((e,k)=>{m.spend();return {key:'stamp-'+(k+1),name:e.payload.name,assetKind:e.payload.assetKind,height:e.payload.height,polygons:e.geometry.polygons,...(e.payload.assetKind==='functional-building'?{ports:e.payload.ports}:{}),...(e.payload.imageResourceId?{imageKey:imageKeys.get(e.payload.imageResourceId),imagePlacement:e.payload.imagePlacement}:{})};}),...(illustrated?{resources}:{})};
 nwAssetPackValidate(pack,m);return new TextDecoder().decode(nwArchiveWrite(pack,m));
}

// RP-01 shares the exact bounded duplicate-key scanner/canonical writer.
// These detached formats are not accepted city envelopes or install authority.
export function nwPaletteParseText(text,m=nwCreateStructureMeter()){
 if(!nwIsNativeWorkMeter(m))nwArchiveFail('native palette meter required');
 if(typeof text!=='string'||!text.length||text.length>NW_ARCHIVE_LIMITS.bytes)nwArchiveFail('palette text/byte limit','RESOURCE_EXHAUSTED');
 m.spend(1+Math.ceil(text.length/64));nwArchiveUnicode(text);return nwArchiveParse(new TextEncoder().encode(text),m);
}
export function nwDecodePalettePackText(text,m=nwCreateStructureMeter(2000000)){return nwValidatePalettePack(nwPaletteParseText(text,m),m);}
export function nwEncodePalettePack(pack,m=nwCreateStructureMeter(2000000)){return new TextDecoder().decode(nwArchiveWrite(nwValidatePalettePack(pack,m).pack,m));}
export function nwDecodePaletteStateText(text,project,m=nwCreateStructureMeter()){return nwValidatePaletteState(nwPaletteParseText(text,m),project,m);}
export function nwEncodePaletteState(state,project,m=nwCreateStructureMeter()){return new TextDecoder().decode(nwArchiveWrite(nwValidatePaletteState(state,project,m).state,m));}

export function nwEncodeCityPaletteValue(value,m){
 return nwArchiveWrite(value,m);
}

export function nwDecodeStyleCollection(text,m=nwCreateStructureMeter()){
 return nwValidateStyleCollection(nwPaletteParseText(text,m),m);
}
export function nwEncodeStyleCollection(collection,m=nwCreateStructureMeter()){
 return new TextDecoder().decode(nwArchiveWrite(nwValidateStyleCollection(collection,m),m));
}
