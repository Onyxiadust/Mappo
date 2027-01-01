// node --expose-internals tests/rdg08/mixed.cjs HTML SHA256
// Exercise mixed history through the same offline host and yard transactions
// as the editor. Fixed timestamps make every retained endpoint byte-testable.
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
const api=new Function(prefix+`return {
 nwCreateEditorHost,nwEmptyProject,nwEmptyCanvas,nwCreateStructureMeter,nwAppearanceDocumentCapabilities,
 nwEncodeNativeDocument,nwCreateScatterSource,nwScatterPresentation,observeAcceleration,
 freeYard,yardModel,yardTransaction,joinedRows,makeLine,styledDecoration
};`+suffix)();
const now=()=> '2026-12-25T00:00:00.000Z';
const ns='b'.repeat(32),building='e:'+ns+':1',parcel='e:'+ns+':2',free=api.freeYard;
const rect=(x,y,r,t)=>[{x,y},{x:r,y},{x:r,y:t},{x,y:t}];
const rail=(x,y,u,v)=>api.makeLine('rail',[{x,y},{x:u,y:v}],false,{x:0,y:0});
const bench=(x,y)=>api.styledDecoration('bench',x,y,0,0);
const source='v1:farm:1:rail';
function fixture(){
 const project=api.nwEmptyProject('a'.repeat(32),ns,'Mixed history • Café');
 project.world.entities.push(
  {id:building,kind:'building',origin:'authored',geometry:{kind:'localArea',transform:{x:-60,y:0,z:0,rotation:0},
   polygons:[{outer:rect(0,0,8,8),holes:[]}]},payload:{functionalClass:'decorative',height:8,ports:[]}},
  {id:parcel,kind:'parcel',origin:'authored',geometry:{kind:'area',z:0,
   polygons:[{outer:rect(100,100,120,120),holes:[]}]},payload:{role:'independent'}});
 project.world.allocation.namespaces[0].highWater=2;
 const canvas={...api.nwEmptyCanvas(),decorationDensity:0,
  objects:[{targetId:parcel,settings:{yard:[bench(1,2)]}}],
  decorations:Array.from({length:320},(_,i)=>({...bench(i%20*5,300+Math.floor(i/20)*5),independent:true})),
  decorationEdits:[{source,origin:'a'.repeat(32),replacement:rail(0,0,12,0)},
   {source:'v1:street:2:bench',origin:'b'.repeat(32)}]};
 assert(Buffer.byteLength(JSON.stringify(canvas))>16384);
 const doc={format:'mappo-project',formatVersion:1,documentId:'d:'+'c'.repeat(32),
  appVersion:'0.4.0-dev',createdAt:now(),savedAt:now(),project,canvas};
 return api.nwEncodeNativeDocument(api.nwAppearanceDocumentCapabilities(doc,api.nwCreateStructureMeter()));
}
const initial=fixture();
function open(bytes=initial){
 const h=api.nwCreateEditorHost({now});
 h.open(bytes);
 return h;
}
function frame(h){
 const {plan,document:{project,scatter,palette,canvas}}=h.view();
 const {instances}=api.nwScatterPresentation(scatter,project,palette,canvas.decorations);
 return api.yardModel(plan,project,scatter,instances,canvas);
}
function preview(h,state){
 return h.previewCanvasAppearance({text:JSON.stringify(state),expectedRevision:h.view().revision});
}
function apply(h,state,scope='decorations'){
 const before=h.view(),history=h.history(),r=preview(h,state);
 assert.equal(h.view(),before);
 assert.deepEqual(h.history(),history);
 assert.deepEqual(r.appearance.changedScopes,[scope]);
 h.applyMove(r,[]);
 assert.deepEqual(h.view().document.canvas,state);
 assert.deepEqual(h.view().document.project,before.document.project);
 assert.equal(h.history().undo,history.undo+1);
 assert.equal(h.history().redo,0);
 assert(h.attemptWork().review.success&&h.attemptWork().apply.success);
}
function edit(h,owner,index,action,change){
 const lot=frame(h).lots.get(owner),rows=lot.rows.slice();
 if(action==='add')rows.push(change);
 else if(action==='delete')rows.splice(index,1);
 else rows[index]={...rows[index],...change};
 const result=api.yardTransaction(h.view(),owner,lot,rows,action,index);
 assert(!result.error,result.error);
 apply(h,result.state,owner===free?'decorations':'object:'+owner);
}
function replay(h,direction,expected){
 const before=h.history();
 h[direction]();
 const work=h.historyWork();
 assert(work&&work.success&&work.direction===direction,direction+' work missing');
 assert(work.spent>0&&work.spent+work.remaining===work.limit);
 const next=h.history();
 assert.equal(next.bytes,before.bytes);
 assert.equal(next.undo,before.undo+(direction==='undo'?-1:1));
 assert.equal(next.redo,before.redo+(direction==='undo'?1:-1));
 assert.equal(sha(h.save()),expected,direction+' changed the saved endpoint');
}
function walk(h,steps){
 const snapshots=[sha(h.save())];
 for(const step of steps){
  step();
  const digest=sha(h.save());
  assert.notEqual(digest,snapshots.at(-1));
  snapshots.push(digest);
 }
 assert.equal(h.history().undo,steps.length);
 assert(h.history().bytes>0&&h.history().bytes<=h.history().byteLimit);
 for(let i=steps.length-1;i>=0;i--)replay(h,'undo',snapshots[i]);
 for(let i=1;i<snapshots.length;i++)replay(h,'redo',snapshots[i]);
 const reopened=open(h.save());
 assert.equal(sha(reopened.save()),snapshots.at(-1));
 assert.equal(reopened.history().undo,0);
 assert.equal(reopened.history().bytes,0);
}

