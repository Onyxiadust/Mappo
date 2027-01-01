from pathlib import Path
import hashlib
src=Path('MappoStudio-RV4-05.html').read_text()
assert hashlib.sha256(src.encode()).hexdigest()==Path('rv406/base.sha256').read_text().split()[0]
def edit(a,b):
 global src
 assert src.count(a)==1,a
 src=src.replace(a,b)
edit(' function move(next,group){\n  history.record(api.camera(),next,group);api.set(next);',''' function move(next,group,settleAt=null){
  history.record(api.camera(),next,group);api.set(next,settleAt);''')
edit('  const dt=Math.max(1,Math.min(50,now-last));last=now;\n  if(zoom){','''  const dt=Math.max(1,Math.min(50,now-last));
  const quietStep=Math.max(dt,now-Math.max(last,zoomTime));
  last=now;
  if(zoom){''')
edit('   const amount=Math.abs(zoom.left)<.002?zoom.left:zoom.left*(1-Math.exp(-dt/38));','''   // Preserve the anchor and all remaining wheel travel. At the end of a
   // quiet gesture, fold the final fraction of a percent into the last tick.
   const remaining=zoom.left*Math.exp(-quietStep/38);
   const finish=Math.abs(zoom.left)<.002||(now-zoomTime>=90&&Math.abs(remaining)<.002);
   const amount=finish?zoom.left:zoom.left-remaining;''')
edit('zoom.anchor,zoom.width,zoom.height),zoomGroup);','zoom.anchor,zoom.width,zoom.height),zoomGroup,finish?zoomTime+90:null);')
edit(' let frame=null,idle=null,moving=false;',' let frame=null,idle=null,moving=false,deadline=null,restoringFrame=false;')
edit('  frame=null;moving=false;stopIdle();','  frame=null;moving=false;deadline=null;restoringFrame=false;stopIdle();')
edit(' function queue(navigate=false,restoring=false){\n  if(navigate){moving=true;stopIdle();}', ''' function resume(){
  // Wheel input arrives before its first animation tick. Retire only the
  // stale restoration, leaving queued edits and ordinary paints alone.
  const pending=idle!==null||restoringFrame||deadline!==null;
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
 function queue(navigate=false,restoring=false,settleAt=null){
  if(navigate){moving=true;restoringFrame=false;deadline=settleAt;stopIdle();}''')
edit('  const ticket=win.requestAnimationFrame(()=>{\n   if(frame!==ticket)return;', '''  restoringFrame=restoring;
  const ticket=win.requestAnimationFrame(()=>{
   if(frame!==ticket)return;''')
edit('   const active=moving;moving=false;stopIdle();\n   if(draw(active,restoring&&!active)){\n    // Start the quiet interval after submission, even on a slow overview.', '''   const until=deadline;
   const settled=moving&&until!==null&&win.performance.now()>=until;
   const active=moving&&!settled;
   moving=false;deadline=null;restoringFrame=false;stopIdle();
   if(draw(active,settled||restoring&&!active)){
    // An explicit release or final eased zoom may already have spent
    // most of its quiet interval waiting for a preview to finish.''')
edit('    },delay());\n    idle=restore;', '''    },until===null?delay():Math.max(0,until-win.performance.now()));
    idle=restore;''')
edit(' return {queue,cancel,pending:()=>frame!==null||idle!==null};',' return {queue,cancel,resume,pending:()=>frame!==null||idle!==null};')
edit("  if(g.moved)mapFrames.queue(el('nw-adaptive-navigation').checked&&el('nw-display-mode').value!=='physical');", """  if(g.moved)mapFrames.queue(el('nw-adaptive-navigation').checked&&el('nw-display-mode').value!=='physical',false,win.performance.now()+40);""")
edit('if(navigatorUI){navigatorUI.wheel(delta,','if(navigatorUI){mapFrames.resume();navigatorUI.wheel(delta,')
edit('   set(next){clearHover();camera=next;mapFrames.queue(true);},',"""   set(next,settleAt=null){
    clearHover();camera=next;
    const adaptive=el('nw-adaptive-navigation').checked&&el('nw-display-mode').value!=='physical';
    mapFrames.queue(true,false,adaptive?settleAt:null);
   },""")
edit("  ctx.save();ctx.beginPath();\n  if(toes){","""  // The face can project one drop below its rim. Include the round
  // stroke, offset and a generous blur halo before limiting shadow work.
  const halo=Math.ceil(4*drop+12);
  const rimVisible=points.some((p,i)=>{
   const q=points[(i+1)%points.length];
   return Math.max(p.x,q.x)>=-halo&&Math.min(p.x,q.x)<=width+halo&&
    Math.max(p.y,q.y)>=-halo&&Math.min(p.y,q.y)<=height+halo;
  });
  if(rimVisible){
  ctx.save();ctx.beginPath();
  const sx=Math.floor(left)-halo,sy=Math.floor(top)-halo;
  const ex=Math.ceil(right)+halo,ey=Math.ceil(bottom)+halo;
  if(sx>0||sy>0||ex<width||ey<height){
   ctx.rect(sx,sy,ex-sx,ey-sy);ctx.clip();ctx.beginPath();
  }
  if(toes){""")
edit('ctx.shadowOffsetY=dy*.22;ctx.stroke();ctx.restore();','ctx.shadowOffsetY=dy*.22;ctx.stroke();ctx.restore();\n  }')
Path('MappoStudio-RV4-06.html').write_text(src)
