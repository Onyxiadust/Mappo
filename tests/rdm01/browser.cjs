'use strict';
const pw=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict');
const {join}=require('node:path'),{pathToFileURL}=require('node:url'),{createHash}=require('node:crypto');
const [engine,filename]=process.argv.slice(2);
const hash=b=>createHash('sha256').update(b).digest('hex');
assert.equal(hash(fs.readFileSync(filename)),require('./reference.json').sha256);
const src=fs.readFileSync(join(__dirname,'../../src/consolidation/elevation/examples/high-pass.js'),'utf8');
const base=JSON.parse(Buffer.from(src.split("'")[1],'base64'));
const pos={x:138,y:102};
base.workspace.view.camera={...pos,zoom:14};
const common={...pos,turn:0,scale:1,independent:true,points:[]};
const bench={...common,kind:'bench',size:2.15,variant:0};
const tree={...pos,points:[],scale:1,turn:0,kind:'oak',size:1.6,variant:38};
const fence={...common,kind:'rail',size:8,closed:false,points:[{x:-4,y:0},{x:4,y:0}]};
base.canvas.landscapeEdited=true;
(async()=>{
 const b=await pw[engine].launch(engine==='chromium'&&process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{});
 try{
  const p=await b.newPage({offline:true});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('crash',()=>errors.push('crash'));
  p.setDefaultTimeout(20000);
  const ready=async()=>{
   await p.waitForFunction(()=>window.Mappo&&!document.querySelector('#nw-startup')&&document.querySelector('#nw-map').dataset.rwPrimed==='true'&&document.querySelector('#nw-map').dataset.rwMotion==='false');
   await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  };
  await p.goto(pathToFileURL(filename).href);await ready();
  const card=p.locator('#nw-yard-card'),canvas=p.locator('#nw-map');
  const read=()=>p.evaluate(()=>JSON.parse(Mappo.world.exportArchive()).canvas.decorations.filter(d=>d.independent||d.kind==='oak'&&d.variant===38&&d.y>=100&&d.y<=103&&d.x>=134&&d.x<=139));
  const check=async(row,clean)=>{
   const rows=await read();
   assert.deepEqual(rows,[row]);
   assert.equal(await p.locator('#nw-undo').isDisabled(),clean);
  };
  const {mouse:m,keyboard:k}=p;
  for(const [row,width,height] of [[bench,1366,768],[tree,1920,1080],[fence,2560,800]]){
   await p.setViewportSize({width,height});
   base.canvas.decorations=[row];
   await p.evaluate(text=>{Mappo.world.importArchive({text,replace:true})},JSON.stringify(base));
   await ready();
   const box=await canvas.boundingBox(),x=Math.round(box.x+box.width/2),y=Math.round(box.y+box.height/2);
   await m.click(x,y);await card.waitFor({state:'visible'});
   await check(row,true);
   assert.match(await card.innerText(),/Hold Q and drag to move/);
   const left=(await card.boundingBox()).x;
   await m.move(x,y);await m.down();await m.move(x-42,y+14,{steps:3});await m.up();await ready();
   await check(row,true);
   assert(Math.abs((await card.boundingBox()).x-left+42)<2,'plain drag should pan');
   // A key pressed after mouse-down must not turn the pan into an edit.
   await m.down();await k.down('q');await m.move(x,y,{steps:3});await m.up();await k.up('q');await ready();
   await check(row,true);
   assert(Math.abs((await card.boundingBox()).x-left)<2);
   for(const cancel of ['key','escape','blur']){
    await m.move(x,y);await k.down('q');await m.down();await m.move(x-42,y+14,{steps:3});await ready();
    assert(await card.isHidden(),'expected live translation');
    if(cancel==='escape')await k.press('Escape');
    if(cancel==='blur')await p.evaluate(()=>window.dispatchEvent(new Event('blur')));
    await k.up('q');await m.up();await ready();
    await check(row,true);
   }
   await m.move(x,y);await k.down('q');await m.down();await m.move(x-42,y+14,{steps:3});await m.up();await k.up('q');
   await check({...row,x:135,y:101},false);
   await k.press('Control+z');await ready();await check(row,true);
   await k.press('Control+Shift+z');await ready();await check({...row,x:135,y:101},false);
   await k.press('Control+z');await ready();await check(row,true);
   console.log(engine,width,row.kind,'PASS select, pan, late key, release, Escape, blur, move, undo and redo');
  }
  const box=await canvas.boundingBox(),x=Math.round(box.x+box.width/2),y=Math.round(box.y+box.height/2);
  await m.click(x,y);await k.press('v');
  assert.equal(await card.locator('[data-action=vertices]').getAttribute('aria-pressed'),'true');
  await m.move(x-56,y);await m.down();await m.move(x-70,y+14,{steps:3});await m.up();await ready();
  const line=await p.evaluate(()=>JSON.parse(Mappo.world.exportArchive()).canvas.decorations.find(d=>d.kind==='rail'&&d.x>132&&d.x<144&&d.y>99&&d.y<105));
  assert.equal(line.kind,'rail');assert.equal(line.x+line.points[1].x,142);assert.equal(line.x+line.points[0].x,133);
  console.log(engine,'PASS separate vertex editing');
  await k.press('Escape');await k.press('Escape');
  await p.evaluate(()=>{document.querySelector('#nw-pref-move').value='j';document.querySelector('#nw-pref-save').click()});
  base.canvas.decorations=[bench];
  await p.evaluate(text=>{Mappo.world.importArchive({text,replace:true})},JSON.stringify(base));await ready();
  await m.click(x,y);assert.match(await card.innerText(),/Hold J and drag to move/);
  await k.down('q');await m.down();await m.move(x-42,y+14,{steps:3});await m.up();await k.up('q');await ready();await check(bench,true);
  await k.down('j');await m.down();await m.move(x-84,y+28,{steps:3});await m.up();await k.up('j');await ready();await check({...bench,x:135,y:101},false);
  assert.deepEqual(errors,[]);
  console.log(engine,b.version(),'PASS remapped move key, no page errors');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
