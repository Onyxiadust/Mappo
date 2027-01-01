'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const pol=require('../policy.cjs');
module.exports=async function verify(folder,platform){
 const archive=path.resolve(folder,'resources','app.asar');
 const asar=await import('@electron/asar');
 const names=asar.listPackage(archive).map(n=>n.replaceAll('\\','/')).sort();
 assert.deepEqual(names,['/files.cjs','/health.cjs','/lifecycle.cjs','/main.cjs','/package.json','/policy.cjs','/preload.cjs','/recent.cjs','/storage.cjs']);
 for(const n of ['main.cjs','policy.cjs','lifecycle.cjs','files.cjs','preload.cjs','recent.cjs','storage.cjs','health.cjs'])assert.deepEqual(asar.extractFile(archive,n),fs.readFileSync(path.join(__dirname,'..',n)));
 const manifest=JSON.parse(asar.extractFile(archive,'package.json'));
 const {name,productName,version,description,main}=require('../package.json');
 assert.equal(main,'main.cjs');assert.equal(productName,'MappoStudio');
 assert.deepEqual(manifest,{name,productName,version,description,main,editor:pol.editor},
   'Unexpected packaged metadata or development fields');
 for(const name of names){
   const b=asar.extractFile(archive,name.slice(1)),entry=asar.statFile(archive,name.slice(1));
   if(name.endsWith('.cjs'))new (require('node:vm').Script)(b.toString('utf8'),{filename:name});
   assert(!entry.unpacked);
   assert.equal(entry.integrity.algorithm,'SHA256');
   assert.equal(entry.integrity.hash,pol.digest(b));
   assert.deepEqual(entry.integrity.blocks,[pol.digest(b)]);
 }
 assert(!manifest.dependencies&&!manifest.devDependencies);
 const editor=pol.verify(fs.readFileSync(path.join(folder,'resources',pol.file)));
 const files=fs.readdirSync(path.join(folder,'resources')).sort();
 assert.deepEqual(files,[pol.file,'app.asar'].sort());
 for(const n of ['LICENSE','LICENSES.chromium.html','version','icudtl.dat','resources.pak'])assert(fs.statSync(path.join(folder,n)).size>0,n);
 assert.equal(fs.readFileSync(path.join(folder,'version'),'utf8').trim(),require('./runtime.cjs').version);
 const win=platform==='win32';
 require('./licensing/audit.cjs').verify(folder,platform);
 const executable=path.join(folder,win?'MappoStudio.exe':'MappoStudio');
 await require('./hardening.cjs').verify(executable,archive,win);
 const exe=fs.readFileSync(executable);
 if(win){
   const guide=path.join(folder,'START-HERE.txt');
   assert(fs.lstatSync(guide).isFile());
   assert.deepEqual(fs.readFileSync(guide),fs.readFileSync(path.join(__dirname,'../START-HERE.txt')));
   require('./branding/windows.cjs').verify(executable);
   assert.equal(exe.readUInt16LE(),0x5a4d);
   const offset=exe.readUInt32LE(0x3c);assert.equal(exe.readUInt32LE(offset),0x4550);
   assert.equal(exe.readUInt16LE(offset+4),0x8664);assert.equal(exe.readUInt16LE(offset+24),0x20b);
   assert.equal(exe.readUInt16LE(offset+24+68),2);
   // PE32+ security directory. The unsigned distribution has no certificate table.
   assert.equal(exe.readBigUInt64LE(offset+24+112+4*8),0n,'Unexpected certificate table');
 }else{assert.equal(exe.readUInt32BE(),0x7f454c46);assert.equal(exe.readUInt16LE(18),62)}
 console.log('PASS',platform,'x64, runtime, notices, allowlisted ASAR, editor',editor.length,pol.sha);
 console.log('Executable',pol.digest(exe),'ASAR',pol.digest(fs.readFileSync(archive)));
};
if(require.main===module)module.exports(...process.argv.slice(2)).catch(e=>{console.error(e);process.exitCode=1});
