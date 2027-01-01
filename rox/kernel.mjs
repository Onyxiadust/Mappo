// Produce a declared source asset with a single offline payload. The editor
// compiler never reads another HTML file, patches generated code or runs Cargo.
import {execFileSync} from 'node:child_process';
import {readFileSync, writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {join} from 'node:path';
import assert from 'node:assert/strict';

const cwd=import.meta.dirname;
const target=join(cwd,'target');
const sha=buf=>createHash('sha256').update(buf).digest('hex');
const verify=process.argv.includes('--check');
assert(process.argv.length===(verify?3:2),'Use only --check');
// rustc embeds the geometry file name in its bounds-check diagnostics. Use
// the original trial's exact relative spelling on every host. This is a
// compiler input, so the check still compares the unmodified output bytes.
const origin='geometry/src/lib.rs';
const remap='--remap-path-prefix='+origin+'='+origin.replaceAll('/','\\');
const config='target.wasm32-unknown-unknown.rustflags = '+JSON.stringify([remap]);
execFileSync('cargo',['build','--offline','--locked','--target','wasm32-unknown-unknown',
  '--config',config,'--release','-p','rox-browser','--target-dir',target],{cwd,stdio:'inherit'});
const bytes=readFileSync(join(target,'wasm32-unknown-unknown/release/rox_browser.wasm'));
const mod=new WebAssembly.Module(bytes);
assert.deepEqual(WebAssembly.Module.imports(mod),[]);
const instance=new WebAssembly.Instance(mod,{});
assert.equal(instance.exports.rox_abi(),1);
const declaration='// ROX offline Rust asset. Reproduce with node rox/kernel.mjs. SHA-256 '+sha(bytes)+
  '\nexport const roxKernel="'+bytes.toString('base64')+'";\n';
const dest=join(cwd,'../src/consolidation/rox/kernel.js');
if(!verify)writeFileSync(dest,declaration);
assert.equal(sha(readFileSync(dest)),sha(declaration),'Embedded WASM differs from the locked Rust source');
console.log(JSON.stringify({bytes:bytes.length,sha256:sha(bytes),declarationSha256:sha(declaration),
  imports:0,rustc:execFileSync('rustc',['--version'],{encoding:'utf8'}).trim()}));
