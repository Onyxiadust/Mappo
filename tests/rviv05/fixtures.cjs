'use strict';
// Only the pinned prior editor may generate the shared comparison file.
// A current check exercises generation and reopening without writing it.
const fs=require('node:fs'),assert=require('node:assert/strict');
const {launch,currentFixtures}=require('./setup.cjs');
const [file,mode]=process.argv.slice(2);
assert(process.argv.length===3||process.argv.length===4&&mode==='--check-current');
(async()=>{
 const {p,load,close,pin,version}=await (mode?currentFixtures(file):launch(file,'A','chromium'));
 const saved={};
 try{
  for(const map of ['width','vertex','bridge','slope','lake','settlement','Small']){
   const id=await load(map);
   const doc=await p.evaluate(()=>JSON.parse(Mappo.world.exportArchive()));
   if(!['Small','lake','settlement'].includes(map)){
    const [x,y]=map==='slope'?[60,70]:map==='vertex'?[50,52]:[50,50];
    doc.workspace={schemaVersion:2,view:{camera:{x,y,zoom:14},fitOnLoad:false}};
   }
   saved[map]={doc,id};console.log(map,id);
  }
  if(mode){
   for(const [map,{doc,id}] of Object.entries(saved)){
    const reopened=await p.evaluate(text=>{
     Mappo.world.importArchive({text,replace:true});
     return JSON.parse(Mappo.world.exportArchive()).project;
    },JSON.stringify(doc));
    assert.deepEqual(reopened,doc.project,map);
    assert(reopened.world.entities.some(e=>e.id===id),map);
   }
   console.log('PASS current fixtures, generated and reopened',Object.keys(saved).length,'chromium',version,pin);
  }else{
   fs.writeFileSync(__dirname+'/cases.json',JSON.stringify(saved)+'\n',{flag:'wx'});
  }
 }finally{await close()}
})();
