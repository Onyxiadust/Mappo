'use strict';
const {pin,read}=require('./maps.cjs'),{select}=require('../rco06/rv4-select.cjs');
const {sha}=require('../rco01/common.cjs'),assert=require('node:assert/strict');
const [file,side]=process.argv.slice(2),input=pin(file,side),{prefix,suffix}=select(input).cuts;
const api=new Function(prefix+';return {nwCreateEditorHost,nwPrepareTerrainBands,nwCreateStructureMeter};'+suffix)();
const mem=()=>{global.gc();global.gc();return {...process.memoryUsage(),peakKiB:process.resourceUsage().maxRSS}};
for(const map of ['Trails','Aurelis','Crownreach']){
 const bytes=read(map),bands=JSON.parse(bytes).project.world.entities.filter(e=>e.kind==='terrainBand');
 let id=0;const h=api.nwCreateEditorHost({now:()=> '2026-12-26T12:00:00.000Z',entropy:()=>(++id).toString(16).padStart(32,'0')});
 let last;
 for(let pass=0;pass<12;pass++){
  const m=api.nwCreateStructureMeter(),t=performance.now();
  api.nwPrepareTerrainBands(bands,m);
  const terrain=performance.now()-t,work=m.snapshot().spent;
  h.open(bytes);
  const state=h.view(),hash=sha(JSON.stringify(state.document));
  if(pass)assert.equal(hash,last);last=hash;
  assert.equal(state.revision,pass+1);
  assert.equal(h.history().bytes,0);
  console.log(JSON.stringify({pin:input.sha256,side,map,pass,hash,terrain,work,live:mem()}));
 }
}
