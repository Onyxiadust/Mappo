'use strict';
const path=require('node:path');
const policy=require('./policy.cjs');

// Keep file operations and the editor's own beforeunload decision independent.
function manage({app,owner,dialog,session,startFailed,nativeBusy=()=>false}){
 const page=owner.webContents,pending=new Set();
 let prompting=false,notice=false,stopped=false;
 const warn=(title,message)=>{
   if(notice||owner.isDestroyed())return;
   notice=true;
   dialog.showMessageBox(owner,{type:'warning',title,message}).catch(()=>{}).finally(()=>{notice=false});
 };
 const guard=event=>{
   if(!pending.size&&!prompting&&!nativeBusy())return;
   event.preventDefault();
   if(nativeBusy())warn('File operation in progress','Finish the current map operation before closing.');
   else if(pending.size)warn('Download in progress','Finish or cancel the current download before closing.');
 };
 function download(event,item,source,frame){
   if(stopped||!policy.downloadAllowed(page,source,frame,item)){
    event.preventDefault();
    warn('Download stopped','Only local JSON and PNG copies from this editor are allowed.');
    return;
   }
   try{
    item.setSaveDialogOptions({defaultPath:path.join(app.getPath('downloads'),item.getFilename()),
     title:'Save a copy',properties:['showOverwriteConfirmation','createDirectory']});
    pending.add(item);
    item.once('done',(_event,state)=>{
     pending.delete(item);
     if(state==='interrupted')warn('Download interrupted','The download did not finish. Keep the map open and save another copy.');
    });
   }catch{
    pending.delete(item);event.preventDefault();
    warn('Download stopped','The save dialog could not open. Keep your map open and try again.');
   }
 }
 session.on('will-download',download);
 owner.on('close',guard);
 app.on('before-quit',guard);
 // Windows can still terminate the process forcibly. Do not attempt an async save here.
 owner.on('query-session-end',guard);
 owner.once('closed',()=>{
   session.removeListener('will-download',download);
   app.removeListener('before-quit',guard);
 });
 page.on('will-prevent-unload',event=>{
  if(prompting||pending.size||nativeBusy())return;
  prompting=true;
  try{
   const choice=dialog.showMessageBoxSync(owner,{type:'warning',title:'Unsaved work',
    message:'Discard unsaved edits or a Generation Studio draft?',
    detail:'Stay to finish editing or save a copy. Verify your file before leaving.',
    buttons:['Stay','Discard and leave'],defaultId:0,cancelId:0,noLink:true});
   if(choice===1&&!pending.size&&!nativeBusy())event.preventDefault();
  }finally{prompting=false}
 });
 page.on('before-input-event',(event,input)=>{if(policy.reloadKey(input))event.preventDefault()});
 page.on('render-process-gone',(_event,details)=>{
   if(details.reason==='clean-exit'||owner.isDestroyed()||stopped)return;
   stopped=true;
   // Only a dead renderer may be replaced without the usual edit confirmation.
   const choice=dialog.showMessageBoxSync(owner,{type:'error',title:'Editor stopped',
    message:'MappoStudio stopped unexpectedly.',
    detail:'Unsaved work may be lost. Reopen the editor and check Settings → Map recovery for a completed checkpoint. Verify any downloads.',
    buttons:['Reopen editor','Close'],defaultId:0,cancelId:1,noLink:true});
   if(owner.isDestroyed())return;
   if(choice===1&&!pending.size&&!nativeBusy()){owner.close();return}
   stopped=false;
   page.loadURL(policy.home).catch(startFailed);
 });
}
module.exports={manage};
