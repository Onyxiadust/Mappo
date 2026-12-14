// Explicitly isolated UI. No substitution for the synchronous Mappo API.
export const rdShell=`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>MappoStudio · Worker session</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#f2f2eb;color:#193b41;font:15px system-ui}
header,nav,footer,section{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
header{padding:14px 20px;background:#15353d;color:white}header strong{font-size:19px}header span{color:#9edccc;font-size:13px;margin-right:auto}
button,input,select,.open{font:inherit;border:1px solid #b5c8c4;border-radius:6px;padding:8px 12px;background:white;color:#193b41}
button:not(:disabled),.open{cursor:pointer}button:hover:not(:disabled),.open:hover{border-color:#106860}
button:disabled{opacity:.42}button:focus-visible,select:focus-visible,input:focus-visible,.open:focus-within{outline:3px solid #de9e37}
.primary{background:#076859;color:white;border-color:#076859}
main{display:grid;grid-template-columns:300px 1fr;height:calc(100dvh - 66px)}
aside{padding:20px 18px;overflow:auto;border-right:1px solid #c6d0c6}
h1{font-size:21px;margin:0 0 8px}p,small{line-height:1.5}p{font-size:14px}
select{width:100%;margin:6px 0 15px}input[type=number]{width:100%;margin:5px 0}
section label{flex:1;min-width:0}section{margin:6px 0 14px}label{font-size:14px}
section button{flex:1}nav{padding:9px 14px;background:#fff}nav span{margin-left:auto}
article{min-width:0;display:grid;grid-template-rows:auto minmax(0,1fr) auto}
.viewport{min-height:0;overflow:hidden;background:#e2e6db}canvas{width:100%;height:100%;display:block;touch-action:none;background:#e2e6db;cursor:grab}
footer{padding:12px 16px;background:white;font-size:14px}
#nw-effects{white-space:pre-wrap;overflow-wrap:anywhere;font:12px monospace}
#nw-status[data-error=true]{color:#a2341d}#nw-status{margin-right:auto}
.open input{position:absolute;width:1px;height:1px;opacity:0}
@media(max-width:760px){main{display:flex;flex-direction:column-reverse;height:auto}article{height:60dvh}aside{overflow:visible}}
</style></head><body><header><strong>MappoStudio</strong><span>RD-04D · Worker session</span>
<label class="open">Open city<input type="file" id="nw-open" accept=".json"></label>
<button id="nw-save">Save copy</button><button id="nw-undo">Undo</button><button id="nw-redo">Redo</button></header>
<main><aside><h1>Edit buildings</h1><p>Open a plain Schema 12 city. Shift-click buildings on the map to toggle a group. Use Ctrl or Command in the list. Each group shares one Review and one Undo.</p>
<label>Buildings · <span id="nw-count"></span><select id="nw-entity" multiple size="4"></select></label>
<label>Operation<select id="nw-operation"><option value="move">Move</option><option value="rotate">Rotate</option><option value="resize">Resize</option><option value="copy">Copy</option><option value="delete">Delete</option></select></label>
<div id="nw-sizing" hidden><label>Size multiplier<input id="nw-factor" type="number" step="any" min="0" value="0.95"></label></div>
<p id="nw-delete-note" hidden>Check all affected records before applying deletion.</p>
<div id="nw-rotation" hidden><label>Angle in degrees<input id="nw-angle" type="number" step="any" min="-360" max="360" value="5"></label></div>
<div id="nw-movement"><section><label>East (m)<input id="nw-dx" type="number" step="any" value="0"></label><label>North (m)<input id="nw-dy" type="number" step="any" value="0.25"></label></section>
<label id="nw-coordination"><input id="nw-unified" type="checkbox" checked> Coordinated move</label></div>
<section><button id="nw-preview">Review</button><button id="nw-apply" class="primary">Apply</button><button id="nw-cancel">Cancel</button></section>
<div id="nw-effects"></div><hr><p>Drag to pan. Scroll to zoom. Use Focus to inspect the selected building.</p>
<p>Experimental session for buildings. Save a copy before closing. Opening a file starts a new history. Recovery checkpoints roll over automatically. History stays in this tab. Artwork and other tools remain in the standard editor.</p>
<button id="nw-recover">Restore worker</button><p id="nw-history"></p></aside>
<article><nav><button id="nw-fit">Fit city</button><button id="nw-focus-selection">Focus</button>
<button id="nw-zoom-out" aria-label="Zoom out">−</button><button id="nw-zoom-in" aria-label="Zoom in">+</button><span id="nw-zoom"></span></nav>
<div class="viewport"><canvas id="nw-map" aria-label="City map"></canvas></div>
<footer><span id="nw-status" role="status">Open a city to begin.</span><span id="nw-revision"></span></footer></article></main>
<input id="nw-render-diagnostics" hidden type="checkbox">`;

