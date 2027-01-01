// node --expose-internals tests/rdg06b/scatter.cjs HTML SHA256
// Exercise the shipped editor's admission, projection, history and save paths.
'use strict';
const assert=require('node:assert/strict');
const {test}=require('node:test');
const {opened,sha}=require('../rco01/common.cjs');
const {select}=require('../rco06/rv4-select.cjs');
const [file,pin]=process.argv.slice(2);
assert(file&&pin&&process.argv.length===4,'Expected HTML and its reviewed SHA-256');
const input=opened(file);
assert.equal(input.sha256,pin,'Unverified editor');
const {prefix,suffix}=select(input).cuts;
const editor=new Function(prefix+`return {
 nwCreateEditorHost,nwCreateStructureMeter,nwEmptyProject,nwAppearanceDocumentCapabilities,
 nwEncodeNativeDocument,nwEmptyCanvas,nwCreateScatterSource,nwEvaluateScatter,
 nwScatterPresetSummary,nwWorldCapacity,nwThemeDefaultSelection,nwThemeRows
};`+suffix)();

// The RCV-07 Western grove, assembled locally so a clean source export can
// reproduce the same obstacles and stamp without the historical test builder.
const now=()=> '2026-12-10T00:00:00.000Z';
const rect=(x,y,r,t)=>[{x,y},{x:r,y},{x:r,y:t},{x,y:t}];
const id=n=>'e:'+'b'.repeat(32)+':'+n;
function world(rows,parcel=false){
 const project=editor.nwEmptyProject('a'.repeat(32),'b'.repeat(32),'Royal Collection');
 const w=project.world;
 const add=(kind,geometry,payload={})=>w.entities.push({id:id(w.entities.length+1),kind,geometry,payload,origin:'authored'});
 const local=(x,rotation)=>({kind:'localArea',transform:{x,y:0,z:0,rotation},polygons:[
  {outer:rect(0,0,12,12),holes:[rect(3,3,9,9).reverse()]},
  {outer:[{x:16,y:0},{x:20,y:0},{x:18,y:5}],holes:[]}
 ]});
 const area=outer=>({kind:'area',z:0,polygons:[{outer,holes:[]}]});
 add('building',local(-40,Math.PI/7),{functionalClass:'decorative',height:8,ports:[]});
 for(const x of [-65,140])add('junction',{kind:'point',position:{x,y:-20,z:0}});
 add('road',{kind:'path',interior:[]},{startId:id(2),endId:id(3),width:6,class:'ordinary',rights:'public'});
 add('waterBody',area(rect(15,25,65,55)),{name:'Scatter exclusion lake',waterKind:'lake'});
 add('region',area(rect(100,45,125,80)),{role:'conceptual'});
 add('assetDefinition',local(0,0),{assetKind:'decorative-building',height:8,name:'Physical decorative witness'});
 if(parcel)add('parcel',area(rect(180,120,200,140)),{role:'independent'});
 w.allocation.namespaces[0].highWater=w.entities.length;
 w.policies.locks.push({aspect:'geometry',targetId:id(6)});
 const doc={format:'mappo-project',formatVersion:2,documentId:'d:'+'c'.repeat(32),appVersion:'0.4.0-dev',
  createdAt:'2026-12-08T00:00:00.000Z',savedAt:now(),project,
  workspace:{schemaVersion:2,view:{camera:{x:20,y:0,zoom:4},fitOnLoad:false}}};
 if(rows)doc.canvas={...editor.nwEmptyCanvas(),decorations:Array.from({length:rows},(_,i)=>({
  kind:'shrub',x:500+i%100*5,y:500+Math.floor(i/100)*5,points:[],size:1,turn:0,scale:1
 }))};
 return editor.nwEncodeNativeDocument(editor.nwAppearanceDocumentCapabilities(doc,editor.nwCreateStructureMeter()));
}
function open(bytes){
 const host=editor.nwCreateEditorHost({now});
 host.open(bytes);
 return host;
}
const base=world(0);
function grove(kind='plants'){
 const s=editor.nwCreateScatterSource('forest-west','Western grove');
 s.operations=[{key:'paint-1',mode:'paint',shape:{kind:'polygon',polygons:[
  {outer:rect(-70,-50,140,90),holes:[rect(75,15,95,35).reverse()]}
 ]}}];
 s.exclusions.custom=[{kind:'stroke',points:[{x:110,y:10}],radius:8}];
 const variant=(key,weight,min)=>({key,weight,appearance:{kind:'builtin',key},
  scale:{min,max:1},rotationDegrees:{min:0,max:360}});
 s.variants.push(variant('shrub',2,.5));
 const rock=variant('rock',1,.7);
 if(kind==='mixed')s.variants.push(rock);
 if(kind==='rock')s.variants=[rock];
 if(kind==='stamp')s.variants=[{...rock,appearance:{kind:'stamp',definitionId:id(7)}}];
 return {format:'mappo-scatter-state',formatVersion:1,requiredDomains:['mappo.canvas-scatter/1'],sources:[s]};
}
function instances(doc,state=doc.scatter){
 return state?editor.nwEvaluateScatter(state,doc.project,editor.nwCreateStructureMeter(),doc.palette??null).instances:[];
}
function review(h,state){
 return h.previewScatter({text:JSON.stringify(state),expectedRevision:h.view().revision});
}
function refuse(h,state,code,reason){
 const before=h.view(),history=h.history();
 assert.throws(()=>review(h,state),e=>e.diagnostic?.code===code&&(!reason||reason.test(e.message)));
 assert.equal(h.view(),before);
 assert.deepEqual(h.history(),history);
}
// Check whole retained history in a fresh host. No prior entries or shared
// snapshots can obscure this transaction's byte cost. Hold save time fixed.
function transaction(h,state,planted,live){
 const view=h.view(),before=h.save(),history=h.history();
 assert.equal(history.bytes,0);
 const r=review(h,state);
 assert.equal(h.view(),view);
 assert.deepEqual(h.history(),history);
 h.applyScatter(r,[]);
 const doc=h.view().document,after=h.save(),cost=h.history();
 assert.equal(cost.undo,1);
 assert.equal(cost.redo,0);
 assert.equal((doc.canvas?.decorations?.length??0)-(view.document.canvas?.decorations?.length??0),planted);
 assert.equal(instances(doc).length,live);
 assert.deepEqual(doc.project,view.document.project);
 const fields=['historyBytes','archiveDeltaBytes','planted','instances','capacity'];
 const reported=Object.fromEntries(fields.map(key=>[key,r.scatter[key]]));
 reported.records=r.scatter.jointSummary.combinedRecords;
 const actual={historyBytes:cost.bytes,archiveDeltaBytes:after.length-before.length,planted,instances:live,
  capacity:editor.nwWorldCapacity(doc.project.world).entities,records:editor.nwScatterPresetSummary(doc).combinedRecords};
 h.undo();assert.equal(sha(h.save()),sha(before),'Undo changed the original save');
 h.redo();assert.equal(sha(h.save()),sha(after),'Redo changed the applied save');
 assert.equal(sha(open(after).save()),sha(after),'Reopen changed the applied save');
 assert.deepEqual(reported,actual);
 assert(Object.isFrozen(r.grove),'Review needs an immutable display projection');
 assert.deepEqual(r.grove.canvas,doc.canvas);
 assert.deepEqual(r.grove.scatter,doc.scatter);
 return actual;
}
test('Review charges the full 206-plant edit, archive and joint records',()=>{
 const h=open(base);
 const actual=transaction(h,grove(),206,0);
 assert.equal(actual.records,214);
 assert.equal(h.view().document.scatter,undefined);
});
test('exact capacity is admitted after planting',()=>{
 const actual=transaction(open(world(9002)),grove(),206,0);
 assert.equal(actual.records,9216);
});
test('Review reports the surveyed world capacity including the lot and decorative wing',()=>{
 const actual=transaction(open(world(0,true)),grove(),206,0);
 assert.equal(actual.capacity,9218);
});
for(const [rows,limit,reason] of [[9003,'combined records',/combined appearance record allowance/],
 [9040,'decoration array',/Canvas appearance: array allowance/]]){
 test('Review refuses the '+limit+' overflow without publishing',()=>{
  refuse(open(world(rows)),grove(),'RESOURCE_EXHAUSTED',reason);
 });
}

