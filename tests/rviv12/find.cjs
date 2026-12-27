'use strict';
const {api,world,convert,step,doc,drain,fs,v8,sha}=require('./common.cjs');
const e=api(process.argv[2],'A');
for(const seed of [17,73,7,32,91,18,24,303,19,4,22,99]){
 const p=world(e);Object.assign(p,{form:'flat',seed,width:960,height:760,water:{...p.water,mode:'rivers',density:'exact',count:3,seed},regionPlan:{...p.regionPlan,count:3,seed}});
 try{
 const recipe=e.nwRegionRecipe(p),base=step(e,convert(e,recipe),{},{}).city;
 const s=drain(e.nwRegionalSteps(base,recipe,{},{})).result;
 const bridges=doc(s).project.world.entities.filter(e=>e.kind==='bridgeSpan');
 const channels=[...s.channels.values()];
 const mouths=channels.filter(c=>channels.some(b=>b!==c&&b.path.some(t=>Math.hypot(t.x-c.path.at(-1).x,t.y-c.path.at(-1).y)<1e-6)));
 console.log(JSON.stringify({seed,bridges:bridges.length,junctions:mouths.length,rivers:channels.length}));
 for(const [name,n] of [['bridge',bridges.length],['mouth',mouths.length]])if(n&&!fs.existsSync('fixtures/'+name+'.bin')){
  const bin=v8.serialize(s);fs.writeFileSync('fixtures/'+name+'.bin',bin);console.log(JSON.stringify({name,recipe,sha:sha(bin)}));
 }
 if(['bridge','mouth'].every(k=>fs.existsSync('fixtures/'+k+'.bin')))break;
 }catch(err){console.log(JSON.stringify({seed,reason:err.message}))}
}
