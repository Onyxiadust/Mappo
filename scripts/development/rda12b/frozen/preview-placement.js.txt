import {nwBuildingPlacementControls} from './preview-building-placement.js';
import {nwPublicLandPolicyIntent} from './public-api.js';
import {nwStudioBundle} from './studio-worker.js';
import {nwCreateEditorHost} from './preview-host.js';

// A private host keeps speculative placements out of the editor's review,
// history and allocation state. Only the real editor can commit a click.
// Mirror the editor's host calls on the worker's isolated copy. The
// response contains feedback only, never an approval for a later drop.
export function nwCheckBuildingGesture(host,q,roof=null){
 const {operation,allowClearance,...intent}=q;
 switch(operation){
  case 'replicate':return host.previewReplication(q,roof);
  case 'rotate':return host.previewRotation({operation,...intent},allowClearance);
  case 'scale':return host.previewScale(q);
  case 'translate':return host.previewCoordinated({...intent,allowClearance});
  case 'translate-direct':return host.previewMove(intent);
  case 'translate-access':return host.previewAccess(intent);
  case 'translate-adaptive':return host.previewClearance({...intent,operation:'adaptive-move'});
  default:return host.previewVertex(q);
 }
}

export function nwPlacementWorkerEntry(routine,routineVertex){
 const host=nwCreateEditorHost();
 globalThis.onmessage=({data})=>{
  const reply=payload=>globalThis.postMessage({...payload,generation:data.generation});
  if(data.document){
   try{host.open(new TextEncoder().encode(JSON.stringify(data.document)));reply({ready:true});}
   catch{reply({unavailable:true});}
   return;
  }
  try{
   if(data.request.gesture){
    const {gesture:q,targetId}=data.request;
    const review=nwCheckBuildingGesture(host,q,data.request.roof);
    reply({key:data.key,routine:q.operation==='replicate'||routine(review,[targetId])||routineVertex(review,[targetId],q)});
    return;
   }
   const review=host.previewLand(nwPublicLandPolicyIntent(data.request),null,true);
   reply({key:data.key,preview:review.placementPreview});
  }
  catch(error){reply({key:data.key,error:error.message||'Cannot place here'});}
 };
}

// The worker can return a whole list of failed attempts. Only show advice
// we recognize here. Keep the original message in the diagnostic and report.
export function nwPlacementReason(message,code=''){
 const text=String(message??'');
 if(code==='INTERNAL_VERIFICATION_DEFECT')return 'Mappo couldn’t check this change. Copy the error report.';
 if(code==='RESOURCE_EXHAUSTED'||/budget exceeded|work (?:limit|allowance)|too much work/i.test(text))return 'Too much to check at once. Try a smaller change.';
 if(code==='STALE_REVIEW')return 'The map changed. Select the object again.';
 if(/unlock the affected layer/i.test(text))return 'This layer is locked. Unlock it in Layers first.';
 if(code==='AUTHORITY_RESTRICTION'||/permission denied|protected object/i.test(text))return 'This object is protected. Check its permissions.';
 if(/last (?:functional )?building|keep at least one functional building/i.test(text))return 'This settlement needs a building. Add another one first.';
 if(/entrance corridor must meet|entrance.*straight (?:local )?face|entrance segment too short|ambiguous entrance face/i.test(text))return 'The driveway won’t fit along this wall. Try moving or turning the building.';
 if(/leave the projected entrance face|entrance corridor inside|route returns into consumer/i.test(text))return 'The driveway needs to go straight out from the wall. Try turning the building.';
 if(/access route obstructed by building|entrance corridor obstruction/i.test(text))return 'A building is in the way. Leave room for the driveway.';
 if(/access route intersects|access cap exceeds|road station at endpoint or bend/i.test(text))return 'The driveway can’t join the road here. Try a straighter stretch of road.';
 if(/building overlaps water|water overlaps building/i.test(text))return 'Part of the building is in water. Move it onto dry land.';
 if(/building overlap or touch|buildings? (?:overlap|touch)|overlaps? (?:another |a )?building/i.test(text))return 'The buildings are too close. Leave a gap between them.';
 if(/road intersects building|building intersects road|road crosses building/i.test(text))return 'The building is on the road. Leave a gap beside the road.';
 if(/no eligible road access|no verified access route|access station|road station|entrance|driveway|access path|access route|access loss/i.test(text)||code==='MOVE_STATION_CONFLICT')return 'The driveway can’t reach the road. Try moving the building closer.';
 if(/widened road corridor|road corridor contact|junction contact/i.test(text))return 'The roads are too close. Move them apart or make them narrower.';
 if(/wet junction|wet bridge|dry bridge|unbridged|deck narrower|bridge station|deck conflicts/i.test(text))return 'The bridge doesn’t fit here. Try crossing a narrower part of the water.';
 if(/self.cross|self.intersect|degenerate|zero area|invalid polygon|ring.*intersect/i.test(text))return 'The edges can’t cross or fold together. Move the point back a little.';
 if(/outside (?:the )?(?:map|world)|out of bounds|coordinate limit/i.test(text))return 'That’s outside the map. Try a spot closer to the middle.';
 if(/no verified coordinated movement/i.test(text))return 'This move won’t work here. Try a shorter move.';
 if(code==='CONSENT_REQUIRED')return 'Check the changes before you apply them.';
 if(/archive|schema version|invalid JSON/i.test(text))return 'This map file couldn’t be opened. Try another copy.';
 if(/self.intersection|invalid ring|zero.length edge/i.test(text))return 'Move the point so the edges don’t cross or overlap.';
 if(code==='INVALID_INPUT')return 'That value won’t work. Try a different one.';
 if(code==='UNSUPPORTED_CAPABILITY')return 'You can’t do that with this selection. Try another object.';
 if(code==='RELATIONSHIP_CONFLICT')return 'This would break a connection. Try a smaller change.';
 if(code==='GEOMETRIC_CONFLICT')return 'There isn’t enough room here. Try moving the objects apart.';
 return code?'That change didn’t work. Try a smaller change.':'That won’t fit here. Try a different spot.';
}

