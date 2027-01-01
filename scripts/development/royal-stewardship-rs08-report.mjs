import {SUPPORTED_BROWSERS} from './native-browser-policy.mjs';
// Replay an archived benchmark without running a browser or changing CI.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {gzipSync,gunzipSync} from 'node:zlib';
import {hash} from './royal-stewardship-rs08-fixtures.mjs';

// The original v1 archive contains both engines. New recordings use v2.
const legacyEngines=['chromium','firefox'];
export const profiles=['connected-local-artistic-1','connected-fit-artistic-1','illustrated-local-artistic-1',
 'illustrated-fit-artistic-1','flat-local-artistic-1','flat-fit-artistic-1','illustrated-fit-physical-1',
 ...['ground','water','road','roof','scatter'].map(x=>'illustrated-fit-'+x+'-1'),'illustrated-fit-artistic-2'];
const round=x=>Math.round(x*100)/100;
export function distribution(rows,expected,select,goal){
 const statuses=['success','refusal','timeout','error'];
 const counts=Object.fromEntries(statuses.map(k=>[k,rows.filter(r=>r.status===k).length]));
 assert.equal(Object.values(counts).reduce((a,b)=>a+b,0),rows.length,'unknown status');
 const values=rows.filter(x=>x.status==='success').map(select);
 assert(values.every(v=>Number.isFinite(v)&&v>=0),'missing or invalid sample');
 values.sort((a,b)=>a-b);
 const rank=p=>values.length?values[Math.ceil(values.length*p)-1]:null;
 const p95=rank(.95),missing=Math.max(0,expected-rows.length);
 const complete=rows.length===expected&&values.length===expected;
 return {attempts:rows.length,...counts,missing,complete,median:values.length?round(rank(.5)):null,
  p95:p95===null?null:round(p95),max:values.length?round(values.at(-1)):null,
  ...(goal===undefined?{}:{goal,flag:!complete?'coverage':p95>goal?'review':'within'})};
}
function series(values){
 return distribution(values.map(ms=>({status:'success',ms})),values.length,r=>r.ms);
}
const rows=(list,phase)=>list.filter(x=>x.phase===phase);
function validate(set,source,sha256,engine,kind){
 assert.equal(set.length,3);
 for(const [session,list] of set.entries()){
  const meta=list[0];assert.equal(meta.phase,'machine');assert.equal(list.at(-1).phase,'end');
  assert.equal(meta.engine,engine);assert.equal(meta.kind,kind);assert.equal(meta.session,session);
  assert.equal(meta.manifest.source,source);assert.equal(meta.manifest.sha256,sha256);
  assert.equal(meta.version,set[0][0].version);assert.deepEqual(meta.viewport,{width:1600,height:1000});
  assert.equal(rows(list,'failure').length,0);
  assert.equal(rows(list,'machine').length,1);
  assert.equal(rows(list,'end').length,1);
  assert.equal(rows(list,'measured').length,kind==='nav'?profiles.length*100:[34,33,33][session]);
  const nav=kind==='nav',ids=nav?profiles:[undefined];
  assert.deepEqual(rows(list,'plan').map(p=>p.id),ids);
  if(nav){
   assert.deepEqual(rows(list,'diagnostic').map(p=>p.id),ids);
   assert.equal(rows(list,'replay').length,1);
   assert.equal(rows(list,'replay')[0].hit.trusted,true);
  }
  assert.equal(rows(list,'startup').length,ids.length);
  for(const [index,id] of ids.entries()){
   const plan=rows(list,'plan')[index],same=rows(set[0],'plan')[index];
   assert.equal(plan.actions,hash(plan.action??plan.plan));assert.equal(plan.actions,same.actions,'action drift '+id);
   assert.equal(plan.input,same.input);
   if(nav){
    assert.equal(plan.action.frames,100);
    assert.equal(rows(list,'startup')[index].dpr,plan.action.id.endsWith('-2')?2:1);
    const control=rows(list,'diagnostic')[index];
    assert.equal(control.undo,0);
    for(const k of ['x','y','zoom'])assert(Math.abs(plan.action.camera[k]-control.end[k])<.001);
   }
   const samples=list.filter(r=>r.id===id),size=nav?100:[34,33,33][session];
   assert.equal(rows(samples,'cold').length,1);
   assert.equal(rows(samples,'warmup').length,nav?3:2);
   const data=rows(samples,'measured');
   assert.deepEqual(data.map(r=>r.i),Array.from({length:size},(_,i)=>i),'missing or duplicate sample');
   for(const r of data){
    assert.equal(r.status,'success');
    for(const p of nav?[r]:[r.review,r.apply]){
     assert.equal(p.trusted,true);
     if(nav)assert.equal(p.prevented,true);
     else assert(Number.isFinite(p.change)&&p.change>=0&&p.change<=p.opportunity,'missing status response');
     assert(p.proxy>=p.opportunity&&p.opportunity>=p.handler&&p.handler>=0);
    }
    if(!nav)assert(r.reviewWork<=2000000&&r.applyWork<=4000000);
   }
  }
 }
}
export function summarize(raw){
 assert([1,2].includes(raw.version));
 const engines=raw.version===1?legacyEngines:SUPPORTED_BROWSERS;
 assert.deepEqual(Object.keys(raw).sort(),['version','fixtures','controls','ci','hosted','packs','stress','source','sha256',...engines].sort());
 const {source,sha256}=raw,summary={source,sha256};
 assert.match(source,/^[0-9a-f]{40}$/);assert.match(sha256,/^[0-9a-f]{64}$/);
 for(const fixture of Object.values(raw.fixtures)){
  assert.equal(fixture.counts.building,2048);assert.equal(fixture.actionSha256,hash(fixture.actions));
 }
 assert.equal(raw.fixtures.illustrated.counts.served,2048);
 assert.equal(raw.fixtures.illustrated.counts.bridgeSpan,6);
 assert.notEqual(raw.fixtures.illustrated.sha256,raw.fixtures.flat.sha256);
 for(const engine of engines){
  const {nav,edit}=raw[engine];
  validate(nav,source,sha256,engine,'nav');validate(edit,source,sha256,engine,'edit');
  const timed=rows(edit.flat(),'measured'),movement={};
  const plan=rows(edit.flat(),'plan')[0];
  assert.deepEqual(plan.plan.q,raw.fixtures.connected.actions[0]);
  assert.equal(plan.input,rows(raw.chromium.edit.flat(),'plan')[0].input);
  assert.equal(plan.actions,rows(raw.chromium.edit.flat(),'plan')[0].actions);
  for(const op of ['review','apply']){
   const budget=op==='review'?2000000:4000000;
   movement[op]={};
   for(const metric of ['handler','opportunity','proxy','driver']){
    movement[op][metric]=distribution(timed,100,r=>r[op][metric],metric==='opportunity'?100:metric==='proxy'?500:undefined);
   }
   const spent=timed.map(r=>r[op+'Work']);
   movement[op].work={min:Math.min(...spent),max:Math.max(...spent),budget,warnings:spent.filter(n=>n>=budget*.95).length};
  }
  movement.open=distribution(timed,100,r=>r.open);
  const navigation={};
  for(const id of profiles){
   const list=nav.flat().filter(r=>r.id===id),samples=rows(list,'measured'),plans=rows(list,'plan'),controls=rows(list,'diagnostic');
   assert.equal(plans[0].input,raw.fixtures[id.split('-')[0]].sha256);
   const synthetic=controls.flatMap(d=>d.synthetic);
   assert(synthetic.every(x=>x.trusted===false));assert.equal(synthetic.length,24);
   const plain=series(synthetic.filter(x=>!x.observed).map(x=>x.ms));
   const observed=series(synthetic.filter(x=>x.observed).map(x=>x.ms));
   navigation[id]={handler:distribution(samples,300,x=>x.handler,33),proxy:distribution(samples,300,x=>x.proxy),
    cold:rows(list,'cold').map(r=>r.handler),warmup:rows(list,'warmup').map(r=>r.handler),
    observer:{plain,observed,delta:round(observed.median-plain.median)},forcedReadback:controls.map(r=>r.forcedReadback),
    open:plans.map(x=>x.open),save:[...plans,...controls].map(x=>x.save.browserMs)};
  }
  assert.equal(edit[0][0].version,nav[0][0].version);
  summary[engine]={version:edit[0][0].version,movement,navigation};
 }
 return summary;
}
export function collect(dir){
 const read=name=>readFileSync(resolve(dir,name),'utf8').trim(),get=name=>JSON.parse(read(name+'.json'));
 const result={version:2,...Object.fromEntries(['fixtures','controls','ci','hosted','packs','stress'].map(k=>[k,get(k)]))};
 for(const engine of SUPPORTED_BROWSERS){
  result[engine]={};
  for(const kind of ['edit','nav'])result[engine][kind]=[0,1,2].map(i=>read([kind,engine,i].join('-')+'.jsonl').split('\n').map(line=>JSON.parse(line)));
 }
 const {source,sha256}=result.chromium.edit[0][0].manifest;
 return {...result,source,sha256};
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
 const [dir,archive]=process.argv.slice(2);
 const raw=archive?collect(dir):JSON.parse(gunzipSync(readFileSync(dir)));
 const summary=summarize(raw);
 if(archive)writeFileSync(archive,gzipSync(JSON.stringify(raw)+'\n',{level:9}));
 console.log(JSON.stringify(summary,null,2));
}
