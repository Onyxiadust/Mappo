'use strict';
const preview=require('../../scripts/development/preview-browser.cjs');
const {observeNativeBrowser}=require('../../scripts/development/native-browser-runtime.mjs');

// The ROX gate shares the native Chromium installation, including its version.
exports.launch=async engine=>{
  const browser=await preview.launch(engine);
  try{
    observeNativeBrowser(browser);
    return browser;
  }catch(error){
    await browser.close();
    throw error;
  }
};
