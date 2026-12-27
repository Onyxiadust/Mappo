// Generate only from the pinned prior editor. Both builds replay the same IDs.
const fs=require('node:fs'),{launch}=require('./setup.cjs');
(async()=>{
 const {p,load,close}=await launch(process.argv[2],'A','firefox');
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
  fs.writeFileSync(__dirname+'/cases.json',JSON.stringify(saved)+'\n',{flag:'wx'});
 }finally{await close()}
})();
