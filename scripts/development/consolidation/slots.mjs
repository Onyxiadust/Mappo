// Bind a set of source modules to named declarations and initializers
// of the selected graph. Work on the original lexical owners, before flattening.
// The manifest controls positions. It cannot supply code or string replacements.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {posix} from 'node:path';
import {references} from './bindings.mjs';

const walk=createRequire(import.meta.url)('internal/deps/acorn/acorn-walk/dist/walk');
function register(map,key,value){
  assert(key && !map.has(key),'Duplicate source binding '+key);
  map.set(key,value);
}
function symbol(node,locations){
  // Destructured iteration bindings identify a loop even if its source changes.
  if(node.type==='ForOfStatement'){
    const pattern=node.left.declarations?.[0]?.id;
    const names=p=>p?.type==='ArrayPattern'?p.elements.flatMap(names):[p?.name];
    if(pattern)return '@each:'+names(pattern).join(',');
  }
  const e=node.expression;
  if(e?.type==='AssignmentExpression'&&e.left.object?.type==='Identifier'&&!e.left.computed&&e.left.property)
    return '@'+e.left.object.name+'.'+e.left.property.name;
  if(e?.type==='AssignmentExpression')return '@'+(e.left.name??e.left.property?.name);
  if(e?.type==='CallExpression'){
    const fn=e.callee;
    if(fn.name)return '@'+fn.name;
    // Only bubble listeners own the edit and wheel handlers. Capture guards
    // on the same target and event are independent bindings.
    const options=e.arguments[2];
    const bubble=!options||(options.type==='ObjectExpression'&&options.properties.every(
      p=>p.type==='Property'&&!p.computed&&p.key.name==='passive'));
    if(bubble&&[2,3].includes(e.arguments.length)&&fn.type==='MemberExpression'&&!fn.computed&&fn.object.name&&typeof e.arguments[0]?.value==='string'){
      const event='@'+fn.object.name+'.'+fn.property.name+':'+e.arguments[0].value;
      // Two listeners may share a target and event. An optional free binding
      // identifies the intended handler without depending on listener order.
      if(locations.has(event))return event;
      const matches=references(e.arguments[1]).map(k=>event+'#'+k).filter(k=>locations.has(k));
      assert(matches.length<=1,'Ambiguous listener '+event);
      return matches[0]??event;
    }
  }
  return node.id?.name??node.declarations?.[0]?.id?.name;
}
const local=id=>id.includes('/');
const leaf=id=>id.split('/').at(-1);

