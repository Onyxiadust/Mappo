'use strict';
const assert = require('node:assert/strict');
const {test} = require('node:test');
const fs = require('node:fs');
const {join} = require('node:path');
const {tmpdir} = require('node:os');
const {createHash} = require('node:crypto');
const {execFileSync} = require('node:child_process');
const {ffmpeg,version,verifyArchive,verifyFFmpegArchive,installFFmpeg} = require('./runtime.cjs');

const archives = process.env.MAPPO_RUNTIME_ARCHIVES;
const selected = process.env.MAPPO_RUNTIME_PLATFORM;
if(selected!==undefined){
  assert(['linux','win32'].includes(selected),'Unknown runtime test platform');
  assert(archives,'MAPPO_RUNTIME_ARCHIVES required when a platform is selected');
}
if(archives!==undefined)assert(archives,'Expected an archive directory');
const sha = file=>createHash('sha256').update(fs.readFileSync(file)).digest('hex');
function fixture(t) {
  const folder = fs.mkdtempSync(join(tmpdir(),'mappo-media-'));
  t.after(()=>fs.rmSync(folder,{force:true,recursive:true}));
  return folder;
}

test('media pins track the exact desktop release and platform',()=>{
  assert.equal(version,'45.8.2');
  assert.throws(()=>ffmpeg('darwin'),/Unknown target/);
  const entries = ['win32','linux'].map(ffmpeg);
  const hashes = entries.flatMap(pin=>[pin.sha256,pin.librarySha256,pin.stockSha256]);
  assert.equal(new Set(hashes).size,6);
  for(const hash of hashes)assert.match(hash,/^[a-f0-9]{64}$/);
});

for(const platform of ['win32','linux']){
  const pin = ffmpeg(platform);
  test(platform+' refuses missing or corrupt inputs, stale versions and unexpected originals',t=>{
    const folder = fixture(t);
    const library = join(folder,pin.member);
    assert.throws(()=>verifyFFmpegArchive(platform,folder),{code:'ENOENT'});
    fs.writeFileSync(join(folder,pin.filename),'unapproved');
    assert.throws(()=>verifyFFmpegArchive(platform,folder),/FFmpeg archive digest/);
    fs.writeFileSync(library,'unexpected');
    fs.writeFileSync(join(folder,'version'),'0.0.0');
    assert.throws(()=>installFFmpeg(platform,folder,folder),/Wrong Electron version/);
    fs.writeFileSync(join(folder,'version'),version);
    assert.throws(()=>installFFmpeg(platform,folder,folder),/original Electron FFmpeg/);
    assert.equal(fs.readFileSync(library,'utf8'),'unexpected');
  });

  // During a package replay, check the actual archive pair without launching either runtime.
  if(archives && (!selected || selected===platform))test(platform+' installs only the verified Chromium library over clean stock',t=>{
    const host = fixture(t), invalid = fixture(t);
    const stock = verifyArchive(platform,archives);
    execFileSync(process.platform==='win32'?'python':'python3',[
      '-I','-c','import sys,zipfile; zipfile.ZipFile(sys.argv[1]).extractall(sys.argv[2],["version",sys.argv[3]])',
      stock,host,pin.member]);
    const target = join(host,pin.member);
    const control = join(host,'original');
    fs.linkSync(target,control);
    assert.equal(sha(target),pin.stockSha256);
    assert.throws(()=>installFFmpeg(platform,invalid,host),{code:'ENOENT'});
    fs.writeFileSync(join(invalid,pin.filename),'wrong bytes');
    assert.throws(()=>installFFmpeg(platform,invalid,host),/FFmpeg archive digest/);
    assert.equal(sha(target),pin.stockSha256);
    assert.equal(installFFmpeg(platform,archives,host),target);
    assert.equal(sha(control),pin.stockSha256);
    assert.equal(sha(target),pin.librarySha256);
    assert.equal(fs.statSync(target).size,pin.bytes);
    assert.throws(()=>installFFmpeg(platform,archives,host),/original Electron FFmpeg/);
    assert.deepEqual(fs.readdirSync(host).sort(),[pin.member,'original','version'].sort());
  });
}
