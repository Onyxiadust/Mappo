import previewBrowser from '../preview-browser.cjs';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
assert.equal(process.argv.length,3,'Expected one historical HTML file');
{
 const browser=await previewBrowser.launch('chromium');
 try{
  const page=await browser.newPage({offline:true,viewport:{width:1440,height:960}});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(pathToFileURL(process.argv[2]).href);
  await page.locator('#nw-add').waitFor({state:'attached'});
  await page.locator('#nw-generation-studio').dispatchEvent('click');
  await page.locator('#earth-decoration-density').waitFor({state:'attached'});
  assert.equal(await page.locator('#earth-decoration-density').count(),1);
  assert.deepEqual(errors,[]);
  console.log(browser.browserType().name(),browser.version(),'mounted the standalone editor and density control');
 }finally{await browser.close()}
}
