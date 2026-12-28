'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),pw=require('playwright');
const {pathToFileURL}=require('node:url');
const {sha}=require('../rco01/common.cjs');
const [engine,file]=process.argv.slice(2);
assert.equal(sha(fs.readFileSync(file)),require('./reference.json').sha256);
(async()=>{
 const browser=await pw[engine].launch(engine==='chromium'?{executablePath:process.env.CHROMIUM}:{});
 try{
 const p=await browser.newPage({offline:true,viewport:{width:1366,height:768}});
 p.setDefaultTimeout(60000);
 const errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.goto(pathToFileURL(file).href);
 await p.waitForFunction(()=>window.Mappo&&!document.querySelector('#nw-startup')&&document.querySelector('#nw-map').dataset.rwMotion==='false');
 await p.click('#nw-generation-studio');
 const studio=p.locator('#nw-studio'),map=studio.locator('#earth-map');
 await studio.locator('#earth-file').setInputFiles(require.resolve('./world.json'));
 await studio.locator('#earth-use:enabled').waitFor();
 const details=()=>studio.locator('#earth-centers').evaluate(el=>Array.from(el.children,e=>e.textContent));
 const initial=await details();
 console.log('Initial',initial);
 assert.equal(initial.length,3);
 assert(initial.every(row=>row.includes('100%')));
 const position=await map.evaluate(c=>{
  const z=Math.min((c.width-64)/1200,(c.height-64)/960);
  return {x:c.clientWidth/2+448.5*z*c.clientWidth/c.width,y:c.clientHeight/2-260*z*c.clientHeight/c.height};
 });
 await map.click({position});
 const summary=studio.locator('#earth-local-summary');
 console.log(position,await studio.locator('#earth-local-title').textContent(),await summary.textContent());
 assert.equal(await studio.locator('#earth-local-title').textContent(),'Settlement 1');
 const full=Number((await summary.textContent()).split(' ')[0]);
 assert(full>109);
 assert((await summary.textContent()).startsWith(full+' of '+full+' home sites occupied'));
 await studio.locator('#earth-local-density').evaluate(e=>{
  e.value='50';for(const type of ['input','change'])e.dispatchEvent(new Event(type,{bubbles:true}));
 });
 await studio.locator('#earth-local-apply').filter({hasText:'Apply preview'}).click({timeout:20000});
 console.log('Applied',await summary.textContent(),await details());
 assert((await summary.textContent()).startsWith(Math.round(full/2)+' of '+full+' home sites occupied'));
 if(await studio.locator('#earth-local-close').isVisible())await studio.locator('#earth-local-close').click();
 await studio.locator('#earth-undo-boundary').click();
 const occupancy=rows=>rows.map(row=>row.match(/\d+% · \d+ homes · \d+ buildings including outbuildings/)[0]);
 assert.deepEqual(occupancy(await details()),occupancy(initial));
 await studio.locator('#earth-use').click();
 if(await p.locator('#nw-replace').isVisible())await p.click('#nw-replace-discard');
 await studio.waitFor({state:'hidden'});
 const roundtrip=await p.evaluate(()=>{
  const text=Mappo.world.exportArchive();
  Mappo.world.importArchive({text,replace:true});
  const world=JSON.parse(text).project.world;
  return {count:world.entities.filter(e=>e.kind==='building'&&e.payload.functionalClass==='access-required').length,
   equal:JSON.stringify(world)===JSON.stringify(JSON.parse(Mappo.world.exportArchive()).project.world)};
 });
 console.log(roundtrip);
 assert(roundtrip.count>198&&roundtrip.equal);
 assert.deepEqual(errors,[]);
 console.log('PASS',engine,browser.version(),'full settlement, live density, apply, undo, accept, archive roundtrip');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
