'use strict';
const {opened,sha}=require('../rco01/common.cjs');
const assert=require('node:assert/strict');
const plateaus=require('../batch04/plateaus.json');
function input(file,side){
 const r=opened(file);
 assert.equal(r.sha256,require(side==='A'?'../rviv09/reference.json':'./reference.json').sha256);
 return r;
}
function api(file,side){
 const {prefix,suffix}=require('../rco06/rv4-select.cjs').select(input(file,side)).cuts;
 return new Function(prefix+'return {nwEnableStudioReuse,nwEarthPreset,NW_ARCHITECT_DEFAULTS,nwWorldPreset,nwRegionRecipe,nwPlanTerrain,nwTerrainSteps,nwWaterways,nwMountainBands,nwTuningBase,nwWaterBase};'+suffix)();
}
function world(e){
 return {...e.nwEarthPreset(),formatVersion:28,wildBase:27,wild:{seed:42,cover:75,farms:48},stage:25,baseVersion:17,width:1200,height:960,
  water:{mode:'mixed',seed:42,width:12,count:0,lakes:0,coasts:0,shore:'natural',density:'moderate',locked:false},
  regionPlan:{town:'auto',count:0,pin:null,seed:42,locked:false,streetSeed:42,parcelSeed:42,buildingSeed:42,density:{0:100},architecture:{...e.NW_ARCHITECT_DEFAULTS,labels:true,share:35}}};
}
const convert=(e,p)=>e.nwPlanTerrain(e.nwRegionRecipe(p));
const dry=p=>{const {water,...q}=p;return {...q,formatVersion:15}};
function step(e,p,tune,cache,only=false){
 const g=e.nwTerrainSteps(p,tune,only,cache),stages=[];
 let a=g.next();
 while(!a.done){
  const label=a.value[1],t=performance.now();a=g.next();stages.push([label,performance.now()-t]);
 }
 return {city:a.value,stages};
}
module.exports={sha,assert,plateaus,world,convert,dry,input,api,step};
