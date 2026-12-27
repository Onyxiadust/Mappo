'use strict';
const {opened,sha}=require('../rco01/common.cjs'),{select}=require('../rco06/rv4-select.cjs');
const {assert,world,plateaus,convert,step}=require('../rviv10/common.cjs');
const fs=require('node:fs'),v8=require('node:v8');
function input(file,side){
 const r=opened(file);
 assert.equal(r.sha256,require(side==='A'?'../rviv11/reference.json':'./reference.json').sha256);return r;
}
function api(file,side,trace){
 const {prefix,suffix}=select(input(file,side)).cuts;
 const e=new Function((trace?trace(prefix):prefix)+'return {nwEnableStudioReuse,nwJoinWoodlands,nwEarthPreset,NW_ARCHITECT_DEFAULTS,nwWorldPreset,nwRegionRecipe,nwPlanTerrain,nwTerrainSteps,nwRegionalSteps,nwLocalStudioSteps,nwCreateEditorHost,nwCreateStructureMeter,nwCheckWorldBox,nwSettlementHomes,nwStudioOwners,nwRoadDefaults,nwEvaluateScatter,nwScatterShapeCircle,nwScatterDistance};'+suffix)();
 e.nwEnableStudioReuse();return e;
}
function drain(g){
 let t=performance.now(),p=g.next(),stages=[];
 while(!p.done){
  const [index,label]=p.value,start=performance.now();p=g.next();stages.push({index,label,ms:performance.now()-start});
 }
 return {ms:performance.now()-t,stages,result:p.value};
}
const doc=city=>JSON.parse(Buffer.from(city.bytes).toString());
const load=name=>v8.deserialize(fs.readFileSync('fixtures/'+name+'.bin'));
function request(source,town,seed,settings=null,preserve=false){
 const entity=[...source.ownership.towns].find(([id,i])=>i===town)?.[0];
 assert(entity);
 return {kind:'settlement',source,entity,seed,settings,preserve};
}
module.exports={input,api,world,plateaus,convert,step,doc,load,request,drain,assert,fs,sha,v8};
