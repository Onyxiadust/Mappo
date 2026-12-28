// node --expose-internals tests/batch09/browser.cjs HTML SHA256 firefox|chromium
'use strict';
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const {join}=require('node:path');
const {opened,sha}=require('../rco01/common.cjs');
const {select}=require('../rco06/rv4-select.cjs');
const [file,pin,engine]=process.argv.slice(2),input=opened(file);
assert.equal(input.sha256,pin);
assert(['firefox','chromium'].includes(engine));
const fixture=opened(process.env.MAPPO_AURELIS||join(__dirname,'../rrs/fixtures/Wildmere-RDA-20.mappo.json'));
assert.equal(fixture.sha256,process.env.MAPPO_AURELIS?
 '06c2a80bccc80a5d4a625f6b16f37fbc8deffb0f4e9ac665154782f1579714c9':
 'e377ad34cb7d20cbdc120578eb78ac3fe626611b171e0802da25ae3fc7d59a11');
const {prefix,suffix}=select(input).cuts;
const code=prefix+'return {nwCreateEditorHost,nwScatterPresentation,yardModel,freeYard};'+suffix;
// Run the same conversion independently, then share one preconverted file.
// Keep source and origin comparisons exact even when geometry is compared at 1 mm.
function survey({code,text,save}){
 const api=new Function(code)(),h=api.nwCreateEditorHost();
 h.open(new TextEncoder().encode(text));
 const {plan,document:{project,palette,scatter,canvas}}=h.view();
 const planted=canvas.decorations;
 const {instances}=api.nwScatterPresentation(scatter,project,palette,planted);
 const lot=api.yardModel(plan,project,scatter,instances,canvas).lots.get(api.freeYard);
 const mm=v=>Math.round(v*1000)||0;
 const sig=r=>[r.kind,mm(r.x),mm(r.y),mm(r.turn),mm(r.size*r.scale*(r.kind==='spruce'?.5:1))];
 const generated=lot.rows.slice(planted.length);
 const result={plants:planted.map(sig),generated:generated.map(sig),origins:lot.origins.slice(planted.length),
  ferns:generated.filter(r=>r.kind==='fern').length};
 if(save)result.text=new TextDecoder().decode(h.save());
 return result;
}
const digest=rows=>sha(JSON.stringify(rows));
async function compare(page){
 const raw=fixture.bytes.toString(),{text,...expected}=survey({code,text:raw,save:true});
 assert(expected.ferns>0&&expected.plants.length);
 for(const [mode,src] of [['original',raw],['converted',text]]){
  const actual=await page.evaluate(survey,{code,text:src});
  for(const key of ['plants','generated','origins'])assert.equal(digest(actual[key]),digest(expected[key]),mode+' '+key);
  console.log(mode,actual.plants.length,actual.generated.length,actual.ferns,'ferns',digest(actual));
 }
}
async function brush(page){
 const control=id=>page.locator('#nw-scatter-'+id),click=id=>control(id).click();
 await page.evaluate(()=>{Mappo.world.generate({preset:'small',name:'UItest',seed:42,replace:true})});
 if(!await control('toggle').isVisible())await page.locator('#nw-inspector-toggle').click();await click('toggle');await click('new');
 for(const bound of ['min','max']){
  const turn=control(bound+'-rotation-1');
  assert(await turn.isDisabled());assert.equal(await turn.inputValue(),'0');
  assert.equal(await control(bound+'-scale-1').getAttribute('max'),'2.7');
  assert.equal(await control(bound+'-scale-0').getAttribute('max'),'4');
 }
 await control('radius').fill('30');await click('paint');const box=await page.locator('#nw-map').boundingBox();
 await page.mouse.click(box.x+box.width*.35,box.y+box.height*.3);
 const snapshot=()=>page.evaluate(()=>Mappo.edit.history());
 const before=await snapshot();
 await control('max-scale-1').fill('4');await click('review');
 assert.match(await control('message').innerText(),/2\.7.*5\.4 m/);
 assert(await control('apply').isDisabled());
 assert.deepEqual(await snapshot(),before);
 await control('max-scale-1').fill('1.2');await click('review');
 const note=await control('message').innerText();
 assert.match(note,/11 planted/);
 await click('apply');
 const rows=await page.evaluate(()=>JSON.parse(Mappo.world.exportArchive()).canvas.decorations);
 assert.equal(rows.length,11);
 const spruces=rows.filter(r=>r.kind==='spruce');
 assert(spruces.length>0&&spruces.every(r=>r.turn===0));
 assert(new Set(rows.filter(r=>r.kind==='oak').map(r=>r.turn)).size>1);
 assert(note.includes((await snapshot()).bytes+' history bytes'));
 console.log('11 plants, north-facing spruces, oversized request refused, corrected stroke applied');
}
async function worlds(page){
 const recipe=require('../batch04/plateaus.json'),ids=new Set();
 let reference;
 for(let i=0;i<5;i++){
  if(i===4)recipe.wild.seed++;
  const {id,signature}=await page.evaluate(text=>{
   const doc=JSON.parse(Mappo.world.previewLandscape({text}).archive);
   const signature=doc.canvas.decorations.map(r=>[r.kind,r.x,r.y,r.turn,r.scale*r.size*(r.kind==='spruce'?.5:1)]);
   return {id:doc.project.world.id,signature};
  },JSON.stringify(recipe));
  ids.add(id);
  assert(signature.length>500);
  const hash=digest(signature);
  reference??=hash;
  if(i===4)assert.notEqual(hash,reference);else assert.equal(hash,reference);
  console.log('wild seed',recipe.wild.seed,'plants',signature.length,hash);
 }
 assert.equal(ids.size,5);
}
(async()=>{
 const config=engine==='chromium'&&process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{};
 const b=await require('playwright')[engine].launch(config),errors=[];
 try{
  const page=await b.newPage({offline:true,viewport:{width:1440,height:900}});
  page.setDefaultTimeout(45000);
  page.on('pageerror',e=>errors.push(e.message));
  page.on('dialog',d=>d.accept());
  console.log(engine,b.version(),pin,fixture.sha256);
  await page.goto(pathToFileURL(input.path).href+'?layout=full-controls');
  await page.waitForFunction(()=>window.Mappo&&!document.querySelector('#nw-startup'));
  await brush(page);
  await compare(page);
  await worlds(page);
  for(const [width,height] of [[1280,800],[3440,1440]]){
   await page.setViewportSize({width,height});
   assert(await page.locator('#nw-map').isVisible());
  }
  assert.deepEqual(errors,[]);
  console.log('PASS',engine);
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
