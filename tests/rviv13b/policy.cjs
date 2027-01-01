'use strict';
const {assert,fixtures,idle,sha}=require('./common.cjs');

// Independent oracle over the admitted document, outside timed interactions.
function expected(w,id){
 if(!id)return [];
 return [w.entities.find(e=>e.id===id),...w.relations.filter(r=>r.sourceId===id||r.targetId===id)]
  .map(e=>[e.id,e.kind+' · '+e.id.split(':').at(-1)]);
}
module.exports=async function checkPolicy(p,doc,t,order,side){
 const w=doc.project.world,region=t.id.replace(/:\d+$/,':6149');
 const control=await p.evaluateHandle(()=>el('policy-target'));
 await p.evaluate(s=>{
  window.replacements=[];window.policyEvents=[];
  for(const k of ['input','change'])s.addEventListener(k,()=>policyEvents.push([k,s.value]));
  const original=s.replaceChildren;
  s.replaceChildren=function(...opts){
   const before=this.length,prior=this.selectedIndex;
   const start=performance.now();
   original.apply(this,opts);
   const elapsed=performance.now()-start;
   replacements.push({before,prior,after:this.length,index:this.selectedIndex,elapsed});
  };
 },control);
 async function check(world,id){
  const r=await p.evaluate(s=>({
   same:s===el('policy-target'),rows:Array.from(s.options,o=>[o.value,o.textContent]),
   selected:s.value,index:s.selectedIndex,entity:el('entity').value,
   status:el('policy-result').textContent,focus:document.activeElement.id,
   rule:el('policy-rule').disabled,lock:el('policy-lock').disabled
  }),control);
  assert(r.same);assert.equal(r.entity,id);assert.equal(r.index,id?0:-1);assert.equal(r.selected,id);
  assert.deepEqual(r.rows,expected(world,id));
  assert.equal(r.rule,!id);assert.equal(r.lock,!id);
  if(id)assert.match(r.status,/^(Eligible|Denied) · /);else assert.equal(r.status,'Select an entity or relationship');
  const {rows,...state}=r;
  return {...state,count:rows.length,digest:sha(Buffer.from(JSON.stringify(rows)))};
 }
 const choose=async (key,value)=>p.evaluate(([k,v])=>{
  const s=el(k);s.value=v;if(s.value!==v)throw Error('missing option '+v);
  s.dispatchEvent(new Event('change',{bubbles:true}));
 },[key,value]);
 const cycle=[];
 for(const [kind,suffix] of order){
  const id=t.id.replace(/:\d+$/,':'+suffix);
  await p.keyboard.press('c');await p.evaluate(()=>frames());
  const state=await check(w,id);assert.equal(state.focus,'nw-map');
  if(suffix===19271||suffix===6149)state.canvas=sha(Buffer.from(await p.evaluate(()=>el('map').toDataURL())));
  cycle.push({kind,...state});
 }
 const replace=await p.evaluate(()=>replacements.slice());
 const large=replace.find(r=>r.before===1834&&r.after===6);
 assert(large);assert.equal(large.prior,side==='B'?-1:0);assert.equal(large.index,0);
 assert.deepEqual(await p.evaluate(()=>policyEvents),[]);
 await choose('entity',region);
 const rel=expected(w,region).at(-1)[0];
 await choose('policy-target',rel);
 assert.equal(await p.evaluate(()=>el('policy-target').value),rel);
 await choose('entity',t.id);await check(w,t.id);
 await choose('entity','');await check(w,'');
 assert.deepEqual(await p.evaluate(()=>policyEvents),[['change',rel]]);
 const small=JSON.parse(fixtures('Small')),sw=small.project.world;
 const id=sw.entities.find(e=>e.kind==='building'&&expected(sw,e.id).length>1).id;
 sw.policies.rules.push({targetId:id,actor:'manual',action:'translate',decision:'deny'});
 await p.evaluate(text=>Mappo.world.importArchive({text,replace:true}),JSON.stringify(small));
 await idle(p);await check(sw,'');
 await choose('entity',id);const denied=await check(sw,id);assert.match(denied.status,/^Denied/);
 await choose('policy-target',expected(sw,id)[1][0]);
 const relation=await p.evaluate(()=>el('policy-result').textContent);
 assert.match(relation,/^Eligible/);
 await choose('policy-target',id);
 assert.equal(await p.evaluate(()=>el('policy-result').textContent),denied.status);
 await choose('policy-action','rotate');
 const rotated=await p.evaluate(()=>el('policy-result').textContent);assert.match(rotated,/^Eligible/);
 await choose('policy-action','translate');
 assert.equal(await p.evaluate(()=>el('policy-result').textContent),denied.status);
 assert.deepEqual(await p.evaluate(()=>Mappo.world.getSnapshot().project),small.project);
 assert.equal(await p.evaluate(()=>Mappo.world.getEntity('missing')),null);
 const ref=await p.evaluate(()=>Mappo.edit.vertexReference());
 sw.policies.rules.length=0;
 await p.evaluate(text=>Mappo.world.importArchive({text,replace:true}),JSON.stringify(small));
 await idle(p);await choose('entity',id);const fresh=await check(sw,id);assert.match(fresh.status,/^Eligible/);
 const stale=await p.evaluate(ref=>{
  try{Mappo.edit.preview({operation:'frontage'},ref)}catch(e){return e.message}
 },ref);
 assert.match(stale,/stale/);
 assert.deepEqual(await p.evaluate(()=>Mappo.world.getSnapshot().project),small.project);
 await control.dispose();
 console.log(JSON.stringify({policy:true,cycle,replace,rel,denied,relation,rotated,fresh,stale}));
};
