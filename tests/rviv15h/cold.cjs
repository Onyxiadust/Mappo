// Count weak entries reachable by the current immutable roster. This probe
// runs only after timing and does not instrument product code.
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
const {opened}=require('../rco01/common.cjs'),{select}=require('../rco06/rv4-select.cjs');
const raw=opened(process.argv[2]);assert.equal(raw.sha256,require('./reference.json').sha256);
const {prefix,suffix}=select(raw).cuts;
const {nwCreateEditorHost,nwLabelShapes,nwLabelSpatial,nwLabelRecordsByRole,nwLabelPolygons}=Function(prefix+'return {nwCreateEditorHost,nwLabelShapes,nwLabelSpatial,nwLabelRecordsByRole,nwLabelPolygons};'+suffix)();
const fixture=fs.readFileSync(require.resolve('../rrs/fixtures/Westmarch-RV5-06.mappo.json'));
let n=0;
const h=nwCreateEditorHost({now:()=> '2026-12-26T12:00:00.000Z',entropy:()=> String(++n).padStart(32,'0')});
const world=()=>h.view().document.project.world;
const counts=()=>{
 const w=world(),roles={};
 for(const role of Object.keys(nwLabelShapes)){
  const t=nwLabelShapes[role],s=nwLabelSpatial[role].get(w.relations);
  roles[role]={shapes:w.entities.filter(e=>t.has(e.geometry)).length,relations:w.relations.filter(r=>t.has(r)).length,
   pairs:s?.pairs?.work??0,support:s?.support??0};
 }
 console.log(JSON.stringify(roles));return roles;
};
const empty=()=>{for(const row of Object.values(counts()))assert.deepEqual(row,{shapes:0,relations:0,pairs:0,support:0})};
function recordCounts(active){
 const w=world(),totals={};
 for(const [role,table] of Object.entries(nwLabelRecordsByRole)){
  const entities=w.entities.filter(e=>table.has(e)).length;
  const relations=w.relations.filter(r=>table.has(r)).length;
  totals[role]={entities,relations};
  if(active){
   assert(entities>=w.entities.length-1&&entities<=w.entities.length);
   assert.equal(relations,role==='preparation'?w.relations.length:0);
  }else assert.equal(entities+relations,0);
 }
 const polygons={};
 for(const [role,tables] of Object.entries(nwLabelPolygons)){
  const source=w.entities.filter(e=>tables.source.has(e.geometry.polygons)).length;
  const transformed=w.entities.filter(e=>tables.world.has(e.geometry)).length;
  const terrain=w.entities.filter(e=>tables.terrain.has(e.geometry.polygons)).length;
  polygons[role]={source,transformed,terrain};
  if(!active)assert.equal(source+transformed+terrain,0);
 }
 if(active){
  assert(polygons.reconstructed.source>0&&polygons.reconstructed.transformed>0);
  assert(polygons.original.source>0);
  assert.equal(polygons.proposed.terrain,w.entities.filter(e=>e.kind==='terrainBand').length);
 }
 console.log(JSON.stringify({records:totals,polygons}));return {totals,polygons};
}
h.open(fixture);empty();recordCounts(false);
const targetId=world().entities.find(e=>e.kind==='building'&&!e.payload.label).id;
const request={operation:'building-label',targetId};
function edit(label){const r=h.previewLand({...request,label});h.applyMove(r,[targetId]);return counts()}
const first=edit('Birch 1'),initial=recordCounts(true),second=edit('Birch 2');
assert.deepEqual(recordCounts(true),initial);
for(const r of ['proposed','reconstructed']){
 assert(first[r].shapes>0&&first[r].relations>0&&first[r].pairs>0&&first[r].support>0);
 assert.deepEqual(second[r],first[r]);
}
assert.equal(first.original.shapes,0);
assert.equal(first.original.relations,0);
assert(first.original.pairs>0&&first.original.support>0);
assert.deepEqual(first.original,second.original);
h.open(fixture);empty();recordCounts(false);
console.log('PASS first edit populated separate tables, same-target work stayed bounded, replacement began empty');
