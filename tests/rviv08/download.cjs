const {input,read,sha,assert,fixed}=require('./common.cjs');
const fs=require('node:fs'),{pathToFileURL}=require('node:url');
const [file,engine]=process.argv.slice(2),pin=input(file,'B').sha256;
(async()=>{
 const br=await require('playwright')[engine].launch(engine==='chromium'?{executablePath:process.env.CHROMIUM}:{});
 try{
  const errors=[];
  async function create(){
   const page=await br.newPage({offline:true,viewport:{width:1280,height:800},deviceScaleFactor:1});
   page.on('pageerror',e=>errors.push(e.message));page.on('crash',()=>errors.push('crash'));
   page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
   page.setDefaultTimeout(120000);
   await page.goto(pathToFileURL(file).href);
   await page.waitForFunction(()=>window.Mappo&&!document.querySelector('#nw-startup'));
   return page;
  }
  for(const map of ['Small','Aurelis','Crownreach']){
   const p=await create(),raw=read(map);
   await p.evaluate(text=>{Mappo.world.importArchive({text,replace:true})},raw.toString());
   await p.waitForFunction(()=>document.querySelector('#nw-map').dataset.rwPrimed==='true');
   const before=await p.evaluate(()=>Mappo.edit.history());
   const download=p.waitForEvent('download');
   await p.locator('#nw-save').click();
   const d=await download;
   assert.equal(d.suggestedFilename(),'new-world.mappo.json');
   const bytes=fs.readFileSync(await d.path()),doc=JSON.parse(bytes);
   const normalize=text=>text.replace('"savedAt":'+JSON.stringify(JSON.parse(text).savedAt),'"savedAt":'+JSON.stringify(fixed));
   const expected=sha(normalize(bytes.toString()));
   const result=await p.evaluate(async workspace=>{
    let failure=false;
    try{Mappo.world.exportArchive({schemaVersion:99})}catch{failure=true}
    const text=Mappo.world.exportArchive(workspace);
    return {text,failure,history:Mappo.edit.history(),rev:+document.querySelector('#nw-revision').textContent};
   },doc.workspace);
   assert(result.failure);assert.deepEqual(result.history,before);assert.equal(result.rev,2);
   assert.equal(sha(normalize(result.text)),expected);
   assert.equal(doc.documentId,JSON.parse(raw).documentId);assert.equal(doc.workspace.schemaVersion,2);
   assert.deepEqual(Buffer.from(bytes.toString()),bytes);
   await p.close();
   const q=await create();
   await q.locator('#nw-open').setInputFiles({name:d.suggestedFilename(),mimeType:'application/json',buffer:bytes});
   await q.waitForFunction(()=>+document.querySelector('#nw-revision').textContent===2&&document.querySelector('#nw-map').dataset.rwPrimed==='true');
   const after=await q.evaluate(()=>({text:Mappo.world.exportArchive(),history:Mappo.edit.history()}));
   assert.equal(after.history.bytes,0);assert.equal(after.history.undo,0);assert.equal(after.history.redo,0);
   assert.equal(sha(normalize(after.text)),expected);
   await q.close();assert.deepEqual(errors,[]);
   console.log(JSON.stringify({pin,engine,map,version:br.version(),workspace:doc.workspace,withoutView:sha(JSON.stringify({...doc,savedAt:fixed,workspace:null})),hash:expected,size:bytes.length,pass:true}));
  }
 }finally{await br.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
