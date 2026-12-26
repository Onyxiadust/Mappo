import test from 'node:test';
import assert from 'node:assert/strict';
import {nwCreateEditorHost as nwMountainHost} from '../src/native/engine/preview-host.js';

test('War on empty land | fill a coastal gap after charging for newly vacant land',async()=>{
 const {nwTownStage:nwStudioTown,nwStudioDefaults,nwReclaimDefaults,nwCheckStudioPreset}=await import('../src/native/preview-generation.js');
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

test('Riverlands | a dry waterfront neighborhood cannot jump across a river',async()=>{
 const {nwBankCensus}=await import('../src/native/waterfront.js');
 const water={kind:'waterBody',payload:{waterKind:'river',name:'Ford'},geometry:{polygons:[
  {outer:[{x:-3,y:-60},{x:3,y:-60},{x:3,y:60},{x:-3,y:60}],holes:[]}
 ]}};
 const home=(x,y)=>({kind:'building',payload:{functionalClass:'access-required'},geometry:{transform:{x,y}}});
 const entities=[water,home(-10,0),home(10,0),home(10,15)];
 assert.equal(nwBankCensus({entities}).joined,0);
 entities.push(home(10,-15));
 const r=nwBankCensus({entities});
 assert.equal(r.joined,3);assert.equal(r.wet,4);
 assert(r.districts[0].points.every(p=>p.x===10));
});

test('Riverlands | preserve valley access, bridge approaches and native archive replay',async()=>{
 const {nwTownStage:nwStudioTown,nwStudioDefaults,nwRiverlandsDefaults,nwCheckStudioPreset}=await import('../src/native/preview-generation.js');
 const {nwBankCensus}=await import('../src/native/waterfront.js');
 const p={...nwStudioDefaults(),formatVersion:57,townVersion:1,landscape:nwRiverlandsDefaults()};
 for(const riverlands of [false,1,undefined])assert.throws(()=>nwCheckStudioPreset({...p,landscape:{...p.landscape,riverlands}}));
 assert.throws(()=>nwCheckStudioPreset({...p,formatVersion:56}));
 const snapshot=JSON.stringify(p),city=nwStudioTown(p),s=city.settlers;
 assert.equal(JSON.stringify(p),snapshot);
 const h=nwMountainHost();h.open(city.bytes);
 const w=h.view().document.project.world,{before,after,moves}=s.riverlands;
 assert.deepEqual(nwBankCensus(w),after);
 assert(after.wet>=before.wet&&after.heads>=before.heads&&after.lakes>=before.lakes);
 assert(moves.length&&after.joined>before.joined);
 assert.equal(s.routes.homes,22);
 assert.equal(w.relations.filter(r=>r.kind==='access-binding').length,72);
 const other=nwMountainHost();other.open(h.save());assert.deepEqual(other.view().document.project.world,w);
});
