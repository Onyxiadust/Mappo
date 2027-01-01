// Pass trusted locally-built editor files. Run from the repository root with
// node --expose-internals --expose-gc tests/rco04/compare.cjs history-dir candidate expected-sha256 new.json
const assert = require('node:assert/strict');
const {availableParallelism} = require('node:os');
const {fork} = require('node:child_process');
const {join} = require('node:path');
const {base, opened, history, reference, writeNew} = require('../rco01/common.cjs');
const {readEditor} = require('./compare-adapter.cjs');
const catalog = require('./compare-catalog.cjs');
const survey = require('./compare-cache.cjs');
const maps = require('./compare-maps.cjs');

const [directory, file, expected, output, worker, count] = process.argv.slice(2);
const stages = history();
const table = new Map(stages.map(r => [r.stage,r.sha256]));
table.set('RRS-05',reference);
function read(stage) {
  const input=opened(join(directory,'MappoStudio-'+stage+'.html'));
  assert.equal(input.sha256,table.get(stage),stage+' identity');
  return input;
}
const manifest=opened(join(base,'tests/rrs/maps.json'));
assert.equal(manifest.sha256,'799b182cd70c27797c2d335097515912357db7510c5d0c87d8c7c9a32689614c');
const examples=JSON.parse(manifest.bytes);
assert.equal(examples.length,22);
assert.equal(new Set(examples.map(row=>row.file)).size,22);
const candidate=opened(file);
assert.equal(candidate.sha256,expected,'private build identity');
assert(![...table.values()].includes(expected),'supply a direct build, not an archived editor');

function editors(names, extra=[]) {
  const direct=readEditor(candidate,[...names,...extra],true);
  const original=readEditor(read('RDA-12J'),names,false);
  const restored=readEditor(read('RRS-05'),names,false);
  global.gc?.();
  return {direct,original,restored};
}

function shard(index,n) {
  const {direct,original,restored}=editors(maps.names);
  const rows=[];
  for (let i=index; i<examples.length; i+=n) {
    const result=maps.runMap(original,direct,restored,examples[i]);
    rows.push(result);
    console.log('PASS',result.file,result.reader,result.items,'items');
    global.gc?.();
  }
  assert.equal(opened(file).sha256,expected);
  return rows;
}

function dispatch(i,n) {
  return new Promise((resolve,reject)=>{
    const child = fork(__filename,[directory,file,expected,output,String(i),String(n)]);
    let result;
    child.on('message', rows=>{ result=rows; });
    child.on('error',reject);
    child.on('exit', code=>{
      if (code!==0 || !result) reject(Error('Decoration comparison worker '+i+' failed'));
      else resolve(result);
    });
  });
}

async function compare() {
  assert.equal(process.argv.length,6,'Expected history-dir private.html expected-sha256 new.json');
  const n=Math.min(4,availableParallelism());
  const {direct,original,restored}=editors([...new Set([...survey.names,...catalog.names])],['yardSurveyKey']);
  const historicalCache=readEditor(read('RV4-02'),[...survey.names,'yardSurveyKey'],false);
  const cache=survey.cache(direct);
  assert.deepEqual(cache,survey.cache(historicalCache),'RV4-02 generated placement reuse');
  console.log('PASS',cache.length,'cache cases');
  const residential=survey.residential(original,direct,restored);
  console.log('PASS',residential.samples,'rotated footprint checks');
  const rows=Promise.all(Array.from({length:n},(_,i)=>dispatch(i,n)));
  const inventory=catalog.compareCatalog(read,stages.slice(9),original,direct,restored);
  console.log('PASS',inventory.matched,'catalog entries,',inventory.revisions.length,'later catalog changesets');
  const byFile=new Map((await rows).flat().map(row=>[row.file,row]));
  const matrix=maps.summarize(examples.map(row=>byFile.get(row.file)));
  assert.equal(opened(file).sha256,expected);
  writeNew(output,{passed:true,candidate:expected,reference:reference,history:table.get('RDA-12J'),
    cacheHistory:table.get('RV4-02'),fixtures:manifest.sha256,catalog:inventory,cache,residential,maps:matrix});
  console.log('PASS',JSON.stringify(matrix.total));
}

if (process.send && worker!==undefined) {
  process.send(shard(Number(worker),Number(count)));
} else {
  compare().catch(err=>{console.error(err);process.exitCode=1;});
}
