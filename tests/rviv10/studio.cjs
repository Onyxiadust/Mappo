'use strict';
const {input,assert,api,plateaus,world,convert,sha}=require('./common.cjs');
const {pathToFileURL}=require('node:url');
const [file,side,engine,mode='trace',count='10',run='0']=process.argv.slice(2);
const digest=input(file,side).sha256,trace=mode==='trace',fallback=mode==='fallback';
const e=api(file,side),standard=world(e),wet=convert(e,standard);
const flip=p=>Object.fromEntries(Object.entries(p).reverse());
const viewport={width:1440,height:900};
(async()=>{
 const br=await require('playwright')[engine].launch(engine==='chromium'?{executablePath:process.env.CHROMIUM}:{});
 try{
 const p=await br.newPage({offline:true,serviceWorkers:'block',viewport,deviceScaleFactor:1}),errors=[];
 p.setDefaultTimeout(30000);
 p.on('pageerror',x=>errors.push(x.message));p.on('crash',()=>errors.push('crash'));
 p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
 await p.addInitScript(({fallback,trace})=>{
  window.ui=k=>window.studioRoot.getElementById('earth-'+k);
  window.log=[];window.ports=0;window.when=0;
  if(fallback){
   // For visual comparison only, replay the same sequence of generated IDs
   // on the main-thread fallback. Ordinary Studio runs use real entropy.
   let sequence=0;
   const get=crypto.getRandomValues.bind(crypto);
   crypto.getRandomValues=arr=>{
    if(arr instanceof Uint8Array&&arr.length===16){arr.fill(0);new DataView(arr.buffer,arr.byteOffset).setUint32(12,++sequence);return arr}
    return get(arr);
   };
  }
  if(trace||fallback){
   window.Worker=class extends Worker{
    constructor(url,o){
     const studio=o?.name==='Mappo Generation Studio';
     if(studio&&fallback)throw new DOMException('Denied by test','SecurityError');
     super(url,o);
     if(!studio)return;
     this.num=++ports;
     this.addEventListener('message',({data:d})=>{
      const rec=log.find(x=>x.port===this.num&&x.id===d.id);
      if(!rec)return;
      if(d.stage)rec.stages.push([d.stage[1],performance.now()-rec.t]);
      else{rec.elapsed=performance.now()-rec.t;rec.worldId=d.result?.worldId;rec.error=d.error}
     });
    }
    postMessage(d,...extra){
     if(this.num){
      const {kind,recipe,tune,terrainOnly}=d.request;
      log.push({port:this.num,id:d.id,kind,recipe,tune,terrainOnly,stages:[],t:performance.now()});
     }
     super.postMessage(d,...extra);
    }
   };
  }
  for(const type of ['input','change','click'])document.addEventListener('rviv-attach',()=>window.studioRoot.addEventListener(type,e=>{
   const key=e.target.id;
   if(key==='earth-file'&&type==='change'||key?.startsWith('earth-')&&type==='click'||key?.startsWith('earth-')&&type==='input'){
    window.when=performance.now();window.trusted=e.isTrusted;
   }
  },true),{once:true});
  window.frames=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
 },{trace,fallback});
 await p.goto(pathToFileURL(file).href);
 const loc=k=>p.locator('#earth-'+k);
 const ready=async()=>{await p.waitForFunction(()=>ui('use')&&!ui('use').disabled&&!ui('load').disabled&&!ui('file').files.length&&!studioRoot.querySelector('#studio-earth')?.hidden);await p.evaluate(()=>frames())};
 const open=async()=>{await p.locator('#nw-generation-studio').click();await loc('file').evaluate(el=>{window.studioRoot=el.getRootNode();document.dispatchEvent(new Event('rviv-attach'))})};
 let seen=0;
 async function record(label,act,i,paint=false){
  await p.evaluate(()=>{window.when=0});
  await act();
  await ready().catch(async err=>{console.error(await p.evaluate(()=>[ui('stats').textContent,ui('message').textContent,ui('load').disabled,ui('use').disabled,log.slice(-3).map(r=>[r.kind,r.error,r.stages.at(-1)])]));throw err});
  const r=await p.evaluate(async({seen,paint})=>{
   const ms=performance.now()-when,c=ui('map'),out={ms,when,trusted:window.trusted,requests:log.slice(seen),stats:ui('stats').textContent,legend:ui('legend').textContent,width:c.width,height:c.height,rev:document.getElementById('nw-revision').textContent};
   if(paint){
    out.pixel=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',c.getContext('2d').getImageData(0,0,c.width,c.height).data)),x=>x.toString(16).padStart(2,'0')).join('');
   }
   return out;
  },{seen,paint});
  seen+=r.requests.length;
  assert(!r.stats.includes('Updating')&&r.width&&r.height&&r.rev==='1');assert.deepEqual(errors,[]);
  console.log(JSON.stringify({digest,side,engine,version:br.version(),viewport,mode,run,label,i,...r}));
 }
 const load=(p,label,i,paint)=>record(label,()=>loc('file').setInputFiles({name:'world.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(p))}),i,paint);
 const show=async k=>{
  const section=await loc(k).evaluate(el=>el.closest('section[id^=earth-page-]')?.id.slice(11));
  if(section&&await loc('page-'+section).isHidden()){
   if(await loc('quick').isVisible())await loc('quick').click();
   await loc('open-'+section).click();
  }
  const box=loc(k).locator('xpath=ancestor::details[1]');
  if(await box.count()&&!await box.evaluate(el=>el.open))await box.locator('summary').click();
 };
 const click=async k=>{await show(k);await loc(k).click({timeout:4500})};
 const slide=async k=>{await show(k);await loc(k).press('ArrowRight',{timeout:4500})};
 await p.waitForFunction(()=>window.Mappo&&!document.querySelector('#nw-startup')&&document.querySelector('#nw-map').dataset.rwPrimed==='true');
 await open();
 if(trace){
  await load(plateaus,'regional');
  for(const k of ['lock','water-lock','generate','water-lock','water-roll','tune-lakeSize','roughness','lock','roll']){
   await record(k,()=>k==='roughness'||k.startsWith('tune-')?slide(k):click(k));
  }
 }
 if(mode==='measure'||mode==='equivalent')await loc('display').selectOption('elevation');
 await load(wet,'world',-1,true);
 const n=trace||fallback?1:+count;
 for(let i=0;i<n;i++){
  const renamed={...wet,name:'World '+i};
  if(mode==='measure'||mode==='equivalent')await load(i%2?renamed:flip(renamed),'equivalent',i,false);
  else{
   await load(renamed,'rename',i,i===0);
   await load(flip(renamed),'reorder',i,i===0);
  }
 }
 if(mode==='equivalent'){await p.close();return}
 const rivers={...wet,water:{...wet.water,mode:'rivers',density:'exact',count:3}};
 await load(rivers,'rivers',-1,true);
 for(let i=0;i<n;i++){
  await record('off',()=>click('enable-rivers'),i,i===0&&mode!=='measure');
  await record('on',()=>click('enable-rivers'),i,i===0&&mode!=='measure');
 }
 if(trace){
  await record('river-slider',()=>slide('tune-winding'));
  await record('peak-slider',()=>slide('tune-peaks'));
  await loc('close').click();
  await p.waitForFunction(()=>!document.getElementById('nw-studio').open);
  await open();await ready();await record('reopen',async()=>{});
 }
 assert.deepEqual(errors,[]);await p.close();
 }catch(err){throw err}finally{await br.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
