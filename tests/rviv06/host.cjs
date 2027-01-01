'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),{opened,sha}=require('../rco01/common.cjs'),{select}=require('../rco06/rv4-select.cjs');
const [file,side,mode='score',n='10',...requested]=process.argv.slice(2);
const input=opened(file),pin=input.sha256;
assert.equal(pin,require(side==='A'?'../rviv05/reference.json':side==='H'?'./engine.json':'./reference.json').sha256);
const {prefix,suffix}=select(input).cuts;
const phase={},clock=(k,f)=>{const t=performance.now();try{return f()}finally{phase[k]=(phase[k]||0)+performance.now()-t}};
const names=['nwValidateRelationships','nwArchiveEnvelope','nwValidateCanvas','nwPaletteParseText','nwCanvasArchiveDelta','nwCanvasChanges','nwEncodeCityPaletteValue','nwPackFluentHistoryBytes'];
const probe=mode==='trace'?names.map(k=>'if(typeof '+k+'==="function"){const original='+k+';'+k+'=function(...args){return clock("'+k+'",()=>original(...args))}}').join('\n'):'';
const api=new Function('clock',prefix+probe+';return {nwCreateEditorHost,styledDecoration,nwEmptyCanvas};'+suffix)(clock);
const make=()=>{let i=0;return api.nwCreateEditorHost({now:()=> '2026-12-25T12:00:00.000Z',entropy:()=>(++i).toString(16).padStart(32,'0')})};
const maps={Small:()=>Buffer.from(JSON.stringify(require('../rviv05/cases.json').Small.doc)),Aurelis:()=>fs.readFileSync(__dirname+'/../rviv05/Aurelis.mappo.json'),Crownreach:()=>fs.readFileSync(__dirname+'/Crownreach.json')};
const digest=v=>sha(JSON.stringify(v));
for(const map of requested.length?requested:Object.keys(maps)){
 const h=make(),bytes=maps[map]();h.open(bytes);
 if(mode==="memory"){assert(global.gc);global.gc()}
 const start=h.view().document,base=start.canvas??api.nwEmptyCanvas(),prior=base.decorations||[];
 const log=row=>console.log(JSON.stringify({side,pin,map,mode,...row}));
 const mem=()=>{if(mode!=='memory')return;global.gc();return {...process.memoryUsage(),peakKiB:process.resourceUsage().maxRSS}};
 log({mem:mem(),sha:sha(bytes),count:prior.length,entities:start.project.world.entities.length});
 for(let i=0;i<+n;i++){
  for(const k of Object.keys(phase))delete phase[k];
  const {document:d,revision}=h.view(),rows=d.canvas?.decorations||[];
  const text=clock('place',()=>JSON.stringify({...base,decorations:[...rows,{...api.styledDecoration('bench',5*i,0,0,0),independent:true}]}));
  const r=clock('review',()=>h.previewCanvasAppearance({text,expectedRevision:revision}));
  assert.equal(h.view().document,d);
  clock('apply',()=>h.applyMove(r,[]));
  const snap={...phase},a=h.view(),work=h.attemptWork();
  assert.equal(a.revision,revision+1);assert.equal(a.document.project,start.project);
  assert.equal(a.document.canvas.decorations.length,prior.length+i+1);
  assert.deepEqual(a.document.canvas.decorations.slice(0,-1),rows);
  assert.deepEqual(a.document.canvas,r.canvasState);
  const history=h.history();assert(history.bytes<=history.byteLimit);
  log({mem:mem(),i,snap,total:snap.review+snap.apply,work:[work.review.spent,work.apply.spent],history,impact:r.appearance,hash:digest(a.document.canvas)});
 }
 const saved=h.save(),reader=make();reader.open(saved);
 assert.deepEqual(reader.view().document.canvas,h.view().document.canvas);
 const final=sha(saved);log({final,bytes:saved.byteLength,pass:true});
}
