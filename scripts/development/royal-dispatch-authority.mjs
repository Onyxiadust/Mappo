// Detached RD-04 session. Only the worker constructs an editor host.
// The page holds a drawing projection and a recovery log, never a second editor.
import {readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {rdBaseline} from './royal-dispatch.mjs';
import {rdCombinedBuild} from './royal-dispatch-combined.mjs';
import {rdEqual,rdDiff,rdExpand} from './royal-dispatch-display.mjs';
import {rdPage,rdShell} from './royal-dispatch-page.mjs';

function rdAuthority(){
 const host=nwCreateEditorHost(),encoder=new TextEncoder();
 let held=null,lastJob=0,session=null,generation=null,locked=false,reviews=0,commits=0;
 const require=(ok,msg)=>{if(!ok)throw Error(msg);};
 async function stamp(replayApply=false){
  const {document,revision}=host.view();
  const project=document.project,w=project.world;
  // Consume the native checked bytes exactly once. During recovery, encode
  // the restored project independently, without the original scribe cache.
  const bytes=rdAcceptedBytes.get(project);rdAcceptedBytes.delete(project);
  const digest=async data=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',data)),
   v=>v.toString(16).padStart(2,'0')).join('');
  if(!bytes&&!replayApply)return {revision,hash:await digest(encoder.encode(JSON.stringify(project))),history:host.history()};
  require(bytes instanceof Uint8Array,'Missing checked archive bytes');
  const order=[w.allocation.namespaces.map(n=>n.namespace),w.entities.map(e=>e.id),w.relations.map(e=>e.id),
   w.policies.rules.map(r=>[r.targetId,r.actor,r.action]),w.policies.locks.map(l=>[l.targetId,l.aspect])];
  const [hash,orderHash]=await Promise.all([digest(replayApply?nwCanonicalWorldBytes(project):bytes),
   digest(encoder.encode(JSON.stringify(order)))]);
  return {revision,hash,orderHash,history:host.history()};
 }
 function preview(q){
  const {targetId,dx,dy,direct}=q;
  require(typeof direct==='boolean'&&Number.isFinite(dx)&&Number.isFinite(dy)&&
   host.view().document.project.world.entities.some(e=>e.kind==='building'&&e.id===targetId),'Invalid building move');
  if(q.operation==='rotate')return host.previewRotation({operation:'rotate',targetIds:[targetId],angleDegrees:q.angle},false);
  if(q.operation==='resize')return host.previewScale({operation:'scale',mode:'resize',targetIds:[targetId],factor:q.factor});
  if(q.operation==='copy')return host.previewReplication({operation:'replicate',mode:'copy',targetIds:[targetId],dx,dy});
  if(q.operation==='delete')return host.previewClearance({operation:'retire',targetId});
  require(q.operation==='move','Unknown operation');
  const move={targetId,dx,dy};
  return direct?host.previewMove(move):host.previewCoordinated({...move,allowClearance:false,allowReconstruction:false});
 }
 function apply(review,ids){
  require(host.isReviewCurrent(review)&&rdEqual(review.effects.map(e=>e.id),ids),'Expired review or incorrect consent');
  host.applyMove(review,ids);
 }
 async function restore(input){
  const opened=host.open(new Uint8Array(input.bytes));
  const d=opened.document;
  require(!d.requiredDomains?.length&&!d.palette&&!d.canvas&&!d.artwork&&!d.scatter&&!d.matching&&!opened.plan.images.length,
   'This pilot supports plain cities only. Use the standard editor for artwork and additional domains.');
  let proof=await stamp();
  if(input.initial)require(rdEqual(proof,input.initial),'Initial checkpoint mismatch');
  for(const event of input.events){
   const {command,proof:expected}=event;
   require(command.base===proof.revision,'Nonconsecutive recovery record');
   if(command.kind==='apply')apply(preview(command.q),command.ids);
   else if(command.kind==='undo'||command.kind==='redo')host[command.kind]();
   else throw Error('Unknown recovery record');
   proof=await stamp(command.kind==='apply');require(rdEqual(proof,expected),'Recovery history or project mismatch');
  }
  const {plan,document}=host.view();
  const entities=document.project.world.entities.filter(e=>e.kind==='road'||e.kind==='waterBody')
   .map(({id,kind,payload})=>({id,kind,payload:{startId:payload.startId,endId:payload.endId,waterKind:payload.waterKind}}));
  return {proof,plan,entities,worldId:document.project.world.id};
 }
 self.onmessage=async({data})=>{
  const {tag,kind,input}=data;
  if(locked||tag?.version!==1||!Number.isSafeInteger(tag.job)||tag.job<=lastJob)return;
  locked=true;lastJob=tag.job;
  const begin=performance.now(),before=host.view();
  const costs={};
  const send=(result,transfer=[])=>postMessage({tag,kind,result,costs,ms:performance.now()-begin,reviews,commits},transfer);
  try{
   if(kind==='open'){
    require(!before&&!session,'Session already open');
    session=tag.session;generation=tag.generation;
    send(await restore(input));return;
   }
   require(tag.session===session&&generation===tag.generation&&tag.revision===before.revision,'Stale session');
   if(kind==='save'){
    const bytes=host.save({schemaVersion:2,view:{camera:input.camera,fitOnLoad:false}});
    send({bytes},[bytes.buffer]);return;
   }
   if(kind==='cancel'){held=null;host.cancelMove();send({});return;}
   if(kind==='review'){
    held=null;host.cancelMove();
    const review=preview(input.q);reviews++;
    require(host.isReviewCurrent(review),'Missing proposal');
    costs.native=performance.now()-begin;
    const delta=rdDiff(before.plan,review.plan);
    costs.diff=performance.now()-begin-costs.native;
    held={review,base:before,token:tag.job,intent:tag.intent};
    send({token:tag.job,delta,plan:delta?null:review.plan,effects:review.effects,work:host.attemptWork().review.spent});
    return;
   }
   const handle=held;held=null;
   if(kind==='apply'){
    require(handle&&handle.base===before&&handle.intent===tag.intent&&handle.token===input.token,'Stale proposal');
    apply(handle.review,input.ids);
   }else if(kind==='undo'||kind==='redo'){
    host.cancelMove();host[kind]();
   }else throw Error('Unsupported command');
   const after=host.view();
   require(after.revision===before.revision+1,'Invalid revision');
   const finish=performance.now();costs.native=finish-begin;
   const delta=rdDiff(before.plan,after.plan);
   const hashed=performance.now();costs.diff=hashed-finish;
   const proof=await stamp();costs.proof=performance.now()-hashed;commits++;
   require(kind!=='apply'||proof.orderHash,'Missing Apply proof');
   send({proof,delta,plan:delta?null:after.plan});
  }catch(e){
   held=null;host.cancelMove();
   postMessage({tag,kind,error:e.message,uncertain:host.view()!==before});
  }finally{locked=false;}
 };
}

