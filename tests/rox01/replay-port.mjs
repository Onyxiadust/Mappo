// Independent replay for all frozen calls, with positive and negative controls.
// The verifier runs on the true Rust adapter and never updates the recordings.
import {execFileSync,spawnSync} from 'node:child_process';
import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs';
import {join,resolve} from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';

assert.equal(process.argv.length,3,'Provide a new temporary directory');
const src=resolve(import.meta.dirname,'../..'),dir=resolve(process.argv[2]);
assert(!existsSync(dir),'Output already exists');
mkdirSync(dir,{recursive:true});
const library=join(dir,'librox_geometry.rlib');
const run=join(dir,process.platform==='win32'?'batch-replay.exe':'batch-replay');
const compile=args=>execFileSync('rustc',['-C','opt-level=3','-D','warnings',...args],{cwd:src,stdio:'inherit'});
compile(['--edition=2021','--crate-name=rox_geometry','--crate-type=rlib','rox/geometry/src/lib.rs','-o',library]);
compile(['--edition=2024','--extern','rox_geometry='+library,'tests/rox01/native-adapter.rs','-o',run]);
const input=readFileSync(join(src,'rust/household-vacancy-rs/cases.jsonl'));
const digest=createHash('sha256').update(input).digest('hex');
assert.equal(digest,'ca92220205c5fa428dc108126fcfd5c41c452b58f54d3a86fd14afa711f62181');
const rows=input.toString('utf8').trim().split(/\r?\n/);
const number=(k,v)=>{
  if(!(v && typeof v==='object' && Object.hasOwn(v,'$num')))return v;
  assert(['Infinity','-Infinity','NaN','-0'].includes(v.$num));
  return Number(v.$num);
};
function encode(change){
  const data=Buffer.alloc(25<<20);
  let at=data.write('ROX1','ascii'),modified=-1;
  at=data.writeUInt32LE(rows.length,at);
  for(const [i,line] of rows.entries()){
    const item=JSON.parse(line,number);
    assert.equal(item.fn,'householdVacancy');
    assert.equal(item.post,true);
    const [lot,width,radius]=item.args;
    assert(Array.isArray(lot));
    at=data.writeUInt32LE(lot.length,at);
    for(const x of [width,radius,...lot]){
      assert.equal(typeof x,'number');
      at=data.writeDoubleLE(x,at);
    }
    if(Object.hasOwn(item,'error')){
      assert.equal(item.error_type,'RangeError');
      let tag={'invalid household dimensions':-1,'invalid household lot':-2}[item.error];
      assert(tag===-1||tag===-2);
      if(change==='error' && modified<0){tag=tag===-1?-2:-1;modified=i+1}
      at=data.writeInt32LE(tag,at);
    }else{
      assert(item.ok.every(v=>v===0||v===1));
      at=data.writeInt32LE(item.ok.length,at);
      if(change==='flag' && item.ok.length && modified<0){item.ok[0]=1-item.ok[0];modified=i+1}
      data.set(item.ok,at);
      at+=item.ok.length;
    }
  }
  assert(at<=data.length);
  return {input:data.subarray(0,at),modified};
}
const negatives=[];
for(const change of ['flag','error']){
  const {input,modified}=encode(change);
  assert(modified>0);
  const check=spawnSync(run,[],{input,encoding:'utf8'});
  assert.equal(check.status,2);
  assert.equal(check.stderr.trim(),'Unexpected answer at recording row '+modified);
  negatives.push({change,row:modified,refused:true});
}
const results=JSON.parse(execFileSync(run,[],{input:encode().input,encoding:'utf8'}));
assert.deepEqual([results.count,results.rejected,results.flags],[7884,424,445755]);
assert.equal(results.nanosPerSweep.length,20);
const sorted=results.nanosPerSweep.toSorted((a,b)=>a-b);
const summary={kind:'Native stateless Rust adapter with input clone and result drop. No JavaScript or WASM in timed loop.',
 digest,negatives,rustc:execFileSync('rustc',['--version'],{encoding:'utf8'}).trim(),
 warmupSweeps:4,...results,medianNsPerCall:(sorted[9]+sorted[10])/(2*results.count)};
writeFileSync(join(dir,'summary.json'),JSON.stringify(summary,null,2)+'\n');
console.log(JSON.stringify(summary));
