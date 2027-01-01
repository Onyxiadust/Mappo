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

// Only ordered insertions, removals and replacements are compact. Keep
// original offsets for drawing bounds, and result offsets for assembly.
function rdChanges(base,plan){
 const groups=['areas','paths','roads','junctions'];
 if(groups.every(g=>base[g].length===plan[g].length))return rdDiff(base,plan);
 if(base.images.length||plan.images.length||!rdEqual(Object.keys(base),Object.keys(plan)))return null;
 const changes=[];
 for(const group of groups){
  const a=base[group],b=plan[group];
  if(group==='roads'||group==='junctions'){if(!rdEqual(a,b))return null;continue;}
  const left=new Set(a.map(r=>r.id)),right=new Set(b.map(r=>r.id));
  if(left.size!==a.length||right.size!==b.length)return null;
  let i=0,j=0;
  while(i<a.length||j<b.length){
   const prior=a[i],row=b[j],offset={group,index:i,at:j};
   if(prior&&row&&prior.id===row.id){
    if(!rdEqual(prior,row))changes.push({...offset,id:prior.id,row});
    i++;j++;
   }else if(prior&&!right.has(prior.id)){
    changes.push({...offset,id:prior.id,row:null});i++;
   }else if(row&&!left.has(row.id)){
    changes.push({...offset,id:null,row});j++;
   }else return null;
   if(changes.length>32)return null;
  }
 }
 return {structural:true,bounds:plan.bounds,changes};
}
export function rdAssemble(base,delta){
 if(!delta.structural)return rdExpand(base,delta);
 const next=rdExpand(base,{bounds:delta.bounds,changes:[]});
 if(!Array.isArray(delta.changes)||!delta.changes.length||delta.changes.length>32||
    delta.changes.some(x=>!['areas','paths'].includes(x.group)))throw Error('Bad structural change');
 for(const group of ['areas','paths']){
  const rows=base[group],out=[];let cursor=0;
  for(const {group:key,index,at,id,row} of delta.changes){
   // Each change belongs to one ordered list.
   if(key!==group)continue;
   if(!Number.isSafeInteger(index)||index<cursor||index>rows.length||
      at!==out.length+index-cursor||id===null&&!row||id!==null&&(!rows[index]||rows[index].id!==id)||
      row!==null&&(typeof row.id!=='string'||id!==null&&id!==row.id))throw Error('Stale structural change');
   while(cursor<index)out.push(rows[cursor++]);
   if(id!==null)cursor++;
   if(row!==null)out.push(row);
  }
  while(cursor<rows.length)out.push(rows[cursor++]);
  if(new Set(out.map(r=>r.id)).size!==out.length)throw Error('Duplicate drawing row');
  next[group]=out;
 }
 return next;
}

