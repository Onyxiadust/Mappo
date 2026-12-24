// Exercise the public CLI out of process. Fault-injected fixtures live only in a temp folder.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {tmpdir}=require('node:os');
const {join}=require('node:path');
const {spawnSync}=require('node:child_process');
const {reference,sha,opened,writeNew}=require('./common.cjs');
const [left,right,stale,result]=process.argv.slice(2);
assert.equal(process.argv.length,6,'node controls.cjs reference.html clean-copy.html RDA-20.html new-evidence.json');
const a=opened(left),b=opened(right),old=opened(stale);
assert.equal(a.sha256,reference);
assert.equal(b.sha256,reference);
assert.notEqual(a.id,b.id);
assert.equal(old.sha256,'cc1eaec0656c092d9d19e2e389f6c098bf0be4ec9605f9fc11a87237cd8e5b33');
const tmp=fs.mkdtempSync(join(tmpdir(),'rco-control-'));
const cases=[];
function run(label,path,digest,expected,ref=left){
  const out=join(tmp,label+'.json');
  const child=spawnSync(process.execPath,['--expose-internals','--expose-gc',join(__dirname,'compare.cjs'),
    ref,path,digest,out,'--focus'],{encoding:'utf8'});
  assert.ifError(child.error);
  assert.equal(child.status,expected?1:0,label+' '+child.stderr.slice(-800));
  const row=JSON.parse(fs.readFileSync(out,'utf8'));
  assert.equal(row.passed,!expected);
  assert.equal(row.error?.code,expected,label+' '+child.stderr.slice(-700));
  assert.equal(row.reference.sha256,opened(ref).sha256);
  assert.equal(row.candidate.sha256,opened(path).sha256);
  cases.push({label,exit:child.status,reference:row.reference.sha256,candidate:row.candidate.sha256,
    expectedCandidate:digest,error:row.error??null});
  console.log('PASS',label,row.error?.code||'equivalent');
  return row;
}
try{
  const wrong=join(tmp,'other.html');
  fs.writeFileSync(wrong,'<!doctype html><p>A different offline page</p>');
  run('wrong-file',wrong,opened(wrong).sha256,'EDITOR_SHAPE');
  run('stale-build',stale,reference,'CANDIDATE_IDENTITY');
  run('same-input',left,reference,'SAME_FILE');
  run('wrong-reference',right,reference,'REFERENCE_IDENTITY',stale);
  const clean=b.bytes.toString('utf8');
  const formatted=join(tmp,'arbitrary-name.html');
  fs.writeFileSync(formatted,clean.replace('<script>','<script >').replace('nwMountPreview();\n})();','nwMountPreview( );\n})();\n'));
  assert.notEqual(opened(formatted).sha256,reference);
  const valid=run('equivalent-different-bytes',formatted,opened(formatted).sha256);
  assert.equal(valid.maps[0].scree,10);
  // Give the changed fixture a matching candidate receipt, so only the
  // semantic comparison can detect the deliberately lost result.
  const anchor='if(!guards.has(companion.id))companion.fit();\n  }';
  assert.equal(clean.split(anchor).length,2);
  const bad=join(tmp,'single-loss.html');
  fs.writeFileSync(bad,clean.replace(anchor,anchor+
    "\n  const omitted=rows.findLastIndex(o=>o.kind==='scree');if(omitted>=0)rows.splice(omitted,1);"));
  const got=run('missing-shoreline-row',bad,opened(bad).sha256,'BEHAVIOR_MISMATCH');
  const d=got.error.details;
  assert.equal(d.map,'Old-Trails-RDA-15A.mappo.json');
  assert.equal(d.step,'open');
  assert.equal(d.field,'free');
  assert.equal(d.expected.kind,'scree');
  assert.equal(d.expectedCount-d.actualCount,1);
  assert.equal(d.expectedCount,valid.maps[0].free);
  assert(Number.isInteger(d.index)&&d.index>=0);
  assert.equal(d.difference,'free['+d.index+']');
  assert.equal(opened(left).sha256,reference);
  assert.equal(opened(right).sha256,reference);
  writeNew(result,{version:1,passed:true,cases});
}finally{fs.rmSync(tmp,{recursive:true,force:true});}