export function rdAuthorityBuild(source){
 assert.equal(createHash('sha256').update(source).digest('hex'),rdBaseline);
 const combined=rdCombinedBuild(source);
 const start=combined.indexOf('function rdBox(row,view)'),end=combined.indexOf(' const rdEnabled=',start);
 assert(start>0&&end>start);
 const renderer=combined.slice(start,end);
 const page=rdPage.toString().replace('/*RD_DRAW*/',()=>renderer);
 assert(page.includes('function rdDraw('));
 const script=source.slice(source.indexOf('<script>')+8,source.lastIndexOf('</script>'));
 const marker='\nnwMountPreview();\n';
 assert.equal(script.split(marker).length,2);
 // Only in the detached bundle. The accepted project and contiguous
 // encoding are paired after native verification, before the host returns.
 const commit='undoStack=history;redoStack=[];revision++;accepted=staged;compactHistoryBytes=total;jurisdiction=null;lastPreparationBase=null;preparationBudget=null;success=true;return accepted;';
 assert.equal(script.split(commit).length,2);
 const patched=script.replace(commit,commit.replace('return accepted;', 'rdAcceptedBytes.set(accepted.document.project,bytes);return accepted;'));
 const code=patched.replace(marker,()=>['const rdAcceptedBytes=new WeakMap();',rdEqual,rdDiff,rdExpand,rdAuthority,page,
  'if(typeof document==="undefined")rdAuthority();else rdPage();'].join('\n'));
 return rdShell+'<script>'+code+'</script></body></html>';
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url)
 writeFileSync(process.argv[3],rdAuthorityBuild(readFileSync(process.argv[2],'utf8')));
