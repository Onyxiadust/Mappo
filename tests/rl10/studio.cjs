'use strict';
const pw=require('playwright'),{pathToFileURL}=require('url'),assert=require('node:assert/strict');
(async()=>{
const engine=process.argv[3]||'chromium';
const b=await pw[engine].launch(engine==='chromium'&&process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{});
console.log(engine,b.version(),require('../rco01/common.cjs').sha(require('fs').readFileSync(process.argv[2])));
try{
const p=await b.newPage({offline:true,viewport:{width:1366,height:768}});p.setDefaultTimeout(45000);
await p.goto(pathToFileURL(process.argv[2]).href);await p.waitForFunction(()=>window.Mappo&&!document.querySelector('#nw-startup'));
const capture=()=>p.evaluate(()=>JSON.parse(Mappo.world.exportArchive()).project);
const base=await capture(),prompts=[];
let discard=false;
const errors=[];
p.on('pageerror',e=>errors.push(e.message));
p.on('dialog',async d=>{prompts.push(d.message());await (discard?d.accept():d.dismiss())});
const draft=async()=>{
 await p.click('#nw-generation-studio');
 const recipe=structuredClone(require('../rdensity01/world.json'));
 recipe.width=360;recipe.height=300;recipe.regionPlan.count=6;
 await p.locator('#earth-file').setInputFiles({name:'fixture.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({...recipe,formatVersion:32,characterBase:28,settlementCharacter:{seed:123,locked:true}}))});
 await p.locator('#earth-use:enabled').waitFor();
 await p.locator('#earth-roughness').evaluate(e=>{e.value=String((Number(e.value)+5)%100);e.dispatchEvent(new Event('input',{bubbles:true}))});
 assert(await p.evaluate(()=>!window.dispatchEvent(new Event('beforeunload',{cancelable:true}))));
};
await draft();
for(const kind of ['X','Escape']){
 const before=prompts.length;
 if(kind==='X')await p.locator('#earth-close').click();else await p.keyboard.press('Escape');
 await p.waitForTimeout(300);
 assert.equal(prompts.length,before+1);assert.match(prompts.at(-1),/Discard your Generation Studio changes/);
 assert(await p.locator('#nw-studio').isVisible());
 assert.deepEqual(await capture(),base);
 console.log('PASS',kind,'cancel keeps the draft open');
}
discard=true;
await p.locator('#earth-close').click();
await p.locator('#nw-studio').waitFor({state:'hidden'});
assert.equal(prompts.length,3);assert.deepEqual(await capture(),base);
assert.deepEqual(errors,[]);
console.log('PASS explicit discard keeps accepted map intact');
}finally{await b.close()}
})().catch(e=>{console.log(e.message.slice(0,330));process.exitCode=1});
