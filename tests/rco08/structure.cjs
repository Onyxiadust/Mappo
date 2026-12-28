// Independent structural comparison of two trusted editors. The history
// reader, compiler, profile resolver and build receipts are not loaded.
const assert=require('node:assert/strict');
const {join}=require('node:path');
const acorn=require('internal/deps/acorn/acorn/dist/acorn');
const walk=require('internal/deps/acorn/acorn-walk/dist/walk');
const verifyShell=require('../rw04/shell.cjs');
const {base,opened,script,parseJS,reference,sha,writeNew}=require('../rco01/common.cjs');
const [file,preview,expected,out]=process.argv.slice(2);
assert.equal(process.argv.length,6,'structure.cjs RRS-05.html preview.html expected-sha256 new.json');
const original=opened(file),direct=opened(preview);
assert.equal(original.sha256,reference);
assert.equal(direct.sha256,expected);
assert.notEqual(expected,reference);
const digest=value=>sha(JSON.stringify(value));
function ast(node){
  return sha(JSON.stringify(node,(k,v)=>['start','end','raw'].includes(k)?undefined:
    typeof v==='bigint'?v.toString()+'n':v));
}
function get(input){
  const {source,shell}=script(input.bytes.toString('utf8'));
  const program=parseJS(source);
  assert.equal(program.body.length,1);
  const run=program.body[0].expression;
  assert.equal(run.type,'CallExpression');
  assert.equal(run.arguments.length,0);
  const body=run.callee.body.body;
  assert.equal(body[0].directive,'use strict');
  return {source,shell,body};
}
const before=get(original),after=get(direct);
const shell=verifyShell(before.shell,after.shell);
assert(!after.source.includes('__rco02'));
assert.equal(after.body.length,3);
function unit(n){
  const statement=after.body[n+1];
  assert.equal(statement.kind,'const');
  assert.equal(statement.declarations.length,1);
  const {id,init}=statement.declarations[0];
  assert.equal(id.name,'__unit'+n);
  assert.equal(init.type,'CallExpression');
  assert.equal(init.callee.type,'FunctionExpression');
  const list=init.callee.body.body;
  assert.equal(list.at(-1).type,'ReturnStatement');
  return {list,params:init.callee.params,args:init.arguments};
}
const app=unit(0),entry=unit(1);
assert.deepEqual([app.params.length,app.args.length],[0,0]);
assert.equal(entry.list.length,2);
assert.equal(entry.params.length,1);
assert.deepEqual(entry.params[0].properties.map(p=>[p.key.name,p.value.name]),[['nwMountPreview','nwMountPreview']]);
assert.deepEqual(entry.args.map(a=>a.name),['__unit0']);
assert.equal(ast(entry.list[0]),ast(before.body.at(-1)));
assert.equal(entry.list[0].expression.callee.name,'nwMountPreview');
assert.equal(entry.list[1].argument.properties.length,0);
assert(app.list.at(-1).argument.properties.every(p=>p.shorthand));
assert.equal(app.list.at(-1).argument.properties.filter(p=>p.key.name==='nwMountPreview').length,1);
const earlier=before.body.slice(1,-1),current=app.list.slice(0,-1);
function name(n){
  if(n.type==='ForOfStatement'){
    const names=p=>p?.elements?p.elements.flatMap(names):[p?.name];
    return '@each:'+names(n.left.declarations?.[0]?.id).join(',');
  }
  const e=n.expression;
  if(e?.callee?.object?.name&&e.callee.property?.name==='addEventListener'){
    const [event,,options]=e.arguments;
    if(!options||options.properties?.every(p=>p.key.name==='passive')){
      const first=e.arguments[1].body?.body?.[0];
      const qualifier=first?.test?.name==='surveyCursor'?'#surveyCursor':
        first?.expression?.left?.name==='stillArt'?'#stillArt':'';
      return '@'+e.callee.object.name+'.addEventListener:'+event.value+qualifier;
    }
  }
  if(e?.callee?.name==='localRange'&&e.arguments[0].value!=='weathering')return '@localRange:'+e.arguments[0].value;
  if(e?.callee?.name)return '@'+e.callee.name;
  if(e?.left){
    if(e.left.object?.name)return '@'+e.left.object.name+'.'+e.left.property.name;
    return '@'+(e.left.name??e.left.property?.name);
  }
  return n.id?.name??n.declarations?.[0]?.id.name??n.type;
}
function find(list,key){
  const hits=list.filter(n=>name(n)===key);
  assert.equal(hits.length,1,key);
  return hits[0];
}
const body=(list,key)=>find(list,key).body.body;
function scope(list,owner){
  if(!owner)return list;
  const nodes=[];
  function visit(n){
    nodes.push(n);
    if(['BlockStatement','TryStatement','IfStatement','CatchClause'].includes(n.type)){
      if(Array.isArray(n.body))n.body.forEach(visit);
      else for(const k of ['body','block','handler','finalizer','consequent','alternate'])if(n[k])visit(n[k]);
    }
  }
  body(list,owner).forEach(visit);
  return nodes;
}

