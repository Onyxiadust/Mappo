// navigation · hover · nwMountPreview
import {
  canvas, ctx, el, gesture, halo, handleHint, hideCursorTip, hidePlus, hoverCount, hoverFrame,
  hoverId, hoverPoint, mapFrames, navigatorUI, selectedIds, updateHover, win,
} from "mappo:context";
import {
  nwTravelSheets,
} from "../travel/pose.js";

export function clearHover(){
  hideCursorTip?.();hidePlus();handleHint=null;hoverCount=0;if(!halo.hidden)halo.hidden=true;
  const redraw=!!hoverId&&!selectedIds.includes(hoverId);
  if(hoverFrame!==null){win.cancelAnimationFrame(hoverFrame);hoverFrame=null;}
  hoverPoint=null;hoverId=null;
  const hint=el('nw-hover');if(hint.firstChild)hint.textContent='';
  if(canvas.style.cursor!=='crosshair')canvas.style.cursor='crosshair';
  return redraw;
 }

export function queueHover(point){
  // Do not let a pointer move race a wheel tick with a synchronous hover paint.
  if(navigatorUI?.inMotion||mapFrames.pending()&&nwTravelSheets.get(ctx)?.active){
   hoverPoint=point;return;
  }
  hoverPoint=point;if(gesture||hoverFrame!==null)return;
  hoverFrame=win.requestAnimationFrame(()=>updateHover(true));
 }
