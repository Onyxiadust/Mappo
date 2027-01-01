import {browserArgument} from './native-browser-policy.mjs';
import assert from 'node:assert/strict';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {resolve,dirname,basename} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {royalAssetsFixture} from './royal-assets-fixture.mjs';
import {admitRoyalAssets} from './royal-assets-fixture.mjs';
import {nwCreateEditorHost} from '../../src/native/engine/preview-host.js';
import {verifyNativePreview,writeNativePreview,currentEngineInventory} from './native-playable.mjs';
import {buildNativePreviewGraph} from './native-standalone.mjs';
const root=resolve(import.meta.dirname,'../..'),hash=x=>createHash('sha256').update(x).digest('hex');

export function rcv06Fixture(){
 const base=royalAssetsFixture(),w=base.project.world,a=w.allocation.namespaces[0],rect=(width,height)=>[{x:0,y:0},{x:width,y:0},{x:width,y:height},{x:0,y:height}];
 const add=(x,y,rotation,outer,imagery=null)=>w.entities.push({id:'e:'+a.namespace+':'+(++a.highWater),kind:'building',origin:'authored',geometry:{kind:'localArea',polygons:[{outer,holes:[]}],transform:{x,y,z:0,rotation}},payload:{functionalClass:'decorative',height:8,ports:[],...(imagery?{imagery}:{})}});
 add(-10,0,.4,rect(16,10));add(20,8,-.25,rect(20,12));add(20,-25,0,[{x:0,y:0},{x:18,y:0},{x:18,y:6},{x:8,y:6},{x:8,y:15},{x:0,y:15}]);add(-30,-25,0,rect(14,10),{format:'rgba8',width:1,height:1,rgba:['/wAA/w==']});
 base.formatVersion=2;base.requiredDomains=['mappo.imagery/1'];base.workspace={schemaVersion:2,view:{camera:{x:0,y:0,zoom:7},fitOnLoad:false}};
 const canonical=d=>{const h=nwCreateEditorHost({now:()=> '2026-12-10T00:00:00.000Z'});h.open(new TextEncoder().encode(JSON.stringify(d)));const bytes=h.save();admitRoyalAssets(bytes);return JSON.parse(new TextDecoder().decode(bytes));},plain=canonical(base),dry=structuredClone(plain);dry.project.world.entities=[];const documents={plain,dry:canonical(dry)};return {documents,inputSha256:hash(JSON.stringify(documents))};
}
export function rcv06Probe(documents){
 const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=768;canvas.id='rcv06-reference';canvas.style.cssText='position:fixed;inset:0;width:1024px;height:768px;z-index:99999';document.body.append(canvas);
 const ctx=canvas.getContext('2d'),host=nwCreateEditorHost({now:()=> '2026-12-10T00:00:00.000Z'}),controller=nwCreatePresentation(),camera={x:0,y:0,zoom:7},equal=(a,b,m)=>{if(JSON.stringify(a)!==JSON.stringify(b))throw Error(m);};let dpr=1;
 const render=(doc,options={},pose=camera,mode='artistic')=>{host.open(new TextEncoder().encode(JSON.stringify(doc)));const v=host.view(),scene=controller.scene({plan:v.plan,entities:v.document.project.world.entities,palette:v.document.palette??null,revision:v.revision,worldId:v.document.project.world.id});if(canvas.width!==1024*dpr){canvas.width=1024*dpr;canvas.height=768*dpr;}ctx.setTransform(dpr,0,0,dpr,0,0);const t=performance.now();nwRenderPresentation(ctx,nwComposePresentation(scene,{camera:pose,width:1024,height:768,dpr,architecture:options,mode}));return {ms:performance.now()-t,png:canvas.toDataURL()};};
 const pixel=(x,y,pose=camera)=>[...ctx.getImageData(Math.round((512+(x-pose.x)*pose.zoom)*dpr),Math.round((384-(y-pose.y)*pose.zoom)*dpr),1,1).data],source=JSON.stringify(documents),technical=render(documents.plain,{roofDetail:false}),detail=render(documents.plain);if(technical.png===detail.png)throw Error('Missing procedural roofs');
 const variants=['flat','gabled','hipped'].map(roofProfile=>render(documents.plain,{roofProfile}).png);if(new Set(variants).size!==3)throw Error('Roof profiles collapsed');render(documents.plain,{roofShadows:false});const v=host.view(),areas=v.plan.areas,rotated=areas.find(a=>nwRoofGeometry(a).supported);if(!rotated||Math.abs(nwRoofGeometry(rotated).angle-.4)>1e-6)throw Error('Rotated rectangle lost roof axis');if(areas.filter(a=>!nwRoofGeometry(a).supported).length<2)throw Error('Complex fallback not exercised');
 // IX-C extends the rectangle renderer with pitched complex surfaces.
 const wing=areas.find(a=>a.polygons[0].outer.length===6);
 if(!wing||!nwPitchedRoof(wing)[0].seams.some(s=>s.kind==='valley'))throw Error('Missing intersection valley');
 // Sample the two slopes halfway between eave and ridge on the 6 m wide east wing.
 const tones=()=>[pixel(33,-23.5),pixel(33,-20.5)];
 render(documents.plain,{roofProfile:'flat',roofShadows:false});
 const flatWing=tones();equal(flatWing[0],flatWing[1],'Flat profile has slopes');
 render(documents.plain,{roofProfile:'auto',roofShadows:false});
 const pitched=tones();
 if(JSON.stringify(pitched[0])===JSON.stringify(pitched[1]))throw Error('Automatic roof lost wing slopes');
 // Sample the interior of a single pitched face away from the ridge and eaves.
 const close={x:33,y:-23.5,zoom:24};
 for(const roofMaterial of ['tile','slate','stone','thatch']){
  render(documents.plain,{roofMaterial,roofShadows:false},close);
  const pixels=ctx.getImageData(480,366,64,36).data;
  if(new Set(new Uint32Array(pixels.buffer)).size<3)throw Error('Missing courses for '+roofMaterial);
 }
 render(documents.plain,{roofProfile:'auto',roofShadows:false});
 const first=documents.plain.project.world.entities[0],t=first.geometry.transform,hole={x:t.x+6*Math.cos(t.rotation)-6*Math.sin(t.rotation),y:t.y+6*Math.sin(t.rotation)+6*Math.cos(t.rotation)},holeColor=pixel(hole.x,hole.y);render(documents.dry);equal(pixel(hole.x,hole.y),holeColor,'Roof filled courtyard hole');render(documents.plain,{roofDetail:false});const image=pixel(-25,-20);render(documents.plain);equal(pixel(-25,-20),image,'Procedural roof covered manual artwork');equal(image,[255,0,0,255],'Manual image reference missing');
 if(render(documents.plain,{lightAngle:45}).png===render(documents.plain,{lightAngle:225}).png)throw Error('Light direction missing');if(render(documents.plain,{lightColor:'#ffffff'}).png===render(documents.plain,{lightColor:'#5599ff'}).png)throw Error('Light tint missing');if(render(documents.plain,{roofShadows:false}).png===render(documents.plain,{roofShadows:true}).png)throw Error('Shadow toggle missing');if(render(documents.plain,{roofMaterial:'tile'}).png===render(documents.plain,{roofMaterial:'slate'}).png)throw Error('Material override missing');
 render(documents.plain);const points=[[-5,5],[26,12],[-25,-20]],samples=points.map(([x,y])=>pixel(x,y)),hits=points.map(([x,y])=>nwPickNativeCandidates(host.view().plan,{x,y},camera));const pan={x:8,y:-5,zoom:7};render(documents.plain,{},pan);equal(points.map(([x,y])=>pixel(x,y,pan)),samples,'Roof moved under pan');render(documents.plain,{roofProfile:'hipped'});equal(points.map(([x,y])=>nwPickNativeCandidates(host.view().plan,{x,y},camera)),hits,'Roof changed physical picking');equal(render(documents.plain,{roofDetail:true},camera,'physical').png,render(documents.plain,{roofDetail:false},camera,'physical').png,'Physical view changed');
 dpr=2;const high=render(documents.plain).png;equal(render(documents.plain).png,high,'DPR2 redraw drift');if(high===render(documents.plain,{roofDetail:false}).png)throw Error('DPR2 roofs missing');dpr=1;render(documents.plain);
 const prior=host.view().document.project,target=prior.world.entities.find(e=>e.geometry.transform.x===-10),review=host.previewMove({targetId:target.id,dx:1,dy:0});host.applyMove(review,review.effects.map(e=>e.id));const moved=host.view().document.project;if(JSON.stringify(moved)===JSON.stringify(prior))throw Error('Move not applied');host.undo();equal(host.view().document.project,prior,'Undo changed world');host.redo();equal(host.view().document.project,moved,'Redo changed world');for(let i=0;i<3;i++){host.open(host.save());equal(host.view().document.project,moved,'Save/Open changed world');}equal(JSON.stringify(documents),source,'Input mutated');
 const timings={warmTechnical:[],warmDetail:[]};for(let i=0;i<3;i++)for(const on of i%2?[true,false]:[false,true]){const r=render(documents.plain,{roofDetail:on});timings[on?'warmDetail':'warmTechnical'].push(r.ms);}render(documents.plain);
 return {profiles:true,rotated:true,fallback:true,holes:true,imagePrecedence:true,lighting:true,shadows:true,worldAnchors:true,highDpr:true,physicalModeExact:true,pickingExact:true,history:true,saveOpen:true,inputExact:true,timings};
}

