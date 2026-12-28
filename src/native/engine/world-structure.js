import {accelerationClock,nwPreparationFrozenSeen} from './acceleration-clock.js';
import { NW_NATIVE_LIMITS, NW_NATIVE_ADDRESS_PATTERN, NW_RESEARCH_EDIT_WORK } from './world-primitives.js';
import { NwDiagnosticError } from './world-diagnostic.js';
// Native Schema 12, NW-01c A. Structural stage only; not a load/apply gate.
// No imports from Schema 11, no entropy, no accepted-world mutation.
export const NW_LIMITS=NW_NATIVE_LIMITS;
const NW_NS=/^[a-f0-9]{32}$/;
const NW_ID=NW_NATIVE_ADDRESS_PATTERN;
const NW_ORIGINS=['generated','authored','imported','duplicated','reconstructed'];
// Eligibility only: every effect still requires original authority and independent validation.
export function nwIsProceduralOrigin(origin){return origin==='generated'||origin==='reconstructed';}
const NW_ACTIONS=['rotate','translate','reshape','connect','detach','rebind','create','retire','reconstruct'];
// The compatibility witness compiles a separate, closed reader.
export const NW_TERRAIN_ADMISSION=true;
const NW_KINDS=[...(NW_TERRAIN_ADMISSION?['terrainBand']:[]),'settlement','region','junction','road','parcel','building','accessPath','waterBody','bridgeSpan','assetDefinition','imageResource'];
function nwFail(message,code='INVALID_INPUT',evidence={}){throw new NwDiagnosticError(code,('Native world structure: '+message).slice(0,1000),evidence,'structure');}
const NW_NATIVE_WORK_METERS=new WeakSet();
// Research proof scopes may authenticate a native root meter without
// accepting caller-supplied spend/snapshot implementations as authority.
export function nwIsNativeWorkMeter(m){return NW_NATIVE_WORK_METERS.has(m);}
export function nwCreateStructureMeter(limit=NW_LIMITS.work){
 if(!Number.isSafeInteger(limit)||limit<1||limit>NW_LIMITS.work)nwFail('invalid work limit');
 return nwWorkMeter(limit);
}
// Survey records have their own bounded space. One lot and one additional
// link per lot can coexist with the ordinary city, including appearance.
// One matching decorative wing per surveyed lot can use survey space.
// Stamps and unrelated packs keep their limits.
export function nwWorldCapacity(world,m){
 let lots=0,wings=0;
 for(const e of world.entities){m?.spend();if(e?.kind==='parcel')lots++;else if(e?.kind==='building'&&e.payload?.functionalClass==='decorative')wings++;}
 return nwSurveyCapacity(lots,wings);
}
export function nwWorldRecordsFit(world,total,m){
 return total<=NW_LIMITS.entities||total<=nwWorldCapacity(world,m).entities;
}
function nwSurveyCapacity(lots,wings){
 const extra=Math.min(lots+Math.min(lots,wings),NW_LIMITS.entities);
 return {entities:NW_LIMITS.entities+extra,relations:NW_LIMITS.relations+extra};
}
// Bounded editor and generation allowance for full populated-world proofs. The
// ordinary independent structural meter retains its original cap.
export function nwPhysicalEditMeter(limit){
 if(!Number.isSafeInteger(limit)||limit<1||limit>16000000)nwFail('invalid work limit');
 return nwWorkMeter(limit);
}
// Explicit fixed research allowance; ordinary structural meter and limits stay unchanged.
export function nwCreateResearchEditMeter(){return nwWorkMeter(NW_RESEARCH_EDIT_WORK);}
function nwWorkMeter(limit){
 let spent=0;
 const meter=Object.freeze({spend(n=1){
  if(!Number.isSafeInteger(n)||n<1)nwFail('work exhausted','INTERNAL_VERIFICATION_DEFECT');
  if(n>limit-spent){
   // The public diagnostic contract accepts the ordinary and fixed
   // research budgets only. Report larger editor meters in the message.
   if(limit>NW_LIMITS.work&&limit!==NW_RESEARCH_EDIT_WORK)
    nwFail('work exhausted ('+spent+' of '+limit+')','RESOURCE_EXHAUSTED');
   nwFail('work exhausted','RESOURCE_EXHAUSTED',{work:{spent,budget:limit}});
  }
  spent+=n;
 },snapshot(){return Object.freeze({spent,remaining:limit-spent});}});
 NW_NATIVE_WORK_METERS.add(meter);return meter;
}
// Internal reader scope. Only the strict scanner's freshly constructed
// project can enter this synchronous visit. No serialized marker, writer
// receipt or cross-job state is consulted. Nested proofs take the full path.
let nwDecodedScope=null;
export function nwWithDecodedRows(project,m,measure,run){
 if(nwDecodedScope||!nwIsNativeWorkMeter(m)||nwOwnedScope(m))return run();
 nwDecodedScope={project,m,measure};
 try{return run();}finally{nwDecodedScope=null;}
}
let nwDraftCapture=null;
const nwDraftStructures=new WeakMap();
function nwRecord(v,keys,label,m){
 m.spend(1+keys.length);
 if(v===null||typeof v!=='object'||Array.isArray(v))nwFail(label+' record');
 const prototype=Object.getPrototypeOf(v);if(prototype!==Object.prototype&&prototype!==null)nwFail(label+' record');
 // The scanner builds ordinary enumerable data properties and rejects
 // repeated and unsafe keys. Check the complete key set again. On mismatch
 // use the descriptor walk for the original error and its exact location.
 if(nwDraftCapture?.plain&&nwDraftCapture.meter===m&&Object.keys(v).length===keys.length){
  let i=0;
  while(i<keys.length&&Object.hasOwn(v,keys[i]))i++;
  if(i===keys.length)return v;
 }
 const own=Reflect.ownKeys(v);
 if(own.length!==keys.length)nwFail(label+' keys');
 for(const key of keys){
  const d=Object.getOwnPropertyDescriptor(v,key);
  if(!d||!Object.hasOwn(d,'value')||!d.enumerable)nwFail(label+' field '+key);
 }
 if(nwDraftCapture?.capture&&nwDraftCapture.meter===m&&!Object.isFrozen(v))nwDraftCapture.mutable++;
 return nwOwnedStructureFreeze(v,m);
}
function nwArray(v,max,label,m,min=0){
 m.spend();
 if(!Array.isArray(v)||v.length<min||v.length>max||Object.getPrototypeOf(v)!==Array.prototype)nwFail(label+' length');
 m.spend(1+v.length);
 // Private JSON arrays were filled only by consecutive pushes. Both
 // original length checks and charges precede this branch.
 if(nwDraftCapture?.plain&&nwDraftCapture.meter===m)return v;
 if(Reflect.ownKeys(v).length!==v.length+1)nwFail(label+' extra keys');
 for(let i=0;i<v.length;i++){
  const d=Object.getOwnPropertyDescriptor(v,String(i));
  if(!d||!Object.hasOwn(d,'value')||!d.enumerable)nwFail(label+' sparse or accessor');
 }
 if(nwDraftCapture?.capture&&nwDraftCapture.meter===m&&!Object.isFrozen(v))nwDraftCapture.mutable++;
 return nwOwnedStructureFreeze(v,m);
}
function nwChoice(v,choices,label){if(!choices.includes(v))nwFail(label);return v;}
function nwText(v,max,label){if(typeof v!=='string'||!v.trim()||v.length>max)nwFail(label);return v;}
export function nwValidWorldName(name){
 return typeof name==='string'&&name.length<=256&&name.isWellFormed()&&!!name.trim();
}
function nwSafe(v,min,label){if(!Number.isSafeInteger(v)||v<min)nwFail(label);return v;}
function nwNumber(v,min,max,label){if(typeof v!=='number'||!Number.isFinite(v)||v<min||v>max||Object.is(v,-0))nwFail(label,typeof v==='number'&&Number.isFinite(v)&&['x','y'].includes(label)&&(v<min||v>max)?'GEOMETRIC_CONFLICT':'INVALID_INPUT');return v;}
function nwPositive(v,max,label){nwNumber(v,0,max,label);if(v===0)nwFail(label);return v;}
function nwNamespace(v){if(typeof v!=='string'||!NW_NS.test(v))nwFail('namespace');return v;}
function nwAddressMatch(id){
 if(typeof id!=='string'||id.length>51)nwFail('address');
 const match=NW_ID.exec(id);
 if(!match)nwFail('address');
 return match;
}
export function nwParseAddress(id){
 const match=nwAddressMatch(id);
 return Object.freeze({namespace:match[1],sequence:nwSafe(Number(match[2]),1,'sequence')});
}
function nwAllocation(a,m){
 nwRecord(a,['version','namespaces'],'allocation',m);
 if(a.version!==1)nwFail('allocation version');
 const rows=nwArray(a.namespaces,NW_LIMITS.namespaces,'namespaces',m,1), map=new Map();
 for(const row of rows){
  nwRecord(row,['namespace','highWater'],'namespace row',m);
  const ns=nwNamespace(row.namespace);
  if(map.has(ns))nwFail('duplicate namespace');
  map.set(ns,nwSafe(row.highWater,0,'high water'));
 }
 return map;
}
function nwAddressIn(id,map){
 // This private allocation is rebuilt on every validation. Only exact
 // strings already admitted against this same high water may repeat.
 if(map.admitted?.has(id))return id;
 // Most generated IDs use the one namespace just validated. Parse its
 // exact decimal suffix without allocating a regular-expression result.
 // Long, malformed and foreign addresses use the original diagnostic path.
 if(map.single&&typeof id==='string'&&id.length>=36&&id.length<=44&&id.startsWith(map.single)){
  let n=0,i=35;
  if(id.charCodeAt(i)!==48){
   for(;i<id.length;i++){
    const digit=id.charCodeAt(i)-48;
    if(digit<0||digit>9)break;
    n=n*10+digit;
   }
   if(i===id.length&&n<=map.ceiling)return id;
  }
 }
 const match=nwAddressMatch(id),sequence=nwSafe(Number(match[2]),1,'sequence');
 const high=map.get(match[1]);
 if(high===undefined||sequence>high)nwFail('address outside allocation');
 return id;
}
// Allocation plans are detached arithmetic, NOT host receipts or commit authority.
// The caller supplies a known namespace and stable logical request keys.
export function nwPlanAddresses(allocation,namespace,keys,m=nwCreateStructureMeter()){
 const map=nwAllocation(allocation,m);
 nwNamespace(namespace);
 if(!map.has(namespace))nwFail('unknown reservation namespace');
 nwArray(keys,NW_LIMITS.entities+NW_LIMITS.relations,'reservation keys',m);
 const seen=new Set();
 for(const key of keys){nwText(key,128,'reservation key');if(!/^[A-Za-z0-9:._/-]+$/.test(key)||seen.has(key))nwFail('invalid or duplicate reservation key');seen.add(key);}
 const ordered=[...keys].sort((a,b)=>{m.spend();return a<b?-1:a>b?1:0;});
 const high=map.get(namespace);
 if(ordered.length>Number.MAX_SAFE_INTEGER-high)nwFail('namespace exhausted','RESOURCE_EXHAUSTED');
 const addresses=ordered.map((key,i)=>{m.spend();return Object.freeze({key,id:'e:'+namespace+':'+(high+i+1)});});
 map.set(namespace,high+ordered.length);
 const next=Object.freeze({version:1,namespaces:Object.freeze([...map].map(([ns,highWater])=>Object.freeze({namespace:ns,highWater})))});
 return Object.freeze({addresses:Object.freeze(addresses),allocation:next});
}
export function nwAssertMonotoneAllocation(before,after,m=nwCreateStructureMeter()){
 const a=nwAllocation(before,m),b=nwAllocation(after,m);
 for(const [ns,high] of a){m.spend();if(!b.has(ns)||b.get(ns)<high)nwFail('allocation rollback','INTERNAL_VERIFICATION_DEFECT');}
 return true;
}
function nwXY(p,m){
 nwRecord(p,['x','y'],'XY',m);
 nwNumber(p.x,-NW_LIMITS.coordinate,NW_LIMITS.coordinate,'x');
 nwNumber(p.y,-NW_LIMITS.coordinate,NW_LIMITS.coordinate,'y');
}
function nwXYZ(p,m){
 nwRecord(p,['x','y','z'],'XYZ',m);
 nwNumber(p.x,-NW_LIMITS.coordinate,NW_LIMITS.coordinate,'x');
 nwNumber(p.y,-NW_LIMITS.coordinate,NW_LIMITS.coordinate,'y');
 nwNumber(p.z,0,0,'first-slice z');
}
function nwRing(r,m){for(const p of nwArray(r,NW_LIMITS.vertices,'ring',m,3))nwXY(p,m);}
function nwPolygons(ps,m){
 for(const p of nwArray(ps,NW_LIMITS.polygons,'polygons',m,1)){
  nwRecord(p,['outer','holes'],'polygon',m);nwRing(p.outer,m);
  for(const r of nwArray(p.holes,NW_LIMITS.rings-1,'holes',m))nwRing(r,m);
 }
}
function nwOwnedOriginalGeometry(g,kind,m){
 if(kind==='imageResource'){nwRecord(g,['kind'],'image resource geometry',m);nwChoice(g.kind,['resource'],'resource geometry kind');}
 else if(['settlement','region','parcel','waterBody','terrainBand'].includes(kind)){
  nwRecord(g,['kind','z','polygons'],'area',m);nwChoice(g.kind,['area'],'area kind');
  nwNumber(g.z,0,0,'area z');nwPolygons(g.polygons,m);
 }else if(kind==='bridgeSpan'){
  nwRecord(g,['kind','intervals'],'bridge geometry',m);nwChoice(g.kind,['carrierIntervals'],'bridge geometry kind');
  for(const i of nwArray(g.intervals,NW_LIMITS.path,'bridge intervals',m,1)){nwRecord(i,['carrierId','fromDistance','toDistance'],'bridge interval',m);nwText(i.carrierId,128,'carrier ID');nwNumber(i.fromDistance,0,NW_LIMITS.coordinate*NW_LIMITS.path,'from station');nwNumber(i.toDistance,0,NW_LIMITS.coordinate*NW_LIMITS.path,'to station');if(i.fromDistance===i.toDistance)nwFail('bridge stations must differ');}
 }else if(kind==='junction'){
  nwRecord(g,['kind','position'],'point',m);nwChoice(g.kind,['point'],'point kind');nwXYZ(g.position,m);
 }else if(kind==='road'){
  nwRecord(g,['kind','interior'],'path',m);nwChoice(g.kind,['path'],'path kind');
  for(const p of nwArray(g.interior,NW_LIMITS.path-2,'road interior',m))nwXYZ(p,m);
 }else if(kind==='accessPath'){
  nwRecord(g,['kind','points'],'free path',m);nwChoice(g.kind,['freePath'],'free path kind');
  for(const p of nwArray(g.points,NW_LIMITS.path,'access points',m,2))nwXYZ(p,m);
 }else{
  nwRecord(g,['kind','polygons','transform'],'local area',m);nwChoice(g.kind,['localArea'],'local area kind');
  nwPolygons(g.polygons,m);
  const t=nwRecord(g.transform,['x','y','z','rotation'],'transform',m);
  nwNumber(t.x,-NW_LIMITS.coordinate,NW_LIMITS.coordinate,'transform x');nwNumber(t.y,-NW_LIMITS.coordinate,NW_LIMITS.coordinate,'transform y');
  nwNumber(t.z,0,0,'transform z');nwNumber(t.rotation,-Math.PI,Math.PI,'rotation');
  if(kind==='assetDefinition'&&(t.x!==0||t.y!==0||t.z!==0||t.rotation!==0))nwFail('asset definition pose must be identity');
 }
}
function nwPortKey(k){if(typeof k!=='string'||!/^[A-Za-z0-9_-]{1,64}$/.test(k))nwFail('port key');return k;}
export function nwValidBuildingLabel(text){
 return typeof text==='string'&&text.length>0&&text.length<=80&&text.trim()===text&&
  !/[\u0000-\u001f\u007f-\u009f\u2028-\u202e\u2066-\u2069\ud800-\udfff]/u.test(text);
}
// The first tag is the property's use. Following tags are its fixed
// affinities and an optional ordered set of generated site attributes.
export const NW_PROPERTY_USES=Object.freeze({
 timber:'timber industrial storage',
 textile:'textile industrial storage',
 pottery:'pottery industrial storage',
 masonry:'industrial storage',
 warehouse:'storage commercial',
 bakery:'commercial market domestic',
 fisher:'fishing shore commercial domestic storage',
 tanner:'industrial rural storage',
 cottage:'residential domestic garden',
 manor:'residential formal wealthy garden',
 farm:'agricultural rural orchard domestic garden livestock storage',
 smith:'metalworking industrial commercial storage',
 workshop:'industrial commercial storage',
 merchant:'commercial market storage',
 inn:'commercial market domestic garden',
 temple:'religious ceremonial formal garden cemetery',
 palace:'royal ceremonial wealthy formal garden',
 castle:'military defensive training camp royal ceremonial wealthy formal',
 hall:'civic public formal',
 outbuilding:'domestic storage',
 vacant:'open'
});
const NW_PROPERTY_FEATURES=Object.freeze(['modest','wealthy','compact','spacious','waterfront','highland','accessory','rural',
 'abbey','church','chapel','cathedral','graveyard','crypt','cloister','shrine','barracks','citadel','training','watchtower',
 'stable','vineyard','greenhouse','granary','apiary','dairy','pond','reflecting','knot','fountain']);