test('manual movement, rotation, scaling, insertion and deletion restore exact row order',()=>{
 const h=open(),initial=h.view().document.canvas;
 walk(h,[
  ()=>edit(h,free,0,'edit',{x:-12.125,y:327.5}),
  ()=>edit(h,free,159,'edit',{turn:-135}),
  ()=>edit(h,free,319,'edit',{scale:1.75}),
  ()=>edit(h,free,frame(h).lots.get(free).rows.length,'add',bench(4,33)),
  ()=>edit(h,free,30,'delete')
 ]);
 const result=h.view().document.canvas;
 assert.equal(result.decorations.length,initial.decorations.length);
 assert.equal(result.decorations[158].turn,-135);
 assert.equal(result.decorations[318].scale,1.75);
 assert.equal(result.decorations.at(-1).independent,true);
 assert.deepEqual(result.decorationEdits,initial.decorationEdits);
});

test('parcel yard and joined manual and automatic rails keep distinct anchors and atomic history',()=>{
 const h=open();
 walk(h,[
  ()=>edit(h,parcel,0,'edit',{x:3,y:4}),
  ()=>{
   const item=frame(h).items.find(r=>r.parcelId===parcel);
   assert.deepEqual([item.x,item.y],[113,114]);
   const lot=frame(h).lots.get(free),n=lot.rows.length,added=rail(6,0,6,5);
   const rows=api.joinedRows(lot,free,lot.rows.slice(),n,added);
   assert(rows&&rows[n-1].points.length===3);
   const result=api.yardTransaction(h.view(),free,lot,[...rows,added],'add',n);
   assert(!result.error,result.error);
   apply(h,result.state);
   const canvas=h.view().document.canvas;
   assert.equal(canvas.decorationEdits[0].source,source);
   assert.equal(canvas.decorationEdits[0].replacement.points.length,3);
   assert.equal(canvas.decorations.at(-1).kind,'rail');
  },
  ()=>edit(h,parcel,0,'delete'),
  ()=>edit(h,free,frame(h).lots.get(free).rows.length-1,'delete')
 ]);
 const c=h.view().document.canvas;
 assert.deepEqual(c.objects[0].settings.yard,[]);
 assert.equal(c.decorationEdits.length,2);
 assert(c.decorationEdits.every(edit=>!edit.replacement));
 assert.equal(c.decorations.at(-1).kind,'rail');
});

