// Verify all canvas fills since the last input. The inspector can run after
// the quiet timer fires, so attribute restores by callback ancestry, not by
// elapsed time or the position of a paint in the result.
import assert from 'node:assert/strict';
export function rs11ActiveDraw(trace,{overview,settled=false}){
 const {paints,times}=trace;
 assert.equal(paints,times.length,'unframed or repeated map paint');
 assert(times.every(r=>r.count===1),'multiple paints inside an animation callback');
 const [active,restore]=times;
 assert(active&&active.fromIdle===null,'missing active frame');
 assert.equal(times.length,restore?2:1,'extra animation frame');
 if(!overview){
  assert.equal(active.idle,null,'unexpected restore timer');
  assert(!restore,'unexpected extra paint');
 }else{
  assert(Number.isInteger(active.idle)&&active.idle>0,'missing quiet timer');
  assert(active.armedAt>=active.start,'quiet timer predates this draw');
  if(settled)assert(restore,'missing idle paint');
  if(restore){
   assert.equal(restore.fromIdle,active.idle,'extra active paint or obsolete timer');
   assert(restore.firedAt>=active.armedAt&&restore.start>=restore.firedAt,'invalid idle order');
   assert(restore.t>active.t,'duplicate frame timestamp');
   assert.equal(restore.idle,null,'idle redraw started another timer');
  }
 }
 return {paints:active.count,times:[active]};
}
