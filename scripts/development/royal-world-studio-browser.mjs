import world42 from '../../tests/batch04/world42.cjs';
import {nwReadMountedArchive} from './native-browser-helpers.mjs';
import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {verifyNativePreview} from './native-playable.mjs';
import {nwStudioDefaults,nwCurrentTownContract} from '../../src/native/preview-generation.js';
import {NW_MOUNTAIN_DEFAULTS} from '../../src/native/mountains.js';

export function verifyStudioReceipt(r,id){
 for(const k of ['source','sha256','engine','attempt','runId'])assert.equal(r[k],id[k],k);
 for(const k of ['navigation','routing','preservation','replay'])assert.equal(r[k],true,k);
}
export async function qualifyStudioBrowser(browser,engine,directory){
 const {source,sha256}=await verifyNativePreview(),errors=[];
 const page=await browser.newPage({viewport:{width:1432,height:1000},offline:true});
 page.setDefaultTimeout(150000);
 page.on('pageerror',e=>errors.push(e.message));
 const root=page.locator('#nw-studio'),a=id=>root.locator('#'+id);
 const map=()=>page.evaluate(()=>Mappo.world.getSnapshot().project);
 const show=async key=>{
  await a('studio-'+key).waitFor({state:'visible'});
  assert.equal(await root.locator('.studio-page:visible').count(),1);
  assert.equal(await root.locator('#studio-nav,#studio-domain,[id^="domain-"]').count(),0);
  assert.equal(await a('studio-toggle').count(),0);
 };
 const save=async id=>{
  const [file]=await Promise.all([page.waitForEvent('download'),a(id).click()]);
  return JSON.parse(await readFile(await file.path(),'utf8'));
 };
 const load=async value=>{
  const input=root.locator('.top input[type=file]');
  assert.equal(await input.count(),1);
  await input.setInputFiles({name:'any.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(value))});
 };
 try{
  await page.goto(pathToFileURL(resolve(directory,'mappo-new-world.html')).href);
  await page.waitForFunction(()=>document.getElementById('nw-status').textContent==='Native city generated');
  const feedback=page.locator('#nw-feedback');
  assert.equal(await feedback.textContent(),'Map generated');
  assert.equal(await feedback.getAttribute('data-level'),'success');
  const original=await map();
  // RI-03. Hover follows the same target as selection and cannot intercept it.
  const cursorTip=page.locator('#nw-cursor-tip');
  await page.mouse.move(227,192);
  await cursorTip.waitFor({state:'visible',timeout:5000});
  assert.match(await cursorTip.innerText(),/^Building/);
  assert.match(await cursorTip.innerText(),/overlapping · C to cycle/);
  assert(!await page.locator('#nw-hover').isVisible());
  assert.equal(await cursorTip.evaluate(t=>getComputedStyle(t).pointerEvents),'none');
  await page.mouse.move(832,295);
  await page.waitForFunction(()=>document.getElementById('nw-cursor-tip').innerText.startsWith('Road')&&!document.getElementById('nw-cursor-tip').hidden,null,{timeout:5000});
  await page.mouse.move(8,340);
  assert(!await cursorTip.isVisible());
  assert.deepEqual(await map(),original);
  // RI-02. Read the mounted camera independently of the edit history.
  const cameraView=async()=>(await page.evaluate(nwReadMountedArchive,{cameraOnly:true})).workspace.view.camera;
  const initialView=await cameraView();
  await page.locator('#nw-map').focus();
  await page.keyboard.press('d');
  const shifted=await cameraView();
  assert(shifted.x>initialView.x);
  await page.keyboard.press('[');assert.deepEqual(await cameraView(),initialView);
  await page.keyboard.press(']');assert.deepEqual(await cameraView(),shifted);
  await page.keyboard.press('0');assert.deepEqual(await cameraView(),initialView);
  await page.mouse.dblclick(227,192);
  const focusedView=await cameraView();
  assert(focusedView.zoom>initialView.zoom);
  await page.keyboard.press('0');await page.keyboard.press('f');
  assert.deepEqual(await cameraView(),focusedView);
  await page.keyboard.press('m');
  await page.locator('#nw-overview canvas').click({position:{x:32,y:36}});
  assert.notDeepEqual(await cameraView(),focusedView);
  await page.keyboard.press('[');assert.deepEqual(await cameraView(),focusedView);
  await page.keyboard.press('m');await page.keyboard.press('Escape');
  await page.keyboard.press('0');
  assert.deepEqual(await cameraView(),initialView);
  assert.deepEqual(await map(),original);
  await page.locator('#nw-file').click();
  assert.equal(await page.locator('#nw-file-panel button:visible').count(),3);
  await page.keyboard.press('Escape');
  assert(!await page.locator('#nw-file-panel').isVisible());
  await page.locator('#nw-settings').click();
  assert(await page.locator('#nw-settings-panel #nw-transform-guides').isVisible());
  await page.locator('#nw-preferences summary').click();
  assert(await page.locator('#nw-pref-vertices').isVisible());
  await page.keyboard.press('Escape');
  assert(!await page.locator('#nw-settings-panel').isVisible());
  const infoPanel=page.locator('#nw-map-info-panel');
  await page.locator('#nw-map-info').click();
  assert(await infoPanel.isVisible());
  assert.equal(await infoPanel.locator('.ri-full-status').textContent(),await feedback.textContent());
  assert.equal(await infoPanel.locator('.ri-full-status').isVisible(),await feedback.evaluate(f=>f.scrollWidth>f.clientWidth));
  assert(await infoPanel.locator('#nw-history').isVisible());
  await page.keyboard.press('Escape');
  assert(!await infoPanel.isVisible());
  const actions=page.locator('#nw-review-strip');
  assert(!await actions.isVisible());
  await page.evaluate(()=>Mappo.edit.preview({operation:'translate',targetId:Mappo.world.getEntities('parcel')[0].id,dx:1,dy:0}));
  assert(await actions.locator('#nw-apply').isVisible());
  assert.equal(await feedback.getAttribute('data-level'),'warning');
  await actions.locator('#nw-cancel').click();
  assert(!await actions.isVisible());
  await page.evaluate(()=>{
   try{Mappo.edit.preview({operation:'translate',targetId:Mappo.world.getEntities('parcel')[0].id,dx:99999999,dy:0});}catch{}
  });
  assert(await actions.locator('#nw-blocked-banner').isVisible());
  assert.equal(await feedback.getAttribute('data-level'),'error');
  assert.equal(await feedback.textContent(),'Map unchanged');
  assert(await actions.locator('#nw-copy-error').isVisible());
  assert(JSON.parse(await actions.locator('#nw-failed-request').inputValue()).diagnostic.code);
  assert.equal(await page.locator('#nw-status').getAttribute('data-error'),'true');
  await actions.locator('#nw-diagnostic-technical > summary').click();
  assert(await actions.locator('#nw-diagnostic-message').isVisible());
  await actions.locator('#nw-cancel').click();
  assert(!await actions.isVisible());
  assert.deepEqual(await map(),original);
  // The full map width is available behind the compact Add button.
  const bounds=await page.locator('#nw-map').boundingBox();
  assert(bounds.height>=850&&bounds.x===0&&bounds.width===page.viewportSize().width);
  assert(!await page.locator('header .nw-tools').isVisible());
  assert.equal(await page.locator('.ri-toggle,.ri-find').count(),0);
  const addMenu=page.locator('#nw-add-menu'),addTrigger=page.getByRole('button',{name:'Add to map',exact:true});
  assert((await addTrigger.boundingBox()).width>=44);
  await addTrigger.click();
  assert.equal(await addMenu.locator('section button').count(),9);
  assert.equal(await addMenu.locator('#nw-add-path,#nw-add-junction').count(),0);
  await addMenu.locator('#nw-add-building-functional').hover();
  assert.match(await addMenu.locator('p').innerText(),/road access/);
  await page.keyboard.press('Escape');
  assert(!await addMenu.isVisible());
  await addTrigger.click();
  await addMenu.locator('#nw-add-parcel').click();
  const repeatPlacement=page.locator('#nw-keep-placing');
  assert(!await repeatPlacement.isChecked());
  await repeatPlacement.check();
  await page.keyboard.press('r');
  await page.keyboard.press('Shift+r');
  assert.equal(await page.locator('#nw-insert-angle').inputValue(),'105');
  assert.match(await page.locator('#nw-preview-label').textContent(),/LIVE.*insert parcel/);
  await page.keyboard.press('Escape');
  assert.deepEqual(await map(),original);
  await addTrigger.click();
  await addMenu.locator('#nw-add-building').click();
  assert(!await repeatPlacement.isChecked());
  assert.equal(await page.locator('#nw-insert-angle').inputValue(),'0');
  await page.mouse.move(832,295);
  await page.locator('#nw-placement-tip[data-state=invalid]').waitFor();
  assert.doesNotMatch(await page.locator('#nw-placement-tip').innerText(),/Native |verified coordinated|corridor|candidate|world relationships/i);
  await page.mouse.click(832,295);
  assert.deepEqual(await map(),original);
  await page.mouse.move(1322,475);
  await page.locator('#nw-placement-tip[data-state=valid]').waitFor();
  await page.keyboard.press('Escape');
  assert(!await page.locator('#nw-placement-tip').isVisible());
  assert.deepEqual(await map(),original);
  const card=page.locator('#nw-editor-card');
  assert(!await card.isVisible());
  const checkVertexCard=async()=>{
   const title=card.locator('#nw-card-title'),name=await title.innerText();
   const position=await card.boundingBox();
   for(const [key,mode] of [['v','points'],['Escape','off'],['v','points'],['v','off']]){
    await page.keyboard.press(key);
    assert.equal(await page.locator('#nw-vertex-mode').inputValue(),mode);
    if(name==='Road'){
     const plus=page.locator('#nw-edge-plus');
     if(mode==='off')assert(!await plus.isVisible());
     await page.mouse.move(822,300);
     await page.mouse.move(832,295);
     await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))));
     assert.equal(await plus.isVisible(),mode==='points');
    }
    assert(await card.isVisible());
    assert.equal(await title.innerText(),name);
    assert.deepEqual(await card.boundingBox(),position);
   }
  };
  // Right-click menus omit the same commands for empty ground and selected objects.
  const menu=page.locator('#nw-context-menu');
  for(const [x,y,kind] of [[1422,480,'No selection'],[227,192,'building'],[66,235,'region'],[54,235,'settlement'],[832,295,'road'],[367,245,'parcel']]){
   await page.mouse.click(x,y,{button:'right'});
   assert(await menu.isVisible());
   assert.equal(await page.locator('#nw-selected-kind').textContent(),kind);
   const offered=id=>menu.locator('#nw-context-'+id).isVisible();
   assert.equal(await offered('edit-settlement-boundary'),kind==='settlement');
   assert.equal(await offered('split-road-context'),kind==='road');
   assert.equal(await offered('insert'),!['building','road'].includes(kind));
   assert.equal(await offered('property'),['building','parcel'].includes(kind));
   for(const id of ['groups','land','workspace','api-playground','related','retire','road-shape','protections'])
    assert.equal(await menu.locator('#nw-context-'+id).count(),0);
   assert(await menu.locator('#nw-context-fit').isVisible());
   await page.keyboard.press('Escape');
  }
  // A continuous width drag is transient until release, then one Undo restores
  // the road and all access paths. No review button or demo selection on load.
  await page.mouse.click(832,295);
  assert.equal(await card.locator('#nw-card-title').innerText(),'Road');
  await checkVertexCard();
  assert(!await card.getByText('Review width',{exact:true}).isVisible());
  const slider=card.getByRole('slider',{name:'Road width in metres'});
  const bar=await slider.boundingBox(),middle=bar.y+bar.height/2;
  const beforeWidth=Number(await slider.inputValue());
  await page.mouse.move(bar.x+bar.width*.25,middle);await page.mouse.down();
  await page.mouse.move(bar.x+bar.width*.36,middle,{steps:5});
  const chosenWidth=Number(await slider.inputValue());
  assert(chosenWidth>beforeWidth);assert.deepEqual(await map(),original);
  await page.mouse.up();
  assert(await card.isVisible());assert(await page.locator('#nw-apply').isDisabled());
  assert.equal(Number(await page.locator('#nw-road-edit-width').inputValue()),chosenWidth);
  assert.notDeepEqual(await map(),original);
  await card.locator('.rfoot button').click();
  assert(await card.getByRole('button',{name:'Review deletion'}).isEnabled());
  await page.keyboard.press('Escape');await page.locator('#nw-undo').click();
  assert.deepEqual(await map(),original);
  // The first building in the default city, at the fixed viewport above.
  await page.mouse.click(227,192);
  assert.equal(await card.locator('#nw-card-title').innerText(),'Building');
  await checkVertexCard();
  const buildingHeight=card.locator('#nw-building-height-range');
  assert(await buildingHeight.isVisible());
  assert(!await card.locator('#nw-building-height-review').isVisible());
  const physicalHeight=card.locator('#nw-physical-height-range');
  assert(!await physicalHeight.isVisible());
  const appearance=()=>page.evaluate(()=>Mappo.world.getSnapshot().canvas);
  const priorCanvas=await appearance(),target=await page.locator('#nw-selected-id').textContent();
  await buildingHeight.fill('12.5');
  assert.equal(await buildingHeight.inputValue(),'12.5');
  assert.deepEqual(await map(),original);
  const visualCanvas=await appearance();
  assert.equal(visualCanvas.objects.find(o=>o.targetId===target).settings.roof.visualHeightMetres,12.5);
  // Hover changes only the drawn roof. Accepted choices use one history entry each.
  const roofChoice=name=>card.getByRole('button',{name,exact:true});
  const roofValues=async()=>(await appearance()).objects.find(o=>o.targetId===target).settings.roof;
  for(const name of ['Gabled','Slate','Moss']){
   const prior=await appearance();
   await roofChoice(name).hover();
   assert.deepEqual(await appearance(),prior);
   await roofChoice(name).click();
   assert.equal(await roofChoice(name).getAttribute('aria-pressed'),'true');
  }
  assert.deepEqual(await roofValues(),{profile:'gabled',material:'slate',color:'#557765ff',visualHeightMetres:12.5});
  const roofPicker=card.getByLabel('Custom roof color',{exact:true});
  await roofPicker.evaluate(e=>{e.value='#245782';e.dispatchEvent(new Event('input',{bubbles:true}));});
  assert.equal((await roofValues()).color,'#557765ff');
  await roofPicker.dispatchEvent('change');
  assert.equal((await roofValues()).color,'#245782ff');
  await roofChoice('Reset').click();
  assert.deepEqual(await roofValues(),{profile:'gabled',material:'slate',visualHeightMetres:12.5});
  assert.deepEqual(await map(),original);
  for(let i=0;i<5;i++)await page.locator('#nw-undo').click();
  assert.deepEqual(await appearance(),visualCanvas);
  if(!await card.isVisible())await page.mouse.click(227,192);
  assert(await page.locator('#nw-apply').isDisabled());
  await card.locator('.q-foot button').first().click();
  assert(await physicalHeight.isVisible());
  await physicalHeight.fill('10.5');
  assert.equal((await map()).world.entities.find(e=>e.id===target).payload.height,10.5);
  assert.deepEqual(await appearance(),visualCanvas);
  await page.locator('#nw-undo').click();assert.deepEqual(await map(),original);
  assert.deepEqual(await appearance(),visualCanvas);
  await page.locator('#nw-undo').click();assert.deepEqual(await appearance(),priorCanvas);
  await page.mouse.click(227,192);
  await card.locator('.q-foot button').first().click();
  await card.getByRole('button',{name:'All controls'}).click();
  assert(await card.locator('#nw-building-height-review').isVisible());
  await card.locator('.q-back').click();
  assert(await buildingHeight.isVisible());
  await page.keyboard.press('Escape');assert(!await card.isVisible());
  await page.mouse.click(227,192);await card.locator('#nw-card-close').click();
  assert(!await card.isVisible());
  // A click near the left of the second parcel used to hide its right side.
  await page.mouse.click(367,245);
  assert.equal(await card.locator('#nw-card-title').innerText(),'Parcel');
  assert(await card.getByRole('button',{name:'Edit boundary'}).isVisible());
  assert.equal(await card.getByRole('slider',{name:'Size in percent'}).count(),0);
  assert(!(await card.innerText()).includes('Size'));
  assert(await card.getByRole('button',{name:'Survey property'}).isVisible());
  await checkVertexCard();
  const popup=await card.boundingBox();
  assert(popup.x>=504||popup.x+popup.width<=340||popup.y>=279||popup.y+popup.height<=132);
  await page.keyboard.press('Escape');
  // A region wins inside the settlement. Its exposed outer boundary still selects the settlement.
  await page.mouse.click(66,235);
  assert.equal(await card.locator('#nw-card-title').innerText(),'Region');
  await page.keyboard.press('Escape');
  await page.mouse.click(1422,480);
  assert(!await card.isVisible());
  await page.mouse.click(54,235);
  assert.equal(await card.locator('#nw-card-title').innerText(),'Settlement');
  assert(!(await card.innerText()).includes('Size'));
  assert(await card.getByRole('button',{name:'Edit boundary'}).isVisible());
  // RCH-04. A live palette drag changes no accepted data until release.
  const colorPage=card.locator('.q-palette'),colorMode=name=>colorPage.getByRole('button',{name,exact:true});
  await card.locator('[data-character=color]').click();
  assert.equal(await colorMode('Inherit').getAttribute('aria-pressed'),'true');
  assert.equal(await colorPage.getByRole('slider').count(),0);
  await colorMode('Weighted').click();
  const mix=await appearance(),weight=colorPage.getByRole('slider').first();
  assert.equal(await weight.inputValue(),'50');
  await weight.evaluate(e=>{e.value=75;e.dispatchEvent(new Event('input',{bubbles:true}));});
  assert.deepEqual(await appearance(),mix);
  await weight.dispatchEvent('change');
  assert.equal(await weight.inputValue(),'75');
  assert.notDeepEqual(await appearance(),mix);
  await page.locator('#nw-undo').click();
  assert.deepEqual(await appearance(),mix);
  await colorMode('Inherit').click();
  assert.deepEqual(await appearance(),priorCanvas);
  assert.deepEqual(await map(),original);
  await colorMode('Back to settlement').click();
  // RCH-05. Named choices are independent. Weights only appear on request.
  for(const [key,choice,n] of [['profile','Hipped',3],['material','Stone',4]]){
   await card.locator('[data-character='+key+']').click();
   await colorMode('Uniform').click();
   assert.equal(await colorPage.getByRole('slider').count(),0);
   const state=await appearance();
   await colorMode(choice).hover();
   assert.deepEqual(await appearance(),state);
   await colorMode(choice).click();
   const rows=(await appearance()).objects[0].settings.character;
   assert.deepEqual(rows[key],[{value:choice.toLowerCase()}]);
   await colorMode('Weighted').click();
   assert.equal(await colorPage.getByRole('slider').count(),n);
   const slider=colorPage.getByRole('slider',{name:choice+' weight'});
   await slider.fill('85');
   assert.equal(await slider.inputValue(),'85');
   assert.deepEqual(await map(),original);
   await colorMode('Inherit').click();
   assert.deepEqual(await appearance(),priorCanvas);
   await colorMode('Back to settlement').click();
  }
  // RCH-06. Only visual height is varied. One release is one Undo.
  await card.locator('[data-character=visualHeightMetres]').click();
  assert.equal(await colorPage.getByRole('slider').count(),0);
  await colorMode('Uniform').click();
  assert.equal(await colorPage.getByRole('slider').count(),1);
  await colorMode('Varied').click();
  const skyline=card.locator('#nw-character-height'),variation=card.locator('#nw-character-variation');
  await variation.fill('3');
  const priorSkyline=await appearance();
  await skyline.evaluate(e=>{e.value='29';e.dispatchEvent(new Event('input',{bubbles:true}));});
  assert.equal(await variation.inputValue(),'1');
  assert.deepEqual(await appearance(),priorSkyline);
  await skyline.dispatchEvent('change');
  assert.deepEqual((await appearance()).objects[0].settings.character.visualHeightMetres,{value:29,variation:1});
  assert.deepEqual(await map(),original);
  await page.locator('#nw-undo').click();
  assert.deepEqual(await appearance(),priorSkyline);
  await colorMode('Inherit').click();
  assert.deepEqual(await appearance(),priorCanvas);
  await colorMode('Back to settlement').click();
  // RCH-07. Back returns to the selected row. Inherit all is one cosmetic edit.
  assert.equal(await card.locator('[data-character]').count(),4);
  await card.locator('[data-character=profile]').click();
  await colorMode('Uniform').click();
  await page.keyboard.press('Escape');
  assert(await card.locator('[data-character=profile]').evaluate(e=>e===document.activeElement));
  await card.locator('[data-character=material]').click();
  await colorMode('Uniform').click();
  await colorMode('Back to settlement').click();
  const styled=await appearance();
  await card.getByRole('button',{name:'Inherit all'}).click();
  assert.deepEqual(await appearance(),priorCanvas);
  await page.locator('#nw-undo').click();
  assert.deepEqual(await appearance(),styled);
  await page.locator('#nw-redo').click();
  assert.deepEqual(await appearance(),priorCanvas);
  assert.deepEqual(await map(),original);
  const outline=project=>project.world.entities.find(e=>e.kind==='settlement').geometry.polygons[0].outer;
  await page.mouse.move(54,320);
  await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))));
  assert(!await page.locator('#nw-edge-plus').isVisible());
  await page.locator('#nw-map').focus();
  await page.keyboard.press('v');
  await page.mouse.move(54,322);
  await page.mouse.move(54,320);
  await page.locator('#nw-edge-plus').waitFor({state:'visible',timeout:5000});
  await page.mouse.click(54,320);
  const added=await map();
  assert.equal(outline(added).length,outline(original).length+1);
  assert.equal(await page.locator('#nw-vertex-mode').inputValue(),'points');
  await page.keyboard.press('Escape');
  await page.locator('#nw-undo').click();assert.deepEqual(await map(),original);
  await page.locator('#nw-redo').click();assert.deepEqual(await map(),added);
  await page.locator('#nw-undo').click();
  // RCH-08. A region only exposes influence when it has a local choice.
  assert.equal(await card.locator('#nw-region-influence').count(),0);
  await page.evaluate(()=>{
   const region=Mappo.world.getSnapshot().project.world.entities.find(e=>e.kind==='region');
   const list=document.getElementById('nw-entity');
   list.value=region.id;list.dispatchEvent(new Event('change',{bubbles:true}));
   document.getElementById('nw-show-selection').click();
  });
  const influence=card.locator('#nw-region-influence');
  assert.equal(await influence.count(),0);
  await card.locator('[data-character=profile]').click();
  await colorMode('Uniform').click();
  await colorMode('Back to region').click();
  assert.equal(await influence.inputValue(),'100');
  const fullRegion=await appearance();
  await influence.evaluate(e=>{e.value='50';e.dispatchEvent(new Event('input',{bubbles:true}));});
  assert.deepEqual(await appearance(),fullRegion);
  assert.equal(await card.locator('.q-influence small').innerText(),'6 of 12');
  await influence.dispatchEvent('change');
  assert.equal((await appearance()).objects[0].settings.character.influence,50);
  await influence.fill('0');
  assert.equal((await appearance()).objects[0].settings.character.influence,0);
  await page.locator('#nw-undo').click();
  assert.equal(await influence.inputValue(),'50');
  // RCH-09 preserves regional influence and applies a whole look in one edit.
  await card.locator('.q-presets').click();
  const previousLook=await appearance();
  await colorMode('Old Town').hover();
  assert.deepEqual(await appearance(),previousLook);
  await colorMode('Old Town').click();
  const oldTown=await appearance();
  assert.equal(oldTown.objects[0].settings.character.influence,50);
  assert.equal(oldTown.objects[0].settings.character.visualHeightMetres.value,7);
  await colorMode('Randomize').click();
  assert.equal((await appearance()).objects[0].settings.character.influence,50);
  assert.deepEqual(await map(),original);
  await page.locator('#nw-undo').click();
  assert.deepEqual(await appearance(),oldTown);
  await colorMode('Back to region').click();
  await card.getByRole('button',{name:'Inherit all'}).click();
  assert.equal(await influence.count(),0);
  assert.deepEqual(await appearance(),priorCanvas);
  assert.deepEqual(await map(),original);
  await page.keyboard.press('Escape');
  // Compare the underlying measurement command with the visible context action.
  await page.locator('#nw-tool-measure').evaluate(button=>button.click());
  const ruler=page.locator('#nw-distance'),survey=page.locator('#nw-survey-result');
  assert(!await card.isVisible());
  assert.match(await ruler.innerText(),/Click start point/);
  await page.mouse.click(400,310);
  assert.match(await ruler.innerText(),/Click end point/);
  await page.mouse.click(820,505);
  const measured=await survey.textContent();
  assert.match(measured,/Length: [0-9.]+ m/);
  await page.keyboard.press('Escape');
  assert(!await ruler.isVisible());
  // The menu command must use the map origin, even when its button is elsewhere.
  await page.mouse.click(400,310,{button:'right'});
  await menu.locator('#nw-context-measure').click();
  assert(!await card.isVisible());
  assert.match(await ruler.innerText(),/Click end point/);
  await page.mouse.click(820,505);
  assert.equal(await survey.textContent(),measured);
  await page.keyboard.press('Escape');
  assert(!await ruler.isVisible());
  await page.setViewportSize({width:1600,height:1000});
  assert.deepEqual(await map(),original);
  await page.locator('#nw-generation-studio').click();await show('earth');
  const openingSeed=await a('earth-seed').inputValue();
  await load(JSON.parse(world42.buffer.toString()));
  const world=await save('earth-save');assert.equal(world.formatVersion,28);
  assert.equal(await a('earth-build').inputValue(),'5');
  // Test the Studio preview before acceptance. The seed 42 stable and the
  // second settlement are distinct targets on the 1200 x 960 default map.
  const preview=a('earth-map'),selection=a('earth-selection');
  const at=async(x,y)=>{
   if(await a('earth-local-close').isVisible())await a('earth-local-close').click();
   await a('earth-fit').click();
   const box=await preview.boundingBox(),{width,height}=await preview.evaluate(c=>({width:c.width,height:c.height}));
   const scale=Math.min((width-64)/1200,(height-64)/960);
   const px=box.x+box.width*(.5+x*scale/width),py=box.y+box.height*(.5-y*scale/height);
   await page.mouse.move(px,py);
   assert(await selection.isVisible());
   await page.mouse.click(px,py);
  };
  await at(70,-382);
  assert.match(await selection.textContent(),/^Selected · Building /);
  await at(85,-366);
  assert.match(await selection.textContent(),/^Selected · Settlement 2 /);
  assert.equal(await a('earth-local-title').innerText(),'Settlement 2');
  assert.deepEqual(await map(),original);
  // RGEO-25: compare the artwork without selection handles or panel text.
  const pixels=async()=>{
   await a('earth-map:not([aria-busy])').waitFor({state:'visible',timeout:60000});
   return preview.evaluate(c=>c.toDataURL());
  };
  const overviewView=async()=>{
   if(await a('earth-local-close').isVisible())await a('earth-local-close').click();
   await a('earth-fit').click();
  };
  const checked=async()=>{
   const apply=a('earth-local-apply');
   await apply.filter({hasText:'Apply preview'}).waitFor({state:'visible'});
   assert(await apply.isEnabled());
   assert.match(await a('earth-local-status').innerText(),/Proposed · Not applied/);
  };
  const before=await pixels();
  const stageQuarter=async()=>{
   await a('earth-local-density').fill('25');
   await checked();
   assert.match(await selection.innerText(),/^Proposed/);
   assert(await a('earth-undo-boundary').isHidden());
   assert(await pixels()!==before);
  };
  // Start a road rebuild, cancel it with newer input, and verify that the
  // latest density is the only proposal presented. Keep keyboard control.
  const density=a('earth-local-density'),roads=a('earth-local-roads');
  await roads.fill('80');
  assert(await a('earth-local-apply').isDisabled());
  await a('earth-progress').waitFor({state:'visible'});
  await roads.fill('50');
  await density.focus();
  await density.fill('70');
  await stageQuarter();
  assert.equal(await density.inputValue(),'25');
  assert(await density.evaluate(el=>el.getRootNode().activeElement===el));
  await a('earth-local-discard').click();
  assert(await a('earth-undo-boundary').isHidden());
  assert(await pixels()===before);
  await roads.fill('75');
  await a('earth-local-discard').click();
  assert.equal(await roads.inputValue(),'50');
  await stageQuarter();
  await page.keyboard.press('Escape');
  assert(await root.isVisible()&&await a('earth-local-card').isHidden());
  assert(await pixels()===before);
  await overviewView();
  await at(85,-366);
  await stageQuarter();
  const staged=await pixels();
  await a('earth-local-apply').click();
  assert(await pixels()===staged);
  await a('earth-undo-boundary').click();
  assert(await pixels()===before);
  assert(await a('earth-undo-boundary').isHidden());
  assert.deepEqual(await map(),original);
  await overviewView();
  assert.match(await selection.textContent(),/^Selected · Settlement 2 /);
  // RGEO-27/28: each panel starts from the applied draft and accepts only
  // the latest slider value. Compare, discard, replay, apply and undo.
  for(const [kind,x,y,field,value] of [
   ['forest',-50,325,'density','15'],['lake',-335,-320,'size','82'],
   ['river',510,141,'width','92'],['road',347,-321,'width','4']
  ]){
   await at(x,y);
   assert(await a('earth-'+kind+'-fields').isVisible());
   const initial=await pixels(),slider=a('earth-'+kind+'-'+field);
   const originalValue=await slider.inputValue();
   const update=async()=>{
    await slider.focus();
    await slider.fill(kind==='road'?'6':'65');
    await slider.fill(value);
    await checked();
    assert(await slider.evaluate(el=>el.getRootNode().activeElement===el));
    assert(await a('earth-undo-boundary').isHidden());
    assert.equal(Number(await slider.inputValue()),Number(value));
    return pixels();
   };
   if(kind==='road'){
    await slider.fill('24');
    await a('earth-local-status').filter({hasText:/Preview unavailable/}).waitFor({state:'visible',timeout:15000});
    assert(await a('earth-local-apply').isDisabled());
    assert(await pixels()===initial);
   }
   const proposed=await update();
   assert(proposed!==initial);
   await a('earth-local-discard').click();
   assert(await pixels()===initial);
   assert.equal(await slider.inputValue(),originalValue);
   assert(await update()===proposed);
   await a('earth-local-apply').click();
   assert(await pixels()===proposed);
   await a('earth-undo-boundary').click();
   assert(await pixels()===initial);
   assert(await a('earth-undo-boundary').isHidden());
   assert.deepEqual(await map(),original);
   await overviewView();
  }
  // RGEO-29: stack edits in one draft. Each automatic preview can reuse
  // its exact previous result without starting a second generation job.
  const network=[
   ['local-density',85,-366,25],['forest-density',-50,325,15],
   ['lake-size',-335,-320,82],['road-width',347,-321,4],['river-width',510,141,92]
  ];
  // Compare the same full-world projection after the worker refines it.
  // Fit may reuse the initial overview, rendered before local edits.
  const fullWorld=async()=>{
   await overviewView();
   await a('earth-out').click();
   await preview.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
   await a('earth-motion[hidden]').waitFor({state:'attached'});
   return pixels();
  };
  const overview=await fullWorld();
  for(const [control,x,y,value] of network){
   await at(x,y);
   const field=a('earth-'+control),start=await field.inputValue();
   await field.fill(String(value));
   await checked();
   const result=await pixels();
   await field.fill(start);
   assert.notEqual(await a('earth-local-apply').textContent(),'Apply preview');
   const reused=await field.evaluate((el,v)=>{
    el.value=v;
    el.dispatchEvent(new Event('input',{bubbles:true}));
    return el.getRootNode().getElementById('earth-local-apply').textContent==='Apply preview';
   },value);
   assert(reused,control+' should reuse its last checked layout');
   assert(await pixels()===result);
   await a('earth-local-apply').click();
   assert(await pixels()===result);
   await overviewView();
  }
  assert(await fullWorld()!==overview);
  for(const [control,x,y,value] of network){
   await at(x,y);
   assert.equal(Number(await a('earth-'+control).inputValue()),value);
   await overviewView();
  }
  for(const _ of network)await a('earth-undo-boundary').click();
  assert(await a('earth-undo-boundary').isHidden());
  assert(await fullWorld()===overview);
  assert.deepEqual(await map(),original);
  assert.equal(await a('earth-build').locator('option').count(),6);
  for(const [width,height] of [[1600,900],[1366,768]]){
   await page.setViewportSize({width,height});
   assert(await a('earth-setup').evaluate(({parentNode:p})=>p.scrollHeight<=p.clientHeight&&p.scrollWidth<=p.clientWidth));
  }
  for(const key of ['world','terrain','water','nature','civilization','seeds']){
   await a('earth-open-'+key).click();
   assert(await a('earth-page-'+key).isVisible());
   assert(await a('earth-quick').evaluate(el=>el.getRootNode().activeElement===el));
   await a('earth-quick').click();
   assert(await a('earth-open-'+key).evaluate(el=>el.getRootNode().activeElement===el));
  }
  assert(await a('earth-setup').isVisible()&&await a('earth-map').isVisible());
  assert.equal(await a('earth-quick').textContent(),'Back');
  assert.equal(await a('earth-water').locator('input:checked').count(),3);
  const originalForm=await a('earth-form').inputValue();
  await a('earth-form').click();
  await a('studio-options').getByText('Branching valleys',{exact:true}).hover();
  assert.match(await a('studio-meaning').innerText(),/Side valleys/);
  assert.equal(await a('earth-form').inputValue(),originalForm);
  await page.keyboard.press('Escape');
  assert(await a('studio-options').isHidden());
  await a('earth-build').hover();
  await a('studio-tip').waitFor({state:'visible'});
  assert.match(await a('studio-tip').innerText(),/Earlier layers/);
  await page.keyboard.press('Escape');await show('earth');
  await a('earth-build').selectOption('0');
  await a('earth-open-terrain').click();
  await a('earth-tune-relief').locator('summary').click();
  const peaks=a('earth-tune-peaks');
  await peaks.press('ArrowRight');
  assert.equal(await peaks.inputValue(),'5');
  const tuned=await save('earth-save');
  assert.equal(tuned.formatVersion,30);assert.deepEqual(tuned.adjustments,{peaks:5});
  await load(tuned);await show('earth');
  assert.deepEqual(await save('earth-save'),tuned);
  assert.equal(await peaks.inputValue(),'5');
  await a('earth-open-terrain').click();
  await a('earth-tune-relief').evaluate(el=>el.open=true);
  await a('earth-default-relief').click();
  assert.equal(await peaks.inputValue(),'0');
  assert.equal((await save('earth-save')).formatVersion,tuned.tuningBase);
  await a('earth-reset').click();
  assert.deepEqual(await save('earth-save'),tuned);
  await load(world);await show('earth');
  await a('earth-build').selectOption('0');
  await a('earth-form').selectOption('flat');
  assert(await a('earth-tune-relief').evaluate(el=>el.hidden));
  await a('earth-open-terrain').click();
  await a('studio-help-toggle').click();
  assert.match(await a('studio-help').innerText(),/other than Flat/);
  await page.keyboard.press('Escape');
  assert(await a('studio-help').isHidden());
  await a('earth-reset').click();
  await a('earth-in').click();await a('earth-fit').click();
  assert.deepEqual(await save('earth-save'),world);
  assert.equal(await a('earth-open-advanced').count(),0);
  await a('earth-open-seeds').click();
  await a('earth-seed').focus();
  assert(await a('earth-seed').evaluate(el=>el.getRootNode().activeElement===el));
  await page.screenshot({path:resolve(directory,'studio-'+engine+'.png')});
  const town={...nwCurrentTownContract().presets.village,name:'Stone Orchard',seed:736};
  assert.equal(await a('studio-earth').getAttribute('aria-label'),'World');
  for(const id of ['studio-town','earth-back','earth-town-copy','town-sections'])assert.equal(await a(id).count(),0);
  // Terrain-only imports must never switch the user to a hidden editor.
  await load(tuned);
  const terrainOnly=await save('earth-save');
  await load(town);await a('studio-feedback').waitFor({state:'visible'});
  assert.match(await a('studio-feedback').innerText(),/Could not open this preset/);
  assert.deepEqual(await save('earth-save'),terrainOnly);
  await load({...world,regionPlan:{...world.regionPlan,count:1}});
  const base=await save('earth-save');
  await load(town);await show('earth');
  const profiled=await save('earth-save');
  assert.deepEqual(profiled,{...base,regionPlan:{...base.regionPlan,town}});
  await a('earth-open-civilization').click();
  assert.equal(await a('earth-town-mode').inputValue(),'copy');
  await a('earth-town-mode').selectOption('living');
  assert.equal((await save('earth-save')).regionPlan.town,'living');
  await a('earth-town-mode').selectOption('auto');
  assert.equal((await save('earth-save')).regionPlan.town,'auto');
  await load(profiled);assert.deepEqual(await save('earth-save'),profiled);
  const terrain={...NW_MOUNTAIN_DEFAULTS,seed:89};
  for(const retired of [terrain,nwStudioDefaults()]){
   await load(retired);await a('studio-feedback').waitFor({state:'visible'});
   assert.match(await a('studio-feedback').innerText(),/Could not open this preset/);
   await show('earth');assert.deepEqual(await save('earth-save'),profiled);
  }
  assert.equal(await a('studio-terrain').count(),0);
  await a('studio-help-toggle').click();
  assert.match(await a('studio-help').innerText(),/World help/);
  await a('studio-help-close').click();
  assert.deepEqual(await map(),original);
  await load(world);await show('earth');assert.deepEqual(await save('earth-save'),world);
  await load({...world,formatVersion:999});await a('studio-feedback').waitFor({state:'visible'});
  assert.deepEqual(await save('earth-save'),world);
  await a('earth-close').click();await root.waitFor({state:'hidden'});
  await page.locator('#nw-generation-studio').click();await show('earth');
  assert.notEqual(await a('earth-seed').inputValue(),openingSeed);
  await load(world);assert.deepEqual(await save('earth-save'),world);
  await a('earth-close').click();assert.deepEqual(await map(),original);
  assert.deepEqual(errors,[]);
  const r={source,sha256,engine,runId:process.env.GITHUB_RUN_ID,attempt:process.env.GITHUB_RUN_ATTEMPT,
   navigation:true,routing:true,preservation:true,replay:true};
  await writeFile(resolve(directory,'world-studio-'+engine+'.json'),JSON.stringify(r));
  return r;
 }finally{await page.close();}
}