const NW_PROPERTY_TAG_LIMIT=NW_PROPERTY_FEATURES.length+1+Math.max(...Object.values(NW_PROPERTY_USES).map(v=>v.split(' ').length));
export function nwPropertyTags(use,features=[]){
 if(typeof use!=='string'||!Object.hasOwn(NW_PROPERTY_USES,use))nwFail('unknown property use');
 return [...new Set([use,...NW_PROPERTY_USES[use].split(' '),...NW_PROPERTY_FEATURES.filter(k=>features.includes(k))])];
}
export function nwValidatePropertyTags(p,kind,m){
 const tags=nwArray(p.tags,NW_PROPERTY_TAG_LIMIT,'property tags',m,1);
 const use=tags[0];
 if(kind==='building'&&use==='vacant'||tags.includes('modest')&&tags.includes('wealthy')||
    tags.includes('compact')&&tags.includes('spacious'))nwFail('conflicting property tags');
 const expected=nwPropertyTags(use,tags);
 if(tags.length!==expected.length||tags.some((v,i)=>v!==expected[i]))nwFail('invalid, repeated or unordered property tags');
}
function nwOwnedOriginalPayload(p,kind,allocation,m){
 if(kind==='imageResource'){nwRecord(p,['imagery'],'image resource payload',m);nwValidateImagery(p.imagery,m);}
 else if(kind==='assetDefinition'){const functional=Object.getOwnPropertyDescriptor(p,'assetKind')?.value==='functional-building';nwRecord(p,['name','assetKind','height',...(functional?['ports']:[]),...(Object.hasOwn(p,'imageResourceId')?['imageResourceId']:[]),...(Object.hasOwn(p,'imagePlacement')?['imagePlacement']:[])],'asset definition payload',m);nwText(p.name,256,'asset name');nwChoice(p.assetKind,['decorative-building','functional-building'],'asset kind');nwPositive(p.height,NW_LIMITS.coordinate,'asset height');if(Object.hasOwn(p,'imageResourceId'))nwAddressIn(p.imageResourceId,allocation);if(Object.hasOwn(p,'imagePlacement'))nwValidateImagePlacement(p.imagePlacement,m);if(Object.hasOwn(p,'imageResourceId')!==Object.hasOwn(p,'imagePlacement'))nwFail('illustrated stamp requires both image resource and alignment');if(functional){nwOwnedOriginalPayload({functionalClass:'access-required',height:p.height,ports:p.ports},'building',allocation,m);if(p.ports.length!==1)nwFail('functional stamps require one entrance');}}
 else if(kind==='terrainBand'){
  nwRecord(p,['name','parentId','deltaMm'],'terrain payload',m);
  nwText(p.name,256,'terrain name');
  if(p.parentId!==null)nwAddressIn(p.parentId,allocation);
  if(!Number.isSafeInteger(p.deltaMm)||!p.deltaMm||Math.abs(p.deltaMm)>NW_LIMITS.coordinate*1000)nwFail('invalid terrain rise');
 }
 else if(kind==='waterBody'){nwRecord(p,['waterKind','name'],'water payload',m);nwChoice(p.waterKind,['river','lake','ocean'],'water kind');nwText(p.name,256,'water name');}
 else if(kind==='bridgeSpan'){nwRecord(p,['name','deckWidth',...(Object.hasOwn(p,'appearance')?['appearance']:[])],'bridge payload',m);if(Object.hasOwn(p,'appearance'))nwChoice(p.appearance,['wood','stone','iron'],'bridge appearance');nwText(p.name,256,'bridge name');nwPositive(p.deckWidth,NW_LIMITS.coordinate,'deck width');}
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
function nwLocator(v,m){
 // Read kind through descriptor before choosing the exact field set.
 if(v===null||typeof v!=='object')nwFail('locator');
 const kind=Object.getOwnPropertyDescriptor(v,'kind')?.value;
 if(kind==='port'){nwRecord(v,['kind','key'],'port locator',m);nwPortKey(v.key);}
 else if(kind==='endpoint'){nwRecord(v,['kind','end'],'endpoint locator',m);nwChoice(v.end,['start','end'],'endpoint');}
 else if(kind==='roadStation'){nwRecord(v,['kind','distance','side'],'station locator',m);nwNumber(v.distance,0,2*NW_LIMITS.coordinate*NW_LIMITS.path,'station distance');nwChoice(v.side,['left','right'],'station side');}
 else nwFail('unsupported locator');
}
function nwOwnedOriginalRelation(r,allocation,m){
 nwRecord(r,['id','kind','sourceId','targetId','payload'],'relation',m);
 nwAddressIn(r.id,allocation);nwAddressIn(r.sourceId,allocation);nwAddressIn(r.targetId,allocation);
 if(r.sourceId===r.targetId)nwFail('self relation');
 const p=r.payload;
 if(r.kind==='admin-owner')nwRecord(p,[],'owner payload',m);
 else if(r.kind==='member-of'){nwRecord(p,['role'],'membership payload',m);nwChoice(p.role,['member'],'member role');}
 else if(r.kind==='access-binding'){
  nwRecord(p,['slot','entrance','providerPort','mode'],'binding payload',m);
  nwChoice(p.slot,['pedestrian'],'access slot');nwChoice(p.mode,['pedestrian'],'access mode');nwLocator(p.entrance,m);nwLocator(p.providerPort,m);
 }else if(r.kind==='connection'){
  nwRecord(p,['sourcePort','targetPort','mode'],'connection payload',m);nwLocator(p.sourcePort,m);nwLocator(p.targetPort,m);nwChoice(p.mode,['pedestrian'],'connection mode');
 }else nwFail('unsupported relation kind');
}
function nwPolicies(p,ids,m){
 nwRecord(p,['profile','rules','locks'],'policies',m);nwChoice(p.profile,['adaptive-clearance'],'policy profile');
 const rules=new Set(),locks=new Set();
 for(const r of nwArray(p.rules,NW_LIMITS.rules,'rules',m)){
  nwRecord(r,['targetId','actor','action','decision'],'rule',m);
  if(!ids.has(r.targetId))nwFail('unknown rule target');
  nwChoice(r.actor,['manual','automated'],'actor');nwChoice(r.action,NW_ACTIONS,'action');nwChoice(r.decision,['allow','deny'],'decision');
  const k=[r.targetId,r.actor,r.action].join('|');if(rules.has(k))nwFail('duplicate rule');rules.add(k);
 }
 for(const l of nwArray(p.locks,NW_LIMITS.locks,'locks',m)){
  nwRecord(l,['targetId','aspect'],'lock',m);
  if(!ids.has(l.targetId))nwFail('unknown lock target');
  nwChoice(l.aspect,['pose','geometry','existence','function'],'lock aspect');
  if(ids.get(l.targetId)==='relation'&&['pose','geometry'].includes(l.aspect))nwFail('relation geometry lock');
  const k=l.targetId+'|'+l.aspect;if(locks.has(k))nwFail('duplicate lock');locks.add(k);
 }
}
// Only the local record check is reusable. Each phase keeps its own
// costs, keyed by the exact record and the exact frozen allocation.
// No map, revision, meter, approval or complete validation result is held.
const nwLabelRecordsByRole={preparation:new WeakMap(),proposed:new WeakMap(),reconstructed:new WeakMap()};
const nwLabelPreparation=new WeakMap();
// The Scribe's existing immutable walk controls admission. No caller
// supplies a validation result or a callback that can attest to freezing.
export function nwValidateScribeStructure(project,m,label){
 const pending=label&&nwIsNativeWorkMeter(m)&&!nwOwnedScope(m)&&!nwLabelPreparation.has(m)?[]:null;
 if(pending)nwLabelPreparation.set(m,{project,pending});
 try{nwValidateStructure(project,m);}finally{if(pending)nwLabelPreparation.delete(m);}
 const seen=nwPreparationFrozenSeen(m),todo=[project];
 while(todo.length){
  const v=todo.pop();m.spend();
  if(!v||typeof v!=='object'||seen.has(v))continue;
  if(!Object.isFrozen(v))return false;
  seen.add(v);
  for(const x of Object.values(v)){m.spend();todo.push(x);}
 }
 if(pending)for(const [record,cost] of pending)nwLabelRecordsByRole.preparation.set(record,cost);
 return true;
}
function nwLabelRecordScope(project,w,m,scope){
 const prep=nwLabelPreparation.get(m);
 const pending=prep?.project===project?prep.pending:null;
 const table=pending?nwLabelRecordsByRole.preparation:
  scope?.label&&scope.active?.project===project&&nwLabelRecordsByRole[nwLabelRole(scope,project)];
 if(!table||!Object.isFrozen(w.allocation)||!Object.isFrozen(w.allocation.namespaces)||
    !w.allocation.namespaces.every(Object.isFrozen))return null;
 return {table,pending,allocation:w.allocation};
}
function nwRememberLabelRecord(cache,key,relation,work){
 const cost={allocation:cache.allocation,relation,work};
 if(cache.pending)cache.pending.push([key,cost]);
 else cache.table.set(key,cost);
}
function nwLabelRecordCost(cache,key,relation){
 const saved=cache.table.get(key);
 return saved?.allocation===cache.allocation&&saved.relation===relation?saved.work:0;
}
// Within one owned pass, repeated geometry or payload identities already
// have shorter debits. Leave those aliases on the existing path.
function nwLabelFirstShape(s,e){
 return !s||(!s.entityShapes?.has(e)&&!s.geometryShapes.has(e.geometry)&&!s.payloadShapes.has(e.payload));
}
function nwRestoreLabelShapes(s,e){
 s.entityShapes?.add(e);
 s.geometryShapes.set(e.geometry,e.kind);
 s.payloadShapes.set(e.payload,e.kind);
 if(s.reflex&&e.kind==='accessPath')s.pathPoints.add(e.geometry.points);
}
// Returns only structural evidence; never claims geometry/authority/transition validity.
// A job selects a table, never supplies evidence. Capture occurs only
// during the normal complete walk over a frozen snapshot. No mutable
// subtree, host, meter, acceptance or project is retained by a table.
export function nwDraftStructureRows(project,m,job,reuse){
 if(!nwIsNativeWorkMeter(m)||nwOwnedScope(m)||nwDraftCapture)return nwValidateStructure(project,m);
 const capture=Object.isFrozen(project);
 let table=nwDraftStructures.get(job);
 if(capture&&!table){
  table={geometry:new WeakMap(),relations:new WeakMap()};
  nwDraftStructures.set(job,table);
 }
 const plain=nwDecodedScope?.m===m&&nwDecodedScope.project===project;
 const context={meter:m,project,plain,mutable:0,draft:reuse?table:null,capture:capture?table:null};
 if(plain&&nwDecodedScope.measure&&Array.isArray(project?.world?.entities)&&Array.isArray(project.world.relations)){
  const t=nwDecodedScope.measure;
  const key=capture?'stageRows':'readRows';
  t[key]=(t[key]??0)+project.world.entities.length+project.world.relations.length;
 }
 nwDraftCapture=context;
 try{return nwValidateStructure(project,m);}
 finally{nwDraftCapture=null;}
}
function nwAccelerationOriginalnwValidateStructure(project,m=nwCreateStructureMeter()){
 const active=nwDraftCapture?.meter===m&&nwDraftCapture.project===project?nwDraftCapture:null;
 return nwCheckStructureRows(project,m,active?.draft,active?.capture);
}
function nwCheckStructureRows(project,m,draft,capture){
 nwRecord(project,['schemaVersion','world'],'project',m);if(project.schemaVersion!==12)nwFail('schema version');
 const w=nwRecord(project.world,['id','name','units','coordinateSystem','allocation','entities','relations','policies'],'world',m);
 if(typeof w.id!=='string'||!/^w:[a-f0-9]{32}$/.test(w.id))nwFail('world identity');
 if(!nwValidWorldName(w.name))nwFail('world name');
 nwChoice(w.units,['m'],'units');nwChoice(w.coordinateSystem,['cartesian-xyz'],'coordinates');
 const allocation=nwAllocation(w.allocation,m),ids=new Map(),entities=new Map();let imagePixels=0;
 allocation.admitted=ids;
 if((draft||capture||nwDraftCapture?.plain)&&allocation.size===1){
  const ns=w.allocation.namespaces[0];
  allocation.single='e:'+ns.namespace+':';allocation.ceiling=ns.highWater;
 }
 const scope=nwOwnedScope(m),shells=scope?.entityShapes;
 const cache=nwLabelRecordScope(project,w,m,scope);
 let lots=0,wings=0;
 for(const e of nwArray(w.entities,2*NW_LIMITS.entities,'entities',m)){
  const cost=cache&&nwLabelRecordCost(cache,e,false);
  const start=cache&&m.snapshot();
  // A duplicate stops after the shell, before geometry and payload.
  // Retain the exact failure point even on a nearly empty meter.
  if(cost&&cost<=start.remaining&&nwLabelFirstShape(scope,e)&&!ids.has(e.id)){
   m.spend(cost);
   if(scope)nwRestoreLabelShapes(scope,e);
   ids.set(e.id,'entity');entities.set(e.id,e);
  }else{
   const before=scope?.active?.freezes;
   if(shells)m.spend();
   const known=shells?.has(e);
   if(!known){
    nwRecord(e,['id','kind','origin','geometry','payload'],'entity',m);
    if(shells&&scope.active){m.spend();shells.add(e);}
   }
   nwAddressIn(e.id,allocation);
   if(ids.has(e.id))nwFail('duplicate address');ids.set(e.id,'entity');entities.set(e.id,e);
   nwChoice(e.kind,NW_KINDS,'entity kind');nwChoice(e.origin,NW_ORIGINS,'origin');
   const fresh=cache&&!known&&!cost&&(!scope||!scope.geometryShapes.has(e.geometry)&&!scope.payloadShapes.has(e.payload));
   const shape=draft?.geometry.get(e.geometry);
   if(shape&&shape.kind===e.kind&&shape.work<=m.snapshot().remaining)m.spend(shape.work);
   else if(capture){
    const mutable=nwDraftCapture.mutable,spent=m.snapshot().spent;
    nwGeometry(e.geometry,e.kind,m);
    if(nwDraftCapture.mutable===mutable)capture.geometry.set(e.geometry,{kind:e.kind,work:m.snapshot().spent-spent});
   }else nwGeometry(e.geometry,e.kind,m);
   nwPayload(e.payload,e.kind,allocation,m);
   if(fresh&&before===scope?.active?.freezes)nwRememberLabelRecord(cache,e,false,m.snapshot().spent-start.spent);
  }
  if(e.kind==='parcel')lots++;
  if(e.kind==='building'&&e.payload.functionalClass==='decorative')wings++;
  if(e.payload.imagePlacement?.warp)nwCheckImageWarpTopology(e.payload.imagePlacement,e.geometry.polygons,m);
  if(e.payload.imagery){imagePixels+=e.payload.imagery.width*e.payload.imagery.height;if(imagePixels>NW_IMAGE_LIMITS.worldPixels)nwFail('city decoded imagery exceeds sixteen MiB','RESOURCE_EXHAUSTED');}
 }
 // Single-namespace growth preserves valid existing addresses. A changed
 // namespace or lower high water must re-enter the original address walk.
 const ns=(draft||capture)&&allocation.size===1?w.allocation.namespaces[0]:null;
 const capacity=nwSurveyCapacity(lots,wings);
 if(w.entities.length>capacity.entities)nwFail('entities length');
 for(const r of nwArray(w.relations,capacity.relations,'relations',m)){
  // Owned candidates already have a relation cache. Preparation has no
  // owned scope and records its distinct descriptor costs after freezing.
  if(cache?.pending){
   const cost=nwLabelRecordCost(cache,r,true),start=m.snapshot();
   if(cost&&cost<=start.remaining)m.spend(cost);
   else{
    nwRelation(r,allocation,m);
    if(!cost)nwRememberLabelRecord(cache,r,true,m.snapshot().spent-start.spent);
   }
  }else if(ns){
   const saved=draft?.relations.get(r);
   if(saved&&saved.namespace===ns.namespace&&saved.highWater<=ns.highWater&&saved.work<=m.snapshot().remaining)m.spend(saved.work);
   else if(capture){
    const mutable=nwDraftCapture.mutable,spent=m.snapshot().spent;
    nwRelation(r,allocation,m);
    if(nwDraftCapture.mutable===mutable)capture.relations.set(r,{namespace:ns.namespace,highWater:ns.highWater,work:m.snapshot().spent-spent});
   }else nwRelation(r,allocation,m);
  }else nwRelation(r,allocation,m);
  if(ids.has(r.id))nwFail('duplicate address');ids.set(r.id,'relation');
  if(!entities.has(r.sourceId)||!entities.has(r.targetId))nwFail('dangling relation');
  if(entities.get(r.sourceId).kind==='terrainBand'||entities.get(r.targetId).kind==='terrainBand')nwFail('terrain cannot carry spatial relationships');
  if(['assetDefinition','imageResource'].includes(entities.get(r.sourceId).kind)||['assetDefinition','imageResource'].includes(entities.get(r.targetId).kind))nwFail('non-spatial definitions cannot carry spatial relationships');
 }
 for(const e of entities.values()){
  m.spend();
  if(Object.hasOwn(e.payload,'imageResourceId')&&entities.get(e.payload.imageResourceId)?.kind!=='imageResource')nwFail('missing or wrong-kind image resource');
  if(e.kind==='building'&&Object.hasOwn(e.payload,'assetDefinitionId')){
   const d=entities.get(e.payload.assetDefinitionId);if(d?.kind!=='assetDefinition')nwFail('missing or wrong-kind asset definition');
   const scale=e.payload.assetScale??1,functional=d.payload.assetKind==='functional-building';
   let matches=e.geometry.polygons.length===d.geometry.polygons.length;
   const ringMatches=(actual,template)=>{m.spend();if(actual.length!==template.length)return false;for(let k=0;k<actual.length;k++){m.spend();if(actual[k].x!==((template[k].x*scale)||0)||actual[k].y!==((template[k].y*scale)||0))return false;}return true;};
   if(matches)for(let k=0;k<e.geometry.polygons.length;k++){m.spend();const actual=e.geometry.polygons[k],template=d.geometry.polygons[k];if(actual.holes.length!==template.holes.length||!ringMatches(actual.outer,template.outer)){matches=false;break;}for(let j=0;j<actual.holes.length;j++)if(!ringMatches(actual.holes[j],template.holes[j])){matches=false;break;}if(!matches)break;}
   let frontagePoint=null;if(e.payload.assetFrontage){m.spend();const f=e.payload.assetFrontage,ring=d.geometry.polygons[f.polygonIndex]?.outer,a=ring?.[f.edgeIndex],b=ring?.[(f.edgeIndex+1)%ring.length];if(!functional||!a||!b)nwFail('missing functional asset frontage wall');frontagePoint={x:(((a.x*scale)+(b.x*scale))/2)||0,y:(((a.y*scale)+(b.y*scale))/2)||0};}
   const expectedPorts=functional?d.payload.ports:[];if(e.payload.ports.length!==expectedPorts.length)matches=false;else for(let k=0;k<expectedPorts.length;k++){m.spend();const actual=e.payload.ports[k],template=expectedPorts[k];if(actual.key!==template.key||actual.role!==template.role||actual.point.x!==(frontagePoint?.x??((template.point.x*scale)||0))||actual.point.y!==(frontagePoint?.y??((template.point.y*scale)||0)))matches=false;}
   if(!matches||e.payload.height!==d.payload.height||e.payload.functionalClass!==(functional?'access-required':'decorative'))nwFail('attached stamp shape is immutable; detach before customization','UNSUPPORTED_CAPABILITY',{affectedRecordIds:[e.id,d.id]});
  }
  if(e.kind==='terrainBand'){
   const {parentId}=e.payload;
   if(parentId!==null&&(parentId===e.id||entities.get(parentId)?.kind!=='terrainBand'))nwFail('invalid terrain parent');
   if(e.geometry.polygons.length!==1||e.geometry.polygons[0].holes.length)nwFail('terrain requires one simple ring');
  }
  if(e.kind==='road'&&(entities.get(e.payload.startId)?.kind!=='junction'||entities.get(e.payload.endId)?.kind!=='junction'))nwFail('road endpoint kind or missing');
 }
 nwPolicies(w.policies,ids,m);
 return Object.freeze({stage:'structure',entityCount:entities.size,relationCount:w.relations.length,work:m.snapshot()});
}
// A fresh world has no accepted geometry or semantic facts. Entropy must be
// injected by the future trusted host, never chosen inside a solver.
export function nwEmptyProject(worldNamespace,allocationNamespace,name){
 nwNamespace(worldNamespace);nwNamespace(allocationNamespace);
 if(worldNamespace===allocationNamespace)nwFail('distinct world and allocator identity required');
 if(!nwValidWorldName(name))nwFail('world name');
 return {schemaVersion:12,world:{id:'w:'+worldNamespace,name,units:'m',coordinateSystem:'cartesian-xyz',allocation:{version:1,namespaces:[{namespace:allocationNamespace,highWater:0}]},entities:[],relations:[],policies:{profile:'adaptive-clearance',rules:[],locks:[]}}};
}

export function nwValidateStructure(...args){return nwOwnedStructureCapture(args[0],args[1],()=>accelerationClock("structure",args[1],()=>nwAccelerationOriginalnwValidateStructure(...args)));}

const nwOwnedStructureScopes=new WeakMap();
function nwOwnedScope(m){const s=nwOwnedStructureScopes.get(m);return s&&!s.closed?s:null;}
export function nwBeginOwnedStructure(m){if(!nwIsNativeWorkMeter(m)||nwOwnedScope(m))nwFail('invalid owned structure scope','INTERNAL_VERIFICATION_DEFECT');m.spend();const state={active:null,proofs:new WeakMap(),rosters:new WeakMap(),capture:true,closed:false};nwOwnedStructureScopes.set(m,state);return ()=>{state.closed=true;nwOwnedStructureScopes.delete(m);};}
function nwOwnedStructureFreeze(v,m){
 // Repeated visits already see a frozen object. Keep every charge and
 // descriptor check without retaining a second set of the entire traversal.
 if(nwOwnedScope(m)?.active){
  m.spend();
  if(!Object.isFrozen(v)){m.spend();Object.freeze(v);nwOwnedScope(m).active.freezes++;}
 }
 return v;
}
function nwOwnedStructureCapture(project,m,run){const scope=nwOwnedScope(m);if(!scope)return run();const prior=scope.proofs.get(project)??nwOwnedAliasProject(project,m,scope);if(prior){m.spend();return Object.freeze({...prior,work:m.snapshot()});}if(!scope.capture)return run();if(scope.active)nwFail('nested owned structural traversal','INTERNAL_VERIFICATION_DEFECT');scope.active={project,freezes:0};try{const result=run();scope.proofs.set(project,result);m.spend();scope.rosters.set(project.world.entities,project);return result;}finally{scope.active=null;}}
export function nwOwnedStructureSeal(project,m){const scope=nwOwnedScope(m);if(!scope?.proofs.has(project))return false;m.spend();scope.capture=false;return true;}
export function nwOwnedRetainAllocation(project,allocation,m){const scope=nwOwnedScope(m),proof=scope?.proofs.get(project);if(!proof)return null;nwAssertMonotoneAllocation(project.world.allocation,allocation,m);if(project.world.allocation===allocation)return project;
 // Repeat the complete allocator validator at this private boundary.
 // Every other child is exactly the freshly checked immutable snapshot.
 m.spend(2);if(!Object.isFrozen(allocation)||!Object.isFrozen(allocation.namespaces))return null;for(const row of allocation.namespaces){m.spend();if(!Object.isFrozen(row))return null;}
 const next=Object.freeze({...project,world:Object.freeze({...project.world,allocation})});scope.proofs.set(next,proof);m.spend();scope.rosters.set(next.world.entities,next);return next;}
export function nwOwnedStructureActive(m){return nwOwnedScope(m)!==null;}
export function nwOwnedStructureKnown(project,m){return nwOwnedScope(m)?.proofs.has(project)===true;}
// This constructor creates the real charged child; it cannot brand a caller's
// spend/snapshot implementation. It preserves the search cap and reserve.
export function nwOwnedStructureLease(root,limit){const scope=nwOwnedScope(root);if(!scope)return null;if(!nwIsNativeWorkMeter(root)||!Number.isSafeInteger(limit)||limit<0||limit>Math.min(1400000,Math.max(0,root.snapshot().remaining-600000)))nwFail('invalid owned search lease','INTERNAL_VERIFICATION_DEFECT');let spent=0;const child=Object.freeze({spend(n=1){if(!Number.isSafeInteger(n)||n<1)throw new NwDiagnosticError('INTERNAL_VERIFICATION_DEFECT','Native access treasury: invalid work charge',{},'access-treasury');if(n>limit-spent)throw new NwDiagnosticError('RESOURCE_EXHAUSTED','Native access treasury: search work exhausted',{work:{spent,budget:limit}},'access-treasury');root.spend(n);spent+=n;},snapshot(){return {spent,remaining:limit-spent};}});NW_NATIVE_WORK_METERS.add(child);nwOwnedStructureScopes.set(child,scope);return child;}

function nwOwnedAliasProject(project,m,scope){
 m.spend();if(scope.active||!project||typeof project!=='object')return null;
 const wd=Object.getOwnPropertyDescriptor(project,'world');if(!wd||!Object.hasOwn(wd,'value')||!wd.enumerable)return null;const w=wd.value;if(!w||typeof w!=='object')return null;
 const ed=Object.getOwnPropertyDescriptor(w,'entities');if(!ed||!Object.hasOwn(ed,'value')||!ed.enumerable)return null;const prior=scope.rosters.get(ed.value),proof=prior&&scope.proofs.get(prior);if(!proof)return null;
 nwRecord(project,['schemaVersion','world'],'project',m);nwRecord(w,['id','name','units','coordinateSystem','allocation','entities','relations','policies'],'world',m);
 m.spend(2);Object.freeze(w);Object.freeze(project);m.spend(10);const old=prior.world;
 if(project.world!==w||project.schemaVersion!==prior.schemaVersion||w.id!==old.id||w.name!==old.name||w.units!==old.units||w.coordinateSystem!==old.coordinateSystem||w.allocation!==old.allocation||w.entities!==old.entities||w.relations!==old.relations||w.policies!==old.policies)return null;
 scope.proofs.set(project,proof);scope.rosters.set(w.entities,project);return proof;
}
export function nwReflexRingScope(m){return nwOwnedScope(m)?.ringToken;}
export function nwReflexActive(m){return nwOwnedScope(m)?.reflex===true;}
export function nwBeginInfrastructureStructure(m,reflex=false){
 const close=nwBeginOwnedStructure(m),s=nwOwnedScope(m);s.infrastructure=true;s.reflex=reflex;if(reflex){s.ringToken=Object.freeze({});s.entityShapes=new WeakSet();s.pathPoints=new WeakSet();}s.geometryShapes=new WeakMap();s.payloadShapes=new WeakMap();s.relationShapes=new WeakSet();return close;
}
// Only the checked, frozen keys used by geometry predicates qualify.
// No identity from preparation, Review or an earlier replay is consulted.
export function nwReflexFactKey(m,key){
 const s=nwOwnedScope(m);
 if(!s?.reflex||s.active)return false;
 m.spend();
 return s.geometryShapes.has(key)||s.pathPoints.has(key)||s.payloadShapes.get(key)==='building';
}
// The qualified host supplies an accepted frozen base. Only its owned
// validation scope may use these calculations. Keep the three independent
// passes separate, even when they inspect the very same immutable object.
export function nwBeginLabelChecks(m,base,targetId){
 const s=nwOwnedScope(m);
 if(!s?.infrastructure||!nwIsNativeWorkMeter(m)||s.label||!Object.isFrozen(base)||
    !Object.isFrozen(base.world)||!Object.isFrozen(base.world.entities)||
    !Object.isFrozen(base.world.relations)||typeof targetId!=='string')return;
 s.label={base,targetId};
}
function nwLabelRole(s,project){
 if(!s?.label)return null;
 return project===s.label.base?'original':s.reflex?'reconstructed':'proposed';
}
// Sealing the independently rebuilt candidate closes structure capture.
// The original still runs its full canonical gate. Only while the writer
// is visiting its deeply frozen source can that pass consult its own
// separate spatial table. No proof is installed or transferred.
export function nwWithLabelOriginal(project,m,run){
 const s=nwOwnedScope(m);
 if(!s?.reflex||s.capture||s.label?.base!==project||s.label.original)return run();
 s.label.original=true;
 try{return run();}finally{s.label.original=false;}
}
export function nwLabelCheckScope(project,m){
 const s=nwOwnedScope(m);
 if(!s?.label||project.world.relations!==s.label.base.world.relations)return null;
 if(!s.proofs.has(project)&&!(s.label.original&&project===s.label.base))return null;
 return {role:nwLabelRole(s,project),targetId:s.label.targetId};
}
// Only detached record predicates have reusable costs. Capture no mutable
// inputs and no freeze work. A miss runs the original descriptor traversal.
// Roster, allocator, policy, duplicate and cross-record checks always run.
const nwLabelShapes={proposed:new WeakMap(),reconstructed:new WeakMap(),original:new WeakMap()};
function nwLabelShape(s,key,kind,m,validate){
 const table=nwLabelShapes[nwLabelRole(s,s.active.project)];
 const allocator=kind==='relation'?s.active.project.world.allocation:null;
 const found=table.get(key),start=m.snapshot();
 if(found&&found.kind===kind&&found.allocator===allocator&&found.cost<=start.remaining){
  m.spend(found.cost);
  return;
 }
 const before=s.active.freezes;
 validate();
 if(before===s.active.freezes&&Object.isFrozen(key)){
  table.set(key,{kind,allocator,cost:m.snapshot().spent-start.spent});
 }
}
function nwGeometry(g,kind,m){
 const s=nwOwnedScope(m);if(!s?.infrastructure)return nwOwnedOriginalGeometry(g,kind,m);
 m.spend();if(s.geometryShapes.get(g)===kind)return;
 if(s.label&&s.active)nwLabelShape(s,g,kind,m,()=>nwOwnedOriginalGeometry(g,kind,m));
 else nwOwnedOriginalGeometry(g,kind,m);
 if(s.active&&Object.isFrozen(g)){
  s.geometryShapes.set(g,kind);
  if(s.reflex&&kind==='accessPath'){m.spend();s.pathPoints.add(g.points);}
 }
}
function nwPayload(p,kind,allocation,m){
 const s=nwOwnedScope(m);if(!s?.infrastructure)return nwOwnedOriginalPayload(p,kind,allocation,m);
 m.spend();if(s.payloadShapes.get(p)===kind){if(kind==='terrainBand'&&p.parentId!==null)nwAddressIn(p.parentId,allocation);if(kind==='road'){nwAddressIn(p.startId,allocation);nwAddressIn(p.endId,allocation);}
  if((kind==='building'||kind==='assetDefinition')&&Object.hasOwn(p,'imageResourceId'))nwAddressIn(p.imageResourceId,allocation);
  if(kind==='building'&&Object.hasOwn(p,'assetDefinitionId'))nwAddressIn(p.assetDefinitionId,allocation);
  return;}
 nwOwnedOriginalPayload(p,kind,allocation,m);if(s.active&&Object.isFrozen(p))s.payloadShapes.set(p,kind);
}
function nwRelation(r,allocation,m){
 const s=nwOwnedScope(m);if(!s?.infrastructure)return nwOwnedOriginalRelation(r,allocation,m);
 m.spend();if(s.relationShapes.has(r)){nwAddressIn(r.id,allocation);nwAddressIn(r.sourceId,allocation);nwAddressIn(r.targetId,allocation);return;}
 if(s.label&&s.active){
  // The three addresses depend on this project's allocation. Recheck
  // them on a hit too, before the new roster admits this relation.
  nwLabelShape(s,r,'relation',m,()=>nwOwnedOriginalRelation(r,allocation,m));
  nwAddressIn(r.id,allocation);nwAddressIn(r.sourceId,allocation);nwAddressIn(r.targetId,allocation);
 }else nwOwnedOriginalRelation(r,allocation,m);
 if(s.active&&Object.isFrozen(r))s.relationShapes.add(r);
}

// RI-01 stores decoded portable pixels, never a browser URL or executable file.
// Chunks fit the unchanged archive token bound. These are new, narrower image
// allowances; none of the existing world/archive/history/work limits change.
export const NW_IMAGE_LIMITS=Object.freeze({inputBytes:2097152,dimension:2048,pixels:1048576,worldPixels:4194304,chunk:4092});
export function nwValidateImagery(v,m=nwCreateStructureMeter()){
 nwRecord(v,['format','width','height','rgba'],'building imagery',m);nwChoice(v.format,['rgba8'],'pixel format');
 for(const n of [v.width,v.height])if(!Number.isSafeInteger(n)||n<1||n>NW_IMAGE_LIMITS.dimension)nwFail('image dimensions exceed supported bounds','RESOURCE_EXHAUSTED');
 const bytes=v.width*v.height*4;if(bytes/4>NW_IMAGE_LIMITS.pixels)nwFail('image exceeds one megapixel','RESOURCE_EXHAUSTED');
 const length=4*Math.ceil(bytes/3),count=Math.ceil(length/NW_IMAGE_LIMITS.chunk),alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
 nwArray(v.rgba,count,'pixel chunks',m,count);
 for(let k=0;k<count;k++){const s=v.rgba[k],n=Math.min(NW_IMAGE_LIMITS.chunk,length-k*NW_IMAGE_LIMITS.chunk);if(typeof s!=='string'||s.length!==n)nwFail('pixel byte length');m.spend(1+Math.ceil(n/64));if(!/^[A-Za-z0-9+/]*={0,2}$/.test(s)||k<count-1&&s.includes('='))nwFail('pixel encoding');if(k===count-1){const pad=(3-bytes%3)%3;if((s.match(/=+$/)?.[0].length??0)!==pad||pad===2&&(alphabet.indexOf(s.at(-3))&15)!==0||pad===1&&(alphabet.indexOf(s.at(-2))&3)!==0)nwFail('noncanonical pixel encoding');}}
 return v;
}

// Local affine artwork frame: centre and full right/up axes. An affine frame
// preserves exact artwork under nonuniform world-axis scaling, including shear.
export function nwValidateImagePlacement(p,m=nwCreateStructureMeter()){
 nwRecord(p,['x','y','ux','uy','vx','vy','opacity','clip',...(Object.hasOwn(p??{},'warp')?['warp']:[])],'image placement',m);
 if(Object.hasOwn(p,'warp')){nwRecord(p.warp,['polygons'],'image deformation',m);nwImageWarpRings(p.warp.polygons,m);}
 for(const k of ['x','y','ux','uy','vx','vy'])nwNumber(p[k],-NW_LIMITS.coordinate,NW_LIMITS.coordinate,k);
 const determinant=p.ux*p.vy-p.uy*p.vx;
 if(!Number.isFinite(determinant)||determinant===0)nwFail('image axes must form a nondegenerate frame');
 nwNumber(p.opacity,0,1,'opacity');if(typeof p.clip!=='boolean')nwFail('image clipping must be boolean');return p;
}
// Source coordinates in the artwork's affine frame. Target coordinates remain
// the actual footprint; pixel ownership and physical laws are unchanged.
function nwImageWarpRings(polygons,m){
 for(const poly of nwArray(polygons,NW_LIMITS.polygons,'image deformation parts',m,1)){
  nwRecord(poly,['outer','holes'],'image deformation polygon',m);
  for(const ring of [poly.outer,...nwArray(poly.holes,NW_LIMITS.rings-1,'image deformation holes',m)]){
   for(const p of nwArray(ring,NW_LIMITS.vertices,'image deformation ring',m,3)){
    nwRecord(p,['x','y'],'image source coordinate',m);nwNumber(p.x,-NW_LIMITS.coordinate,NW_LIMITS.coordinate,'image source U');nwNumber(p.y,-NW_LIMITS.coordinate,NW_LIMITS.coordinate,'image source V');
   }
  }
 }
}
// Inverse pair in the same signed U,V basis. Canvas Y is handled by the caller.
export function nwProjectImageFrame(p,v){
 return {x:p.x+p.ux*v.x+p.vx*v.y,y:p.y+p.uy*v.x+p.vy*v.y};
}
export function nwImageFramePoint(p,v){
 const x=v.x-p.x,y=v.y-p.y,d=p.ux*p.vy-p.uy*p.vx;
 return {x:(x*p.vy-y*p.vx)/d||0,y:(y*p.ux-x*p.uy)/d||0};
}
// Bounded moving-least-squares affine field over an image-space triangle mesh.
// Footprint vertices are inserted into the grid so the dragged controls land
// exactly on their new positions. The source PNG and shared pixels never change.
export function nwProjectImageWarpMesh(p,polygons,m=nwCreateStructureMeter()){
 if(!p.warp)return null;
 const controls=[];
 for(let i=0;i<polygons.length;i++){
  const from=[p.warp.polygons[i].outer,...p.warp.polygons[i].holes],to=[polygons[i].outer,...polygons[i].holes];
  for(let j=0;j<from.length;j++)for(let k=0;k<from[j].length;k++){m.spend();controls.push({p:from[j][k],q:nwImageFramePoint(p,to[j][k])});}
 }
 const points=[],triangles=[],cells=8;
 for(let y=0;y<=cells;y++)for(let x=0;x<=cells;x++)points.push({x:x/cells-.5,y:y/cells-.5});
 for(let y=0;y<cells;y++)for(let x=0;x<cells;x++){const a=y*(cells+1)+x,b=a+1,c=a+cells+1,d=c+1;triangles.push([a,b,d],[a,d,c]);}
 const cross=(a,b,c)=>(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);
 for(const control of controls){
  const v=control.p;if(v.x<-.5||v.x>.5||v.y<-.5||v.y>.5)continue;
  let found=false;for(const point of points){m.spend();if(point.x===v.x&&point.y===v.y){found=true;break;}}if(found)continue;
  const index=points.length,split=[];let touched=false;
  for(const t of triangles){
   m.spend();const a=points[t[0]],b=points[t[1]],c=points[t[2]],area=cross(a,b,c),u=cross(a,b,v),w=cross(b,c,v),z=cross(c,a,v),epsilon=1e-14;
   if(area>0&&u>=-epsilon&&w>=-epsilon&&z>=-epsilon){
    touched=true;for(const [i,j] of [[t[0],t[1]],[t[1],t[2]],[t[2],t[0]]])if(Math.abs(cross(points[i],points[j],v))>epsilon)split.push([i,j,index]);
   }else split.push(t);
  }
  if(touched){points.push({x:v.x,y:v.y});triangles.splice(0,triangles.length,...split);}
 }
 function mapped(v){
  let weight=0,px=0,py=0,qx=0,qy=0;const ws=[];
  for(const control of controls){
   m.spend();const dx=v.x-control.p.x,dy=v.y-control.p.y,d=dx*dx+dy*dy;
   if(d<1e-24)return {...control.q};
   const w=1/(d*d);ws.push(w);weight+=w;px+=w*control.p.x;py+=w*control.p.y;qx+=w*control.q.x;qy+=w*control.q.y;
  }
  px/=weight;py/=weight;qx/=weight;qy/=weight;
  let xx=0,xy=0,yy=0,ax=0,ay=0,bx=0,by=0;
  for(let i=0;i<controls.length;i++){
   m.spend();const c=controls[i],w=ws[i],x=c.p.x-px,y=c.p.y-py,u=c.q.x-qx,t=c.q.y-qy;
   xx+=w*x*x;xy+=w*x*y;yy+=w*y*y;ax+=w*u*x;ay+=w*u*y;bx+=w*t*x;by+=w*t*y;
  }
  const determinant=xx*yy-xy*xy,dx=v.x-px,dy=v.y-py;
  const result=determinant>1e-15*(xx+yy)*(xx+yy)?{x:qx+((ax*yy-ay*xy)*dx+(ay*xx-ax*xy)*dy)/determinant,y:qy+((bx*yy-by*xy)*dx+(by*xx-bx*xy)*dy)/determinant}:{x:v.x+qx-px,y:v.y+qy-py};
  if(!Number.isFinite(result.x)||!Number.isFinite(result.y))throw new NwDiagnosticError('GEOMETRIC_CONFLICT','Artwork deformation is not finite');
  return result;
 }
 const targets=points.map(mapped);
 if(points.every((v,i)=>Math.abs(v.x-targets[i].x)<1e-14&&Math.abs(v.y-targets[i].y)<1e-14))return null;
 return {points,targets,triangles};
}
export function nwCheckImageWarpTopology(p,polygons,m){
 if(!p?.warp)return;
 const source=p.warp.polygons;
 if(source.length!==polygons.length)nwFail('image deformation part count');
 for(let i=0;i<source.length;i++){
  m.spend();const a=source[i],b=polygons[i];
  if(a.holes.length!==b.holes.length)nwFail('image deformation hole count');
  const ar=[a.outer,...a.holes],br=[b.outer,...b.holes];
  for(let j=0;j<ar.length;j++){m.spend();if(ar[j].length!==br[j].length)nwFail('image deformation vertex count');}
 }
}
export function nwDeformImageBoundary(entity,geometry,entities,m){
 if(entity.kind!=='building'||!entity.payload.imagery&&!entity.payload.imageResourceId||entity.geometry.polygons===geometry.polygons)return {...entity,geometry};
 const image=nwResolveImagery(entity,entities,m),p=nwImagePlacement(entity,m,image),old=entity.geometry.polygons;
 const source=p.warp?.polygons??old.map(poly=>({outer:poly.outer.map(v=>nwImageFramePoint(p,v)),holes:poly.holes.map(ring=>ring.map(v=>nwImageFramePoint(p,v)))}));
 function ring(before,after,uv){
  m.spend(1+before.length+after.length);
  if(before.length===after.length)return uv.map(v=>({...v}));
  return after.map(v=>{
   for(let i=0;i<before.length;i++){m.spend();if(before[i].x===v.x&&before[i].y===v.y)return {...uv[i]};}
   for(let i=0;i<before.length;i++){
    m.spend();const j=(i+1)%before.length,a=before[i],b=before[j],dx=b.x-a.x,dy=b.y-a.y,l=dx*dx+dy*dy,t=((v.x-a.x)*dx+(v.y-a.y)*dy)/l;
    if(t>=0&&t<=1&&Math.abs((v.x-a.x)*dy-(v.y-a.y)*dx)<=1e-8*Math.max(1,l))return {x:uv[i].x+(uv[j].x-uv[i].x)*t||0,y:uv[i].y+(uv[j].y-uv[i].y)*t||0};
   }
   nwFail('new image boundary vertex has no original edge');
  });
 }
 const polygons=geometry.polygons.map((poly,i)=>({outer:ring(old[i].outer,poly.outer,source[i].outer),holes:poly.holes.map((r,j)=>ring(old[i].holes[j],r,source[i].holes[j]))}));
 const placement={...p,warp:{polygons}};nwValidateImagePlacement(placement,m);nwCheckImageWarpTopology(placement,geometry.polygons,m);
 return {...entity,geometry,payload:{...entity.payload,imagePlacement:placement}};
}
export function nwImagePlacement(e,m=nwCreateStructureMeter(),image=e.payload.imagery){
 if(e.payload.imagePlacement)return e.payload.imagePlacement;
 let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity;
 for(const polygon of e.geometry.polygons)for(const v of polygon.outer){m.spend();minX=Math.min(minX,v.x);minY=Math.min(minY,v.y);maxX=Math.max(maxX,v.x);maxY=Math.max(maxY,v.y);}
 const aspect=image.width/image.height,width=Math.max(maxX-minX,(maxY-minY)*aspect);
 return {x:(minX+maxX)/2,y:(minY+maxY)/2,ux:width,uy:0,vx:0,vy:width/aspect,opacity:1,clip:false};
}

// Resource identity is structural, immutable and part of the ordinary entity
// allocation/cap. No external side store and no caller-owned cache or URL.
export function nwResolveImagery(e,entities,m=null){
 if(e.payload.imagery)return e.payload.imagery;
 if(!e.payload.imageResourceId)return null;
 let resource;if(entities instanceof Map)resource=entities.get(e.payload.imageResourceId);else for(const row of entities){m?.spend();if(row.id===e.payload.imageResourceId){resource=row;break;}}
 return resource?.kind==='imageResource'?resource.payload.imagery:null;
}
