'use strict';
const {app,BrowserWindow,dialog,Menu,ipcMain,protocol,session,screen} = require('electron');
const fs=require('node:fs'), path=require('node:path');
const policy=require('./policy.cjs');
// Keep the same profile, partition and app identity so existing checkpoints remain available.
let profileReady=false;
try{
 const profile=path.join(app.getPath('appData'),'MappoStudio-RST-02');
 fs.mkdirSync(profile,{recursive:true});
 app.setPath('userData',profile);
 app.setPath('sessionData',profile);
 profileReady=true;
}catch{
 // A temporary substitute would hide the user's recovery and recent maps.
 dialog.showErrorBox('MappoStudio could not start',
  'The desktop profile is unavailable. Check that your account can access its application data folder, then reopen MappoStudio.');
}
app.enableSandbox();
app.setAppUserModelId('MappoStudio.Prototype.RST02');
protocol.registerSchemesAsPrivileged([{scheme:'mappo',privileges:{standard:true,secure:true}}]);
let win,focusWhenReady=false;
function showExisting(){
 if(!win||win.isDestroyed()||win.webContents.isLoadingMainFrame()){focusWhenReady=true;return}
 if(win.isMinimized())win.restore();
 win.show();win.focus();
}
function startFailed(){
 if(win?.isDestroyed())return;
 dialog.showErrorBox('MappoStudio could not start','The verified editor could not load. Extract the complete original ZIP into a new folder and try again.');
 app.exit(1);
}
function start() {
  const location=path.join(process.resourcesPath,policy.file);
  const stat=fs.lstatSync(location);
  if(!stat.isFile()||stat.size!==policy.editor.bytes)throw Error('Editor unavailable');
  const data=policy.verify(fs.readFileSync(location));
  const ses=session.fromPartition('persist:rst02');
  ses.protocol.handle('mappo',req=>policy.isDocument(req)
    ? new Response(data,{headers:{
      'Content-Type':'text/html; charset=utf-8','Content-Security-Policy':policy.csp,
      'X-Content-Type-Options':'nosniff','Cache-Control':'no-store','Referrer-Policy':'no-referrer'
    }})
    : new Response(null,{status:404}));
  ses.webRequest.onBeforeRequest((request,done)=>done({cancel:!policy.permitted(request)}));
  ses.setPermissionRequestHandler((_contents,_permission,done)=>done(false));
  ses.setPermissionCheckHandler(()=>false);
  ses.setDevicePermissionHandler(()=>false);
  ses.setDisplayMediaRequestHandler((_request,answer)=>answer(null));
  ses.setBluetoothPairingHandler((_details,answer)=>answer({confirmed:false}));

  Menu.setApplicationMenu(null);
  const {width,height}=screen.getPrimaryDisplay().workAreaSize;
  win=new BrowserWindow({
    width:Math.min(width,1500),height:Math.min(height,960),minWidth:720,minHeight:480,
    title:policy.editor.name+' · '+policy.editor.milestone,backgroundColor:'#163c34',show:false,
    webPreferences:{session:ses,preload:path.join(__dirname,'preload.cjs'),sandbox:true,contextIsolation:true,nodeIntegration:false,
      nodeIntegrationInWorker:false,nodeIntegrationInSubFrames:false,webSecurity:true,allowRunningInsecureContent:false,webviewTag:false,navigateOnDragDrop:false,
      spellcheck:false,devTools:false}
  });
  const owner=win, page=win.webContents;
  page.setWindowOpenHandler(()=>({action:'deny'}));
  // The main process owns navigation. Anchor downloads use will-download.
  for(const event of ['will-navigate','will-frame-navigate','will-redirect','will-attach-webview'])
    page.on(event,e=>e.preventDefault());
  owner.on('page-title-updated',e=>e.preventDefault());
  const {monitor,displays}=require('./health.cjs');
  const health=monitor({app,owner,screen});
  displays({owner,screen,powerMonitor:require('electron').powerMonitor});
  const nativeBusy=require('./files.cjs').attach({app,ipcMain,owner,dialog,health});
  require('./lifecycle.cjs').manage({app,owner,dialog,session:ses,startFailed,nativeBusy});
  owner.once('ready-to-show',()=>{if(!owner.isDestroyed())owner.show()});
  page.on('did-finish-load',()=>{if(focusWhenReady){focusWhenReady=false;showExisting()}});
  owner.once('closed',()=>{win=null});
  return owner.loadURL(policy.home);
}
if(!profileReady)app.exit(1);
else if(process.platform==='win32' && !app.requestSingleInstanceLock())app.quit();
else if(policy.disabledSwitches.some(flag=>app.commandLine.hasSwitch(flag))){
 app.whenReady().then(()=>{
  dialog.showErrorBox('Launch options blocked','Open MappoStudio directly without debugging, extension or sandbox overrides.');
  app.exit(1);
 });
}else{
 app.on('second-instance',showExisting);
 app.on('window-all-closed',()=>app.quit());
 app.whenReady().then(start).catch(startFailed);
}
