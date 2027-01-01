'use strict';
// Observe work at the real canvas boundary. No product hooks or timing gates.
const previewBrowser=require('../../scripts/development/preview-browser.cjs'),fs=require('node:fs'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url'),{sha}=require('../rco01/common.cjs');
const file=process.argv[2],baseline=file.endsWith('RST-12.html');
assert.equal(sha(fs.readFileSync(file)),require(baseline?'../rst12/reference.json':'./reference.json').sha256);
(async()=>{
 const browser=await previewBrowser.launch('chromium');
 try{
  const p=await browser.newPage({offline:true,viewport:{width:1707,height:996},deviceScaleFactor:1.5});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.addInitScript(()=>{
   const proto=CanvasRenderingContext2D.prototype,draw=proto.drawImage,fill=proto.fillRect;
   const shots=new WeakSet();
   window.work={snapshots:0,duplicates:0,terrain:0};
   proto.drawImage=function(image,...args){
    if(image.id==='nw-map'&&args.length===4&&this.canvas.width*this.canvas.height>1000000){
     shots.add(this.canvas);work.snapshots++;
    }
    if(shots.has(image)&&args.length===2&&new Error().stack.includes('remember ('))work.duplicates++;
    return draw.call(this,image,...args);
   };
   proto.fillRect=function(x,y,w,h){
    if(w>1000&&h>500&&this.fillStyle==='#e6e5d8'&&new Error().stack.includes('nwDrawNative ('))work.terrain++;
    return fill.call(this,x,y,w,h);
   };
  });
  await p.goto(pathToFileURL(file).href);
  await p.waitForFunction(()=>window.Mappo&&!document.querySelector('#nw-startup')&&document.querySelector('#nw-map').dataset.rwMotion==='false');
  const result=await p.evaluate(async()=>{
   const get=id=>document.getElementById('nw-'+id),map=get('map'),sleep=ms=>new Promise(r=>setTimeout(r,ms));
   const read=()=>JSON.parse(Mappo.world.exportArchive());
   const doc=read(),band=doc.project.world.entities.find(e=>e.kind==='terrainBand');
   doc.workspace.view.camera={x:-19,y:-31,zoom:3.09};
   Mappo.world.importArchive({text:JSON.stringify(doc),replace:true});
   await sleep(550);
   const rect=map.getBoundingClientRect();
   for(const deltaY of [-90,65,-45,55]){
    map.dispatchEvent(new WheelEvent('wheel',{clientX:rect.x+rect.width/2,clientY:rect.y+rect.height/2,deltaY,bubbles:true,cancelable:true}));
    await sleep(500);
    for(let n=0;n<200&&map.dataset.rwMotion!=='false';n++)await sleep(40);
    if(map.dataset.rwMotion!=='false')throw Error('restore did not finish');
   }
   function hash(){
    const data=map.getContext('2d').getImageData(0,0,map.width,map.height).data;
    let h=2166136261;
    for(const x of new Uint32Array(data.buffer))h=Math.imul(h^x,16777619);
    return h;
   }
   const settled=hash();
   get('entity').value=band.id;get('entity').dispatchEvent(new Event('change',{bubbles:true}));
   await sleep(500);
   get('nudge-step').value='0.01';
   const selected=hash(),before=work.terrain;
   map.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowRight',bubbles:true,cancelable:true}));
   for(let i=0;i<200&&!/river crosses this cliff/i.test(get('status').textContent);i++)await sleep(40);
   await sleep(200);
   const pixels=hash(),first=work.terrain;
   // A worker-restored image may sample differently from a direct paint.
   // After the refusal the editor has a direct, untouched accepted frame.
   map.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowRight',bubbles:true,cancelable:true}));
   await sleep(650);
   const second=hash();
   const camera=read().workspace.view.camera;
   return {...work,width:map.width,height:map.height,initial:first-before,redraws:work.terrain-first,second,settled,selected,pixels,camera,
    refused:get('apply').disabled&&/river crosses this cliff/i.test(get('status').textContent),
    unchanged:JSON.stringify(read().project.world)===JSON.stringify(doc.project.world)};
  });
  console.log(JSON.stringify(result));
  assert.deepEqual(errors,[]);
  assert(result.refused&&result.unchanged&&result.terrain>0);
  assert(result.snapshots>0);
  assert.equal(result.second,result.pixels);
  assert(baseline?result.duplicates>0:result.duplicates===0);
  assert(baseline?result.redraws>0:result.redraws===0);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
