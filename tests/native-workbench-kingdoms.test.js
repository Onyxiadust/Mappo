import test from 'node:test';
import assert from 'node:assert/strict';
import {nwCreateEditorHost as nwMountainHost} from '../src/native/engine/preview-host.js';

test('Mountain kingdoms | develop consecutive bands below a settled alpine summit',async()=>{
 const {nwTownStage:nwStudioTown,nwStudioDefaults,nwKingdomDefaults,nwCheckStudioPreset,nwFitWildValley}=await import('../src/native/preview-generation.js');
 const p={...nwStudioDefaults(),seed:80,formatVersion:55,townVersion:1,landscape:{...nwKingdomDefaults(),form:'alpine',seed:80,hillside:10,summit:50}};
 Object.assign(p.landscape,nwFitWildValley(p));
 for(const kingdoms of [false,1,undefined])assert.throws(()=>nwCheckStudioPreset({...p,landscape:{...p.landscape,kingdoms}}));
 assert.throws(()=>nwCheckStudioPreset({...p,formatVersion:54}));
 const snapshot=JSON.stringify(p),city=nwStudioTown(p),s=city.settlers;
 assert.equal(JSON.stringify(p),snapshot);
 const {start,final,winner}=s.kingdom;
 assert.equal(winner,'Crown terraces');assert.equal(start.depth,1);assert.equal(final.depth,3);
 assert.equal(final.linked,43);assert.equal(final.crowns,36);assert.equal(s.routes.homes,43);
 const h=nwMountainHost();h.open(city.bytes);
 const w=h.view().document.project.world;
 const occupied=new Set(s.districts.map(d=>d.support));
 const parent=new Map(w.entities.filter(e=>e.kind==='terrainBand').map(e=>[e.id,e.payload.parentId]));
 for(const d of s.districts.filter(d=>d.kind==='summit'))assert(occupied.has(parent.get(d.support)));
 assert.equal(w.relations.filter(r=>r.kind==='access-binding').length,72);
 const other=nwMountainHost();other.open(h.save());assert.deepEqual(other.view().document.project.world,w);
});
