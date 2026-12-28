// navigation · scheduler


export function nwCreateMapFrames(win,draw,delay=()=>160,prioritize=null){
 let frame=null,idle=null,moving=false,deadline=null,restoringFrame=false;
 function stopIdle(){
  if(idle!==null)win.clearTimeout(idle);
  idle=null;
 }
 function cancel(){
  if(frame!==null)win.cancelAnimationFrame(frame);
  frame=null;moving=false;deadline=null;restoringFrame=false;stopIdle();
 }
 function resume(){
  // Wheel input arrives before its first animation tick. Retire only the
  // stale restoration, leaving queued edits and ordinary paints alone.
  const interrupted=prioritize?.(false);
  const pending=interrupted||idle!==null||restoringFrame||deadline!==null;
  stopIdle();
  if(restoringFrame)cancel();
  deadline=null;
  if(pending&&frame===null){
   // A blur or dialog may stop the wheel tick before it commits.
   const fallback=win.setTimeout(()=>{
    if(idle!==fallback)return;
    idle=null;queue(false,true);
   },160);
   idle=fallback;
  }
 }
 function queue(navigate=false,restoring=false,settleAt=null,yielded=false){
  if(navigate){
   // Only a confirmed wheel endpoint or a released drag can skip the
   // quiet interval. Intermediate frames still use the motion preview.
   const final=settleAt!==null;
   const early=prioritize?.(final);
   moving=true;restoringFrame=false;deadline=final&&early?0:settleAt;stopIdle();
  }
  if(frame!==null)return;
  restoringFrame=restoring;
  const requested=win.performance.now();
  const ticket=win.requestAnimationFrame(()=>{
   if(frame!==ticket)return;
   frame=null;
   // A delayed animation callback is not evidence of quiet. Paint the
   // final moving pose first and give pending input a chance to replace
   // a late restore. Yield at most once even on a very slow display.
   const now=win.performance.now(),late=now-requested>48;
   if(restoring&&!moving&&late&&!yielded){queue(false,true,null,true);return}
   const until=deadline;
   const settled=moving&&until!==null&&now>=until&&!late;
   const active=moving&&!settled;
   moving=false;deadline=null;restoringFrame=false;stopIdle();
   if(draw(active,settled||restoring&&!active,now-requested)){
    // An explicit release or final eased zoom may already have spent
    // most of its quiet interval waiting for a preview to finish.
    // A synchronous draw may have queued a newer camera or edit. That
    // request owns restoration. A stale timer must never race its frame.
    if(frame!==null)return;
    const restore=win.setTimeout(()=>{
     if(idle!==restore)return;
     idle=null;queue(false,true);
    },until===null?delay():Math.max(0,until-win.performance.now()));
    idle=restore;
   }
  });
  frame=ticket;
 }
 return {queue,cancel,resume,pending:()=>frame!==null||idle!==null};
}
