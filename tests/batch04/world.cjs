// node --expose-internals tests/batch04/world.cjs HTML SHA256 water|sequence|plateaus
'use strict';
const assert=require('node:assert/strict');
const {opened,sha}=require('../rco01/common.cjs');
const {select}=require('../rco06/rv4-select.cjs');
const [file,pin,mode]=process.argv.slice(2),input=opened(file);
assert.equal(input.sha256,pin);
const {prefix,suffix}=select(input).cuts;
const api=new Function(prefix+'return {nwAdmitTown,nwEmptyCanvas,nwPlantTrees,nwEnableStudioReuse,nwRoadDefaults,nwForestPreview,nwForestDefaults,nwTunedWorld,nwMountainWorld,nwTownDocument,nwFinishStudioSteps,nwLocalStudioSteps,nwGeometryPointLocation,nwCreateStructureMeter,nwEarthPreset,nwCommitForests,decoratedWorld,nwCreateEditorHost,nwDrawStudioScene,decorationPreview,nwAppearanceDocumentCapabilities,nwEncodeNativeDocument};'+suffix)();
const defaults=()=>({...api.nwEarthPreset(),formatVersion:28,water:{mode:'mixed',count:0,width:12,seed:42,locked:false,lakes:0,coasts:0,density:'moderate',shore:'natural'},baseVersion:17,regionPlan:{architecture:{family:'auto',complexity:75,variety:85,layout:'auto',trade:'auto',share:35,stage:3,profile:'auto',material:'auto',labels:true,charter:null,pack:null},buildingSeed:42,density:{0:100},parcelSeed:42,streetSeed:42,count:0,seed:42,locked:false,pin:null,town:'auto'},stage:25,wildBase:27,wild:{seed:42,cover:75,farms:48}});
const local=(source,kind,entity,options)=>api.nwFinishStudioSteps(api.nwLocalStudioSteps({source,kind,entity,...options})).city;
const lake=(s,id,size)=>local(s,'lake-outline',id,{settings:{size,roughness:50}});
const river=(s,id)=>local(s,'river',id,{settings:{width:99,meander:50,banks:0}});
const lakes=s=>s.plan.areas.filter(a=>a.waterKind==='lake');
const count=s=>s.wilderness?.instances.length??0;
const serial=id=>Number(id.split(':').at(-1));
const plants=canvas=>(canvas?.decorations??[]).filter(d=>['spruce','oak','shrub','birch'].includes(d.kind));
const poses=canvas=>plants(canvas).map(d=>[d.kind,d.x,d.y,d.turn,d.scale,d.size]).sort();
const log=x=>console.log(JSON.stringify(x));
function checkSources(scene){
 const d=api.nwTownDocument(scene);
 assert.deepEqual((d.scatter?.sources??[]).map(s=>s.key).sort(),(scene.wilderness?.sources??[]).map(s=>s.key).sort());
 for(const k of scene.wilderness?.forestLayers.keys()??[])assert(d.scatter?.sources.some(s=>s.key===k));
}
function handoff(scene,draw=false){
 checkSources(scene);
 const immutable=sha(scene.bytes);
 const ready=api.nwCommitForests(scene);
 const bytes=api.decoratedWorld(ready.bytes,70),doc=JSON.parse(Buffer.from(bytes));
 const h=api.nwCreateEditorHost();h.open(bytes);
 assert.deepEqual(poses(h.view().document.canvas),poses(doc.canvas));
 h.open(h.save());assert.deepEqual(poses(h.view().document.canvas),poses(doc.canvas));
 if(draw){
  const {createCanvas,Path2D,DOMMatrix,ImageData,Canvas}=require('@napi-rs/canvas');
  Object.assign(globalThis,{Path2D,DOMMatrix,ImageData,OffscreenCanvas:Canvas,document:{createElement:()=>createCanvas(1,1)}});
  const c=createCanvas(740,580);c.ownerDocument=document;
  api.nwDrawStudioScene(scene,c.getContext('2d'),{x:0,y:0,zoom:.55},740,580,'relief',70);
  const preview=api.decorationPreview.get(scene).appearance;
  assert.equal(sha(JSON.stringify(poses(preview))),sha(JSON.stringify(poses(doc.canvas))),'Actual preview and editor plants');
 }
 assert.equal(sha(scene.bytes),immutable);
 return doc;
}
if(mode==='plateaus'){
 const p=require('./plateaus.json'),s=api.nwTunedWorld(p,{}),a=lakes(s)[0],id=a.id;
 const d=handoff(s,true);
 const reset=JSON.parse(Buffer.from(api.nwMountainWorld(p).bytes));
 assert.deepEqual(poses(reset.canvas),poses(d.canvas));
 assert.equal(d.canvas.groundCoverage,reset.canvas.groundCoverage);
 assert.equal(d.canvas.decorationDensity,reset.canvas.decorationDensity);
 log({original:plants(d.canvas).length,reset:plants(reset.canvas).length});
 const shrunk=lake(s,id,90);
 log({shrink:plants(handoff(shrunk,true).canvas).length});
 const polygons=structuredClone(a.polygons);
 polygons[0].outer[15]={x:254.741,y:30.168};
 const expanded=local(s,'lake-outline',id,{polygons});
 const water=lakes(expanded)[0].polygons;
 const inside=t=>api.nwGeometryPointLocation(t,water,api.nwCreateStructureMeter())==='inside';
 const wet=plants(d.canvas).filter(inside);
 assert(wet.some(t=>t.x===248.347&&t.y===40.825));
 const result=handoff(expanded,true);
 assert.deepEqual(plants(result.canvas).filter(inside),[]);
 // Place an independent oak just outside the moved edge. Its crown
 // straddles the shoreline but its center remains dry on both outlines.
 const [a0,a1]=water[0].outer.slice(14,16);
 const mid={x:(a0.x+a1.x)/2,y:(a0.y+a1.y)/2};
 const length=Math.hypot(a1.x-a0.x,a1.y-a0.y);
 const [dry,submerged]=[-.25,.25].map(step=>({
  x:mid.x+step*(a1.y-a0.y)/length,y:mid.y-step*(a1.x-a0.x)/length
 })).sort((u,v)=>Number(inside(u))-Number(inside(v)));
 assert(!inside(dry)&&inside(submerged));
 assert.equal(api.nwGeometryPointLocation(dry,a.polygons,api.nwCreateStructureMeter()),'outside');
 const authored={...plants(d.canvas).find(t=>t.kind==='oak'),...dry};
 const doc=api.nwTownDocument(s);
 doc.canvas={...(doc.canvas??api.nwEmptyCanvas()),decorations:[...(doc.canvas?.decorations??[]),authored]};
 const neighbor=api.nwAdmitTown(s,p,doc);
 const edged=local(neighbor,'lake-outline',id,{polygons});
 const retained=plants(handoff(edged,true).canvas).filter(t=>t.x===dry.x&&t.y===dry.y);
 assert.deepEqual(retained,[authored]);
 log({neighborOak:dry,canopyOverlap:true});
 const saved=sha(s.bytes);
 assert.throws(()=>lake(s,id,150),/beyond the map/);
 assert.equal(sha(s.bytes),saved);
 log({previouslySubmerged:wet.map(t=>[t.x,t.y]),wetNow:0,conflictRefused:true});
}else if(mode==='water'){
 const s=api.nwTunedWorld(defaults(),{}),before=sha(s.bytes);
 assert.equal(lakes(s).length,5);assert.equal(s.channels.size,2);
 for(const l of lakes(s)){
  const changed=lake(s,l.id,90);checkSources(changed);
  log({lake:serial(l.id),instances:count(changed)});
 }
 for(const id of s.channels.keys()){
  const changed=river(s,id);checkSources(changed);
  log({river:serial(id),instances:count(changed)});
 }
 assert.equal(sha(s.bytes),before);
 for(const cover of [75,0,1]){
  const p=defaults();p.wild.cover=cover;
  const city=cover===75?s:api.nwTunedWorld(p,{});
  const next=lake(city,lakes(city)[0].id,85);checkSources(next);
  log({cover,sources:next.wilderness?.sources.length??0,instances:count(next)});
 }
}else if(mode==='sequence'){
 const stop=api.nwEnableStudioReuse();
 const s=api.nwTunedWorld(defaults(),{}),before=sha(s.bytes);
 const k='w2nd',f=s.wilderness.sources.find(v=>v.key===k);
 const road=s.plan.roads.find(r=>!r.incline),town=s.plan.areas.find(a=>a.kind==='settlement'&&serial(a.id)===29);
 const sand=c=>local(c,'road',road.id,{settings:{...api.nwRoadDefaults(road),surface:'sand'}});
 const corner=c=>{const polygons=structuredClone(town.polygons);polygons[0].outer[0].x+=.5;return local(c,'town-outline',town.id,{polygons});};
 const vertex=c=>{
  const polygons=structuredClone(f.operations[0].shape.polygons);
  const ring=polygons[0].outer,i=ring.findIndex(p=>Math.abs(p.x-79.873)<.001&&Math.abs(p.y+379.937)<.001);
  assert(i>=0);ring[i]={x:161.849,y:-467.572};
  return local(c,'forest-outline',k,{polygons});
 };
 const number=c=>api.nwForestPreview(c).instances.filter(v=>v.sourceKey===k&&v.appearance.key!=='rock').length;
 const larger=vertex(s);
 assert.equal(number(s),122);assert.equal(number(larger),125);
 const expanded=handoff(larger,true);
 assert(plants(expanded.canvas).some(v=>v.x===84.218&&v.y===-374.717));
 log({grove:k,before:122,after:125});
 const density=c=>local(c,'forest',k,{seed:null,settings:{...api.nwForestDefaults(f),density:50}});
 for(const [label,edit] of [['sand',sand],['town',corner],['sequence',c=>corner(sand(river(lake(c,lakes(c)[0].id,90),[...c.channels.keys()][0])))]]){
  const changed=edit(s);checkSources(changed);
  const pre=sha(changed.bytes),adjusted=density(changed),moved=vertex(adjusted);
  assert.notEqual(number(adjusted),number(changed));
  const d=handoff(moved,true);assert.equal(sha(changed.bytes),pre);
  log({label,grove:number(moved),plants:plants(d.canvas).length});
 }
 assert.equal(sha(s.bytes),before);stop();
}else throw Error('Unknown scenario');
log({mode,pin,passed:true});
