// node --expose-internals tests/batch16/browser.cjs HTML SHA256 firefox|chromium
'use strict';
const assert=require('node:assert/strict');
const {opened}=require('../rco01/common.cjs');
const {pathToFileURL}=require('node:url');
const [file,pin,engine]=process.argv.slice(2),input=opened(file);
assert.equal(input.sha256,pin);
assert(['firefox','chromium'].includes(engine));
(async()=>{
 const config=engine==='chromium'&&process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{};
 const browser=await require('playwright')[engine].launch(config),errors=[];
 try{
  const p=await browser.newPage({offline:true,viewport:{width:1440,height:900}});
  p.on('pageerror',err=>errors.push(err.message));
  p.on('console',m=>{if(m.text().startsWith('PASS '))console.log(m.text())});
  await p.goto(pathToFileURL(input.path).href);
  await p.waitForFunction(()=>window.Mappo&&document.querySelector('#nw-map').dataset.rwPrimed==='true');
  console.log(engine,browser.version(),pin);
  p.setDefaultTimeout(40000);
  const ui=id=>p.locator('#nw-'+id),click=id=>ui(id).click(),press=k=>p.keyboard.press(k);
  const gen=()=>p.evaluate(()=>{Mappo.world.generate({preset:'small',name:'UItest',seed:42,replace:true})});
  const fs=require('node:fs');
  const settle=()=>p.waitForTimeout(450);
  async function save(){
   const download=p.waitForEvent('download');await click('save');
   return JSON.parse(fs.readFileSync(await (await download).path(),'utf8'));
  }
  async function render(key,area='city'){
   await click('file');await click('file-png-open');
   const ready=()=>p.waitForSelector('#nw-png-save:enabled');
   await ready();
   if(await ui('png-extent').inputValue()!==area){
    await ui('png-extent').selectOption(area);await click('png-render');await ready();
   }
   const status=await ui('png-status').innerText();
   const hash=await ui('png-preview').evaluate(async c=>{
    if(c.width!==1920||c.height!==1080)throw Error('Unexpected preview size');
    const data=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
    return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',data)),n=>n.toString(16).padStart(2,'0')).join('');
   });
   const zoom=Number(status.match(/([\d.]+) px\/m/)[1]);
   if(key==='birch'||key==='oak'){
    const download=p.waitForEvent('download');await click('png-save');
    const bytes=fs.readFileSync(await (await download).path());
    assert.equal(bytes.toString('ascii',1,4),'PNG');
    const decoded=await p.evaluate(async encoded=>{
     const img=new Image();img.src='data:image/png;base64,'+encoded;await img.decode();
     const c=document.createElement('canvas');c.width=img.width;c.height=img.height;
     const ctx=c.getContext('2d');ctx.drawImage(img,0,0);
     const pixels=ctx.getImageData(0,0,c.width,c.height).data;
     return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',pixels)),n=>n.toString(16).padStart(2,'0')).join('');
    },bytes.toString('base64'));
    assert.equal(decoded,hash,'decoded PNG vs preview');
   }
   console.log(key,area,zoom,hash);await click('png-close');return {zoom,hash};
  }
  const display=async key=>{await click('view-display');await click('display-'+key);await click('display-close');await settle()};
  const revision=()=>p.evaluate(()=>Mappo.world.getSnapshot().revision);
  const high=await revision(),original=await render('High Pass');
  assert.deepEqual(await render('Repeat'),original);
  await display('elevation-bands');assert(!await ui('display-elevation-bands').isChecked());
  assert.deepEqual(await render('Bands off'),original);assert(!await ui('display-elevation-bands').isChecked());
  await display('elevation-bands');assert(await ui('display-elevation-bands').isChecked());
  assert.deepEqual(await render('Restored'),original);assert.equal(await revision(),high);
  console.log('PASS UI-12 same accepted High Pass pixels across session settings');
  const fit=async()=>{await click('fit');await settle();return (await save()).workspace.view.camera};
  const layer=async name=>{await click('view-layers');await click('layer-'+name);await click('layers-close')};
  const zoomOut=async()=>{for(let i=0;i<2;i++){await click('zoom-out');await settle()}};
  const inside=async(row,camera)=>{
   const {width,height}=await ui('map').boundingBox(),r=row.size*row.scale;
   assert((Math.abs(row.x-camera.x)+r)*camera.zoom<width/2);
   assert((Math.abs(row.y-camera.y)+r)*camera.zoom<height/2);
  };
  await gen();await settle();const physical=await fit();await zoomOut();
  const empty=await render('Original'),crop=await render('Original','view');
  let first;
  for(const kind of ['birch','oak']){
   await click('add');await click('add-decorations');await ui('decor-search').fill(kind==='oak'?'tree':kind);
   await click('decor-'+kind);await p.mouse.click(105,178);await press('Escape');await settle();
   const row=(await save()).canvas.decorations.find(r=>r.kind===kind);
   console.log(kind,row.x,row.y);assert(Math.abs(row.x+34.938)<.01&&Math.abs(row.y-35.05)<.01);
   if(first)assert.deepEqual([row.x,row.y],[first.x,first.y]);else first=row;
   const current=await render(kind,'view'),city=await render(kind);
   assert.equal(current.zoom,crop.zoom);assert.notEqual(current.hash,crop.hash);
   assert(city.zoom<empty.zoom);assert.notEqual(city.hash,empty.hash);
   const camera=await fit();await inside(row,camera);assert(camera.zoom<physical.zoom);
   console.log('PASS UI-11 UI-13',kind,'fit',camera);
   if(kind==='birch'){
    await click('undo');await settle();assert.deepEqual(await fit(),physical);
    await zoomOut();
   }else{
    await layer('eye-decor');const hidden=await fit();assert(hidden.zoom>camera.zoom);
    assert.deepEqual(await render('Hidden Decor'),city);
    await layer('eye-decor');await layer('isolate-decor');await inside(row,await fit());
    await click('layer-restore');await settle();assert.deepEqual(await fit(),camera);
    await display('scatter-detail');assert.deepEqual(await fit(),physical);
    await display('scatter-detail');assert.deepEqual(await fit(),camera);
    const doc=await save();await p.evaluate(text=>{Mappo.world.importArchive({text,replace:true})},JSON.stringify(doc));
    await settle();await inside(row,await fit());assert.deepEqual(await render('Reopened oak'),city);
    console.log('PASS UI-13 layer visibility, solo, restoration and detail');
   }
  }
  await gen();await settle();await click('view-minimap');
  await p.mouse.click(330,255,{button:'right'});await click('context-measure');await p.mouse.click(446,255);
  const checkReadout=async()=>{
   await settle();
   const info=await p.evaluate(()=>{
    const ruler=document.getElementById('nw-distance'),mini=document.getElementById('nw-overview');
    const a=ruler.getBoundingClientRect(),b=mini.getBoundingClientRect();
    const visible=r=>r.height>0&&r.width>0&&r.x>=0&&r.y>=0&&r.right<=innerWidth&&r.bottom<=innerHeight;
    return {text:ruler.innerText,visible:visible(a)&&visible(b),fits:ruler.scrollWidth<=ruler.clientWidth,
     gap:a.top-b.bottom,width:innerWidth,height:innerHeight};
   });
   assert(info.visible&&info.fits&&info.gap>=0,JSON.stringify(info));
   assert.match(info.text,/^\d+\.\d{3} m · Click to restart · Esc to exit$/);
   console.log('Measure',info.width,info.height,info.text,'gap',info.gap);
   return info.text;
  };
  const originalValue=await checkReadout();assert.match(originalValue,/^10\.012 m /);
  for(const [width,height] of [[1280,800],[390,740],[320,568],[1440,900]]){
   await p.setViewportSize({width,height});assert.equal(await checkReadout(),originalValue);
  }
  await p.mouse.click(330,255);await p.mouse.click(446,255);await checkReadout();
  await press('Escape');assert(await ui('distance').isHidden());assert(await ui('overview').isVisible());
  console.log('PASS UI-16 minimap, measurement, resizing, repeat and exit');
 assert.equal(opened(file).sha256,pin);assert.deepEqual(errors,[]);
 console.log('PASS Batch 16',engine);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
