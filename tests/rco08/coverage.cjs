// Compare the entire final program at declaration boundaries independently
// of the product linker. Track duplicates by occurrence, never just by name.
const assert=require('node:assert/strict');
const path=require('node:path');
const {script,parseJS,opened,sha,writeNew,base,reference,history}=require('../rco01/common.cjs');
const [ref,preview,folder,out]=process.argv.slice(2);
const expected='c4ce3de48f1e5279bd4d27304b3944c320c74592e9f271e012eaca14b83ce09d';
const snapshot=opened(path.join(folder,'inventory.json'));
assert.equal(snapshot.sha256,'84ec99e1481c50c7d192e3ad1df4621b987fae6963238551a825d5266ddf8f2b');
const inventory=JSON.parse(snapshot.bytes);
const receipt=JSON.parse(opened(path.join(folder,'A/receipt.json')).bytes);
assert.equal(receipt.sha256,expected);
assert.equal(inventory.reference,reference);
assert.deepEqual(inventory.stages.slice(25,-1).map(x=>x.id),history().map(x=>x.stage));
const ast=n=>sha(JSON.stringify(n,(k,v)=>['start','end','raw'].includes(k)?undefined:typeof v==='bigint'?v.toString()+'n':v));
function key(n){
 const e=n.expression;
 if(n.id?.name)return n.id.name;
 if(n.declarations)return n.declarations[0].id.name;
 if(e?.callee?.name)return '@'+e.callee.name;
 if(e?.left){
  const names=[];
  for(let a=e.left;a;a=a.object)names.unshift(a.name??a.property?.name);
  return '@'+names.join('.');
 }
 return '@'+n.type;
}
function inspect(file,original){
 const data=opened(file);
 assert.equal(data.sha256,original?reference:expected);
 const {source,shell}=script(data.bytes.toString());
 const root=parseJS(source).body[0].expression.callee.body.body;
 const list=original?root.slice(1,-1):root[1].declarations[0].init.callee.body.body.slice(0,-1);
 const index=new Map();
 for(const n of list){
  let label=key(n);
  for(let i=2;index.has(label);i++)label=key(n)+'#'+i;
  index.set(label,{hash:ast(n),at:n.start});
 }
 return {shell:sha(shell),index};
}
const before=inspect(ref,true),after=inspect(preview,false);
assert.equal(before.shell,after.shell);
const added=[...after.index.keys()].filter(k=>!before.index.has(k));
const different=[];
for(const [k,row] of before.index){
 assert(after.index.has(k),k);
 if(after.index.get(k).hash!==row.hash)different.push(k);
}
assert.deepEqual(different,['streetPaint','nwCliffStamp','nwDrawNative','automaticGround','drawVerge','surveyParcelYards',
 'nwCameraPresentation','nwDrawCameraFrame','r19Activity','nwMountEarth','nwMountPreview']);
assert.equal(added.length,26);
const domains={profile:'elevation',decorations:'decorations',landscape:'landscape',camera:'camera',editor:'editor'};
const bindings=new Map();
for(const [k,domain] of Object.entries(domains)){
 const profile=receipt.native[k];
 for(const [module,keys] of Object.entries(profile.modules)){
  const file='src/consolidation/'+domain+'/'+module;
  assert.equal(sha(opened(path.join(base,file)).bytes),receipt.inputs[file]);
  for(const key of keys)bindings.set(key,file);
 }
}
for(const name of added)assert(bindings.has(name),'Unmapped addition '+name);
const assigned={
 'elevation':['structure','maps-extra','interaction','rv4'],
 'decorations':['maps','habitat','capacity','browser'],
 'landscape':['habitat','browser','picking'],
 'camera':['rv4','zoom-key','browser','redraw'],
 'editor':['picking','interaction','redraw','structure']
};
const stages=inventory.stages.map((r,i)=>{
 const domains=i===0?['elevation']:i<=33||r.id==='RV4-02'?['decorations']:
   r.id.startsWith('RV4-')?['camera']:r.id.startsWith('RV5-')?['editor']:['landscape'];
 const files=new Set();
 for(const entry of r.changes){
  const [root,sub]=entry.key.split('/');
  const file=bindings.get(root+'/'+sub)??bindings.get(root);
  if(file)files.add(file);
 }
 const tests=[...new Set(domains.flatMap(k=>assigned[k]))];
 assert(r.changes.length&&tests.length);
 return {stage:r.id,domains,tests,owner:r.owner,changes:r.changes.length,bindings:[...files].sort()};
});
assert.equal(stages.length,78);
assert.equal(stages.reduce((total,row)=>total+row.changes,0),2142);
assert.equal(inventory.summary.unclassifiedChanges,0);
writeNew(out,{passed:true,reference,candidate:expected,original:before.index.size,direct:after.index.size,
 identical:before.index.size-different.length,different,added,stages,bindings:Object.fromEntries(bindings),
 inventory:inventory.summary});
console.log('PASS',before.index.size,'original statements,',different.length,'reviewed edits,',added.length,'additions');
