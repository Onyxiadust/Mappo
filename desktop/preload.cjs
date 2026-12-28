'use strict';
// Sandboxed preload. Neither filesystem paths nor the IPC transport cross this bridge.
const {contextBridge,ipcRenderer}=require('electron');
if(process.isMainFrame&&location.href==='mappo://editor/index.html'){
 contextBridge.exposeInMainWorld('mappoFiles',{
  open:()=>ipcRenderer.invoke('map:open'),
  bind:ticket=>ipcRenderer.send('map:bind',ticket),
  save:(text,revision,as)=>ipcRenderer.invoke('map:save',text,revision,as)
 });
}
