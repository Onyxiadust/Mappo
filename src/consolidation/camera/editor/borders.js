// editor · borders · nwMountPreview
import {
  NW_TERRAIN_ADMISSION,
} from "mappo:native";
import {
  adminAllowed, camera, canvas, diagnosticError, doc, gesture, hoverId, layerShown, review, selectedId,
  settlementPicking, surveyMode, vertexMode, workbench,
} from "mappo:context";
import {
  nwDrawSettlementBorders,
} from "../labels/settlements.js";
import {
  rel10dPrefix,
} from "../../elevation/terrain/contours.js";

export let panInk=null,inkShown=false;

export function movePanInk(view,plan,width,height,dpr){
  const px=Math.ceil(width/8),py=Math.ceil(height/8);
  const w=Math.ceil((width+2*px)*dpr),h=Math.ceil((height+2*py)*dpr);
  if(w*h>1600000||w>4096||h>4096||!layerShown||(gesture&&!gesture.cameraPan)||
     selectedId||hoverId||review||diagnosticError||surveyMode!=='off'||vertexMode()!=='off'||
     workbench.fullControls||!settlementPicking()||!NW_TERRAIN_ADMISSION)return false;
  const allowed=adminAllowed(view);
  if(!panInk||panInk.w!==w||panInk.h!==h||panInk.dpr!==dpr||
     panInk.width!==width||panInk.height!==height||panInk.plan!==plan||
     panInk.allowed!==allowed){
   panInk?.box.remove();panInk=null;
   // Keep the existing path when viewport-dependent terrain labels
   // already require a moving overlay. A further layer slowed those pans.
   if(plan.areas.some(a=>a.kind==='terrainBand'&&(!a.generatedTerrain||a.id.startsWith(rel10dPrefix))))return false;
   if(!plan.areas.some(a=>a.kind==='settlement'&&allowed.has(a.id)))return false;
   const box=doc.createElement('div'),tile=doc.createElement('canvas');
   tile.width=w;tile.height=h;
   const pen=tile.getContext('2d');
   if(!pen||pen.isContextLost?.())return false;
   box.className='nw-pan-ink';box.setAttribute('aria-hidden','true');
   box.style.cssText='position:absolute;left:0;top:0;pointer-events:none;contain:strict;overflow:hidden;width:'+width+'px;height:'+height+'px';
   tile.style.cssText='position:absolute;left:0;top:0;pointer-events:none;max-width:none;max-height:none;transform-origin:0 0;will-change:transform;width:'+w/dpr+'px;height:'+h/dpr+'px';
   box.append(tile);canvas.after(box);
   panInk={box,tile,pen,w,h,dpr,width,height,zoom:camera.zoom,allowed,plan};
  }
  const ink=panInk,{pen,tile}=ink;
  if(pen.isContextLost?.())return false;
  let dx=(ink.x-camera.x)*camera.zoom,dy=(camera.y-ink.y)*camera.zoom;
  let scale=camera.zoom/ink.zoom;
  const fits=ink.x!==undefined&&scale>=.86&&scale<=1.16&&
   Math.abs(dx)+width/2+2<=(width/2+px)*scale&&
   Math.abs(dy)+height/2+2<=(height/2+py)*scale;
  if(!fits){
   pen.resetTransform();pen.clearRect(0,0,w,h);
   // Expand the projection instead of clipping at the visible edge.
   pen.setTransform(dpr,0,0,dpr,0,0);
   nwDrawSettlementBorders(pen,plan.areas,allowed,null,null,camera,width+2*px,height+2*py);
   ink.x=camera.x;ink.y=camera.y;ink.zoom=camera.zoom;dx=dy=0;scale=1;
  }
  const left=width/2+dx-(width/2+px)*scale,top=height/2+dy-(height/2+py)*scale;
  tile.style.transform='translate3d('+left+'px,'+top+'px,0) scale('+scale+')';
  inkShown=true;
  return true;
 }
