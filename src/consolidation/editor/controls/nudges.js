// Keyboard motion shares the drag renderer. The accepted project and the
// host review are never updated by an intermediate outline.
import {nwLiveBackground,nwLiveGroupTranslation,nwLiveTranslation,nwMatchingPlan} from 'mappo:native';
import {canvas,clearReview,doc,el,gesture,host,moveSelection,nudge,preview,queuePaint,
 review,royalWatch,selectedId,selectedIds,status,win} from 'mappo:context';

export const keyboardMotion=(()=>{
 // A burst is timed from actual motion frames. A costly first draw
 // must give queued taps a chance to arrive before starting a review.
 const now=()=>win.performance.now();
 function schedule(row,wait){
  stop();
  timer=win.setTimeout(()=>{if(current()===row)settle()},wait);
 }
 function painted(row){
  if(current()!==row||!row.schedule)return;
  row.schedule=false;
  const gap=row.gap;
  // Start a terrain review promptly after a single tap. Consecutive
  // edits retain the same accepted guide. A held key keeps replacing
  // the outstanding timer until the stream actually goes quiet.
  const terrain=row.descriptor.areas.some(a=>a.kind==='terrainBand');
  // A continued, already reviewed tap can settle earlier. Retain the
  // first-key window and the existing cadence for held or rapid taps.
  const quiet=terrain?(gap===null?(row.continued?72:125):Math.min(165,Math.max(70,gap*1.35+22))):
   gap===null?225:Math.min(330,Math.max(65,gap*1.35+22));
  schedule(row,Math.max(48,quiet-(now()-row.sent)));
 }
 function settings(){
  return ['nw-unified','nw-adaptive','nw-access-repair','nw-reconstruct','nw-allow-access-loss']
   .map(id=>Number(el(id).checked)).join('');
 }
 function reuse(){
  if(!review||nudge?.checked!==review||nudge.base!==host.view()||nudge.target!==selectedIds||
     !host.isReviewCurrent(review)||nudge.settings!==settings()||
     !el('nw-dx').value.trim()||!el('nw-dy').value.trim()||
     +el('nw-dx').value!==nudge.dx||+el('nw-dy').value!==nudge.dy)return false;
  royalWatch.count('validatedReuse');
  return true;
 }
 canvas.addEventListener('contextlost',()=>{if(nudge){nudge.image=null;nudge.terrainStill=null}});
 let timer=null,settling=null,applying=false;
 function current(){
  return nudge?.pending&&nudge.base===host.view()&&nudge.target===selectedIds&&!gesture&&!review?nudge:null;
 }
 function stop(){
  if(timer!==null)win.clearTimeout(timer);
  timer=null;
 }
 function settle(apply=false){
  stop();
  const row=current();
  if(!row)return false;
  row.pending=false;
  // Retain at most the existing two-slot keyboard allowance. On wider
  // views release the guide before a reviewed surface can be captured.
  const guide=row.terrainStill?.surface;
  if(guide&&guide.width*guide.height>4194304)row.terrainStill=null;
  royalWatch.count('nudgeReviews');
  royalWatch.count('reviewedTaps',row.taps);
  royalWatch.count('nudgeFrames',row.frames);
  royalWatch.note('nudge');
  el('nw-dx').value=String(row.dx);el('nw-dy').value=String(row.dy);
  settling=row;applying=apply;
  try{
   preview();
   if(review&&row.base===host.view()&&row.target===selectedIds)
    nudge={...row,checked:review,settings:settings(),taps:0,frames:0,dirty:false,schedule:false};
   return !!review;
  }finally{settling=null;applying=false}
 }
 function push(dx,dy){
  let row=current();
  const watch=royalWatch.begin('keyboard');
  try{
   royalWatch.note('nudge');royalWatch.count('nudgeTaps');
   if(!dx&&!dy){
    stop();clearReview();queuePaint();status('Keyboard displacement returned to zero');return;
   }
   if(!row){
    const base=host.view(),target=selectedIds;
    // A review owns its own image. Keep the separate bare background
    // only across consecutive nudges of this exact accepted selection.
    const previous=nudge?.checked===review&&review&&nudge.base===base&&nudge.target===target&&
     host.isReviewCurrent(review)&&nudge.settings===settings()?nudge:null;
    const {project,artwork,matching}=base.document;
    const plan=previous?null:nwMatchingPlan(base.plan,project,artwork,matching);
    const ids=moveSelection();
    let descriptor=previous?.descriptor;
    if(!descriptor)try{descriptor=ids.length>1?nwLiveGroupTranslation(plan,project,ids):nwLiveTranslation(plan,project,selectedId)}
    catch{/* Unsupported visual descriptions use the full review path. */}
    if(!descriptor){preview();return}
    if(review)royalWatch.count('replacedReviews');
    clearReview();
    if(previous){
     previous.checked=null;previous.pending=true;previous.continued=true;
     row=nudge=previous;
     royalWatch.count('continuedNudge');
    }else row=nudge={pending:true,base,target,descriptor,background:nwLiveBackground(plan,descriptor),
     gap:null,taps:0,frames:0,dirty:false};
    el('nw-preview-label').textContent='Moving · awaiting validation';
    status('Moving selection · awaiting validation',false,'warning');
   }
   if(row.dirty)royalWatch.count('mergedTaps');
   const sent=now(),gap=sent-row.sent;
   // A completed review may have occupied most of the inter-tap gap.
  // Its cost is not a keyboard repeat interval.
  if(gap>650||!row.taps&&row.descriptor.areas.some(a=>a.kind==='terrainBand'))row.gap=null;
   else if(gap>=5)row.gap=Math.max(Math.min(gap,225),(row.gap??0)*.55);
   row.taps++;row.dx=dx;row.dy=dy;row.dirty=true;row.schedule=true;row.sent=sent;
   queuePaint();
   // Hidden or zero-size canvas, with no paint callback.
   schedule(row,650);
  }finally{royalWatch.end(watch)}
 }
 // Finish the exact displacement before another tool can consume the
 // selection. The same stale-view guard protects timers after undo or open.
 function flush(){if(current())settle()}
 for(const type of ['pointerdown','wheel','change','click'])doc.addEventListener(type,flush,true);
 win.addEventListener('blur',flush);
 doc.addEventListener('visibilitychange',()=>{if(doc.hidden)flush()});
 const api={push,current,settle,painted,reuse,get applying(){return applying},get settling(){return !!settling},
  get acceptedGuide(){
   return settling&&settling.base===host.view()&&settling.target===selectedIds?settling.terrainStill:null;
  }};
 preview.keyboard=api;
 return api;
})();