for(const kind of ['plants','mixed']){
 test('repeating the same brush preserves the Redo branch for '+kind,()=>{
  const h=open(base),a=grove(kind);
  h.applyScatter(review(h,a),[]);
  const first=sha(h.save());
  // A different source avoids reseeding a live source with hidden cells.
  const b=grove();
  b.sources[0].key='forest-east';
  b.sources.unshift(...(h.view().document.scatter?.sources??[]));
  h.applyScatter(review(h,b),[]);
  const second=sha(h.save());
  assert.notEqual(first,second);
  h.undo();
  assert.equal(sha(h.save()),first);
  assert.equal(h.history().redo,1);
  refuse(h,a,'INVALID_INPUT');
  h.redo();assert.equal(sha(h.save()),second);
 });
}
test('mixed planting preserves every rock identity and transform and leaves cleared sites empty',()=>{
 const h=open(base),mixed=grove('mixed');
 const raw=instances(h.view().document,mixed);
 const rocks=raw.filter(i=>i.appearance.key==='rock');
 const plants=raw.filter(i=>i.appearance.key!=='rock');
 assert.equal(rocks.length,32);
 assert.equal(plants.length,180);
 transaction(h,mixed,plants.length,rocks.length);
 const doc=h.view().document;
 assert.deepEqual(instances(doc),rocks);
 const site=p=>p.x+','+p.y;
 const rows=doc.canvas.decorations;
 assert.deepEqual(rows.map(site).sort(),plants.map(site).sort());
 assert.equal(new Set([...rows,...rocks].map(site)).size,raw.length);
 const suppress=structuredClone(doc.scatter);
 const source=suppress.sources[0];
 assert.deepEqual(source.variants,mixed.sources[0].variants);
 assert.equal(source.seed,mixed.sources[0].seed);
 const hidden=new Set(source.suppressed);
 assert(plants.every(p=>hidden.has(p.id)),'consumed plant cells must remain hidden');
 assert(rocks.every(p=>!hidden.has(p.id)),'live rocks were hidden during planting');
 source.suppressed.push(rocks[0].id);
 h.applyScatter(review(h,suppress),[]);
 const checkHidden=host=>{
  const current=host.view().document;
  assert.deepEqual(instances(current),rocks.slice(1));
  assert.deepEqual(current.canvas.decorations,rows);
  assert.deepEqual(current.scatter,suppress);
 };
 checkHidden(open(h.save()));
 h.undo();assert.deepEqual(h.view().document,doc);
 h.redo();checkHidden(h);
 h.applyScatter(review(h,doc.scatter),[]);
 assert.deepEqual(h.view().document,doc);
 const canvas={...doc.canvas,decorations:rows.slice(1)};
 const edit=h.previewCanvasAppearance({expectedRevision:h.view().revision,text:JSON.stringify(canvas)});
 h.applyMove(edit,[]);
 const reopened=open(h.save()).view().document;
 assert.deepEqual(reopened.canvas.decorations,canvas.decorations);
 assert.deepEqual(reopened.scatter,doc.scatter);
 assert.deepEqual(instances(reopened),rocks);
});
test('moving a building exposes two potential plant cells without growing new trees',()=>{
 const h=open(base),state=grove('mixed');
 const original=instances(h.view().document,state);
 const known=new Set(original.map(i=>i.id));
 h.applyScatter(review(h,state),[]);
 const planted=h.view().document.canvas.decorations;
 const move=h.previewMove({targetId:id(1),dx:-80,dy:0});
 h.applyMove(move,move.effects.map(e=>e.id));
 const moved=h.view().document;
 const raw=instances(moved,state);
 const exposed=raw.filter(i=>!known.has(i.id));
 assert.deepEqual(exposed.map(i=>i.appearance.key).sort(),['pine','shrub']);
 const rocks=raw.filter(i=>i.appearance.key==='rock');
 assert.deepEqual(instances(moved),rocks);
 const reopened=open(h.save()).view().document;
 assert.deepEqual(reopened.canvas.decorations,planted);
 assert.deepEqual(instances(reopened),rocks);
});
test('mixed stamp, rock and vegetation keep each nonplant transform',()=>{
 const h=open(base),state=grove('mixed'),s=state.sources[0];
 s.variants.push({...s.variants.at(-1),key:'tower',weight:10,appearance:{kind:'stamp',definitionId:id(7)}});
 const raw=instances(h.view().document,state);
 const props=raw.filter(i=>i.appearance.kind==='stamp'||i.appearance.key==='rock');
 assert.equal(props.filter(i=>i.appearance.kind==='stamp').length,2);
 assert.equal(props.length,13);
 transaction(h,state,56,13);
 assert.deepEqual(instances(h.view().document),props);
});
test('a full suppression list cannot silently discard existing or planted cells',()=>{
 const h=open(base),state=grove('mixed'),s=state.sources[0];
 s.suppressed=Array.from({length:4096},(_,i)=>s.key+':'+s.seed+':'+i+':1000');
 assert.equal(instances(h.view().document,state).length,212);
 refuse(h,state,'RESOURCE_EXHAUSTED',/Scatter: array allowance/);
});
test('manual rock hiding blocks reseeding until restored, consumed plant cells alone do not',()=>{
 const h=open(base),mixed=grove('mixed');
 h.applyScatter(review(h,mixed),[]);
 const original=h.view().document;
 assert(original.scatter.sources[0].suppressed.length>0);
 const hidden=structuredClone(original.scatter);
 hidden.sources[0].suppressed.push(instances(original)[0].id);
 h.applyScatter(review(h,hidden),[]);
 const next=structuredClone(mixed);
 next.sources[0].seed++;
 refuse(h,next,'CONSENT_REQUIRED');
 h.applyScatter(review(h,original.scatter),[]);
 const live=instances(original,next).filter(i=>i.appearance.key==='rock');
 assert(live.length>0);
 h.applyScatter(review(h,next),[]);
 const changed=h.view().document;
 assert.deepEqual(instances(changed),live);
 const rows=original.canvas.decorations;
 assert.deepEqual(changed.canvas.decorations.slice(0,rows.length),rows);
 h.undo();assert.deepEqual(h.view().document,original);
 h.redo();assert.deepEqual(open(h.save()).view().document,changed);
});
for(const [kind,count] of [['rock',235],['stamp',4]]){
 test(kind+' Review reports live instances, joint records and bytes',()=>{
  transaction(open(base),grove(kind),0,count);
 });
 test(kind+' retains live identity, suppression, Undo and reopen',()=>{
  const h=open(base),state=grove(kind),raw=instances(h.view().document,state);
  assert.equal(raw.length,count);
  h.applyScatter(review(h,state),[]);
  assert.deepEqual(instances(h.view().document),raw);
  const suppress=structuredClone(h.view().document.scatter);
  suppress.sources[0].suppressed.push(raw[0].id);
  h.applyScatter(review(h,suppress),[]);
  assert.deepEqual(instances(open(h.save()).view().document),raw.slice(1));
  const reroll=structuredClone(state);
  reroll.sources[0].seed++;
  refuse(h,reroll,'CONSENT_REQUIRED');
  h.undo();assert.deepEqual(instances(h.view().document),raw);
  h.redo();assert.deepEqual(instances(h.view().document),raw.slice(1));
 });
}
test('a new unpainted vegetation source remains available to paint later',()=>{
 const h=open(base),empty=grove();
 empty.sources[0].operations=[];
 transaction(h,empty,0,0);
 assert.deepEqual(h.view().document.scatter,empty);
});
test('unpainted theme profiles survive admission, unrelated edits, paint, Undo and reopen',()=>{
 const h=open(base),s=editor.nwCreateScatterSource('woodland');
 const {seed,cellMetres,density,minSpacingMetres,variants}=s;
 const {custom,...exclusions}=s.exclusions;
 const metadata={author:'',description:'',license:''};
 const preset={format:'mappo-scatter-preset',formatVersion:1,requiredDomains:['mappo.scatter-preset/1'],
  name:'Woodland',metadata,stampSlots:[],settings:{algorithm:'grid-jitter-1',seed,cellMetres,density,minSpacingMetres,variants,exclusions}};
 const theme={format:'mappo-theme',formatVersion:2,requiredDomains:['mappo.theme/2'],name:'Woodland',metadata,
  materials:null,appearance:null,artwork:null,matching:null,scatter:{presets:[{key:'woodland',preset}]}};
 const selection=editor.nwThemeDefaultSelection(editor.nwThemeRows(theme,h.view().document));
 selection.scatter[0].mode='add-empty';
 const r=h.previewThemeImport({expectedRevision:h.view().revision,text:JSON.stringify(theme),selection});
 h.applyMove(r,[]);
 const profile=h.view().document.scatter.sources[0];
 assert.deepEqual(profile.operations,[]);
 const reopened=open(h.save());
 assert.deepEqual(reopened.view().document.scatter?.sources,[profile]);
 const other=structuredClone(reopened.view().document.scatter);
 other.sources.push(grove('rock').sources[0]);
 reopened.applyScatter(review(reopened,other),[]);
 assert.deepEqual(reopened.view().document.scatter.sources,other.sources);
 const paint=structuredClone(other);
 paint.sources[0].operations=[{key:'paint',mode:'paint',shape:{kind:'stroke',points:[{x:700,y:700}],radius:20}}];
 reopened.applyScatter(review(reopened,paint),[]);
 assert(reopened.view().document.canvas.decorations.length>0);
 assert.deepEqual(reopened.view().document.scatter.sources,other.sources.slice(1));
 reopened.undo();
 assert.deepEqual(reopened.view().document.scatter.sources,other.sources);
});

