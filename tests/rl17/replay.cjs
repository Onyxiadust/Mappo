'use strict';
// Local maintainer tool. Treat a tester report only as data. Use a trusted,
// pinned HTML build, an isolated browser context and a read-only preview.
const assert=require('node:assert/strict'),fs=require('node:fs'),pw=require('playwright');
const {pathToFileURL}=require('node:url'),{sha}=require('../rco01/common.cjs');
const pin=require('./reference.json');
async function replay(browser,file,data){
 const html=fs.readFileSync(file);
 assert.equal(sha(html),pin.sha256,'Use the tested editor for this batch');
 assert.equal(data.build,pin.milestone);
 assert.equal(data.format,'MappoStudio.RoyalWatch.1');
 if(data.alpha?.scriptSha256)assert.equal(data.alpha.scriptSha256,sha(Buffer.from(html.toString().split('<script>')[1].split('</script>')[0])));
 const history=data.failedActions;
 assert(history?.entries?.length&&data.archive,'Include failed actions and attach the map at failure');
 const last=history.entries.at(-1);
 assert.equal(last.revision,history.archiveRevision,'Attached map is from a different revision');
 assert.equal(last.worldId,data.archive.project.world.id);
 assert(last.previewReplay&&last.method==='preview'&&last.request,'This action is evidence only');
 const p=await browser.newPage({offline:true,viewport:{width:1366,height:768}});
 try{
  await p.goto(pathToFileURL(file).href);
  await p.waitForFunction(()=>window.Mappo&&!document.querySelector('#nw-startup'));
  const result=await p.evaluate(({text,request,indexed})=>{
   Mappo.world.importArchive({text,replace:true});
   const state=()=>JSON.stringify([JSON.parse(Mappo.world.exportArchive()).project,Mappo.edit.history()]);
   const before=state();
   try{
    const preview=Mappo.edit.preview(request,indexed?Mappo.edit.vertexReference():undefined);
    Mappo.edit.cancel(preview.reviewId);
    return {rejected:false};
   }catch(e){
    return {rejected:true,code:e.diagnostic?.code,message:e.message,unchanged:before===state()};
   }
  },{text:JSON.stringify(data.archive),request:last.request,indexed:last.indexed});
  assert(result.rejected,'Preview succeeded in isolation. No edit was applied.');
  assert(result.unchanged,'Unexpected change to project or history');
  assert.equal(result.code,last.code,'Failure code changed');
  assert.equal(result.message,last.message,'Failure message changed');
  console.log('PASS isolated preview reproduced exact code and message, project and Undo intact',result.code);
 }finally{await p.close()}
}
module.exports=replay;
if(require.main===module)(async()=>{
 const [file,report,engine='firefox']=process.argv.slice(2);
 assert(fs.statSync(report).size<40*1024*1024,'Oversized diagnostic file');
 const data=JSON.parse(fs.readFileSync(report));
 const b=await pw[engine].launch(engine==='chromium'&&process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{});
 try{await replay(b,file,data)}finally{await b.close()}
})().catch(error=>{console.error(error.message.slice(0,300));process.exitCode=1;});
