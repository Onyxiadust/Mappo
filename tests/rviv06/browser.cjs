'use strict';
const pw=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url');
const {opened,sha}=require('../rco01/common.cjs');
const [file,side,engine,mode='score',n='10',...names]=process.argv.slice(2);
const pin=opened(file).sha256;
assert.equal(pin,require(side==='A'?'../rviv05/reference.json':side==='H'?'./engine.json':'./reference.json').sha256);
const maps={Small:()=>JSON.stringify(require('../rviv05/cases.json').Small.doc),Aurelis:()=>fs.readFileSync(__dirname+'/../rviv05/Aurelis.mappo.json','utf8'),Crownreach:()=>fs.readFileSync(__dirname+'/Crownreach.json','utf8')};
(async()=>{
const br=await pw[engine].launch(engine==='chromium'?{executablePath:process.env.CHROMIUM}:{});
try{
for(const map of names.length?names:Object.keys(maps)){
 const p=await br.newPage({offline:true,viewport:map==='Small'?{width:1440,height:900}:{width:1280,height:800},deviceScaleFactor:1});
 const log=d=>console.log(JSON.stringify({pin,engine,version:br.version(),side,map,mode,...d}));
 const bad=[];
 p.on('pageerror',e=>bad.push(e.message));p.on('crash',()=>bad.push('crash'));p.setDefaultTimeout(120000);
 if(mode==='trace')await p.addInitScript(require('../rviv05/probe.cjs'));
 await p.goto(pathToFileURL(file).href);
 const ready=()=>p.waitForFunction(()=>window.Mappo&&!document.querySelector('#nw-startup')&&document.querySelector('#nw-map').dataset.rwPrimed==='true');
 await ready();
 const text=maps[map]();
 const init=await p.evaluate(text=>{
  Mappo.world.importArchive({text,replace:true});window.mapEl=document.querySelector('#nw-map');
  window.two=()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));
  window.state=()=>({rev:+document.querySelector('#nw-revision').textContent,history:Mappo.edit.history(),review:!document.querySelector('#nw-apply').disabled});
  return state();
 },text);
 await ready();await p.evaluate(()=>two());log({init,sha:sha(text)});
 const ui=id=>p.locator('#nw-'+id);
 const start=async()=>{
  await ui('add').click();await ui('add-decorations').click();await ui('decor-search').fill('bench');
  await ui('decor-bench').click({timeout:5500});
  await ui('decor-shortcuts').waitFor({timeout:5000});
 };
 const digest=async(action)=>{
  const d=await p.evaluate(async()=>{
   const v=JSON.parse(Mappo.world.exportArchive());
   const hash=async data=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',data)),n=>n.toString(16).padStart(2,'0')).join('');
   const pixels=mapEl.getContext('2d').getImageData(0,0,mapEl.width,mapEl.height).data;
   return {frame:await hash(pixels),project:await hash(new TextEncoder().encode(JSON.stringify([v.project,v.canvas,v.scatter,v.palette]))),...state()};
  });log({action,...d});return d;
 };
 if(mode==='pixels')await digest('start');
 await start();
 const box=await ui('map').boundingBox();
 await p.keyboard.down('Shift');
 for(let i=0;i<+n;i++){
  if(mode==='pixels'&&i===1)await p.keyboard.press('r');
  const x=box.x+Math.floor(box.width*(.3+.08*(i%5))),y=box.y+Math.floor(box.height*(i<5?.42:.63));
  await p.mouse.move(x,y);await p.evaluate(()=>two());
  const before=await p.evaluate(()=>{
   window.samples=[];
   window.elapsed=new Promise(resolve=>mapEl.addEventListener('pointerdown',e=>{
    const t=performance.now();
    requestAnimationFrame(()=>requestAnimationFrame(()=>resolve({ms:performance.now()-t,trusted:e.isTrusted})));
   },{once:true,capture:true}));
   return state()
  });
  await p.mouse.down();await p.mouse.up();
  const result=await p.evaluate(async trace=>({...await elapsed,...state(),feedback:document.querySelector('#nw-feedback').textContent,frames:trace?samples:undefined}),mode==='trace');
  log({i,...result});assert(result.trusted);assert.equal(result.rev,before.rev+1);assert.equal(result.history.undo,before.history.undo+1);assert(!result.review);
  if(mode==='pixels')await digest('added'+i);
  await p.evaluate(()=>two());
 }
 await p.keyboard.up('Shift');await p.keyboard.press('Escape');await p.evaluate(()=>two());
 const saved=await digest('placed');
 if(mode==='pixels'){
  await p.evaluate(()=>{Mappo.edit.undo();return two()});await digest('undo');
  await p.evaluate(()=>{Mappo.edit.redo();return two()});const redo=await digest('redo');assert.equal(redo.project,saved.project);
  if(map==='Small')await require('./pixels.cjs')(p,ui,digest,log,saved);
 }
 assert.deepEqual(bad,[]);log({pass:true});await p.close();
}
}finally{await br.close()}
})();
