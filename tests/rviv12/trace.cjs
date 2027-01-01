'use strict';
const {api,drain,sha,doc,assert,load}=require('./common.cjs'),{req}=require('./cases.cjs');
const [file,side]=process.argv.slice(2);
let counts,frames;
globalThis.observe=(fn,name)=>function(...args){
 const t=performance.now();try{return fn.apply(this,args)}
 finally{const row=counts[name]??={n:0,ms:0};row.n++;row.ms+=performance.now()-t;}
};
globalThis.sample=(s,rows,m,start)=>{
 const list=frames.get(s.key)??[];list.push({key:sha(JSON.stringify(s)),hash:sha(JSON.stringify(rows)),work:m.snapshot().spent-start});frames.set(s.key,list);
};
function instrument(s){
 const names=['nwStudioTransfers','nwJoinWoodlands','nwStageBridgeWater','nwCompleteAutomaticBridges','nwVerifyLandDelta','nwValidateGeometry','nwValidateRelationships','nwEvaluateScatter','nwEncodeNativeDocument','nwDecodeNativeDocument','nwOpenStudioDraft','nwCheckSettlementBoundary','nwKeepSettlementHomes'];
 s=s.replace('const first=instances.length,retry=[];', 'const stamp=m.snapshot().spent;const first=instances.length,retry=[];')
 .replace(' return {instances,summary:{...summary,candidates,instances:instances.length},work:m.snapshot()};',' return {instances,summary:{...summary,candidates,instances:instances.length},work:m.snapshot()};');
 const end=s.indexOf(' return {instances,summary:{...summary,candidates,instances:instances.length},work:m.snapshot()};');
 assert(end>0);const j=s.lastIndexOf('\n }',end);
 s=s.slice(0,j)+'\n globalThis.sample(s,instances.slice(first),m,stamp);'+s.slice(j);
 return s+';'+names.map(n=>n+'=globalThis.observe('+n+',"'+n+'");').join('\n');
}
const e=api(file,side,instrument);
for(const args of [['lake-outline'],['river'],['town-outline','world',.9],['forest'],['forest-outline'],['forest','hill'],['lake-outline','hill']]){
 counts={};frames=new Map();
 const r=req(...args),{ms,stages,result:{city}}=drain(e.nwLocalStudioSteps(r));
 const before=doc(r.source),after=doc(city),index=w=>new Map([...w.entities,...w.relations].map(v=>[v.id,v]));
 const a=index(before.project.world),b=index(after.project.world);
 const changes=[...new Set([...a.keys(),...b.keys()])].filter(id=>JSON.stringify(a.get(id))!==JSON.stringify(b.get(id))).map(id=>[id,(a.get(id)??b.get(id)).kind]);
 const sets=[...frames].map(([key,rows])=>({key,n:rows.length,versions:new Set(rows.map(x=>x.key)).size,layouts:new Set(rows.map(x=>x.hash)).size,charges:new Set(rows.map(x=>x.work)).size}));
 console.log(JSON.stringify({args,ms,stages,counts,changes,sets,hash:sha(city.bytes)}));
}
