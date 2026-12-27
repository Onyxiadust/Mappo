const {input,read,sha,make,get,assert,workspace}=require('./common.cjs');
const [a,b,round='AB',n='5',...maps]=process.argv.slice(2);
const env={};
for(const side of round){
 const f=side==='A'?a:b;
 env[side]={api:get(f,side),pin:input(f,side).sha256};
}
for(const map of maps.length?maps:['Small','Aurelis','Crownreach']){
 const raw=read(map);
 for(const side of round){
  const e=env[side];e.h=make(e.api);e.h.open(raw);e.v=e.h.view();
  e.expected=e.h.save(workspace);e.hash=sha(e.expected);
  e.project=sha(JSON.stringify(JSON.parse(Buffer.from(e.expected)).project));
 }
 assert.deepEqual(env.A.expected,env.B.expected);
 for(let i=0;i<+n;i++)for(const side of i%2?[...round].reverse():round){
  const {h,v,expected,hash,api,pin,project}=env[side];
  const t=performance.now(),out=h.save(workspace),save=performance.now()-t;
  assert.equal(h.view(),v);assert.deepEqual(out,expected);assert.notEqual(out.buffer,expected.buffer);
  const other=make(api);
  const u=performance.now();other.open(out);const reopen=performance.now()-u;
  assert.equal(other.view().revision,1);assert.equal(other.history().bytes,0);
  assert.equal(other.view().document.documentId,v.document.documentId);
  assert.deepEqual(other.view().document.workspace,workspace);
  assert.equal(h.history().bytes,0);
  if(i===0)assert.deepEqual(other.save(),expected);
  console.log(JSON.stringify({map,pin,side,round,i,save,reopen,bytes:out.length,hash,project,rev:v.revision}));
 }
}
