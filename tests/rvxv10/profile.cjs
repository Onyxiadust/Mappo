'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const {script,sha}=require('../rco01/common.cjs');
const [file,cpu,coverage]=process.argv.slice(2);
const body=fs.readFileSync(file);
assert.equal(sha(body),require('./reference.json').sha256);
const {source}=script(body.toString());
const prof=JSON.parse(fs.readFileSync(cpu));
const nodes=new Map(prof.nodes.map(n=>[n.id,n])),up=new Map();
for(const n of prof.nodes)for(const id of n.children??[])up.set(id,n.id);
const lines=source.split('\n');
const stacks=prof.samples.map(id=>{
 const stack=new Set();
 for(;nodes.has(id);id=up.get(id)){
  const {functionName:name,lineNumber:line}=nodes.get(id).callFrame;
  if(name==='admit'&&!lines[line]?.includes('admit(doc,checkEditor)'))continue;
  stack.add(name);
 }
 return stack;
});
const worker=stacks.filter(s=>s.has('globalThis.onmessage'));
console.log('Worker samples',worker.length,'of',stacks.length);
for(const k of ['admit','nwValidateRelationships','nwValidateGeometry','nwStreetParcels','nwWorldBuildings','nwStreetLots','terraceFit','nwWildCountry','nwEvaluateScatter','nwEncodeNativeDocument']){
 const n=worker.filter(s=>s.has(k)).length;
 console.log('Inclusive samples',k,n,(n/worker.length*100).toFixed(1)+'%');
}
const programs=JSON.parse(fs.readFileSync(coverage)).result;
const funcs=programs.find(s=>s.functions.some(f=>f.functionName==='nwStreetLots')).functions;
for(const name of ['admit','nwEncodeNativeDocument','nwCreateEditorHost','nwValidateGeometry','nwValidateRelationships','nwEvaluateScatter','nwSurveyExtent','nwGeoSegment','nwGeoPointNearSegment','nwStreetLots','place','nwWorldBuildings','terraceFit','fits']){
 let matches=funcs.filter(f=>f.functionName===name);
 const bounds={place:'nwStreetLots',fits:'terraceFit',admit:'nwStartGeneration'}[name];
 if(bounds){
  const {startOffset,endOffset}=funcs.find(f=>f.functionName===bounds).ranges[0];
  matches=matches.filter(f=>f.ranges[0].startOffset>startOffset&&f.ranges[0].endOffset<endOffset);
 }
 assert.equal(matches.length,1,name);
 const range=matches[0].ranges[0];
 assert(source.slice(range.startOffset,range.startOffset+100).includes(name));
 console.log('Calls',bounds?bounds+'.'+name:name,range.count);
}
