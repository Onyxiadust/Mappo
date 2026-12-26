import {firefox,chromium} from 'playwright';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
for(const engine of [firefox,chromium]){
 const browser=await engine.launch({headless:true});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:960}});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(pathToFileURL(process.argv[2]).href);
  await page.locator('#nw-add').waitFor({state:'attached'});
  await page.locator('#nw-generation-studio').dispatchEvent('click');
  await page.locator('#earth-decoration-density').waitFor({state:'attached'});
  assert.equal(await page.locator('#earth-decoration-density').count(),1);
  assert.deepEqual(errors,[]);
  console.log(engine.name(),'mounted the standalone editor and density control');
 }finally{await browser.close()}
}
