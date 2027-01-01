// Source-only static linker for the preview profile. Resolve modules before
// emitting any script. Bind complete declarations by lexical owner and name.
// The native graph's initialization order and live bindings remain intact.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {join,posix} from 'node:path';
import {references} from './bindings.mjs';

const walk=createRequire(import.meta.url)('internal/deps/acorn/acorn-walk/dist/walk');
const globals=new Set(('Array Blob Boolean Date DedicatedWorkerGlobalScope Error Float32Array Float64Array '+
  'Infinity Int32Array JSON Map Math MutationObserver NaN Number Object Path2D Reflect Set String Symbol '+
  'TextDecoder TextEncoder URL Uint32Array Uint8Array WeakMap atob document globalThis performance '+
  'structuredClone undefined').split(' '));
const declaration=n=>n.type==='ExportNamedDeclaration'?n.declaration:n;
const symbols=n=>n.id?[n.id.name]:(n.declarations??[]).map(x=>x.id.name);
const key=n=>symbols(n)[0]??('@'+(n.expression?.callee?.name??n.expression?.left?.property?.name));
const simple=n=>n.type==='FunctionDeclaration'||n.type==='VariableDeclaration'||n.type==='ClassDeclaration';
function unique(map,id,value){
  assert(!map.has(id),'Duplicate binding '+id);
  map.set(id,value);
}

// Only named local declarations inside a factory are eligible. Resolve the
// full ancestry, so two unrelated editors can both have a local "construct".
function scoped(node, wanted, source, take){
  const locals=[];
  walk.ancestor(node,{
    FunctionDeclaration:register,VariableDeclaration:register
  });
  function register(n,state,parents){
    if(n===node)return;
    const scope=parents.slice(0,-1).filter(x=>x.type==='FunctionDeclaration'||
      x.type==='VariableDeclarator'||(x.type==='Property'&&x.method));
    const id=[...scope.map(x=>x.id?.name??x.key?.name),key(n)].join('/');
    if(wanted.has(id))locals.push({n,id});
  }
  const parts=[];
  let start=node.start;
  for(const {n,id} of locals.sort((a,b)=>a.n.start-b.n.start)){
    assert(n.start>=start,'Overlapping lexical owners '+id);
    parts.push(source.slice(start,n.start),take(id));
    start=n.end;
  }
  return parts.join('')+source.slice(start,node.end);
}

// Keep only the declaration boundaries and bindings from the module inspection.
// The text and offsets come from the same read. No syntax trees survive here.
export function nativeUnit(text,tree){
  const statements=tree.body.map(declaration).map(n=>({
    type:n.type,start:n.start,end:n.end,key:key(n),names:simple(n)?symbols(n):[]
  }));
  return {text,statements};
}

