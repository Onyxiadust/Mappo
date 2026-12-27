'use strict';
// Normal PNG downloads. Do not copy canvas RGBA into the browser test runner.
const {assert,main,print,load,sha}=require('./common.cjs');
const fs=require('node:fs');
function memory(){
 const value=(path,re)=>+fs.readFileSync(path,'utf8').match(re)[1];
 return {availableKiB:value('/proc/meminfo',/MemAvailable:\s+(\d+)/),oomKills:value('/proc/vmstat',/oom_kill (\d+)/)};
}
main(async p=>{
 await load(p,'Trails');
 const first=memory();
 const wanted=process.argv[5];assert.match(wanted,/^[0-9a-f]{64}$/);
 await p.evaluate(()=>{
  el('png-width').value='3840';el('png-height').value='2160';
 });
 for(let i=0;i<10;i++){
  await p.locator('#nw-png-open').click();
  await p.locator('#nw-png-save:enabled').waitFor({timeout:30000});
  const wait=p.waitForEvent('download');
  await p.locator('#nw-png-save').click();const d=await wait;
  const bytes=fs.readFileSync(await d.path());
  assert.equal(sha(bytes),wanted);
  await d.delete();
  await p.locator('#nw-png-close').click();
  await p.waitForFunction(()=>el('png-preview').hidden&&el('png-preview').width===1&&el('png-preview').height===1&&el('png-save').disabled);
  const sample=memory();assert.equal(sample.oomKills,first.oomKills);
  print({i,file:sha(bytes),bytes:bytes.length,...sample});
 }
 p.check();
}).catch(e=>{console.error(e.stack);process.exitCode=1});
