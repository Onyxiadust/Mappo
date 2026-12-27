'use strict';
const {api,world,plateaus,convert,step,doc,drain,fs,v8,sha}=require('./common.cjs');
const [file,...names]=process.argv.slice(2),e=api(file,'A');
for(const name of names){
 try{
 const p=world(e);
 if(name==='dense')Object.assign(p,{width:960,height:760,form:'flat',water:{...p.water,mode:'lakes',density:'exact',lakes:1},regionPlan:{...p.regionPlan,count:2}});
 if(name==='hill')Object.assign(p,{...plateaus,form:'hills',width:840,height:680,wildBase:27,regionPlan:{...world(e).regionPlan,count:2}});
 const recipe=e.nwRegionRecipe(p);
 const {city}=step(e,convert(e,recipe),{},{}),q=drain(e.nwRegionalSteps(city,recipe,{},{})),source=q.result;
 const bytes=v8.serialize(source);fs.writeFileSync('fixtures/'+name+'.bin',bytes);
 const w=doc(source).project.world;
 console.log(JSON.stringify({name,ms:q.ms,sha:sha(bytes),size:bytes.length,towns:source.ownership.towns.size,counts:source.summary.buildings?.counts,bands:city.bands.length,roads:w.entities.filter(e=>e.kind==='road').length,recipe}));
 }catch(err){console.error(name,err.stack);process.exitCode=1}
}