export function linkProfile({root,source,order,nativeUnits,acorn,slots=null,landscape=false,camera=false,editor=false,rox=false}){
  const directory=join(root,'src/consolidation/elevation');
  const profile=JSON.parse(source(join(directory,'profile.json')));
  const parse=code=>acorn.parse(code,{sourceType:'module',ecmaVersion:'latest'});
  const entries=new Map(), modules=new Map(), selected=new Map(), native=new Map();
  const registry=new Map(),unitsByName=new Map(),scopedKeys=new Set();
  const read=name=>source(join(root,name));
  // Successive profiles may edit the very same factory. Reuse its syntax and
  // free names only for identical text. Each profile checks its own bindings.
  let last;
  function analyze(text){
    if(last?.text===text)return last;
    const tree=parse(text);
    last={text,tree,free:references(tree)};
    return last;
  }
  assert.equal(nativeUnits.size,order.length);
  for(const file of order){
    for(const {names} of nativeUnits.get(file).statements)
      for(const id of names)unique(native,id,file);
  }
  for(const entry of profile){
    assert(nativeUnits.has(entry.native),'Unknown native owner '+entry.native);
    unique(entries,entry.native,entry);
    const placements=new Set();
    function reserve(id){
      const symbol=id.split('/').at(-1);
      unique(selected,symbol,{entry,id});
      if(id.includes('/'))scopedKeys.add(symbol);
    }
    for(const id of entry.provide??[])reserve(id);
    for(const group of entry.declare??[]){
      assert(!placements.has(group.before),'Repeated declaration group');
      placements.add(group.before);
      for(const id of group.add)reserve(id);
    }
  }
  for(const entry of profile)for(const file of entry.modules){
    assert(/^[a-z0-9-]+\/[a-z0-9-]+\.js$/.test(file),'Invalid module '+file);
    const text=source(join(directory,file)), ast=parse(text);
    walk.simple(ast,{
      ImportExpression(){throw Error('Dynamic import in '+file);},
      MetaProperty(n){assert.notEqual(n.meta.name,'import','import.meta in '+file);}
    });
    const imports=new Map(),units=[];
    for(const statement of ast.body){
      if(statement.type==='ImportDeclaration'){
        const spec=statement.source.value;
        assert(statement.specifiers.length && !statement.attributes?.length,'Expected named imports');
        for(const s of statement.specifiers){
          assert(s.type==='ImportSpecifier' && s.local.name===s.imported.name,'Expected direct named binding');
          unique(imports,s.local.name,spec);
        }
        continue;
      }
      const n=declaration(statement);
      assert((statement.type==='ExportNamedDeclaration' && n && simple(n)) ||
        (n.type==='ExpressionStatement' && n.expression.type==='AssignmentExpression'),
        'Expected a named declaration or registered initializer in '+file);
      const id=key(n), slot=selected.get(id);
      assert(slot && entry===slot.entry,'Undeclared provider '+id+' in '+file);
      assert(!registry.has(id),'Duplicate provider '+id);
      registry.set(id,{text:text.slice(n.start,n.end),file,slot});
      if(!scopedKeys.has(id)){
        for(const name of symbols(n))unique(unitsByName,name,file);
      }
      units.push(id);
    }
    assert(units.length,'Empty module '+file);
    const needed=references(ast).filter(k=>!globals.has(k));
    assert.deepEqual([...imports.keys()].sort(),needed,'Missing or unused import in '+file);
    unique(modules,file,{imports,units});
  }
  for(const id of selected.keys())assert(registry.has(id),'Missing required provider '+id);
  const retired=new Set(profile.flatMap(e=>e.retire??[]));
  for(const [file,{imports,units}] of modules){
    for(const [symbol,from] of imports){
      const error='Unresolved import '+symbol+' from '+from+' in '+file;
      if(from==='mappo:native'){
        assert(native.has(symbol)&&!unitsByName.has(symbol)&&!retired.has(symbol),error);
      }else if(from==='mappo:context'){
        assert(units.every(key=>scopedKeys.has(key))&&!native.has(symbol),error);
      }else{
        assert(from.startsWith('.') && unitsByName.get(symbol)===posix.join(posix.dirname(file),from),error);
      }
    }
  }
  const available=new Map([...native.keys()].filter(id=>!retired.has(id)).map(id=>[id,'mappo:native']));
  for(const [id,file] of unitsByName)available.set(id,'src/consolidation/elevation/'+file);
  const extension=slots?.({directory:'src/consolidation/decorations',read,parse,analyze,available,
    globals:new Set([...globals,'OffscreenCanvas','setTimeout','clearTimeout','parseInt'])});
  const land=landscape?slots({directory:'src/consolidation/landscape',read,parse,analyze,
    available:new Map([...available,...extension.bindings]),
    globals:new Set([...globals,'OffscreenCanvas','setTimeout','clearTimeout','parseInt','Option','requestAnimationFrame','requestIdleCallback'])}):null;
  const cameraGlobals=new Set([...globals,'OffscreenCanvas','setTimeout','clearTimeout','parseInt','Option',
    'requestAnimationFrame','requestIdleCallback','Uint8ClampedArray','Worker','self',
    'cancelAnimationFrame','setInterval','clearInterval']);
  const motionBindings=camera?new Map([...available,...extension.bindings,...land.bindings]):null;
  const motion=camera?slots({directory:'src/consolidation/camera',read,parse,analyze,
    available:motionBindings,globals:cameraGlobals}):null;
  const interaction=editor?slots({directory:'src/consolidation/editor',read,parse,analyze,
    available:new Map([...motionBindings,...motion.bindings]),globals:new Set([...cameraGlobals,'Intl'])}):null;
  const trial=rox?slots({directory:'src/consolidation/rox',read,parse,analyze,
    available:new Map([...motionBindings,...motion.bindings,...interaction.bindings]),
    globals:new Set([...cameraGlobals,'Intl','WebAssembly','URLSearchParams','RangeError','TypeError'])}):null;
  // Pass the same lexical identity through each profile in dependency order.
  function followedBy(profile,next){
    return next?{resolve:(file,id,code)=>profile.resolve(file,id,code,next)}:profile;
  }
  const overlay=followedBy(land,followedBy(motion,followedBy(interaction,trial)));
  const used=new Set(),output=[];
  for(const file of order){
    const {text:input,statements}=nativeUnits.get(file),entry=entries.get(file);
    const emit=(n,text)=>{
      output.push(extension?extension.resolve(file,n.key,text,overlay):text);
      last=undefined;
    };
    if(!entry){
      for(const n of statements)if(n.type!=='ImportDeclaration')emit(n,input.slice(n.start,n.end));
      continue;
    }
    const provide=new Set(entry.provide),omit=new Set(entry.retire);
    const groups=new Map(entry.declare?.map(g=>[g.before,g.add]));
    const take=path=>{
      const id=path.split('/').at(-1),row=registry.get(id);
      assert(row && row.slot.id===path && row.slot.entry===entry && !used.has(id),'Invalid provider '+path);
      used.add(id);
      return row.text;
    };
    function extras(before){
      if(!groups.has(before))return;
      for(const name of groups.get(before))output.push(overlay?overlay.resolve(file,name,take(name)):take(name));
      groups.delete(before);
    }
    for(const n of statements){
      if(n.type==='ImportDeclaration')continue;
      const id=n.key;
      extras(id);
      if(omit.delete(id))continue;
      if(provide.has(id))emit(n,take(id));
      else if([...provide].some(k=>k.startsWith(id+'/'))){
        const original=analyze(input.slice(n.start,n.end));
        const linked=scoped(original.tree.body[0],provide,original.text,take);
        // Free variables introduced by a local variant can only refer to
        // linked source declarations or the original factory's dependencies.
        const allowed=new Set([...original.free,...native.keys(),...unitsByName.keys(),...globals]);
        for(const ref of analyze(linked).free)assert(allowed.has(ref),'Unresolved lexical binding '+ref+' in '+file);
        emit(n,linked);
      }else emit(n,input.slice(n.start,n.end));
    }
    extras(null);
    assert(!groups.size&&!omit.size,'Missing declaration position in '+file);
  }
  assert.equal(used.size,registry.size,'Unlinked source providers');
  const body=output.join('\n');
  const program=parse(body); // Also catches duplicate top-level declarations.
  const cameraReport=motion?.finish(),free=references(program);
  for(const id of [...retired,...cameraReport?.retired??[]])assert(!free.includes(id),'Retired binding still used '+id);
  return {body,rox:trial?.finish(),editor:interaction?.finish(),camera:cameraReport,landscape:land?.finish(),extension:extension?.finish(),report:{owners:entries.size,providers:used.size,scoped:[...scopedKeys],
    retired:[...retired],modules:Object.fromEntries([...modules].map(([k,v])=>[k,v.units]))}};
}
