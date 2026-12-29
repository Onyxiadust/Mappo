'use strict';
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const fs = require('node:fs');
const {resolve} = require('node:path');
const {inflateRawSync} = require('node:zlib');

const version = require('../package.json').devDependencies.electron;
const checks = {
  linux:'fac4e412c83c71d4fe78c098aba46486db84e76e7511bce28dfe914ee2c737a3',
  win32:'995589212d0daceb6e37e828dcc565765c343aba9bf2b7acbc4f912c8b1be3b3'
};
// Electron publishes a separate Chromium-configured FFmpeg archive per target.
const media = require('./ffmpeg.json');
const sha = bytes=>createHash('sha256').update(bytes).digest('hex');

function runtime(platform) {
  assert(Object.hasOwn(checks,platform),'Unknown target');
  assert.equal(version,media.version,'Review Electron and FFmpeg pins after upgrade');
  return {filename:'electron-v'+version+'-'+platform+'-x64.zip',sha256:checks[platform]};
}
function ffmpeg(platform) {
  runtime(platform);
  assert.equal(media[platform].filename,'ffmpeg-v'+version+'-'+platform+'-x64.zip');
  assert.equal(media[platform].member,platform==='linux'?'libffmpeg.so':'ffmpeg.dll');
  return {...media[platform]};
}
function regular(path) {
  assert(fs.lstatSync(path).isFile(),'Expected a regular file '+path);
  return fs.readFileSync(path);
}
function checked(folder,{filename,sha256},label) {
  const path = resolve(folder,filename);
  const data = regular(path);
  assert.equal(sha(data),sha256,label+' archive digest');
  return {path,data};
}
function verifyArchive(platform,folder) {
  return checked(folder,runtime(platform),'Electron').path;
}
function verifyFFmpegArchive(platform,folder) {
  return checked(folder,ffmpeg(platform),'FFmpeg').path;
}

function installFFmpeg(platform,archives,folder) {
  const pin = ffmpeg(platform);
  assert(fs.lstatSync(folder).isDirectory(),'Expected a runtime directory');
  assert.equal(regular(resolve(folder,'version')).toString().trim(),version,'Wrong Electron version');
  const target = resolve(folder,pin.member);
  assert.equal(sha(regular(target)),pin.stockSha256,'Expected the original Electron FFmpeg library');

  // Only the exact pinned ZIP bytes reach this point. Both releases start
  // with one deflated member, no flags or extra fields. Never unpack paths.
  const {data} = checked(archives,pin,'FFmpeg');
  assert.equal(data.readUInt32LE(0),0x04034b50);
  assert.equal(data.readUInt16LE(6),0);
  assert.equal(data.readUInt16LE(8),8);
  assert.equal(data.readUInt32LE(22),pin.bytes);
  assert.equal(data.readUInt16LE(26),pin.member.length);
  assert.equal(data.readUInt16LE(28),0);
  const start = 30 + pin.member.length;
  assert.equal(data.toString('utf8',30,start),pin.member);
  const bytes = inflateRawSync(data.subarray(start,start+data.readUInt32LE(18)),{maxOutputLength:pin.bytes});
  assert.equal(sha(bytes),pin.librarySha256,'FFmpeg member digest');

  // Replace the directory entry, never write through a potentially shared inode.
  const stage = fs.mkdtempSync(resolve(folder,'.ffmpeg-'));
  try {
    const temp = resolve(stage,pin.member);
    fs.writeFileSync(temp,bytes,{flag:'wx',mode:platform==='linux'?0o755:0o644});
    fs.renameSync(temp,target);
    assert.equal(sha(regular(target)),pin.librarySha256,'Installed FFmpeg digest');
  } finally {
    fs.rmSync(stage,{recursive:true,force:true});
  }
  return target;
}
module.exports={runtime,verifyArchive,version,ffmpeg,verifyFFmpegArchive,installFFmpeg};
if(require.main===module){
  const [platform,archives,action,folder] = process.argv.slice(2);
  if(action==='ffmpeg-info')console.log(JSON.stringify(ffmpeg(platform)));
  else if(action==='ffmpeg')console.log(verifyFFmpegArchive(platform,archives));
  else if(action==='install-ffmpeg')console.log(installFFmpeg(platform,archives,folder));
  else {
    assert.equal(action,undefined,'Unknown runtime operation');
    console.log(verifyArchive(platform,archives));
  }
}