export function sourceSlots({directory,read,parse,analyze,globals,available}){
  const manifest=JSON.parse(read(directory+'/profile.json'));
  const owners=new Map(),modules=new Map(),locations=new Map(),providers=new Map();
  const entries=new Map(),taken=new Set(),siblings=new Map();
  const retired=new Map(),removed=new Set();
  for(const owner of manifest){
    for(const id of owner.retire??[]){
      assert(!local(id)&&available.has(id),'Unknown retirement '+id);
      register(retired,id,owner.native);
    }
    const before=new Map();
    const provided=new Set(owner.provide);
    register(owners,owner.native,{before,provided});
    for(const id of owner.provide)register(locations,leaf(id),{owner,id});
    for(const group of owner.declare){
      register(before,group.before,group.add);
      for(const id of group.add){
        assert.equal(id.split('/').slice(0,-1).join('/'),group.before.split('/').slice(0,-1).join('/'));
        register(locations,leaf(id),{owner,id});
      }
    }
  }
  for(const owner of manifest)for(const file of owner.modules){
    assert(/^(?:[a-z0-9-]+\/)?[a-z0-9-]+\.js$/.test(file),'Invalid source path '+file);
    const path=directory+'/'+file,code=read(path),ast=parse(code);
    walk.simple(ast,{
      ImportExpression(){throw Error('Dynamic import in '+path);},
      MetaProperty(n){assert.notEqual(n.meta.name,'import','import.meta in '+path);}
    });
    const imports=new Map(),units=[];
    for(const item of ast.body){
      if(item.type==='ImportDeclaration'){
        assert(item.specifiers.length&&!item.attributes?.length,'Expected named imports');
        for(const spec of item.specifiers){
          assert(spec.type==='ImportSpecifier'&&spec.local.name===spec.imported.name,'Direct named imports only');
          register(imports,spec.local.name,item.source.value);
        }
        continue;
      }
      const n=item.type==='ExportNamedDeclaration'?item.declaration:item;
      const key=n&&symbol(n,locations),slot=locations.get(key);
      assert(slot&&slot.owner===owner,'Unregistered declaration '+key+' in '+file);
      assert(n.type==='ExpressionStatement'||n.type==='ForOfStatement'||(n!==item&&['VariableDeclaration','FunctionDeclaration','ClassDeclaration'].includes(n.type)),
        'Expected an exported declaration or registered initializer in '+file);
      register(providers,slot.id,{owner,code:code.slice(n.start,n.end)});
      units.push(slot.id);
      if(!local(slot.id)){
        const names=n.id?[n.id.name]:(n.declarations??[]).map(d=>d.id.name);
        for(const name of names)register(siblings,name,path);
      }
    }
    assert(units.length,'Empty source '+path);
    const needed=references(ast).filter(k=>!globals.has(k));
    assert.deepEqual([...imports.keys()].sort(),needed,'Missing or unused import in '+path);
    register(modules,file,units);
    entries.set(path,{imports,units});
  }
  for(const id of retired.keys())assert(!siblings.has(id),'Conflicting retirement '+id);
  for(const {id} of locations.values())assert(providers.has(id),'Missing source provider '+id);
  for(const [file,{imports,units}] of entries)for(const [key,spec] of imports){
    const error='Unresolved binding '+key+' from '+spec+' in '+file;
    assert(!retired.has(key),error);
    if(spec==='mappo:context'){
      assert(units.every(local)&&!available.has(key)&&!siblings.has(key),error);
    }else{
      const target=siblings.get(key)??available.get(key);
      assert(target && (spec==='mappo:native'?target===spec:
        spec.startsWith('.')&&target===posix.join(posix.dirname(file),spec)),error);
    }
  }
  function take(owner,id){
    const provider=providers.get(id);
    assert(provider?.owner.native===owner&&!taken.has(id),'Ambiguous declaration '+id+' in '+owner);
    taken.add(id);
    return provider.code;
  }
  function resolve(owner,name,text,next=null){
    // Pass each top-level provider to the following profile separately,
    // preserving its identity and position, including added declarations.
    const dispatch=(id,code)=>next?next.resolve(owner,id,code):code;
    if(retired.has(name)){
      assert(retired.get(name)===owner&&!removed.has(name),'Ambiguous retirement '+name);
      removed.add(name);
      return '';
    }
    const row=owners.get(owner);
    if(!row||!name)return dispatch(name,text);
    const {before,provided}=row;
    const additions=id=>(before.get(id)??[]).map(k=>local(k)?take(owner,k):dispatch(k,take(owner,k)));
    const parts=additions(name);
    if(provided.has(name))parts.push(dispatch(name,take(owner,name)));
    else if([...provided,...before.keys()].some(id=>id.startsWith(name+'/'))){
      const {tree,free}=analyze(text),fn=tree.body[0],locals=[];
      assert(fn.type==='FunctionDeclaration','Expected lexical factory '+name);
      walk.ancestor(fn,{
        FunctionDeclaration:inspect,VariableDeclaration:inspect,ExpressionStatement:inspect,ForOfStatement:inspect
      });
      function inspect(n,_,parents){
        if(n===fn||parents.slice(1,-1).some(p=>/Function/.test(p.type)))return;
        const id=name+'/'+symbol(n,locations);
        if(before.has(id)||provided.has(id))locals.push({id,n});
      }
      let from=0;
      const out=[];
      for(const {n,id} of locals.sort((a,b)=>a.n.start-b.n.start)){
        assert(n.start>=from,'Overlapping lexical declarations '+id);
        out.push(text.slice(from,n.start),...additions(id));
        out.push(provided.has(id)?take(owner,id):text.slice(n.start,n.end));
        from=n.end;
      }
      const linked=out.join('\n')+text.slice(from);
      const outer=new Set(free);
      for(const k of analyze(linked).free)
        assert(outer.has(k)||available.has(k)||siblings.has(k)||globals.has(k),'Unknown local '+k+' in '+name);
      parts.push(dispatch(name,linked));
    }else parts.push(dispatch(name,text));
    return parts.join('\n');
  }
  function finish(){
    for(const id of providers.keys())assert(taken.has(id),'Unused source provider '+id);
    for(const id of retired.keys())assert(removed.has(id),'Missing retirement '+id);
    return {owners:owners.size,providers:providers.size,modules:Object.fromEntries(modules),
      ...(removed.size?{retired:[...removed]}:{}),
      scoped:[...taken].filter(local)};
  }
  return {resolve,finish,bindings:siblings};
}
