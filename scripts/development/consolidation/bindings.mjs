// Find the free identifiers of a source module before classic-script linking.
// Imports are checked separately. Property names and binding patterns are not
// reads. Keep the scope objects until the entire tree has been visited so that
// a reference before its declaration is still local.
import {createRequire} from 'node:module';
const walk = createRequire(import.meta.url)('internal/deps/acorn/acorn-walk/dist/walk');

export function references(tree) {
  const reads = [];
  const child = (outer,fn=false) => ({outer,fn,locals:new Set()});
  function bind(pattern, scope, visit, target=scope) {
    if (!pattern) return;
    switch(pattern.type) {
      case 'Identifier': target.locals.add(pattern.name); break;
      case 'AssignmentPattern': bind(pattern.left,scope,visit,target); visit(pattern.right,scope); break;
      case 'RestElement': bind(pattern.argument,scope,visit,target); break;
      case 'ArrayPattern': for(const e of pattern.elements) bind(e,scope,visit,target); break;
      case 'ObjectPattern':
        for (const item of pattern.properties) {
          if(item.computed) visit(item.key,scope);
          bind(item.value ?? item.argument,scope,visit,target);
        }
        break;
      default: throw Error('Unsupported binding ' + pattern.type);
    }
  }
  function block(node,scope,visit) {
    walk.base[node.type](node,child(scope),visit);
  }
  walk.recursive(tree,child(null,true),{
    ImportDeclaration(){},
    Identifier(n,s){reads.push([n.name,s]);},
    VariablePattern(n,s){reads.push([n.name,s]);},
    VariableDeclaration(n,s,c){
      let target=s;
      if(n.kind==='var') while(!target.fn) target=target.outer;
      for(const d of n.declarations){
        bind(d.id,s,c,target);
        if(d.init)c(d.init,s);
      }
    },
    Function(n,s,c){
      if(n.type==='FunctionDeclaration')bind(n.id,s,c);
      const inside=child(s,true);
      if(n.id)bind(n.id,inside,c);
      if(n.type!=='ArrowFunctionExpression')inside.locals.add('arguments');
      for(const arg of n.params)bind(arg,inside,c);
      c(n.body,inside);
    },
    Class(n,s,c){
      if(n.type==='ClassDeclaration')bind(n.id,s,c);
      const inside=child(s);
      bind(n.id,inside,c);
      if(n.superClass)c(n.superClass,inside);
      c(n.body,inside);
    },
    CatchClause(n,s,c){const inside=child(s);bind(n.param,inside,c);c(n.body,inside);},
    BlockStatement:block, ForStatement:block, ForInStatement:block, ForOfStatement:block
  });
  const free = new Set();
  for(const [name,scope] of reads){
    let owner=scope;
    while(owner && !owner.locals.has(name))owner=owner.outer;
    if(!owner)free.add(name);
  }
  return [...free].sort();
}
