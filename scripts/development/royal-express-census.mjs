// Offline RE-09 importer. Reads downloaded evidence only. Never schedules jobs.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {scoutAssignments} from './royal-express-node.mjs';
import {measuredAssignments} from '../ci-node-timing.mjs';
import {SUCCESSOR_NATIVE,SUCCESSOR_SHARED} from './native-successor-inventory.mjs';
import {scoutTimingSummary,timingRoster} from './royal-express-timing.mjs';

const read=file=>JSON.parse(readFileSync(file,'utf8'));
function inventory(revision){
 if(['rgeo','deluge','waterways','survey','founding','regional','highways','streets','terrain','parcels','density','divide','buildings','populated','properties','kingdom','civil','wild','sculpt','studio','chromium'].includes(revision))return timingRoster(revision);
 return read(new URL('./royal-express-'+revision+'-inventory.json',import.meta.url));
}
const weights=read(new URL('./native-node-weights-20261207.json',import.meta.url));
const inventoryFiles=[...SUCCESSOR_NATIVE,...SUCCESSOR_SHARED].sort();
const pairs={re10:['1 + 5','11 + 13','6 + 16','14 + 9','2 + 12','8 + 15','3 + 7','10 + 4'],
 re09:['1 + 9','14 + 5','11 + 13','6 + 16','8 + 10','2 + 12','3 + 4','15 + 7']};
const reference='Successor scout independent references';
const plan='Plan exact native qualification',complete='Successor scout combined evidence completeness';
function revisionOf(jobs){
 const revision={33:'re09',45:'re10',51:'re12',102:'re13',158:'rgeo',160:'deluge',162:'waterways',164:'survey',166:'founding',168:'regional',170:'highways',172:'streets',186:'terrain',188:'parcels',190:'density',192:'divide',194:'buildings',196:'populated',198:'properties',200:'kingdom',202:'civil',204:'wild',206:'sculpt',208:'studio',122:'chromium'}[jobs.length];
 assert(revision,'Unknown qualification roster');
 return revision;
}
function workerNames(revision,parallel){
 const names=['rgeo','deluge','waterways','survey','founding','regional','highways','streets','terrain','parcels','density','divide','buildings','populated','properties','kingdom','civil','wild','sculpt','studio','chromium'].includes(revision)?Array.from({length:33},(_,i)=>String(i+1)):revision==='re13'?Array.from({length:24},(_,i)=>String(i+1)):pairs[revision==='re12'?'re10':revision];
 if(parallel&&!['rgeo','deluge','waterways','survey','founding','regional','highways','streets','terrain','parcels','density','divide','buildings','populated','properties','kingdom','civil','wild','sculpt','studio','chromium'].includes(revision))names.pop();
 return [...(parallel?[reference]:[]),...names.map(p=>'Successor scout Node (shard '+p+')'),
 ...Object.keys(inventory(revision)).map(lane=>'Successor scout offline browser witnesses ('+lane+')')];
}
const fields={
 jobs:['jobId','job','startSec','endSec','result','steps'],
 steps:['name','startSec','endSec','result'],
 node:['file','shard','ms','tests'],
 browser:['lane','totalMs','outsideGroupsMs','groups'],
 groups:['engine','name','offsetMs','ms']
};

export function jobCensus(run){
 const origin=Date.parse(run.created_at);
 assert(Number.isFinite(origin)&&Number.isSafeInteger(run.id)&&run.id>0);
 assert.match(run.head_sha,/^[a-f0-9]{40}$/);
 assert(Number.isSafeInteger(run.run_attempt)&&run.run_attempt>0);
 assert.equal(run.head_branch,'feature/new-world-native-foundation');
 assert(['success','failure','cancelled','timed_out'].includes(run.conclusion));
 const time=value=>value==null||!Number.isFinite(Date.parse(value))?null:(Date.parse(value)-origin)/1000;
 const all=run.jobs.map(j=>[j.id,j.name,time(j.started_at),time(j.completed_at),j.conclusion,
  (j.steps??[]).map(s=>[s.name,time(s.started_at),time(s.completed_at),s.conclusion])]);
 const fast=['Build and change-relevant unit checks','Relevant runtime offline browser smoke','Fast change checks complete (not qualification)'];
 const skipped=all.filter(j=>fast.includes(j[1])&&j[4]==='skipped'&&j[5].length===0);
 const jobs=all.filter(j=>!skipped.includes(j));
 const result={id:run.id,source:run.head_sha,attempt:run.run_attempt,created:run.created_at,result:run.conclusion,jobs};
 assert(all.every(j=>Number.isSafeInteger(j[0])&&j[0]>0));
 assert.equal(new Set(all.map(j=>j[0])).size,all.length);
 const known=jobs.filter(([, ,s,e])=>Number.isFinite(s)&&Number.isFinite(e)&&s>=0&&e>=s);
 result.observedRunnerSec=known.reduce((n,[,,s,e])=>n+e-s,0);
 result.unknownJobs=jobs.length-known.length;
 if(run.conclusion!=='success')return result;
 if(skipped.length){
  assert([45,51,102,122,158,160,162,164,166,168,170,172,186,188,190,192,194,196,198,200,202,204,206,208].includes(jobs.length));
  assert.deepEqual(skipped.map(j=>j[1]).sort(),fast.sort());
  result.skippedFast=skipped.map(j=>j[1]);
 }
 const workers=workerNames(revisionOf(jobs),[102,122,158,160,162,164,166,168,170,172,186,188,190,192,194,196,198,200,202,204,206,208].includes(jobs.length)&&jobs.some(j=>j[1]===reference));
 const required=[plan,...workers,complete];
 assert.equal(result.unknownJobs,0);
 assert.deepEqual(jobs.map(j=>j[1]).sort(),[...required].sort());
 assert(jobs.every(j=>j[4]==='success'));
 for(const job of jobs){
  const steps=job[5];
  assert(steps.some(s=>s[3]==='success'));
  for(const [,s,e,status] of steps)if(status!=='skipped')assert(Number.isFinite(s)&&Number.isFinite(e)&&e>=s);
 }
 const byName=new Map(jobs.map(j=>[j[1],j]));
 const pool=workers.map(k=>byName.get(k)),last=Math.max(...pool.map(j=>j[3]));
 const planned=byName.get(plan)[3],end=byName.get(complete)[3];
 assert(planned<=Math.min(...pool.map(j=>j[2]))&&byName.get(complete)[2]>=last);
 return {...result,elapsedSec:end,planEndSec:planned,lastStartLagSec:Math.max(...pool.map(j=>j[2]))-planned,
  peak:Math.max(...pool.map(j=>pool.filter(k=>k[2]<=j[2]&&j[2]<k[3]).length)),
  last:pool.filter(j=>j[3]===last).map(j=>j[1]),tailSec:end-last};
}

