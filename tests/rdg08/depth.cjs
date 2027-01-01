// node --expose-internals tests/rdg08/depth.cjs HTML SHA256 dense|legacy
// Exercise a Studio-generated map and a real RW-14 file through the shipped host.
'use strict';
const assert=require('node:assert/strict');
const {join}=require('node:path');
const {opened}=require('../rco01/common.cjs');
const {select}=require('../rco06/rv4-select.cjs');
const [file,pin,mode]=process.argv.slice(2);
assert(process.argv.length===5&&['dense','legacy'].includes(mode));
const input=opened(file);
assert.equal(input.sha256,pin,'Unverified editor');
const {prefix,suffix}=select(input).cuts;
const api=new Function(prefix+`return {
 nwWorldPreset,nwTunedWorld,nwTuningBase,nwCommitForests,decoratedWorld,
 nwCreateEditorHost,nwScatterPresentation,yardModel,yardTransaction,freeYard
};`+suffix)();
const dense=mode==='dense';
function wildmere(){
 if(!dense){
  const old=opened(join(__dirname,'../rw15/Wildmere-RW-14.mappo.json'));
  assert.equal(old.sha256,'81380593cc49229a814db825fd8a045666b44cb5a40df427d2947da3eea715e5');
  return old.bytes;
 }
 // Use the same recipe as the dense Wildmere comparison in rw15/generation.
 const fixture=opened(join(__dirname,'../rrs/browser/wildmere.json'));
 assert.equal(fixture.sha256,'deeb0598e9a8ac1189415c8cde59348eedf0076f03c11d3323441538e71aa3de');
 const recipe=JSON.parse(fixture.bytes);
 recipe.width=1400;recipe.height=1000;
 recipe.adjustments.treeDensity=100;recipe.wild.cover=100;
 const p=api.nwWorldPreset(recipe);
 const world=api.nwCommitForests(api.nwTunedWorld(api.nwTuningBase(p),p.adjustments));
 return api.decoratedWorld(world.bytes,100);
}

const bytes=wildmere(),stamp=JSON.parse(Buffer.from(bytes)).savedAt;
const host=api.nwCreateEditorHost({now:()=>stamp});
host.open(bytes);
const initial=host.view(),{project,canvas,scatter,palette}=initial.document;
const stored=canvas.decorations.length;
assert(stored>5000&&!canvas.landscapeEdited&&!canvas.decorationEdits);
const {instances}=api.nwScatterPresentation(scatter,project,palette,canvas.decorations);
const lot=api.yardModel(initial.plan,project,scatter,instances,canvas).lots.get(api.freeYard);
const index=dense?lot.origins.findIndex((origin,i)=>origin&&i>=stored&&lot.rows[i].kind!=='shrub'):
 canvas.decorations.findIndex((r,i)=>i>=1000&&r.kind==='oak');
assert(index>=0);
const original=lot.rows[index];
// Select the actual item once. Each later drag commits an absolute position
// for that same row without measuring a new woodland survey in the loop.
function request(step){
 const view=host.view(),current=view.document.canvas;
 const prior=lot.rows.slice();
 prior[index]=dense?current.decorationEdits?.[0]?.replacement??original:current.decorations[index];
 const rows=prior.slice();
 rows[index]={...original,x:original.x+.125*step};
 const result=api.yardTransaction(view,api.freeYard,{...lot,rows:prior},rows,'edit',index);
 assert(!result.error,result.error);
 if(dense)assert.deepEqual(result.state.decorationEdits,[{...lot.origins[index],replacement:rows[index]}]);
 else assert.equal(result.state.decorations[index].x,rows[index].x);
 return result.state;
}
const peaks={review:0,apply:0,undo:0,redo:0};
function work(name,report){
 assert(report?.success&&Number.isSafeInteger(report.spent)&&report.spent>0&&report.spent<=report.limit,name);
 if(name==='undo'||name==='redo')assert.equal(report.direction,name);
 peaks[name]=Math.max(peaks[name],report.spent);
}
function history(undo,redo){
 const h=host.history();
 assert.equal(h.limit,32);
 assert.equal(h.byteLimit,16*1024*1024);
 assert.equal(h.undo,undo);assert.equal(h.redo,redo);
 assert(h.bytes>=0&&h.bytes<=h.byteLimit);
 return h.bytes;
}
const preview=state=>host.previewCanvasAppearance({expectedRevision:host.view().revision,text:JSON.stringify(state)});
function move(step){
 const before=host.view(),prior=host.history(),state=request(step),review=preview(state);
 assert.deepEqual(review.appearance.changedScopes,['decorations']);
 assert.equal(host.view(),before);assert.deepEqual(host.history(),prior);
 const accepted=host.applyMove(review,[]);
 work('review',host.attemptWork().review);work('apply',host.attemptWork().apply);
 assert.equal(accepted.document.project,project);
 assert.deepEqual(accepted.document.canvas,state);
 const text=JSON.stringify(accepted.document.canvas);
 assert.equal(Buffer.byteLength(text),review.appearance.canonicalBytes);
 return text;
}

