// Trusted comparison only. No emitted app, historical builder or named lookup
// enters compilation. Each worker validates its own two explicit inputs.
const assert=require('node:assert/strict');
const {availableParallelism}=require('node:os');
const {fork}=require('node:child_process');
const {join}=require('node:path');
const {base,opened,history,reference,writeNew}=require('../rco01/common.cjs');
const {inspect}=require('./maps-api.cjs');
const {processMap,summarize}=require('./maps-rows.cjs');
const {checks}=require('./maps-appearance.cjs');
const [file,preview,expected,out,worker,count]=process.argv.slice(2);
const manifest=opened(join(base,'tests/rrs/maps.json'));
assert.equal(manifest.sha256,'799b182cd70c27797c2d335097515912357db7510c5d0c87d8c7c9a32689614c');
const fixtures=JSON.parse(manifest.bytes);
assert.equal(fixtures.length,22);
assert.equal(new Set(fixtures.map(f=>f.file)).size,22);
const left=opened(file),right=opened(preview);
assert.notEqual(left.id,right.id);
assert.equal(left.sha256,reference,'Expected RRS-05');
assert.equal(right.sha256,expected,'Expected verified candidate');
assert(![reference,...history().map(r=>r.sha256)].includes(expected),'Expected the private source build');
const original=inspect(left,false);
const direct=inspect(right,true);
global.gc?.();

function stable(){
  for(const input of [left,right,manifest])assert.equal(input.sha256,opened(input.path).sha256,input.path);
  for(const row of fixtures)assert.equal(row.sha256,opened(join(base,'tests/rrs/fixtures',row.file)).sha256,row.file);
}
function shard(index,n){
  const rows=[];
  // The Old Trails edit and history sequence costs several ordinary opens.
  // Give it a dedicated worker when two others can share the remaining maps.
  for(const [i,fixture] of fixtures.entries()){
    const slot=n===3?(fixture.file==='Old-Trails-RDA-15A.mappo.json'?2:i%2):i%n;
    if(slot!==index)continue;
    const row=processMap(original,direct,fixture);
    console.log('PASS',row.map,row.parcel,'parcel and',row.free,'independent rows, both cross-opens');
    rows.push(row);
    global.gc?.();
  }
  stable();
  return rows;
}
function dispatch(index,n){
  return new Promise((resolve,reject)=>{
    const child=fork(__filename,[file,preview,expected,out,String(index),String(n)]);
    let rows;
    child.on('message',result=>{rows=result});
    child.on('error',reject);
    child.on('exit',code=>{
      if(code!==0||!rows)reject(Error('Map comparison worker '+index+' failed'));
      else resolve(rows);
    });
  });
}
async function compare(){
  assert.equal(process.argv.length,6,'maps.cjs RRS-05.html private.html expected-sha256 new.json');
  const n=Math.max(1,Math.min(3,availableParallelism()-1));
  const jobs=Array.from({length:n},(_,i)=>dispatch(i,n));
  const [all,extras]=await Promise.all([Promise.all(jobs).then(rows=>rows.flat()),
    Promise.resolve().then(()=>checks(original,direct,expected))]);
  const byFile=new Map(all.map(r=>[r.map,r]));
  assert.equal(byFile.size,22);
  const maps=summarize(fixtures.map(f=>byFile.get(f.file)));
  stable();
  writeNew(out,{passed:true,reference,candidate:expected,fixtures:manifest.sha256,...extras,maps});
  console.log('PASS',extras.catalog.types,'types,',extras.catalog.saved.selections,'style selections,',
    extras.ground.automaticChecks,'automatic values,',extras.ground.pixelChecks,'verge pairs,',
    extras.ground.activityChecks,'activity brush pairs,',extras.residential.samples,'geometry samples');
  console.log('PASS',JSON.stringify(maps.total));
}

if(process.send&&worker!==undefined)process.send(shard(Number(worker),Number(count)));
else compare().catch(e=>{console.error(e);process.exitCode=1});