// Cancel the draft immediately, not the Firefox worker compiling the offline
// bundle. Keep one message in flight and only the newest unsent preview.
export function nwPlacementChecks(receive,create=url=>{if(!url)throw Error('Placement worker unavailable');return new Worker(url,{name:'Mappo Placement'});}){
 let port,url,loaded,flight,wanted,watch,idle,delay,serial=0;
 function stop(){
  clearTimeout(idle);clearTimeout(watch);clearTimeout(delay);
  const old=port;
  port=loaded=flight=wanted=null;
  old?.terminate();
  if(url)URL.revokeObjectURL(url);
  url=null;
 }
 function fail(){
  const active=!!wanted;
  stop();
  if(active)receive({unavailable:true});
 }
 function retire(){
  clearTimeout(idle);
  if(port&&!flight&&!wanted)idle=setTimeout(stop,15000);
 }
 function cancel(){
  clearTimeout(delay);wanted=null;retire();
 }
 function reply(data){
  if(!flight||data.generation!==flight.generation)return;
  clearTimeout(watch);
  const sent=flight;flight=null;
  if(data.unavailable){fail();return;}
  if(data.ready)loaded=sent.document;
  else if(sent===wanted){
   wanted=null;
   receive(data);
  }
  if(wanted)pump();else retire();
 }
 function pump(){
  if(flight||!wanted)return;
  try{
   if(!port){
    if(nwStudioBundle)url=URL.createObjectURL(new Blob([nwStudioBundle],{type:'text/javascript'}));
    const worker=port=create(url);
    worker.onerror=worker.onmessageerror=()=>{if(port===worker)fail();};
    worker.onmessage=({data})=>{if(port===worker)reply(data);};
   }
   // Host snapshots are immutable. Reopen only after an accepted map change.
   const {document,key,request,generation}=wanted;
   const load=loaded!==document;
   if(!load&&!wanted.due)return;
   flight=load?{document,generation:++serial}:wanted;
   watch=setTimeout(fail,30000);
   port.postMessage(load?{document,generation:flight.generation}:{key,request,generation});
  }catch{fail();}
 }
 function submit(document,key,request){
  clearTimeout(idle);clearTimeout(delay);
  const next=wanted={document,key,request,generation:++serial,due:false};
  delay=setTimeout(()=>{next.due=true;pump();},75);
  pump();
 }
 return {submit,cancel};
}

