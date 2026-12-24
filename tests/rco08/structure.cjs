// Independent structural comparison of two trusted editors. The history
// reader, compiler, profile resolver and build receipts are not loaded.
const assert=require('node:assert/strict');
const {join}=require('node:path');
const acorn=require('internal/deps/acorn/acorn/dist/acorn');
const walk=require('internal/deps/acorn/acorn-walk/dist/walk');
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
  return {source,shell:sha(shell),body};
}
const before=get(original),after=get(direct);
assert.equal(before.shell,after.shell);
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
assert.equal(profile.sha256,'f5b93734db6c15b0d7af95464ca5534f6c2e9595c2ebc9f4c9685a292b4aa91e');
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

assert.equal(new Set(records.map(r=>r.id)).size,60);
assert.equal(new Set(sources.map(r=>r.path)).size,35);
assert.equal(owners.length,10);
for(const key of ['nwPickWindow','nwPickNativeCandidates','nwSettlementEdgeHits','nwCreateAuthority',
  'nwAuthorityFromIndex','nwCameraUncached','nwRenderPresentation','nwDrawNative','nwDrawTradeSigns'])
  assert(find(current,key));
assert.equal(order,'ff9273f3df19d74f6c52eedce7caadc86e94ed0ae90272e9d295734a5f657cc8');
const checkpoint=require('../../docs/development/checkpoints/royal-consolidation-08-v1.json');
assert.equal(direct.sha256,checkpoint.preview.sha256);
const approved=['nwDrawNative','nwMountPreview/yardUI','nwMountPreview/@canvas.addEventListener:contextlost#stillArt','nwMountPreview/presentEditor'];
assert.deepEqual(other.map(r=>r.id),approved);
for(const r of other.filter(r=>r.id!==approved[1])){
  assert.equal(r.source,checkpoint.repair['src/consolidation/editor/'+r.path]);
}
const yard=scope(earlier,'nwMountPreview').find(r=>name(r)==='yardUI');
const yardSource=before.source.slice(yard.start,yard.end);
const legacy='r.groundDetail??automaticGround(selected)';
assert.equal(yardSource.split(legacy).length,2);
// Only the ground-detail rule already shared with the painter may differ.
const adjusted=parseJS(yardSource.replace(legacy,'itemGroundDetail(selected,r)'));
assert.equal(other[1].ast,ast(adjusted.body[0]));
assert.equal(promoted.length,56);
const mount=scope(current,'nwMountPreview');
for(const event of ['pointerleave','contextlost']){
  const listeners=list=>list.filter(n=>name(n).startsWith('@canvas.addEventListener:'+event));
  const prior=listeners(scope(earlier,'nwMountPreview'));
  assert.equal(prior.length,2,event);
  const expected=prior.map(node=>{
    if(!name(node).endsWith('#stillArt'))return ast(node);
    const source=before.source.slice(node.start,node.end);
    assert.equal(source.split('lastInk=null;').length,2);
    return ast(parseJS(source.replace('lastInk=null;','lastInk=null;presentEditor.spare=null;')).body[0]);
  });
  assert.deepEqual(listeners(mount).map(ast),expected);
}
assert(records.every(row=>row.reference));
writeNew(out,{passed:true,reference:original.sha256,candidate:direct.sha256,shell:before.shell,
  profile:profile.sha256,owners:owners.length,modules:sources.length,providers:records.length,
  order,identical:promoted.length,integrations:other.map(r=>r.id),records});
console.log('PASS',records.length,'unique editor providers,',promoted.length,'identical to reference,',
  other.length,'reviewed changes');
