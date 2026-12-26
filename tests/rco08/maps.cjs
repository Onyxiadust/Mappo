// Run from the test checkout against a separate verified build. Neither
// the build nor its verifier receives access to these historical inputs.
const assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const {mkdirSync,existsSync}=require('node:fs');
const {join,dirname}=require('node:path');
const {reference,opened}=require('../rco01/common.cjs');
const {candidate}=require('./maps-extra.cjs');

const [file,preview,expected,out]=process.argv.slice(2);
assert.equal(process.argv.length,6,'maps.cjs RRS-05.html candidate.html sha256 report-directory');
assert.equal(expected,candidate);
const left=opened(file),right=opened(preview);
assert.equal(left.sha256,reference);
assert.equal(right.sha256,candidate);
assert.notEqual(left.id,right.id);
const report=name=>join(out,name+'.json');
mkdirSync(out,{recursive:true});
for(const name of ['maps','habitat','frames','capacity','maps-extra'])
 assert(!existsSync(report(name)),'Use a fresh report path for '+name);
for(const probe of ['maps','habitat','capacity','maps-extra']){
 const dir=probe==='maps-extra'?__dirname:join(__dirname,'../rco05');
 const input=probe==='capacity'?dirname(left.path):left.path;
 const args=[join(dir,probe+'.cjs'),input,right.path,expected,report(probe)];
 if(probe==='habitat')args.push(report('frames'));
 execFileSync(process.execPath,['--expose-internals','--expose-gc',...args],{stdio:'inherit'});
 const data=JSON.parse(opened(report(probe)).bytes);
 assert.equal(data.passed,true);
 assert.equal(data.reference,reference);
 assert.equal(data.candidate,candidate);
 if(probe==='maps')assert.equal(data.maps.total.crossOpens,44);
 if(probe==='habitat'){
  assert.equal(Object.keys(data.frames).length,103);
  assert.deepEqual(Object.keys(JSON.parse(opened(report('frames')).bytes)),[...new Set(Object.values(data.frames).map(row=>row.rgba))]);
 }
}
assert.equal(opened(file).sha256,reference);
assert.equal(opened(preview).sha256,candidate);
