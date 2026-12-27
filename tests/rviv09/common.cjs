'use strict';
const {opened,sha}=require('../rco01/common.cjs'),assert=require('node:assert/strict'),fs=require('node:fs');
const {pathToFileURL}=require('node:url');
const {read}=require('../rviv07e/maps.cjs');
const fixtures=map=>{
 if(map==='High Pass')return null;
 if(map!=='Fernford')return read(map);
 const raw=fs.readFileSync(__dirname+'/../rrs/fixtures/Fernford-RDA-20.mappo.json');
 assert.equal(sha(raw),'9b4839a1a06e85408f759d56f7c1ca04c756369208a23133a4fe1b9964e5bfb6');
 return Buffer.from(JSON.stringify({...JSON.parse(raw),workspace:{schemaVersion:2,view:{camera:{x:0,y:0,zoom:20},fitOnLoad:false}}}));
};
function pin(file,side){
 const hash=opened(file).sha256;
 assert.equal(hash,require(side==='A'?'../rviv08/reference.json':'./reference.json').sha256);return hash;
}
const launch=engine=>require('playwright')[engine].launch(engine==='chromium'?{executablePath:process.env.CHROMIUM}:{});
async function page(browser,file,viewport,trace=false,mode="worker"){
 const p=await browser.newPage({offline:true,serviceWorkers:'block',viewport,deviceScaleFactor:1}),errors=[];
 p.on('pageerror',e=>errors.push(e.message));p.on('crash',()=>errors.push('crash'));
 p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
 p.check=()=>assert.deepEqual(errors,[]);
 p.setDefaultTimeout(120000);
 if(mode==="idle")await p.addInitScript(()=>{window.Worker=class extends Worker{constructor(u,o){if(o?.name==="Mappo Map Cache")throw new DOMException("worker denied","SecurityError");super(u,o)}}});
 await p.addInitScript(instrument=>{
  window.el=id=>document.getElementById('nw-'+id);
  window.frames=()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));
  window.primed=()=>window.Mappo&&!el('startup')&&el('map')?.dataset.rwPrimed==='true'&&!el('zoom-in').disabled;
  window.sharp=()=>primed()&&el('map').dataset.rwMotion!=='true'&&el('map').dataset.rwRestore!=='pending'&&!document.querySelector('.nw-camera-layer,.nw-pan-ink,.nav-drag');
  const log=window.events=[],now=()=>performance.now();
  let seen=false;
  const observer=new MutationObserver(()=>{
   const c=el('map');
   if(!c)return;
   if(!seen){
    seen=true;
    new MutationObserver(ev=>{
     const d=c.dataset;
     log.push({t:now(),kind:'state',zoom:el('zoom')?.textContent,moving:d.rwMotion,primed:d.rwPrimed,restore:d.rwRestore,base:d.rwBase,overview:d.rwOverview,ready:d.rwReady,source:d.rwSource});
    }).observe(c,{attributes:true,attributeFilter:['data-rw-motion','data-rw-primed','data-rw-overview','data-rw-ready','data-rw-source','data-rw-restore']});
   }
   if(window.Mappo&&!el('startup')){log.push({t:now(),kind:'reveal'});observer.disconnect()}
  });
  observer.observe(document,{childList:true,subtree:true});
  if(!instrument)return;
  const orig=CanvasRenderingContext2D.prototype.drawImage;
  CanvasRenderingContext2D.prototype.drawImage=function(src,...args){
   const c=this.canvas,live=c.id==='nw-map';
   if(!live&&!(c.width*c.height>550000&&src.width*src.height>600000))return orig.call(this,src,...args);
   const start=now(),v=orig.call(this,src,...args);
   log.push({kind:'blit',live,start,t:now(),target:[c.width,c.height],src:[src.width,src.height]});return v;
  };
  const zoom=Object.getOwnPropertyDescriptor(Node.prototype,'textContent');
  Object.defineProperty(Node.prototype,'textContent',{...zoom,set(value){
   if(this.id==='nw-zoom')log.push({kind:'zoom',t:now(),value});zoom.set.call(this,value);
  }});
  window.Worker=class extends Worker{
   constructor(u,o){
    super(u,o);this.record=o?.name==='Mappo Map Cache';
    if(this.record)this.addEventListener('message',({data:e})=>log.push({kind:'receive',t:now(),type:e.released?'release':e.prepared?'prepared':e.id?'restore':'tile'}));
   }
   postMessage(d,...args){
    const start=now();super.postMessage(d,...args);
    if(this.record)log.push({kind:'send',start,t:now(),type:d.job?'job':d.release?'release':d.restore?'restore':d.part?.pad?'tile':'overview'});
   }
  };
 },trace);
 await p.goto(pathToFileURL(file).href);
 await p.waitForFunction(()=>primed());
 return p;
}
async function load(p,map){
 const raw=fixtures(map);
 if(raw){
  await p.evaluate(str=>{window.openAt=performance.now();Mappo.world.importArchive({text:str,replace:true})},raw.toString());
  await p.waitForFunction(()=>sharp()&&+el('revision').textContent===2);
 }
}
module.exports={launch,page,load,pin,fixtures,assert,sha};
