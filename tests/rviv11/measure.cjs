'use strict';
const {api,load,request,drain,assert,sha,fs}=require('./common.cjs');
const [A,B,order,name]=process.argv.slice(2),e={};
const reference=JSON.parse(fs.readFileSync('raw/traceA','utf8').trim().split('\n').find(row=>row.includes('"name":"'+name+'"')&&row.includes('"stage":87'))).hash;
assert(reference);
for(const side of order)e[side]=api(side==='A'?A:B,side);
for(let n=0;n<=10;n++)for(const side of order){
 const req=request(load(name),1,42);
 const {ms,stages,result}=drain(e[side].nwLocalStudioSteps(req));
 const hash=sha(result.city.bytes);assert.equal(hash,reference);
 console.log(JSON.stringify({name,order,n,side,ms,fit:stages.find(x=>x.index===50).ms,stages,homes:result.homes,hash,rss:process.memoryUsage().rss}));
}
