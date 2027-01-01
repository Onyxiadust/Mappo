'use strict';
const fs=require('node:fs'),{launch,page,fixtures,sha,assert}=require('../rviv09/common.cjs');
const [app,engine,side]=process.argv.slice(2);
const pin=require(side==='A'?'../rviv13b/reference.json':'./reference.json').sha256;
const print=x=>console.log(JSON.stringify(x));
const maps=['High Pass','Trails','Small','Aurelis'];
async function load(p,name){
 const raw=fixtures(name);
 if(raw)await p.evaluate(text=>Mappo.world.importArchive({text,replace:true}),raw.toString());
 await p.waitForFunction(()=>sharp()&&el('map').dataset.rwReady==='true'&&el('map').dataset.rwOverview==='true');
 await p.evaluate(()=>frames());
}
async function main(fn,file=app){
 assert.equal(sha(fs.readFileSync(app)),pin);
 const b=await launch(engine);
 try{
  const p=await page(b,file,{width:1440,height:900});
  print({engine,side,pin,version:b.version()});
  await fn(p);p.check();
 }finally{await b.close()}
 assert.equal(sha(fs.readFileSync(app)),pin);
}
module.exports={app,side,pin,engine,main,assert,print,load,maps,fixtures,sha};