const root=join(base,'src/consolidation/editor');
const profile=opened(join(root,'profile.json'));
assert.equal(profile.sha256,'73f49fc3e34e9309b3e32629328cfa069eb55a016f9a7ff77470595f07bee8e7');
const owners=JSON.parse(profile.bytes),sources=[],records=[];
for(const owner of owners){
  const slots=[...owner.provide,...owner.declare.flatMap(d=>d.add)];
  const given=new Set();
  for(const path of owner.modules){
    const input=opened(join(root,path));
    sources.push(input);
    const text=input.bytes.toString('utf8');
    const module=acorn.parse(text,{ecmaVersion:'latest',sourceType:'module'});
    for(const declaration of module.body){
      if(declaration.type==='ImportDeclaration')continue;
      const n=declaration.declaration??declaration;
      const key=name(n);
      const id=slots.find(s=>s.split('/').at(-1)===key);
      assert(id&&!given.has(id),path+' '+key);
      given.add(id);
      const parent=id.includes('/')?id.split('/')[0]:null;
      const live=find(scope(current,parent),key);
      const sourceText=text.slice(n.start,n.end);
      assert.equal(sha(sourceText),sha(after.source.slice(live.start,live.end)),id+' emitted source');
      assert.equal(ast(n),ast(live),id+' emitted AST');
      const prior=scope(earlier,parent).filter(r=>name(r)===key);
      assert(prior.length<=1,id+' ambiguous reference');
      const was=prior.length?ast(prior[0]):null;
      records.push({id,path,owner:owner.native,source:input.sha256,at:live.start,ast:ast(live),reference:was});
    }
  }
  assert.deepEqual([...given].sort(),slots.sort());
  for(const group of owner.declare){
    const [parent,key]=group.before.includes('/')?group.before.split('/'):[null,group.before];
    const list=scope(current,parent);
    const target=find(list,key);
    const at=list.indexOf(target);
    assert.deepEqual(list.slice(at-group.add.length,at).map(name),group.add.map(id=>id.split('/').at(-1)),group.before);
  }
}
records.sort((a,b)=>a.at-b.at);
const promoted=records.filter(r=>r.reference===r.ast);
const other=records.filter(r=>r.reference!==r.ast);
const order=digest(records.map(r=>r.id));

assert.equal(new Set(records.map(r=>r.id)).size,72);
assert.equal(new Set(sources.map(r=>r.path)).size,47);
assert.equal(owners.length,13);
for(const key of ['nwPickWindow','nwPickNativeCandidates','nwSettlementEdgeHits','nwCreateAuthority',
  'nwAuthorityFromIndex','nwCameraUncached','nwRenderPresentation','nwDrawNative','nwDrawTradeSigns'])
  assert(find(current,key));
