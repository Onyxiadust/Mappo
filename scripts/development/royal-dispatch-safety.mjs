// RD-24–27. Transform only the experimental editor. The recovery journal
// contains confirmed changes. Never retry an in-flight write on worker loss.
function rdReceipt(tag,kind,result){
 // Structured-clone consistency check, not an authentication boundary.
 const text=JSON.stringify([tag,kind,result]);
 let value=2166136261;
 for(let i=0;i<text.length;i++)value=Math.imul(value^text.charCodeAt(i),16777619);
 return tag.session+'-'+tag.generation+'-'+tag.job+'-'+tag.revision+'-'+(value>>>0);
}
export function rdSafeWorker(code,one){
 code=one(code,'!opened.plan.images.length,',"!opened.plan.images.length&&!d.project.world.entities.some(e=>['assetDefinition','imageResource','waterBody','bridgeSpan'].includes(e.kind)||e.payload.assetDefinitionId),");
 const post='postMessage({tag,kind,result,costs,metrics:rdMetrics,ms:performance.now()-begin,reviews,commits},transfer);';
 return one(code,post,`${rdReceipt}
   const receipt=kind==='apply'||kind==='undo'||kind==='redo'?rdReceipt(tag,kind,result):null;
   postMessage({tag,kind,result,receipt,costs,metrics:rdMetrics,ms:performance.now()-begin,reviews,commits},transfer);`);
}
export function rdSafePage(code,one){
 const edit=(a,b)=>{code=one(code,a,b);};
 edit('const write=new Set',`let queued=null,unresolved=null;
 const write=new Set`);
 edit('cancelMove(){intent++;ticket=null;}', 'cancelMove(){intent++;ticket=null;queued=null;}');
 edit('stop();failed=true;',`if(active&&write.has(active.kind))unresolved=active.tag;
  queued=null;stop();failed=true;`);
 edit('if(original||failed)deny();','if(original||!view)deny();');
 edit("phase('failed',message+' • Restore or return to standard');",
  "phase('failed',message+' • Editing paused. Save the confirmed city or restore the worker.');");
 edit('const {kind,tag,input,command}=active,r=m.result;',`const {kind,tag,input,command}=active,r=m.result;
  if(write.has(kind)&&!m.error&&(!r?.proof||r.proof.revision!==tag.revision+1||
    command?.base!==tag.revision||!r.proof.history||!r.proof.hash||
    m.receipt!==rdReceipt(tag,kind,r)))throw Error('Unconfirmed worker reply');
  if(m.error&&m.uncertain&&write.has(kind))unresolved=tag;`);
 edit('active=null;clearTimeout(clock);',`active=null;clearTimeout(clock);
  if(kind==='review'&&tag.intent!==intent&&!m.uncertain){
   const next=queued;queued=null;
   if(next&&next.intent===intent&&rdEqual(selectedIds,next.q.targetIds)&&rdEqual(query(next.key),next.q)){
    request('review',{key:next.key,q:next.q});return;
   }
   phase('ready','Preview canceled');arm();return;
  }`);
 edit("if(k==='cancel'&&active.kind==='review'){clearReview();paint();}",`if(active.kind==='review'&&(k==='cancel'||Object.hasOwn(operations,k))){
    clearReview();
    if(k!=='cancel')queued={key:k,q:query(k),intent};
    note.textContent=queued?'New preview queued':'Preview canceled • finishing previous work';
    if(!el('nw-apply').disabled||review)paint();
   }`);
 edit("if(k==='restart'){",`if(failed&&k==='save'){
   const link=URL.createObjectURL(new Blob([reader.save({schemaVersion:2,view:{camera,fitOnLoad:false}})],{type:'application/json'}));
   const a=doc.createElement('a');a.download='Mappo-confirmed.mappo.json';a.href=link;a.click();setTimeout(()=>URL.revokeObjectURL(link),1500);return;
  }
  if(k==='restart'){`);
 edit("catch(e){phase(failed?'failed':'ready',e.message);status(e.message,true);}",`catch(e){if(active){queued=null;status(e.message,true);return;}phase(failed?'failed':'ready',e.message);status(e.message,true);}`);
 edit("confirmView(r,false);",`confirmView(r,false);
   if(unresolved){
    if(proof.revision!==unresolved.revision)throw Error('Recovery revision mismatch');
    note.dataset.discarded=unresolved.generation+'-'+unresolved.job;
    unresolved=null;
    phase('ready','Restored confirmed city • interrupted change discarded');arm();return;
   }`);
 edit("clearReview();confirmView(r,kind,selection);",`note.dataset.confirmed=m.receipt;
   clearReview();confirmView(r,kind,selection);`);
 edit('session=nwSecureNamespace();original=host;',`unresolved=queued=null;delete note.dataset.confirmed;delete note.dataset.discarded;
   session=nwSecureNamespace();original=host;`);
 edit('function change(){',`function change(){
  if(host===reader&&failed)return status('Restore the worker first or save the confirmed city',true);`);
 edit("const explain='Worker • plain buildings only • use the inspector and numeric controls';",
  "const explain='Worker • numeric building edits only • returning to standard clears history';");
 edit("toggle.addEventListener('click'",`win.addEventListener('pointerdown',e=>{
  if(host===reader&&e.target===canvas&&e.button!==1&&(failed||active||e.button!==0||e.shiftKey||e.ctrlKey||e.altKey)){
   e.preventDefault();e.stopImmediatePropagation();
  }
 },true);
 win.addEventListener('change',e=>{
  if(host===reader&&e.target===el('nw-open')){e.stopImmediatePropagation();e.target.value='';status('Use standard to open another city',true);}
 },true);
 toggle.addEventListener('click'`);
 return rdReceipt+'\n'+code;
}
