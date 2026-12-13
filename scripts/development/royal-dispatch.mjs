// RD-02/03 detached Review experiment. Never imported into the default build.
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';

export const rdBaseline='b5163547fcea87ca819833ae144e75cf25da5d9badf26ef2f912c0bf0eb2b756';

// These functions run inside the existing offline closure, in separate realms.
function rdWorker(){
 let host,base,held;
 self.onmessage=({data})=>{
  const {tag,kind}=data,start=performance.now();
  if(tag?.version!==1)return;
  const send=(type,result={})=>postMessage({tag,type,elapsed:performance.now()-start,...result});
  try{
   if(kind==='hello')return send('hello');
   if(kind==='load'){
    host=nwCreateEditorHost();
    host.open(new TextEncoder().encode(data.text));
    base=tag;held=null;
    return send('ready');
   }
   if(!base||['generation','session','revision'].some(k=>base[k]!==tag[k]))return send('fault');
   if(kind==='drop'){host.cancelMove();held=null;return;}
   if(kind!=='review')return send('fault');
   host.cancelMove();held=null;
   const api=nwCreatePublicApi({
    view:()=>host.view(),isReviewCurrent:r=>host.isReviewCurrent(r),
    getWork:()=>host.attemptWork(),getHistory:()=>host.history(),
    requestReview:q=>{
     const {operation,targetId,dx,dy}=q;
     if(operation==='translate-direct')return held=host.previewMove({targetId,dx,dy});
     if(operation!==undefined)throw Error('Unsupported pilot intent');
     return held=host.previewCoordinated(q);
    }
   }).api;
   api.edit.preview(data.request);
   if(!host.isReviewCurrent(held))throw Error('Missing private review');
   send('review',{result:held,spent:host.attemptWork().review.spent});
  }catch(e){
   const diagnostic=nwGetDiagnostic(e);
   if(kind==='review'&&diagnostic)return send('refused',{code:diagnostic.code,message:e.message});
   send('fault',{message:String(e.message)});
  }
 };
}

// Only the main host can commit. A worker can be destroyed at any point.
// One loading snapshot, one executing job and at most one replacement intent.
export function rdScheduler({create,current,deliver,fail,now,arm,disarm}){
 let worker=null,generation=0,serial=0,base=null,pending=null,active=null,alarm=null;
 const stats={state:'idle',dropped:0,terminated:0,completed:0};
 const fields=['version','generation','session','revision','job','intent'];
 const match=(a,b)=>a&&b&&fields.every(k=>a[k]===b[k]);
 function close(){
  disarm(alarm);alarm=null;
  if(worker){worker.terminate();worker=null;stats.terminated++;}
  active=null;pending=null;base=null;stats.state='idle';
 }
 function fallback(reason){
  const waiting=!!pending||stats.state==='review';
  close();stats.state='fallback';stats.reason=reason;fail(reason,waiting);
 }
 function post(kind,payload={}){
  const job=++serial,tag={version:1,generation,session:base.session,revision:base.revision,job,intent:kind==='review'?pending.id:0};
  active={tag,kind,sent:now()};stats.state=kind;
  if(kind==='review'){stats.wait=active.sent-pending.time;pending=null;}
  alarm=arm(()=>{if(match(tag,active?.tag))fallback('timeout');},15000);
  worker.postMessage({tag,kind,...payload});
 }
 function pump(){
  if(!active&&pending&&base===current())post('review',{request:pending.request});
 }
 function receive(data){
  if(!active||!match(data?.tag,active.tag)){stats.dropped++;return;}
  if(base!==current()){stats.dropped++;close();return;}
  const {kind,sent}=active;
  disarm(alarm);alarm=null;active=null;
  if(data.type==='fault')return fallback(data.message||'worker fault');
  if(kind==='hello'&&data.type==='hello'){
   stats.hello=now()-sent;
   const t=now(),text=JSON.stringify(base.document);
   stats.serialize=now()-t;stats.characters=text.length;
   post('load',{text});return;
  }
  if(kind==='load'&&data.type==='ready'){
   stats.load=now()-sent;stats.workerLoad=data.elapsed;stats.state='ready';pump();return;
  }
  if(kind==='review'&&(data.type==='review'||data.type==='refused')){
   if(data.type==='review'&&(!data.result?.plan||!Array.isArray(data.result.effects)||!Number.isSafeInteger(data.spent)||data.spent<1||data.spent>2000000))return fallback('invalid reply');
   stats.roundTrip=now()-sent;stats.compute=data.elapsed;stats.state='ready';stats.completed++;
   deliver(data,base);return;
  }
  fallback('protocol mismatch');
 }
 function sync(){
  if(stats.state==='fallback'||base===current())return;
  close();base=current();if(!base)return;
  try{
   generation++;const w=worker=create();
   w.onmessage=e=>{if(w!==worker){stats.dropped++;return;}try{receive(e.data);}catch(e){fallback(e.message);}};
   w.onmessageerror=w.onerror=e=>{if(w===worker){e.preventDefault?.();fallback('worker error');}};
   post('hello');
  }catch(e){fallback(e.message);}
 }
 function cancel(){
  if(pending){pending=null;stats.dropped++;}
  if(active?.kind==='review'){stats.dropped++;close();}
  else if(worker&&!active)worker.postMessage({kind:'drop',tag:{version:1,generation,session:base.session,revision:base.revision,job:++serial,intent:0}});
 }
 return {sync,cancel,close,read:()=>({...stats,generation,queued:!!pending}),
  submit(request){
   if(active?.kind==='review'||pending)cancel();
   sync();if(!worker)return false;
   pending={id:++serial,request,time:now()};
   try{pump();return true;}catch(e){fallback(e.message);return false;}
  }};
}