export function rdRecovered(a,b){
 // Storage counts object sharing, including links to evicted manifests.
 // Exact accounting is checked independently in the restored host.
 const logical=({history:{bytes,...history},...proof})=>({...proof,history});
 return [a,b].every(p=>Number.isSafeInteger(p.history.bytes)&&p.history.bytes>=0&&p.history.bytes<=p.history.byteLimit)
  &&rdEqual(logical(a),logical(b));
}
export function rdAuthority(){
 const host=nwCreateEditorHost(),encoder=new TextEncoder();
 let offset=0,since=0,cursor=0,frames=[];
 let held=null,lastJob=0,session=null,generation=null,locked=false,reviews=0,commits=0;
 const require=(ok,msg)=>{if(!ok)throw Error(msg);};
 async function stamp(replayApply=false){
  const {document}=host.view(),revision=host.view().revision+offset;
  const project=document.project,w=project.world;
  // Consume the native checked bytes exactly once. On recovery the fresh host
  // repeats Review and independently checked Apply before this comparison.
  const bytes=rdAcceptedBytes.get(project);rdAcceptedBytes.delete(project);
  const digest=async data=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',data)),
   v=>v.toString(16).padStart(2,'0')).join('');
  if(!bytes&&!replayApply)return {revision,hash:await digest(encoder.encode(JSON.stringify(project))),history:host.history()};
  require(bytes instanceof Uint8Array,'Missing checked archive bytes');
  const order=[w.allocation.namespaces.map(n=>n.namespace),w.entities.map(e=>e.id),w.relations.map(e=>e.id),
   w.policies.rules.map(r=>[r.targetId,r.actor,r.action]),w.policies.locks.map(l=>[l.targetId,l.aspect])];
  const [hash,orderHash]=await Promise.all([digest(bytes),
   digest(encoder.encode(JSON.stringify(order)))]);
  return {revision,hash,orderHash,history:host.history()};
 }
 function preview(q){
  const {targetId,targetIds,dx,dy,direct}=q;
  const members=new Set(targetIds);
  require(Array.isArray(targetIds)&&targetIds.length>0&&members.size===targetIds.length&&targetIds[0]===targetId,'Invalid targets');
  const group=targetIds.length>1;
  require(typeof direct==='boolean'&&Number.isFinite(dx)&&Number.isFinite(dy)&&
   host.view().document.project.world.entities.filter(e=>e.kind==='building'&&members.has(e.id)).length===members.size,'Invalid building move');
  if(q.operation==='rotate')return host.previewRotation({operation:'rotate',targetIds,angleDegrees:q.angle},false);
  if(q.operation==='resize')return host.previewScale({operation:'scale',mode:group?'group':'resize',targetIds,factor:q.factor});
  if(q.operation==='copy')return host.previewReplication({operation:'replicate',mode:'copy',targetIds,dx,dy});
  if(q.operation==='delete')return host.previewClearance(group?{operation:'group-retire',targetIds}:{operation:'retire',targetId});
  require(q.operation==='move','Unknown operation');
  if(group)return host.previewGroup({operation:'group-translate',targetIds,dx,dy},false,direct);
  const move={targetId,dx,dy};
  return direct?host.previewMove(move):host.previewCoordinated({...move,allowClearance:false,allowReconstruction:false});
 }
 function apply(review,ids){
  require(host.isReviewCurrent(review)&&rdEqual(review.effects.map(e=>e.id),ids),'Expired review or incorrect consent');
  host.applyMove(review,ids);
 }
 // Keep references only to projects already held by native history.
 // No private proof or history object crosses the worker boundary.
 function record(kind,before,q,ids,proof){
  if(kind==='apply'){
   frames.length=cursor;
   frames.push({before:before.document,q,ids,hash:proof.hash,orderHash:proof.orderHash});
   frames=frames.slice(-proof.history.undo);
   cursor=frames.length;
  }else cursor+=kind==='undo'?-1:1;
  require(cursor===proof.history.undo&&frames.length-cursor===proof.history.redo,'History cursor mismatch');
 }
 const sha=async bytes=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),
  v=>v.toString(16).padStart(2,'0')).join('');
 async function checkpoint(proof){
  const anchor=encoder.encode(JSON.stringify(frames[0].before));
  const state={anchorHash:await sha(anchor),cursor,proof,
   commands:frames.map(({before,q,ids,hash,orderHash})=>({allocation:before.project.world.allocation,q,ids,hash,orderHash}))};
  const seal=await sha(encoder.encode(JSON.stringify(state)));
  since=0;
  return {anchor,state,seal};
 }
 async function rebuild({state,seal},bytes){
  require(await sha(encoder.encode(JSON.stringify(state)))===seal&&await sha(bytes)===state.anchorHash,'Damaged checkpoint');
  const {commands,proof,cursor:position}=state;
  require(commands.length>0&&commands.length<=host.history().limit&&Number.isInteger(position)&&
   position>=0&&position<=commands.length,'Invalid recovery cursor');
  let last;
  for(const step of commands){
   // Undo preserves allocated IDs, even after the redo branch was discarded.
   // Only advance the allocation, never replace geometry or trust a saved history.
   if(!rdEqual(host.view().document.project.world.allocation,step.allocation))host.rdAdvanceAllocation(step.allocation);
   const before=host.view();
   apply(preview(step.q),step.ids);
   last=await stamp(true);
   require(last.hash===step.hash&&last.orderHash===step.orderHash,'Checkpoint edit mismatch');
   record('apply',before,step.q,step.ids,last);
  }
  for(let i=commands.length;i>position;i--){
   host.undo();record('undo',null,null,null,await stamp());
  }
  offset=proof.revision-host.view().revision;
  require(Number.isSafeInteger(offset)&&offset>=0,'Invalid checkpoint revision');
  const current=proof.orderHash?{...last,revision:proof.revision}:await stamp();
  require(rdRecovered(current,proof),'Checkpoint history mismatch');
  return current;
 }
 async function restore(input){
  const opened=host.open(new Uint8Array(input.bytes));
  const d=opened.document;
  require(!d.requiredDomains?.length&&!d.palette&&!d.canvas&&!d.artwork&&!d.scatter&&!d.matching&&!opened.plan.images.length,
   'This pilot supports plain cities only. Use the standard editor for artwork and additional domains.');
  let proof=input.checkpoint?await rebuild(input.checkpoint,input.bytes):await stamp();
  const same=input.checkpoint?rdRecovered:rdEqual;
  if(input.initial)require(same(proof,input.initial),'Initial checkpoint mismatch');
  for(const event of input.events){
   const {command,proof:expected}=event;
   require(command.base===proof.revision,'Nonconsecutive recovery record');
   const {kind}=command;
   const before=host.view();
   if(kind==='apply')apply(preview(command.q),command.ids);
   else if(kind==='undo')host.undo();
   else if(kind==='redo')host.redo();
   else throw Error('Unknown recovery record');
   proof=await stamp(kind==='apply');
   record(kind,before,command.q,command.ids,proof);
   since++;
   require(same(proof,expected),'Recovery history or project mismatch');
  }
  if(input.checkpoint)host.rdAuditStorage();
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
   require(tag.session===session&&generation===tag.generation&&tag.revision===before.revision+offset,'Stale session');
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
    const delta=rdChanges(before.plan,review.plan);
    costs.diff=performance.now()-begin-costs.native;
    held={review,q:input.q,base:before,token:tag.job,intent:tag.intent};
    send({token:tag.job,delta,plan:delta?null:review.plan,effects:review.effects,work:host.attemptWork().review.spent});
    return;
   }
   const handle=held;held=null;
   if(kind==='apply'){
    require(handle&&handle.base===before&&handle.intent===tag.intent&&handle.token===input.token,'Stale proposal');
    apply(handle.review,input.ids);
   }else if(kind==='undo'||kind==='redo'){
    host.cancelMove();
    if(kind==='undo')host.undo();
    else host.redo();
   }else throw Error('Unsupported command');
   const after=host.view();
   require(after.revision===before.revision+1,'Invalid revision');
   const finish=performance.now();costs.native=finish-begin;
   const delta=rdChanges(before.plan,after.plan);
   const hashed=performance.now();costs.diff=hashed-finish;
   const proof=await stamp();costs.proof=performance.now()-hashed;commits++;
   require(kind!=='apply'||proof.orderHash,'Missing Apply proof');
   record(kind,before,handle?.q,input.ids,proof);
   const roll=++since>=64?await checkpoint(proof):null;
   send({proof,delta,plan:delta?null:after.plan,roll},roll?[roll.anchor.buffer]:[]);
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
 const renderer=combined.slice(start,end).replace('options.selected?.length!==1','!options.selected?.length||options.selected.length>32');
 const page=rdPage.toString().replace('/*RD_DRAW*/',()=>renderer);
 assert(page.includes('function rdDraw('));
 const script=source.slice(source.indexOf('<script>')+8,source.lastIndexOf('</script>'));
 const marker='\nnwMountPreview();\n';
 assert.equal(script.split(marker).length,2);
 // Only in the detached bundle. The accepted project and contiguous
 // encoding are paired after native verification, before the host returns.
 const commit='undoStack=history;redoStack=[];revision++;accepted=staged;compactHistoryBytes=total;jurisdiction=null;lastPreparationBase=null;preparationBudget=null;success=true;return accepted;';
 assert.equal(script.split(commit).length,2);
 // Building-only groups can reject invalid exclusive entrance routes before
 // spending the whole direct candidate budget. All successful proposals still
 // pass native relationship, geometry and independent Apply verification.
 const single="context.selected.size===1&&context.endpoints.size===0&&context.entities.get(context.intent.targetIds[0])?.kind==='building'";
 const hook='  view(){return accepted;},';
 assert.equal(script.split(single).length,2);assert.equal(script.split(hook).length,2);
 const staging='const after=new Map(entities.map(e=>{m.spend();return [e.id,e];})),replacements=new Map();';
 assert.equal(script.split(staging).length,2);
 const direct="if(strategy==='direct'&&reviewed===null)return {reassignments:[],entities,relations:base.world.relations};";
 // A direct rotation never reassigns connections. Keep the untouched
 // relations by identity and avoid creating an unused second entity map.
 const expanded=script.replace(staging,direct+staging).replace(single,"context.endpoints.size===0&&context.intent.targetIds.every(id=>{m.spend();return context.entities.get(id)?.kind==='building';})");
 const patched=expanded.replace(hook,hook+`
  rdAuditStorage(){
   const entries=[...undoStack,...redoStack.slice().reverse()];
   const actual=nwHistoryStorage(entries,nwCreateStructureMeter(),true).bytes;
   if(actual!==compactHistoryBytes||actual>HISTORY_BYTES)throw Error('Restored history accounting mismatch');
  },
  rdAdvanceAllocation(allocation){
   if(!accepted||pending||redoStack.length)throw Error('Invalid recovery state');
   const base=accepted.document,project=nwHostFreeze(retainAllocation(base.project,allocation,nwCreateStructureMeter()));
   const document=Object.freeze({...base,project});
   // Re-admit the full document with ordinary limits before changing anything.
   decodeForOpen(new TextEncoder().encode(JSON.stringify(document)));
   accepted=Object.freeze({...accepted,document});
   resetIndex();jurisdiction=null;lastPreparationBase=null;preparationBudget=null;
  },`).replace(commit,commit.replace('return accepted;', 'rdAcceptedBytes.set(accepted.document.project,bytes);return accepted;'));
 const code=patched.replace(marker,()=>['const rdAcceptedBytes=new WeakMap();',rdEqual,rdDiff,rdExpand,rdChanges,rdAssemble,rdRecovered,rdAuthority,page,
  'if(typeof document==="undefined")rdAuthority();else rdPage();'].join('\n'));
 return rdShell+'<script>'+code+'</script></body></html>';
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url)
 writeFileSync(process.argv[3],rdAuthorityBuild(readFileSync(process.argv[2],'utf8')));
