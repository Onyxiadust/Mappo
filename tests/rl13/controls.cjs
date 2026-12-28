'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),pw=require('playwright');
const {pathToFileURL}=require('node:url'),{sha}=require('../rco01/common.cjs');
const [file,engine='firefox']=process.argv.slice(2);
(async()=>{
 const b=await pw[engine].launch(engine==='chromium'&&process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{});
 console.log(engine,b.version(),sha(fs.readFileSync(file)));
 try{
  const p=await b.newPage({offline:true,viewport:{width:1366,height:768}});
  p.setDefaultTimeout(10000);
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));p.on('crash',()=>errors.push('crash'));
  const key=s=>p.keyboard.press(s),id=name=>p.locator('#nw-'+name),click=name=>id(name).click();
  const state=()=>p.evaluate(()=>JSON.stringify([JSON.parse(Mappo.world.exportArchive()).project,Mappo.edit.history()]));
  const focused=()=>p.evaluate(()=>document.activeElement.id);
  const ready=()=>p.waitForFunction(()=>window.Mappo&&!document.querySelector('#nw-startup'));
  const sheet=p.getByRole('dialog',{name:'Controls & shortcuts',exact:true});
  const grid=sheet.getByRole('region',{name:'Main editor controls'});
  const show=async()=>{await sheet.waitFor();assert.equal(await focused(),'nw-controls-close')};
  const hidden=async()=>{await id('controls').waitFor({state:'hidden'})};
  const rows=()=>sheet.locator('dl>div').evaluateAll(list=>Object.fromEntries(list.map(row=>[row.firstChild.textContent,[...row.lastChild.children].map(e=>e.textContent).join(' ')])));
  await p.goto(pathToFileURL(file).href);await ready();
  const start=await state();await hidden();
  await id('map').focus();await key('Shift+Slash');await show();
  assert.equal(await sheet.locator('dt').count(),24);assert.equal(await sheet.locator('dd').count(),24);
  assert.equal(await sheet.getByRole('heading').count(),5);
  assert.match(await sheet.ariaSnapshot(),/Arrow UP.*Arrow DOWN/);
  const defaults=await rows();assert.equal(defaults['Move selection'],'Q + Drag');
  assert.equal(defaults['Toggle vertex editing'],'V');
  await key('Tab');assert.equal(await grid.evaluate(e=>document.activeElement===e),true);
  for(const k of ['m','v','Delete','ArrowUp','e','Control+z'])await key(k);
  assert(!await id('overview').isVisible());await key('?');await hidden();
  assert.equal(await focused(),'nw-map');assert(await state()===start);
  console.log('PASS ? toggle, 24 definitions, named landmarks, focus return, command isolation');
  await click('guide');await click('guide-controls');await show();await key('Escape');await hidden();
  assert.equal(await focused(),'nw-guide');
  async function prefs(){
   await click('settings');
   if(!await id('preferences').evaluate(e=>e.open))await p.click('#nw-preferences summary');
  }
  await prefs();
  await id('pref-move').fill('');await key('Shift+Slash');assert.equal(await id('pref-move').inputValue(),'?');await hidden();
  await click('pref-controls');await show();
  assert.deepEqual(await rows(),defaults);
  await click('controls-close');await hidden();assert.equal(await focused(),'nw-settings');
  console.log('PASS Quick start and Settings, typed question mark, unapplied field ignored, X and Escape');
  await prefs();
  const changes={move:'m',vertices:'f',cycle:'j',pivot:'k',axisX:'h',axisY:'u',up:'i,arrowup',left:'l',apply:'t'};
  for(const [name,value] of Object.entries(changes))await id('pref-'+name).fill(value);
  await click('pref-save');await click('pref-controls');await show();
  const custom=await rows();
  for(const [name,label] of Object.entries({'Move selection':'M + Drag','Toggle vertex editing':'F','Fit selection':'Fit selection button','Toggle minimap':'Minimap button','Cycle overlapping objects':'J','Reset pivot':'K','Lock axis before dragging':'H / U','Apply reviewed edit':'T'}))assert.equal(custom[name],label,name);
  assert.match(custom['Nudge up / down'],/^I or/);assert.match(custom['Nudge left / right'],/^L \/ D/);
  await key('Escape');await hidden();assert(await state()===start);
  await p.reload();await ready();await id('map').focus();await key('?');await show();assert.deepEqual(await rows(),custom);
  await key('Escape');await prefs();await click('pref-reset');await click('pref-controls');await show();assert.deepEqual(await rows(),defaults);
  await key('Escape');await hidden();
  console.log('PASS applied remaps, F/M collisions, persistence after reload, default reset');
  await p.mouse.click(505,242);await id('property-use').waitFor();
  await key('v');assert.equal(await id('vertex-mode').inputValue(),'points');
  const selected=await state();
  await key('?');await show();await key('Escape');await hidden();
  assert.equal(await id('vertex-mode').inputValue(),'points');await key('Escape');
  await p.keyboard.down('q');await p.mouse.move(505,242);await p.mouse.down();await p.mouse.move(530,250,{steps:4});
  await key('?');await hidden();await key('Escape');await p.mouse.up();await p.keyboard.up('q');
  assert(await state()===selected);
  console.log('PASS vertex mode preserved, no help during Q-drag, accepted project and history intact');
  for(const [width,height] of [[1280,720],[3440,1440],[1024,640],[800,600],[540,480],[390,560],[320,320]]){
   await p.setViewportSize({width,height});await id('map').focus();await key('?');await show();
   const layout=await grid.evaluate(el=>{
    const r=el.closest('dialog').getBoundingClientRect();
    return {inside:r.left>=-1&&r.top>=-1&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1,
     overflow:el.scrollWidth-el.clientWidth,vertical:el.scrollHeight-el.clientHeight,top:el.scrollTop};
   });
   assert(layout.inside&&layout.overflow<=1&&layout.top===0,JSON.stringify(layout));
   if(height>=720)assert(layout.vertical<=1);
   if(layout.vertical>1){
    await key('Tab');await key('End');
    await p.waitForFunction(()=>{const e=document.querySelector('#nw-controls [role=region]');return e.scrollTop+e.clientHeight>=e.scrollHeight-2});
   }
   await click('controls-close');await hidden();console.log('PASS',width,height,layout);
  }
  await p.setViewportSize({width:1366,height:768});await click('generation-studio');
  await id('studio').waitFor();await key('?');await hidden();assert(await id('studio').isVisible());
  await p.locator('#earth-close').click();await id('studio').waitFor({state:'hidden'});
  assert.deepEqual(errors,[]);
  console.log('PASS Generation Studio isolation, no browser errors');
 }finally{await b.close()}
})().catch(e=>{console.error(e.stack.slice(0,1000));process.exitCode=1});
