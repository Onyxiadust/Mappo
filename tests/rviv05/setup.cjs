'use strict';
const previewBrowser=require('../../scripts/development/preview-browser.cjs'),fs=require('node:fs'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url');
const {opened}=require('../rco01/common.cjs');
async function launch(file,side,engine,probe=false){
 const pin=(side==='A'?require('../rviv04/reference.json'):require('./reference.json')).sha256;
 return openVerified(file,pin,engine,probe);
}
function currentFixtures(file){
 const {reference}=require('../../scripts/development/current-preview.cjs').currentPreview();
 return openVerified(file,reference.sha256,'chromium',false);
}
async function openVerified(file,pin,engine,probe){
 assert.equal(opened(file).sha256,pin);
 const br=await previewBrowser.launch(engine);
 const p=await br.newPage({offline:true,viewport:{width:1440,height:900},deviceScaleFactor:1});
 const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('crash',()=>errors.push('crash'));
 p.setDefaultTimeout(120000);
 if(probe)await p.addInitScript(require('./probe.cjs'));
 await p.goto(pathToFileURL(file).href);
 await p.waitForFunction(()=>window.Mappo&&!document.querySelector('#nw-startup')&&document.querySelector('#nw-map').dataset.rwPrimed==='true');
 const ui=id=>p.locator('#nw-'+id), settle=()=>p.evaluate(()=>two());
 await p.evaluate(()=>{
  const {world:w,edit:e}=Mappo;
  window.two=()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done())));
  window.last=k=>w.getEntities(k).at(-1);
  window.rev=()=>+document.querySelector('#nw-revision').textContent;
  window.commit=q=>{const r=e.preview(q,e.vertexReference());e.apply(r.reviewId,r.effects.map(x=>x.id));return r.effects};
  const pt=(x,y)=>({x,y});
  window.road={operation:'road-draw',width:2,nodes:[pt(0,50),pt(100,50)]};
  window.auto=edit=>({operation:'automatic-crossing',edit});
  window.pond=auto({operation:'container-create',containerKind:'waterBody',waterKind:'lake',name:'Pond',minX:42,minY:20,maxX:58,maxY:75});
  window.hill={operation:'terrain-create',name:'Hill',parentId:null,deltaMm:-5000,polygons:[{outer:[pt(40,40),pt(80,40),pt(80,100),pt(40,100)],holes:[]}]};
  window.gen=()=>w.generate({preset:'small',name:'Audit',seed:17,mode:'roads-only',replace:true});
  window.info=()=>({selected:document.querySelector('#nw-selected-id').textContent,revision:rev(),apply:!document.querySelector('#nw-apply').disabled,feedback:document.querySelector('#nw-feedback').textContent,preview:document.querySelector('#nw-preview-label').textContent,history:e.history()});
 });
 const ready=()=>p.waitForFunction(()=>{const d=document.querySelector('#nw-map').dataset;return d.rwReady==='true'&&d.rwMotion==='false'&&d.rwPrimed==='true'});
 async function load(map){
  const fixed=['Aurelis','Small','lake','settlement'].includes(map);
  await p.setViewportSize(fixed?{width:1440,height:900}:{width:1280,height:800});
  const doc=map==='Aurelis'?fs.readFileSync(__dirname+'/Aurelis.mappo.json','utf8'):null;
  const id=await p.evaluate(({map,doc})=>{
   const {world:w}=Mappo;
   if(doc||map==='Small'||map==='settlement'){
    if(doc)w.importArchive({text:doc,replace:true});
    else w.generate({preset:'small',name:'Audit',seed:map==='Small'?42:17,replace:true});
    const bs=w.getEntities('building');
    return window.id=map==='settlement'?last('settlement').id:(bs.find(x=>!x.payload.label)||bs[0]).id;
   }
   gen();
   let x=50,y=50,kind='road';
   if(map==='slope'){commit(hill);kind='terrainBand';x=60;y=70}
   if(map==='width')commit(road);
   if(map==='vertex'){commit(road);const targetId=w.getEntities('road').find(r=>r.payload.width===2).id;commit({operation:'road-reshape',targetId,interior:[{x:50,y:52}]});y=52}
   if(map==='lake'||map==='bridge'){
    commit(pond);
    if(map==='lake')return window.id=last('waterBody').id;
    commit(auto(road));kind='bridgeSpan';
   }
   const a=JSON.parse(w.exportArchive());a.workspace={schemaVersion:2,view:{camera:{x,y,zoom:14},fitOnLoad:false}};
   w.importArchive({text:JSON.stringify(a),replace:true});
   return window.id=kind==='road'?w.getEntities(kind).find(r=>r.payload.width===2).id:last(kind).id;
  },{map,doc});
  await ready();await settle();return id;
 }
 const center=async()=>{const b=await ui('map').boundingBox();return [b.x+b.width/2,b.y+b.height/2]};
 const close=async()=>{const fault=await p.evaluate(()=>Mappo.edit.lastFault());await br.close();assert(!fault,JSON.stringify(fault));assert.deepEqual(errors,[])};
 return {br,p,ui,settle,ready,load,center,close,pin,version:br.version()};
}
module.exports={launch,currentFixtures};
