// node --expose-internals tests/batch03/browser.cjs HTML SHA256 firefox|chromium
// Always exercise the picker. MAPPO_AURELIS adds the unchanged owner fixture.
'use strict';
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {pathToFileURL}=require('node:url');
const {opened,sha}=require('../rco01/common.cjs');
const {select}=require('../rco06/rv4-select.cjs');
const [file,pin,engine]=process.argv.slice(2);
assert(process.argv.length===5&&['firefox','chromium'].includes(engine));
const input=opened(file);
assert.equal(input.sha256,pin);
const {prefix,suffix}=select(input).cuts;
const api=new Function(prefix+'return {nwCreateEditorHost,nwAppearanceDocumentCapabilities,nwCreateStructureMeter,nwCreateScatterSource,nwEvaluateScatter,nwEncodeNativeDocument};'+suffix)();
const aurelis=process.env.MAPPO_AURELIS;
function fixture(){
 if(aurelis){
  const raw=opened(aurelis);
  assert.equal(raw.sha256,'06c2a80bccc80a5d4a625f6b16f37fbc8deffb0f4e9ac665154782f1579714c9');
  return raw.bytes;
 }
 const h=api.nwCreateEditorHost();
 h.generate({preset:'small',seed:42,name:'UItest'});
 const doc=JSON.parse(Buffer.from(h.save()).toString());
 const s=api.nwCreateScatterSource('grove-1','Grove 1');
 s.variants[1].appearance.key='rock';
 s.operations.push({key:'op-1',mode:'paint',shape:{kind:'stroke',points:[{x:-32,y:45}],radius:35}});
 const scatter={format:'mappo-scatter-state',formatVersion:1,requiredDomains:['mappo.canvas-scatter/1'],sources:[s]};
 const next=api.nwAppearanceDocumentCapabilities({...doc,scatter},api.nwCreateStructureMeter());
 return Buffer.from(api.nwEncodeNativeDocument(next));
}
const raw=fixture(),original=JSON.parse(raw),key=r=>r.x+','+r.y;
const isPlant=k=>['oak','pine','spruce','shrub','birch','pear','apple','cherry','cypress'].includes(k);
function inspect(d){
 const {instances}=api.nwEvaluateScatter(d.scatter,d.project,undefined,d.palette);
 const plants=new Set((d.canvas?.decorations??[]).filter(r=>isPlant(r.kind)).map(key));
 const props=[];
 for(const row of instances){
  if(isPlant(row.appearance.key))plants.add(key(row));
  else props.push(row);
 }
 props.sort((a,b)=>a.id.localeCompare(b.id));
 const rocks=props.filter(r=>r.appearance.key==='rock');
 return {props,count:rocks.length,rockSites:new Set(rocks.map(key)),overlaps:rocks.filter(r=>plants.has(key(r))).length};
}
const initial=inspect(original);
assert.equal(initial.count,aurelis?206:11);assert.equal(initial.overlaps,0);
async function run(){
 const config=engine==='chromium'&&process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{};
 const browser=await require('playwright')[engine].launch(config);
 const errors=[];
 try{
  const page=await browser.newPage({offline:true,acceptDownloads:true,viewport:{width:1440,height:960}});
  page.setDefaultTimeout(40000);
  page.on('pageerror',e=>errors.push(e.message));
  page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url());});
  await page.goto(pathToFileURL(input.path).href);
  await page.waitForFunction(()=>window.Mappo&&!document.querySelector('#nw-startup'));
  const ui=id=>page.locator('#nw-'+id);
  const state=()=>page.evaluate(()=>({revision:Mappo.world.getSnapshot().revision,history:Mappo.edit.history()}));
  const exportMap=()=>page.evaluate(()=>JSON.parse(Mappo.world.exportArchive()));
  const protectedMap=()=>page.evaluate(()=>!window.dispatchEvent(new Event('beforeunload',{cancelable:true})));
  async function selectFile(bytes,choice){
   await ui('open').setInputFiles({name:'Grove.mappo.json',mimeType:'application/json',buffer:bytes});
   await page.waitForFunction(()=>!document.querySelector('#nw-open').hasAttribute('aria-busy'));
   assert.equal(await ui('grove-layout').isVisible(),!!choice);
   if(choice)await ui('grove-'+choice).click();
   assert(!await ui('grove-layout').isVisible());
  }
  const before=await state();
  await selectFile(raw,'cancel');
  assert.deepEqual(await state(),before);
  await selectFile(raw,'preserve');
  assert.equal((await state()).revision,before.revision+1);
  assert(await protectedMap(),'A newly prepared copy requires an explicit save');
  const [download]=await Promise.all([page.waitForEvent('download'),ui('save').click()]);
  const bytes=readFileSync(await download.path()),first=JSON.parse(bytes),kept=inspect(first);
  assert.deepEqual(kept,initial);
  if(!aurelis)assert.equal(first.canvas.decorations.length,23);
  else assert.equal(first.canvas.decorations.length,3619);
  // Re-opening a saved working copy goes straight to the usual dirty-city
  // confirmation. No forest question should be necessary a second time.
  await selectFile(bytes,null);
  await ui('replace-discard').click();
  const second=await exportMap();
  assert.deepEqual(second.scatter,first.scatter);
  assert.deepEqual(second.canvas,first.canvas);
  assert.deepEqual(inspect(second),initial);
  assert.equal(await protectedMap(),false);
  // A previous-style open must still match the unmodified compatibility path.
  await selectFile(raw,'previous');
  const prior=await exportMap(),old=inspect(prior);
  // Compare generated companion foliage within the same JS engine.
  // The supported programmatic import deliberately keeps the former layout.
  const expected=await page.evaluate(text=>{
   Mappo.world.importArchive({text,replace:true});
   return JSON.parse(Mappo.world.exportArchive());
  },raw.toString('utf8'));
  assert.deepEqual(prior.scatter,expected.scatter);assert.deepEqual(prior.canvas,expected.canvas);
  const removed=[...initial.rockSites].filter(k=>!old.rockSites.has(k)).length;
  const added=[...old.rockSites].filter(k=>!initial.rockSites.has(k)).length;
  if(aurelis)assert.deepEqual([old.count,removed,added,old.overlaps],[180,103,77,61]);
  assert.deepEqual(errors,[]);
  assert.equal(opened(file).sha256,pin);
  if(aurelis)assert.equal(opened(aurelis).sha256,sha(raw));
  console.log(JSON.stringify({engine,version:browser.version(),sha256:pin,fixture:aurelis?'Aurelis':'Seed 42',source:sha(raw),
   previous:{count:old.count,removed,added,overlaps:old.overlaps},preserved:{rocks:kept.count,stamps:kept.props.length-kept.count,
   overlaps:kept.overlaps,secondOpen:true,exactTransforms:true,cancel:true,guarded:true}}));
 }finally{await browser.close();}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
