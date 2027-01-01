// Separate, diagnostic-only Rust Anything timing set. A 25 MB generated
// benchmark program for the full recording exceeded the CLI's native timing
// timeout. This materializes the first real item of every prepared lot into a
// fresh folder. It never rewrites the full gate, corpus or its statistics.
import {readFileSync as read,writeFileSync as write,copyFileSync,mkdirSync,existsSync} from 'node:fs';
import {join,resolve,dirname} from 'node:path';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import assert from 'node:assert/strict';
const src=resolve(import.meta.dirname,'../..');
const crate='rust/household-vacancy-rs';
assert(process.argv.length===3,'Choose a fresh scratch directory');
const dest=resolve(process.argv[2]);
assert(!existsSync(dest),'Output already exists');
mkdirSync(dest,{recursive:true});
for(const item of ['package.json','rox/migration/household-vacancy.js',
  'rox/Cargo.lock','rox/Cargo.toml','rox/geometry/Cargo.toml','rox/geometry/src/lib.rs',
  'rox/browser/Cargo.toml','rox/browser/src/lib.rs',
  ...['Cargo.toml','Cargo.lock','src/port.rs','src/lib.rs','src/utf16.rs','index.cjs',
      'tests/contract.rs','rust-anything.json','.gitignore'].map(f=>crate+'/'+f)]) {
  mkdirSync(dirname(join(dest,item)),{recursive:true});
  copyFileSync(join(src,item),join(dest,item));
}
const buf=read(join(src,'rox/evidence/household-packed-v1.json.gz'));
const sha=b=>createHash('sha256').update(b).digest('hex');
assert.equal(sha(buf),'e1a84ff9ce3ae9ae777a23ec3056258e6290affb404d1ab369bbb319f985d32f');
const {lots}=JSON.parse(gunzipSync(buf));
const real=lots.map(({packed,cases})=>({fn:'householdVacancy',args:[packed,cases[0].width,cases[0].radius]}));
assert.equal(real.length,347);
const jsonl=real.map(r=>JSON.stringify(r)).join('\n')+'\n';
write(join(dest,'selected.jsonl'),jsonl);
const tool=process.platform==='win32'?'rust-anything.exe':'rust-anything';
for(const [verb,flags] of [
  ['record',['--count','0','--messages','--inputs','selected.jsonl']],
  ['build',[]],['diff',[]],['bench',['--explain']]
]){
  const log=execFileSync(tool,[verb,crate,...flags],{cwd:dest,encoding:'utf8',maxBuffer:10e6});
  write(join(dest,verb+'.log'),log);
  console.log(log.trim());
}
const recorded=read(join(dest,crate,'cases.jsonl'));
const results=recorded.toString().trim().split('\n').map(x=>JSON.parse(x));
const checks=new Set(results.map(item=>JSON.stringify({fn:item.fn,args:item.args})));
assert(real.every(r=>checks.has(JSON.stringify(r))),'One or more source inputs missing');
const summary={kind:'First proposed item in every recorded lot, independent microbenchmark',
  input:sha(jsonl),lotItems:real.length,recorded:results.length,errors:results.filter(r=>'error'in r).length,
  recording:sha(recorded),fullGateModified:false};
write(join(dest,'sample.json'),JSON.stringify(summary,null,2)+'\n');
console.log(JSON.stringify(summary));
