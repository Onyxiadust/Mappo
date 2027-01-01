'use strict';
const {api,drain,assert,sha}=require('./common.cjs'),{req}=require('./cases.cjs');
let edits,stats;
globalThis.checkMask=(s,p,r,answer,work)=>{
 const partition=edits.get(s.key),row=[p.x,p.y,r,answer,work];
 if(!partition)return;
 const k=p.x+','+p.y+','+r,old=partition.get(k);
 if(old){stats.agree++;assert.deepEqual(old,row)}
 else{stats.fill++;partition.set(k,row)}
};
globalThis.plan=s=>{
 const sig=JSON.stringify(s);
 if(edits.get(s.key)?.sig!==sig){stats.groups++;edits.set(s.key,Object.assign(new Map(),{sig}))}
};
const e=api(process.argv[2],'A',s=>s.replace('  function fitsPaint(p,r){','  if(edges&&grove)globalThis.plan(s);function fitsPaint(p,r){const spent=m.snapshot().spent;').replace('   return fits;\n  }\n  function allowed','   globalThis.checkMask(s,p,r,fits,m.snapshot().spent-spent);return fits;\n  }\n  function allowed'));
for(const args of [['lake-outline'],['river'],['town-outline','world',.9],['forest'],['forest-outline'],['forest','hill'],['lake-outline','hill']]){
 stats={groups:0,fill:0,agree:0};edits=new Map();
 const r=req(...args),q=drain(e.nwLocalStudioSteps(r));assert(stats.agree>0);
 console.log(JSON.stringify({args,stats,hash:sha(q.result.city.bytes)}));
}
