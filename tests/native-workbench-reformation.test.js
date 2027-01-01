import test from 'node:test';
import assert from 'node:assert/strict';
import {nwCreateEditorHost as nwMountainHost} from '../src/native/engine/preview-host.js';

test('Great reformation | rank finished coastal districts while retaining access and the brook',async()=>{
 const {nwTownStage:nwStudioTown,nwStudioDefaults,nwReformDefaults,nwCheckStudioPreset}=await import('../src/native/preview-generation.js');
 const p={...nwStudioDefaults(),formatVersion:53,townVersion:1,landscape:{...nwReformDefaults(),form:'coast',seed:43}};
 for(const reform of [false,1,undefined])assert.throws(()=>nwCheckStudioPreset({...p,landscape:{...p.landscape,reform}}));
 assert.throws(()=>nwCheckStudioPreset({...p,formatVersion:52}));
 const snapshot=JSON.stringify(p),city=nwStudioTown(p),s=city.settlers;
 assert.equal(JSON.stringify(p),snapshot);
 const {start,attempts,final,winner}=s.reformation;
 assert(attempts.length>0&&attempts.length<=2);
 assert.notEqual(winner,'Original');
 assert(final.value>start.value&&final.groups<start.groups&&final.largest>start.largest);
 assert(start.brook&&final.brook);
 const h=nwMountainHost();h.open(city.bytes);
 const w=h.view().document.project.world;
 assert.equal(w.relations.filter(r=>r.kind==='access-binding').length,72);
 assert.equal(s.routes.homes,22);
 assert.equal(w.entities.filter(e=>e.kind==='building'&&e.payload.functionalClass==='decorative').length,final.extras);
 const other=nwMountainHost();other.open(h.save());assert.deepEqual(other.view().document.project.world,w);
});
