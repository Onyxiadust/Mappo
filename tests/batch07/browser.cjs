// node --expose-internals tests/batch07/browser.cjs HTML SHA256 firefox|chromium
'use strict';
const assert=require('node:assert/strict');
const {opened}=require('../rco01/common.cjs');
const {pathToFileURL}=require('node:url');
const [file,pin,engine]=process.argv.slice(2),input=opened(file);
assert.equal(input.sha256,pin);
assert(['firefox','chromium'].includes(engine));
(async()=>{
 const config=engine==='chromium'&&process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{};
 const browser=await require('playwright')[engine].launch(config),errors=[];
 try{
  const p=await browser.newPage({offline:true,viewport:{width:1440,height:900}});
  p.on('pageerror',err=>errors.push(err.message));
  p.on('console',m=>{if(m.text().startsWith('PASS '))console.log(m.text())});
  await p.goto(pathToFileURL(input.path).href+'?layout=full-controls');
  await p.waitForFunction(()=>window.Mappo&&document.querySelector('#nw-map').dataset.rwPrimed==='true');
  console.log(engine,browser.version(),pin);
  const examples=require('../../src/native/preview-gallery-examples.js').NW_GALLERY_EXAMPLES;
  await p.evaluate(pack=>{
   const {world:w,edit:e}=Mappo;
   w.generate({name:'Spire',preset:'small',seed:42,replace:true});
   const r=e.previewArtworkUpdate({text:JSON.stringify(pack),action:'install',choices:[{sourceEntryKey:'tower',decision:'use-incoming'}],
    cleanupResourceKeys:[],expectedRevision:w.getSnapshot().revision});
   e.apply(r.reviewId,[]);w.importArchive({text:w.exportArchive(),replace:true});
  },examples['artwork-2']);
  const ui=id=>p.locator('#nw-pack-'+id),history=()=>p.evaluate(()=>Mappo.edit.history());
  const launcher=p.locator('#nw-palette-open');
  if(!await launcher.isVisible())await p.locator('#nw-inspector-toggle').click();
  await launcher.click();
  await p.locator('#nw-artwork-open').click();
  for(const i of [0,1]){
   const before=await history();assert.equal(before.undo,i?32:0);
   await ui('open-import').click();
   await ui('file').setInputFiles({name:'artwork.json',buffer:Buffer.from(JSON.stringify(examples['artwork-1'])),mimeType:'application/json'});
   await p.waitForFunction(()=>!document.querySelector('#nw-pack-review').disabled);
   const text=await ui('info').textContent(),cost=Number(text.match(/estimated history (\d+) bytes/)[1]);
   if(!i)assert.equal(cost,2761);
   await ui('review').click();
   const details=await ui('info').innerText();
   const [,total,delta,evictions]=details.match(/History after Apply (\d+) bytes \(change ([+-]?\d+) bytes, (\d+) older steps evicted/);
   assert.equal(Number(evictions),i);
   assert.deepEqual(await history(),before);
   await ui('apply').click();
   const after=await history();
   assert.equal(after.bytes,Number(total));assert.equal(after.bytes-before.bytes,Number(delta));
   if(!i)assert.equal(after.bytes,cost);
   assert.equal(after.undo,i?32:1);
   console.log('PASS',JSON.stringify({cost,total:after.bytes,delta:Number(delta),evictions:i}));
   const entries=await p.evaluate(()=>{
    const {edit:e,world:w}=Mappo,get=()=>JSON.parse(w.exportArchive()).artwork.entries.length;
    const a=get();e.undo();const b=get();e.redo();return [a,b,get()];
   });
   assert.deepEqual(entries,[2+i,1+i,2+i]);assert.deepEqual(await history(),after);
   if(!i){
    await p.evaluate(()=>{
     const {edit:e,world:w}=Mappo,targetId=w.getEntities('building')[0].id;
     for(let k=0;k<31;k++){
      const r=e.preview({operation:'building-label',targetId,label:'Spire '+k});
      e.apply(r.reviewId,r.effects.map(x=>x.id));
     }
    });
    if(!await ui('open-import').isVisible()){
     if(!await p.locator('#nw-artwork-open').isVisible())await launcher.click();
     await p.locator('#nw-artwork-open').click();
    }
   }
  }
  assert.deepEqual(errors,[]);
  console.log('PASS',engine);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
