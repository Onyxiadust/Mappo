// Prior browser suites resolve a sibling pin. Stage their exact files beside
// the new approved input identity, retaining the original checkpoint tests.
'use strict';
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {execFileSync}=require('node:child_process'),assert=require('node:assert/strict');
const [file,engine,suite]=process.argv.slice(2);
const root=fs.mkdtempSync(path.join(os.tmpdir(),'rviv-controls-'));
const current=path.join(root,'tests','rviv07e');
function copy(from,to=from){
 const bytes=fs.readFileSync(path.resolve(__dirname,from)),target=path.resolve(current,to);
 fs.mkdirSync(path.dirname(target),{recursive:true});fs.writeFileSync(target,bytes);
 assert.deepEqual(fs.readFileSync(target),bytes);
}
try{
 assert.equal(engine,'chromium');
 assert(['handoff','reload','labels'].includes(suite));
 copy('../../scripts/development/preview-browser.cjs');copy('../../scripts/development/native-browser-policy.mjs');
 copy('reference.json');copy('../batch04/plateaus.json');
 copy('../rco01/common.cjs');copy('../rco06/rv4-select.cjs');
 copy('../rrs/performance/rv4/layer.js');
 copy('../'+(suite==='labels'?'rfx02':'rfx01')+'/'+suite+'.cjs',suite+'.cjs');
 const env={...process.env};
 if(suite!=='handoff')env.NODE_PATH=[path.dirname(path.dirname(require.resolve('playwright'))),env.NODE_PATH].filter(Boolean).join(path.delimiter);
 execFileSync(process.execPath,['--expose-internals',path.join(current,suite+'.cjs'),path.resolve(file),engine],{env,stdio:'inherit'});
}finally{fs.rmSync(root,{recursive:true,force:true})}
