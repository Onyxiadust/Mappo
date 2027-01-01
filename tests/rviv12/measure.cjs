'use strict';
const {api,drain,assert,sha}=require('./common.cjs'),{req}=require('./cases.cjs');
const [A,B,order]=process.argv.slice(2),e={};
for(const side of order)e[side]=api(side==='A'?A:B,side);
const Clock=Date;
globalThis.Date=class extends Clock{constructor(...args){super(...(args.length?args:['2026-12-26T12:00:00.000Z']))}};
const cases=[['lake-outline','hill'],['river','world'],['town-outline','world',.9],['forest','hill'],['forest-outline','world']];
for(const args of cases){
 let reference;
 for(let n=0;n<=10;n++)for(const side of order){
  const r=req(...args);
  const {ms,stages,result:{city}}=drain(e[side].nwLocalStudioSteps(r));
  const hash=sha(city.bytes),forest=sha(JSON.stringify(city.wilderness.instances));
  reference??={hash,forest};assert.deepEqual({hash,forest},reference);
  console.log(JSON.stringify({args,side,n,order,ms,stages,hash,forest,rss:process.memoryUsage().rss}));
 }
}
