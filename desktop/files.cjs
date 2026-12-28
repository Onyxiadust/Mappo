'use strict';
const path=require('node:path');
const {randomUUID}=require('node:crypto');
const {home}=require('./policy.cjs');
const {store,envelope,FileProblem,refuse}=require('./storage.cjs');
const filters=[{name:'MappoStudio map',extensions:['json']}];
function attach({app,ipcMain,owner,dialog,storage}){
 const page=owner.webContents;
 const disk=storage||store({protectedFolders:[path.dirname(process.resourcesPath),app.getPath('userData')]});
 let active=null,candidate=null,epoch=0,busy=false;
 const valid=e=>!owner.isDestroyed()&&!page.isDestroyed()&&e.sender===page&&
  !!e.senderFrame&&e.senderFrame===page.mainFrame&&e.senderFrame.url===home&&page.getURL()===home;
 function reset(){epoch++;active=candidate=null}
 function bind(event,ticket){
  if(!valid(event))return;
  const next=ticket&&candidate?.ticket===ticket?candidate.target:null;
  reset();active=next;
 }
 function handle(channel,job){
  ipcMain.handle(channel,async(event,...args)=>{
   if(!valid(event))return {code:'unavailable'};
   if(busy)return {code:'busy'};
   const start=epoch,current=()=>epoch===start&&valid(event);
   busy=true;
   try{return await job(current,...args)}
   catch(e){
    return {code:e instanceof FileProblem?e.message:channel==='map:open'?'read':'write'};
   }finally{busy=false}
  });
 }
 handle('map:open',async current=>{
  candidate=null;
  const choice=await dialog.showOpenDialog(owner,{title:'Open map',filters,properties:['openFile']});
  if(choice.canceled||!current())return {cancelled:true};
  if(choice.filePaths.length!==1)refuse('read');
  const {text,...target}=await disk.read(choice.filePaths[0]);
  if(!current())return {cancelled:true};
  const ticket=randomUUID();
  // No target changes until the editor has fully admitted this file.
  candidate={ticket,target};
  return {ok:true,ticket,name:path.basename(target.file),text};
 });
 handle('map:save',async(current,text,revision,as)=>{
  if(!Number.isSafeInteger(revision)||revision<0||typeof as!=='boolean')refuse('invalid');
  const id=envelope(text);
  let file=active?.file,newOnly=false;
  if(as||!active){
   const choice=await dialog.showSaveDialog(owner,{title:'Save map as',filters,
    defaultPath:file||path.join(app.getPath('documents'),'new-world.mappo.json'),
    properties:['showOverwriteConfirmation','createDirectory']});
   if(choice.canceled||!choice.filePath||!current())return {cancelled:true};
   file=choice.filePath;
   if(!path.extname(file)){newOnly=true;file+='.mappo.json';}
   file=await disk.destination(file);
  }
  const same=active&&path.relative(active.file,file)==='';
  if(same&&active.id&&active.id!==id)refuse('conflict');
  const result=await disk.write(file,text,same?active:null,current,newOnly);
  if(!current())return {cancelled:true};
  active={...result,id};
  return {ok:true,revision,name:path.basename(file)};
 });
 ipcMain.on('map:bind',bind);
 page.on('render-process-gone',reset);
 page.on('did-start-navigation',e=>{if(e.isMainFrame&&!e.isSameDocument)reset()});
 owner.once('closed',()=>{
  reset();ipcMain.removeListener('map:bind',bind);
  for(const name of ['map:open','map:save'])ipcMain.removeHandler(name);
 });
 return ()=>busy;
}
module.exports={attach};
