'use strict';
// Test-only copies. Never write a variant to disk or load one in the editor.
const assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const variants={
 structure:['job?nwDraftStructureRows(project,m,job,!!nwActiveDraftGeometry(m))','false?nwDraftStructureRows(project,m,job,!!nwActiveDraftGeometry(m))'],
 terrain:['buildings,cache?narrow:null','buildings,null'],
 ordering:['!fragmentCache&&!measureOnly&&!save&&keys.length>1&&keys.length<=16','false'],
 envelope:['entry=nwGenerationInputs.get(bytes)','entry=null'],
 cliff:['generated&&edges.length>=16','false']
};
module.exports=(source,name)=>{
 const [a,b]=variants[name];
 assert.equal(source.split(a).length,2,name);
 return source.replace(a,b);
};
if(require.main===module){
 let ref;
 for(const key of ['default',...Object.keys(variants),'monitor']){
  const log=execFileSync(process.execPath,[require.resolve('./timing.cjs'),process.argv[2],'candidate','first',key==='monitor'?'trace':'plain'],
   {encoding:'utf8',env:{...process.env,CONTROLLED:'1',TEST_VARIANT:key in variants?key:''}});
  const row=JSON.parse(log);
  ref??=row;
  for(const k of ['full','archive','geometry','homes','covers'])assert.deepEqual(row[k],ref[k]);
  console.log(key,row.total,row.archive,row.full,row.maxRSS);
 }
 console.log('PASS individual worker bypasses and monitoring, matching canonical archive and plan');
}
