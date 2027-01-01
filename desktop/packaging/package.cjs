'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {runtime,verifyArchive,verifyFFmpegArchive,installFFmpeg}=require('./runtime.cjs');
async function run(){
 const [platform,editor,archives,output]=process.argv.slice(2);
 if(!output)throw Error('Expected win32 or linux, preview directory, archive directory and output directory');
 runtime(platform);
 const target=path.resolve(output);
 const appdir=path.join(target,'MappoStudio-'+platform+'-x64');
 assert(!fs.existsSync(appdir),'Choose a fresh output directory');
 process.env.RST_EDITOR=require('./identity.cjs').verifyInput(editor);
 process.env.RST_ZIPS=path.resolve(archives);
 verifyArchive(platform,archives);
 verifyFFmpegArchive(platform,archives);
 const {api}=await import('@electron-forge/core');
 await api.package({dir:path.resolve(__dirname,'..'),platform,arch:'x64',outDir:target,interactive:false});
 installFFmpeg(platform,archives,appdir);
 const win=platform==='win32';
 const exe=path.join(appdir,win?'MappoStudio.exe':'MappoStudio');
 if(win)require('./branding/windows.cjs').apply(exe);
 await require('./hardening.cjs').apply(exe,win);
 for(const name of ['THIRD-PARTY-NOTICES.txt','MAP-USAGE.txt',...(win?['START-HERE.txt','DXC-ThirdPartyNotices.txt']:[])]){
  const source=path.join(__dirname,'..',name);
  assert(fs.lstatSync(source).isFile(),name);
  fs.copyFileSync(source,path.join(appdir,name),fs.constants.COPYFILE_EXCL);
 }
 await require('./verify.cjs')(appdir,platform);
}
run().catch(e=>{console.error(e);process.exitCode=1});