export async function rcv06Identity(){const files=['src/native/preview-architecture.js','src/native/preview-pitched-roof.js','src/native/preview-roof-craft.js','src/native/preview-scene.js','src/native/preview-export.js','src/native/preview-scatter.js','src/native/preview-ground.js','src/native/preview-app.js','src/native/preview-workspace-controls.js','src/native/engine/preview-renderer.js','src/native/engine/manifest.json','scripts/development/royal-canvas-rcv06.mjs'],rows=[];for(const file of files)rows.push([file,hash(await readFile(resolve(root,file)))]);return {producerSha256:hash(JSON.stringify(rows)),inputSha256:rcv06Fixture().inputSha256};}
export async function rcv06RoofWitness(browser,engine,directory){
 const manifest=await verifyNativePreview(directory),fixture=rcv06Fixture(),identity=await rcv06Identity(),inventory=await currentEngineInventory(),names=new Set(inventory.modules.map(r=>r.name)),native=resolve(root,'src/native'),engineRoot=resolve(native,'engine'),html=await buildNativePreviewGraph(file=>dirname(file)===native&&names.has(basename(file))?resolve(engineRoot,basename(file)):file,async file=>{const source=await readFile(file,'utf8');return file===resolve(native,'preview-app.js')?source+'\nglobalThis.__rcv06Roof = '+rcv06Probe.toString()+';\n':source;}),diagnostic=resolve(directory,'rcv06-diagnostic.html');await writeFile(diagnostic,html);
 const page=await browser.newPage({viewport:{width:1800,height:1100},offline:true}),errors=[],network=[];page.setDefaultTimeout(15000);page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(/^https?:/.test(r.url()))network.push(r.url());});
 try{await page.goto(pathToFileURL(resolve(directory,'mappo-new-world.html')).href+'?layout=full-controls');await page.waitForFunction(()=>document.getElementById('nw-status').textContent==='Native city generated');await page.locator('#nw-all-controls').click();if(!await page.locator('#nw-administration').evaluate(e=>e.open))await page.locator('#nw-administration > summary').click();await page.locator('#nw-open').setInputFiles({name:'roofs.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(fixture.documents.plain))});await page.waitForFunction(()=>document.getElementById('nw-status').textContent==='Native archive opened');const before=await page.evaluate(()=>Mappo.world.getSnapshot()),history=await page.evaluate(()=>Mappo.edit.history());assert(await page.locator('#nw-roof-detail').isChecked());await page.locator('#nw-roof-detail').uncheck();const beforePng=await page.locator('#nw-map').screenshot({path:resolve(directory,'rcv06-'+engine+'-before.png')});await page.locator('#nw-roof-detail').check();const afterPng=await page.locator('#nw-map').screenshot({path:resolve(directory,'rcv06-'+engine+'-after.png')});assert.notEqual(hash(beforePng),hash(afterPng));assert.deepEqual(await page.evaluate(()=>Mappo.world.getSnapshot()),before);assert.deepEqual(await page.evaluate(()=>Mappo.edit.history()),history);
  // The session controls must work in the actual offline build. Compare
  // close zoom against Maximum and exercise tiny roofs on the same input.
  const quality=page.locator('#nw-render-quality'),stats=page.locator('#nw-render-stats');
  assert.equal(await quality.inputValue(),'balanced');
  await page.locator('#nw-render-diagnostics').check();
  const image=()=>page.locator('#nw-map').evaluate(c=>c.toDataURL());
  const close=hash(await image());
  for(const level of ['maximum','performance','balanced']){
   await quality.selectOption(level);assert.equal(hash(await image()),close);
  }
  assert.match(await stats.textContent(),/0 misses/);
  assert.deepEqual(await page.evaluate(()=>Mappo.world.getSnapshot()),before);
  assert.deepEqual(await page.evaluate(()=>Mappo.edit.history()),history);
  const small=structuredClone(fixture.documents.plain);
  small.workspace.view.camera.zoom=.1;
  await page.evaluate(text=>{Mappo.world.importArchive({text,replace:true});},JSON.stringify(small));
  assert.match(await stats.textContent(),/[1-9]\d* simplified/);
  const distant=hash(await image());
  await quality.selectOption('maximum');assert.notEqual(hash(await image()),distant);
  await quality.selectOption('balanced');assert.equal(hash(await image()),distant);
  await page.locator('#nw-display-mode').selectOption('physical');
  const bare=hash(await image());
  await quality.selectOption('maximum');assert.equal(hash(await image()),bare);
  // RCV-11 exports the accepted artistic scene, independently of editor state.
  const png=id=>page.locator('#nw-png-'+id);
  const fingerprint=()=>page.evaluate(()=>{
   const archive=JSON.parse(Mappo.world.exportArchive());delete archive.savedAt;
   return JSON.stringify([archive,Mappo.edit.history()]);
  });
  const accepted=await fingerprint();
  await png('open').click();await png('save:enabled').waitFor({state:'visible'});
  const art=await png('preview').evaluate(c=>c.toDataURL());
  assert.notEqual(hash(art),bare);
  const [file]=await Promise.all([page.waitForEvent('download'),png('save').click()]);
  const bytes=await readFile(await file.path());
  assert.equal(bytes.readUInt32BE(16),1920);assert.equal(bytes.readUInt32BE(20),1080);
  assert.equal(bytes.toString('base64'),art.split(',')[1]);
  await png('width').fill('4096');await png('height').fill('2049');await png('render').click();
  assert(await png('save').isDisabled());assert.match(await png('status').textContent(),/8,388,608/);
  await png('extent').selectOption('view');await png('width').fill('640');await png('height').fill('360');
  await png('render').click();await png('save:enabled').waitFor({state:'visible'});
  assert.match(await png('status').textContent(),/640 × 360/);
  await page.keyboard.press('Escape');await png('dialog').waitFor({state:'hidden'});
  assert.equal(await fingerprint(),accepted);assert.equal(hash(await image()),bare);
  await page.locator('#nw-display-mode').selectOption('artistic');
  await quality.selectOption('performance');
  await png('extent').evaluate(e=>{e.value='city';});
  await png('width').evaluate(e=>{e.value='1920';});await png('height').evaluate(e=>{e.value='1080';});
  await png('open').click();await png('save:enabled').waitFor({state:'visible'});
  assert.equal(hash(await png('preview').evaluate(c=>c.toDataURL())),hash(art));
  await page.evaluate(text=>{Mappo.world.importArchive({text,replace:true});},JSON.stringify(fixture.documents.plain));
  await png('save').click();assert(await png('save').isDisabled());
  assert.match(await png('status').textContent(),/changed/);await png('close').click();
  await page.goto(pathToFileURL(diagnostic).href+'?layout=full-controls');const result=await page.evaluate(d=>globalThis.__rcv06Roof(d),fixture.documents);await page.locator('#rcv06-reference').screenshot({path:resolve(directory,'rcv06-'+engine+'-roof.png')});const receipt={version:1,kind:'royal-canvas-rcv06-roof',...manifest,...identity,engine,runId:process.env.GITHUB_RUN_ID??null,attempt:process.env.GITHUB_RUN_ATTEMPT??null,probeSha256:hash(html),beforeSha256:hash(beforePng),afterSha256:hash(afterPng),toggleAtomic:true,...result,errors,network};verifyRcv06Roof(receipt,{...manifest,...identity,engine,runId:receipt.runId,attempt:receipt.attempt});await writeFile(resolve(directory,'royal-canvas-rcv06-'+engine+'.json'),JSON.stringify(receipt,null,2)+'\n');console.log('RCV06_ROOFS '+engine+' passed');return receipt;
 }finally{await page.close();}
}
export function verifyRcv06Roof(r,e){assert.equal(r.version,1);assert.equal(r.kind,'royal-canvas-rcv06-roof');for(const k of ['source','sha256','bytes','engine','runId','attempt','inputSha256','producerSha256'])assert.equal(r[k],e[k],k);for(const k of ['toggleAtomic','profiles','rotated','fallback','holes','imagePrecedence','lighting','shadows','worldAnchors','highDpr','physicalModeExact','pickingExact','history','saveOpen','inputExact'])assert.equal(r[k],true,k);for(const k of ['probeSha256','beforeSha256','afterSha256'])assert.match(r[k],/^[a-f0-9]{64}$/);assert.notEqual(r.beforeSha256,r.afterSha256);assert.deepEqual(r.errors,[]);assert.deepEqual(r.network,[]);for(const key of ['warmTechnical','warmDetail']){assert.equal(r.timings[key].length,3);assert(r.timings[key].every(t=>Number.isFinite(t)&&t>=0));}return true;}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){const engine=browserArgument(),directory=resolve(root,'artifacts/royal-canvas-rcv06');await mkdir(directory,{recursive:true});await writeNativePreview(directory);const pw=await import('playwright'),browser=await pw.chromium.launch({headless:true});try{await rcv06RoofWitness(browser,engine,directory);}finally{await browser.close();}}
