'use strict';
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../..'),app=process.argv[2],engine=process.argv[3];
const {launch,page,fixtures,sha}=require(root+'/tests/rviv09/common.cjs');
const pin=require(process.argv[4]==='A'?'../rviv12/reference.json':'./reference.json').sha256;
const check=()=>assert.equal(sha(fs.readFileSync(app)),pin);
const idle=async p=>{await p.waitForFunction(()=>sharp()&&el('map').dataset.rwReady==='true'&&el('map').dataset.rwOverview==='true',null,{timeout:60000});await p.evaluate(()=>frames())};
async function load(p,name,view){
 let text=fixtures(name).toString();
 if(view)text=JSON.stringify({...JSON.parse(text),workspace:{schemaVersion:2,view:{camera:view,fitOnLoad:false}}});
 await p.evaluate(text=>Mappo.world.importArchive({text,replace:true}),text);
 await idle(p);
 return JSON.parse(text);
}
async function main(fn,file=app){
 check();const br=await launch(engine);
 try{
  const p=await page(br,file,{width:1536,height:1080});
  console.log(JSON.stringify({engine,version:br.version(),pin,scale:1,offline:true}));
  await fn(p);p.check();check();
 }finally{await br.close()}
}
module.exports={root,app,engine,main,assert,idle,load,fixtures,sha};