test('a stale mixed edit cannot publish, erase is confined to its live cells',()=>{
 const h=open(base),s=grove('mixed'),r=review(h,s),prior=h.view();
 assert(Object.isFrozen(r.grove)&&Object.isFrozen(r.grove.canvas.decorations));
 h.cancelMove();
 assert.throws(()=>h.applyScatter(r,[]),e=>e.diagnostic?.code==='STALE_REVIEW');
 assert.equal(h.view(),prior);
 assert.equal(h.history().undo,0);
 h.applyScatter(review(h,s),[]);
 const d=h.view().document,first=instances(d)[0],edit=structuredClone(d.scatter);
 edit.sources[0].operations.push({key:'clear',mode:'erase',shape:{
  kind:'stroke',points:[{x:first.x,y:first.y}],radius:first.radius+.05
 }});
 const expected=instances(d,edit);
 assert(!expected.some(i=>i.id===first.id));
 h.applyScatter(review(h,edit),[]);
 assert.deepEqual(instances(h.view().document),expected);
 assert.deepEqual(h.view().document.canvas,d.canvas);
 h.undo();assert.deepEqual(h.view().document,d);
});
test('a reviewed rock conversion atomically hides the rock and creates a physical stamp',()=>{
 const h=open(base);
 h.applyScatter(review(h,grove('mixed')),[]);
 const before=h.view(),count=before.document.project.world.entities.length;
 const convert=i=>h.previewScatterConversion({sourceKey:i.sourceKey,instanceId:i.id,
  definitionId:id(7),expectedRevision:before.revision});
 let chosen;
 for(const i of instances(before.document)){
  try{convert(i);h.cancelMove();chosen=i;break}
  catch(e){assert(['GEOMETRIC_CONFLICT','RELATIONSHIP_CONFLICT','AUTHORITY_DENIED'].includes(e.diagnostic?.code));}
 }
 assert(chosen);
 const denied=convert(chosen);
 assert(denied.effects.length);
 assert.throws(()=>h.applyMove(denied,[]));
 assert.equal(h.view(),before);
 const allowed=convert(chosen);
 h.applyMove(allowed,allowed.effects.map(e=>e.id));
 const check=doc=>{
  assert.equal(doc.project.world.entities.length,count+1);
  assert.deepEqual(doc.canvas,before.document.canvas);
  assert(doc.scatter.sources[0].suppressed.includes(chosen.id));
  assert(!instances(doc).some(i=>i.id===chosen.id));
 };
 check(h.view().document);
 h.undo();
 assert.equal(h.view().document.project.world.entities.length,count);
 assert.deepEqual(h.view().document.scatter,before.document.scatter);
 h.redo();check(open(h.save()).view().document);
});
