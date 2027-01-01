import {requireSupportedBrowser} from './native-browser-policy.mjs';
// Offline RS-11A comparison. Capture whole-canvas RGBA and ordered picker
// rows on the same Chromium version for both builds.
import {chromium} from 'playwright';
import {readFileSync,appendFileSync,existsSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
import {rcv04Fixture} from './royal-canvas-rcv04.mjs';
import {hash,loadScene} from './royal-stewardship-rs08-fixtures.mjs';

const [dir,entry,html,engine,output,scope='all']=process.argv.slice(2);
requireSupportedBrowser(engine);
assert(!existsSync(output),'Choose a new output file');
const path=[entry,html],sha256=path.map(f=>hash(readFileSync(f)));
assert.equal(sha256[0],'f86a397242fa917f888c78b8b0f11968b9578a2a01150434e263da5a681cc401');
assert.notEqual(sha256[1],sha256[0]);
const browser=await chromium.launch(),failures=[];
const record=x=>appendFileSync(output,JSON.stringify(x)+'\n');
record({engine,version:browser.version(),sha256});
async function fresh(file,dpr=1){
 const p=await browser.newPage({offline:true,viewport:{width:1600,height:1000},deviceScaleFactor:dpr});
 p.on('pageerror',e=>failures.push(e.message));
 p.on('request',r=>{if(/^https?:/.test(r.url()))failures.push(r.url());});
 await p.goto(pathToFileURL(resolve(file)).href);
 await p.waitForFunction(()=>document.getElementById('nw-status').textContent==='Native city generated');
 return p;
}
async function picker(){
 const input=JSON.parse(loadScene(dir,'connected').bytes),out=[];
 const id=input.project.world.entities.find(e=>e.id.endsWith(':9998')).id;
 input.workspace.view.camera={x:607,y:2416,zoom:4};
 for(const file of path){
  const p=await fresh(file);
  const init=await p.evaluate(({text,id})=>{
   Mappo.world.importArchive({text,replace:true});const get=k=>document.getElementById('nw-'+k);
   get('all-controls').click();const select=get('entity');select.value=id;select.dispatchEvent(new Event('change',{bubbles:true}));
   for(const field of ['dx','dy']){const el=get(field);for(let p=el.parentElement;p;p=p.parentElement)if(p.tagName==='DETAILS')p.open=true;el.value=String(field==='dx'?0:1);}
   const junctions=['road-start','road-end'];for(const [i,key]of junctions.entries())get(key).selectedIndex=i+2;
   const roots=['entity',...junctions];
   window.oldOptions=roots.map(k=>Array.from(get(k).children));
   window.proof=async()=>{
    const {project}=Mappo.world.getSnapshot(),h=Mappo.edit.history();
    const entries=roots.map((k,i)=>Array.from(get(k).children,(c,j)=>[c.value,c.textContent,c===oldOptions[i][j]]));
    if(entries.some(list=>list.some(e=>!e[2])))throw Error('lost node');
    const digest=async obj=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(obj)))),x=>x.toString(16).padStart(2,'0')).join('');
    const c=get('map'),pixels=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
    return {city:await digest(project),options:await digest(entries),selected:roots.map(k=>get(k).value),history:[h.undo,h.redo],pixels:Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',pixels)),x=>x.toString(16).padStart(2,'0')).join('')};
   };
   return proof();
  },{text:JSON.stringify(input),id});
  const result={init};for(const key of ['preview','apply','undo','redo']){
   await p.locator('#nw-'+key).click();await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
   const proof=await p.evaluate(()=>window.proof());assert.deepEqual(proof.selected,init.selected);assert.equal(proof.options,init.options);
   result[key]={...proof,work:await p.evaluate(()=>{return Mappo.edit.lastAttempt().work.spent;})};
   console.log(engine,file,key,proof.history,result[key].work);
  }
  assert.equal(result.undo.city,init.city);assert.equal(result.redo.city,result.apply.city);assert.equal(result.redo.pixels,result.apply.pixels);
  record({file:out.length,selection:result});
  assert.equal(init.selected[0],id);
  for(const [key,limit] of [['preview',2000000],['apply',4000000]]){
   const {work}=result[key];assert(Number.isInteger(work)&&work>0&&work<=limit);
  }
  assert.deepEqual(result.apply.history,[1,0]);
  assert.deepEqual(result.undo.history,[0,1]);
  assert.deepEqual(result.redo.history,[1,0]);
  await p.close();out.push(result);
 }
 assert.deepEqual(out[0],out[1]);
}
async function shorelines(){
 const docs=rcv04Fixture().documents,camera=(x,y,zoom=5)=>({x,y,zoom});
 for(const dpr of [1,2]){
  const pages=[];
  for(const file of path){
   pages.push(await fresh(file,dpr));
  }
  const input={
   plain:[camera(0,3),camera(-21,22,12),camera(50,-16,8),camera(-21,22,1.3),camera(121,22,10),camera(110,22,10),camera(113.5,22,10),camera(-121,20,10),camera(-122,20,10),camera(-140,12,10),camera(45,90,15),camera(45,-90,15)],
   styled:[camera(0,3),camera(-20,15,7),camera(145,22,10)],
   union:[camera(0,3),camera(35,10,4)],
   bridge:[camera(50,0),camera(49,3,10)],
   illustrated:[camera(13,12,4),camera(-1140,244,4),camera(-909,244,4),camera(-907,244,4),camera(-909.2,244,4)]
  };
  for(const [scene,views] of Object.entries(input)){
   const doc=docs[scene]??JSON.parse(loadScene(dir,scene).bytes);
   for(const v of views){
    doc.workspace.view.camera=v;
    const results=[];
    for(const p of pages){
     const r=await p.evaluate(async text=>{
      Mappo.world.importArchive({text,replace:true});
      await new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok)));
      const c=document.getElementById('nw-map'),ctx=c.getContext('2d');
      const hash=async()=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',ctx.getImageData(0,0,c.width,c.height).data)),v=>v.toString(16).padStart(2,'0')).join('');
      const still=await hash(),box=c.getBoundingClientRect();
      if(c.dispatchEvent(new WheelEvent('wheel',{deltaY:-60,clientX:box.left+box.width/2,clientY:box.top+box.height/2,bubbles:true,cancelable:true})))throw Error('unhandled wheel');
      const active=await new Promise(ok=>requestAnimationFrame(()=>ok(hash())));
      return {still,active,w:c.width,h:c.height,undo:Mappo.edit.history().undo};
     },JSON.stringify(doc));
     results.push(r);
    }
    record({scene,dpr,v,results});assert.equal(results[0].undo,0);assert.deepEqual(results[0],results[1]);
   }
   console.log(new Date(),dpr,scene,views.length);
  }
  for(const p of pages)await p.close();
 }
}
try{
 assert(['all','picker','shorelines'].includes(scope));
 if(scope!=='shorelines')await picker();
 if(scope!=='picker')await shorelines();
 assert.deepEqual(failures,[]);
}finally{await browser.close();}
