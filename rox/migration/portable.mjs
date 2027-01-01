// Recording provenance is useful. A developer's absolute path is not.
// Preserve the wire bytes, including the numeric edge-case encodings.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {gunzipSync} from 'node:zlib';

const root=resolve(import.meta.dirname,'../..');
const crate='rust/household-vacancy-rs';
const names=Object.freeze({
  tests:'rox/migration/fixture-runner.mjs',
  inputs:'artifacts/rox-inputs/household.jsonl'
});
const fixtures=[
  ['rox/evidence/ra-initial-cases.jsonl.gz',7877,22,7439,'6f6a733420f886e23a5ca73c38a407e813f673af2e5c954a3ced6b7c1f0e1697'],
  [crate+'/cases.jsonl',7884,29,7439,'ca92220205c5fa428dc108126fcfd5c41c452b58f54d3a86fd14afa711f62181'],
  [crate+'/test-inputs.jsonl',29,29,0,'340c0000e7ec206d1a544ebadc72afacceaef64ea9b1af1accbed8f3630f17bc']
];

export function normalizeLine(line) {
  const item=JSON.parse(line);
  assert.equal(item.fn,'householdVacancy');
  const from=item.from;
  if(from==null)return line;
  if(from.source==='boundary'){
    assert.deepEqual(from,{source:'boundary'});
    return line;
  }
  assert(Object.hasOwn(names,from.source),'Unknown provenance');
  const local=names[from.source];
  assert(Number.isSafeInteger(from.line)&&from.line>0);
  assert.deepEqual(Object.keys(from).sort(),['file','line','source']);
  assert.equal(typeof from.file,'string');
  const file=from.file.replaceAll('\\','/');
  assert(file===local||file.endsWith('/'+local),'Unexpected fixture origin');
  if(from.file===local)return line;
  const field='"file":'+JSON.stringify(from.file);
  assert.equal(line.split(field).length,2,'Ambiguous source path');
  const normalized=line.replace(field,'"file":'+JSON.stringify(local));
  from.file=local;
  assert.deepEqual(JSON.parse(normalized),item);
  return normalized;
}
function check(){
  for(const [filename,count,tests,inputs,pin] of fixtures){
    const bytes=readFileSync(join(root,filename));
    const body=filename.endsWith('.gz')?gunzipSync(bytes,{maxOutputLength:24*1024*1024}):bytes;
    assert.equal(createHash('sha256').update(body).digest('hex'),pin,filename);
    const rows=body.toString('utf8').trimEnd().split(/\r?\n/);
    assert.equal(rows.length,count);
    const bySource={tests:0,inputs:0};
    for(const row of rows){
      assert.equal(normalizeLine(row)===row,true,'Absolute fixture path');
      const key=JSON.parse(row).from?.source;
      if(Object.hasOwn(bySource,key))bySource[key]++;
    }
    assert.deepEqual(bySource,{tests,inputs});
    console.log('Verified portable recording',filename,count);
  }
}
function exportPortable(src,out){
  // Read the raw recording from a disposable crate and refuse to overwrite it.
  const files=['cases.jsonl','test-inputs.jsonl'].map(name=>{
    const text=readFileSync(join(src,name),'utf8');
    assert(text.endsWith('\n'),'Expected one record per line');
    return [name,text.split(/\r?\n/).slice(0,-1).map(normalizeLine).join('\n')+'\n'];
  });
  mkdirSync(out);
  for(const [name,data] of files)writeFileSync(join(out,name),data,{flag:'wx'});
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
  const args=process.argv.slice(2);
  if(args.length===1&&args[0]==='--check')check();
  else if(args.length===2)exportPortable(...args.map(p=>resolve(p)));
  else throw Error('Use --check or supply a raw recording directory and a fresh output directory');
}
