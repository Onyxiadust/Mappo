'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {createHash}=require('node:crypto');
const {currentPreview}=require('../../scripts/development/current-preview.cjs');
const playwright=require('playwright');

// Follow the reviewed preview selector when a later milestone takes over.
// Validate independently even when the test runs outside the CI driver.
async function launch(engine,file){
 assert(['firefox','chromium'].includes(engine),'Expected firefox or chromium');
 const {milestone,reference}=currentPreview();
 const bytes=fs.readFileSync(file);
 assert.equal(bytes.length,reference.bytes,'Unexpected editor size');
 assert.equal(createHash('sha256').update(bytes).digest('hex'),reference.sha256,'Unexpected editor digest');
 const options=engine==='chromium'&&process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{};
 const browser=await playwright[engine].launch(options);
 console.log('Testing',milestone,reference.sha256,engine,browser.version());
 return {browser,milestone};
}
module.exports={launch};
