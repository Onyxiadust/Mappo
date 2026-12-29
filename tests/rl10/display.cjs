'use strict';
// RL-09. Test logical CSS sizes and emulated device pixel ratios separately
// from physical Windows scaling. msedge uses an installed branded channel.
const pw=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs');
const {pathToFileURL}=require('node:url'),{createHash}=require('node:crypto');
const [file,engine='firefox',map]=process.argv.slice(2);
const profiles=[[1280,720,1],[1366,768,1.25],[1536,864,1.5],[1440,900,2],[3440,1440,1]];
if(process.argv.includes('--desktop'))profiles.push([1920,1080,1],[2560,1440,1],[2560,1440,1.5],
 [3840,1080,4/3],[3840,1080,2],[5120,1440,1],[7680,2160,1]);
assert(['msedge','chromium','firefox'].includes(engine));
(async()=>{
 const b=await pw[engine==='msedge'?'chromium':engine].launch(engine==='msedge'?{channel:'msedge'}:
  engine==='chromium'&&process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{});
 try{
  console.log(engine,b.version(),process.platform,createHash('sha256').update(fs.readFileSync(file)).digest('hex'));
  for(const [width,height,deviceScaleFactor] of profiles){
   console.log('profile',width,height,deviceScaleFactor);
   const p=await b.newPage({offline:true,viewport:{width,height},deviceScaleFactor,acceptDownloads:true});
   try{
    const faults=[];
    p.on('pageerror',e=>faults.push(e.message));p.on('crash',()=>faults.push('crash'));
    p.setDefaultTimeout(45000);
    await p.goto(pathToFileURL(file).href);
    const ready=async()=>p.waitForFunction(()=>window.Mappo&&!document.querySelector('#nw-startup')&&document.querySelector('#nw-map').dataset.rwMotion==='false');
    await ready();
    const el=id=>p.locator('#nw-'+id);
    async function visible(id){
     const item=el(id);await item.waitFor({state:'visible'});
     assert(await item.evaluate(e=>{
      const r=e.getBoundingClientRect();
      return r.left>=-1&&r.top>=-1&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1&&r.width>1&&r.height>1;
     }),id+' outside window');
     await item.click({trial:true,timeout:5000});
    }
    for(const id of ['file','save','settings','generation-studio','fit'])await visible(id);
    const dpr=await p.evaluate(()=>devicePixelRatio);
    assert(Math.abs(dpr-deviceScaleFactor)<.02,'effective pixel ratio '+dpr);
    const pixels=await el('map').evaluate(c=>[c.width,c.height]);
    assert(pixels.every(n=>n>100));
    await el('file').focus();await p.keyboard.press('Enter');await visible('file-open');
    const chooser=p.waitForEvent('filechooser');await el('file-open').click();
    assert.equal(await (await chooser).element().getAttribute('id'),'nw-open');
    const download=p.waitForEvent('download');await el('save').click();
    assert.match((await download).suggestedFilename(),/\.mappo\.json$/);
    await el('settings').focus();await p.keyboard.press('Enter');await el('settings-panel').waitFor({state:'visible'});
    await p.keyboard.press('Tab');
    assert(await el('settings-panel').evaluate(e=>e.contains(document.activeElement)),'Tab into Settings');
    await p.keyboard.press('Escape');await el('settings-panel').waitFor({state:'hidden'});
    const sample=map&&deviceScaleFactor===1.25?fs.readFileSync(map,'utf8'):null;
    const target=await p.evaluate(sample=>{
     const doc=JSON.parse(sample||Mappo.world.exportArchive());
     const house=doc.project.world.entities.find(e=>e.kind==='building'&&e.geometry.polygons.length===1&&
      e.geometry.polygons[0].outer.length===4&&!e.geometry.polygons[0].holes.length);
     if(!house)throw Error('Fixture needs a quadrilateral building');
     const t=house.geometry.transform,a=t.rotation,ring=house.geometry.polygons[0].outer;
     const q=ring.reduce((p,v)=>({x:p.x+v.x/ring.length,y:p.y+v.y/ring.length}),{x:0,y:0});
     doc.workspace={schemaVersion:2,view:{fitOnLoad:false,camera:{x:t.x+q.x*Math.cos(a)-q.y*Math.sin(a),y:t.y+q.y*Math.cos(a)+q.x*Math.sin(a),zoom:12}}};
     Mappo.world.importArchive({text:JSON.stringify(doc),replace:true});
     return house.id;
    },sample);
    await ready();await el('map').click();
    assert.equal(await el('entity').inputValue(),target,'map hit did not select the expected building');
    await visible('property-use');
    await el('property-use').focus();
    assert(await el('property-use').evaluate(e=>e===document.activeElement));
    await p.keyboard.press('Escape');
    await el('fit').click();await ready();
    const previous=await el('zoom').textContent(),box=await el('map').boundingBox();
    await p.mouse.move(box.x+box.width*.42,box.y+box.height*.55);await p.mouse.wheel(0,-120);
    await p.waitForFunction(old=>document.querySelector('#nw-zoom').textContent!==old,previous);
    await ready();
    assert.deepEqual(faults,[]);
    console.log('PASS',sample?'large fixture':'startup world','DPR',dpr,'canvas',pixels.join('x'),'File/Open, Save, Settings, focus, building pick, Fit and wheel');
   }finally{await p.close()}
  }
 }finally{await b.close()}
})().catch(e=>{console.error(String(e.stack).slice(0,1400));process.exitCode=1});
