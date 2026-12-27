'use strict';
const {api,world,convert,step,doc,drain,fs,v8,sha}=require('./common.cjs'),{req}=require('./cases.cjs');
const e=api(process.argv[2],'A');
for(const seed of [24,17]){
 const p=world(e);Object.assign(p,{form:'flat',seed,width:960,height:760,water:{...p.water,mode:'rivers',density:'exact',count:3,seed},regionPlan:{...p.regionPlan,count:3,seed,density:{0:5}}});
 const recipe=e.nwRegionRecipe(p),base=step(e,convert(e,recipe),{},{}).city;
 const s=drain(e.nwRegionalSteps(base,recipe,{},{})).result;
 const bridges=c=>doc(c).project.world.entities.filter(e=>e.kind==='bridgeSpan');
 const name=seed===24?'spanning':'tributary',bin=v8.serialize(s);
 fs.writeFileSync('fixtures/'+name+'.bin',bin);
 console.log(JSON.stringify({name,recipe,sha:sha(bin),bridges:bridges(s),counts:s.summary.buildings.counts}));
 for(let i=0;i<s.channels.size;i++){
  try{const result=drain(e.nwLocalStudioSteps(req('river',name,98,i))).result.city;
   console.log(JSON.stringify({i,decks:bridges(result)}));}
  catch(err){console.log(JSON.stringify({i,error:err.message,where:err.stack.split('\n').slice(1,6)}))}
 }
}
