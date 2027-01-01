// Exercise actual editor transactions. Every rejected input must leave the
// accepted revision, bytes and undo/redo stacks untouched.
const assert=require('node:assert/strict');
const {sha}=require('../rco01/common.cjs');

function rejected(host,attempt){
 const first=host.view(),history=host.history(),old=host.save();
 let failure;
 try{attempt()}catch(error){failure={name:error.name,message:error.message}}
 assert(failure?.message,'Expected a diagnostic');
 assert.strictEqual(host.view(),first);
 assert.deepEqual(host.history(),history);
 assert.deepEqual(host.save(),old);
 return failure;
}

function invalid(host,bytes){
 const bad={truncated:bytes.slice(0,-1),encoding:Uint8Array.of(255,254,255)};
 const change={
  format:d=>d.format='invalid',
  schema:d=>d.project.schemaVersion=100,
  duplicate:w=>w.project.world.entities[0].id=w.project.world.entities[1].id,
  relation:d=>d.project.world.relations[0].targetId=d.project.world.entities[0].id+'99',
  density:d=>d.canvas.decorationDensity=101
 };
 for(const [name,mutate] of Object.entries(change)){
  const document=JSON.parse(Buffer.from(bytes));
  mutate(document);
  bad[name]=new TextEncoder().encode(JSON.stringify(document));
 }
 const result={};
 for(const [name,data] of Object.entries(bad)){
  const check=rejected(host,()=>host.checkArchive(data));
  assert.deepEqual(rejected(host,()=>host.open(data)),check,name);
  result[name]={sha256:sha(data),...check};
 }
 return result;
}

function edit(host,recipe,crossOpen,densityBytes){
 const area=host.view().plan.areas.find(a=>a.kind==='building'),targetId=area.id;
 const before=host.save();
 const failed={
  seed:rejected(host,()=>host.generate({...recipe,seed:-1})),
  move:rejected(host,()=>host.previewMove({targetId,dx:1,dy:0}))
 };
 const move=host.previewMove({targetId,dx:0,dy:1});
 assert.deepEqual(host.save(),before);
 const ids=move.effects.map(e=>e.id);
 host.applyMove(move,ids);
 const moved=host.save(),after=host.view().plan.areas.find(a=>a.id===targetId);
 assert.notEqual(sha(before),sha(moved));
 assert.deepEqual(after.polygons[0].outer,area.polygons[0].outer.map(p=>({...p,y:p.y+1})));
 failed.stale=rejected(host,()=>host.applyMove(move,ids));
 host.undo();
 assert.deepEqual(host.save(),before);
 assert.equal(host.history().redo,1);
 const archives=invalid(host,densityBytes);
 host.redo();
 assert.deepEqual(host.save(),moved);
 const reopened=crossOpen(moved);
 assert.deepEqual(reopened.save(),moved);
 return {targetId,ids,before:sha(before),redo:sha(moved),failed,archives};
}

// Seed 42 has two eastmost building centers at 85 and 86. Contact
// preserves membership. Crossing both then restoring the boundary must
// recover the previous district for each building, including nested links.
function settlements(api,host,crossOpen){
 const plan=host.view().plan,bytes=host.save();
 const owners=view=>api.nwStudioOwners(view.document.project.world);
 const original=owners(host.view()),[id]=original.towns.keys();
 const outline=plan.areas.find(a=>a.id===id).polygons;
 const boundary=x=>{
  const changed=structuredClone(outline);
  for(const p of changed[0].outer)if(p.x===106)p.x=x;
  return changed;
 };
 // Compare every plan value, preserving array order. A live reshaped
 // border and its reopened form can insert object keys in different order.
 const planDigest=value=>sha(JSON.stringify(value,(_,v)=>v&&typeof v==='object'&&!Array.isArray(v)
  ?Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v));
 const summarize=(draft,joined,left,count)=>{
  assert.deepEqual(draft.transfers,{joined,left});
  const fresh=crossOpen(draft.bytes).view();
  assert.deepEqual(fresh.document.project,JSON.parse(Buffer.from(draft.bytes)).project);
  const current=owners(fresh);
  assert.equal(current.members.size,count);
  if(count===8){
   assert.deepEqual(current.members,original.members);
   for(const key of original.members.keys())
    assert.equal(current.links.get(key).targetId,original.links.get(key).targetId);
  }
  const {savedAt,...document}=fresh.document;
  return {joined,left,count,preview:planDigest(draft.plan),document:sha(JSON.stringify(document)),members:[...current.members]};
 };
 const draft={bytes,plan,ownership:original,recipe:{width:720,height:560,regionPlan:{streetSeed:42,density:{0:0}}},
  summary:{buildings:{},parcels:{},regionPlan:{centers:[{x:0,y:0}]}}};
 const contact=api.nwStudioReshapeSettlement(draft,id,boundary(86));
 const smaller=api.nwStudioReshapeSettlement(draft,id,boundary(84));
 const restored=api.nwStudioReshapeSettlement(smaller,id,outline);
 assert.deepEqual(host.save(),bytes);
 return {contact:summarize(contact,0,0,8),smaller:summarize(smaller,0,2,6),restored:summarize(restored,2,0,8)};
}
module.exports={edit,settlements};
