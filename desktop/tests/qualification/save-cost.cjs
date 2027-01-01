'use strict';
// Isolate main-process overhead. No editor, file picker, profiles or user maps.
const fs=require('node:fs/promises'),path=require('node:path'),os=require('node:os');
const {EventEmitter}=require('node:events'),assert=require('node:assert/strict');
async function run(root,padding){
 const {home}=require(path.join(root,'policy.cjs'));
 const {attach}=require(path.join(root,'files.cjs'));
 const {store}=require(path.join(root,'storage.cjs'));
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'mappo-save-'));
 const file=path.join(dir,'Straße 日本.mappo.json');
 const owner=new EventEmitter(),page=owner.webContents=new EventEmitter(),ipcMain=new EventEmitter(),handlers={};
 owner.isDestroyed=page.isDestroyed=()=>false;
 page.getURL=()=>home;page.mainFrame={url:home};
 ipcMain.handle=(name,fn)=>handlers[name]=fn;
 ipcMain.removeHandler=name=>delete handlers[name];
 const dialog={showSaveDialog:async()=>({filePath:file})};
 try{
  attach({owner,app:{getPath:()=>dir},ipcMain,dialog,storage:store()});
  const event={sender:page,senderFrame:page.mainFrame};
  const fixture=JSON.parse(await fs.readFile(path.join(__dirname,'../fixtures/rst04-willowmere.mappo.json')));
  if(padding)fixture.syntheticPadding='a'.repeat(padding);
  const samplesMs=[];
  let prior;
  for(let i=0;i<43;i++){
   const text=JSON.stringify({...fixture,savedAt:i});
   const start=performance.now();
   const result=await handlers['map:save'](event,text,i,false);
   const time=performance.now()-start;
   assert(result.ok,result.code);
   if(i>=3)samplesMs.push(time);
   assert.equal(await fs.readFile(file,'utf8'),text);
   if(prior){
    const folder=path.join(dir,'Previous maps'),entries=await fs.readdir(folder);
    assert.equal(entries.length,1);
    assert.equal(await fs.readFile(path.join(folder,entries[0]),'utf8'),prior);
   }
   prior=text;
  }
  const sorted=samplesMs.toSorted((a,b)=>a-b);
  console.log(JSON.stringify({padding,samplesMs,median:(sorted[19]+sorted[20])/2,p95:sorted[37]}));
 }finally{owner.emit('closed');await fs.rm(dir,{recursive:true,force:true})}
}
(async()=>{for(const size of [0,4*1024*1024])await run(path.resolve(process.argv[2]||'desktop'),size)})()
 .catch(err=>{console.error(err);process.exitCode=1});
