'use strict';
const path=require('node:path'),assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const [baseline,candidate]=process.argv.slice(2);
const runs=[[],[]];
const median=a=>a.toSorted((x,y)=>x-y).slice(4,6).reduce((x,y)=>x+y)/2;
for(let i=0;i<10;i++){
 const rows=[];
 for(const j of i%2?[1,0]:[0,1]){
  const row=JSON.parse(execFileSync(process.execPath,[path.join(__dirname,'timing.cjs'),j?candidate:baseline,j?'candidate':'baseline','first'],{encoding:'utf8'}));
  rows[j]=row;
  runs[j].push(row);
  console.log(JSON.stringify({pair:i,build:j,...row}));
 }
 for(const k of ['geometry','homes','covers'])assert.deepEqual(rows[0][k],rows[1][k]);
}
console.log('PASS same preset, fresh workers',JSON.stringify(runs.map(rows=>({
 medianMs:median(rows.map(r=>r.total)),peakKiB:Math.max(...rows.map(r=>r.maxRSS)),worstMs:Math.max(...rows.map(r=>r.total))
}))));
