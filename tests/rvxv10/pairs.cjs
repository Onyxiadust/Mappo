'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const [baseline,candidate]=process.argv.slice(2);
const read=(app,mode)=>execFileSync(process.execPath,[path.join(__dirname,'timing.cjs'),app,mode],{encoding:'utf8'}).trim().split('\n').map(line=>JSON.parse(line));
const agg=[[],[]],totals=[0,0];
for(let i=0;i<4;i++){
 const seq=[0,1];if(i%2)seq.reverse();
 const rows=[];
 for(const j of seq){
  rows[j]=read(j?candidate:baseline,j?'candidate':'baseline');
  for(const r of rows[j]){
   agg[j].push(r.total);totals[j]+=r.total;
   console.log(JSON.stringify({cycle:i,build:j,...r}));
  }
 }
 for(const [k,r] of rows[0].entries()){
  for(const field of ['geometry','homes','covers'])assert.deepEqual(r[field],rows[1][k][field]);
 }
}
console.log('PASS 12 paired generations',JSON.stringify({totals}));
