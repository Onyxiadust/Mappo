'use strict';
// Exercise the exact choice of clearance calculation. Simulate a display
// survey replacing the last private survey before the next open.
const assert=require('node:assert/strict'),{pin,read}=require('./maps.cjs'),{select}=require('../rco06/rv4-select.cjs');
const [file,side]=process.argv.slice(2),input=pin(file,side),{prefix,suffix}=select(input).cuts;
let calls=[];
const api=new Function('observe',prefix+`
 createPlacementSpace=observe(createPlacementSpace);
 return {nwCreateEditorHost,clear(){lastYardSurvey=null;}};`+suffix)(fn=>function(...args){calls.push(args[2]===true);return fn(...args)});
let i=0;
const h=api.nwCreateEditorHost({now:()=> '2026-12-26T12:00:00.000Z',entropy:()=>(++i).toString(16).padStart(32,'0')});
const original=read('Trails');
const change=f=>{const d=JSON.parse(original);f(d);return Buffer.from(JSON.stringify(d))};
const changed=change(d=>d.project.world.name='Changed, same document');
const other=change(d=>d.documentId='d:aaaaaaaaaaabbbbbbbbbbbcccccccccc');
const invalid=change(d=>{const rows=d.project.world.entities.filter(e=>e.kind==='terrainBand');rows[0].payload.parentId=rows[0].id;});
function run(action,bytes,fresh,check=false){
 const v=h.view();api.clear();calls=[];
 if(action==='invalid'){
  assert.throws(()=>h.open(bytes));assert.equal(v,h.view());assert.deepEqual(calls,[]);
 }else{
  if(check){h.checkArchive(bytes);assert.equal(v,h.view())}
  else{h.open(bytes);assert.notEqual(v,h.view());assert.equal(h.view().document.project.world.name,JSON.parse(bytes).project.world.name)}
  assert.deepEqual(calls,[side==='B'&&fresh]);
 }
 console.log(JSON.stringify({pin:input.sha256,side,action,calls,pass:true}));
}
h.open(read('Small'));
run('preflight',original,true,true);run('different',original,true);
run('same',original,false);run('altered',changed,false);run('invalid',invalid,false);
run('other identity',other,true);run('return',original,true);
