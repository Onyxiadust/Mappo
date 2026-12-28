// navigation · zoom · nwMountPreview
import {
  adminFocus, alignCamera, bridgePick, camera, cameraPresenter, canvas, clearHover, ctx, doc, el,
  fitCity, gesture, host, layerPlan, mapFrames, navigatorUI, scrollPace, selectedIds, win, workbench,
} from "mappo:context";
import {
  nwCameraCosts,
} from "../camera/stills.js";
import {
  nwMountNavigator,
} from "../editor/navigator.js";
import {
  nwZoomCamera,
} from "mappo:native";

canvas.addEventListener('wheel',e=>{
  if(!camera||gesture)return;e.preventDefault();workbench.clearObject();clearHover();
  const rect=canvas.getBoundingClientRect();
  if(!rect.width||!rect.height)return;
  alignCamera(host.view(),rect);
  const {width,height}=rect,delta=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?height:1);
  const anchor={x:e.clientX-rect.left,y:e.clientY-rect.top};
  if(navigatorUI){
   if(cameraPresenter)scrollPace.record(win.performance.now());
   mapFrames.resume();navigatorUI.wheel(delta,anchor,width,height);return;
  }
  camera=nwZoomCamera(camera,Math.exp(Math.max(-1,Math.min(1,-delta*.002))),anchor,width,height);mapFrames.queue(true);
 },{passive:false});

navigatorUI=nwMountNavigator(doc,win,canvas,{
   camera:()=>camera,plan:()=>layerPlan(host.view().plan),selected:()=>selectedIds.length>0,
   busy:()=>!!gesture||!camera||bridgePick?.dragging,
   set(next,settleAt=null){
    clearHover();camera=next;
    const adaptive=el('nw-adaptive-navigation').checked&&el('nw-display-mode').value!=='physical';
    // The navigator already accounts for easing. Bound additional
    // detent protection from the actual last camera cost and cadence.
    if(adaptive&&settleAt!==null&&el('nw-display-mode').value==='artistic')
     settleAt=Math.max(settleAt+Math.min(85,(nwCameraCosts.get(ctx)??0)*.3),
      Math.min(settleAt+140,scrollPace.deadline()));
    mapFrames.queue(true,false,adaptive?settleAt:null);
   },
   focus:adminFocus,fit:fitCity,reposition:workbench.reposition
  });
