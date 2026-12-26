import {rdSafePage,rdSafeWorker} from './royal-dispatch-safety.mjs';
import {rdTransferWorker,rdTransferPage} from './royal-dispatch-transfer.mjs';
import {rdReuse} from './royal-dispatch-reuse.mjs';
import {rdProfile} from './royal-dispatch-profile.mjs';
// RD-04E. Assemble a separate full-interface experiment from the pinned editor.
// Never mount a second editor to repeat an accepted worker edit.
import {rdParallelSource} from './royal-dispatch-parallel.mjs';
import {rdPoolSource} from './royal-dispatch-pool.mjs';
import assert from 'node:assert/strict';
import {rdAuthorityBuild,rdRecovered,rdAssemble} from './royal-dispatch-authority.mjs';
import {rdRoster,rdDocumentPatch,rdMergeRows,rdMergeDocument,rdStableOptions,rdFreezeProjection,rdInstallCache} from './royal-dispatch-incremental.mjs';
import {rdEqual,rdExpand} from './royal-dispatch-display.mjs';

function mountDispatch(){
 const row=doc.querySelector('.nw-document');
 const make=(id,label)=>{
  const button=doc.createElement('button');
  button.id='rd-'+id;button.type='button';button.textContent=label;row.append(button);return button;
 };
 const toggle=make('switch','Try worker'),restart=make('restart','Restore worker');
 const note=doc.createElement('span');note.id='rd-info';note.setAttribute('role','status');row.append(note);
 note.style.cssText='font-size:12px;color:#15554a;font-weight:600';
 const explain='Worker • plain buildings only • use the inspector and numeric controls';
 let worker,active,url,clock,session,generation=0,job=0,intent=0,proof,initial,bytes,checkpoint,events;
 let view,stats,ticket,original,failed=false,baseRevision=0;
 const helpers=rdPanel(row,()=>view,()=>host===reader&&!active&&!failed&&!original);
 const write=new Set(['apply','undo','redo']);
 const phase=(name,message)=>{
  helpers.visible(host===reader&&!original&&!failed);
  note.dataset.phase=name;note.textContent=message;toggle.textContent=host===reader?'Use standard':'Try worker';
  toggle.disabled=!!active;restart.hidden=host!==reader||!!original;restart.disabled=!!active;
 };
 let idleTimer,idleCallback;
 function disarm(){
  clearTimeout(idleTimer);if(idleCallback!==undefined)win.cancelIdleCallback?.(idleCallback);
  idleCallback=undefined;
 }
 function arm(){
  disarm();
  if(!rdFlags.idle||!worker||failed||active||ticket||original||!proof)return;
  const revision=proof.revision,owner=worker;
  const prepare=()=>{
   if(owner!==worker||active||ticket||gesture||failed||proof.revision!==revision||doc.hidden)return;
   worker.postMessage({kind:'warm',tag:{session,generation,revision}});
  };
  idleTimer=setTimeout(()=>{
   if(win.requestIdleCallback)idleCallback=win.requestIdleCallback(prepare,{timeout:600});
   else prepare();
  },700);
 }
 for(const type of ['wheel','pointerdown','keydown','input'])win.addEventListener(type,()=>{if(rdFlags.idle&&worker)arm();},true);
 function stop(){
  helpers.reset(true);disarm();
  clearTimeout(clock);active=null;worker?.terminate();worker=null;
  if(url)URL.revokeObjectURL(url);url=null;
 }
 function fail(message){
  stop();failed=true;
  if(original){host=original;original=null;phase('standard','Standard editor • '+message);return;}
  clearReview();paint();phase('failed',message+' • Restore or return to standard');
 }
 function deny(){throw new NwDiagnosticError('UNSUPPORTED_CAPABILITY','Use standard for this tool',{},'editor');}
 // Match the editor admission scope for each synchronous export. Keep a
 // fresh meter and fresh grid even for handback from a failed worker.
 function encodeConfirmed(document){
  const m=nwCreateStructureMeter(),token=nwCreateGeometryIndexContext(),scope=nwOpenGeometryReview(m,token);
  try{return nwWithResearchRelationshipGrid(m,()=>nwEncodeNativeDocument(document,m));}
  finally{scope.close();nwResetGeometryIndexContext(token);}
 }
 const reader=rdReader=Object.freeze({
  view:()=>view,history:()=>proof.history,factStats:()=>stats,
  eligibility:q=>nwCreateAuthority(view.document.project.world,nwCreateStructureMeter(2000000)).resolve(q),
  attemptWork:()=>({review:null,apply:null}),
  isReviewCurrent:r=>!!ticket&&ticket.review===r&&!active&&!failed,
  cancelMove(){intent++;ticket=null;},
  // Standard read-only exports and autosave use only the confirmed projection.
  save(workspace){
   if(original||failed)deny();
   return encodeConfirmed({...view.document,savedAt:new Date().toISOString(),...(workspace?{workspace}:{})});
  },
  open:deny,generate:deny,applyMove:deny,undo:deny,redo:deny,authorityAudit:deny,administrativeImpact:deny,normalizeLawIntent:deny
 });
 function start(){
  stop();failed=false;generation++;
  url=URL.createObjectURL(new Blob([rdWorkerCode],{type:'text/javascript'}));
  const current=worker=new Worker(url);
  current.onmessage=e=>{
   if(worker!==current)return;
   try{receive(e.data);}catch(error){fail(error.message);}
  };
  current.onerror=current.onmessageerror=()=>{if(worker===current)fail('Worker unavailable');};
  request('open',{bytes,initial,checkpoint,events});
 }
 function request(kind,input={},command=null){
  if(active||failed||!worker)throw Error('Worker busy or offline');
  disarm();
  if(kind!=='save')helpers.reset(true);
  input.parallel=helpers.parallel.value==='parallel'?true:helpers.parallel.value==='packed'?'packed':false;
  const tag={version:1,generation,session,job:++job,intent,revision:proof.revision};
  active={tag,kind,command,input};
  phase(kind,'Worker • '+kind+' in progress');
  clock=setTimeout(()=>fail('Worker timeout'),kind==='open'?180000:45000);
  try{worker.postMessage({tag,kind,input});}catch(e){fail(e.message);}
 }
 const confirmView=(r,keep,selection=null)=>{
  if(!r.document||!r.fullPlan||r.document.project.world.id!==view.document.project.world.id)throw Error('Unexpected city');
  const fast=!!keep&&rdFlags.inspector&&rdStableOptions(view,{document:r.document,plan:r.fullPlan});
  note.dataset.fast=String(fast);
  const next=(r.patch?rdFreezeProjection:nwHostFreeze)({document:r.document,plan:r.fullPlan,session:view.session,revision:baseRevision+r.proof.revision-1});
  stats=r.stats;proof=r.proof;view=next;
  if(keep)finishAccepted(next,keep,()=>{
   if(!fast)return show(next,true,selection);
   surveyReset(true);savedGroups.adopt(next.session);adminCloseMenu();layerCache=null;filterCache=null;
   el('nw-revision').textContent=String(next.revision);
   const previous=selectedIds;
   gesture=null;selectedId=null;selectedIds=[];
   inspectSelection(selection??previous,previous);
  });
  else{clearReview();show(next,true);}
 };
 function receive(m){
  if(m.kind==='warm'){
   if(m.tag.generation===generation&&m.tag.session===session&&m.tag.revision===proof?.revision){
    note.dataset.idle=JSON.stringify(m.preparation);
   }
   return;
  }
  if(!active||m.kind!==active.kind||!rdEqual(m.tag,active.tag))return;
  const {kind,tag,input,command}=active,r=m.result;
  active=null;clearTimeout(clock);
  if(url)URL.revokeObjectURL(url);url=null;
  if(m.error){
   if(m.uncertain||kind==='open')return fail(m.error);
   clearReview();paint();phase('ready',m.error);return;
  }
  note.dataset.prepared=JSON.stringify(m.costs.prepared??null);note.dataset.workerMs=String(m.ms);note.dataset.commits=String(m.commits);
  note.dataset.metrics=JSON.stringify(m.metrics);
  note.dataset.compact=String(!!r.delta);
  if(r.delta){
   if(!rdFlags.delta||tag.revision!==proof.revision)throw Error('Stale display update');
   const plan=rdAssemble(view.plan,r.delta);
   if(kind==='review')r.preview.plan=plan;
   else{
    if(!write.has(kind)||!r.patch)throw Error('Missing document update');
    r.document=rdMergeDocument(view.document,r.patch);r.fullPlan=plan;
   }
  }
  if(kind==='open'){
   if(original){
    if(!rdEqual(JSON.parse(archiveText(bytes)).project,r.document.project))throw Error('City changed during transfer');
    initial=r.proof;original=null;
   }else if(!(checkpoint?rdRecovered:rdEqual)(proof,r.proof))throw Error('Recovery revision mismatch');
   confirmView(r,false);
  }else if(kind==='review'){
   if(tag.intent!==intent||!rdEqual(selectedIds,input.q.targetIds))return phase('ready','Changed selection or input • preview again');
   if(r.token!==tag.job||!r.effects.length||!r.preview.plan)throw Error('Invalid proposal');
   review=(r.delta?rdFreezeProjection:nwHostFreeze)({...r.preview,effects:r.effects});
   ticket={token:r.token,q:input.q,key:input.key,review};
   el('nw-effects').textContent=review.effects.map(e=>(e.actor?e.actor+' ':'')+e.action+' '+e.kind+' '+e.id).join('\n');
   el('nw-preview-label').textContent='REVIEW — '+input.q.operation+' · '+r.work+' work';
   syncHistory();paint();status('Review exact affected records');
  }else if(write.has(kind)){
   if(!command||r.proof.revision!==proof.revision+1||!r.proof.hash||!r.proof.history)throw Error('Unexpected revision');
   if(r.roll){
    const {anchor,state,seal}=r.roll;
    if(!(anchor instanceof Uint8Array)||!seal||!rdEqual(state.proof,r.proof))throw Error('Bad checkpoint');
    bytes=anchor;initial=r.proof;checkpoint={state,seal};events=[];
   }else events.push({command,proof:r.proof});
   // Match the standard inspector after Duplicate, including group copies.
   const selection=input.selection??null;
   clearReview();confirmView(r,kind,selection);status('Worker confirmed '+kind);
  }else if(kind==='save'){
   const a=doc.createElement('a'),link=URL.createObjectURL(new Blob([r.bytes],{type:'application/json'}));
   a.download='Mappo-RD11.mappo.json';a.href=link;a.click();setTimeout(()=>URL.revokeObjectURL(link),1500);
   status('Saved confirmed city');
  }
  phase('ready',explain);arm();
 }
 function change(){
  if(active||pendingWork()||prompt.open||doc.querySelector('dialog[open]'))return status('Finish the current action first',true);
  if(host!==reader){
   const h=host.history();
   if(h.undo||h.redo)return phase('standard','Worker requires a fresh city • reopening a save clears history');
   view=host.view();stats=host.factStats();baseRevision=view.revision;
   bytes=host.save();initial=checkpoint=null;events=[];proof={revision:0,history:h};
   session=nwSecureNamespace();original=host;host=reader;
   try{start();}catch(e){fail(e.message);}
  }else{
   if((proof.history.undo||proof.history.redo)&&!win.confirm('Continue in standard mode with the last confirmed city? This clears Undo and Redo.'))return;
   const next=nwCreateEditorHost(),result=next.open(encodeConfirmed(view.document));
   stop();host=next;events=[];bytes=checkpoint=initial=view=proof=null;failed=false;
   finishAccepted(result,'open',()=>{clearReview();show(result,true);});
   phase('standard','Standard editor • worker off');
  }
 }
 function value(id){
  const s=el('nw-'+id).value;if(!s.trim()||!Number.isFinite(+s))throw Error('Enter a number for '+id);
  return +s;
 }
 const operations={preview:'move',rotate:'rotate',resize:'resize','group-scale':'resize',duplicate:'copy',retire:'delete'};
 function query(k){
  const operation=operations[k],targetIds=[...selectedIds],targetId=targetIds[0];
  if(!targetId)throw Error('Select one or more buildings');
  if(['rotate','resize'].includes(operation)&&el('nw-pivot-mode').value!=='center')throw Error('Use center pivot in worker mode');
  if(operation==='copy'&&el('nw-copy-mode').value!=='copy')throw Error('Choose Copy mode');
  if(operation==='move'&&['adaptive','reconstruct','access-repair'].some(x=>el('nw-'+x).checked)||
     operation==='rotate'&&el('nw-rotation-clearance').checked||el('nw-allow-access-loss').checked)throw Error('Use standard for recovery options');
  const axis=a=>operation==='copy'?value('copy-'+a):operation==='move'?value(a):0;
  return {operation,targetIds,targetId,dx:axis('dx'),dy:axis('dy'),direct:!el('nw-unified').checked,
   angle:operation==='rotate'?value('angle'):0,factor:operation==='resize'?value('scale-factor'):1};
 }
 function action(k){
  if(active){
   if(k==='cancel'&&active.kind==='review'){clearReview();paint();}
   return;
  }
  if(k==='restart'){clearReview();try{start();}catch(error){fail(error.message);}return;}
  if(failed||gesture)return;
  if(k==='cancel'){clearReview();syncHistory();paint();phase('ready',explain);arm();return;}
  if(k==='save'){request(k,{camera});return;}
  if(Object.hasOwn(operations,k)){
   clearReview();paint();request('review',{q:query(k),key:k});return;
  }
  if(k==='apply'){
   if(!ticket||ticket.review!==review||!rdEqual(query(ticket.key),ticket.q)){clearReview();paint();throw Error('Preview again before applying');}
   const ids=review.effects.map(e=>e.id);
   const selection=ticket.q.operation==='copy'?review.effects
    .filter(e=>e.action==='create'&&e.kind==='building').map(e=>e.id):null;
   request(k,{token:ticket.token,ids,selection},{kind:k,base:proof.revision,q:ticket.q,ids});return;
  }
  if(!review&&proof.history[k])request(k,{},{kind:k,base:proof.revision});
 }
 function run(k){
  try{action(k);}catch(e){phase(failed?'failed':'ready',e.message);status(e.message,true);}
 }
 toggle.addEventListener('click',()=>{try{change();}catch(e){status(e.message,true);}});
 restart.addEventListener('click',()=>run('restart'));
 const supported=new Set([...Object.keys(operations),'apply','cancel','undo','redo','save']);
 const navigation=new Set(['fit','zoom-in','zoom-out','inspector-toggle','clear','tool-select','tool-move','tool-groups']);
 win.addEventListener('click',e=>{
  if(host!==reader||helpers.panel.contains(e.target)||e.target===toggle||e.target===restart)return;
  const b=e.target.closest?.('button');
  if(!b)return;
  const k=b.id.slice(3);
  if(navigation.has(k)&&(!active||k.startsWith('zoom')||k==='fit'))return;
  e.preventDefault();e.stopImmediatePropagation();
  if(supported.has(k))run(k);
  else status('Use standard for this tool',true);
 },true);
 win.addEventListener('keydown',e=>{
  if(host!==reader||e.key==='Tab')return;
  if(e.target.matches?.('input,select,textarea')){e.stopImmediatePropagation();return;}
  const k=e.key.toLowerCase();
  e.stopImmediatePropagation();
  if(k==='escape')run('cancel');
  else if(k==='e'&&review)run('apply');
  else if((e.ctrlKey||e.metaKey)&&['z','y','s'].includes(k)){
   e.preventDefault();run(k==='s'?'save':k==='y'||e.shiftKey?'redo':'undo');
  }
 },true);
 win.addEventListener('input',e=>{if(helpers.panel.contains(e.target))return;if(host===reader&&(ticket||active?.kind==='review')){clearReview();paint();}},true);
 win.addEventListener('contextmenu',e=>{if(host===reader){e.preventDefault();e.stopImmediatePropagation();}},true);
 phase('standard','RD-11 • enable on a fresh plain city');
}

