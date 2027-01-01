'use strict';
// Run the original behavioral scripts against an independently pinned ROX file.
// The original test programs, including their assertions, are read verbatim.
// The supplied test launcher selects a candidate for each offline navigation.
const fs=require('node:fs');
const path=require('node:path');
const {createHash}=require('node:crypto');
const {createRequire}=require('node:module');
const url=require('node:url');
const vm=require('node:vm');
const assert=require('node:assert/strict');
const previewBrowser=require('./browser.cjs');
const pin=require('../../rox/trial-lock.json').trial;

const [test,engine,mode,file,expected,map,...other]=process.argv.slice(2);
assert.equal(other.length,0);
const relativeTest={
  studio:'rst14c/studio',diagnostics:'rst14c/diagnostics',
  rdg06b:'rdg06b/browser',rdg07:'rdg07/browser',rl10:'rl10/recovery'
};
assert(Object.hasOwn(relativeTest,test));
assert.equal(engine,'chromium','Chromium is required');
assert(['js','rust','fallback'].includes(mode));
assert.match(expected,/^[0-9a-f]{64}$/);
assert.equal(expected,pin.sha256);
const html=path.resolve(file);
const raw=fs.readFileSync(path.join(path.dirname(html),'receipt.json'));
assert.equal(createHash('sha256').update(raw).digest('hex'),pin.receipt);
const receipt=JSON.parse(raw);
const bytes=fs.readFileSync(html);
assert.equal(bytes.length,receipt.bytes);
assert.equal(receipt.sha256,expected);
assert.equal(createHash('sha256').update(bytes).digest('hex'),expected);
assert.equal(receipt.milestone,'ROX-01');
assert(receipt.native.rox.providers>0);
const sourceFile=path.resolve(__dirname,'../'+relativeTest[test]+'.cjs');
const program=fs.readFileSync(sourceFile,'utf8');
const requireOriginal=createRequire(sourceFile);
const link=url.pathToFileURL(html);
const seen=new WeakSet();
let visited=0;
process.once('exit',code=>{
  if(!code&&!visited){
    console.error('No verified candidate navigation for',test,mode);
    process.exitCode=1;
  }
});
function selectMode(owner){
  const newPage=owner.newPage.bind(owner);
  owner.newPage=async (...options)=>{
    const page=await newPage(...options);
    if(seen.has(page))return page;
    seen.add(page);
    const goto=page.goto.bind(page);
    page.goto=async(destination,navOptions)=>{
      const requested=new URL(destination);
      assert.equal(requested.protocol,'file:');
      assert.equal(requested.pathname,link.pathname);
      // Add the fragment after the script has supplied any query such as
      // ?fixtures. This is a fresh navigation, not a same-page hash change.
      requested.hash='rox='+mode;
      const response=await goto(requested.href,navOptions);
      await page.waitForFunction(()=>globalThis.__ROX?.stats);
      const status=await page.evaluate(()=>globalThis.__ROX.stats());
      assert.equal(status.mode,mode);
      assert.equal(status.wasmReady,mode==='rust');
      assert.equal(Boolean(status.loadError),mode==='fallback');
      visited++;
      return response;
    };
    return page;
  };
  return owner;
}
async function openBrowser(){
  const browser=selectMode(await previewBrowser.launch(engine));
  console.log('Candidate behavioral check',test,mode,receipt.milestone,
    expected,engine,browser.version());
  const makeContext=browser.newContext.bind(browser);
  browser.newContext=async config=>selectMode(await makeContext(config));
  return browser;
}
async function launch(name,filename){
  assert.equal(name,engine);
  assert.equal(filename,html);
  return {browser:await openBrowser(),milestone:receipt.milestone};
}
function requireForCandidate(spec){
  if(spec==='./browser.cjs')return {launch};
  if(spec==='../../scripts/development/preview-browser.cjs')return {
    launch(name){assert.equal(name,engine);return openBrowser()}
  };
  return requireOriginal(spec);
}
const args={studio:[engine,html],diagnostics:[html,engine],rl10:[html,map,engine]};
if(test==='rl10'){
  const fixture=fs.readFileSync(map);
  assert.equal(createHash('sha256').update(fixture).digest('hex'),
    '6c342d0f5db29a1504ee0ca42280d19ad9d29861b5b47c3de1c785f485b1d3bd');
}
process.argv=[process.execPath,sourceFile,...(args[test]??[html,expected,engine])];
vm.compileFunction(program,['require'],{filename:sourceFile})(requireForCandidate);
