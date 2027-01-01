// node --expose-internals tests/batch03/groves.cjs HTML SHA256
// The seed-42 cases run offline in CI. MAPPO_AURELIS adds the original private map.
'use strict';
const assert=require('node:assert/strict');
const {test}=require('node:test');
const {opened,sha}=require('../rco01/common.cjs');
const {select}=require('../rco06/rv4-select.cjs');
const [file,pin]=process.argv.slice(2);
assert(file&&pin&&process.argv.length===4);
const input=opened(file);
assert.equal(input.sha256,pin,'Unverified editor');
const {prefix,suffix}=select(input).cuts;
const {nwCreateEditorHost,nwCreateScatterSource,nwEvaluateScatter,nwPhysicalEditMeter,nwEmptyCanvas,styledDecoration,
 nwAppearanceDocumentCapabilities,nwEncodeNativeDocument}=new Function(prefix+
 'return {nwCreateEditorHost,nwCreateScatterSource,nwEvaluateScatter,nwPhysicalEditMeter,nwEmptyCanvas,styledDecoration,nwAppearanceDocumentCapabilities,nwEncodeNativeDocument};'+suffix)();
const now=()=> '2026-12-25T00:00:00.000Z';
function city(){
 let n=0;
 const h=nwCreateEditorHost({now,entropy:()=>String(++n).padStart(32,'0')});
 h.generate({preset:'small',name:'UItest',seed:42});
 return h;
}
const parse=bytes=>JSON.parse(Buffer.from(bytes));
function seed(stamps=false){
 const doc=parse(city().save()),s=nwCreateScatterSource('grove-1','Grove 1');
 s.variants[1].appearance.key='rock';
 s.operations.push({key:'op-1',mode:'paint',shape:{kind:'stroke',points:[{x:-32,y:45}],radius:35}});
 if(stamps){
  const w=doc.project.world,ns=w.allocation.namespaces[0],id='e:'+ns.namespace+':'+(++ns.highWater);
  const outer=[{x:-.5,y:-.5},{x:.5,y:-.5},{x:.5,y:.5},{x:-.5,y:.5}];
  w.entities.push({id,kind:'assetDefinition',origin:'authored',payload:{assetKind:'decorative-building',name:'Marker',height:1},
   geometry:{kind:'localArea',transform:{x:0,y:0,z:0,rotation:0},polygons:[{outer,holes:[]}]}});
  s.variants.push({...s.variants[1],key:'marker',appearance:{kind:'stamp',definitionId:id}});
 }
 doc.scatter={format:'mappo-scatter-state',formatVersion:1,requiredDomains:['mappo.canvas-scatter/1'],sources:[s]};
 return doc;
}
function encode(doc){
 const m=nwPhysicalEditMeter(12000000);
 return nwEncodeNativeDocument(nwAppearanceDocumentCapabilities(doc,m),m);
}
const plant=r=>r.appearance.kind==='builtin'&&['oak','pine','shrub'].includes(r.appearance.key);
const point=r=>r.x+','+r.y;
function layout(doc){
 const cells=new Map();
 const {instances:rows}=nwEvaluateScatter(doc.scatter,doc.project,undefined,doc.palette,cells);
 const props=rows.filter(r=>!plant(r)),rocks=props.filter(r=>r.appearance.key==='rock');
 const plants=new Set([...rows.filter(plant),...(doc.canvas?.decorations||[]).filter(t=>['oak','spruce','shrub','apple','pear','birch','cherry','cypress'].includes(t.kind))].map(point));
 const overlaps=props.filter(r=>plants.has(point(r))).map(r=>r.id);
 return {cells,props,rocks,plants,overlaps,rows};
}
const count=doc=>doc.scatter.sources.reduce((n,s)=>n+s.suppressed.length,0);
const cellCount=layout=>[...layout.cells.values()].reduce((n,s)=>n+s.size,0);
const rockSites=layout=>new Set(layout.rocks.map(point));
function detached(bytes,owner=city()){
 const before=owner.view(),history=owner.history(),save=owner.save(),digest=sha(bytes);
 try{
  const prepare=owner.prepareGroveCopy(bytes);
  assert.equal(typeof prepare,'function');
  return prepare();
 }finally{
  assert.equal(sha(bytes),digest);
  assert.equal(owner.view(),before);
  assert.deepEqual(owner.history(),history);
  assert.deepEqual(owner.save(),save);
 }
}
// Hold time fixed so that an exact second save checks every accepted field.
function twice(bytes){
 const h=nwCreateEditorHost({now:()=>parse(bytes).savedAt});
 h.open(bytes);
 const first=h.save();
 assert(h.prepareGroveCopy(first)==null,'Do not convert or offer a second layout for a consumed grove');
 h.open(first);
 assert.deepEqual(h.save(),first);
 return parse(first);
}
function unchangedProps(before,after){
 const src=layout(before),next=layout(after);
 assert.deepEqual(next.rows,src.props,'Full prop records including IDs, variants, scale, rotation and sites');
 assert.deepEqual(next.overlaps,src.overlaps);
 assert.deepEqual(after.project,before.project);
 assert.deepEqual(after.palette,before.palette);
 const original=before.canvas?.decorations??[];
 assert.deepEqual(after.canvas.decorations.slice(0,original.length),original);
 for(const s of before.scatter.sources){
  const cells=src.cells.get(s.key);
  if(!cells)continue;
  const kept=after.scatter.sources.find(v=>v.key===s.key);
  assert.deepEqual({...kept,suppressed:s.suppressed},s);
  assert.deepEqual(new Set(kept.suppressed),new Set([...s.suppressed,...cells]));
 }
}
test('UI-01 original layout retains all rock and stamp identities through a second open',()=>{
 for(const stamps of [false,true]){
  const bytes=encode(seed(stamps)),doc=parse(bytes),original=layout(doc);
  assert.equal(original.rocks.length,stamps?6:11);
  assert.equal(original.props.length,stamps?13:11);
  assert.equal(original.plants.size,stamps?22:23);
  assert.deepEqual(original.overlaps,[]);
  const prior=layout(twice(bytes));
  assert.equal(prior.rocks.length,stamps?9:13);
  assert.equal(prior.overlaps.length,stamps?12:7);
  const copy=twice(detached(bytes));
  unchangedProps(doc,copy);
  assert.deepEqual(layout(copy).plants,original.plants);
  assert.equal(count(copy),stamps?23:24); // Includes the obstructed plant cell.
 }
});
test('UI-01 deliberate overlap, hidden rock, authored plant and later clearing survive',()=>{
 const doc=seed(),src=layout(doc),[rock,under]=src.rocks;
 const hidden=src.rows.find(plant);
 doc.scatter.sources[0].suppressed=[rock.id,hidden.id];
 const authored=styledDecoration('spruce',under.x,under.y,43,0);
 doc.canvas={...nwEmptyCanvas(),decorations:[authored]};
 const bytes=encode(doc),copy=twice(detached(bytes));
 unchangedProps(parse(bytes),copy);
 const visible=layout(copy);
 assert.deepEqual(visible.overlaps,[under.id]);
 assert(!visible.plants.has(point(hidden)));
 assert(!visible.props.some(r=>r.id===rock.id));
 assert.deepEqual(copy.canvas.decorations[0],authored);
 const cleared=copy.canvas.decorations.pop();
 const saved=encode(copy);
 assert(city().prepareGroveCopy(saved)==null);
 const reopened=twice(saved);
 assert(!layout(reopened).plants.has(point(cleared)));
 assert.deepEqual(reopened.canvas.decorations,copy.canvas.decorations);
 assert.deepEqual(reopened.scatter,copy.scatter);
});
function limits(doc,needed){
 const owner=city(),text=JSON.stringify(seed().scatter);
 const review=owner.previewScatter({text,expectedRevision:owner.view().revision});
 owner.applyScatter(review,[]);
 owner.undo();
 assert.equal(owner.history().redo,1);
 for(const extra of [0,1]){
  const d=structuredClone(doc),s=d.scatter.sources[0];
  s.suppressed=Array.from({length:4096-needed+extra},(_,i)=>s.key+':'+s.seed+':'+i+':1000');
  const bytes=encode(d);
  if(extra){
   assert.throws(()=>detached(bytes,owner),e=>e.diagnostic?.code==='RESOURCE_EXHAUSTED'&&/suppressed/.test(e.message));
  }else{
   const copy=parse(detached(bytes,owner));
   assert.equal(count(copy),4096);
   unchangedProps(parse(bytes),copy);
  }
 }
 assert.throws(()=>detached(Buffer.from('{'),owner),e=>e.diagnostic?.code==='INVALID_INPUT');
 owner.redo();
 assert.equal(owner.history().undo,1);
}
test('UI-01 exact suppression capacity succeeds and overflow leaves Redo intact',()=>limits(seed(),24));
if(process.env.MAPPO_AURELIS)test('UI-01 original Aurelis compared with previous layout and preserved copy',()=>{
 const source=opened(process.env.MAPPO_AURELIS);
 assert.equal(source.sha256,'06c2a80bccc80a5d4a625f6b16f37fbc8deffb0f4e9ac665154782f1579714c9');
 const doc=parse(source.bytes),original=layout(doc);
 assert.equal(rockSites(original).size,206);
 assert.equal(original.props.length,219);
 assert.equal(cellCount(original),358);
 assert.deepEqual(original.overlaps,[]);
 assert.equal(sha(JSON.stringify(original.props)),'fa3dde6bd5c7c77cfd9f4c8d1270561019bd9b096a5c40645dfb1cdf9c8d27ea');
 const prior=twice(source.bytes),old=layout(prior);
 assert.equal(rockSites(old).size,180);
 assert.equal(rockSites(original).difference(rockSites(old)).size,103);
 assert.equal(rockSites(old).difference(rockSites(original)).size,77);
 assert.equal(old.overlaps.length,61);
 assert.equal(sha(JSON.stringify(old.props)),'a15e83dc2825eae86d58e0302a230a09971a8a2be1953df0505cb878fa30684e');
 assert.equal(prior.canvas.decorations.length,3649);
 const copy=twice(detached(source.bytes));
 unchangedProps(doc,copy);
 assert.equal(copy.canvas.decorations.length,3619);
 assert.equal(count(copy),358);
 limits(doc,358);
 assert.equal(opened(source.path).sha256,source.sha256);
});
