import {readFileSync} from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {nwWorldPreset} from '../../src/native/mountains.js';

const original=JSON.parse(readFileSync(new URL('../rrs/browser/wildmere.json',import.meta.url)));
const accepted=nwWorldPreset(original);
const change=patch=>nwWorldPreset({...accepted,regionPlan:{...accepted.regionPlan,...patch}});

for(const [field,label] of [['seed','Plan'],['streetSeed','Local street'],['parcelSeed','Parcel'],['buildingSeed','Building']]){
 test(label+' seed accepts both boundaries and identifies the rejected field',()=>{
  for(const value of [0,42,4294967295]){
   const next=change({[field]:value});
   assert.deepEqual(next,{...accepted,regionPlan:{...accepted.regionPlan,[field]:value}});
   assert.deepEqual(nwWorldPreset(JSON.parse(JSON.stringify(next))),next);
  }
  for(const value of [-1,-0,0.5,4294967296,NaN,Infinity,null,'42']){
   assert.throws(()=>change({[field]:value}),new RegExp('^Error: '+label+' seed .*0 to 4294967295'));
  }
 });
}

test('Automatic count, lock and pin validation stay separate from seed errors',()=>{
 for(const count of [0,1,3])assert.equal(change({count}).regionPlan.count,count);
 for(const count of [-0,-1,1.25,NaN,Number.MAX_SAFE_INTEGER+1]){
  assert.throws(()=>change({count}),/Settlement count.*Automatic/);
 }
 for(const patch of [{locked:1},{pin:[1]},{pin:[0,NaN]},{extra:true}]){
  assert.throws(()=>change(patch),/regional plan/);
 }
 assert.deepEqual(nwWorldPreset(original),accepted);
});
