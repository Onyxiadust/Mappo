'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {runtime,verifyArchive}=require('./runtime.cjs');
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
 const {api}=await import('@electron-forge/core');
 await api.package({dir:path.resolve(__dirname,'..'),platform,arch:'x64',outDir:target,interactive:false});
 const win=platform==='win32';
 await require('./hardening.cjs').apply(path.join(appdir,win?'MappoStudio.exe':'MappoStudio'),win);
 await require('./verify.cjs')(appdir,platform);
}
run().catch(e=>{console.error(e);process.exitCode=1});
