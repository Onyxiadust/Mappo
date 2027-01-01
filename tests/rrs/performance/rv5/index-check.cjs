const fs=require('node:fs'),assert=require('node:assert/strict')
function app(file, optimized) {
 const script=fs.readFileSync(file,'utf8').split('<script>(function(){')[1].split('nwMountPreview();')[0];
 let extra='';
 if(optimized){
  const block=(start,end)=>{const a=script.indexOf(start),z=script.indexOf(end,a+start.length);assert(a>=0&&z>a);return script.slice(a,z)};
  extra=block(' const selectionLookups=new WeakMap',' function adminExisting(')+block(' const gripLookups=new WeakMap',' function areaHandles(view');
 }
 const shared='nwCreateEditorHost,nwCreateStructureMeter,nwCreateAuthority,nwInspectEntity,nwBoundaryHandleLayout'
 return new Function(script+'\n'+extra+'\nreturn {'+shared+(extra?',editorInspection,editorAuthority,lookupForView,handlePlan':'')+'}')()
}
const before=app(process.argv[2], false), after=app(process.argv[3], true);
let n=0,auth=0,layouts=0
for (const map of ['Old-Trails-RDA-15A','Westmarch-RV5-06','Bank-Fit-Bridges']){
 const host=after.nwCreateEditorHost();
 host.open(new Uint8Array(fs.readFileSync(require('node:path').join(__dirname,'..',map==='Bank-Fit-Bridges'?'.':'../fixtures',map+'.mappo.json'))));
 const view=host.view(),plan=view.plan,project=view.document.project,w=project.world;
 const prior=before.nwCreateAuthority(w);
 assert.equal(after.lookupForView(view),after.lookupForView(view))
 for (const [i,e] of w.entities.entries()){
  const id=e.id
  assert.deepEqual(after.editorInspection(view,id),before.nwInspectEntity(project,id))
  n++
  const current=after.editorAuthority(view)
  for(const action of ['translate','reshape','rotate','retire'])for(const actor of ['automated','manual']){
   const q={targetId:id,actor,action}
   assert.deepEqual(current.resolve(q),prior.resolve(q));auth++
  }
  if(i%3===0){
   const camera={x:15,y:-67,zoom:[.25,3,5,25][i%4]},args=[[id],camera,3840,997,null,e.geometry?.transform?.rotation||0]
   const a=before.nwBoundaryHandleLayout(plan,...args)
   const b=after.nwBoundaryHandleLayout(after.handlePlan(plan,id),...args)
   assert.deepEqual(a,b);layouts++
  }
 }
 // This is a separate transient view with the same entity IDs. Switching
 // versions and returning to the original must never inherit new policy.
 const id=w.entities.find(x=>x.kind==='building').id
 const q={actor:'manual',action:'translate',targetId:id}
 const changed={...w,policies:{rules:[],locks:[{targetId:id,aspect:'pose'}]}}
 const v2={document:{project:{world:changed}}}
 assert.notEqual(after.lookupForView(v2),after.lookupForView(view))
 const lock=after.editorAuthority(v2).resolve(q)
 assert.deepEqual(lock,before.nwCreateAuthority(changed).resolve(q));assert.equal(lock.allowed,false)
 assert.deepEqual(after.editorAuthority(view).resolve(q),prior.resolve(q))
 const m=before.nwCreateStructureMeter(),m2=after.nwCreateStructureMeter()
 before.nwCreateAuthority(changed,m).resolve(q);after.editorAuthority(v2,m2).resolve(q)
 assert.deepEqual(m.snapshot(),m2.snapshot())
 console.log('PASS',map,'inspection, permission decisions, isolated lock, meter and grips')
}
console.log('PASS',JSON.stringify({n,auth,layouts}))
