// Opt-in paired host measurement. Supply RS-08 fixtures, two checkout roots
// and the measured pair count. Output is JSON Lines, with one warmup pair.
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {loadScene,hash} from './royal-stewardship-rs08-fixtures.mjs';
const [fixtures,base,candidate,count='5']=process.argv.slice(2);
assert(Number.isSafeInteger(+count)&&+count>0&&base!==candidate);
const builds=await Promise.all([base,candidate].map(async(root,i)=>({
 build:i?'candidate':'base',
 api:await import(pathToFileURL(resolve(root,'src/native/engine/preview-host.js')))
})));
for(const mode of ['copy','direct','coordinated']){
 const {record,bytes}=loadScene(fixtures,mode==='copy'?'sparse':'connected');
 const savedAt=JSON.parse(bytes).savedAt;
 const [method,q]=mode==='copy'?record.actions[1]:[mode==='direct'?'previewMove':'previewCoordinated',record.actions[0]];
 const query=mode==='direct'?{targetId:q.targetId,dy:q.dy,dx:q.dx}:q;
 let expected;
 for(let i=-1;i<+count;i++)for(const {build,api} of i%2?[...builds].reverse():builds){
  const h=api.nwCreateEditorHost({now:()=>savedAt});
  h.open(bytes);
  const row={mode,i,build,phase:i<0?'warmup':'measured',input:record.sha256};
  const timed=(k,fn)=>{const start=performance.now(),result=fn();row[k]=performance.now()-start;return result;};
  const snapshot=()=>hash(h.view().document.project);
  const before=snapshot();
  const review=timed('review',()=>h[method](query));
  timed('apply',()=>h.applyMove(review,review.effects.map(x=>x.id)));
  row.work=h.attemptWork().apply.spent;
  assert.equal(h.history().undo,1);
  const history=h.history().bytes,after=snapshot();
  assert.notEqual(before,after);
  timed('undo',()=>h.undo());row.undoWork=h.historyWork().spent;
  const undone=snapshot();
  assert.equal(h.history().redo,1);
  if(mode!=='copy')assert.equal(undone,before);
  timed('redo',()=>h.redo());row.redoWork=h.historyWork().spent;
  assert.equal(snapshot(),after);
  for(const n of [row.work,row.undoWork,row.redoWork])assert(n>0&&n<=4000000);
  const saved=h.save();h.open(saved);assert.equal(h.history().undo,0);
  const witness={before,after,undone,effects:hash(review.effects),archive:hash(Buffer.from(saved)),reopen:snapshot(),history};
  expected??=witness;assert.deepEqual(witness,expected);
  console.log(JSON.stringify({...row,...witness}));
 }
}
