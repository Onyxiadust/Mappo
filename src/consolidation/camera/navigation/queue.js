// navigation · queue · nwMountPreview
import {nwLedgerMeasure} from 'mappo:native';
import {
  budget, camera, ctx, el, gesture, navigatorUI, renderMap, review, win,
} from "mappo:context";
import {
  nwCameraCosts,
} from "../camera/stills.js";
import {
  nwCreateMapFrames,
} from "./scheduler.js";
import {
  nwSlowPreviewMiss,
} from "../camera/crop.js";
import {
  nwWheelCadence,
} from "./wheel.js";

import {nwTravelSheets} from '../travel/pose.js';

export const scrollPace=nwWheelCadence();

export const mapFrames=nwCreateMapFrames(win,(moving,restore,wait)=>{
  nwLedgerMeasure.watch?.queued(wait);
  // Only hold the existing image during wheel easing. The frame scheduler
  // still arms its normal restoration timer in case focus interrupts the tick.
  if(moving&&!gesture&&!review&&camera&&el('nw-adaptive-navigation').checked&&
     el('nw-display-mode').value==='hybrid'&&navigatorUI?.holdZoomPreview(
      (w,h)=>nwSlowPreviewMiss(ctx,camera,w,h)))return true;
  const pending=renderMap(moving,true,restore);
  // The captured drag already owns its final frame. Release queues one
  // restoration, while cancellation and loss of capture paint directly.
  return pending&&!(moving&&gesture?.cameraPan);
 },()=>gesture?budget.delay(true):Math.min(budget.delay(false),
  Math.round(48+Math.min(24,(nwCameraCosts.get(ctx)??0)*.25))),final=>{
  const pyramid=nwTravelSheets.get(ctx)?.pyramid;
  if(!pyramid||review||!el('nw-adaptive-navigation').checked||
     el('nw-display-mode').value!=='artistic')return false;
  return pyramid.prioritize(final);
 });
