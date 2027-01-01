'use strict';
const path=require('node:path');
const policy=require('./policy.cjs');

// Ask the verified document before starting Chromium's timed native unload.
// DOM dispatch reports listener exceptions separately from cancellation.
const checkEdits=`(()=>{
 if(!window.Mappo||document.readyState!=='complete')return null;
 let failed=false;
 const onError=()=>{failed=true};
 window.addEventListener('error',onError);
 try{
  const clean=window.dispatchEvent(new Event('beforeunload',{cancelable:true}));
  return failed?null:clean;
 }finally{window.removeEventListener('error',onError)}
})()`;

// Keep file operations and the editor's own beforeunload decision independent.
function manage({app,owner,dialog,session,startFailed,nativeBusy=()=>false}){
 const page=owner.webContents,pending=new Set();
 let prompting=false,notice=false,stopped=false,checking=null,approved=null;
 const warn=(title,message)=>{
   if(notice||owner.isDestroyed())return;
   notice=true;
   dialog.showMessageBox(owner,{type:'warning',title,message}).catch(()=>{}).finally(()=>{notice=false});
 };
 const busy=()=>{
   if(!pending.size&&!prompting&&!nativeBusy())return false;
   if(nativeBusy())warn('File operation in progress','Finish the current map operation before closing.');
   else if(pending.size)warn('Download in progress','Finish or cancel the current download before closing.');
   return true;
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
 function discard(){
  prompting=true;
  try{
   const choice=dialog.showMessageBoxSync(owner,{type:'warning',title:'Unsaved work',
    message:'Discard unsaved edits or a Generation Studio draft?',
    detail:'Stay to finish editing or save a copy. Verify your file before leaving.',
    buttons:['Stay','Discard and leave'],defaultId:0,cancelId:0,noLink:true});
   return choice===1;
  }finally{prompting=false}
 }
 function invalidate(){
  clearTimeout(checking?.timer);
  checking=approved=null;
 }
 function current(frame){
  return !stopped&&!owner.isDestroyed()&&!page.isDestroyed()&&!page.isLoadingMainFrame()&&
   page.getURL()===policy.home&&frame===page.mainFrame&&frame.url===policy.home;
 }
 function failed(request){
  if(checking!==request)return;
  invalidate();
  warn('Editor not ready','Could not check for unsaved work. The editor is staying open. Try again when it responds.');
 }
 async function check(request){
  try{
   const frame=page.mainFrame;
   if(!current(frame))return failed(request);
   const clean=await frame.executeJavaScript(checkEdits);
   if(checking!==request)return;
   clearTimeout(request.timer);
   if(typeof clean!=='boolean'||!current(frame))return failed(request);
   if(busy()||(!clean&&!discard()))return;
   if(checking!==request||!current(frame)||busy())return;
   // A clean editor still gets its normal native veto. Only an explicit
   // discard can skip a second timed unload and its duplicate prompt.
   if(clean){approved=frame;owner.close()}
   else owner.destroy();
  }catch{failed(request)}
  finally{if(checking===request)checking=null}
 }
 function requestClose(event){
  event.preventDefault();
  if(checking||approved||stopped||busy())return;
  const request=checking={};
  request.timer=setTimeout(()=>failed(request),15000);
  void check(request);
 }
 session.on('will-download',download);
 owner.on('close',event=>{
  const frame=approved;
  approved=null;
  if(stopped||frame&&current(frame)){
   if(busy())event.preventDefault();
   return;
  }
  requestClose(event);
 });
 app.on('before-quit',requestClose);
 // Windows can still terminate the process forcibly. Never start an async save here.
 owner.on('query-session-end',event=>{if(checking||busy())event.preventDefault()});
 owner.once('closed',()=>{
   invalidate();
   session.removeListener('will-download',download);
   app.removeListener('before-quit',requestClose);
 });
 page.on('did-start-navigation',details=>{if(details.isMainFrame)invalidate()});
 page.on('will-prevent-unload',event=>{
  if(!checking&&!busy()&&discard()&&!busy())event.preventDefault();
 });
 page.on('before-input-event',(event,input)=>{if(policy.reloadKey(input))event.preventDefault()});
 page.on('render-process-gone',(_event,details)=>{
   invalidate();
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
