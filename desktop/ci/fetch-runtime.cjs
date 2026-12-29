'use strict';
// CI setup only. Fetch the same verified Electron and FFmpeg inputs for both hosts.
const fs=require('node:fs');
const path=require('node:path');
const {execFileSync}=require('node:child_process');
const {version,runtime,verifyArchive,ffmpeg,verifyFFmpegArchive}=require('../packaging/runtime.cjs');
const [platform,folder]=process.argv.slice(2);
fs.mkdirSync(folder);
for(const [asset,verify] of [[runtime(platform),verifyArchive],[ffmpeg(platform),verifyFFmpegArchive]]){
  const url='https://github.com/electron/electron/releases/download/v'+version+'/'+asset.filename;
  execFileSync(process.platform==='win32'?'curl.exe':'curl',
    ['--fail','--silent','--show-error','--location','--proto','=https','--retry','2',
     '--max-time','120',url,'-o',path.resolve(folder,asset.filename)],{stdio:'inherit'});
  verify(platform,folder);
}