const watchIds=new Set(['nwLedgerMeasure','nwMountPreview/watchStorage','nwMountPreview/watchFailures','nwMountPreview/watchFeedback','nwMountPreview/watchPanel','nwMountPreview/royalWatch']);
assert.equal(digest(records.map(r=>r.id).filter(id=>!watchIds.has(id)&&id!=='nwMountPreview/presentDraft'&&id!=='nwMountPreview/keyboardMotion')),'fbc7604130f19898d92ebfb1912e5cef2bfe0833b61d134c5095e6a479520707');
assert.equal(order,'a785a4aa33939b9e12fce30e122fb0fbecc24073ca34119ab2750cdac61d5ddb');
assert.equal(digest(records.map(r=>r.id).filter(id=>id!=='nwMountPreview/keyboardMotion')),'5e713d52beae3b272384c45a62b620188c0d83069a6f69e8b1a49ad1da4081b7');
assert.equal(digest(records.map(r=>r.id).filter(id=>id!=='nwMountPreview/presentDraft'&&id!=='nwMountPreview/keyboardMotion')),'0f8be08b97a42b21fdaf5906dc424b1efab792983a59c6be971bc7906c9a69a3');
const checkpoint=require('../../docs/development/checkpoints/royal-consolidation-08-v1.json');
const candidate=require('../../scripts/development/current-preview.cjs').currentPreview().reference;
assert.equal(opened(join(base,"src/consolidation/camera/navigation/zoom.js")).sha256,candidate.cameraZoom);
assert.equal(direct.sha256,candidate.sha256);
assert.equal(direct.bytes.length,candidate.bytes);
// Preserve all previously reviewed integrations and pin the exact layer sources.
const edits={
  nwLedgerMeasure:candidate.lagLedger,
  nwContourField:candidate.contourField,
  nwDrawWorldContours:candidate.worldContours,
  nwDrawNative:candidate.riverRenderer,
  nwRenderPresentation:candidate.presentation,
  nwDrawStudioScene:candidate.studioRenderer,
  nwCreateWorkbench:candidate.parcelReview,
  nwCompactSelection:candidate.compactSelection,
  nwEditorCard:candidate.editorCard,
  NW_ADMIN_LAYERS:candidate.layerKinds,
  names:candidate.layerLabels,
  'nwMountPreview/yardUI':candidate.yardEditor,
  'nwMountPreview/renderMap':candidate.nativeOwners['src/consolidation/editor/render/map.js'],
  'nwMountPreview/watchStorage':candidate.lagStorage,
  'nwMountPreview/watchFailures':candidate.nativeOwners['src/consolidation/editor/diagnostics/failures.js'],
  'nwMountPreview/watchFeedback':candidate.nativeOwners['src/consolidation/editor/diagnostics/feedback.js'],
  'nwMountPreview/watchPanel':candidate.lagPanel,
  'nwMountPreview/royalWatch':candidate.lagRecorder,
  'nwMountPreview/keyboardMotion':candidate.keyboardMotion,
  'nwMountPreview/presentDraft':candidate.draftReplay,
  'nwMountPreview/@canvas.addEventListener:contextlost#stillArt':candidate.present,
  'nwMountPreview/presentEditor':candidate.present,
  'nwMountPreview/paintScene':candidate.scene,
  'nwMountPreview/inspectSelection':candidate.nativeOwners['src/consolidation/editor/cards/inspect.js'],
  'nwMountPreview/permissionReason':candidate.nativeOwners['src/consolidation/editor/selection/permissions.js'],
  'nwMountPreview/selectionCard':candidate.nativeOwners['src/consolidation/editor/cards/actions.js']
};
assert.deepEqual(other.map(r=>r.id),Object.keys(edits));
for(const r of other)assert.equal(r.source,edits[r.id],r.id+' maintained editor source');
const yard=find(scope(current,'nwMountPreview'),'yardUI');
const yardSource=after.source.slice(yard.start,yard.end);
assert.equal(yardSource.split('itemGroundDetail(selected,r)').length,2);
assert(!yardSource.includes('r.groundDetail??automaticGround(selected)'));
assert.equal(promoted.length,46);
const mount=scope(current,'nwMountPreview');
const replay=find(mount,'replay');
const mountFile='src/consolidation/elevation/editor/mount.js';
const mountSource=opened(join(base,mountFile));
assert.equal(mountSource.sha256,candidate.nativeOwners[mountFile]);
assert(mountSource.bytes.toString().includes(after.source.slice(replay.start,replay.end)));
// Compare each scoped provider to the emitted declaration as well as
// checking its enclosing function in the top-level inventory.
for(const [path,parent,keys,pin] of [
  ['camera/navigation/queue.js','nwMountPreview',['scrollPace','mapFrames'],candidate.cameraQueue],
  ['landscape/forest/admission.js','nwCreatePreviewHost',
   ['decodeForOpen','scatterDocument','scatterHistoryEntry'],candidate.forestAdmission],
  ['decorations/editor/placement.js','nwMountPreview',['mountDecorPlacement','decorations'],candidate.decorPlacement],
  ['landscape/editor/acceptance.js','nwCreateScatterDraft',['matchesAcceptance'],candidate.scatterAcceptance],
  ['landscape/editor/reopen.js','nwMountPreview',['show'],candidate.editorReopen]
]){
  const input=opened(join(base,'src/consolidation',path));
  assert.equal(input.sha256,pin,path+' source');
  const text=input.bytes.toString('utf8');
  const module=acorn.parse(text,{ecmaVersion:'latest',sourceType:'module'});
  const list=module.body.filter(n=>n.type!=='ImportDeclaration').map(n=>n.declaration??n);
  assert.deepEqual(list.map(name),keys,path+' declarations');
  for(const node of list){
    const live=find(scope(current,parent),name(node));
    assert.equal(ast(node),ast(live),path+' emitted AST');
    assert.equal(text.slice(node.start,node.end),after.source.slice(live.start,live.end),path+' emitted source');
  }
}
const releaseFile=opened(join(base,'src/consolidation/camera/navigation/release.js'));
assert.equal(releaseFile.sha256,candidate.cameraRelease);
const releaseText=releaseFile.bytes.toString('utf8');
const releaseBody=acorn.parse(releaseText,{ecmaVersion:'latest',sourceType:'module'}).body.filter(n=>n.type!=='ImportDeclaration');
assert.equal(releaseBody.length,1);
assert(releaseText.includes('preview.release='));
assert(mount.some(node=>ast(node)===ast(releaseBody[0])),'registered pointerup listener');
for(const event of ['pointerleave','contextlost']){
  const listeners=list=>list.filter(n=>name(n).startsWith('@canvas.addEventListener:'+event));
  const prior=listeners(scope(earlier,'nwMountPreview'));
  assert.equal(prior.length,2,event);
  const expected=prior.map(node=>{
    if(!name(node).endsWith('#stillArt'))return ast(node);
    const source=before.source.slice(node.start,node.end);
    assert.equal(source.split('lastInk=null;').length,2);
    return ast(parseJS(source.replace('lastInk=null;','lastInk=null;presentEditor.origin=null;presentEditor.spare=null;presentEditor.parked=null;presentDraft.image=null;')).body[0]);
  });
  assert.deepEqual(listeners(mount).map(ast),expected);
}
assert.deepEqual(records.filter(r=>!r.reference).map(r=>r.id),['nwContourField','nwDrawWorldContours','nwMountPreview/watchStorage','nwMountPreview/watchFailures','nwMountPreview/watchFeedback','nwMountPreview/watchPanel','nwMountPreview/royalWatch','nwMountPreview/keyboardMotion','nwMountPreview/presentDraft']);
writeNew(out,{passed:true,reference:original.sha256,candidate:direct.sha256,shell,
  profile:profile.sha256,owners:owners.length,modules:sources.length,providers:records.length,
  order,identical:promoted.length,integrations:other.map(r=>r.id),records});
console.log('PASS',records.length,'unique editor providers,',promoted.length,'identical to reference,',
  other.length,'reviewed changes');