function replaceOne(s,before,after){
 assert.equal(s.split(before).length,2,before);
 return s.replace(before,()=>after);
}
export function rdEditorBuild(source,prewarm=false,variant='combined',options={}){
 const flags={idle:['combined','idle'].includes(variant),delta:['combined','delta'].includes(variant),
  inspector:['combined','inspector'].includes(variant),cache:['combined','cache'].includes(variant)};
 const pilot=rdAuthorityBuild(source);
 let worker=pilot.slice(pilot.indexOf('<script>')+8,pilot.lastIndexOf('</script>'));
 if(flags.delta)worker=rdParallelSource(worker,replaceOne,options.audit,options.unavailable);
 if(flags.cache)worker=rdInstallCache(worker,replaceOne);
 if(flags.idle){
  worker=replaceOne(worker,'  rdAuditStorage(){',`  rdIdle(){
   if(!accepted||pending||lastPreparationBase===accepted)return null;
   try{prepareJurisdiction();}catch(e){if(!nwDiagnosticCodeIs(e,'RESOURCE_EXHAUSTED'))throw e;}
   return lastPreparationWork;
  },
  rdAuditStorage(){`);
  worker=replaceOne(worker,'const {tag,kind,input}=data;',`const {tag,kind,input}=data;
   if(kind==='warm'){
    if(!locked&&!held&&session===tag.session&&generation===tag.generation&&host.view()?.revision+offset===tag.revision){
     const preparation=host.rdIdle();
     if(preparation)postMessage({kind,tag,preparation});
    }
    return;
   }`);
 }
 // A test-only arm moves the existing per-revision preparation to open.
 // The native meter and invalidation paths stay intact.
 if(prewarm&&!flags.idle){
  worker=replaceOne(worker,'  rdAuditStorage(){','  rdPrepare:prepareJurisdiction,\n  rdAuditStorage(){');
  worker=replaceOne(worker,'send(await restore(input));return;',`const restored=await restore(input);
    if(!input.initial){host.rdPrepare();costs.prepared=host.preparationWork();}
    send(restored);return;`);
 }
 // Send a read-only display snapshot. No receipts or native history cross.
 const send='const send=(result,transfer=[])=>postMessage({tag,kind,result,costs,ms:performance.now()-begin,reviews,commits},transfer);';
 worker=replaceOne(worker,'const rdAcceptedBytes=new WeakMap();',`const rdAcceptedBytes=new WeakMap();
  const rdMetrics={hits:0,misses:0,grid:'none'};
  ${rdRoster.toString()}
  ${rdDocumentPatch.toString()}`);
 worker=replaceOne(worker,send,`const send=(result,transfer=[])=>{
   const compact=${flags.delta}&&result.delta&&result.delta.changes.length;
   if(kind==='review'){
    const {intent,plan,strategy,connectivity,groupReassignments,work}=held.review;
    result.preview={intent,strategy,connectivity,groupReassignments,work};
    if(!compact){result.preview.plan=plan;delete result.delta;}
   }else if(result.proof){
    const {document,plan}=host.view();
    const patch=compact&&rdDocumentPatch(before.document,document);
    if(patch)result.patch=patch;
    else{delete result.delta;Object.assign(result,{document,fullPlan:plan});}
    result.stats=host.factStats();delete result.entities;
   }
   delete result.plan;
   postMessage({tag,kind,result,costs,metrics:rdMetrics,ms:performance.now()-begin,reviews,commits},transfer);
  };`);
 if(options.reuse)worker=rdReuse(worker,replaceOne,options.reuse,options.verifyReuse);
 if(options.transfer)worker=rdTransferWorker(worker,replaceOne,options.transfer,options.verifyReuse);
 if(options.transfer==='rd27')worker=rdSafeWorker(worker,replaceOne);
 if(options.profile)worker=rdProfile(worker,replaceOne);
 // Only this separate artifact contains the switch. Keep the ordinary
 // application and its synchronous API available when the switch is off.
 let html=replaceOne(source,'const host=nwCreateEditorHost(),presentation=nwCreatePresentation();',
  'let host=nwCreateEditorHost();const presentation=nwCreatePresentation();');
 for(const method of ['requestPublicReview(request)','requestPublicApply(expected,approvedIds)','requestPublicHistory(direction)','requestPublicOpen(bytes)','requestPublicGenerate(spec)']){
  const start='function '+method+'{';
  html=replaceOne(html,start,start+'if(host===rdReader)throw new NwDiagnosticError("UNSUPPORTED_CAPABILITY","Switch to standard for synchronous edits",{},"editor");');
 }
 const hook=' generate();starting=false;';
 let code=options.reuse?replaceOne(mountDispatch.toString(),'RD-11',options.reuse.toUpperCase().replace('RD','RD-')):mountDispatch.toString();
 if(options.transfer)code=rdTransferPage(code,replaceOne,options.transfer,options.verifyReuse);
 if(options.transfer==='rd27')code=rdSafePage(code,replaceOne);
 html=replaceOne(html,hook,` let rdReader;
 {${rdEqual.toString()}
 ${rdRecovered.toString()}
 ${rdPoolSource()}
 const rdFlags=${JSON.stringify(flags)};
 ${[rdMergeRows,rdMergeDocument,rdStableOptions,rdFreezeProjection,rdExpand,rdAssemble].map(fn=>fn.toString()).join('\n')}
 const rdWorkerCode=${JSON.stringify(worker).replaceAll('<','\\u003c')};
 ${code}
 mountDispatch();
 }
${hook}`);
 return html;
}
