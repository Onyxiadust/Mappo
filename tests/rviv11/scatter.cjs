'use strict';
const {api,load,doc,assert,sha}=require('./common.cjs');
const a=api(process.argv[2],'A'),b=api(process.argv[3],'B');
function evaluate(e,d,limit){
 const m=e.nwCreateStructureMeter(limit),cells=new Map();
 try{
  const result=e.nwEvaluateScatter(d.scatter,d.project,m,d.palette,cells);
  return {result,cells,work:m.snapshot().spent};
 }catch(err){return {error:err.message,work:m.snapshot().spent}}
}
for(const name of ['hill','world','dense','legacy','erase','cutout','stroke']){
 const d=doc(load(['world','dense'].includes(name)?name:'hill')),s=d.scatter.sources.at(-1);
 const op=s.operations[0];
 if(name==='legacy')s.algorithm='grid-jitter-1';
 if(name==='erase')s.operations.push({...op,key:'erase-test',mode:'erase'});
 if(name==='stroke')op.shape={kind:'stroke',radius:15,points:[{x:-20,y:30},{x:50,y:80}]};
 if(name==='cutout'){
  const ring=(r,n)=>Array.from({length:n},(_,i)=>({x:r*Math.cos(i*2*Math.PI/n),y:r*Math.sin(i*2*Math.PI/n)}));
  op.shape={kind:'polygon',polygons:[{outer:ring(100,64),holes:[ring(50,8).reverse()]}]};
 }
 const reference=evaluate(a,d),next=evaluate(b,d);
 assert(!reference.error,reference.error);assert.deepEqual(next,reference);
 const failure=evaluate(a,d,reference.work-1);
 assert.match(failure.error,/work exhausted/);
 assert.deepEqual(evaluate(b,d,reference.work-1),failure);
 const exact=evaluate(b,d,reference.work);assert.deepEqual(exact,evaluate(a,d,reference.work));assert.equal(exact.result.work.remaining,0);assert.deepEqual(exact.result.instances,next.result.instances);
 console.log(JSON.stringify({name,work:next.work,hash:sha(JSON.stringify(next.result)),trees:next.result.instances.length,failure}));
}
// Test the actual helper against the exact routine at tangencies and near the envelope.
let probes=0;
globalThis.boundary=(paint,fn,m,exact)=>{
 const ring=paint.polygons[0].outer;
 for(const a of ring)for(const delta of [0,1e-8,-1e-8,-.5,.5,5,-5])for(const r of [.5,5]){
  const p={x:a.x+delta,y:a.y},t=m.snapshot().spent;
  const answer=fn(p,r),work=m.snapshot().spent-t;
  const check={spent:0,spend(n=1){this.spent+=n}};
  assert.equal(answer,exact(paint,p,r,true,check));assert.equal(check.spent,work);probes++;
 }
};
const c=api(process.argv[3],'B',prefix=>prefix.replace('  function allowed(p,r,id=null){','  if(edges)globalThis.boundary(paint,fitsPaint,m,nwScatterShapeCircle);function allowed(p,r,id=null){'));
const d=doc(load('hill'));d.scatter.sources=d.scatter.sources.slice(-1);
const shape=d.scatter.sources[0].operations[0].shape;
const corners=[[0,0],[1,0],[1,1],[0,1]],outer=[];
for(const [i,[x,y]] of corners.entries()){
 const [u,v]=corners[(i+1)%4];
 for(let j=0;j<8;j++)outer.push({x:99500+80*x+(u-x)*j*10,y:-99500+80*y+(v-y)*j*10});
}
shape.polygons=[{outer,holes:[]}];
const result=evaluate(c,d);
assert(!result.error,result.error);assert.equal(probes,448);
console.log('PASS',probes,'boundary comparisons');