function move(h,dx){
 const before=h.view().document,r=h.previewMove({targetId:building,dx,dy:0});
 h.applyMove(r,r.effects.map(e=>e.id));
 const after=h.view().document;
 assert.deepEqual(after.canvas,before.canvas);
 const x=doc=>doc.project.world.entities.find(e=>e.id===building).geometry.transform.x;
 assert.equal(x(after),x(before)+dx);
}
function scatter(h,plant){
 const s=api.nwCreateScatterSource(plant?'southern':'northern',plant?'Southern grove':'Northern rocks');
 s.operations=[{key:'paint-1',mode:'paint',shape:{kind:'polygon',polygons:[
  {outer:rect(30,plant?-120:30,95,plant?-55:95),holes:[]}
 ]}}];
 if(!plant)s.variants=[{key:'rock',weight:1,appearance:{kind:'builtin',key:'rock'},
  scale:{min:.7,max:1},rotationDegrees:{min:0,max:360}}];
 const before=h.view().document;
 const state={format:'mappo-scatter-state',formatVersion:1,requiredDomains:['mappo.canvas-scatter/1'],
  sources:[...(before.scatter?.sources??[]),s]};
 const r=h.previewScatter({text:JSON.stringify(state),expectedRevision:h.view().revision});
 if(plant)assert(r.scatter.planted>0);
 else assert(r.scatter.instances>0);
 h.applyScatter(r,[]);
 const after=h.view().document;
 assert.equal(after.scatter.sources.length,1);
 assert.deepEqual(after.canvas.decorationEdits,before.canvas.decorationEdits);
 assert.equal(after.canvas.decorations.length,before.canvas.decorations.length+r.scatter.planted);
}
test('physical movement, live rock scatter, planted trees and ordinary appearance changes interleave',()=>{
 const h=open();
 walk(h,[
  ()=>edit(h,free,20,'edit',{turn:15}),
  ()=>move(h,.25),
  ()=>edit(h,free,20,'edit',{turn:95}),
  ()=>scatter(h,false),
  ()=>edit(h,parcel,0,'edit',{scale:.75}),
  ()=>move(h,-.125),
  ()=>scatter(h,true),
  ()=>edit(h,free,320,'edit',{x:104}),
  ()=>apply(h,{...h.view().document.canvas,groundCoverage:75},'defaults'),
  ()=>edit(h,free,18,'delete')
 ]);
});

test('no-op, invalid input, Cancel, stale review and failed retention keep Redo available',()=>{
 const h=open();
 edit(h,free,2,'edit',{x:25});
 const first=sha(h.save());
 edit(h,free,3,'edit',{turn:75});
 const second=sha(h.save());
 replay(h,'undo',first);
 const before=h.view(),history=h.history(),c=before.document.canvas;
 const candidate=scale=>({...c,decorations:c.decorations.with(2,{...c.decorations[2],scale})});
 const unchanged=()=>{
  assert.equal(h.view(),before);
  assert.deepEqual(h.history(),history);
  assert.equal(sha(h.save()),first);
 };
 const rejects=code=>e=>e.diagnostic?.code===code;
 assert.throws(()=>preview(h,c),/No appearance change/);unchanged();
 assert.throws(()=>preview(h,candidate(4)),rejects('INVALID_INPUT'));unchanged();
 const cancelled=preview(h,candidate(2));
 h.cancelMove();unchanged();
 assert.throws(()=>h.applyMove(cancelled,[]),rejects('STALE_REVIEW'));unchanged();
 const valid=preview(h,candidate(2));
 assert.throws(()=>api.observeAcceleration(()=>h.applyMove(valid,[]),{fault(kind,m){
  if(kind==='history-retention')m.spend(m.snapshot().remaining+1);
 }}),rejects('RESOURCE_EXHAUSTED'));
 unchanged();
 replay(h,'redo',second);
 replay(h,'undo',first);
 apply(h,candidate(2));
 assert.throws(()=>h.redo(),rejects('INVALID_INPUT'));
 replay(h,'undo',first);
});

test('Failed admission on Undo and Redo preserves both endpoints and the inventory',()=>{
 const h=open(),a=sha(h.save());
 edit(h,free,17,'edit',{x:-15});
 const b=sha(h.save());
 for(const [direction,digest] of [['undo',a],['redo',b]]){
  const view=h.view(),history=h.history(),saved=sha(h.save());
  assert.throws(()=>api.observeAcceleration(()=>h[direction](),{fault(kind,m){
   if(kind==='structure')m.spend(m.snapshot().remaining+1);
  }}),e=>e.diagnostic?.code==='RESOURCE_EXHAUSTED');
  assert.equal(h.historyWork().direction,direction);
  assert.equal(h.historyWork().success,false);
  assert.equal(h.view(),view);
  assert.deepEqual(h.history(),history);
  assert.equal(sha(h.save()),saved);
  replay(h,direction,digest);
 }
});

test('An unrelated control and a complete replacement use the cheaper ordinary representation',()=>{
 for(const patch of [{decorationDensity:80},{groundDetail:30},{decorations:[{...bench(2,3),independent:true}]}]){
  const h=open(),canvas=h.view().document.canvas,changed={...canvas,...patch};
  const length=value=>Buffer.byteLength(JSON.stringify(value));
  walk(h,[()=>apply(h,changed)]);
  assert.equal(h.history().bytes,length(canvas)+length(changed));
 }
});
