'use strict';
// Shared by current checks and maintained historical replay drivers.
// Validate the caller's selection before loading Playwright or launching a process.
const {requireSupportedBrowser,chromiumExecutable}=require('./native-browser-policy.mjs');

function requireIdentity(engine,version){
 requireSupportedBrowser(engine);
 if(typeof version!=='string'||!/^\d+(?:\.\d+){3}$/.test(version))throw Error('Expected a full Chromium version');
}

async function launch(engine,{softwareCanvas=false}={}){
 const name=requireSupportedBrowser(engine);
 const executablePath=chromiumExecutable(process.env.CHROMIUM);
 const {chromium}=require('playwright');
 const args=softwareCanvas?['--disable-accelerated-2d-canvas']:[];
 const browser=await chromium.launch({executablePath,headless:true,args});
 try{
  requireIdentity(browser.browserType().name(),browser.version());
  if(browser.browserType().name()!==name)throw Error('Browser selection changed');
 }catch(error){
  await browser.close();
  throw error;
 }
 return browser;
}

module.exports={launch,requireIdentity};
