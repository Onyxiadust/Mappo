'use strict';
const assert=require('node:assert/strict'),{pin,read}=require('./maps.cjs'),{select}=require('../rco06/rv4-select.cjs'),{sha}=require('../rco01/common.cjs');
const [file,side]=process.argv.slice(2),input=pin(file,side),{prefix,suffix}=select(input).cuts;
let start,transition,inStage,trace,fault;
function enter(fn,name){
 return function(...args){
  const span={name,stage:inStage,offset:performance.now()-start};
  trace.push(span);
  if(fault===name&&inStage)throw Error('Injected '+name);
  try{return fn(...args)}finally{span.ms=performance.now()-start-span.offset}
 };
}
const names=['nwDecodeNativeDocument','nwArchiveParse','nwValidateRelationships','nwRenderPlan','nwPlantTrees','nwEncodeNativeDocument','surveyParcelYards'];
const hooks=names.map(n=>n+'=enter('+n+',"'+n+'");').join('\n');
const api=new Function('enter',prefix+hooks+';return {nwCreateEditorHost,nwPrepareTerrainBands,nwCreateStructureMeter};'+suffix)(enter);
let id=0;
const create=()=>api.nwCreateEditorHost({now:()=> '2026-12-26T12:00:00.000Z',entropy:()=>{
 transition=performance.now()-start;inStage=true;return (++id).toString(16).padStart(32,'0');
}});
const log=d=>console.log(JSON.stringify({pin:input.sha256,side,...d}));
function begin(){trace=[];transition=null;inStage=false;start=performance.now();}
for(const map of ['Trails','Aurelis','Crownreach','Small']){
 begin();const host=create(),bytes=read(map);
 for(const pass of ['first','reopen']){
  begin();const view=host.open(bytes),ms=performance.now()-start;
  assert(transition>0);assert(trace.some(r=>r.name==='nwRenderPlan'&&r.stage));
  assert(trace.some(r=>r.name==='nwValidateRelationships'&&!r.stage));
  assert(trace.some(r=>r.name==='nwValidateRelationships'&&r.stage));
  const rows=view.document.project.world.entities.filter(e=>e.kind==='terrainBand');
  const meter=api.nwCreateStructureMeter(),t=performance.now();
  api.nwPrepareTerrainBands(rows,meter);
  const terrain=performance.now()-t;
  log({map,pass,ms,transition,replacement:ms-transition,terrain,work:meter.snapshot(),trace,hash:sha(JSON.stringify(view.document))});
 }
}
const h=create();begin();h.open(read('Small'));
const base=h.view(),initial=sha(h.save());
for(const name of ['nwValidateRelationships','nwRenderPlan']){
 fault=name;begin();assert.throws(()=>h.open(read('Trails')),new RegExp('Injected '+name));fault=null;
 assert.equal(h.view(),base);assert.equal(sha(h.save()),initial);log({error:name,preserved:initial});
}
begin();h.open(read('Trails'));assert.equal(h.view().revision,base.revision+1);log({pass:true});
