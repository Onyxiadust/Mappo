'use strict';
// Sandboxed preload. Neither filesystem paths nor the IPC transport cross this bridge.
const {contextBridge,ipcRenderer}=require('electron');
if(process.isMainFrame&&location.href==='mappo://editor/index.html'){
 contextBridge.exposeInMainWorld('mappoFiles',{
  open:(id,previous)=>ipcRenderer.invoke('map:open',id,previous),
  timing:(name,ms)=>ipcRenderer.send('desktop:timing',name,ms),
  desktopReport:count=>ipcRenderer.invoke('desktop:report',count),
  recent:(action,id)=>ipcRenderer.invoke('map:recent',action,id),
  importAsset:kind=>ipcRenderer.invoke('asset:open',kind),
  exportAsset:(kind,name,bytes)=>ipcRenderer.invoke('asset:save',kind,name,bytes),
  bind:ticket=>ipcRenderer.send('map:bind',ticket),
  save:(text,revision,as)=>ipcRenderer.invoke('map:save',text,revision,as)
 });
}
