import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtempSync,readFileSync,rmSync,writeFileSync,existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {normalizeLine} from '../../rox/migration/portable.mjs';

const filename='rox/migration/fixture-runner.mjs';
const record=(file,extra={})=>JSON.stringify({
  fn:'householdVacancy',from:{source:'tests',file,line:2,...extra},
  args:[{'$num':'-0'},{'$num':'NaN'},{'$num':'Infinity'}],post:true
});
test('Portable provenance changes only the source path and preserves serialized numbers',()=>{
  const canonical=record(filename).replace('true','true,"n":1.000e-7');
  for(const dir of ['D:\\scratch dir\\','/tmp/project/','']){
    const raw=record(dir+filename).replace('true','true,"n":1.000e-7');
    assert.equal(normalizeLine(raw),canonical);
  }
  const input='artifacts/rox-inputs/household.jsonl';
  assert.equal(normalizeLine(record('D:\\data\\'+input.replaceAll('/','\\'),{source:'inputs'})),record(input,{source:'inputs'}));
  for(const from of [undefined,{source:'boundary'}]){
    const row=JSON.stringify({fn:'householdVacancy',from});
    assert.equal(normalizeLine(row),row);
  }
});
test('Reject unrecognized, damaged or ambiguous provenance',()=>{
  for(const raw of [record('elsewhere.mjs'),record(filename,{source:'inputs'}),record(filename,{source:'unknown'}),
    record(filename,{line:-1}),record(filename,{source:'boundary'}),record(filename,{unexpected:'x'}),
    record(filename).replace('householdVacancy','unknown'),record('/tmp/'+filename).replace('"post":true','"post":{"file":"/tmp/'+filename+'"}'),
    '{"fn":'])assert.throws(()=>normalizeLine(raw));
});
test('Portable export refuses to overwrite either input or an existing export',t=>{
  const dir=mkdtempSync(join(tmpdir(),'rox-recording-'));
  t.after(()=>rmSync(dir,{force:true,recursive:true}));
  const run=out=>spawnSync(process.execPath,[resolve(import.meta.dirname,'../../rox/migration/portable.mjs'),dir,out],{encoding:'utf8'});
  const names=['cases.jsonl','test-inputs.jsonl'],out=join(dir,'portable');
  const raw=record('/tmp/runner/'+filename);
  for(const name of names)writeFileSync(join(dir,name),raw+'\r\n');
  assert.equal(run(dir).status,1);
  assert.equal(run(out).status,0);
  assert.equal(run(out).status,1);
  for(const name of names){
    assert.equal(readFileSync(join(dir,name),'utf8'),raw+'\r\n');
    assert.equal(readFileSync(join(out,name),'utf8'),record(filename)+'\n');
  }
  writeFileSync(join(dir,names[1]),raw);
  const partial=join(dir,'partial');
  assert.equal(run(partial).status,1);
  assert(!existsSync(partial));
});
