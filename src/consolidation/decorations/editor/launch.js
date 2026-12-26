// editor · launch · nwMountPreview
import {
  blocked, camera, changeLayer, clearHover, creationBlock, decorations, doc, el, exitVertexMode, host, insertAtContext,
  layers, pendingWork, startAutomaticDrawing, startLandDraft, surveyMode, surveyReset, vertexMode,
  warn, waterKind, workbench,
} from "mappo:context";
import {
  nwMountAddMenu,
} from "./library.js";

nwMountAddMenu(doc,(kind,choice,draw)=>{
   if(vertexMode()!=='off')exitVertexMode();
   if(surveyMode!=='off')surveyReset(true);
   el('nw-frontage-pick').checked=false;
   workbench.clearObject();clearHover();
   el('nw-tool-select').click();
   if(kind.startsWith('decor:')){decorations.start(kind.slice(6),choice,draw);return;}
   if(kind==='mountain'){
    if(layers.locked.has('terrainBand'))return warn('Unlock terrain before drawing a mountain.');
    if(layers.solo&&layers.solo!=='terrainBand')return warn('Leave layer isolation to draw a mountain.');
    if(layers.hidden.has('terrainBand'))changeLayer('show','terrainBand');
    startLandDraft('mountain');return;
   }
   if(kind==='forest'){
    const denial=creationBlock('decor');if(denial)return warn(denial);
    if(el('nw-scatter-panel').hidden)el('nw-scatter-toggle').click();
    el('nw-scatter-new').focus();return;
   }
   if(kind==='lake'||kind==='river'){
    waterKind.value=kind;
    startLandDraft(kind==='river'?'river-route':'waterBody');return;
   }
   if(kind==='road'){startAutomaticDrawing(false);return;}
   insertAtContext(kind,{base:host.view(),point:{x:camera.x,y:camera.y}},true);
  },()=>{
   const resume=el('nw-scatter-resume');
   if(resume&&!resume.parentElement.hidden){resume.click();return false;}
   if(!camera||pendingWork()){blocked();return false;}
   return true;
  });
