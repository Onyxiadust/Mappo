// Run alone with node --test. Exercise the detached message handler against
// the maintained native host without launching the retired pilot bundle.
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {nwCreateEditorHost} from '../../src/native/engine/preview-host.js';
import {nwCanonicalWorldBytes} from '../../src/native/engine/world-archive.js';
import {nwCreateStructureMeter} from '../../src/native/engine/world-structure.js';
import {rdAuthority,rdAssemble} from './royal-dispatch-authority.mjs';

const now=()=> '2026-12-24T00:00:00.000Z';
let id=0;
const seed=nwCreateEditorHost({now,entropy:()=>String(++id).padStart(32,'0')});
const {document}=seed.generate({preset:'small',seed:42,name:'History'});
const bytes=new TextEncoder().encode(JSON.stringify(document));
const targetId=document.project.world.entities.find(e=>e.kind==='building').id;
const q={operation:'move',direct:true,targetId,targetIds:[targetId],dx:0,dy:1};

function worker(){
 const host=nwCreateEditorHost({now});
 const accepted=new WeakMap();
 let job=0,reply;
 // Mirror the pilot's private capture of the accepted bytes after native Apply.
 // The regular host does not expose its internal archive buffer.
 const adapter={...host,applyMove(review,ids){
  const state=host.applyMove(review,ids),{project}=state.document;
  accepted.set(project,nwCanonicalWorldBytes(project,nwCreateStructureMeter()));
  return state;
 }};
 Object.assign(globalThis,{self:{},nwCreateEditorHost:()=>adapter,rdAcceptedBytes:accepted,
  postMessage:message=>{reply=structuredClone(message);}});
 rdAuthority();
 return async(kind,input={},revision=host.view()?.revision)=>{
  const tag={version:1,session:1,generation:1,job:++job,intent:1,revision};
  reply=null;
  await self.onmessage({data:structuredClone({tag,kind,input})});
  assert.equal(reply?.tag.job,job);
  return reply;
 };
}

test('serialized worker uses only fixed host methods',()=>{
 const source=rdAuthority.toString();
 assert.match(source,/^function rdAuthority\(/);
 assert.doesNotMatch(source,/\bhost\s*\[/);
});

test('live history, recovery replay and rejected commands',async t=>{
 t.after(()=>{for(const key of ['self','nwCreateEditorHost','rdAcceptedBytes','postMessage'])delete globalThis[key];});
 const send=worker();
 const ok=async(...args)=>{
  const reply=await send(...args);
  assert.equal(reply.error,undefined);
  return reply.result;
 };
 const {proof:initial,plan:start}=await ok('open',{bytes,events:[]});
 const {token,effects}=await ok('review',{q});
 const ids=effects.map(e=>e.id);
 let plan=start;
 const edit=async(...args)=>{
  const result=await ok(...args);
  plan=result.delta?rdAssemble(plan,result.delta):result.plan;
  return result.proof;
 };
 const applied=await edit('apply',{token,ids});
 const moved=plan;
 const undone=await edit('undo');
 assert.deepEqual(plan,start);
 const redone=await edit('redo');
 assert.deepEqual(plan,moved);
 assert.deepEqual([initial,applied,undone,redone].map(p=>[p.revision,p.history.undo,p.history.redo]),
  [[1,0,0],[2,1,0],[3,0,1],[4,1,0]]);
 assert.equal(undone.hash,initial.hash);
 assert.notEqual(redone.hash,undone.hash);
 assert.equal((await send('unknown')).error,'Unsupported command');
 assert.equal((await send('undo',{},initial.revision)).error,'Stale session');
 const events=[
  {command:{kind:'apply',base:initial.revision,q,ids},proof:applied},
  {command:{kind:'undo',base:applied.revision},proof:undone},
  {command:{kind:'redo',base:undone.revision},proof:redone}
 ];
 const replay=records=>worker()('open',{bytes,initial,events:records});
 const restored=await replay(events);
 assert.equal(restored.error,undefined);
 assert.deepEqual(restored.result.proof,redone);
 assert.deepEqual(restored.result.plan,plan);
 const invalid=async(command,proof=undone)=>(await replay([events[0],{command,proof}])).error;
 const undo=events[1].command;
 assert.equal(await invalid({...undo,kind:'save'}),'Unknown recovery record');
 assert.equal(await invalid({...undo,base:initial.revision}),'Nonconsecutive recovery record');
 assert.equal(await invalid(undo,{...undone,hash:'wrong'}),'Recovery history or project mismatch');
});
