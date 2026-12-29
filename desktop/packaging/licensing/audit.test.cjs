'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {test}=require('node:test');
const {dependencies,assets,mapUsage,compilerNotices}=require('./audit.cjs');
const lock=require('../../package-lock.json').packages;

test('dependency review covers license drift, extra runtime modules and changed packages',()=>{
  assert.equal(dependencies(lock).length,128);
  const name='node_modules/electron';
  for(const change of [{dev:false},{license:''},{license:'ISC'},{integrity:'changed'}]){
    const changed={...lock,[name]:{...lock[name],...change}};
    assert.throws(()=>dependencies(changed),/Review/);
  }
});

test('maps and thumbnails match their source and reject unknown assets',()=>{
  const root=path.resolve(__dirname,'../../../src/consolidation/elevation/examples');
  const source=['high-pass.js','catalogue.js'].map(name=>fs.readFileSync(path.join(root,name),'utf8')).join('\n');
  assert.equal(assets(source).length,9);
  assert.throws(()=>assets(source.replace('UklGR','YklGR')),/Review embedded asset/);
  assert.throws(()=>assets(source+'\n'+'A'.repeat(96)),/Review embedded resources/);
  assert.throws(()=>assets(source+'\n@font-face {}'),/Review embedded font/);
});

test('map grant accompanies the app and rejects missing, swapped or altered terms',t=>{
  const folder=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'mappo-terms-'));
  t.after(()=>fs.rmSync(folder,{recursive:true,force:true}));
  const name='MAP-USAGE.txt',file=path.join(folder,name);
  const desktop=path.resolve(__dirname,'../..');
  assert.throws(()=>mapUsage(folder),{code:'ENOENT'});
  fs.copyFileSync(path.join(desktop,'THIRD-PARTY-NOTICES.txt'),file);
  assert.throws(()=>mapUsage(folder),/Changed packaged map usage/);
  fs.copyFileSync(path.join(desktop,name),file);
  mapUsage(folder);
  fs.appendFileSync(file,'Credit required.');
  assert.throws(()=>mapUsage(folder),/Changed packaged map usage/);
});

test('the pinned DXC notice must accompany the Windows compiler and appear in the index',t=>{
  const folder=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'mappo-dxc-'));
  t.after(()=>fs.rmSync(folder,{recursive:true,force:true}));
  const name='DXC-ThirdPartyNotices.txt',file=path.join(folder,name);
  const index=Buffer.from(name);
  assert.deepEqual(compilerNotices(folder,'linux',index),[]);
  assert.throws(()=>compilerNotices(folder,'win32',index),{code:'ENOENT'});
  fs.copyFileSync(path.join(__dirname,'../..',name),file);
  assert.deepEqual(compilerNotices(folder,'win32',index),[name]);
  assert.throws(()=>compilerNotices(folder,'linux',index),/Unexpected Windows compiler/);
  assert.throws(()=>compilerNotices(folder,'win32',Buffer.alloc(0)),/Missing link/);
  fs.appendFileSync(file,'\n');
  assert.throws(()=>compilerNotices(folder,'win32',index),/Review Windows compiler/);
});
