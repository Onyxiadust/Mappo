// Replay exactly the three original mountain groups, including failures.
// Keep the original clock for each request including archive and second build.
import {spawnSync} from 'node:child_process';
import {writeFileSync,readFileSync} from 'node:fs';
import assert from 'node:assert/strict';

const ids=i=>[200+i,350+i];
const source=process.env.GITHUB_SHA;
if(process.argv[2]==='collect'){
 const all=[];
 for(let i=0;i<150;i++){
  const page=JSON.parse(readFileSync('mountain-'+i+'.json'));
  assert.equal(page.source,source);
  assert.deepEqual(page.rows.map(r=>r.id),ids(i));
  all.push(...page.rows);
 }
 for(const group of [2,3,4]){
  const rows=all.filter(r=>Math.floor(r.id/100)===group);
  assert.equal(rows.length,100);
  console.log(group,rows.reduce((a,r)=>({...a,[r.status]:(a[r.status]??0)+1}),{}));
 }
 for(const r of all){
  assert(['complete','partial','refused','invalid','timeout'].includes(r.status));
  if(r.status==='complete'||r.status==='partial'){
   assert(r.preserved&&r.replay&&r.vis&&r.byLevel);
   if(r.status==='complete'){
    assert.equal(r.target,r.placed);
    assert.equal(r.links,r.linked);
    assert.equal(r.components,1);
   }
  }
 }
}else{
 const i=Number(process.argv[2]);
 assert(Number.isInteger(i)&&i>=0&&i<150);
 const rows=ids(i).map(id=>{
  const run=spawnSync(process.execPath,['scripts/development/geography-census.mjs',String(id%100),String(Math.floor(id/100))],
   {timeout:180000,encoding:'utf8',maxBuffer:32*1024*1024});
  if(run.error?.code==='ETIMEDOUT')return {id,status:'timeout',reason:'180 s measurement deadline'};
  assert.equal(run.status,0,run.stderr);
  const result=JSON.parse(run.stdout);
  if(result.reason.startsWith('generate / Town exceeds the fixed valley.'))result.status='refused';
  console.log(id,result.status,result.reason,result.totalMs);
  return {id,...result};
 });
 writeFileSync('mountain-'+i+'.json',JSON.stringify({source,rows}));
}