export function censusRun(dir){
 const load=name=>read(resolve(dir,name+'.json'));
 const run=load('run');
 if(!Array.isArray(run.jobs))run.jobs=load('jobs').jobs;
 const result=jobCensus(run);
 if(result.result!=='success')return result;
 const combined=load('combined'),identity={source:result.source,runId:String(result.id),attempt:String(result.attempt)};
 const bind=r=>{for(const k of Object.keys(identity))assert.equal(r[k],identity[k],k);};
 bind(combined);bind(combined.node);bind(combined.node.node);
 assert.equal(combined.tier,'scout');
 assert.equal(combined.kind,'native-successor-scout-candidate');
 assert.equal(combined.manifest.source,result.source);
 assert.deepEqual(combined.node.manifest,combined.manifest);
 assert.equal(combined.node.tier,'scout');
 const n=combined.node.node;
 const filesAtRun=result.jobs.length===122||result.jobs.length>=158?inventoryFiles:inventoryFiles.filter(f=>!f.startsWith('tests/native-workbench-'));
 const assignment=[102,122,158,160,162,164,166,168,170,172,186,188,190,192,194,196,198,200,202,204,206,208].includes(result.jobs.length)?scoutAssignments(weights,filesAtRun,!result.jobs.some(j=>j[1]===reference)):measuredAssignments(weights,filesAtRun,16);
 const files=assignment.flatMap(g=>g.files.map(file=>[file,g.shard]));
 assert.equal(n.shards,assignment.length);
 assert.equal(n.files.length,files.length);
 const index=new Map(n.files.map(r=>[r.file,r]));
 result.node=files.map(([file,shard])=>{
  const r=index.get(file);assert.equal(r?.shard,shard,file);
  assert(Number.isFinite(r.ms)&&r.ms>=0&&Number.isSafeInteger(r.tests)&&r.tests>0);
  return [file,shard,r.ms,r.tests];
 });
 assert.equal(n.tests,result.node.reduce((sum,r)=>sum+r[3],0));
 result.tests=n.tests;result.environment=n.environment;
 result.sha256=combined.manifest.sha256;
 const revision=revisionOf(result.jobs);
 const rows=Object.keys(inventory(revision)).map(load);
 const summary=scoutTimingSummary(rows,{...identity,sha256:result.sha256},revision);
 result.browser=rows.map(r=>[r.lane,r.durationMs,summary.find(s=>s.lane===r.lane).otherMs,
  r.groups.map(g=>[g.engine,g.name,g.offsetMs,g.durationMs])]);
 // Before RE-09 only file totals existed. Never interpolate case durations.
 result.cases=null;
 if(assignment.some(g=>existsSync(resolve(dir,'successor-'+g.shard+'.json')))){
  result.cases=assignment.map(({shard,files:expected})=>{
   const envelope=load('successor-'+shard),r=envelope.report;
   bind(envelope);bind(r);assert.deepEqual(envelope.manifest,combined.manifest);
   assert.equal(envelope.shard,shard);assert.equal(r.shard,shard);
   assert.equal(envelope.tier,'scout');assert.equal(r.total.success,true);
   for(const f of r.files){
    assert.equal(f.duration_ms,index.get(f.file)?.ms);
    assert.equal(f.counts.tests,index.get(f.file)?.tests);
   }
   assert.deepEqual(r.files.map(f=>f.file).sort(),[...expected].sort());
   const cases=r.total.cases;
   assert.equal(cases.length,expected.reduce((s,f)=>s+index.get(f).tests,0));
   assert(cases.every(c=>typeof c.file==='string'&&typeof c.name==='string'&&c.outcome==='pass'&&Number.isFinite(c.ms)&&c.ms>=0));
   return {shard,cases};
  });
 }
 return result;
}

export function census(dirs){
 const runs=dirs.map(censusRun).sort((a,b)=>a.id-b.id||a.attempt-b.attempt);
 assert(runs.length&&new Set(runs.map(r=>r.id+'/'+r.attempt)).size===runs.length);
 return {version:1,fields,runs};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const [output,...dirs]=process.argv.slice(2);
 const data=census(dirs);
 writeFileSync(output,JSON.stringify(data)+'\n');
 for(const r of data.runs)console.log(r.id,r.result,r.elapsedSec??'-',r.observedRunnerSec,r.tests??'-');
}