// The first edit establishes both sides of the history window. Compare the
// incremental charge of 31 further distinct edits before any eviction.
const endpoints=[],archives=new Map();
let priorBytes=0,firstBytes=0,fullAdded=0,added=0;
assert.equal(history(0,0),0);
const opening=Buffer.from(host.save());
for(let step=1;step<=33;step++){
 const text=move(step);
 endpoints[step]=text;
 if(step===1||step===17||step===33)archives.set(step,Buffer.from(host.save()));
 const used=history(Math.min(step,32),0);
 if(step===1){
  // Check the converted RW-14 base now, before its entry can be evicted.
  firstBytes=used;
  const restored=host.undo();
  work('undo',host.historyWork());
  assert.deepEqual(restored.document.canvas,canvas);
  assert(opening.equals(host.save()),'first Undo did not restore the admitted map');
  assert.equal(history(0,1),used);
  const repeated=host.redo();
  work('redo',host.historyWork());
  assert(JSON.stringify(repeated.document.canvas)===text);
  assert(archives.get(step).equals(host.save()),'first Redo changed the saved map');
  assert.equal(history(1,0),used);
 }
 if(step>1&&step<=32){
  const extra=used-priorBytes,full=Buffer.byteLength(text);
  assert(extra>0&&extra*10<full,'Incremental history exceeds 10% of canvas at '+step+' ('+extra+' of '+full+')');
  added+=extra;fullAdded+=full;
 }
 priorBytes=used;
 if([1,16,32,33].includes(step))console.log(mode,'step',step,'history',used,'canvas',Buffer.byteLength(text));
}
assert.equal(new Set(endpoints.slice(1)).size,33);
assert(added*10<fullAdded&&firstBytes>0);
const retained=history(32,0);
function replay(direction,step){
 const view=host[direction]();
 work(direction,host.historyWork());
 assert.equal(view.document.project,project);
 assert(JSON.stringify(view.document.canvas)===endpoints[step],direction+' canvas mismatch at '+step);
 assert.equal(history(step-1,33-step),retained);
 if(archives.has(step))assert(archives.get(step).equals(host.save()),direction+' archive mismatch at '+step);
}
for(let i=32;i>=1;i--)replay('undo',i);
const empty=e=>e.diagnostic?.code==='INVALID_INPUT';
assert.throws(()=>host.undo(),empty);
for(let i=2;i<=33;i++)replay('redo',i);
assert.throws(()=>host.redo(),empty);

replay('undo',32);
const anchor=host.view(),prior=host.history();
assert.throws(()=>preview(anchor.document.canvas),/No appearance change/);
const cancelled=preview(request(-1));
host.cancelMove();
assert(!host.isReviewCurrent(cancelled));
assert.equal(host.view(),anchor);assert.deepEqual(host.history(),prior);
const branch=move(-1);
history(32,0);assert.throws(()=>host.redo(),empty);
assert(JSON.stringify(host.undo().document.canvas)===endpoints[32]);
assert(JSON.stringify(host.redo().document.canvas)===branch);
const saved=Buffer.from(host.save());
host.open(saved);
assert.equal(history(0,0),0);
assert(JSON.stringify(host.view().document.canvas)===branch);
assert(saved.equals(host.save()));
console.log('PASS',JSON.stringify({mode,sha256:pin,kind:original.kind,stored,retained,firstBytes,
 added,fullAdded,incrementalSavings:1-added/fullAdded,peaks}));