const hooks=`
 const rdEnabled=location.hash!=='#sync';
 const rdSource=rdEnabled?doc.currentScript.textContent:null;
 let rdResult=null,rdUrl=null;
 function rdRevoke(){if(rdUrl){URL.revokeObjectURL(rdUrl);rdUrl=null;}}
 const rd=rdEnabled?rdScheduler({
  create(){
   rdRevoke();rdUrl=URL.createObjectURL(new Blob([rdSource],{type:'text/javascript'}));
   const worker=new Worker(rdUrl,{name:'Royal Dispatch Review'});
   const initial=rdUrl;worker.addEventListener('message',()=>{if(rdUrl===initial)rdRevoke();},{once:true});return worker;
  },
  current:()=>host.view(),now:()=>performance.now(),arm:setTimeout.bind(win),disarm:clearTimeout.bind(win),
  fail:(reason,waiting)=>{rdRevoke();rdResult=null;if(waiting)status('Worker unavailable. Click Review to use the standard editor.',true);},
  deliver(data,base){
   if(data.type==='refused'){status(data.code+' · '+data.message,true);return;}
   if(review||(gesture&&!gesture.panOnly)||selectedId!==data.result.intent.targetId||base!==host.view())return;
   rdResult=data.result;
   el('nw-effects').textContent=rdResult.effects.map(e=>(e.actor?e.actor+' ':'')+e.action+' '+e.kind+' '+e.id).join('\\n');
   el('nw-preview-label').textContent='WORKER REVIEW · read only';
   status('Worker Review ready · Cancel to dismiss · Apply disabled in pilot');
   paint();
  }
 }):null;
 function rdClear(){rdResult=null;rd?.cancel();}
 canvas.addEventListener('pointerdown',e=>{
  if(e.button===0&&(rdResult||rd?.read().state==='review'||rd?.read().queued)){clearReview();paint();}
 },true);
 function rdStart(q){
  if(!rd||!['translate-direct','translate'].includes(q.operation)||q.allowReconstruction||q.allowClearance||el('nw-allow-access-loss').checked)return false;
  const item=host.view().document.project.world.entities.find(e=>e.id===q.targetId);
  if(item?.kind!=='building')return false;
  if(!rd.submit(q))return false;
  status('Worker reviewing move · Cancel to stop');return true;
 }
 Object.defineProperty(win,'rdPilot',{value:Object.freeze({
  read:()=>rd?.read()??{state:'disabled'},
  spent:()=>rdResult?.work??review?.work,
  inspect:()=>{const r=rdResult??review;return r?JSON.stringify([r.intent,r.effects,r.connectivity,r.plan]):null;}
 })});
 win.addEventListener('pagehide',()=>{rdClear();rd?.close();rdRevoke();});
 for(const name of ['dx','dy','unified','adaptive','reconstruct','access-repair','allow-access-loss','entity']){
  el('nw-'+name).addEventListener('input',()=>{if(rdResult||rd?.read().state==='review'||rd?.read().queued){clearReview();paint();status('Worker Review canceled');}});
 }
`;
export function rdBuild(html){
 assert.equal(createHash('sha256').update(html).digest('hex'),rdBaseline);
 function patch(anchor,replacement){
  assert.equal(html.split(anchor).length,2,anchor);
  html=html.replace(anchor,()=>replacement);
 }
 // Reuse this exact trusted inline engine as a classic Blob worker. Only the
 // document branch mounts the UI. No URLs or scripts come from imported data.
 patch('function nwMountPreview(doc=',rdScheduler.toString()+'\n'+rdWorker.toString()+'\nfunction nwMountPreview(doc=');
 patch('\nnwMountPreview();\n','\nif(typeof document==="undefined")rdWorker();else nwMountPreview();\n');
 patch(' function previewEditorRequest(request,reference){',hooks+'\n function previewEditorRequest(request,reference){');
 patch(' function show(view,keep=false,nextSelection=null){',' function show(view,keep=false,nextSelection=null){rdClear();if(rd)queueMicrotask(()=>rd.sync());');
 // While another thread reviews, defer optional hover work to the next
 // pointer movement. Picking in the main host must never use a worker plan.
 patch(' function queueHover(point){',' function queueHover(point){if(rdResult||rd?.read().state==="review"||rd?.read().queued)return;');
 patch(' function clearReview(){imagery',' function clearReview(){rdClear();imagery');
 patch(' function preview(){\n  clearReview();',' function preview(rdEvent){\n  clearReview();');
 patch("if(e.key==='Escape'&&(gesture||review||nudge||diagnosticError))","if(e.key==='Escape'&&(gesture||review||nudge||diagnosticError||rdResult||rd?.read().queued||rd?.read().state==='review'))");
 patch('   previewEditorRequest(q);return true;','   if(rdEvent?.currentTarget!==el("nw-preview")||!rdStart(q))previewEditorRequest(q);return true;');
 patch(' function paintScene(navigating,queued,restoring){',' function paintScene(navigating,queued,restoring,rdPaint=rdResult??review){return rdScene(navigating,queued,restoring,rdPaint);}\n function rdScene(navigating,queued,restoring,review){');
 patch("el('nw-apply').disabled=!review||!!gesture", "el('nw-apply').disabled=!!rdResult||!review||!!gesture");
 return html;
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
 writeFileSync(process.argv[3],rdBuild(readFileSync(process.argv[2],'utf8')));
}
