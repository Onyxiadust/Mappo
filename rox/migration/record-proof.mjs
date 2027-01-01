// A Rust Anything recording includes absolute paths in its provenance. Its
// integrity check covers those paths. Keep the authenticated original in a
// private working directory and compare only a separate normalized copy.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {copyFileSync,existsSync,mkdirSync,readFileSync} from 'node:fs';
import {dirname,join,resolve,relative,isAbsolute} from 'node:path';
import {createHash} from 'node:crypto';

const root=resolve(import.meta.dirname,'../..');
assert.equal(process.argv.length,3,'Supply a fresh private directory outside this checkout');
const cwd=resolve(process.argv[2]);
const rel=relative(root,cwd);
assert(rel==='..'||rel.startsWith('../')||rel.startsWith('..\\')||isAbsolute(rel),'Keep raw recordings outside the checkout');
assert(!existsSync(cwd),'Output already exists');
const crate='rust/household-vacancy-rs';
const env={...process.env,CARGO_NET_OFFLINE:'true',CARGO_TARGET_DIR:join(cwd,'target')};
if(process.platform==='win32')env.LOCALAPPDATA=join(cwd,'local-cache');
const invoke=(tool,...args)=>execFileSync(tool,args,{cwd,env,stdio:'inherit'});
const version=(tool,...args)=>execFileSync(tool,args,{cwd,env,encoding:'utf8'}).trim();
const sha=file=>createHash('sha256').update(readFileSync(file)).digest('hex');
mkdirSync(cwd);
assert.equal(process.version,'v24.24.0');
assert.equal(version('rust-anything','--version'),'rust-anything 6.5.0');
assert.match(version('rustc','--version'),/^rustc 1\.101\.0 /);
assert.match(version('wasm-bindgen','--version'),/^wasm-bindgen 0\.2\.132(?: |$)/);
for(const name of [
  'package.json','rox/Cargo.toml','rox/Cargo.lock','rox/geometry/Cargo.toml','rox/geometry/src/lib.rs',
  'rox/browser/Cargo.toml','rox/browser/src/lib.rs','rox/evidence/household-packed-v1.json.gz',
  'rox/evidence/household-packed-sample.json',...['household-vacancy.js','fixture-runner.mjs','export-inputs.mjs',
    'portable.mjs'].map(f=>'rox/migration/'+f),
  ...['Cargo.toml','Cargo.lock','rust-anything.json','index.cjs','src/lib.rs','src/port.rs','src/utf16.rs',
    'tests/contract.rs'].map(f=>crate+'/'+f)
]){
  const dest=join(cwd,name);
  mkdirSync(dirname(dest),{recursive:true});
  copyFileSync(join(root,name),dest);
}
invoke(process.execPath,'rox/migration/export-inputs.mjs');
invoke('rust-anything','record',crate,'--inputs','artifacts/rox-inputs/household.jsonl',
  '--messages','--from-tests','--',process.execPath,'rox/migration/fixture-runner.mjs');
const receipt=JSON.parse(readFileSync(join(cwd,crate,'recorded-from.json')));
assert.equal(receipt.cases,7884);
assert.equal(receipt.dropped,0);
assert.equal(receipt.coverage.reached,114);
assert.equal(receipt.coverage.lines,114);
assert.equal(receipt.loosened.messages,true);
assert.equal(receipt.loosened.float_tolerance,null);
invoke(process.execPath,'rox/migration/portable.mjs',crate,'portable');
for(const file of ['cases.jsonl','test-inputs.jsonl']){
  assert.equal(sha(join(cwd,'portable',file)),sha(join(root,crate,file)),'Recording differs from the portable fixture');
}
invoke('cargo','test','--locked','--offline','--manifest-path',crate+'/Cargo.toml');
// The first gate establishes the local test inventory. The second verifies it.
for(const step of ['cases','build','diff','gate','gate'])invoke('rust-anything',step,crate);
console.log('Verified 7,884 fresh recorded answers against the portable fixtures and Rust adapter.');
