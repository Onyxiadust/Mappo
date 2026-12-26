// Replay the original probes in memory. Their historical string loaders are
// replaced by the scoped adapter. Keep the seeded sequence and assertions.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {opened,sha}=require('../rco01/common.cjs');
const dir=path.join(__dirname,'../rrs/performance');
function pinned(name,digest,start){
 const file=opened(path.join(dir,name));
 assert.equal(file.sha256,digest,'Review changed probe '+name);
 const text=file.bytes.toString();
 assert.equal(text.split(start).length,2);
 return text.slice(text.indexOf(start));
}

// Compare the original and planted Studio handoffs before feeding the same
// saved document back into the original picker. The historical probe still
// requires exact output from both Studio density and file round trips.
function paired(old,api){
 const {conversion}=require('../rco05/maps-rows.cjs');
 return {...old,decoratedWorld(bytes,density){
  const previous=old.decoratedWorld(bytes,density);
  const accepted=api.nwCreateEditorHost();
  accepted.open(new Uint8Array(previous));
  const saved=accepted.save();
  const read=(engine,input)=>{
   const {savedAt,...doc}=JSON.parse(Buffer.from(input));
   const {scatter,project,palette,canvas}=doc;
   return {doc,scatter:engine.nwScatterPresentation(scatter,project,palette,canvas.decorations).instances};
  };
  const check=conversion(read(old,previous),read(api,saved),'Studio at '+density);
  assert(check.seeded>0);
  // Keep the original clock in the historical comparison.
  const doc=JSON.parse(Buffer.from(saved));
  doc.savedAt=JSON.parse(Buffer.from(previous)).savedAt;
  return Buffer.from(JSON.stringify(doc));
 }};
}

function corpus(old,api,candidate,planted=false){
 const original=pinned('picking.cjs','cf187eb468b1398e9c22e5a4a2d7235d8bb123ec853de12807164be6fad693b7','const read = (dir, name, digest)');
 const rows=[];
 let edges=0,pruned=0;
 function audit(name,plan,p,cam,kind,hits,local,permit){
  const ref=old.window(plan,p,cam.zoom);
  assert.deepEqual(old.pick(ref,p,cam,kind),hits);
  assert.deepEqual(api.pick(plan,p,cam,kind),hits);
  if(local.areas.length<plan.areas.length)pruned++;
  let ordered=null;
  if(kind==='auto'){
   ordered=old.edge(plan,p,cam,permit,hits);
   assert.deepEqual(old.edge(ref,p,cam,permit,hits),ordered);
   assert.deepEqual(api.edge(plan,p,cam,permit,hits),ordered);
   edges++;
  }
  rows.push([name,p,cam.zoom,kind,hits,ordered]);
 }
 const marker='    assert.deepEqual(a, b);';
 assert.equal(original.split(marker).length,2);
 const source=original.replace(marker,marker+'\n    audit(name,plan,p,cam,kind,a,local,n%2?allowed:mask);');
 const result=new Function('fs','path','__dirname','fixtures','assert','hash','old','api','candidate','audit',
  "'use strict';\n"+source+'\nreturn {n,nonempty,bridges};')(
   fs,path,dir,path.join(dir,'../fixtures'),assert,sha,planted?paired(old,api):old,api,candidate,audit);
 assert.equal(rows.length,result.n);
 assert(pruned>0);
 return {...result,edges,pruned,signature:sha(JSON.stringify(rows))};
}

function indexCheck(before,after){
 const probe=pinned('rv5/index-check.cjs','762f3a26756522b98194db264b5b2014c615ff39817680da6744b9dc27b78cff','let n=0,auth=0,layouts=0');
 const result=new Function('fs','require','__dirname','assert','before','after',
  "'use strict';\n"+probe+'\nreturn {n,auth,layouts};')(fs,require,path.join(dir,'rv5'),assert,before,after);
 assert.deepEqual(result,{n:3342,auth:26736,layouts:1115});
 return result;
}
module.exports={corpus,indexCheck};
