// Installed at startup in a throwaway copy only. Use the actual editor, including
// its labels, handles, borders, selection state, cache and dismissal path.
{
 const originalRestore=restoreInk,originalTravel=nwTravelPresentation;
 let rectangles=[],fullCalls=0;
 restoreInk=function(ctx,image,ink,rects){
  rectangles.push(...rects);
  return originalRestore(ctx,image,ink,rects);
 };
 nwTravelPresentation=function(...args){
  fullCalls++;
  return originalTravel.apply(this,args);
 };
 const requireState=(condition,message)=>{if(!condition)throw Error(message);};
 const pixels=()=>canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data;
 const digest=async data=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',data)),
   byte=>byte.toString(16).padStart(2,'0')).join('');
 function difference(a,b,rects=[]){
  requireState(a.length===b.length,'Changed viewport');
  const w=canvas.width;
  let changed=0,outside=0;
  for(let i=0;i<a.length;i+=4){
   if(a[i]===b[i]&&a[i+1]===b[i+1]&&a[i+2]===b[i+2]&&a[i+3]===b[i+3])continue;
   changed++;
   const x=(i>>2)%w,y=Math.floor((i>>2)/w);
   if(rects.length&&!rects.some(q=>x>=q.l&&y>=q.t&&x<q.r&&y<q.b))outside++;
  }
  return {changed,outside};
 }
 window.redraw={
  open([text,[x,y,zoom]]){
   requestPublicOpen(new TextEncoder().encode(text));
   camera={x,y,zoom};paint();
   return {buildings:host.view().plan.areas.filter(a=>a.kind==='building').length,
    rev:host.view().revision,world:el('nw-map-name').textContent};
  },
  async run([name,ids]){
   const revision=host.view().revision,before=pixels(),size=[canvas.width,canvas.height];
   const pose=()=>[camera.x,camera.y,camera.zoom].join('/');
   const start=pose();
   rectangles=[];fullCalls=0;
   if(name==='hover'||name==='leave'){
    hoverId=ids[0]??null;
    renderMap(false,false,false,true);
    requireState(hoverId===(ids[0]??null)&&!selectedIds.length,'Incorrect hover');
   }else{
    inspectSelection(ids);
    requireState(selectedIds.join('/')===ids.join('/'),'Incorrect selection '+name);
   }
   const actual=pixels(),rects=rectangles,travel=fullCalls;
   const change=difference(before,actual,rects);
   // Disable the damage planner, retaining the clean surface, and then discard
   // the clean surface too. The last paint must call the normal presentation.
   rectangles=[];fullCalls=0;
   lastInk=null;paint();
   const whole=pixels();
   requireState(!rectangles.length,'Partial restoration during whole-frame paint');
   fullCalls=0;
   lastInk=null;stillArt=null;paint();
   const fresh=pixels();
   requireState(!rectangles.length&&fullCalls>0,'Fresh presentation bypassed');
   requireState(host.view().revision===revision&&pose()===start&&!diagnosticError,'Side effect');
   const wholeMismatch=difference(actual,whole).changed,freshMismatch=difference(actual,fresh).changed;
   const altered=actual.slice();altered[0]^=1;
   requireState(difference(actual,altered).changed===1,'Missed one altered channel');
   return {name,ids,revision,size,pose:start,rects,travel,change,wholeMismatch,freshMismatch,
    actual:await digest(actual),whole:await digest(whole),fresh:await digest(fresh)};
  }
 };
}
