import assert from 'node:assert/strict';
import test from 'node:test';
import {nwCreateEditorHost} from '../../src/native/engine/preview-host.js';
import {nwCanonicalWorldBytes,nwCreateResearchCanonicalScribe,nwProjectRecordEnds} from '../../src/native/engine/world-archive.js';
import {nwCreateStructureMeter as meter} from '../../src/native/engine/world-structure.js';
import {observeAcceleration,readAccelerationObservation} from '../../src/native/engine/acceleration-clock.js';
import {nwPackFluentHistoryBytes,nwPreparePackedBase,nwPackPreparedMove,nwUnpackHistoryBytes,
 nwHistoryMatchesBytes,nwHistoryStorage,nwRetainHistory} from '../../src/native/engine/world-history-bytes.js';
import {buildUnitedCityDocument} from '../../scripts/development/royal-connected-fixture.mjs';

const exhaust=e=>e.diagnostic?.code==='RESOURCE_EXHAUSTED';
const full=entries=>nwHistoryStorage(entries,meter(),true);
function reference(entries,limit,capacity){
 const kept=entries.slice(-limit);
 while(kept.length&&full(kept).bytes>capacity)kept.shift();
 return {history:kept,total:full(kept).bytes};
}
function check(entries,limit,capacity){
 const oracle=reference(entries,limit,capacity);
 if(!oracle.history.length){
  assert.throws(()=>nwRetainHistory(entries,meter(),limit,capacity),exhaust);
  return;
 }
 const actual=nwRetainHistory(entries,meter(),limit,capacity);
 assert.equal(actual.total,oracle.total);assert.equal(actual.history.length,oracle.history.length);
 actual.history.forEach((e,i)=>assert.equal(e,oracle.history[i]));
 assert.deepEqual(nwHistoryStorage(actual.history,meter()),full(actual.history));
}

test('A frozen appearance is counted once by identity, including across mixed entries',()=>{
 const a=Object.freeze({}),b=Object.freeze({});
 const pair=(x,y)=>({canvasEdit:true,appearancePairs:[[x,y,500,500]],bytes:9});
 const edges=[pair(a,a),pair(a,b),pair(b,b)];
 assert.equal(full(edges).bytes,1027);
 check(edges,32,1027);check(edges,32,1026);check(edges,32,509);check(edges,32,508);
 assert.throws(()=>full([pair(a,{})]),/Invalid private history/);
 assert.throws(()=>full([...edges,{paletteEdit:true,bytes:1,appearancePairs:[[b,b,500,499]]}]),/Invalid private history/);
});

test('Delta inventory equals a full recount through multiple evictions, branching and faults',()=>{
 let seed=71;
 const next=()=>{seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return seed>>>0;};
 let bytes=Uint8Array.from({length:30000},next),entries=[];
 const scribe={retainedBytes:97},canvas=Object.freeze({});
 for(let i=0;i<96;i++){
  if(i%17===16)entries=entries.slice(0,-4);
  const pairs=entries.filter(e=>e.packed).map(e=>e.packed);
  const after=bytes.slice();
  after[next()%after.length]^=123;
  const m=meter(),p=i%2?nwPackPreparedMove(nwPreparePackedBase(bytes,pairs,m),after,m)
    :nwPackFluentHistoryBytes(bytes,after,pairs,m);
  assert.deepEqual(nwUnpackHistoryBytes(p,0,m),bytes);
  assert.deepEqual(nwUnpackHistoryBytes(p,1,m),after);
  entries.push({packed:p,scribe,appearancePairs:[[canvas,canvas,377,377]]});
  if(i%4===0)entries.push({themeEdit:true,bytes:500});
  if(entries.length>34)entries.shift();
  const fast=meter(),slow=meter();
  assert.deepEqual(nwHistoryStorage(entries,fast),nwHistoryStorage(entries,slow,true));
  assert(fast.snapshot().spent<=slow.snapshot().spent);
  const cap=full(entries.slice(-(1+next()%entries.length))).bytes;
  check(entries,32,cap);check(entries,32,cap-1);check(entries,32,16777216);
  assert.throws(()=>nwRetainHistory(entries,meter(1),32,cap),exhaust);
  bytes=after;
 }
});

test('Canonical UTF-8 and fragment paths agree across ID prefixes, large names and record length changes',()=>{
 const {document}=buildUnitedCityDocument(8);
 document.project.world.name='河 "Bridge" \\ 🎄';
 const ns=document.project.world.allocation.namespaces[0].namespace;
 let control;
 for(const key of ['0'.repeat(32),'f'.repeat(32),'ff3b879d42c57e8bbfebdafa02964e2d']){
  const h=nwCreateEditorHost(),bytes=Buffer.from(JSON.stringify(document).replaceAll(ns,key));
  h.open(bytes);
  const base=h.view().document.project;
  const scribe=nwCreateResearchCanonicalScribe(base,meter());
  const b=nwCanonicalWorldBytes(base),cached=scribe.encode(base).bytes;
  assert.deepEqual(b,cached);assert.deepEqual(nwProjectRecordEnds(b),nwProjectRecordEnds(cached));
  assert.equal(nwProjectRecordEnds(b).length,base.world.entities.length+base.world.relations.length+2);
  const target=base.world.entities.find(e=>e.kind==='building');
  const r=h.previewMove({targetId:target.id,dx:0,dy:.1});
  const moved=h.applyMove(r,r.effects.map(e=>e.id)).document.project;
  const a=nwCanonicalWorldBytes(moved);
  assert.notEqual(a.length,b.length);
  const measure=meter(),p=nwPackPreparedMove(nwPreparePackedBase(b,[],measure),a,measure);
  const observation={storage:full([{packed:p}]),spent:measure.snapshot().spent};
  control??=observation;assert.deepEqual(observation,control);
  assert(nwHistoryMatchesBytes(p,0,b,meter())&&nwHistoryMatchesBytes(p,1,a,meter()));
  a.fill(0);b.fill(0);
  assert.deepEqual(nwUnpackHistoryBytes(p,0,meter()),cached);
  assert.deepEqual(nwUnpackHistoryBytes(p,1,meter()),nwCanonicalWorldBytes(moved));
 }
});

test('Failure while charging retention preserves the redo branch and reports the failing phase',()=>{
 const {document}=buildUnitedCityDocument(2),h=nwCreateEditorHost();
 h.open(Buffer.from(JSON.stringify(document)));
 const target=document.project.world.entities.find(e=>e.kind==='building');
 const move=()=>h.previewMove({targetId:target.id,dx:0,dy:.1});
 const apply=r=>h.applyMove(r,r.effects.map(e=>e.id));
 const committed=apply(move()).document;
 h.undo();
 const view=h.view(),history=h.history(),r=move();
 assert.throws(()=>observeAcceleration(()=>apply(r),{fault(kind,m){
  if(kind==='history-retention')m.spend(m.snapshot().remaining+1);
 }}),exhaust);
 const rows=readAccelerationObservation().rows;
 assert(rows.some(row=>row.kind==='history-retention'&&row.failed===1));
 for(const kind of ['apply-reconstruction','canonical','history-packing'])assert(rows.some(row=>row.kind===kind&&row.work>0),kind);
 assert.equal(h.view(),view);assert.deepEqual(h.history(),history);
 assert.deepEqual(h.redo().document,committed);
});
