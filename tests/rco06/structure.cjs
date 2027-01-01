// Independent structural comparison of two trusted editors. The history
// reader, compiler, profile resolver and build receipts are not loaded.
const assert=require('node:assert/strict');
const {join}=require('node:path');
const acorn=require('internal/deps/acorn/acorn/dist/acorn');
const walk=require('internal/deps/acorn/acorn-walk/dist/walk');
const {base,opened,script,parseJS,reference,sha,writeNew}=require('../rco01/common.cjs');
const [file,preview,expected,out]=process.argv.slice(2);
assert.equal(process.argv.length,6,'structure.cjs RRS-05.html private.html expected-sha256 new.json');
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
  if(e?.callee?.object?.name==='canvas'&&e.callee.property.name==='addEventListener'){
    const [event,,options]=e.arguments;
    if(!options||options.properties?.every(p=>p.key.name==='passive'))
      return '@canvas.addEventListener:'+event.value;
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

const root=join(base,'src/consolidation/camera');
const profile=opened(join(root,'profile.json'));
assert.equal(profile.sha256,'8d87b7ecb2c55ca64afee7bf01d55c380cdf0811b63dba727693d3931405ee9d');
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

assert.equal(new Set(records.map(r=>r.id)).size,61);
assert.equal(new Set(sources.map(r=>r.path)).size,41);
for(const name of ['landscapePoses','drawSettledLandscape']){
  walk.simple(parseJS(after.source),{Identifier(n){assert.notEqual(n.name,name)}});
}
for(const name of ['nwCameraUncached','nwCameraPresentation','nwTravelPresentation','nwDrawCameraFrame','nwRenderPresentation'])
  assert(find(current,name));

assert.equal(order,'1d991aee7250f28df897e52f535f708bfba1a9a12432f2f66fc0aa56424f955c');
assert.deepEqual(other.map(r=>r.id),[
  'nwCliffStamp','nwDrawNative','nwCameraPresentation','nwDrawCameraFrame','nwRenderPresentation',
  'nwDrawTradeSigns','nwDrawStudioScene','nwCreateWorkbench','nwMountPreview/renderMap',
  'nwMountPreview/drawBuildingLabels','nwMountPreview/paintScene'
]);
assert.equal(promoted.length,50);
assert(records.every(row=>row.reference));
writeNew(out,{passed:true,reference:original.sha256,candidate:direct.sha256,shell:before.shell,
  profile:profile.sha256,owners:owners.length,modules:sources.length,providers:records.length,
  order,identical:promoted.length,integrations:other.map(r=>r.id),records});
console.log('PASS',records.length,'unique camera providers,',promoted.length,'identical to reference,',
  other.length,'integration points, no temporary landscape bindings');
