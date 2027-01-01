'use strict';
const path=require('node:path');
const {randomUUID}=require('node:crypto');
const {home,downloadName}=require('./policy.cjs');
const {store,envelope,FileProblem,refuse}=require('./storage.cjs');
const filters=[{name:'MappoStudio map',extensions:['json']}];
function attach({app,ipcMain,owner,dialog,storage,health}){
 const page=owner.webContents;
 const recent=require('./recent.cjs').library(app.getPath('userData'));
 const remember=file=>recent.remember(file).catch(()=>{});
 const channels=[];
 async function confirm(file,map){
  const {response}=await dialog.showMessageBox(owner,{type:'warning',title:'Replace existing file?',
   message:'Replace “'+path.basename(file)+'”?',detail:map?
    'MappoStudio will keep the previous map in this desktop profile. Choose Cancel to save under another name.':
    'The previous export will be replaced. Choose Cancel to keep both.',
   buttons:['Cancel','Replace'],defaultId:0,cancelId:0,noLink:true});
  return response===1;
 }
 const disk=storage||store({observe:health?.record,protectedFolders:[path.dirname(process.resourcesPath),app.getPath('userData')]});
 let active=null,candidate=null,epoch=0,busy=false;
 const valid=e=>!owner.isDestroyed()&&!page.isDestroyed()&&e.sender===page&&
  !!e.senderFrame&&e.senderFrame===page.mainFrame&&e.senderFrame.url===home&&page.getURL()===home;
 function reset(){epoch++;active=candidate=null}
 function bind(event,ticket){
  if(!valid(event))return;
  const next=ticket&&candidate?.ticket===ticket?candidate.target:null;
  reset();active=next;
  if(active)void remember(active.file);
 }
 function handle(channel,job){
  channels.push(channel);
  ipcMain.handle(channel,async(event,...args)=>{
   if(!valid(event))return {code:'unavailable'};
   if(busy)return {code:'busy'};
   const start=epoch,current=()=>epoch===start&&valid(event);
   busy=true;
   try{return await job(current,...args)}
   catch(e){
    if(e instanceof FileProblem&&e.message==='cancelled')return {cancelled:true};
    if(e.code==='ENOENT')return {code:channel.endsWith(':open')?'missing':'folder'};
    if(['ENOSPC','EDQUOT'].includes(e.code))return {code:'space'};
    if(['EBUSY','EACCES','EPERM','EROFS'].includes(e.code))return {code:'locked'};
    return {code:e instanceof FileProblem?e.message:channel.endsWith(':open')?'read':'write'};
   }finally{busy=false}
  });
 }
 handle('map:recent',async(current,action,id)=>{
  if(action==='clear')await recent.forget(null);
  else if(action==='forget'&&typeof id==='string')await recent.forget(id);
  else if(action!=='list')refuse('invalid');
  return {ok:true,items:await recent.list()};
 });
 handle('map:open',async(current,id,previous=false)=>{
  candidate=null;
  let file;
  if(id===undefined){
   if(previous)refuse('invalid');
   const choice=await dialog.showOpenDialog(owner,{title:'Open map',filters,properties:['openFile']});
   if(choice.canceled||!current())return {cancelled:true};
   if(choice.filePaths.length!==1)refuse('read');
   file=choice.filePaths[0];
  }else{
   if(typeof id!=='string'||typeof previous!=='boolean')refuse('invalid');
   await recent.confirmLocation(id,async target=>{
    const {response}=await dialog.showMessageBox(owner,{
     type:'question',title:'Confirm map location',
     message:previous?'Open the previous copy of “'+path.basename(target)+'”?':'Open “'+path.basename(target)+'”?',
     detail:'Several recent maps share this name. Check the folder before opening.\n\n'+path.dirname(target),
     buttons:['Cancel',previous?'Open previous copy':'Open map'],defaultId:0,cancelId:0,noLink:true});
    return response===1;
   });
   if(!current())return {cancelled:true};
   file=await recent.resolve(id,previous);
   if(previous){
    const text=await disk.previous(file);
    return current()?{ok:true,text,name:'Previous map copy',copy:true}:{cancelled:true};
   }
  }
  const start=performance.now();
  const {text,...target}=await disk.read(file);
  health?.record('read',performance.now()-start);
  if(id!==undefined)envelope(text);
  if(!current())return {cancelled:true};
  const ticket=randomUUID();
  // No target changes until the editor has fully admitted this file.
  candidate={ticket,target};
  return {ok:true,ticket,name:path.basename(target.file),text};
 });
 handle('map:save',async(current,text,revision,as)=>{
  if(!Number.isSafeInteger(revision)||revision<0||typeof as!=='boolean')refuse('invalid');
  const prepared=disk.prepare(text),id=prepared.id;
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
  const start=performance.now();
  const result=await prepared.write(file,same?active:null,current,newOnly,
   {backupPath:recent.backupPath,confirm:()=>confirm(file,true)});
  if(!current())return {cancelled:true};
  health?.record('publish',performance.now()-start);
  active={...result,id};
  await remember(file);
  return {ok:true,revision,name:path.basename(file)};
 });
 handle('asset:open',async(current,kind)=>{
  const {ext}=disk.spec(kind);
  const label={png:'PNG image',preset:'Generation preset',diagnostics:'Diagnostics report'}[kind];
  const choice=await dialog.showOpenDialog(owner,{title:'Open '+label,properties:['openFile'],
    filters:[{name:label,extensions:[ext]}]});
  if(choice.canceled||!current())return {cancelled:true};
  if(choice.filePaths.length!==1)refuse('read');
  const file=choice.filePaths[0],bytes=await disk.readExport(kind,file);
  return current()?{ok:true,name:path.basename(file),bytes}:{cancelled:true};
 });
 handle('asset:save',async(current,kind,name,data)=>{
  const {ext,max}=disk.spec(kind);
  if(!downloadName(name)||!name.endsWith('.'+ext)||
     !(data instanceof Uint8Array)||!data.byteLength||data.byteLength>max)refuse('invalid');
  const label={png:'PNG image',preset:'Generation preset',diagnostics:'Diagnostics report'}[kind];
  const choice=await dialog.showSaveDialog(owner,{title:'Save '+label,filters:[{name:label,extensions:[ext]}],
   defaultPath:path.join(app.getPath('documents'),name),properties:['showOverwriteConfirmation','createDirectory']});
  if(choice.canceled||!choice.filePath||!current())return {cancelled:true};
  const saved=await disk.writeExport(kind,choice.filePath,Buffer.from(data),current,()=>confirm(choice.filePath,false));
  return {ok:true,name:saved};
 });
 const timing=(event,name,value)=>{if(valid(event))health?.timing(name,value)};
 ipcMain.on('desktop:timing',timing);
 handle('desktop:report',async(current,count)=>{
  if(!health)refuse('unavailable');
  const text=health.report(count);
  const result=await dialog.showSaveDialog(owner,{title:'Save desktop report',
   filters:[{name:'Text',extensions:['txt']}],defaultPath:path.join(app.getPath('documents'),'MappoStudio-desktop-'+Date.now()+'.txt')});
  if(!current()||result.canceled||!result.filePath)return {cancelled:true};
  await disk.report(result.filePath,text,current);
  return {ok:true};
 });
 ipcMain.on('map:bind',bind);
 page.on('render-process-gone',reset);
 page.on('did-start-navigation',e=>{if(e.isMainFrame&&!e.isSameDocument)reset()});
 owner.once('closed',()=>{
  reset();ipcMain.removeListener('map:bind',bind);ipcMain.removeListener('desktop:timing',timing);
  for(const name of channels)ipcMain.removeHandler(name);
 });
 return ()=>busy;
}
module.exports={attach};
