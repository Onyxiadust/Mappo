// node --test tests/rdg11/locator.test.mjs
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {copyFileSync,mkdirSync,mkdtempSync,readFileSync,rmSync,symlinkSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {dirname,join,resolve} from 'node:path';
import test from 'node:test';
import selector from '../../scripts/development/current-preview.cjs';

const root=resolve(import.meta.dirname,'../..');
const bridge='tests/current_preview.py',script='scripts/development/current-preview.cjs';
const bytes=Buffer.from('test preview');
const digest=createHash('sha256').update(bytes).digest('hex');
const pin={milestone:'RW-27B',sha256:digest,bytes:bytes.length};
const native={...pin,inventorySha256:'1'.repeat(64),referenceSha256:'2'.repeat(64)};
const write=(dir,path,value)=>writeFileSync(join(dir,path),JSON.stringify(value));
function fixture(t){
 const dir=mkdtempSync(join(tmpdir(),'mappo-locator-'));
 t.after(()=>rmSync(dir,{recursive:true,force:true}));
 mkdirSync(join(dir,'tests/rw27b'),{recursive:true});
 write(dir,selector.locatorPath,{milestone:pin.milestone});
 return dir;
}
function pins(dir){
 write(dir,'tests/rw27b/reference.json',pin);
 write(dir,'tests/rw27b/native.json',native);
 return selector.currentPreview(dir);
}

test('selection needs no build output or reviewed hashes, verification needs both pins',t=>{
 const dir=fixture(t);
 assert.deepEqual(selector.locatePreview(dir),{
  id:'rw27b',milestone:'RW-27B',filename:'MappoStudio-RW-27B.html',
  referencePath:'tests/rw27b/reference.json',nativePath:'tests/rw27b/native.json'
 });
 assert.throws(()=>selector.currentPreview(dir),/reference.json/);
 write(dir,'tests/rw27b/reference.json',pin);
 assert.throws(()=>selector.currentPreview(dir),/native.json/);
 const current=pins(dir);
 assert.deepEqual(current.native,native);
 assert.deepEqual(current.reference,pin);
});

test('a missing, unsafe, ambiguous or linked selector cannot redirect verification',t=>{
 const dir=fixture(t);
 for(const milestone of [null,5,'','rw-04','..','../rw01','RW/11','RW-10\n','RW-10.b','RW-11/../../old']){
  write(dir,selector.locatorPath,{milestone});
  assert.throws(()=>selector.locatePreview(dir));
 }
 write(dir,selector.locatorPath,{milestone:'RW-27B',id:'rw27'});
 assert.throws(()=>selector.locatePreview(dir));
 rmSync(join(dir,selector.locatorPath));
 assert.throws(()=>selector.locatePreview(dir));
 write(dir,'other.json',{milestone:'RW-27B'});
 symlinkSync(join(dir,'other.json'),join(dir,selector.locatorPath));
 assert.throws(()=>selector.locatePreview(dir),/regular file/);
});

test('stale, partial and substituted current pins fail closed',t=>{
 const dir=fixture(t),current=pins(dir);
 for(const [path,data] of [[current.referencePath,pin],[current.nativePath,native]]){
  for(const damage of [{milestone:'RW-26'},{sha256:'0'},{sha256:'A'.repeat(64)},{bytes:0},{bytes:1.1}]){
   write(dir,path,{...data,...damage});
   assert.throws(()=>selector.currentPreview(dir));
  }
  write(dir,path,data);
 }
 write(dir,current.nativePath,{...native,inventorySha256:null});
 assert.throws(()=>selector.currentPreview(dir));
 rmSync(join(dir,current.nativePath));
 write(dir,'substitute.json',native);
 symlinkSync(join(dir,'substitute.json'),join(dir,current.nativePath));
 assert.throws(()=>selector.currentPreview(dir),/regular file/);
});

test('filename, byte count, content and receipt must independently match',t=>{
 const current=pins(fixture(t));
 const verify=(file,data,receipt)=>selector.verifyPreviewIdentity(file,data,receipt,current);
 verify(current.filename,bytes,pin);
 assert.throws(()=>verify('MappoStudio-RW-27.html',bytes,pin),/filename/);
 assert.throws(()=>verify(current.filename,bytes.subarray(1),pin),/length/);
 assert.throws(()=>verify(current.filename,Buffer.alloc(bytes.length),pin),/digest/);
 for(const change of [{bytes:0},{sha256:'3'.repeat(64)},{milestone:'RW-27'}])
  assert.throws(()=>verify(current.filename,bytes,{...pin,...change}));
});

test('Python and CLI consumers follow one pointer, archived checks keep their own pins',t=>{
 const dir=fixture(t),previous=pins(dir);
 for(const file of [script,bridge]){
  mkdirSync(dirname(join(dir,file)),{recursive:true});
  copyFileSync(join(root,file),join(dir,file));
 }
 const run=(tool,args)=>execFileSync(tool,args,{cwd:dir,encoding:'utf8'}).trim();
 const python=tag=>run('python3',['-B','-c',
  'import runpy; print(runpy.run_path("tests/current_preview.py")["preview_pin"]('+tag+'))']);
 assert.deepEqual(JSON.parse(run(process.execPath,[script])),previous);
 assert.equal(python(''),digest);
 mkdirSync(join(dir,'tests/rdg41'));
 const next={milestone:'RDG-41',sha256:'4'.repeat(64)};
 write(dir,'tests/rdg41/reference.json',{...pin,...next});
 write(dir,'tests/rdg41/native.json',{...native,...next});
 write(dir,selector.locatorPath,{milestone:next.milestone});
 assert.equal(run(process.execPath,[script,'filename']),'MappoStudio-RDG-41.html');
 assert.equal(python(''),next.sha256);
 assert.equal(python('"rw27b"'),previous.reference.sha256);
 assert.equal(readFileSync(join(dir,previous.referencePath),'utf8'),JSON.stringify(pin));
});
