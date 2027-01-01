'use strict';
const {api,drain,doc,assert,sha}=require('./common.cjs'),{req,scale}=require('./cases.cjs');
let active,stats;
globalThis.count=k=>{stats[k]=(stats[k]??0)+1};
globalThis.replay=(paint,p,r,old,exact)=>{
 const m={spent:0,spend(n=1){this.spent+=n}};
 assert.equal(exact(paint,p,r,true,m),old.fits);
 assert.equal(m.spent,old.work);
 count('hits');
};
const e=api(process.argv[2],'B',s=>{
 const edit=s.replace('    m.spend(old.work);\n    return old.fits;', '    globalThis.replay(paint,p,r,old,nwScatterShapeCircle);m.spend(old.work);return old.fits;')
 .replace('   const fits=fitsPaint(p,r);','   globalThis.count("fresh");const fits=fitsPaint(p,r);')
 .replace('   if(!survey||slot<0)return fitsPaint(p,r);','   if(!survey||slot<0){globalThis.count("uncached");return fitsPaint(p,r);}')
 .replace('   let covered=false;for(const o of s.operations)', '   if(!edges)globalThis.count("ordinary");let covered=false;for(const o of s.operations)');
 assert(edit.includes('globalThis.replay('));return edit+';globalThis.scope=nwGroveSurvey;';
});
for(const args of [['lake-outline','hill'],['river','world'],['town-outline','world',.9],['forest','hill'],['forest-outline','world'],['forest','dense',73,0]]){
 stats={};const r=req(...args),g=e.nwLocalStudioSteps(r);
 let a;
 do{a=g.next();assert.equal(globalThis.scope.active,null)}while(!a.done);
 assert(stats.hits>0);
 console.log(JSON.stringify({args,stats,hash:sha(a.value.city.bytes)}));
}
const r=req('forest','hill'),d=doc(r.source);
const evaluate=(m,scatter=d.scatter)=>e.nwEvaluateScatter(scatter,d.project,m,d.palette);
const fresh=()=>e.nwCreateStructureMeter();
const expected=evaluate(fresh());
stats={};globalThis.scope.active=new Map();
try{
 assert.deepEqual(evaluate(fresh()),expected);
 const m=e.nwCreateStructureMeter(expected.work.spent);
 assert.deepEqual(evaluate(m).instances,expected.instances);
 for(const cut of [1,12000,60000,261354]){
  const limit=expected.work.spent-cut;
  const failure=()=>{
   const meter=e.nwCreateStructureMeter(limit);
   assert.throws(()=>evaluate(meter),/work exhausted/);return meter.snapshot();
  };
  const cached=failure(),prior=globalThis.scope.active;
  globalThis.scope.active=null;assert.deepEqual(failure(),cached);globalThis.scope.active=prior;
 }
 for(const mode of ['seed','radius','shape','revert']){
  const scatter=structuredClone(d.scatter),s=scatter.sources.at(-1);
  if(mode==='seed')s.seed++;
  if(mode==='radius')s.variants[0].scale.min*=.9;
  if(mode==='shape')s.operations[0].shape.polygons=scale(s.operations[0].shape.polygons,.95);
  const saved=globalThis.scope.active,y=evaluate(fresh(),scatter);
  globalThis.scope.active=null;assert.deepEqual(y,evaluate(fresh(),scatter));globalThis.scope.active=saved;
 }
}finally{globalThis.scope.active=null}
const steps=e.nwLocalStudioSteps(r);steps.next();steps.next();assert.equal(globalThis.scope.active,null);
const other=e.nwLocalStudioSteps(req('forest','world'));other.next();other.next();assert.equal(globalThis.scope.active,null);
steps.return();drain(other);assert.equal(globalThis.scope.active,null);
console.log(JSON.stringify({budgets:4,invalidation:4,interleaved:true,stats}));
