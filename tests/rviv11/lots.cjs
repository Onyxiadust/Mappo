'use strict';
const {api,load,request,assert,sha}=require('./common.cjs');
const [A,B,order]=process.argv.slice(2),e={},stop=Symbol(),inputs={};
// Capture the real refill arguments at entry without changing the measured function.
for(const side of order){
 e[side]=api(side==='A'?A:B,side,s=>s+';globalThis.captureLots=nwStreetLots;nwStreetLots=(...args)=>globalThis.stopLots(args);');
 e[side].place=globalThis.captureLots;
}
for(const name of ['dense','hill']){
 for(const side of order){
  globalThis.stopLots=args=>{inputs[side]=args;throw stop};
  const g=e[side].nwLocalStudioSteps(request(load(name),1,42));
  assert.throws(()=>{while(!g.next().done){}},v=>v===stop);
 }
 let expected;
 for(let n=0;n<=10;n++)for(const side of order){
  const start=performance.now(),layout=e[side].place(...inputs[side]),ms=performance.now()-start;
  const hash=sha(JSON.stringify(layout));
  expected??=hash;assert.equal(hash,expected);
  console.log(JSON.stringify({order,name,n,side,ms,count:layout.lots.length,hash}));
 }
}
