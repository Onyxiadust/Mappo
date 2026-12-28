'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const policy=require('../policy.cjs');
const checks={
  linux:'fac4e412c83c71d4fe78c098aba46486db84e76e7511bce28dfe914ee2c737a3',
  win32:'995589212d0daceb6e37e828dcc565765c343aba9bf2b7acbc4f912c8b1be3b3'
};
async function run(){
 const [platform,editor,archives,output]=process.argv.slice(2);
 if(!Object.hasOwn(checks,platform)||!output)throw Error('Expected win32 or linux, preview directory, archive directory and output directory');
 const target=path.resolve(output);
 const appdir=path.join(target,'MappoStudio-'+platform+'-x64');
 assert(!fs.existsSync(appdir),'Choose a fresh output directory');
 process.env.RST_EDITOR=require('./identity.cjs').verifyInput(editor);
 process.env.RST_ZIPS=path.resolve(archives);
 const zip='electron-v45.8.2-'+platform+'-x64.zip';
 assert.equal(policy.digest(fs.readFileSync(path.resolve(archives,zip))),checks[platform]);
 const {api}=await import('@electron-forge/core');
 await api.package({dir:path.resolve(__dirname,'..'),platform,arch:'x64',outDir:target,interactive:false});
 const win=platform==='win32';
 await require('./hardening.cjs').apply(path.join(appdir,win?'MappoStudio.exe':'MappoStudio'),win);
 await require('./verify.cjs')(appdir,platform);
}
run().catch(e=>{console.error(e);process.exitCode=1});