export function nwLivePlacement(doc,canvas,repaint){
 const tip=doc.createElement('div');
 tip.id='nw-placement-tip';tip.hidden=true;
 tip.style.cssText='position:absolute;pointer-events:none;z-index:8;max-width:230px;border-radius:8px;padding:7px 11px;color:white;font:600 12px/1.4 system-ui;box-shadow:0 2px 10px #142d2a30';
 canvas.parentElement.append(tip);
 const panel=doc.getElementById('nw-insert-panel'),title=panel.querySelector('strong'),help=panel.querySelector('small'),button=doc.getElementById('nw-insert-review');
 const original=[title.textContent,help.textContent,button.textContent];
 const repeat=doc.createElement('input'),row=doc.createElement('label');
 row.className='nw-repeat';repeat.type='checkbox';repeat.id='nw-keep-placing';row.append('Keep placing',repeat);help.before(row);
 repeat.onchange=()=>{canvas.focus({preventScroll:true});repaint();};
 const building=nwBuildingPlacementControls(doc,panel,row,repaint);
 const style=doc.createElement('style');
 style.textContent=`
 #nw-insert-panel.live-placement{top:64px!important;max-height:calc(100% - 100px);overflow:auto;border-radius:12px!important;padding:14px!important;background:#fffdf7!important;color:#173936;font:13px/1.4 system-ui}
 #nw-insert-panel.live-placement strong{display:block;font-size:15px;margin:0 0 9px}
 #nw-insert-panel.live-placement label{display:flex;align-items:center;justify-content:space-between;margin:5px 0}
 #nw-insert-panel.live-placement #nw-keep-placing{accent-color:#0c6858;width:17px;height:17px;cursor:pointer}
 #nw-insert-panel.live-placement small{display:block;font:12px/1.45 system-ui;margin:10px 0;color:#47605b}
 #nw-insert-panel.live-placement button{border:0;border-radius:7px;padding:7px 15px;margin-right:6px}
 #nw-insert-panel.live-placement #nw-insert-review{color:white;background:#0c6858}
 `;
 doc.head.append(style);
 function configure(kind,live){
  building.configure(live&&kind.startsWith('building'));
  row.hidden=!live;repeat.checked=false;
  panel.classList.toggle('live-placement',live);
  const label={'building-functional':'Functional building',building:'Decorative building',parcel:'Parcel',region:'Region',settlement:'Settlement'}[kind];
  title.textContent=live?label:original[0];
  help.textContent=live?'Click to place · Shift-drag to resize · R rotates 90° · Shift+R rotates 15° · Esc finishes.':original[1];
  button.textContent=live?'Place':original[2];
 }
 let latest,result,blocked=false;
 const checks=nwPlacementChecks(data=>{
  if(data.unavailable)blocked=true;
  else result=data;
  repaint();
 });
 function clear(){
  checks.cancel();latest=result=null;blocked=false;tip.hidden=true;
 }
 function reject(request,error){
  clear();result={key:JSON.stringify(request),error:error.message||'Cannot place here'};
 }
 function draw(base,request,center,width,height,clearance=0,edit=null){
  const key=JSON.stringify(request);
  if(key!==latest?.key||latest.document!==base.document){
   if(latest&&latest.document!==base.document)result=null;
   latest={key,document:base.document};
   if(request&&key!==result?.key&&!blocked)checks.submit(base.document,key,request);
   else checks.cancel();
  }
  const checked=key===result?.key;
  const reason=!request?(edit?.error||'Invalid size or position'):checked&&result.error?nwPlacementReason(result.error):'';
  const state=reason?'invalid':checked?'valid':'pending';
  const color={invalid:'#b33432',valid:'#08744f',pending:'#a56407'}[state];
  tip.dataset.state=state;
  const validText=edit?(result?.routine&&edit.auto?(edit.click?'Click to place':'Release to apply'):'Release to review'):'Click to place';
  tip.textContent=reason||(edit?.alignment?edit.alignment+' · ':'')+(checked?validText:blocked?(edit?'Release to check':'Click to check and place'):'Checking…');
  tip.style.background=color;tip.hidden=false;
  const w=tip.offsetWidth,h=tip.offsetHeight;
  tip.style.left=Math.max(4,Math.min(width-w-4,center.x+w+20>width?center.x-w-16:center.x+16))+'px';
  const gap=clearance>0&&clearance+h+16<Math.max(center.y,height-center.y)?clearance+10:16;
  tip.style.top=Math.max(4,Math.min(height-h-4,center.y<h+gap+4?center.y+gap:center.y-h-gap))+'px';
  return color;
 }
 function drawGesture(ctx,base,request,options,polygons,project,width,height){
  const pointer=options.pointer;
  let top=pointer.y,bottom=pointer.y;
  ctx.save();ctx.beginPath();
  for(const polygon of polygons)for(const ring of [polygon.outer,...polygon.holes]){
   ring.forEach((vertex,index)=>{
    const p=project(vertex);top=Math.min(top,p.y);bottom=Math.max(bottom,p.y);
    if(index)ctx.lineTo(p.x,p.y);else ctx.moveTo(p.x,p.y);
   });
   ctx.closePath();
  }
  const color=draw(base,request,pointer,width,height,0,options);
  const h=tip.offsetHeight;
  if(top>=h+16&&pointer.y-top<135)tip.style.top=top-h-12+'px';
  else if(bottom+h+16<=height&&bottom-pointer.y<135)tip.style.top=bottom+12+'px';
  ctx.fillStyle=color+(options.solid?'63':'1a');ctx.fill('evenodd');
  ctx.setLineDash([]);ctx.lineJoin='round';ctx.strokeStyle='#fffdf3';ctx.lineWidth=5;ctx.stroke();
  ctx.strokeStyle=color;ctx.lineWidth=3;ctx.stroke();ctx.restore();
  return tip.textContent;
 }
 return {clear,draw,drawGesture,reject,configure,building,preview:()=>result?.key===latest?.key?result?.preview:null,repeating:()=>repeat.checked};
}
