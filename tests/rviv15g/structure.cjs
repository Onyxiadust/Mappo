// Exercise the two pinned engines directly. All observations and budgets
// are external to the scored browser runs.
'use strict';
const assert=require('node:assert/strict');
const {opened}=require('../rco01/common.cjs'),{select}=require('../rco06/rv4-select.cjs');
function read(path,pin,extra){
 const file=opened(path);assert.equal(file.sha256,pin);
 const {prefix,suffix}=select(file).cuts;
 const fields='nwValidateStructure,nwBeginInfrastructureStructure,nwPhysicalEditMeter,nwBeginLabelChecks,nwCreateResearchCanonicalScribe,nwEmptyProject';
 return Function(prefix+'return {'+fields+(extra?',nwLabelRecordsByRole,nwLabelPreparation':'')+'};'+suffix)();
}
const apis=[read(process.argv[2],require('../rviv15f/reference.json').sha256,false),
 read(process.argv[3],require('./reference.json').sha256,true)];
const roles=apis[1].nwLabelRecordsByRole;
function freeze(o){
 if(o&&typeof o==='object'&&!Object.isFrozen(o)){
  for(const v of Object.values(o))freeze(v);
  Object.freeze(o);
 }
 return o;
}
const ns='b'.repeat(32),id=i=>'e:'+ns+':'+i;
const seed=apis[0].nwEmptyProject('a'.repeat(32),ns,'Market');
seed.world.allocation.namespaces[0].highWater=4;
seed.world.entities=[1,2,3].map(i=>({
 id:id(i),kind:'building',origin:'authored',
 geometry:{kind:'localArea',polygons:[{outer:[{x:0,y:0},{x:5,y:0},{x:5,y:4},{x:0,y:4}],holes:[]}],
  transform:{x:i*20,y:0,z:0,rotation:0}},
 payload:{functionalClass:'decorative',ports:[],height:3,label:'House '+i}
}));
seed.world.relations=[{id:id(4),kind:'admin-owner',sourceId:id(1),targetId:id(2),payload:{}}];
const root=freeze(seed),[a,b,c]=root.world.entities;
const change=patch=>freeze({...root,world:{...root.world,...patch}});
const name=label=>({...b,payload:{...b.payload,label}});
const renamed=change({entities:[a,name('東京'),c]});
let checks=0,failed=0,boundaries=0;
function attempt(api,phase,p,n){
 const m=api.nwPhysicalEditMeter(n);
 let close;
 try{
  if(phase==='preparation'||phase==='ordinary'){
   const v=api.nwCreateResearchCanonicalScribe(p,m,null,phase==='preparation'?{targetId:b.id}:null);
   return {ok:true,bytes:v.retainedBytes,work:m.snapshot()};
  }
  close=api.nwBeginInfrastructureStructure(m,phase==='reconstructed');
  api.nwBeginLabelChecks(m,root,b.id);
  const result=api.nwValidateStructure(p,m);
  return {ok:true,result,work:m.snapshot()};
 }catch(e){
  assert(e.diagnostic,e.stack);
  return {ok:false,diagnostic:e.diagnostic,message:e.message,work:m.snapshot()};
 }finally{
  close?.();
  if(api.nwLabelPreparation)assert(!api.nwLabelPreparation.has(m));
 }
}
function compare(phase,p,n=16000000){
 const [x,y]=apis.map(api=>attempt(api,phase,p,n));
 assert.deepEqual(y,x,phase+' budget '+n+' '+JSON.stringify([x,y]));
 checks++;if(!y.ok)failed++;
 return y;
}
assert(compare('ordinary',root).ok);
for(const row of Object.values(roles))assert(!row.has(a));
const phases=['preparation','proposed','reconstructed'];
for(const phase of phases){
 const row=roles[phase];
 assert(!row.has(a));
 const cold=compare(phase,renamed);
 assert(cold.ok);assert(row.has(a));assert(row.has(c));
 assert.equal(row.has(root.world.relations[0]),phase==='preparation');
 assert.deepEqual(compare(phase,renamed),cold);
 assert(compare(phase,change({entities:[c,a,name('East')]})).ok);
 // Test every allowance across shell, nested records, identities, freeze
 // walk and (in preparation) immutable fragment construction.
 for(let n=1;n<=cold.work.spent+1;n++){
  assert.equal(compare(phase,renamed,n).ok,n>=cold.work.spent);boundaries++;
 }
 for(const p of [
  change({entities:[{...a},a,c]}),change({entities:[a,a,c]}),
  change({entities:[a,name('bad\nlabel'),c]}),change({entities:[a,c]}),
  change({entities:[a,{...b,origin:'unknown'},c]}),
  change({entities:[a,{...b,payload:{...b.payload,height:-1}},c]}),
  change({entities:[a,{...b,geometry:{...b.geometry,polygons:[]}},c]}),
  change({relations:[...root.world.relations,...root.world.relations]}),
  change({policies:{...root.world.policies,locks:[{targetId:id(5),aspect:'pose'}]}}),
  change({allocation:{version:1,namespaces:[{namespace:ns,highWater:3}]}}),
  change({allocation:{version:1,namespaces:[{namespace:ns,highWater:1}]}})
 ]){
  const err=compare(phase,p);assert(!err.ok);
  for(const n of [err.work.spent-1,err.work.spent,err.work.spent+1])assert(!compare(phase,p,n).ok);
 }
 for(const p of [
  change({entities:[{...a,geometry:c.geometry},b,c]}),
  change({entities:[{...a,payload:c.payload},b,c]}),
  change({allocation:structuredClone(root.world.allocation)}),renamed
 ])assert(compare(phase,p).ok);
}
// A frozen shell around a mutable child must never acquire preparation
// credit. Fail the same input again after changing the previously valid leaf.
const loose=structuredClone(root);
const leaf=loose.world.entities[0].geometry.transform;
Object.freeze(loose.world.entities[0].geometry);
Object.freeze(loose.world.entities[0]);
loose.world.allocation=root.world.allocation;
assert(!compare('preparation',loose).ok);
assert(!roles.preparation.has(loose.world.entities[0]));
leaf.x=Infinity;
assert(!compare('preparation',loose).ok);
const fresh=freeze(structuredClone(root));
const t=fresh.world.entities[0];
assert(!compare('preparation',fresh,100).ok);
assert(!roles.preparation.has(t));
assert(compare('preparation',fresh).ok);assert(roles.preparation.has(t));
for(const key of ['proposed','reconstructed'])assert(!roles[key].has(t));
console.log(JSON.stringify({pass:true,checks,failed,boundaries,phases}));
