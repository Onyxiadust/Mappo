'use strict';
// Exercise Windows resource handling on Linux without launching an executable.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {NtExecutable, NtExecutableResource, Resource} = require('resedit');
const {apply,verify} = require('./windows.cjs');

function fixture(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(),'mappo-identity-'));
  t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
  const filename = path.join(dir,'MappoStudio.exe');
  const exe = NtExecutable.createEmpty(false,false);
  const res = NtExecutableResource.from(exe);
  const language = {lang:1033,codepage:1200};
  Resource.VersionInfo.create(1033,{},[
    {...language,values:{CompanyName:'Runtime vendor',ProductName:'Original'}}
  ]).outputToResourceEntries(res.entries);
  res.entries.push({type:14,id:1,lang:1033,codepage:0,bin:Uint8Array.of(0,0,1,0,0,0).buffer},
    {type:'INTEGRITY',id:'ELECTRONASAR',lang:1033,codepage:0,bin:Uint8Array.of(10,20,30).buffer});
  res.outputResource(exe);
  fs.writeFileSync(filename,Buffer.from(exe.generate()));
  return filename;
}

test('Windows product resources reproduce and preserve ASAR metadata',t=>{
  const first = fixture(t), second = fixture(t);
  apply(first);
  apply(second);
  verify(first);
  assert.deepEqual(fs.readFileSync(first),fs.readFileSync(second));
  const {entries} = NtExecutableResource.from(NtExecutable.from(fs.readFileSync(first)));
  const marker = entries.find(r=>r.type==='INTEGRITY' && r.id==='ELECTRONASAR');
  assert.deepEqual([...new Uint8Array(marker.bin)],[10,20,30]);
  const [info] = Resource.VersionInfo.fromEntries(entries);
  const strings = info.getStringValues({lang:1033,codepage:1200});
  assert.equal(strings.CompanyName,undefined);
  assert.equal(strings.LegalCopyright,'Copyright © 2026 Jeremy Europe');
  assert(fs.readFileSync(path.join(__dirname,'../../START-HERE.txt'),'utf8').includes(strings.LegalCopyright));
  assert.equal(strings.ProductName,'MappoStudio');
  assert.equal(strings.ProductVersion,require('../../package.json').version);
  assert.equal(strings.FileVersion,strings.ProductVersion.replace('-rst.','.'));
});

test('Windows verification rejects stale names and icon substitutions',t=>{
  const file = fixture(t);
  apply(file);
  const bytes = fs.readFileSync(file);
  for (const [signature,error] of [
    [Buffer.from('Copyright © 2026 Jeremy Europe','utf16le'),/product identity/],
    [Buffer.from('MappoStudio.exe','utf16le'),/product identity/],
    [Buffer.from('89504e470d0a1a0a','hex'),/icon differs/]
  ]) {
    const bad = Buffer.from(bytes), index = bad.indexOf(signature);
    assert(index>=0);
    bad[index] ^= 1;
    fs.writeFileSync(file,bad);
    assert.throws(()=>verify(file),error);
  }
});
