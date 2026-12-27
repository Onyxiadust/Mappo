'use strict';
const {pin,read}=require('./maps.cjs'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url');
const [file,side,engine,...selected]=process.argv.slice(2),input=pin(file,side);
(async()=>{
 const br=await require('playwright')[engine].launch(engine==='chromium'?{executablePath:process.env.CHROMIUM}:{});
 try{
 const errors=[];
 for(const map of selected.length?selected:['Small','Trails','Aurelis','Crownreach']){
  const p=await br.newPage({offline:true,viewport:map==='Small'?{width:1440,height:900}:{width:1280,height:800}});
  p.setDefaultTimeout(60000);p.on('pageerror',e=>errors.push(e.message));p.on('crash',()=>errors.push('crash'));
  await p.goto(pathToFileURL(file).href);
  const ui=id=>p.locator('#nw-'+id);
  const ready=async()=>{await p.waitForFunction(()=>window.Mappo&&!document.querySelector('#nw-startup')&&document.querySelector('#nw-map').dataset.rwPrimed==='true'&&document.querySelector('#nw-map').dataset.rwMotion!=='true');
   await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  };
  await ready();
  const log=row=>console.log(JSON.stringify({pin:input.sha256,side,engine,map,...row}));
  const snapshot=async(action)=>{
   await ready();
   const row=await p.evaluate(async()=>{
    const c=document.querySelector('#nw-map'),d=JSON.parse(Mappo.world.exportArchive());
    delete d.savedAt;
    const hash=async bytes=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),n=>n.toString(16).padStart(2,'0')).join('');
    return {project:await hash(new TextEncoder().encode(JSON.stringify(d))),id:d.documentId,world:d.project.world.id,
     pixels:await hash(c.getContext('2d').getImageData(0,0,c.width,c.height).data),
     history:Mappo.edit.history(),rev:+document.querySelector('#nw-revision').textContent};
   });log({action,...row});return row;
  };
  async function choose(target){
   await ui('open').setInputFiles({name:target+'.mappo.json',mimeType:'application/json',buffer:read(target)});
   await p.waitForFunction(()=>!document.querySelector('#nw-open').hasAttribute('aria-busy'));
   if(await ui('grove-layout').isVisible())await ui('grove-previous').click();
  }
  const bytes=read(map),doc=JSON.parse(bytes);
  if(map==='Small'){
   await p.evaluate(text=>Mappo.world.importArchive({text,replace:true}),bytes.toString());await ready();
   await ui('add').click();await ui('add-decorations').click();await ui('decor-search').fill('bench');await ui('decor-bench').click();
   await ui('decor-shortcuts').waitFor();
   await ui('map').click({position:{x:240,y:230}});await p.keyboard.press('Escape');
   const before=await snapshot('dirty');assert(before.history.undo>0);
   await choose('Trails');
   await ui('replace-cancel').click();assert.deepEqual(await snapshot('canceled'),before);
   await ui('undo').click();const undone=await snapshot('undo');assert.equal(undone.history.undo,0);
   await ui('redo').click();const redo=await snapshot('redo');assert.equal(redo.project,before.project);
   assert.equal(redo.id,before.id);
  }else{
   await choose(map);
   if(await ui('replace-discard').isVisible())await ui('replace-discard').click();
   const first=await snapshot('picker');
   assert.equal(first.id,doc.documentId);assert.equal(first.world,doc.project.world.id);
   await ui('zoom-in').click();const zoom=await snapshot('zoom');assert.notEqual(zoom.pixels,first.pixels);
   await p.evaluate(text=>Mappo.world.importArchive({text,replace:true}),bytes.toString());
   const reopened=await snapshot('reopen');
   assert.equal(first.id,reopened.id);assert.equal(first.project,reopened.project);
   assert.equal(first.pixels,reopened.pixels);assert.equal(reopened.rev,first.rev+1);
  }
  assert.deepEqual(errors,[]);log({pass:true});await p.close();
 }
 }finally{await br.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
