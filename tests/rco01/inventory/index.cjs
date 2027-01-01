const {sha,parseJS,script,requireCheck:check}=require('../common.cjs');
function index(text){
 const {source,start,shell}=script(text),tree=parseJS(source);
 const root=tree.body[0]?.expression?.callee?.body;
 check(tree.body.length===1&&root?.type==='BlockStatement','HISTORICAL_WRAPPER');
 const lines=[0];for(let i=text.indexOf('\n');i>=0;i=text.indexOf('\n',i+1))lines.push(i+1);
 const line=i=>{let l=0,r=lines.length;while(l<r){let m=(l+r)>>1;if(lines[m]<=start+i)l=m+1;else r=m}return l};
 const rows=new Map(),cut=n=>source.slice(n.start,n.end);
 const keyOf=n=>n?.type==='Identifier'?n.name:n?.type==='Literal'?String(n.value):null;
 function label(n,parent){
  if(n.id?.name)return n.id.name;
  if(parent?.type==='VariableDeclarator')return keyOf(parent.id);
  if(parent?.type==='AssignmentExpression')return cut(parent.left).slice(0,90);
  if(parent?.type==='Property'||parent?.type==='MethodDefinition')return keyOf(parent.key);
  return null;
 }
 function describe(node,key,role,depth=0,fn=node){
  const begin=node.start,end=node.end;
  const calls=new Set(),writes=new Set(),holes=[];
  let unique=key;
  for(let i=2;rows.has(unique);i++)unique=key+'#'+i;
  const row={kind:role,line:line(begin),end:line(end-1)};
  if(role==='function')row.position=[fn.start,fn.end];
  rows.set(unique,row);
  if(fn?.params)row.args=fn.params.map(cut);
  function walk(n,parent){
   if(!n?.type)return;
   if(n!==node&&n!==fn&&/^(FunctionDeclaration|FunctionExpression|ArrowFunctionExpression)$/.test(n.type)){
    const name=label(n,parent);
    if(name){
     holes.push(n);
     describe(n,unique+'/'+name,'function',depth+1);
     return;
    }
   }
   if(n.type==='CallExpression'&&['Identifier','MemberExpression'].includes(n.callee.type)){
    const c=cut(n.callee);
    if(c.length<=85&&!c.includes('\n'))calls.add(c);
   }
   if(n.type==='AssignmentExpression'||n.type==='UpdateExpression'){
    const target=cut(n.left||n.argument);
    if(target.length<=90)writes.add(target);
   }
   for(const prop in n){
    const child=n[prop];
    if(Array.isArray(child)){for(const sub of child)if(sub?.type)walk(sub,n)}
    else if(child?.type)walk(child,n);
   }
  }
  walk(node,null);
  let cursor=begin,local='';
  // Separate nested named bodies. Keep anonymous callbacks in their lexical owner.
  for(const h of holes.sort((a,b)=>a.start-b.start)){
   local+=source.slice(cursor,h.start)+'/*nested*/';cursor=h.end;
  }
  local+=source.slice(cursor,end);
  row.hash=sha(local);row.calls=[...calls];row.assignments=[...writes];
 }
 for(const n of root.body){
  if(n.type==='FunctionDeclaration')describe(n,n.id.name,'function');
  else if(n.type==='VariableDeclaration'){
   for(const d of n.declarations){
    const isFn=d.init&&/^(FunctionExpression|ArrowFunctionExpression)$/.test(d.init.type);
    describe(d,keyOf(d.id)||cut(d.id),isFn?'function':'binding',0,isFn?d.init:null);
   }
  } else {
   const e=n.expression;
   const tag=e?.left||e?.callee||n.id;
   describe(n,'@'+(tag?cut(tag).slice(0,96):n.type),'initialization');
  }
 }
 rows.set('@html',{kind:'shell',line:1,end:lines.length,hash:sha(shell)});
 // Track ordering separately to catch reordering of otherwise unchanged declarations.
 rows.set('@order',{kind:'initialization order',line:1,end:lines.length,hash:sha(JSON.stringify([...rows.keys()]))});
 return rows;
}

module.exports=index;
