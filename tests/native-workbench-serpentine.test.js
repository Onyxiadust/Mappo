import test from 'node:test';
import assert from 'node:assert/strict';
import {nwCreateEditorHost as nwMountainHost} from '../src/native/engine/preview-host.js';

test('Serpentine roads | bend coastal approaches with unchanged crossings and bound doors',async()=>{
 const {nwTownStage:nwStudioTown,nwStudioDefaults,nwSerpentineDefaults,nwCheckStudioPreset}=await import('../src/native/preview-generation.js');
 const p={...nwStudioDefaults(),formatVersion:56,townVersion:1,landscape:{...nwSerpentineDefaults(),form:'coast',seed:43}};
 for(const serpentine of [false,1,undefined])assert.throws(()=>nwCheckStudioPreset({...p,landscape:{...p.landscape,serpentine}}));
 assert.throws(()=>nwCheckStudioPreset({...p,formatVersion:55}));
 const snapshot=JSON.stringify(p),city=nwStudioTown(p),s=city.settlers;
 assert.equal(JSON.stringify(p),snapshot);
 const h=nwMountainHost();h.open(city.bytes);
 const w=h.view().document.project.world;
 const roads=new Map(w.entities.filter(e=>e.kind==='road').map(e=>[e.id,e]));
 const spans=new Set(w.entities.filter(e=>e.kind==='bridgeSpan').flatMap(e=>e.geometry.intervals.map(i=>i.carrierId)));
 const changes=s.bends.changes;
 assert(changes.length>=3&&changes.some(c=>c.stations>0));
 for(const c of changes){
  assert(!spans.has(c.road)&&c.after>c.before);
  assert.deepEqual(roads.get(c.road).geometry.interior,c.line.slice(1,-1));
 }
 assert.equal(w.relations.filter(r=>r.kind==='access-binding').length,72);
 assert.equal(s.routes.homes,22);
 const other=nwMountainHost();other.open(h.save());assert.deepEqual(other.view().document.project.world,w);
});
