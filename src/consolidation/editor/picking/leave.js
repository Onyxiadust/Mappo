// picking · leave · nwMountPreview
import {
  canvas, clearHover, gesture, landDraft, paint, paintFeedback, queuePaint, surveyCursor,
} from "mappo:context";

canvas.addEventListener('pointerleave',()=>{if(surveyCursor){surveyCursor=null;queuePaint();}if(!gesture&&landDraft?.brush){landDraft.hover=null;paint();}else if(!gesture&&clearHover())paintFeedback();});
