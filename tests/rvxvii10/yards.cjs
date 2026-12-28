'use strict';
const {script,sha}=require('../rco01/common.cjs'),fs=require('node:fs'),assert=require('node:assert/strict');
const [file,mode='candidate']=process.argv.slice(2);
const body=fs.readFileSync(file);
assert.equal(sha(body),require(mode==='baseline'?'../rvxvi10/reference.json':'./reference.json').sha256);
let seq=0,reply;
globalThis.DedicatedWorkerGlobalScope=Object;
globalThis.postMessage=data=>{if(!data.stage)reply=structuredClone(data)};
require('node:vm').runInThisContext(script(body.toString()).source.replace("async function nwMountPreview(","globalThis.r={nwScatterPresentation,nwPlantTrees,nwRenderPlan,decoratedWorld,yardSurveyKey,yardModel,nwWoodSets,NW_SCATTER_DOMAIN};async function nwMountPreview("));
assert(reply?.ready);
function run(request,measure=true){
 const start=performance.now();reply=null;
 globalThis.onmessage({data:{id:++seq,request:structuredClone(request),measure}});
 if(reply?.error)throw Error(reply.error);
 const {result,metrics}=reply;
 if(!measure)assert(!metrics);
 return {result,metrics,ms:Math.round(performance.now()-start)};
}
const p=structuredClone(require('../rdensity01/world.json'));
const {stage,baseVersion,regionPlan,wildBase,wild,...rest}=p;
const terrain=()=>run({kind:'terrain',recipe:{...rest,formatVersion:baseVersion},tune:{}},false).result;
const base=terrain();
const generate=(cover,token=1,source=base)=>run({kind:'regional',source,recipe:{...p,wild:{...wild,cover}},token,tune:{}});
const v8=require('node:v8');
const ref=process.argv[4];
assert(ref,'use a temporary output prefix');
const scene=mode==='baseline'?generate(75).result:v8.deserialize(fs.readFileSync(ref+'.scene'));
if(mode==='baseline')fs.writeFileSync(ref+'.scene',v8.serialize(scene));
const {nwScatterPresentation,nwPlantTrees,nwRenderPlan,decoratedWorld,yardSurveyKey,yardModel,nwWoodSets,NW_SCATTER_DOMAIN}=r;
const density=70, project=scene.wilderness.project, palette=scene.wilderness.palette, scatter={format:'mappo-scatter-state',formatVersion:1,requiredDomains:[NW_SCATTER_DOMAIN],sources:scene.wilderness.sources},canvas={...scene.propertyCanvas,decorationDensity:density};
const probes={lots:new Map(),remaining:131072,record:true},presentation={};
console.time('plant');
const planted=nwPlantTrees({scatter,canvas,project,palette},null,false,{studio:true,preview:true,probes,presentation});
probes.record=false;
const {instances}=nwScatterPresentation(planted.scatter,project,palette,planted.canvas.decorations,presentation);
console.timeEnd('plant');
console.time('yard');
const result=yardModel(scene.plan,project,scatter,instances,planted.canvas,true,probes);
console.timeEnd('yard');
const dump=model=>sha(Buffer.from(JSON.stringify([[...model.lots],model.items])));
console.time('decorate');
const bytes=decoratedWorld(scene.bytes,density,{bounds:scene.recipe});
console.timeEnd('decorate');
const doc=JSON.parse(new TextDecoder().decode(bytes));
const actual=nwScatterPresentation(doc.scatter,doc.project,doc.palette,doc.canvas.decorations).instances;
const afterPlan=nwRenderPlan(doc.project);
const hint=structuredClone(result.hint);
if(hint){
 yardModel.pending=hint;
}
console.time('editor');
const accepted=yardModel(afterPlan,doc.project,doc.scatter,actual,doc.canvas);
console.timeEnd('editor');
if(hint){
 assert.equal(yardModel.pending,null);
 console.log('PASS exact handoff',probes.lots.size,131072-probes.remaining,v8.serialize(hint).length);
 const stale=structuredClone(hint);
 stale.key[1]=JSON.stringify({...JSON.parse(stale.key[1]),type:'other'});
 yardModel.pending=stale;
 yardModel(nwRenderPlan(doc.project),doc.project,doc.scatter,actual,doc.canvas);
 assert.equal(yardModel.pending,stale);
 console.log('PASS refused altered project');
}
const signature=JSON.stringify([dump(result),dump(accepted),sha(bytes),sha(Buffer.from(JSON.stringify(instances)))]);
if(mode==='baseline')fs.writeFileSync(ref+'.reference',signature);
else assert.equal(signature,fs.readFileSync(ref+'.reference','utf8'));
console.log('PASS',mode,'survey, acceptance, decorated archive, remaining scatter',signature);
