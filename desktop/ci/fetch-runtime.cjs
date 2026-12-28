'use strict';
// CI setup only. Feed the exact same archive pin to Forge and the test host.
const fs=require('node:fs');
const path=require('node:path');
const {execFileSync}=require('node:child_process');
const {version,runtime,verifyArchive}=require('../packaging/runtime.cjs');
const [platform,folder]=process.argv.slice(2);
const {filename}=runtime(platform);
fs.mkdirSync(folder);
const url='https://github.com/electron/electron/releases/download/v'+version+'/'+filename;
execFileSync(process.platform==='win32'?'curl.exe':'curl',
  ['--fail','--silent','--show-error','--location','--proto','=https','--retry','2',
   '--max-time','120',url,'-o',path.resolve(folder,filename)],{stdio:'inherit'});
verifyArchive(platform,folder);
