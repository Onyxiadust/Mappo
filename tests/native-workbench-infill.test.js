import test from 'node:test';
import assert from 'node:assert/strict';
import {nwCreateEditorHost as nwMountainHost} from '../src/native/engine/preview-host.js';

test('War on empty land | fill a coastal gap after charging for newly vacant land',async()=>{
 const {nwStudioTown,nwStudioDefaults,nwReclaimDefaults,nwCheckStudioPreset}=await import('../src/native/preview-generation.js');
 const p={...nwStudioDefaults(),formatVersion:54,townVersion:1,landscape:{...nwReclaimDefaults(),form:'coast',seed:43}};
 for(const infillLand of [false,1,undefined])assert.throws(()=>nwCheckStudioPreset({...p,landscape:{...p.landscape,infillLand}}));
 assert.throws(()=>nwCheckStudioPreset({...p,formatVersion:53}));
 const snapshot=JSON.stringify(p),city=nwStudioTown(p),s=city.settlers;
 assert.equal(JSON.stringify(p),snapshot);
 const {cells,filled,opened,start,attempts}=s.landUse;
 assert.equal(s.reformation.winner,'New lane');
 assert.equal(filled,cells.filter(c=>c.empty&&c.covered).length);
 assert.equal(opened,cells.filter(c=>!c.empty&&!c.covered).length);
 assert(filled>opened&&opened>0&&attempts.length===2);
 assert(s.reformation.final.groups<=start.groups);
 assert(s.waterfront.contours.some(c=>c.kind==='infill'&&c.homes>0));
 const h=nwMountainHost();h.open(city.bytes);
 const w=h.view().document.project.world;
 assert.equal(w.relations.filter(r=>r.kind==='access-binding').length,72);
 assert.equal(s.routes.homes,22);
 const other=nwMountainHost();other.open(h.save());assert.deepEqual(other.view().document.project.world,w);
});
