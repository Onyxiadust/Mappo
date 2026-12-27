// Compare raw settled canvas pixels on the identical imported world.
'use strict';
const pw=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url'),{createHash}=require('node:crypto');
const [reference,candidate,engine]=process.argv.slice(2);
const sha=b=>createHash('sha256').update(b).digest('hex');
const doc=require('../rrs/fixtures/Westmarch-RV5-06.mappo.json');
const b=doc.project.world.entities.find(e=>e.kind==='building'&&!e.payload.label);
const a=b.geometry.transform,points=b.geometry.polygons[0].outer;
const dx=points.reduce((s,p)=>s+p.x,0)/points.length,dy=points.reduce((s,p)=>s+p.y,0)/points.length;
doc.workspace={schemaVersion:2,view:{camera:{x:a.x+Math.cos(a.rotation)*dx-Math.sin(a.rotation)*dy,y:a.y+Math.cos(a.rotation)*dy+Math.sin(a.rotation)*dx,zoom:14},fitOnLoad:false}};
async function exercise(file,pin){
 assert.equal(sha(fs.readFileSync(file)),pin);
 const br=await pw[engine].launch(engine==='chromium'?{executablePath:process.env.CHROMIUM}:{});
 try{
  const p=await br.newPage({offline:true,viewport:{width:1280,height:800}});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('crash',()=>errors.push('crash'));
  p.setDefaultTimeout(100000);
  await p.goto(pathToFileURL(file).href);
  await p.waitForFunction(()=>window.Mappo&&!document.querySelector('#nw-startup')&&document.querySelector('#nw-map').dataset.rwPrimed==='true');
  await p.evaluate(text=>{Mappo.world.importArchive({text,replace:true})},JSON.stringify(doc));
  const settle=async()=>{
   await p.waitForFunction(()=>{const d=document.querySelector('#nw-map').dataset;return d.rwOverview==='true'&&d.rwPrimed==='true'&&d.rwMotion==='false'});
   await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  };
  await settle();
  const box=await p.locator('#nw-map').boundingBox();
  await p.mouse.click(box.x+box.width/2,box.y+box.height/2);
  const field=p.getByPlaceholder('Add a map label');
  await field.waitFor();assert.equal(await p.locator('#nw-selected-id').textContent(),b.id);
  const results=[];
  for(const [label,action] of [[''],['Birch 1'],['','undo'],['Birch 1','redo'],['','undo'],['Market 2']]){
   if(action)await p.locator('#nw-'+action).click();
   else if(label){await field.fill(label);await p.keyboard.press('Tab')}
   await settle();
   const result=await p.evaluate(async id=>{
    const c=document.querySelector('#nw-map'),arr=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
    const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',arr))).map(v=>v.toString(16).padStart(2,'0')).join('');
    return {hash,label:Mappo.world.getEntity(id).payload.label||'',history:Mappo.edit.history()};
   },b.id);
   assert.equal(result.label,label);if(label==='Market 2')assert.equal(result.history.redo,0);results.push(result);
   console.log(JSON.stringify({engine,pin,...result}));
  }
  assert.deepEqual(errors,[]);return results;
 }finally{await br.close()}
}
(async()=>{
 const a=await exercise(reference,require('../rviv15e/reference.json').sha256);
 const b=await exercise(candidate,require('./reference.json').sha256);
 assert.deepEqual(b,a);console.log('PASS',engine,'Westmarch old/new RGBA, label and history');
})()
