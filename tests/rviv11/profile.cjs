const {api,load,request,drain}=require('./common.cjs'),inspector=require('node:inspector/promises');
(async()=>{
const e=api(process.argv[2],process.argv[3]),s=new inspector.Session();s.connect();await s.post('Profiler.enable');await s.post('Profiler.setSamplingInterval',{interval:400});
for(const name of ['dense','hill']){
const req=request(load(name),1,42);drain(e.nwLocalStudioSteps(req));
const g=e.nwLocalStudioSteps(req);while(g.next().value[0]!==50){}
await s.post('Profiler.start');g.next();const {profile:{nodes,samples}}=await s.post('Profiler.stop');
const seen={},self={},parent={},names={};
for(const n of nodes){names[n.id]=n.callFrame.functionName||'@'+n.callFrame.lineNumber;for(const k of n.children||[])parent[k]=n.id;}
for(let i of samples){self[names[i]]=(self[names[i]]||0)+1;const visited=new Set();while(i){visited.add(names[i]);i=parent[i]}for(const k of visited)seen[k]=(seen[k]||0)+1;}
const top=x=>Object.entries(x).sort((a,b)=>b[1]-a[1]).slice(0,45);console.log(JSON.stringify({name,total:samples.length,inclusive:top(seen),self:top(self)}))}
s.disconnect()})().catch(e=>{console.error(e);process.exitCode=1})
