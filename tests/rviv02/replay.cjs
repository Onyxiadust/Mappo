// Compare real host transactions from two trusted offline artifacts.
// Run with --expose-internals for the repository's pinned parser.
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {opened,sha}=require('../rco01/common.cjs'),{select}=require('../rco06/rv4-select.cjs');
const [oldFile,newFile,mode='verify',...selected]=process.argv.slice(2);
function load(file,pin){
 const input=opened(file);assert.equal(input.sha256,pin);
 const {prefix,suffix}=select(input).cuts;
 return new Function(prefix+'return {nwCreateEditorHost,observeAcceleration};'+suffix)();
}
const apis=[load(oldFile,require('../rviv01/reference.json').sha256),load(newFile,require('./reference.json').sha256)];
const names={Fernford:'Fernford-RDA-20',West:'Westmarch-RV5-06',Old:'Old-Trails-RDA-15A'};
const input=k=>fs.readFileSync(names[k]?path.resolve(__dirname,'../rrs/fixtures/'+names[k]+'.mappo.json'):process.env['RVIV_'+k.toUpperCase()]);
const log=x=>console.log(JSON.stringify(x)),digest=x=>sha(Buffer.from(JSON.stringify(x)));
function create(api){
 let index=0;
 return api.nwCreateEditorHost({now:()=> '2026-12-25T12:00:00.000Z',entropy:()=>(++index).toString(16).padStart(32,'0')});
}
const view=h=>h.view().document.project;
// History reconstructs record properties in a different insertion order.
// Compare values to the endpoint, and also compare the raw order between builds.
const canonical=x=>sha(Buffer.from(JSON.stringify(x,(_,v)=>v&&typeof v==='object'&&!Array.isArray(v)?
 Object.fromEntries(Object.entries(v).sort(([a],[b])=>a<b?-1:a>b?1:0)):v)));
const original=h=>({document:canonical(h.view().document),raw:digest(h.view().document),plan:digest(h.view().plan),revision:h.view().revision,
 session:h.view().session,history:h.history(),saved:sha(h.save())});
function sorted(h){
 const p=structuredClone(view(h));
 for(const k of ['entities','relations'])p.world[k].sort((a,b)=>a.id.localeCompare(b.id));
 return p;
}
function exercise(api,map,source,operation){
 const h=create(api);
 if(source)h.open(source);else h.generate({preset:'small',seed:42,name:'Audit'});
 const entity=view(h).world.entities.find(e=>e.kind==='building'&&!e.payload.label);
 const targetId=entity.id,prior=original(h),steps=[prior];
 const plan=i=>operation==='building-label'?{operation,targetId,label:'Market '+i}:
  {operation,targetId,height:(entity.payload.height===11?13:11)+i};
 function edit(i){
  const r=h.previewLand(plan(i));h.applyMove(r,r.effects.map(e=>e.id));
  const now=original(h);
  assert.notEqual(now.saved,prior.saved);assert.equal(now.history.redo,0);
  assert.equal(now.history.undo,1);
  steps.push(now);
 }
 function replay(key,expected,inject){
  const before=h.view(),hist=h.history();
  if(inject){
   let passes=0;
   assert.throws(()=>api.observeAcceleration(()=>h[key](),{fault(kind,m){
    if(kind==='full-geometry'&&++passes===2)m.spend(m.snapshot().remaining+1);
   }}),e=>e.diagnostic?.code==='RESOURCE_EXHAUSTED');
   assert.equal(passes,2);assert.equal(h.view(),before);assert.deepEqual(h.history(),hist);
   assert.equal(h.historyWork().success,false);assert.equal(original(h).saved,steps.at(-1).saved);
  }
  const {rows}=api.observeAcceleration(()=>h[key]());
  const work=h.historyWork();
  assert(work.success);
  assert.deepEqual(work.scopes.slice(0,2).map(r=>r.kind),['stored-expected','stored-target']);
  const actual=original(h);
  for(const k of ['saved','plan','document'])assert.equal(actual[k],expected[k],map+' '+key+' '+k);
  const count=rows=>rows.reduce((n,r)=>n+r.calls,0);
  const calls=kind=>count(rows.filter(r=>r.kind===kind));
  assert.equal(calls('full-geometry'),2);
  steps.push({...actual,work,counts:{proof:calls('full-geometry'),polygons:calls('polygon-check')},rows});
 }
 edit(0);replay('undo',prior,true);replay('redo',steps[1],true);replay('undo',prior,false);edit(1);
 assert.throws(()=>h.redo(),e=>e.diagnostic?.code==='INVALID_INPUT');
 assert.deepEqual(original(h),steps.at(-1));
 const reader=create(api);reader.open(h.save());assert.deepEqual(sorted(reader),sorted(h));
 assert.equal(reader.history().undo,0);assert.equal(reader.history().redo,0);
 for(let i=0;i<steps.length;i++){
  assert.equal(steps[i].revision,prior.revision+i);assert.equal(steps[i].session,prior.session);
 }
 return steps;
}
const maps=selected.length?selected:['West','Fernford','Small'];
for(const map of maps){
 const source=map==='Small'?null:input(map);
 if(mode==='verify'){
  for(const operation of ['building-label','building-height']){
   const pair=apis.map(api=>exercise(api,map,source,operation));
   const clean=s=>s.map(({rows,counts,...r})=>r);
   assert.deepEqual(clean(pair[0]),clean(pair[1]));
   const n=source?JSON.parse(source).project.world.entities.filter(e=>e.kind==='terrainBand').length:0;
   if(n)for(const i of [2,3,4])assert.equal(pair[0][i].counts.polygons-pair[1][i].counts.polygons,n);
   log({pass:true,map,operation,source:source?sha(source):'small 42',pair});
  }
 }else{
  const hosts=apis.map(api=>{
   const h=create(api);
   if(source)h.open(source);else h.generate({preset:'small',seed:42,name:'Audit'});
   const targetId=view(h).world.entities.find(e=>e.kind==='building'&&!e.payload.label).id;
   h.applyMove(h.previewLand({operation:'building-label',targetId,label:'Market'}),[targetId]);return h;
  });
  for(let i=0;i<=10;i++){
   const pair=[];
   for(const j of (i%2===0)===(mode==='A')?[0,1]:[1,0]){
    const h=hosts[j],times={},work={};
    for(const k of ['undo','redo']){
     const start=performance.now();h[k]();times[k]=performance.now()-start;
     work[k]=h.historyWork();
    }
    pair[j]=work;log({map,i,side:j?'B':'A',times,work});
   }
   assert.deepEqual(pair[1],pair[0]);
  }
  log({pass:true,map,mode});
 }
}
