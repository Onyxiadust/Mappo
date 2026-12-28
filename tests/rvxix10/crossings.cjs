'use strict';
// Exercise the shipped engine in an isolated realm. Exercise the local
// candidate alongside independent full water admission.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const {sha,script}=require('../rco01/common.cjs');
const [file,mapFile]=process.argv.slice(2),body=fs.readFileSync(file);
assert.equal(sha(body),require('./reference.json').sha256);
globalThis.postMessage=()=>{};
vm.runInThisContext('globalThis.DedicatedWorkerGlobalScope=Object;'+script(body.toString()).source.replace('async function nwMountPreview(',
 'globalThis.engine={nwCompleteAutomaticBridges,nwStageBridgeWater,nwNormalizeBridgeIntent,nwReserveBridge,nwBuildBridge,nwVerifyBridgeDelta,nwCreateStructureMeter,nwLedgerMeasure,nwValidateWaterPhysical};async function nwMountPreview('));
const {nwNormalizeBridgeIntent:normalize,nwReserveBridge:reserve,nwBuildBridge:build,nwVerifyBridgeDelta:verify,nwCreateStructureMeter:meter,nwLedgerMeasure:ledger,nwValidateWaterPhysical:physical}=globalThis.engine;
const base=JSON.parse(fs.readFileSync(mapFile)).project;
base.world.entities=[];base.world.relations=[];
const counts={};
ledger.watch={begin(){},count(k,n=1){counts[k]=(counts[k]||0)+n}};
function run(p,edit){
 const source=JSON.stringify(p);
 const i=normalize({operation:'automatic-crossing',edit},meter()),res=reserve(p,i,meter());
 const r=build(p,i,res,meter());
 verify(p,r.project,i,res,r.effects,meter());
 physical(r.project,meter());
 if(edit.operation==='container-reshape'){
  const staged=engine.nwStageBridgeWater(p,i.edit,meter());
  // Reconstruct all stationary records so identity cannot qualify. Force
  // the full scan without passing any results from the optimized run.
  const broad=engine.nwCompleteAutomaticBridges(structuredClone(staged),i,meter(),null,p);
  assert.deepEqual(broad.project,r.project);
  assert.deepEqual(broad.reservation,res);
  assert.deepEqual(broad.effects,r.effects);
 }
 assert.equal(JSON.stringify(p),source);
 return {...r,i,res};
}
const pts=(...pairs)=>pairs.map(([x,y])=>({x,y}));
const path=(x,y)=>({operation:'path-create',width:1,points:pts([x,y],[x+100,y])});
const bank=pts([30,-8],[40,-8],[40,8],[30,8]);
const polygons=outer=>[{outer,holes:[]}];
const water=run(base,{operation:'container-create',containerKind:'waterBody',waterKind:'river',polygons:polygons(bank),name:'Stream'});
const id=water.effects[0].id;
const change=outer=>({operation:'container-reshape',targetId:id,polygons:polygons(outer)});
const dry=run(water.project,path(0,14));
const remote=run(dry.project,path(0,60));
const expand=structuredClone(bank);expand[2].y=36;
const crossed=run(remote.project,change(expand));
assert(crossed.effects.some(e=>e.kind==='bridgeSpan'&&e.action==='create'));
const deck=crossed.project.world.entities.find(e=>e.kind==='bridgeSpan');
const refit=structuredClone(expand);refit[2].x=52;
const longer=run(crossed.project,change(refit));
assert(longer.effects.some(e=>e.id===deck.id&&e.action==='reshape'));
const retired=run(longer.project,change(bank));
assert(retired.effects.some(e=>e.id===deck.id&&e.action==='retire'));
const first=structuredClone(bank);first[0].x-=4;
run(remote.project,change(first));
const inserted=structuredClone(first);inserted.splice(1,0,{x:35,y:-10});
run(remote.project,change(inserted));
const holed=structuredClone(water.project);
holed.world.entities[0].geometry.polygons[0].holes=[pts([32,-2],[32,2],[36,2],[36,-2])];
physical(holed,meter());
const island=structuredClone(holed.world.entities[0].geometry.polygons);
island[0].holes[0][0].x+=.25;
run(holed,{...change(bank),polygons:island});
assert.throws(()=>run(remote.project,change(pts([30,-8],[40,8],[30,8],[40,-8]))));
assert.throws(()=>verify(remote.project,crossed.project,crossed.i,crossed.res,crossed.effects.slice(1),meter()),e=>e.diagnostic?.code==='INTERNAL_VERIFICATION_DEFECT');
const tampered=structuredClone(crossed.project);
tampered.world.entities.find(e=>e.id===deck.id).payload.deckWidth+=1;
assert.throws(()=>verify(remote.project,tampered,crossed.i,crossed.res,crossed.effects,meter()),e=>e.diagnostic?.code==='INTERNAL_VERIFICATION_DEFECT');
assert.throws(()=>reserve(remote.project,crossed.i,meter(1)),e=>e.diagnostic?.code==='RESOURCE_EXHAUSTED');
assert(counts.riverLocal&&counts.riverBroad&&counts.riverChecked&&counts.riverSkipped);
console.log('PASS create, refit, retire, closing edge, topology, invalid geometry, altered effects and deck, meter',counts);
