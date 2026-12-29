'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {test}=require('node:test');
const {dependencies,assets}=require('./audit.cjs');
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
