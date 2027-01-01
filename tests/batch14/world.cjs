// node --expose-internals tests/batch14/world.cjs HTML SHA256
'use strict';
const assert=require('node:assert/strict');
const {opened}=require('../rco01/common.cjs');
const {select}=require('../rco06/rv4-select.cjs');
const [file,pin]=process.argv.slice(2),input=opened(file);
assert.equal(input.sha256,pin);
const {prefix,suffix}=select(input).cuts;
const names='nwPreferenceDefaults,nwValidatePreferences,nwPreferenceDirection,nwPreferenceLabel';
const e=new Function(prefix+'return {'+names+'};'+suffix)();
const defaults=e.nwPreferenceDefaults();
for(const [key,x,y] of [['d',1,0],['arrowright',1,0],['a',-1,0],['w',0,1],['s',0,-1]])
 assert.deepEqual(e.nwPreferenceDirection(defaults.keys,key),[x,y]);
for(const key of ['m','k','f','arrowright']){
 const preferences=structuredClone(defaults);
 preferences.keys.apply=key;
 if(key==='arrowright')preferences.keys.right='d';
 const valid=e.nwValidatePreferences(preferences);
 assert.equal(valid.keys.apply,key);assert.equal(e.nwPreferenceDirection(valid.keys,key),null);
 assert.equal(e.nwPreferenceLabel(valid.keys.apply),key==='arrowright'?'Arrow RIGHT':key.toUpperCase());
}
assert.throws(()=>e.nwValidatePreferences({...defaults,keys:{...defaults.keys,apply:'d'}}),/conflict/i);
console.log('PASS nudge aliases, remaps and duplicate binding refusal');
// Exercise the actual layer policy from the preview without mounting a DOM.
const {script,parseJS}=require('../rco01/common.cjs');
const {source}=script(input.bytes.toString());
const program=parseJS(source).body[0].expression.callee.body.body[1].declarations[0].init.callee.body.body;
const mount=program.find(n=>n.id?.name==='nwMountPreview');
const policy=mount.body.body.find(n=>n.id?.name==='creationBlock');
const layers={locked:new Set(),hidden:new Set(),solo:null};
const blocked=new Function('layers',source.slice(policy.start,policy.end)+';return creationBlock')(layers);
for(const kind of ['building','building-functional','decor','parcel','region','settlement']){
 const target=kind==='building-functional'?'building':kind;
 assert.equal(blocked(kind),'');
 layers.locked.add(target);assert.match(blocked(kind),/Unlock/);layers.locked.clear();
 layers.hidden.add(target);assert.match(blocked(kind),/Show/);layers.hidden.clear();
 layers.solo='road';assert.match(blocked(kind),/isolation/);
 layers.solo=target;assert.equal(blocked(kind),'');layers.solo=null;
}
assert.equal(opened(file).sha256,pin);
console.log('PASS creation rules for Buildings, functional buildings, Decor, Parcels, Regions and Settlements');
