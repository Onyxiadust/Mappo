import assert from 'node:assert/strict';
import test from 'node:test';
import {nwCreateStructureMeter as meter} from '../../src/native/engine/world-structure.js';
import {
 nwPackFluentHistoryBytes as pack,nwHistoryMatchesBytes as matches,nwUnpackHistoryBytes as unpack,
 nwHistoryStorage as count,nwRetainHistory as retain
} from '../../src/native/engine/world-history-bytes.js';

const full=entries=>count(entries,meter(),true);
const entry=(a,b,last)=>Object.freeze({
 canvasEdit:true,bytes:0,packedCanvas:pack(a,b,last?[last.packedCanvas]:[],meter())
});
const encode=value=>new TextEncoder().encode(JSON.stringify(value));
const exhausted=e=>e.diagnostic?.code==='RESOURCE_EXHAUSTED';
function compare(entries,limit,cap){
 const expected=entries.slice(-limit);
 while(expected.length&&full(expected).bytes>cap)expected.shift();
 if(!expected.length){
  assert.throws(()=>retain(entries,meter(),limit,cap),exhausted);
  return;
 }
 const {history,total}=retain(entries,meter(),limit,cap);
 assert.equal(total,full(expected).bytes);
 assert.deepEqual(count(history,meter()),full(expected));
 assert.equal(history.length,expected.length);
 history.forEach((e,i)=>assert.equal(e,expected[i]));
}

test('Canvas history owns both endpoints and rejects untrusted pairs and double storage',()=>{
 const a=encode({decorations:['fir','石','well']}),b=encode({decorations:['fir','石','bench']});
 const before=a.slice(),after=b.slice(),e=entry(a,b);
 a.fill(0);b.fill(0);
 for(const [side,want] of [before,after].entries()){
  const copy=unpack(e.packedCanvas,side,meter());
  assert.deepEqual(copy,want);
  copy[copy.length-2]^=1;
  assert(!matches(e.packedCanvas,side,copy,meter()));
  assert(matches(e.packedCanvas,side,want,meter()));
 }
 const stats=full([e]);
 assert.equal(stats.rawBytes,0);
 assert.equal(stats.chunkBytes,before.length+after.length+64);
 assert.equal(stats.manifestBytes,32+2*(32+8+96)+8);
 for(const change of [{packedCanvas:{}},{canvasEdit:false},{appearancePairs:[]},{afterCanvas:Object.freeze({})}]){
  assert.throws(()=>full([{...e,...change}]),/Invalid private history/);
 }
 assert.throws(()=>retain([e],meter(1),32,stats.bytes),exhausted);
 assert.deepEqual(full([e]),stats);
});

test('Exhaustive storage matches every suffix after branching and eviction with mixed entries',()=>{
 const rows=Array.from({length:600},(_,i)=>({kind:'oak',x:i,y:5,turn:0,scale:1}));
 const values=new Map(),raw=Object.freeze({}),history=[];
 let before=encode(rows);
 for(let i=0;i<47;i++){
  if(i===27){
   const removed=history.splice(-5);
   before=values.get(removed[0])[0];
  }
  if(i%7===0){
   const next=encode([...rows,{kind:'shrub',x:i,y:8}]);
   history.push({canvasEdit:true,bytes:0,appearancePairs:[[raw,Object.freeze({}),99,next.length]]});
   before=next;
  }
  const last=history.findLast(e=>e.packedCanvas);
  rows[(i*173)%rows.length].turn=i+1;
  const after=encode(rows),e=entry(before,after,last);
  values.set(e,[before,after]);history.push(e);
  before=after;
  if(i%8===0)history.push({packed:pack(encode([i]),encode([i+1]),[],meter())});
  if(i%5===0)history.push({themeEdit:true,bytes:340});
  const window=history.slice(-32);
  assert.deepEqual(count(window,meter()),full(window));
  const cap=full(window).bytes;
  compare(history,32,cap);
  compare(history,32,cap-1);
  compare(history,32,full(window.slice(-3)).bytes);
 }
 const kept=retain(history,meter(),32,16*1024*1024);
 assert.equal(kept.history.length,32);
 for(const e of kept.history.filter(e=>e.packedCanvas)){
  values.get(e).forEach((want,i)=>assert.deepEqual(unpack(e.packedCanvas,i,meter()),want));
 }
 compare(history,32,1);
});
