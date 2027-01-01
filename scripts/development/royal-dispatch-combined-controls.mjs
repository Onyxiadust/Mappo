import assert from 'node:assert/strict';
import {rdPatchCache} from './royal-dispatch-combined.mjs';
import {rdEqual} from './royal-dispatch-display.mjs';

const cache=rdPatchCache(rdEqual,100),base={},key={zoom:.1,selected:['a']};
const rect={l:5,t:8,width:2,height:2};
let reads=0;
const ctx={getImageData(x,y,w,h){
 assert.deepEqual([x,y],[5,8]);reads++;
 return {data:new Uint8ClampedArray(w*h*4)};
}};
function delta(y){return {changes:[{row:{id:'a',points:[{x:1,y}]}}]};}
function find(y){return cache.find(base,structuredClone(key),delta(y));}
function add(y){cache.store(base,key,delta(y),rect,ctx);}
cache.resize(60);add(0);add(1);
assert.equal(cache.bytes(),92);
assert.equal(cache.find({},key,delta(0)),null);
assert.equal(cache.find(base,{...key,zoom:.2},delta(0)),null);
assert.equal(cache.find(base,{...key,selected:['b']},delta(0)),null);
assert.equal(find(-0),null);
assert.equal(find(0).pixels.data.byteLength,16);
add(2);assert.equal(find(1),null);assert(find(0)&&find(2));
cache.resize(81);assert.equal(cache.bytes(),97);assert(!find(0)&&find(2));
cache.resize(90);add(3);assert(!find(3));assert.equal(reads,3);
cache.resize(40);add(4);cache.reset();
assert.equal(cache.bytes(),0);assert.equal(find(4),null);
console.log('PASS: exact scene and delta identity, two-entry eviction, shared backing limit, reset');
