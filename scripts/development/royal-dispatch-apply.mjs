// RD-03D detached build. The worker cannot mutate the authoritative host.
import {readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
import {rdCombinedBuild} from './royal-dispatch-combined.mjs';

const controls=`
 let rdTicket=null,rdBusy=false,rdLastCommit=null;
 function rdConsent(){
  return [selectedId,Number(el('nw-dx').value),Number(el('nw-dy').value),
   ...['unified','adaptive','reconstruct','access-repair','allow-access-loss'].map(k=>el('nw-'+k).checked)];
 }
 function rdCommit(){
  if(rdBusy||gesture||!rdResult)return;
  const ticket=rdTicket,shown=rdResult,start=performance.now();
  rdBusy=true;rdLastCommit=null;el('nw-apply').disabled=true;
  try{
   if(!ticket||ticket.base!==host.view()||review||ticket.generation!==rd.read().generation||
      rd.read().state!=='ready'||!rdEqual(ticket.consent,rdConsent())||
      ticket.q.targetId!==shown.intent.targetId||selectedIds.length!==1)
    throw Error('Selection or city changed. Review again.');
   // Consume the ticket before calling any editor code. A clone cannot
   // substitute for the host's private receipt or its verified history.
   rdClear();
   previewEditorRequest({...ticket.q});
   if(ticket.base!==host.view()||!review||!host.isReviewCurrent(review)||
      !rdEqual(shown.intent,review.intent)||!rdEqual(shown.effects,review.effects)||
      !rdEqual(shown.connectivity,review.connectivity)||!rdEqual(shown.plan,review.plan)||
      !rdEqual(shown.strategy,review.strategy)||el('nw-apply').disabled)
    throw Error('Proposal changed. Review again.');
   const token=integration.reviewIdFor(review);
   if(!token)throw Error('Review expired. Review again.');
   const editorWork=review.work,checked=performance.now();
   integration.api.edit.apply(token,shown.effects.map(e=>e.id));
   rd.sync(); // Direct moves may update selection without calling show().
   rdLastCommit={editorWork,recheck:checked-start,apply:performance.now()-checked};
  }catch(error){
   clearReview();paint();status('Worker Apply stopped · '+error.message,true);
  }finally{rdBusy=false;}
 }
`;
export function rdApplyBuild(source){
 let html=rdCombinedBuild(source);
 function patch(from,to){
  assert.equal(html.split(from).length,2,from);
  html=html.replace(from,()=>to);
 }
 patch(' let rdResult=null,rdUrl=null;',controls+'\n let rdResult=null,rdUrl=null;');
 patch('  if(!rd.submit(q))return false;',`  const d=host.view().document;
  if(d.requiredDomains?.length||d.artwork||d.palette||d.scatter||d.canvas||d.matching||
     host.view().plan.images.length||selectedIds.length!==1)return false;
  if(!rd.submit(q))return false;
  rdTicket={base:host.view(),q:{...q},generation:rd.read().generation,consent:rdConsent()};`);
 patch('function rdClear(){rdDelta=null;', 'function rdClear(){rdTicket=null;rdDelta=null;');
 patch('rdRevoke();rdResult=null;if(waiting)', 'rdRevoke();rdTicket=null;rdResult=null;if(waiting)');
 patch("if(review||(gesture&&!gesture.panOnly)", "if(!rdTicket||rdTicket.base!==base||!rdEqual(rdTicket.consent,rdConsent())||review||(gesture&&!gesture.panOnly)");
 patch('WORKER REVIEW · read only','WORKER REVIEW · editor verifies on Apply');
 patch('Worker Review ready · Cancel to dismiss · Apply disabled in pilot','Worker Review ready · Apply to verify and commit · Cancel to dismiss');
 patch("el('nw-apply').disabled=!!rdResult||!review||!!gesture","el('nw-apply').disabled=!!(rdResult&&!rdTicket)||!review||!!gesture");
 patch("el('nw-apply').addEventListener('click',()=>{", "el('nw-apply').addEventListener('click',()=>{\n  if(rdBusy)return;\n  if(rdResult)return rdCommit();");
 patch('spent:()=>rdResult?.work', 'commit:()=>rdLastCommit&&{...rdLastCommit},spent:()=>rdResult?.work');
 return html;
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url)
 writeFileSync(process.argv[3],rdApplyBuild(readFileSync(process.argv[2],'utf8')));
