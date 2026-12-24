// Trusted test files only. Bind the original entry without running its DOM
// mount. The separate browser test runs the whole unmodified script.
const assert=require('node:assert/strict');
const {join}=require('node:path');
const {createCanvas,Canvas,DOMMatrix,Path2D,ImageData}=require('@napi-rs/canvas');
const {script,reference,opened,sha,parseJS,writeNew}=require('../rco01/common.cjs');
const suites={relief:require('./relief.cjs'),slopes:require('./slopes.cjs'),
  roads:require('./roads.cjs'),bridges:require('./bridges.cjs')};
const names=[...new Set(Object.values(suites).flatMap(s=>s.names))];
function expose(input,profile){
  const {source}=script(input.bytes.toString('utf8'));
  const tree=parseJS(source);
  const root=tree.body[0].expression.callee.body.body;
  let body=root;
  if(profile){
    const unit=root.find(n=>n.declarations?.[0]?.id.name==='__unit0');
    body=unit.declarations[0].init.callee.body.body;
    assert.equal(body.at(-1).type,'ReturnStatement');
    assert(body.at(-1).argument.properties.some(n=>n.key.name==='nwMountPreview'));
  }else{
    assert.equal(body.at(-1).expression.callee.name,'nwMountPreview');
  }
  const content=source.slice(body[0].start,body.at(-1).start);
  const doc={createElement:()=>createCanvas(1,1)};
  const run=new Function('document','Path2D','DOMMatrix','ImageData','OffscreenCanvas',
    "'use strict';\n"+content+'\nreturn {'+names.join(',')+'};');
  return run(doc,Path2D,DOMMatrix,ImageData,Canvas);
}

const [left,right,expected,output,frames]=process.argv.slice(2);
assert([6,7].includes(process.argv.length),'compare.cjs RRS-05.html direct.html independent-sha256 new.json [fresh-frames.json]');
const pictures={};
const record=frames?(key,png)=>{pictures[key]=png.toString('base64');}:null;
const a=opened(left),b=opened(right);
assert.notEqual(a.id,b.id);
assert.equal(a.sha256,reference);
assert.equal(b.sha256,expected);
const A=expose(a,false), B=expose(b,true);
const report={reference:a.sha256,candidate:b.sha256,tests:{}};
for(const [label,run] of Object.entries(suites)){
  const fixtures=join(__dirname,'fixtures');
  const original=run(A,fixtures,B,record);
  const actual=run(B,fixtures,A);
  assert.deepEqual(actual,original,label+' differs from the restored reference');
  const digest=sha(JSON.stringify(actual));
  report.tests[label]={digest,result:actual};
  console.log('PASS',label,digest);
}
for(const f of [a,b])assert.equal(opened(f.path).sha256,f.sha256);
report.passed=true;
if(frames){
  assert.equal(Object.keys(pictures).length,18);
  writeNew(frames,pictures);
}
writeNew(output,report);