export function rdPage(){
 const source=document.currentScript.textContent,el=id=>document.getElementById(id),get=k=>el('nw-'+k);
 const canvas=get('map'),ctx=canvas.getContext('2d'),presentation=nwCreatePresentation();
 let selection=[],base=null,rdResult=null,gesture=null,camera=null,selected=null;
 const hiddenLayers=new Set(),host={view:()=>base};
 /*RD_DRAW*/
 const session=crypto.randomUUID(),status=get('status');
 let worker=null,generation=0,job=0,intent=0,active=null,alarm=null,url=null;
 let checkpoint=null,backup=null,bytes=null,initial=null,proof=null,events=[],ticket=null,phase='empty',dirty=false;
 const text=(s,error=false)=>{status.textContent=s;status.dataset.error=String(error);};
 function buttons(){
  const free=phase==='ready',history=proof?.history;
  get('open').disabled=!['empty','ready','failed'].includes(phase);
  for(const k of ['dx','dy','unified','entity','operation','angle','factor'])get(k).disabled=!free;
  const op=get('operation').value;
  get('movement').hidden=op!=='move'&&op!=='copy';get('rotation').hidden=op!=='rotate';
  get('sizing').hidden=op!=='resize';get('coordination').hidden=op!=='move';
  get('delete-note').hidden=op!=='delete';
  get('count').textContent=selection.length+' selected';
  get('preview').disabled=!free||!selected;
  get('apply').disabled=!free||!ticket;
  get('cancel').disabled=!(free&&ticket||phase==='review');
  for(const k of ['undo','redo'])get(k).disabled=!free||!history?.[k]||!!ticket;
  get('save').disabled=!free;get('recover').disabled=!bytes||!['ready','failed'].includes(phase);
  status.dataset.phase=phase;status.dataset.generation=generation;status.dataset.entries=events.length;
  get('revision').textContent=proof?'Revision '+proof.revision +' · '+events.length+' since checkpoint':'';
  get('history').textContent=history?'Undo '+history.undo+' · Redo '+history.redo:'';
  get('history').dataset.value=JSON.stringify(history??null);
  get('effects').textContent=ticket?ticket.effects.map(e=>(e.actor?e.actor+' ':'')+e.action+' '+e.kind+' '+e.id).join('\n'):'';
 }
 const dims=()=>({width:canvas.clientWidth,height:canvas.clientHeight});
 let drawn=null,settle=null,painted=null,queued=0;
 // Keep input coordinates on the fixed viewport. Only its child bitmap moves.
 function motion(){
  if(!drawn)return paint();
  const scale=camera.zoom/drawn.zoom;
  const x=(drawn.x-camera.x)*camera.zoom,y=(camera.y-drawn.y)*camera.zoom;
  canvas.style.transform='translate('+x+'px,'+y+'px) scale('+scale+')';
  clearTimeout(settle);settle=setTimeout(paint,120);
 }
 function paint(){
  if(queued){cancelAnimationFrame(queued);queued=0;}
  clearTimeout(settle);canvas.style.transform='';drawn=painted=null;
  if(!base||!camera)return;
  const {width,height}=dims();if(!width||!height)return;
  const dpr=Math.min(devicePixelRatio||1,2,Math.sqrt(8388608/(width*height)));
  const w=Math.max(1,Math.floor(width*dpr)),h=Math.max(1,Math.floor(height*dpr));
  if(canvas.width!==w)canvas.width=w;if(canvas.height!==h)canvas.height=h;
  ctx.setTransform(w/width,0,0,h/height,0,0);ctx.lineCap='butt';ctx.lineJoin='miter';
  const project=base.document.project;
  const scene=presentation.scene({plan:rdResult?.plan??base.plan,project,entities:project.world.entities,
   revision:proof.revision,worldId:project.world.id,draft:!!rdResult});
  rdDraw(ctx,nwComposePresentation(scene,{camera,width,height,dpr}),{selected:selection,overview:false,keepRoofs:false});
  painted={plan:scene.plan,selection,camera,width,height,dpr};
  drawn=camera;get('zoom').textContent=camera.zoom.toFixed(2)+' px/m';
 }
 function discard(){ticket=null;rdResult=null;rdDelta=null;}
 function fail(message){
  clearTimeout(alarm);worker?.terminate();worker=null;active=null;discard();
  if(url)URL.revokeObjectURL(url);url=null;
  if(backup){
   ({checkpoint,bytes,initial,proof,base,camera,selected,selection,events,dirty}=backup);backup=null;
   message+=' Previous session retained.';
  }
  phase='failed';buttons();paint();text(message+' Restore the worker to the last confirmed revision.',true);
 }
 function request(kind,input={},command=null){
  if(active||!worker)return;
  const tag={version:1,session,generation,revision:proof?.revision??0,job:++job,intent};
  active={tag,kind,command,input};phase=kind;buttons();
  alarm=setTimeout(()=>fail('Worker timeout.'),kind==='open'?180000:30000);
  try{worker.postMessage({tag,kind,input});}catch(e){fail(e.message);}
 }
 function restart(){
  if(active||!bytes)return;
  worker?.terminate();discard();generation++;intent++;
  try{
   url=URL.createObjectURL(new Blob([source],{type:'text/javascript'}));
   const w=worker=new Worker(url,{name:'Royal Dispatch city'});
   w.onerror=w.onmessageerror=()=>{if(w===worker)fail('Worker unavailable.');};
   w.onmessage=e=>{if(w===worker)try{receive(e.data);}catch(error){fail(error.message);}};
   text(initial?'Restoring confirmed history…':'Opening city…');
   request('open',{bytes,events,initial,checkpoint});
  }catch(e){fail(e.message);}
 }
 function planFrom(result){
  const plan=result.delta?rdAssemble(base.plan,result.delta):result.plan;
  if(!plan||!Array.isArray(plan.areas))throw Error('Missing drawing plan.');
  return plan;
 }
 const options=new Map();
 function remember(ids){
  selection=ids;selected=ids[0]??null;
 }
 function option(id){
  const item=new Option('Building '+id.split(':').at(-1),id);
  options.set(id,item);return item;
 }
 function buildings(first=false){
  const list=get('entity'),items=document.createDocumentFragment();
  options.clear();
  for(const a of base.plan.areas)if(a.kind==='building')items.append(option(a.id));
  list.replaceChildren(items);
  const ids=selection.filter(id=>options.has(id));
  if(first&&!ids.length&&list.length)ids.push(list.options[0].value);
  for(const id of ids)options.get(id).selected=true;
  remember(ids);
 }
 function updateBuildings(delta){
  if(!delta){buildings();return;}
  if(!delta.structural)return;
  const list=get('entity');
  for(const {group,id,row} of delta.changes){
   if(group==='areas'&&row===null&&options.has(id)){
    options.get(id).remove();options.delete(id);
   }
  }
  // Walk backwards to keep a stable insertion anchor, including adjacent copies.
  let anchor=null;
  for(let i=base.plan.areas.length-1;i>=0;i--){
   const a=base.plan.areas[i];if(a.kind!=='building')continue;
   if(!options.has(a.id))list.insertBefore(option(a.id),anchor);
   anchor=options.get(a.id);
  }
  remember(selection.filter(id=>options.has(id)));
 }
 function receive(message){
  let reuse=false;
  if(!active||!rdEqual(active.tag,message.tag)||message.kind!==active.kind)return;
  const {kind,command,input,tag}=active,{result:r}=message;
  clearTimeout(alarm);active=null;
  if(url)URL.revokeObjectURL(url);url=null;
  if(message.error){
   if(message.uncertain||kind==='open')return fail(message.error);
   discard();phase='ready';buttons();paint();text(message.error,true);return;
  }
  status.dataset.costs=JSON.stringify(message.costs);status.dataset.ms=message.ms;status.dataset.reviews=message.reviews;status.dataset.writes=message.commits;
  if(kind==='open'){
   if(proof&&!(checkpoint?rdRecovered:rdEqual)(proof,r.proof))throw Error('Checkpoint mismatch.');
   const first=!initial;
   proof=r.proof;initial??=r.proof;
   base={plan:r.plan,document:{project:{world:{id:r.worldId,entities:r.entities}}}};
   buildings(first);rdForget();
   if(first)camera=nwFitCamera(base.plan.bounds,canvas.clientWidth,canvas.clientHeight);
   backup=null;text(first?'Worker ready.':'Confirmed revision and history restored.');
  }else if(kind==='review'){
   if(intent!==tag.intent){request('cancel');return;}
   if(r.token!==tag.job||!r.effects.length)throw Error('Invalid proposal.');
   ticket={q:input.q,token:r.token,effects:r.effects};rdDelta=r.delta;rdResult={plan:planFrom(r)};
   status.dataset.spent=r.work;text('Worker Review ready · Check the effects before Apply.');
  }else if(kind==='save'){
   const a=document.createElement('a'),link=URL.createObjectURL(new Blob([r.bytes],{type:'application/json'}));
   a.href=link;a.download='Mappo-RD04D-r'+proof.revision+'.mappo.json';a.click();
   setTimeout(()=>URL.revokeObjectURL(link),1000);dirty=false;text('Saved revision '+proof.revision+'.');
  }else if(kind==='cancel'){discard();text('Edit canceled.');}
  else{
   if(!command||r.proof.revision!==proof.revision+1||!r.proof.hash||!r.proof.history)throw Error('Revision mismatch.');
   const plan=planFrom(r);
   // A compact diff has a unique expansion against the same accepted base.
   // Keep the presented pixels only when both diffs and all camera inputs match.
   const dpr=Math.min(devicePixelRatio||1,2,Math.sqrt(8388608/(canvas.clientWidth*canvas.clientHeight)));
   reuse=kind==='apply'&&!!r.delta&&rdEqual(r.delta,rdDelta)&&!!rdResult&&painted?.plan===rdResult.plan&&
    painted.camera===camera&&painted.selection===selection&&!gesture&&!canvas.style.transform&&
    painted.width===canvas.clientWidth&&painted.height===canvas.clientHeight&&painted.dpr===dpr;
   // Publication is the one synchronous acceptance of a matched reply.
   // Unanswered writes never enter the replay log.
   if(r.roll){
    const {anchor,state,seal}=r.roll;
    if(!(anchor instanceof Uint8Array)||!seal||!rdEqual(state.proof,r.proof))throw Error('Invalid checkpoint');
    bytes=anchor;checkpoint={state,seal};initial=r.proof;events=[];
   }else events.push({id:tag.job,command,proof:r.proof});
   proof=r.proof;base={...base,plan};dirty=true;discard();rdForget();
   updateBuildings(r.delta);
   status.dataset.reused=String(reuse);
   status.dataset.compact=String(!!r.delta);text('Confirmed '+kind+' · revision '+proof.revision);
  }
  phase='ready';const start=performance.now();buttons();if(!reuse&&kind!=='save')paint();status.dataset.draw=performance.now()-start;
 }
 function move(){
  const dx=get('dx').valueAsNumber,dy=get('dy').valueAsNumber;
  const operation=get('operation').value;
  const single={operation,targetIds:selection,targetId:selected,dx:0,dy:0,direct:false};
  if(operation==='delete')return single;
  if(operation==='resize')return {...single,factor:get('factor').valueAsNumber};
  if(operation==='copy')return {...single,dx,dy};
  if(operation==='rotate')return {...single,angle:get('angle').valueAsNumber};
  return {...single,dx,dy,direct:!get('unified').checked};
 }
 function write(kind){
  if(phase!=='ready'||active)return;
  if(kind==='apply'){
   if(!ticket)return;
   if(!rdEqual(ticket.q,move())){discard();request('cancel');return;}
   const ids=ticket.effects.map(e=>e.id);
   const command={kind,q:ticket.q,ids,base:proof.revision};
   request(kind,{token:ticket.token,ids},command);
  }else if(!ticket&&proof.history[kind])request(kind,{}, {kind,base:proof.revision});
 }
 get('open').onchange=async e=>{
  const file=e.target.files[0];e.target.value='';
  if(!file||active||dirty&&!confirm('Replace the current session and discard unsaved changes?'))return;
  if(file.size>67108864){text('File is too large for this pilot.',true);return;}
  gesture=null;phase='reading';buttons();
  try{
   const next=await file.arrayBuffer();
   if(initial)backup={checkpoint,bytes,initial,proof,base,camera,selected,selection,events,dirty};
   checkpoint=null;bytes=next;selection=[];initial=proof=base=camera=selected=null;events=[];dirty=false;discard();rdForget();
   ctx.clearRect(0,0,canvas.width,canvas.height);restart();
  }catch(e){fail(e.message);}
 };
 get('preview').onclick=()=>{
  if(phase!=='ready'||!selected)return;
  discard();intent++;text('Reviewing edit…');request('review',{q:move()});
 };
 get('cancel').onclick=()=>{
  intent++;discard();paint();
  if(active){buttons();text('Canceling…');}else request('cancel');
 };
 for(const k of ['apply','undo','redo'])get(k).onclick=()=>write(k);
 get('save').onclick=()=>request('save',{camera});
 get('recover').onclick=restart;
 function invalidate(){
  if(ticket){intent++;discard();request('cancel');paint();}
  buttons();
 }
 for(const k of ['dx','dy','unified','angle','operation','factor'])get(k).oninput=invalidate;
 get('entity').onchange=e=>{remember(Array.from(e.target.selectedOptions,o=>o.value));
  const pending=!!ticket;invalidate();
  // A following focus/fit or resize paints the selection in the same frame.
  if(!pending&&!queued)queued=requestAnimationFrame(paint);};
 const navigate=(factor,p={x:canvas.clientWidth/2,y:canvas.clientHeight/2})=>{
  if(!camera)return;camera=nwZoomCamera(camera,factor,p,canvas.clientWidth,canvas.clientHeight);motion();
 };
 get('fit').onclick=()=>{if(base){camera=nwFitCamera(base.plan.bounds,canvas.clientWidth,canvas.clientHeight);paint();}};
 get('focus-selection').onclick=()=>{if(selected){camera=nwAdminFocus(base.plan,selection,canvas.clientWidth,canvas.clientHeight,rdResult?.plan);paint();}};
 get('zoom-in').onclick=()=>navigate(1.25);get('zoom-out').onclick=()=>navigate(.8);
 const viewport=canvas.parentElement;
 function point(e){
  const r=viewport.getBoundingClientRect();
  return {x:e.clientX-r.left,y:e.clientY-r.top};
 }
 viewport.onwheel=e=>{e.preventDefault();navigate(e.deltaY<0?1.1:1/1.1,point(e));};
 viewport.onpointerdown=e=>{
  if(!camera||e.button>1||gesture)return;
  e.preventDefault();viewport.setPointerCapture(e.pointerId);
  gesture={x:e.clientX,y:e.clientY,start:camera};
 };
 viewport.onpointermove=e=>{
  if(!gesture)return;
  const c=gesture.start;
  camera=nwPanCamera(c,e.clientX-gesture.x,e.clientY-gesture.y);motion();
 };
 viewport.onpointerup=e=>{
  if(!gesture)return;
  const click=Math.hypot(gesture.x-e.clientX,gesture.y-e.clientY)<4;
  gesture=null;
  if(click&&phase==='ready'&&e.button===0){
   const p=nwScreenToWorld(point(e),camera,canvas.clientWidth,canvas.clientHeight);
   const hit=base.plan.areas.find(a=>a.kind==='building'&&nwGeometryPointLocation(p,a.polygons,nwCreateStructureMeter())!=='outside');
   if(hit){
    const item=options.get(hit.id);
    if(e.shiftKey||e.ctrlKey||e.metaKey)item.selected=!item.selected;
    else get('entity').value=hit.id;
    get('entity').dispatchEvent(new Event('change'));
   }
  }
 };
 viewport.onpointercancel=()=>{gesture=null;};
 window.addEventListener('resize',paint);
 window.addEventListener('beforeunload',e=>{if(dirty||active?.command){e.preventDefault();e.returnValue=true;}});
 window.addEventListener('pagehide',()=>worker?.terminate());
 buttons();
}
