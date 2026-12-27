// Trace the actual zoom frame and the completed camera separately on Crownreach.
const {input,read,assert}=require('./common.cjs');
const {pathToFileURL}=require('node:url');
const [a,b,order='AB',start='immediate']=process.argv.slice(2);
(async()=>{
 const br=await require('playwright').chromium.launch({executablePath:process.env.CHROMIUM});
 try{
  for(const side of order){
   const file=side==='A'?a:b,pin=input(file,side).sha256;
   const p=await br.newPage({offline:true,viewport:{width:1280,height:800},deviceScaleFactor:1});
   const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('crash',()=>errors.push('crash'));p.setDefaultTimeout(120000);
   await p.goto(pathToFileURL(file).href);
   await p.waitForFunction(()=>window.Mappo&&!document.querySelector('#nw-startup')&&document.querySelector('#nw-map').dataset.rwPrimed==='true');
   await p.evaluate(()=>{
    window.el=id=>document.querySelector('#nw-'+id);
    window.frames=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
    window.sharp=()=>el('map').dataset.rwPrimed==='true'&&el('map').dataset.rwMotion!=='true'&&el('map').dataset.rwRestore!=='pending';
    const hash=async bytes=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),n=>n.toString(16).padStart(2,'0')).join('');
    window.stage=async(name,save=false)=>{
     const c=el('map'),d=c.dataset;
     let project;
     if(save){
      const doc=JSON.parse(Mappo.world.exportArchive());delete doc.savedAt;
      project=hash(new TextEncoder().encode(JSON.stringify(doc)));
     }
     const state={name,zoom:el('zoom').textContent,rev:+el('revision').textContent,motion:d.rwMotion,restore:d.rwRestore,applied:d.rwApplied,
      ready:d.rwReady,overview:d.rwOverview,primed:d.rwPrimed,backend:d.rwBackend,source:d.rwSource};
     state.pixels=await hash(c.getContext('2d').getImageData(0,0,c.width,c.height).data);
     if(project)state.project=await project;
     return state;
    };
    return frames();
   });
   const ui=id=>p.locator('#nw-'+id);
   await ui('open').setInputFiles({name:'Crownreach.mappo.json',mimeType:'application/json',buffer:read('Crownreach')});
   await p.waitForFunction(()=>!el('open').hasAttribute('aria-busy'));
   if(await ui('grove-layout').isVisible())await ui('grove-previous').click();
   if(await ui('replace-discard').isVisible())await ui('replace-discard').click();
   await p.waitForFunction(()=>sharp()&&+el('revision').textContent===2);
   if(start==='warm')await p.waitForFunction(()=>el('map').dataset.rwReady==='true');
   const picker=await p.evaluate(async()=>{await frames();return stage('picker',true)});
   await p.evaluate(()=>{
    window.early=new Promise(resolve=>el('zoom-in').addEventListener('click',()=>{
     requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(stage('secondFrame'))));
    },{once:true}));
   });
   await ui('zoom-in').click();
   const early=await p.evaluate(()=>early);
   await p.waitForFunction(prev=>el('zoom').textContent!==prev&&sharp()&&['ready','reuse','fallback'].includes(el('map').dataset.rwRestore),picker.zoom);
   const settled=await p.evaluate(async()=>{await frames();return stage('settled',true)});
   await p.waitForFunction(()=>el('map').dataset.rwReady==='true'&&sharp());
   const ready=await p.evaluate(async()=>{await frames();return stage('complete',true)});
   assert.deepEqual(errors,[]);assert.equal(picker.project,settled.project);assert.equal(ready.project,picker.project);
   assert.equal(ready.pixels,settled.pixels);assert.notEqual(picker.pixels,settled.pixels);
   console.log(JSON.stringify({pin,side,order,start,version:br.version(),picker,early,settled,ready}));
   await p.close();
  }
 }finally{await br.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
