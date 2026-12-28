'use strict';
// Test-only copies. Never write a variant to disk or load one in the editor.
const assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const variants={
 read:['const plain=nwDecodedScope?.m===m&&nwDecodedScope.project===project;', 'const plain=false;'],
 address:["if(map.single&&typeof id==='string'","if(false&&typeof id==='string'"],
 stage:['const privateRead=studioDraft&&editorQualifiedProfile','const privateRead=false&&editorQualifiedProfile'],
 shape:['const staged=job&&NW_GEO_REVIEW_METERS','const staged=false&&NW_GEO_REVIEW_METERS'],
 freeze:['const freeze=privateRead?nwFreezeDraftTree:nwHostFreeze;', 'const freeze=nwHostFreeze;'],
 registration:['nextFacts.registerWorld(detached.project,m,privateRead)','nextFacts.registerWorld(detached.project,m,false)'],
 frontage:["if(phase==='frontage'){","if(phase==='frontage')return nwTownDocument(base);if(phase==='frontage'){"],
 shelves:['if(!phase){\n    const input=pending??nwReadGenerationDocument(base)','if(!phase)return pending?structuredClone(pending):nwTownDocument(base);if(!phase){\n    const input=pending??nwReadGenerationDocument(base)'],
 literals:['if(literal.test(text)){','if(false){'],
 coordinates:['if(compact&&(prefix===','if(false&&(prefix===']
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
