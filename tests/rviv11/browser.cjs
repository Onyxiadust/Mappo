'use strict';
const {input,request,load,assert,fs}=require('./common.cjs');
const {page,launch}=require('../rviv09/common.cjs');
const [A,B,engine]=process.argv.slice(2);
const encode=x=>JSON.stringify(x,(_,v)=>v instanceof Uint8Array?{$bytes:Buffer.from(v).toString('base64')}:v instanceof Map?{$map:[...v]}:v instanceof Set?{$set:[...v]}:v);
async function run(payload){
 const req=JSON.parse(payload,(_,v)=>v?.$bytes?Uint8Array.from(atob(v.$bytes),c=>c.charCodeAt(0)):v?.$map?new Map(v.$map):v?.$set?new Set(v.$set):v);
 const center=req.source.summary.regionPlan.centers[0];
 const view={w:innerWidth,h:innerHeight,mode:'relief',camera:{x:center.x,y:center.y,zoom:3},density:70};
 const hash=async data=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',data)),n=>n.toString(16).padStart(2,'0')).join('');
 const blob=URL.createObjectURL(new Blob([document.querySelector('script').textContent],{type:'text/javascript'}));
 const worker=new Worker(blob,{name:'Mappo Generation Studio'});
 try{
  const stages=[];
  const {image,result}=await new Promise((resolve,reject)=>{
   const timer=setTimeout(()=>reject(Error('worker deadline')),45000);
   worker.onerror=e=>reject(Error(e.message));
   worker.onmessage=({data})=>{
    if(data.ready)return worker.postMessage({id:1,request:{...req,view}});
    if(data.error)return reject(Error(data.error));
    if(data.stage)return stages.push(data.stage[0]);
    clearTimeout(timer);resolve(data);
   };
  });
  if(!image)throw Error('Studio preview not returned');
  const c=document.createElement('canvas');c.width=view.w;c.height=view.h;
  const ctx=c.getContext('2d');ctx.drawImage(image,0,0);image.close();
  const pixels=ctx.getImageData(0,0,c.width,c.height).data;
  if(new Set(new Uint32Array(pixels.buffer).filter((_,i)=>!(i%251))).size<32)throw Error('blank preview');
  return {stages,pixels:await hash(pixels),archive:await hash(result.city.bytes),homes:result.homes,streets:result.streets,trees:result.city.wilderness.instances.length};
 }finally{worker.terminate();URL.revokeObjectURL(blob)}
}
(async()=>{
 const br=await launch(engine);
 try{
 const expected={};
 for(const [side,file] of [['A',A],['B',B]]){
  input(file,side);const p=await page(br,file,{width:1280,height:800});
  for(const [name,width,height] of [['hill',1280,800],['dense',1440,900],['world',3440,1440]]){
   await p.setViewportSize({width,height});
   const output=await p.evaluate(run,encode(request(load(name),1,42)));
   assert.deepEqual(output.stages,[15,35,50,87,96]);assert(output.homes&&output.streets);
   console.log(JSON.stringify({engine,version:br.version(),side,name,width,height,...output}));
   if(side==='A')expected[name]=output;else assert.deepEqual(output,expected[name]);
   p.check();
  }
  await p.close();
 }
 }finally{await br.close()}
})().catch(err=>{console.error(err.stack);process.exitCode=1});
