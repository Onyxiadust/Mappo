'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),pw=require('playwright');
const {pathToFileURL}=require('node:url'),{sha}=require('../rco01/common.cjs');
const [file,engine='firefox']=process.argv.slice(2);
(async()=>{
 const b=await pw[engine].launch(engine==='chromium'&&process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{});
 try{
  console.log(engine,b.version(),sha(fs.readFileSync(file)));
  const p=await b.newPage({offline:true,viewport:{width:1366,height:768}});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));p.on('crash',()=>errors.push('crash'));
  p.setDefaultTimeout(10000);
  await p.goto(pathToFileURL(file).href);
  await p.waitForFunction(()=>window.Mappo&&!document.querySelector('#nw-startup'));
  const state=()=>p.evaluate(()=>JSON.stringify([JSON.parse(Mappo.world.exportArchive()).project,Mappo.edit.history()]));
  const initial=await state(),card=p.locator('#nw-editor-card');
  const review=card.getByRole('button',{name:'Review deletion',exact:true});
  for(const [name,x,y] of [['Building',505,242],['Terrain',660,498],['Lake',721,120],['Access path',530,238],['Junction',548,198],['Road',551,448]]){
   await p.mouse.click(x,y);
   await card.waitFor();
   assert.equal(await p.locator('#nw-card-title').innerText(),name);
   assert.equal(await review.count(),1);
   assert.equal(await card.locator('.q-extra,.rextra,.q-back').count(),0);
   assert.doesNotMatch(await card.innerText(),/\b(More|Less)\b|Detailed settings|Edit entrance|Physical height|Focus road|Redraw outline|Save as stamp/);
   const layout=await review.evaluate(btn=>{
    const r=btn.getBoundingClientRect(),c=btn.closest('#nw-editor-card').getBoundingClientRect();
    return {first:btn===btn.parentElement.firstElementChild,inside:r.top>=c.top&&r.bottom<=c.bottom&&r.left>=c.left&&r.right<=c.right,
     footer:btn.parentElement.className};
   });
   assert.deepEqual(layout,{first:true,inside:true,footer:name==='Road'?'rfoot':'q-foot'},name+' footer '+JSON.stringify(layout));
   if(name==='Road'||name==='Lake'){
    await review.click();
    await p.locator('#nw-cancel').waitFor();
    assert(await p.locator('#nw-apply').isEnabled(),name+' review');
    assert.equal(await state(),initial);
    await p.click('#nw-cancel');
   }
   await p.keyboard.press('Escape');
   assert.equal(await state(),initial);
   console.log('PASS',name,'direct review in footer, intact map and history');
  }
  assert.deepEqual(errors,[]);
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
