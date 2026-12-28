// node --expose-internals tests/batch13/browser.cjs HTML SHA256 firefox|chromium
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
  const {readFileSync}=require('node:fs');
  const {prefix,suffix}=require('../rco06/rv4-select.cjs').select(input).cuts;
  const {nwCanvasContext,nwCanvasPoint,nwCanvasResolved}=new Function(prefix+'return {nwCanvasContext,nwCanvasPoint,nwCanvasResolved};'+suffix)();
  const all=examples;
  const menu=async function menu(page,target='theme'){
 const launcher=page.locator(target==='style'?'#nw-style-open':'#nw-palette-open');
 if(!await launcher.isVisible())await page.locator('#nw-inspector-toggle').click();
 await launcher.click({timeout:13000});
 if(target==='theme'&&!await page.locator('#nw-theme-open-import').isVisible()){
  await page.locator('#nw-theme-launch > summary').click({timeout:13000});
 }
};

  const reopen=()=>p.evaluate(()=>Mappo.world.importArchive({text:Mappo.world.exportArchive(),replace:true}));
  const undo=()=>p.evaluate(()=>Mappo.edit.undo());
  const redo=()=>p.evaluate(()=>Mappo.edit.redo());
  const archive=()=>p.evaluate(()=>JSON.parse(Mappo.world.exportArchive()));
  p.setDefaultTimeout(20000);
  {
const t=all['theme-1'],update=structuredClone(all['updates-1']);
update.materials=structuredClone(t.materials.libraries);
update.appearance=update.artwork=null;
update.materials[0].pack.revision=2;
update.materials[0].pack.recipes[0].material.color='#ff0000ff';
 const out={},ui=id=>p.locator('#nw-theme-'+id);
 const file=x=>({name:'demonstration.json',buffer:Buffer.from(JSON.stringify(x)),mimeType:'application/json'});
 const state=()=>p.evaluate(()=>{
   const lib=JSON.parse(Mappo.world.exportArchive()).palette.libraries[0];
   return {key:lib.key,installed:lib.installed,revision:lib.pack.revision,color:lib.pack.recipes[0].material.color,local:lib.overrides??[]};
 });
 await p.evaluate(()=>Mappo.world.generate({name:'Spire',preset:'small',seed:42,replace:true}));
 const desk=async()=>menu(p);
 await desk();await ui('open-import').click();
 await ui('file').setInputFiles(file(t));
 await ui('review').click();await ui('apply').click();
 out.afterSnapshot=await state();
 await desk();await ui('update-open').click();

 await ui('update-file').setInputFiles(file(update));
 await ui('update-part-material-0').waitFor();
 assert.equal(out.afterSnapshot.installed,undefined);
 assert.match(await ui('update-parts').innerText(),/0 eligible installed libraries/);
 assert(await ui('update-part-material-0').evaluate(el=>el.options[1].disabled));
 await ui('update-cancel').click();
 await menu(p,'style');
 await p.locator('#nw-style-file').setInputFiles(file(t.materials.libraries[0].pack));
 await p.locator('#nw-style-preview').click();await p.locator('#nw-style-review').click();
 await p.locator('#nw-apply').click();
 await reopen();
 const installed=(await archive()).palette.libraries;
 assert.equal(installed.length,2);assert(!installed[0].installed);assert.equal(installed[1].installed,true);
 const tracked=installed[1].key;
 async function start(){
  await desk();await ui('update-open').click();await ui('update-file').setInputFiles(file(update));
  await ui('update-part-material-0').selectOption('update');
  assert.deepEqual(await ui('update-target').locator('option').evaluateAll(rows=>rows.map(o=>o.value)),['',tracked]);
  await ui('update-target').selectOption(tracked);
 }
 await start();
 console.log('PASS HIS-11 snapshot excluded and tracked library available on reopen');
 const color=async()=>{
  const lib=(await archive()).palette.libraries.find(l=>l.key===tracked);
  return (lib.overrides?.find(x=>x.key==='ground')??lib.pack.recipes.find(x=>x.key==='ground')).material.color;
 };
 for(const decision of ['keep','incoming']){
  if(decision==='incoming')await start();
  await ui('update-decision').selectOption(decision);
  await ui('update-review').click();await ui('update-apply').click();
  const want=decision==='keep'?'#d8decfff':'#ff0000ff';
  assert.equal(await color(),want);await undo();assert.equal(await color(),'#d8decfff');
  await redo();assert.equal(await color(),want);await undo();
 }
 console.log('PASS HIS-12 Keep and incoming through Apply, Undo and Redo');
 }
 {
const t=all['artwork-2'],update=structuredClone(all['updates-1']);
update.materials=[];update.appearance=null;
 const out={},ui=id=>p.locator('#nw-theme-update-'+id);
 const file=x=>({name:'demonstration.json',buffer:Buffer.from(JSON.stringify(x)),mimeType:'application/json'});
 const state=()=>p.evaluate(()=>{
   const get=s=>document.querySelector('#nw-theme-update-'+s);
   return {status:get('status').innerText,selected:get('decision').value,checkboxes:get('cleanup').querySelectorAll('input').length,reviewDisabled:get('review').disabled,revision:Mappo.world.getSnapshot().artworkUpdates.installation.base.revision};
 });
 const prepare=async()=>{
  await menu(p);
  await ui('open').click();
  await ui('file').setInputFiles(file(update));
  await ui('part-artwork').selectOption('update');
 };
 out.installed=await p.evaluate(t=>{
  const {world:w,edit:e}=Mappo;
  w.generate({name:'Spire',preset:'small',seed:42,replace:true});
  const r=e.previewArtworkUpdate({action:'install',text:JSON.stringify(t),choices:[{sourceEntryKey:'tower',decision:'use-incoming'}],cleanupResourceKeys:[],expectedRevision:w.getSnapshot().revision});
  e.apply(r.reviewId,[]);
  return w.getSnapshot().artwork;
 },t);
 await prepare();

 const box=ui('cleanup').locator('input');
 await box.check();await ui('decision').selectOption('keep-local');
 assert.equal(await box.count(),0);assert(await ui('review').isEnabled());
 await ui('decision').selectOption('use-incoming');
 assert(!await box.isChecked());
 await ui('cancel').click();
 out.full=await p.evaluate(()=>{
  const {world:w}=Mappo,doc=JSON.parse(w.exportArchive()),res=doc.artwork.resources;
  while(res.length<256)res.push({...res[0],key:'retained-'+res.length});
  w.importArchive({text:JSON.stringify(doc),replace:true});
  return w.getSnapshot().artwork.resources.length;
 });
 await prepare();

 assert.equal(out.full,256);assert(await ui('review').isDisabled());
 assert.equal(await box.count(),1);await box.check();
 assert(await ui('review').isEnabled());
 await ui('decision').selectOption('keep-local');assert(await ui('review').isEnabled());
 await ui('decision').selectOption('use-incoming');assert(!await box.isChecked());await box.check();
 await ui('review').click();await ui('apply').click();
 const applied=await archive();assert.equal(applied.artwork.resources.length,256);
 assert.equal(applied.artwork.entries[0].nativeWidthMetres,9);
 await undo();assert.equal((await archive()).artwork.entries[0].nativeWidthMetres,8);
 await redo();await reopen();assert.deepEqual((await archive()).artwork,applied.artwork);
 console.log('PASS HIS-13 256 images, choice reversal, cleanup, Undo, Redo, reopen');
 }
 {
const t=all['artwork-2'],update=structuredClone(all['updates-1']);
update.materials=[];update.appearance=null;
 const out={},ui=id=>p.locator('#nw-theme-update-'+id);
 const file=x=>({name:'demonstration.json',buffer:Buffer.from(JSON.stringify(x)),mimeType:'application/json'});
 out.control=await p.evaluate(({t,update})=>{
  const {world:w,edit:e}=Mappo;
  w.generate({name:'Spire',preset:'small',seed:42,replace:true});
  const updateReview=(action,pack)=>e.previewArtworkUpdate({action,text:JSON.stringify(pack),choices:[{sourceEntryKey:'tower',decision:'use-incoming'}],cleanupResourceKeys:[],expectedRevision:w.getSnapshot().revision});
  e.apply(updateReview('install',t).reviewId,[]);
  const art=structuredClone(w.getSnapshot().artwork);
  art.objects=w.getEntities('building').map(b=>({targetId:b.id,entryKey:art.entries[0].key,quarterTurn:0}));
  e.apply(e.previewArtworkCatalogue({text:JSON.stringify(art),expectedRevision:w.getSnapshot().revision}).reviewId,[]);
  const ordinary=updateReview('update',update.artwork);
  const users=ordinary.artworkUpdateImpact.manualUsers;
  e.cancel(ordinary.reviewId);
  return {bindings:art.objects.length,manualUsers:users};
 },{t,update});
 const sample=async()=>{
  await p.waitForTimeout(350);
  return await p.evaluate(()=>{
   const {artwork:a}=Mappo.world.getSnapshot(),res=a.resources.find(r=>r.key===a.entries[0].resourceKey);
   const c=document.querySelector('#nw-map'),ctx=c.getContext('2d'),out={bindings:a.objects.length,entry:a.entries[0].key,width:a.entries[0].nativeWidthMetres,rgba:res.imagery.rgba};
   if(ctx){
    const d=ctx.getImageData(0,0,c.width,c.height).data;let red=0,blue=0;
    for(let n=0;n<d.length;n+=4){if(d[n]>200&&d[n+1]<40&&d[n+2]<40)red++;if(d[n]<40&&d[n+1]<40&&d[n+2]>200)blue++}
    Object.assign(out,{red,blue});
   }return out;
  })
 };
 out.before=await sample();
 await menu(p);
 await ui('open').click();await ui('file').setInputFiles(file(update));
 await ui('part-artwork').selectOption('update');

 const ids=out.control.manualUsers.sort();
 assert.equal(ids.length,8);
 const users=async()=>assert.deepEqual((await ui('affected').locator('p').textContent()).split(', ').sort(),ids);
 await users();assert.match(await ui('status').textContent(),/8 affected buildings/);
 await ui('review').click();await users();await ui('apply').click();
 const after=await sample();
 assert.equal(out.before.width,8);assert.equal(after.width,9);
 assert.deepEqual(out.before.rgba,['/wAA/w==']);assert.deepEqual(after.rgba,['AAD//w==']);
 assert(out.before.red>0&&after.blue>0&&after.red<out.before.red&&out.before.blue<after.blue);
 await reopen();assert.equal((await archive()).artwork.entries[0].nativeWidthMetres,9);
 console.log('PASS HIS-14 eight manual bindings, 8 m red to 9 m blue',out.before.red,after.blue);
 }
 {
 const out={},ui=id=>p.locator('#nw-appearance-'+id);
 const initial=await p.evaluate(()=>{
  const {world:w,edit:e}=Mappo;
  w.generate({name:'Spire',preset:'small',seed:42,replace:true});
  const city=w.getEntities('settlement')[0].id,building=w.getEntities('building')[0].id;
  const canvas={format:'mappo-canvas-state',formatVersion:1,requiredDomains:['mappo.canvas-appearance/1'],defaults:{roof:{color:'#0000ffff',visualHeightMetres:3}},regions:[],objects:[{targetId:city,settings:{character:{color:[{value:'#ff0000ff'}],visualHeightMetres:{value:9}}}}]};
  const r=e.previewCanvasAppearance({text:JSON.stringify(canvas),expectedRevision:w.getSnapshot().revision});
  e.apply(r.reviewId,[]);
  return {city,building,s:w.getSnapshot()};
 });
 const resolved=s=>{const c=nwCanvasContext(s.canvas,s.project);return nwCanvasResolved(c,'roof',initial.building,nwCanvasPoint(c,initial.building),'roof')};
 out.resolvedBefore=resolved(initial.s);
 const open=async()=>{await menu(p,'appearance');await ui('open').click();};
 await open();await ui('scope').selectOption('object');await ui('target').selectOption(initial.building);
 out.controls={color:await ui('value-color').inputValue(),height:await ui('value-visualHeightMetres').inputValue(),legend:await ui('fields').locator('small').allTextContents()};
 await ui('override-visualHeightMetres').check();await ui('review').click();await ui('apply').click();
 out.resolvedAfter=resolved(await p.evaluate(()=>Mappo.world.getSnapshot()));

 assert.equal(out.controls.color,'#ff0000');assert.equal(out.controls.height,'9');
 assert(out.controls.legend.some(x=>/settlement/.test(x)));
 assert.deepEqual(out.resolvedBefore,out.resolvedAfter);
 console.log('PASS HIS-15 inherited 9 m red roof retained by height override');
 await ui('cancel').click();
 await open();await ui('family').selectOption('roof');
 await ui('value-visualHeightMetres').fill('8');await ui('value-visualHeightMetres').fill('31');
 await ui('hex-color').fill('#00ff00');await ui('hex-color').fill('#FF0000');
 const read=()=>p.evaluate(()=>{
   const f=x=>document.querySelector('#nw-appearance-'+x),i=f('value-visualHeightMetres'),c=f('hex-color');
   return {height:i.value,valid:i.validity.valid,hex:c.value,validHex:c.validity.valid,canReview:!f('review').disabled,canApply:!f('apply').disabled,status:f('status').textContent};
 });

 assert(!(await read()).canReview);assert(!(await read()).canApply);
 await ui('value-visualHeightMetres').fill('8');assert(!(await read()).canReview);
 await ui('hex-color').fill('#00ff00');assert((await read()).canReview);
 await ui('value-visualHeightMetres').fill('');assert(!(await read()).canReview);
 await ui('value-visualHeightMetres').fill('31');assert(!(await read()).canReview);
 assert.equal((await archive()).canvas.defaults.roof.visualHeightMetres,3);
 await ui('value-visualHeightMetres').fill('10');await ui('review').click();await ui('apply').click();
 assert.deepEqual((await archive()).canvas.defaults.roof,{visualHeightMetres:10,color:'#00ff00ff'});
 await ui('cancel').click();
 console.log('PASS HIS-16 invalid height and color block submission until corrected');
 }
 {
const t=structuredClone(all['theme-1']),pack=t.materials.libraries[0].pack;
pack.metadata={author:'Artist One\nArtist Two',description:'Layer 1\nLayer 2',license:'Credit to:\nArtist One\nArtist Two'};
 const out={},theme=id=>p.locator('#nw-theme-'+id),ui=id=>p.locator('#nw-style-'+id);
 const file=(name,x)=>({name:name+'.json',buffer:Buffer.from(JSON.stringify(x)),mimeType:'application/json'});
 const download=async id=>{
  const d=p.waitForEvent('download',{timeout:12000});await ui(id).click();
  return JSON.parse(readFileSync(await(await d).path(),'utf8'));
 };
 await p.evaluate(()=>Mappo.world.generate({name:'Spire',preset:'small',seed:42,replace:true}));await menu(p);
 await theme('open-import').click();await theme('file').setInputFiles(file('theme',t));
 await theme('review').click();await theme('apply').click();
 out.installed=await p.evaluate(()=>JSON.parse(Mappo.world.exportArchive()).palette.libraries[0].pack.metadata);
 await menu(p,'style');
 out.single=(await download('export')).metadata;
 out.recipe=(await download('export-recipe')).metadata;
 out.all=(await download('export-all')).packs[0].metadata;

 for(const value of [out.all,out.single,out.recipe])assert.deepEqual(value,pack.metadata);
 await ui('export-info').locator('summary').click();
 const edits={author:'A\nB',description:'First\nSecond',license:'Share\nCredit both'};
 for(const [key,value] of Object.entries(edits))await ui(key).fill(value);
 for(const id of ['export','export-recipe','export-all']){
  const data=await download(id);assert.deepEqual((data.packs?.[0]??data).metadata,edits);
 }
 assert.deepEqual((await archive()).palette.libraries[0].pack.metadata,pack.metadata);
 console.log('PASS HIS-17 three export routes preserve multiline metadata and edits');
 const state=()=>p.evaluate(()=>{
  const get=id=>document.querySelector('#nw-style-'+id);
  return {file:get('file').files[0].name,info:get('incoming').innerText,status:get('status').innerText,preview:get('preview').disabled,review:get('review').disabled}
 });
 await ui('file').setInputFiles(file('valid',pack));await ui('preview').click();out.valid=await state();
 await ui('file').setInputFiles(file('rejected',{}));
 await p.waitForFunction(()=>document.querySelector('#nw-style-status').textContent.includes('INVALID_INPUT'));
 const bad=await state();assert.equal(bad.file,'rejected.json');assert.equal(bad.info,'');
 assert(bad.preview&&bad.review);
 await ui('file').setInputFiles(file('third',{...pack,name:'New style'}));await ui('preview').click();
 const third=await state();assert.match(third.info,/New style/);assert(!third.review);
 console.log('PASS HIS-18 valid, rejected and valid again');
 }
 assert.deepEqual(errors,[]);assert.equal(opened(file).sha256,pin);
 console.log('PASS Batch 13',engine);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
